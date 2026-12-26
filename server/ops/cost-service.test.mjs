import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { OpsService } from './ops-service.mjs'

const now = new Date('2026-12-27T07:58:00+08:00')
const hours = h => new Date(+now + h * 3600000)
const find = (state, id) => state.sources.find(s => s.id === id)
const mail = { OPS_GMAIL_ACCESS_TOKEN: 'fake-mail-private' }
const railway = { OPS_RAILWAY_API_TOKEN: 'fake-railway-private', OPS_RAILWAY_WORKSPACE: 'mock' }
const mockReceipt = (id, sourceId, date, kind = 'paid') => ({
  id, sourceId, date, kind, amount: 5, currency: 'USD', dateBasis: 'document', observedAt: now.toISOString()
})
const railwayCost = (at = now) => ({
  origin: 'api', observedAt: at.toISOString(), facts: { metrics: {
    currentCost: { value: 10, currency: 'USD' }, estimatedCost: {value: 14, currency: 'USD'},
    billingPeriodEnd: { value: '2026-12-31T22:00:00Z' }
  } }
})

async function setup(t, opts = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), 'ops-cost-service-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const open = () => new OpsService({
    dataDirectory: dir, costEnv: {}, collectorStatus: () => ({state: 'unconfigured'}), ...opts
  })
  const disk = async () => JSON.parse(await readFile(path.join(dir,'ops','billing-sources.json'),'utf8'))
  const service = open()
  await service.list(now)
  return {service, open, disk}
}

test('rule changes survive restart, preserve other settings and reject injected fields', async t => {
  const {service, open, disk} = await setup(t)
  const costRule = { kind: 'monthly', amount: 12, currency: 'USD', anchor: '2026-01-31' }
  await service.update('resend', { costRule: {...costRule, extra: 'private'}, costEvents: [{id:'fake'}], notes:'账单' }, now)
  await service.update('resend', { projectId:'family' }, now)
  const saved = find(await disk(),'resend')
  assert.deepEqual(saved.costRule, costRule)
  assert.equal(saved.costEvents, undefined)
  assert.equal(saved.notes, '账单')
  assert.equal(saved.projectId, 'family')
  const reopened = open()
  const snap = await reopened.list(new Date('2027-02-03'))
  assert.equal(find(snap,'resend').forecast.date, '2027-02-28')
  for (const patch of [{amount:-1}, {amount:'13'}, {anchor:'2026-02-30'}, {currency:'USD$'}, {kind:'weekly'}]) {
    await assert.rejects(reopened.update('resend', { costRule: {...costRule, ...patch} }, now),
      {status:400, code:'INVALID_BILLING_RULE'})
  }
  assert.deepEqual((await reopened.get('resend')).costRule, costRule)
  await reopened.update('resend', {costRule:null}, now)
  assert.equal(find(await disk(),'resend').costRule,null)
  assert.equal(find(await open().list(now),'resend').forecast.date,undefined)
  const custom = await service.create({ name:'My plan', platformUrl:'https://example.com/billing', costRule }, now)
  assert.deepEqual((await open().get(custom.id)).costRule, costRule)
})

test('scoped sync persists only selected sources, merges repeated events and pauses predictions after failure', async t => {
  let fail = false
  const figma = mockReceipt('figma-1','figma','2026-12-25')
  const github = mockReceipt('github-1','github','2026-12-23','invoice')
  const soon = mockReceipt('figma-2','figma','2026-12-29','upcoming')
  const {service,open,disk} = await setup(t,{costEnv:mail,fetchMail:async () => {
    if (fail) throw Error('fake-mail-private')
    return [figma,github,figma,soon]
  }})
  await service.update('figma',{projectId:'family'},now)
  await service.update('github',{projectId:'play'},now)
  await service.refreshAll(now,'family')
  const first = await disk()
  assert.deepEqual(find(first,'figma').costEvents, [soon,figma])
  assert.equal(find(first,'github').mailSync,undefined)
  await service.refreshAll(now,'play')
  await open().refreshAll(hours(1),'family')
  const result = await open().list(hours(1))
  const exported = find(result,'figma')
  assert.deepEqual(exported.forecast.events,[figma])
  assert.equal(exported.forecast.date,soon.date)
  assert.equal(exported.costEvents,undefined)
  assert.equal(exported.costSamples,undefined)
  assert.deepEqual(find(result,'github').forecast.events,[github])
  assert.equal(find(result,'github').forecast.date,undefined)
  assert.equal(find(await open().list(hours(38)),'figma').forecast.date,undefined)
  fail = true
  await service.refreshAll(hours(2),'family')
  const failed = find(await open().list(hours(2)),'figma')
  assert.equal(failed.forecast.mailSync.ok,false)
  assert.deepEqual(failed.forecast.events,[figma])
  assert.equal(failed.forecast.date,undefined)
  assert.doesNotMatch(JSON.stringify(await disk()), /fake-mail-private/)
})

test('scheduled scans respect retry intervals, manual sources and disabled sources', async t => {
  let hits = 0
  const {service,disk,open} = await setup(t,{costEnv:mail,fetchMail:async () => {
    hits++
    if (hits === 2) throw Error()
    return ['github','resend','figma','railway-volume'].map(id=>mockReceipt(id,id,'2026-12-02'))
  }})
  await service.update('github',{frequency:'manual'},now)
  await service.update('resend',{enabled:false},now)
  await service.refreshScheduled(now)
  await open().refreshScheduled(hours(5.9))
  assert.equal(hits,1)
  const data = await disk()
  for (const id of ['github','resend','railway-volume']) assert.equal(find(data,id).mailSync,undefined)
  assert.equal(find(data,'figma').costEvents.length,1)
  await service.refreshScheduled(hours(6))
  await open().refreshScheduled(hours(6.5))
  assert.equal(hits,2)
  assert.equal(find(await disk(),'figma').mailSync.ok,false)
  await service.refreshScheduled(hours(7))
  assert.equal(hits,3)
  await service.update('figma',{enabled:false},hours(7))
  const paused = find(await service.refreshScheduled(hours(14)),'figma')
  assert.equal(paused.forecast.mailSync.at,hours(7).toISOString())
  assert.equal(paused.forecast.label,'已停用')
  assert.equal(paused.nextRunAt,null)
})

test('structured cost bypasses screenshot collectors, ages from observation time and excludes storage detail', async t => {
  const imported = []
  let screenshots = 0
  const {service,open,disk} = await setup(t,{
    costEnv: railway,
    collectors: {'automatic-screenshot': async () => { screenshots++; throw Error() }},
    importCost: async id => { imported.push(id); return railwayCost(hours(-12)) }
  })
  const result = await service.refreshScheduled(now)
  assert.deepEqual(imported,['railway','railway-volume'])
  assert.equal(screenshots,0)
  const saved = find(result,'railway')
  assert.equal(saved.status,'success')
  assert.equal(saved.directImport,true)
  assert.equal(saved.observation.origin,'api')
  assert.equal(saved.lastSuccessAt,hours(-12).toISOString())
  assert.equal(saved.forecast.current.amount,10)
  assert.equal(saved.forecast.date,'2027-01-01')
  assert.equal(saved.forecast.amount,14)
  assert.equal(find(result,'railway-volume').forecast.detail,true)
  assert.equal(find(result,'railway-volume').forecast.date,undefined)
  await open().refreshScheduled(hours(2))
  assert.equal(imported.length,2)
  const stale = find(await open().list(hours(25)),'railway')
  assert.equal(stale.health.fresh,false)
  assert.equal(stale.forecast.current,null)
  assert.equal(stale.forecast.date,undefined)
  assert.equal(stale.observation.facts.metrics.currentCost.value,10)
  assert.doesNotMatch(JSON.stringify(await disk()),/fake-railway-private/)
})

test('malformed imports, failures and future timestamps never erase prior evidence or confirm future charges', async t => {
  let attempt = 0
  const {service,open,disk} = await setup(t,{ costEnv:railway, importCost:async () => {
    switch (++attempt) {
      case 1: return railwayCost()
      case 2: return { origin:'api', facts:{metrics:{bogus:{value:33}}} }
      case 3: return railwayCost(hours(5))
      default: throw Error('fake-railway-private')
    }
  }})
  await service.refresh('railway',now)
  for (const h of [1,2,3]) {
    await service.refresh('railway',hours(h))
    const source = find(await open().list(hours(h)),'railway')
    assert.equal(source.status,'failed')
    assert.equal(source.observation.observedAt,now.toISOString())
    assert.equal(source.forecast.date,undefined)
    assert.equal(source.forecast.current,null)
  }
  assert.doesNotMatch(JSON.stringify(await disk()),/fake-railway-private/)
})

test('one balance sample per Shanghai day is retained and survives restart for recharge estimates', async t => {
  let balance = 42
  const {service,open,disk} = await setup(t,{collectors:{
    openai: async () => ({origin:'page',facts:{balance,currency:'USD'}})
  }})
  await service.update('openai',{costRule:{kind:'recharge',threshold:10,amount:25,currency:'USD'}},now)
  for (const h of [-50,-48,-24,0]) {
    balance = 30 + 5 * Math.round(-h/24)
    await service.refresh('openai',hours(h))
  }
  const forecast = find(await open().list(now),'openai').forecast
  assert.equal(find(await disk(),'openai').costSamples.length,3)
  assert.equal(forecast.amount,25)
  assert.equal(forecast.date,'2027-01-01')
  assert.equal(forecast.label,'余额推算')
})

test('new successful scan invalidates removed renewal notices while retaining receipts', async t=>{
  let batch=[mockReceipt('notice','figma','2026-12-30','upcoming'),mockReceipt('prior','figma','2026-11-30')]
  const {service,open}=await setup(t,{costEnv:mail,fetchMail:async()=>batch})
  assert.equal(find(await service.refreshScheduled(now),'figma').forecast.amount,5)
  batch=[]
  const updated=find(await open().refreshScheduled(hours(8)),'figma').forecast
  assert.equal(updated.date,undefined)
  assert.equal(updated.events.length,1)
})
