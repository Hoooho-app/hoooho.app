import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collectCostMail, costMailConfigured } from './cost-mail.mjs'

const env = { OPS_GMAIL_ACCESS_TOKEN: 'fake-private-token' }
const now = new Date('2026-12-27T00:00:00Z')
function fixture(id, domain, subject, body, auth = 'pass', mimeType = 'text/plain') {
  return { id, internalDate: String(+now), payload: {
    mimeType, headers: [
      {name: 'From', value: 'Billing <billing@' + domain + '>'},
      {name: 'Authentication-Results', value: 'mx.google.com; dmarc=' + auth + ' (p=none) header.from=' + domain},
      {name: 'Subject', value: subject},
    ], body: {data: Buffer.from(body).toString('base64url')},
  }}
}

function fake(messages) {
  return async (url, options) => {
    const path = new URL(url)
    assert.equal(path.hostname,'gmail.googleapis.com')
    assert.equal(options.headers.Authorization, 'Bearer ' + env.OPS_GMAIL_ACCESS_TOKEN)
    assert.equal(options.redirect,'error')
    assert.equal(options.method, undefined)
    const id = path.pathname.split('/').at(-1)
    const result = id === 'messages' ? { messages: messages.map(m=>({id:m.id})) } : messages.find(m=>m.id===id)
    return Response.json(result)
  }
}
const run = (...messages) => collectCostMail({env,now,fetchImpl:fake(messages)})
test('mail is opt in and access failures cannot disclose secrets', async () => {
  assert.equal(costMailConfigured({}),false)
  assert.equal(await collectCostMail({env:{},fetchImpl: fake([])}),null)
  await assert.rejects(collectCostMail({env,fetchImpl: async ()=>{ throw Error('secret') }}),/^(Error: )?账单邮箱暂不可用，请稍后重试$/)
  await assert.rejects(collectCostMail({env,fetchImpl: async ()=>new Response('secret',{status:403})}),/Gmail 只读授权/)
})
test('records only supported, authenticated explicit invoices and payments', async () => {
  const row = fixture('m1','billing.figma.com','Receipt from Figma','Receipt number: PRIVATE-001 Date paid Dec 22, 2026 Amount paid $16.20 USD')
  const html = fixture('m3','railway.com','Invoice from Railway','<b>Invoice date</b>2026-12-26 <div>Amount due</div>USD&nbsp;1,210.22','pass','text/html')
  const records = await run(row, {...row,id:'m2'}, html)
  assert.deepEqual(records.map(x=>[x.sourceId,x.kind,x.amount,x.currency,x.date,x.dateBasis]),[
    ['figma','paid',16.2,'USD','2026-12-22','document'],['railway','invoice',1210.22,'USD','2026-12-26','document'],
  ])
  assert.doesNotMatch(JSON.stringify(records), /PRIVATE|billing@|token|receipt number/i)
  assert.equal((await run(row))[0].id, records[0].id)
})
test('Apple receipts and multi-account products require explicit disambiguation', async () => {
  const records = await run(
    fixture('a1','email.apple.com','Apple 提供的收据','游戏订阅 总计 CNY 98.00'),
    fixture('a2','email.apple.com','Apple 提供的收据','Apple Developer Program ¥688 游戏订阅 ¥98 总计 CNY 786.00'),
    fixture('a3','email.apple.com','Apple 提供的收据','Apple Developer Program 付款日期 2026年12月22日 总计 CNY 688.00'),
    fixture('a4','openai.com','Receipt from OpenAI','Total USD 28'),
    fixture('a5','openai.com','Receipt from OpenAI','ChatGPT Plus Total USD 20'),
    fixture('a6','openai.com','Receipt from OpenAI','OpenAI API Credits Total USD 5'),
    fixture('a7','aliyun.com','扣款成功','其他域名 example.com 扣款金额 92元'),
    fixture('a8','aliyun.com','扣款成功','域名 hoooho.com 扣款金额 92元'),
  )
  assert.deepEqual(records.map(r=>r.sourceId).sort(),['apple-developer','chatgpt-codex','godaddy-domain','openai'])
})
test('rejects unsupported and ambiguous currency, subjects, spoofed messages, absent dates', async () => {
  assert.deepEqual(await run(
    fixture('r1','github.com','Payment failed','Total USD 20'),
    fixture('r2','figma.com.evil.net','Receipt','Total USD 20'),
    fixture('r3','resend.com','Receipt','Total USD 20','fail'),
    fixture('r4','github.com','Receipt','Total ¥98'),
    fixture('r5','github.com','Receipt','Total USD 7 Total USD 8'),
    fixture('r6','resend.com','Your upcoming charge','Will be charged USD 10'),
    fixture('r7','cloudflare.com','Your upcoming charge','Will be charged USD 10 Renewal date Feb 31, 2027'),
    fixture('r8','railway.com','Receipt','Date paid 2026-12-32 Amount paid USD 6'),
    fixture('r9','railway.com','Receipt','Date paid 2026-12-32 Amount paid USD 6'),
  ),[])
})
test('does not generate a renewal from a payment or a refund', async () => {
  const [a,b] = await run(
    fixture('r1','github.com','Your subscription will renew','Auto-renew enabled Renewal date January 4, 2027 Renewal amount USD 4'),
    fixture('r2','railway.com','Refund issued','Amount refunded US$8.20'),
  )
  assert.equal(a.kind,'refund')
  assert.equal(a.dateBasis,'received')
  assert.equal(b.kind,'upcoming')
  assert.equal(b.date,'2027-01-04')
})
test('refresh token and label-scoped pagination are supported',async()=>{
  let calls = 0
  const creds={OPS_GMAIL_CLIENT_ID:'client',OPS_GMAIL_CLIENT_SECRET:'secret',OPS_GMAIL_REFRESH_TOKEN:'refresh',OPS_GMAIL_LABEL_ID:'Label_2'}
  assert.deepEqual(await collectCostMail({env:creds, now, fetchImpl: async (url,options)=>{
    calls++
    if(calls===1){
      assert.equal(url,'https://oauth2.googleapis.com/token')
      assert.equal(options.method,'POST')
      assert.equal(options.body.get('grant_type'),'refresh_token')
      return Response.json({access_token:'token'})
    }
    assert.equal(new URL(url).searchParams.get('labelIds'),'Label_2')
    assert.equal(options.headers.Authorization,'Bearer token')
    if(calls===2) return Response.json({nextPageToken:'more'})
    assert.equal(new URL(url).searchParams.get('pageToken'),'more')
    return Response.json({})
  }}),[])
  assert.equal(calls,3)
})
