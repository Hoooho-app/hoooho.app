import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { BillingConnections, billingIngest, checkedBatch, connectionApi } from './cost-connections.mjs'
import { OpsService } from './ops-service.mjs'

async function fixture(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'billing-connections-'))
  t.after(()=>rm(dir,{recursive:true, force:true}))
  return dir
}
const railway = {provider:'railway', values:{OPS_RAILWAY_WORKSPACE:'example', OPS_RAILWAY_API_TOKEN:'private-test-railway-token'}}
const allowance = {origin:'api',facts:{metrics:{currentCost:{currency:'USD',value:0}}}}
const event = {id:'mail-'+'b'.repeat(32), sourceId:'figma', date:'2025-04-01',
  dateBasis:'document', kind:'paid', amount:4, currency:'USD', observedAt:'2025-04-01T00:00:00.000Z'}
const batch = (events=[event], offset=0) => ({events,at:new Date(Date.now()+offset).toISOString()})
const auth = token => 'Bearer '+token
const ingest='/api/ops/billing-ingest/gmail'
const connect='/api/ops/billing-connections'

test('verified access persists privately across restart, includes Railway storage and revokes together',async t=>{
  const root = await fixture(t)
  const calls=[]
  const open = () => new OpsService({dataDirectory:root, costEnv:{}, importCost:async(id,{env})=>{
    calls.push(id)
    assert.equal(env.OPS_RAILWAY_API_TOKEN,railway.values.OPS_RAILWAY_API_TOKEN)
    return allowance
  }})
  const service=open(), responses=[]
  const send = (_,code,result)=>responses.push([code,result])
  assert.equal(await connectionApi({method:'POST'},null,connect,service,async()=>railway,send),true)
  assert.deepEqual(responses,[[200,{ok:true}]])
  assert.deepEqual(calls,['railway','railway','railway-volume'])
  const reopened=open()
  const list = await reopened.list()
  for(const id of ['railway','railway-volume']){
    const row=list.sources.find(s=>s.id===id)
    assert.equal(row.directImport,true)
    assert.equal(row.observation.facts.metrics.currentCost.value,0)
  }
  assert.deepEqual(reopened.connections.status().configured,['railway'])
  const vault=path.join(root,'ops','.billing-private')
  for(const file of ['connections.bin','local.key']) assert.equal((await stat(path.join(vault,file))).mode&0o077,0)
  assert.equal((await stat(vault)).mode&0o077,0)
  for(const data of [await readFile(path.join(root,'ops','billing-sources.json')),await readFile(path.join(vault,'connections.bin')),JSON.stringify([list,reopened.connections.status()])]){
    assert.equal(data.includes(railway.values.OPS_RAILWAY_API_TOKEN),false)
  }
  await reopened.connections.configure({provider:'railway'},true)
  assert.equal((await reopened.get('railway-volume')).directImport,false)
  assert.deepEqual(open().connections.status().configured,[])
})

test('bad credentials, wrong scopes, empty metrics and unrecognized fields cannot replace an authorized source',async t=>{
  const root=await fixture(t)
  let calls=0
  const open=()=>new BillingConnections(root,{},async(id,{env})=>{
    calls++
    if(env.OPS_RAILWAY_API_TOKEN==='invalid')throw Object.assign(Error('sensitive-detail'),{code:'AUTH_REQUIRED'})
    if(env.OPS_RAILWAY_API_TOKEN==='empty')return {facts:{metrics:{}}}
    return allowance
  })
  const c=open()
  await c.configure(railway)
  for (const token of ['invalid','empty']){
    const value={...railway.values,OPS_RAILWAY_API_TOKEN:token}
    await assert.rejects(c.configure({provider:'railway',values:value}),e=>e.status===422&&!e.message.includes('sensitive-detail'))
    assert.equal(open().env.OPS_RAILWAY_API_TOKEN,railway.values.OPS_RAILWAY_API_TOKEN)
  }
  for (const input of [
    {provider:'bad',values:{}}, {provider:'github',values:{OPS_GITHUB_BILLING_TOKEN:'fake'}},
    {provider:'railway',values:{...railway.values,unexpected:'no'}},
    {provider:'railway',values:{...railway.values,OPS_RAILWAY_API_TOKEN:'new\nline'}},
  ]) await assert.rejects(c.configure(input),{status:400})
  assert.equal(calls,3)
  const managed=new BillingConnections(root,{...railway.values,OPS_GMAIL_ACCESS_TOKEN:'server-managed'},async()=>allowance)
  await assert.rejects(managed.configure(railway),{status:400})
  await assert.rejects(managed.configure({provider:'gmail'}),{status:400})
})

test('Gmail ingest requires a dedicated token before reading any body or touching the ledger',async t=>{
  const ops = new OpsService({dataDirectory:await fixture(t),costEnv:{}})
  const {token} = await ops.connections.configure({provider:'gmail'})
  const received=[]
  let reads=0
  const send=(_,status,body)=>received.push([status,body])
  const read=async()=>{ reads++; return batch([]) }
  for (const [method,authorization] of [['POST','Bearer untrusted'],['GET',auth(token)],['POST',undefined],['POST',token]]){
    assert.ok(await billingIngest({method,headers:{authorization}},null,ingest,ops,read,send))
    assert.equal(received.at(-1)[0],401)
  }
  assert.equal(reads,0)
  assert.equal(ops.connections.mailActive,false)
  assert.equal(await billingIngest({method:'POST',headers:{authorization:auth(token)}},null,ingest,ops,read,send),true)
  assert.equal(reads,1)
  assert.deepEqual(received.at(-1),[200,{ok:true,count:0}])
  assert.equal(ops.connections.mailActive,true)
  assert.equal(JSON.stringify(received).includes(token),false)
})

test('Gmail pairing, duplicate receipts, out-of-order batches, restart, key rotation and revocation',async t=>{
  const root=await fixture(t)
  const open=()=>new OpsService({dataDirectory:root,costEnv:{}})
  const ops=open()
  const {token}=await ops.connections.configure({provider:'gmail'})
  assert.match(token,/^[A-Za-z0-9_-]{43}$/)
  assert.equal(ops.connections.status().mailPaired,true)
  assert.equal(ops.connections.status().mailLastSeen,undefined)
  assert.equal(ops.connections.status().configured.includes('gmail'),false)
  const body=batch([{...event,subject:'SENSITIVE',from:'private@example.com'},event])
  const submit=()=>ops.connections.deliver(auth(token),body,ops)
  assert.deepEqual(await Promise.all([submit(),submit()]),[{ok:true,count:1},{ok:true,ignored:true}])
  const again=open()
  assert.equal(again.connections.status().mailLastSeen,body.at)
  assert.ok(again.connections.status().configured.includes('gmail'))
  assert.equal(JSON.stringify(again.connections.status()).includes(token),false)
  assert.deepEqual(await again.connections.deliver(auth(token),batch([], -20000),again),{ok:true,ignored:true})
  await again.connections.deliver(auth(token),batch([{...event,subject:'SENSITIVE'}],1000),again)
  assert.deepEqual((await again.get('figma')).forecast.events,[event])
  assert.equal((await again.get('railway-volume')).mailConfigured,false)
  const disk=await readFile(path.join(root,'ops','billing-sources.json'),'utf8')
  assert.doesNotMatch(disk,/SENSITIVE|private@example/)
  assert.equal(disk.includes(token),false)
  const rotated=await again.connections.configure({provider:'gmail'})
  assert.notEqual(token,rotated.token)
  await assert.rejects(again.connections.deliver(auth(token),batch(),again),{status:401})
  assert.equal(again.connections.allowed(auth(rotated.token)),true)
  await again.connections.configure({provider:'gmail'},true)
  assert.equal(open().connections.status().mailPaired,false)
  await assert.rejects(again.connections.deliver(auth(rotated.token),batch(),again),{status:401})
  assert.deepEqual((await open().get('figma')).forecast.events,[event])
})

test('invalid/oversized batches fail atomically; a failed write can be retried with the same timestamp',async t=>{
  const c=new BillingConnections(await fixture(t),{})
  const {token}=await c.configure({provider:'gmail'})
  let calls=0
  const mock={async applyMail(){calls++;if(calls===1)throw Error('disk unavailable')}}
  const review={...event,kind:'review',sourceId:'openai',currency:'UNK'}
  assert.deepEqual(checkedBatch(batch([review])),[review])
  for(const value of [
    batch([event,{...event,sourceId:'railway-volume'}]), batch([], -900000), batch([],900000),
    batch(Array(301).fill(event)), batch([{...event,amount:-5}]),batch([{...event,date:'2026-02-31'}]),
    batch([{...event,kind:'upcoming',dateBasis:'received'}]),batch([{...event,id:'raw-gmail-id'}]),
    batch([{...review,sourceId:'figma'}]),batch([{...event,currency:'UNK'}]),
  ]) await assert.rejects(c.deliver(auth(token),value,mock),{status:400})
  assert.equal(calls,0)
  const data=batch()
  await assert.rejects(c.deliver(auth(token),data,mock),/disk unavailable/)
  assert.equal(c.mailActive,false)
  assert.deepEqual(await c.deliver(auth(token),data,mock),{ok:true,count:1})
  assert.equal(calls,2)
})

test('retired capture endpoint never forwards old client session requests',async()=>{
  const {handleCaptureApi,CaptureWorkerClient}=await import('./capture-worker-client.mjs')
  const vault=new CaptureWorkerClient({env:{OPS_CAPTURE_WORKER_URL:'https://worker.test'},fetchImpl:()=>assert.fail()})
  await vault.refreshMetadata()
  for(const pathname of ['/api/ops/capture/sessions','/api/ops/capture/runtime/check']){
    let status
    await handleCaptureApi({request:{method:'POST'},response:{},pathname,vault,send:(_,n)=>{status=n}})
    assert.equal(status,410)
  }
})
