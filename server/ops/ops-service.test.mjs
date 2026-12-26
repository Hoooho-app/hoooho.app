import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { OpsService, getNextOpsRunAt, initialBillingSources } from './ops-service.mjs'

const pixel = { name: 'billing.png', type: 'image/png', dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', privacyConfirmed: true }

test('overview counts only enabled sources and uses the Shanghai calendar day', async () => {
  const now = new Date('2026-10-06T00:30:00+08:00')
  const sources = initialBillingSources.map((source, index) => ({ ...source, enabled: index < 2, lastSuccessAt: index === 0 ? '2026-10-05T23:30:00+08:00' : now.toISOString(), status: index === 1 ? 'failed' : index === 2 ? 'relogin' : 'success' }))
  const service = new OpsService({ store: { read: async () => ({ automationPolicyVersion: 2, sources, snapshots: [], inactiveSources: [] }) } })
  assert.deepEqual((await service.list(now)).summary, { total: 2, updatedToday: 1, relogin: 0, failed: 1 })
  sources[1].lastSuccessAt = 'invalid'
  assert.equal((await service.list(now)).summary.updatedToday, 0)
})

test('initializes the focused billing source catalog without credentials', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const result = await new OpsService({ dataDirectory: directory }).list(new Date('2026-09-02T08:00:00+08:00'))
  assert.equal(result.sources.length, 11)
  assert.deepEqual(result.sources.map((item) => item.id), initialBillingSources.map((item) => item.id))
  assert.equal(result.summary.total, 11)
  assert.equal(result.inactiveSources.includes('Vector DB'), true)
  assert.equal(JSON.stringify(result).match(/password|cookie|apiKey|token|secret/gi), null)
})

test('stores a manual image privately and does not expose its storage key', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const service = new OpsService({ dataDirectory: directory })
  const updated = await service.addManualSnapshot('railway', pixel, new Date('2026-09-02T08:05:00+08:00'))
  assert.equal(updated.status, 'success')
  assert.equal(updated.latestSnapshot.method, 'manual-screenshot')
  assert.equal('storageKey' in updated.latestSnapshot, false)
  const image = await service.readSnapshot('railway', updated.latestSnapshot.id)
  assert.equal(image.type, 'image/png')
  assert.equal(image.buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  const persisted = JSON.parse(await readFile(path.join(directory, 'ops', 'billing-sources.json'), 'utf8'))
  assert.equal(persisted.snapshots.length, 1)
  assert.equal(typeof persisted.snapshots[0].storageKey, 'string')
})

test('rejects a manual image before private storage when privacy is not confirmed', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const service = new OpsService({ dataDirectory: directory })
  await assert.rejects(() => service.addManualSnapshot('railway', { ...pixel, privacyConfirmed: false }), (error) => error.code === 'OPS_SNAPSHOT_PRIVACY_CONFIRMATION_REQUIRED')
  await assert.rejects(() => readdir(path.join(directory, 'ops', 'snapshots')), (error) => error.code === 'ENOENT')
  assert.equal((await service.history('railway')).snapshots.length, 0)
})

test('does not store duplicate successful images', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const service = new OpsService({ dataDirectory: directory })
  const first = await service.addManualSnapshot('railway', pixel, new Date('2026-09-02T08:00:00+08:00'))
  const second = await service.addManualSnapshot('railway', pixel, new Date('2026-09-02T09:00:00+08:00'))
  assert.equal(second.latestSnapshot.id, first.latestSnapshot.id)
  assert.equal((await service.history('railway')).snapshots.length, 1)
  assert.equal((await readdir(path.join(directory, 'ops', 'snapshots'))).length, 1)
})

test('failed collection preserves the last successful snapshot and records a safe failure', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const service = new OpsService({ dataDirectory: directory, collectors: { railway: async () => { throw Object.assign(new Error('sensitive provider error'), { code: 'AUTH_REQUIRED' }) } } })
  const attemptTime = new Date(), successTime = new Date(attemptTime.getTime() - 86_400_000)
  const success = await service.addManualSnapshot('railway', pixel, successTime)
  const failed = await service.refresh('railway', attemptTime)
  assert.equal(failed.status, 'relogin')
  assert.equal(failed.latestSnapshot.id, success.latestSnapshot.id)
  assert.equal(failed.lastFailureReason, '登录会话已失效，需要重新授权。')
  const history = await service.history('railway')
  assert.equal(history.snapshots[0].result, 'failed')
  assert.doesNotMatch(JSON.stringify(history), /sensitive provider error/)
})

test('refresh all runs API collectors sequentially and never attempts a browser or reclassifies email sources', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const order = []
  let browserCalls = 0, concurrent = 0, peak = 0
  const api = async item => {
    order.push(item.id)
    peak = Math.max(++concurrent,peak)
    await new Promise(resolve=>setImmediate(resolve))
    concurrent--
    return { origin:'api', facts:{metrics:{currentCost:{value:12, currency:'USD'}}} }
  }
  const service = new OpsService({dataDirectory:directory, costEnv:{},
    collectors:{'automatic-screenshot': async () => { browserCalls++ }, api}})
  await service.create({name:'Manual', platformUrl:'https://example.test/billing', method:'api', frequency:'manual'})
  const result = await service.refreshAll(new Date('2026-09-02T08:00:00+08:00'))
  assert.deepEqual(order, ['aliyun','railway','railway-volume','openai','cloudflare','godaddy-domain','github'])
  assert.equal(browserCalls,0)
  assert.equal(peak,1)
  assert.equal(result.summary.updatedToday,7)
  assert.deepEqual(result.sources.filter(s=>s.method==='mail').map(s=>s.id),['apple-developer','resend','figma','chatgpt-codex'])
  const openai = result.sources.find(item=>item.id==='openai')
  assert.equal(openai.observation.origin,'api')
  assert.equal(openai.latestSnapshot??null,null)
})

test('scheduled refresh respects weekly cadence and pauses sources that need login', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const order = []
  const service = new OpsService({ dataDirectory: directory, collectors: {
    railway: async () => { throw Object.assign(new Error('expired'), { code: 'AUTH_REQUIRED' }) },
    'automatic-screenshot': async (item) => { order.push(item.id); return pixel }, api: async (item) => { order.push(item.id); return pixel }
  } })
  // history() prunes against wall-clock time. Keep this weekly-cadence fixture
  // inside retention without weakening either cadence or login-pause assertions.
  const second=new Date(),first=new Date(second.getTime()-86400000)
  await service.refreshScheduled(first)
  await service.refreshScheduled(second)
  assert.equal(order.filter((id) => id === 'github').length, 1)
  assert.equal((await service.history('railway')).snapshots.length, 1)
})

test('coalesces concurrent refreshes for the same source', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  let calls = 0
  const service = new OpsService({ dataDirectory: directory, collectors: { railway: async () => { calls += 1; await new Promise((resolve) => setTimeout(resolve, 10)); return pixel } } })
  await Promise.all([service.refresh('railway'), service.refresh('railway')])
  assert.equal(calls, 1)
  assert.equal((await service.history('railway')).snapshots.length, 1)
})

test('keeps important snapshots beyond the 30 day retention window', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const service = new OpsService({ dataDirectory: directory })
  const saved = await service.addManualSnapshot('figma', pixel, new Date('2026-07-01T08:00:00Z'))
  await service.updateSnapshot('figma', saved.latestSnapshot.id, { important: true })
  const result = await service.list(new Date('2026-09-02T08:00:00Z'))
  assert.equal(result.sources.find((item) => item.id === 'figma').latestSnapshot.important, true)
})

test('keeps the latest successful snapshot beyond the 30 day retention window', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hoho-billing-'))
  const service = new OpsService({ dataDirectory: directory })
  const saved = await service.addManualSnapshot('railway', pixel, new Date('2026-07-01T08:00:00Z'))
  const result = await service.list(new Date('2026-09-02T08:00:00Z'))
  assert.equal(result.sources.find((item) => item.id === 'railway').latestSnapshot.id, saved.latestSnapshot.id)
  assert.equal((await readdir(path.join(directory, 'ops', 'snapshots'))).length, 1)
})

test('computes the next daily run in the configured timezone', () => {
  assert.equal(getNextOpsRunAt(new Date('2026-09-02T00:01:00Z'), { hour: 8, minute: 0, timeZone: 'Asia/Shanghai' }).toISOString(), '2026-09-03T00:00:00.000Z')
  assert.equal(getNextOpsRunAt(new Date('2026-09-01T23:59:00Z'), { hour: 8, minute: 0, timeZone: 'Asia/Shanghai' }).toISOString(), '2026-09-02T00:00:00.000Z')
})
