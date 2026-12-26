import assert from 'node:assert/strict'
import test from 'node:test'
import { inspectBillingPage, readBoundBillingFields, parseBillingValue } from './billing-page-reader.mjs'
import { runInNewContext } from 'node:vm'

function examplePage() {
  function node(text='', children=[]) {
    const item={ tagName:'DIV', children, textContent:text+children.map(el=>el.textContent).join(''),
      getBoundingClientRect:()=>({x:0,y:0,width:650,height:45}),matches:()=>false,contains:t=>children.includes(t),
      querySelectorAll:()=>children.flatMap(c=>[c,...c.querySelectorAll()]) }
    for (const child of children) child.parentElement=item
    return item
  }
  const card=(label,amount)=>node('',[node(label),node('¥ '+amount)])
  const root=node('',[card('账户可用额度','22.61'),card('可开票金额','366.75'),card('总待还款金额','0'),card('现金余额','980'),card('本月支出金额\n','3.90')])
  root.matches=s=>s==='.windcc-page__content-main'
  const document={querySelectorAll:()=>[root],querySelector:()=>root}
  const page={ locator:()=>({}),evaluate:async(fn,data)=>runInNewContext('('+fn.toString()+')(data)',{
    document,data,getComputedStyle:()=>({}),location:{hostname:'billing-cost.console.aliyun.com',pathname:'/home'}
  })}
  return {page,root}
}
test('Aliyun account summary matches only the two adjacent CNY fields, even when layout order changes', async()=>{
  const {page,root}=examplePage()
  const view=await inspectBillingPage(page,{currency:'CNY'})
  assert.equal(view.selector,'.windcc-page__content-main')
  assert.equal(view.candidates.length,2)
  assert.equal(view.candidates.find(c=>c.key==='balance').parsed.value,22.61)
  assert.equal(view.candidates.find(c=>c.key==='currentCost').parsed.value,3.9)
  const fields=Object.fromEntries(view.candidates.map(c=>[c.key,{labelText:c.labelText}]))
  root.children.reverse()
  const metrics=await readBoundBillingFields(page,{sourceId:'aliyun',selector:view.selector,fields,currency:'CNY'})
  assert.deepEqual(metrics,{balance:{currency:'CNY',value:22.61},currentCost:{currency:'CNY',value:3.9}})
  assert.equal(parseBillingValue('balance','可开票金额 ¥ 122','CNY'),null)
})
