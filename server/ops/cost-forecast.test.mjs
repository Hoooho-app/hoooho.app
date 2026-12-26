import test from 'node:test'
import assert from 'node:assert/strict'
import { forecastFor } from './cost-forecast.mjs'
import {createBillingCollectors} from './capture-collectors.mjs'
const now=new Date('2026-12-26T18:00Z')
const billing=(id,metrics={},extra={})=>forecastFor({id,enabled:true,status:'success',...extra},{fresh:true,facts:{metrics}},now)
const metric=value=>({value,currency:'USD'})
const rule={kind:'monthly',currency:'USD',amount:6,anchor:'2026-11-30'}

test('registration, subscription expiry and quota deadlines alone never trigger a debit',()=>{
  for (const id of ['godaddy-domain','apple-developer','openai','resend']) {
    const row=billing(id,{dueAt:{value:'2027-01-01'},subscriptionAmount:metric(13),billingPeriodEnd:{value:'2027-01-01'}})
    assert.equal(row.date,undefined)
    assert.equal(row.amount,undefined)
  }
})
test('zero is not missing; account cancellation, previously paid and stale reminders do not repeat',()=>{
  const plan={subscriptionAmount:metric(0),nextChargeAt:{value:'2026-12-27'}}
  const event={date:'2026-12-27',amount:6,currency:'USD'}
  assert.equal(billing('chatgpt-codex',plan).amount,0)
  assert.equal(billing('chatgpt-codex',{...plan,autoRenew:{value:false}},{costRule:rule}).date,undefined)
  assert.equal(billing('chatgpt-codex',plan,{costEvents:[{...event,kind:'paid'}]}).date,undefined)
  assert.equal(billing('figma',{}, {costEvents:[{...event,kind:'upcoming'}]}).amount,undefined)
  assert.equal(billing('figma',{}, {costRule:rule}).days,3)
})
test('only three consecutive stable monthly payments qualify, not invoices, refunds or threshold top-ups',()=>{
  const costEvents=[10,11,12].map(m=>({date:'2026-'+m+'-09',amount:19,currency:'USD',kind:'paid'}))
  const options={costEvents,mailSync:{ok:true,at:now.toISOString()}}
  assert.equal(billing('figma',{},options).date,'2027-01-09')
  assert.equal(billing('openai',{},options).date,undefined)
  for(const kind of ['refund','invoice'])assert.equal(billing('figma',{},{...options,costEvents:[costEvents[0],costEvents[1],{...costEvents[2],kind}]}).amount,undefined)
  assert.equal(billing('figma',{},{...options,costEvents:costEvents.concat({...costEvents[2],kind:'refund'})}).date,undefined)
})
test('Verisign event timezone offsets normalized, bad expiration or mismatched domain rejected',async()=>{
  const read=(ldhName,eventDate)=>createBillingCollectors({fetchImpl:async()=>Response.json({ldhName,events:[{eventAction:'expiration',eventDate}]})}).collectors['godaddy-domain']()
  assert.equal((await read('HOOOHO.COM','2028-07-31T01:00:00+00:00')).facts.dueAt,'2028-07-31T01:00:00.000Z')
  await assert.rejects(read('hoooho.com','2027-02-29'))
  await assert.rejects(read('example.org','2027-02-28'))
})
