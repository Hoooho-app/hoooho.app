import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { gmailScript, gmailManifest } from './cost-gmail-script.mjs'
import { parseCostMailMessage } from './cost-mail.mjs'

const endpoint = 'https://hoooho.com/api/ops/billing-ingest/gmail'
const key = 'HOOOHO_BILLING_TOKEN'
const copy = x => JSON.parse(JSON.stringify(x))
const receipt = (id, domain, subject, body, extra={}) => ({
  id, internalDate:'1798300800000', payload:{
    mimeType:'text/plain',headers:[
      {name:'From',value:'Private User <private@' + domain + '>'},
      {name:'Subject',value:subject},
      {name:'Authentication-Results',value:'mx.google.com; dmarc=pass header.from=' + domain},
    ],
    body:{data:Buffer.from(body).toString('base64url')},
  }, ...extra,
})

function harness(rows=[], overrides={}) {
  const token=randomBytes(32).toString('base64url')
  const props=new Map([[key,token]]), posts=[], reads=[], timers=[]
  let locked=false
  const app={
    Gmail:{Users:{Labels:{list:()=>({labels:[{id:'label-1',name:'费用'}]})},Messages:{
      list(user,query) {
        reads.push({user,query:copy(query)})
        if (overrides.list) return overrides.list(user,query)
        return {messages:rows.map(({id})=>({id}))}
      },
      get(user,id,query) {
        reads.push({user,id,query:copy(query)})
        return overrides.get ? overrides.get(user,id) : rows.find(r=>r.id===id)
      },
    }}},
    Utilities:{
      DigestAlgorithm:{SHA_256:'sha256'}, Charset:{UTF_8:'utf8'},
      computeDigest:(algorithm,value,encoding)=>Array.from(new Int8Array(createHash(algorithm).update(value,encoding).digest())),
      base64DecodeWebSafe(s) { if(s.length%4) throw Error('padding'); return Buffer.from(s,'base64url') },
      newBlob:data=>({getDataAsString:encoding=>data.toString(encoding)}),
    },
    UrlFetchApp:{fetch(url,opts) {
      posts.push({url,...copy(opts)})
      if (overrides.fail) throw Error('private details ' + token)
      return {getResponseCode:()=>overrides.code??200, getContentText:()=>overrides.body??'{"ok":true}'}
    }},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),deleteProperty:k=>props.delete(k)})},
    LockService:{getScriptLock:()=>({tryLock(){if (locked) return false; locked=true;return true},releaseLock(){locked=false}})},
    ScriptApp:{
      EventType:{CLOCK:'clock'},getProjectTriggers:()=>timers.slice(),
      newTrigger(handler) {
        const timer={getHandlerFunction:()=>handler,getEventType:()=> 'clock'}
        return {
          timeBased(){return this}, atHour(h){timer.hour=h;return this},everyDays(d){timer.days=d;return this},
          inTimezone(z){timer.zone=z;return this},create(){timers.push(timer)},
        }
      },
      deleteTrigger(timer){timers.splice(timers.indexOf(timer),1)},
    },
  }
  runInNewContext(gmailScript(),app)
  return {app,token,posts,props,reads,timers}
}

test('manifest limits scopes and URL. Bundled parser has no OAuth exchange or environment dependencies',()=>{
  assert.deepEqual(gmailManifest.oauthScopes.map(s=>s.split('/').pop()),['gmail.readonly','script.external_request','script.scriptapp'])
  assert.deepEqual(gmailManifest.urlFetchWhitelist,[endpoint])
  assert.deepEqual(gmailManifest.dependencies.enabledAdvancedServices,[{userSymbol:'Gmail',version:'v1',serviceId:'gmail'}])
  assert.doesNotMatch(gmailScript(), /process\.env|\bBuffer\b|createHash\(|getOAuthToken|GmailApp\.|console\.|Logger\.|OPS_GMAIL_|refresh_token|https?:\/\/(?!hoooho\.com)/)
})

test('same source as Node, deterministic hashes, candidate filtering, no raw data reaches dashboard',()=>{
  const a=receipt('private-1','figma.com','Receipt','Invoice number: PRIVATE-1234 Amount paid USD 19.99')
  const rows=[
    a,{...a,id:'private-2'},
    receipt('private-3','aliyun.com','域名续费付款成功','域名 hoooho.com 付款金额 120元'),
    receipt('private-4','apple.com','Apple 提供的收据','iCloud+ Total USD 20'),
    receipt('private-5','openai.com','Your account has been funded','OpenAI API credits Total $25'),
    receipt('private-6','github.com','Upcoming payment','Auto-renewal enabled Renewal date January 5, 2027 Renewal amount USD 4'),
    receipt('private-7','railway.com','Receipt','Total USD 28',{labelIds:['SPAM']}),
    receipt('private-8','resend.com','Refund issued','Amount refunded US$5'),
    receipt('private-9','railway.com','Invoice','<div>Invoice total</div>USD&nbsp;42'),
  ]
  rows.at(-1).payload.mimeType='text/html'
  const {app,posts,reads,token}=harness(rows)
  const events=[...new Map(rows.map(parseCostMailMessage).filter(Boolean).map(e=>[e.id,e])).values()]
    .sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))
  assert.equal(app.syncBilling(),events.length)
  assert.ok(events.length>=4)
  assert.equal(posts.length,1)
  const post=posts[0]
  assert.equal(post.url,endpoint)
  assert.equal(post.method,'post')
  assert.equal(post.followRedirects,false)
  assert.equal(post.validateHttpsCertificates,true)
  assert.deepEqual(post.headers,{Authorization:'Bearer '+token})
  assert.equal(post.contentType,'application/json')
  const row=JSON.parse(post.payload)
  assert.equal(new Date(row.at).toISOString(),row.at)
  assert.deepEqual(row,{events,at:row.at})
  assert.doesNotMatch(post.payload,/private|@|gmail|invoice number|hoooho\.com|subject|payload|headers/i)
  assert.equal(post.payload.includes(token),false)
  assert.equal(JSON.stringify(reads).includes(token),false)
  assert.ok(reads.every(r=>r.user==='me'))
  assert.match(reads[0].query.q,/from:figma\.com/)
  assert.match(reads[0].query.q,/subject:receipt/)
  assert.equal(reads[0].query.maxResults,100)
  assert.equal(reads[1].query.format,'full')
})

test('successful empty scans acknowledged; setup idempotent and removal preserves unrelated triggers',()=>{
  const {app,props,timers,posts}=harness([])
  const other={getHandlerFunction:()=> 'other'}
  timers.push(other)
  assert.equal(app.setupBilling(),0)
  assert.equal(app.setupBilling(),0)
  assert.deepEqual(JSON.parse(posts[0].payload).events,[])
  assert.equal(timers.length,2)
  assert.equal(timers[1].getHandlerFunction(),'syncBilling')
  assert.deepEqual(copy(timers[1]),{hour:7,days:1,zone:'Asia/Shanghai'})
  app.removeBilling()
  assert.deepEqual(timers,[other])
  assert.equal(props.has(key),false)
  assert.throws(()=>app.syncBilling(),/HOOOHO_BILLING_TOKEN/)
  assert.equal(posts.length,2)
})

test('never POST partial scans, leak server or Gmail errors, or install triggers before acknowledged sync',()=>{
  for(const o of [
    {list:()=>{throw Error('PRIVATE')}}, {list:()=>null}, {get:()=>undefined},
    {list:()=>({messages:Array.from({length:301},(_,i)=>({id:'x'+i}))})},
    {list:()=>({nextPageToken:'another'})},
    {list:()=>({messages:[{id:'../PRIVATE'}]})},
  ]){
    const {app,posts,timers,reads}=harness([{id:'PRIVATE'}],o)
    assert.throws(()=>app.setupBilling(), e=>!e.message.includes('PRIVATE'))
    assert.equal(posts.length+timers.length,0)
    assert.ok(reads.length<=3)
  }
  for(const o of [{fail:true},{code:307},{code:403},{code:500},{body:'PRIVATE'},{body:'{"ok":false}'}]){
    const {app,token,timers,posts}=harness([],o)
    assert.throws(()=>app.setupBilling(),e=>!e.message.includes('PRIVATE')&&!e.message.includes(token))
    assert.equal(timers.length,0)
    assert.equal(posts.length,1)
  }
})

test('label filter survives pagination, no fallback to another label or the entire inbox',()=>{
  const msg=receipt('a','figma.com','Receipt','Total USD 8',{labelIds:['label-1']})
  const {app,props,posts,reads}=harness([msg,{...msg,id:'b',labelIds:[]}],{
    list:(_,q)=>q.pageToken?{messages:[{id:'b'}]}:{messages:[{id:'a'}],nextPageToken:'next'},
  })
  props.set('HOOOHO_BILLING_LABEL_NAME','未知')
  assert.throws(()=>app.setupBilling(),/标签/)
  assert.equal(posts.length+reads.length,0)
  props.set('HOOOHO_BILLING_LABEL_NAME','费用')
  assert.equal(app.setupBilling(),1)
  assert.deepEqual(reads[1].query.labelIds,['label-1'])
  assert.equal(reads[1].query.pageToken,'next')
})
