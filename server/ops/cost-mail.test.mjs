import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collectCostMail, costMailConfigured, parseCostMailMessage } from './cost-mail.mjs'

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

test('eleven-source catalog has ten payment owners and no separate Volume debit', async () => {
  const scenarios = [
    ['aliyun.com', '阿里云支付成功', '扣款金额 人民币 19.90', 'aliyun'],
    ['aliyun.com', '域名续费付款成功', '域名 hoooho.com 付款金额 120元', 'godaddy-domain'],
    ['email.apple.com', 'Apple 提供的收据', 'Apple Developer Program 总计 CNY 688', 'apple-developer'],
    ['railway.app', 'Receipt', 'Includes Volume 2 USD Total USD 28', 'railway'],
    ['openai.com', 'Your payment confirmation', 'OpenAI API credits Total US$50', 'openai'],
    ['resend.com', 'Payment succeeded', 'Amount paid USD 9', 'resend'],
    ['cloudflare.com', 'Your payment confirmation', 'Total $22.99 USD', 'cloudflare'],
    ['github.com', 'GitHub receipt', 'Total USD 11', 'github'],
    ['figma.com', 'Figma receipt', 'Total USD 17', 'figma'],
    ['apple.com', 'Apple 提供的收据', 'ChatGPT Plus 总计 CNY 148', 'chatgpt-codex'],
  ]
  for (const [domain, subject, text, owner] of scenarios) {
    const msg = fixture(owner,domain,subject,text)
    const row = parseCostMailMessage(msg)
    assert.equal(row?.sourceId,owner)
    assert.equal(row.kind,'paid')
    assert.equal(row.dateBasis,'received')
    assert.equal(row.currency,/CNY|人民币|元/.test(text)?'CNY':'USD')
  }
})

test('Apple unrelated charges, account changes, ambiguous currencies and build mail never generate debits', async () => {
  assert.deepEqual(await run(
    fixture('x1','apple.com','Apple 提供的收据','订阅 会员 付款金额 58元'),
    fixture('x2','apple.com','Apple 提供的收据','iCloud+ ChatGPT 总计 99元'),
    fixture('x3','apple.com','Apple 提供的收据','ChatGPT Plus 68元 其他项目 5元 总计 73元'),
    fixture('x4','apple.com','CardVault -- Build 232 succeeded (qa/family-id-renewal)','Apple Developer Program Auto-renew enabled Renewal date Dec 30, 2026 Renewal amount USD 80'),
    fixture('x5','figma.com','Receipt for payment','Payment failed Total USD 23'),
    fixture('x6','figma.com','Renewal notice','Auto-renewal is off Renewal date May 18, 2027 Renewal amount USD 23'),
    fixture('x7','figma.com','Receipt','Total USD 14 CAD'),
    fixture('x8','github.com','Receipt','Total 68日元'),
    fixture('x9','github.com','Receipt','Total $49'),
    fixture('x10','resend.com','Receipt','Total USD 13.453'),
    fixture('x11','resend.com','Receipt','Total USD 13.45 Total EUR 14.30'),
    fixture('x12','openai.com','Your receipt','OpenAI API and ChatGPT Premium Total USD 120'),
  ),[])
})

test('pure parser requires unambiguous Gmail authentication and vendor ownership', () => {
  const receipt = () => fixture('r','github.com','Your receipt','Total USD 42')
  const missing = receipt(), duplicate = receipt(), mismatch = receipt(), ambiguous = receipt()
  missing.payload.headers.splice(1,1)
  duplicate.payload.headers.push(duplicate.payload.headers[1])
  mismatch.payload.headers[1].value = 'mx.google.com; dmarc=pass header.from=other.org'
  ambiguous.payload.headers[1].value += '; dmarc=fail header.from=github.com'
  for (const message of [
    { subject:'Your receipt', snippet:'Total USD 42', from_:'billing@github.com' },
    missing, duplicate, mismatch, ambiguous, {...receipt(),labelIds:['SPAM']},
    fixture('r','customer.up.railway.app','Your receipt','Total USD 42'),
  ]) assert.equal(parseCostMailMessage(message),undefined)
})

test('label name configuration resolves once and never falls back to all mail', async () => {
  const settings = {...env,OPS_GMAIL_LABEL_NAME:'费用/收据'}
  const messages = [fixture('valid','resend.com','Receipt','Total USD 3'),fixture('without','github.com','Receipt','Total USD 9')]
  messages[0].labelIds = ['Label_4']
  const events = await collectCostMail({env:settings,now,fetchImpl:async(url,opts)=>{
    const parsed = new URL(url)
    if (parsed.pathname.endsWith('/labels')) return Response.json({labels:[{name:'费用/收据',id:'Label_4'}]})
    if (parsed.pathname.endsWith('/messages')) assert.equal(parsed.searchParams.get('labelIds'),'Label_4')
    return fake(messages)(url,opts)
  }})
  assert.deepEqual(events.map(e=>e.sourceId),['resend'])
  let count = 0
  await assert.rejects(collectCostMail({env:settings,now,fetchImpl:async()=>{
    count++
    return Response.json({labels:[]})
  }}),/标签/)
  assert.equal(count,1)
})

test('an explicit API top-up using only $ is a review record, never a payment or usage',()=>{
  const e=fixture('test-funded','tm.openai.com','Your OpenAI API account has been funded',
    'We charged $8.50 to your credit card ending in **** to fund your OpenAI API credit balance.')
  const row=parseCostMailMessage(e)
  assert.equal(row.kind,'review');assert.equal(row.currency,'UNK')
  assert.equal(row.amount,8.5);assert.equal(row.sourceId,'openai')
  assert.doesNotMatch(JSON.stringify(row),/credit card|ending|test-funded|@/)
})
