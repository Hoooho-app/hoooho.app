import { useState } from 'react'
import type { CostRow, CostRule, Money } from './cashflow-types'
import './cashflow.css'

const access: Record<string, string> = {
  'aliyun':'官方可用额度可能含信用额度。本月账单有延迟。',
  'apple-developer':'仅识别开发者年费，其他 Apple 收据不纳入。',
  'railway':'按工作区读取。估算不含税，可能受套餐、赠额和折扣影响。',
  'railway-volume':'共享 Railway 授权。存储用量按标准价估算，不单独汇总。',
  'openai':'组织 API 实耗按 UTC 月统计。充值凭证不计入用量。',
  'resend':'通过账单邮箱核对订阅、超额用量和续费预告。',
  'cloudflare':'订阅基价不含额外用量和税费。',
  'godaddy-domain':'官方登记到期日与续费日分别记录。',
  'github':'月度净用量不包含所有套餐费用。',
  'figma':'通过账单邮箱核对席位和订阅费用。',
  'chatgpt-codex':'订阅与 API 充值分开，须有可明确归属的收据。'
}
const kind = {review:'充值 · 币种待核验',paid:'已付款',invoice:'已出账',refund:'退款',upcoming:'预告'}
const validMoney = (x:Partial<Money>|null|undefined):x is Money =>
  typeof x?.amount==='number' && Number.isFinite(x.amount) && !!x.currency
const show = (x?:Partial<Money>|null) => validMoney(x)
  ? x.currency+' '+x.amount.toLocaleString('zh-CN',{minimumFractionDigits:2, maximumFractionDigits:6}) : '—'
const day = (s?:string|null) => s ? s.slice(5).replace('-','月')+'日' : '—'
function combine(list: (Partial<Money>|null|undefined)[]) {
  const sums = new Map<string, number>()
  for (const e of list) if (validMoney(e)) sums.set(e.currency,(sums.get(e.currency)||0)+Math.round(e.amount*1e6))
  return [...sums].map(([currency,n])=>show({currency,amount:n/1e6})).join(' / ') || '—'
}

type Save = (id:string, rule:CostRule|null)=>Promise<void>
function EditRule({row,save}:{row:CostRow;save:Save}) {
  const rule = row.costRule
  const [mode,setMode]=useState<CostRule['kind']>(rule?.kind || (row.id==='openai'?'recharge':'monthly'))
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const submit=async(value:CostRule|null) => {
    setBusy(true); setNotice('')
    try {await save(row.id,value);setNotice(value?'已保存预测规则':'已恢复自动判断')}
    catch {setNotice('未保存，请检查规则并重试')}
    finally {setBusy(false)}
  }
  return <form className="cf-editor" onSubmit={event=>{
    event.preventDefault()
    const d=new FormData(event.currentTarget)
    const money={amount:Number(d.get('amount')),currency:String(d.get('currency')).toUpperCase()}
    void submit(mode==='recharge'?{...money,kind:mode,threshold:Number(d.get('threshold'))}:{...money,kind:mode,anchor:String(d.get('anchor'))})
  }}>
    <label>补充预测规则<select value={mode} onChange={e=>{setMode(e.target.value as CostRule['kind']);setNotice('')}}>
      <option value="monthly">每月</option><option value="yearly">每年</option>
      {row.id==='openai' && <option value="recharge">已开启自动充值</option>}
    </select></label>
    {mode==='recharge'?<label>余额低于<input name="threshold" type="number" required min="0" step="0.01" defaultValue={rule?.kind==='recharge'?rule.threshold:''}/></label>:
      <label>首次或下次扣款日<input type="date" name="anchor" required defaultValue={rule&&rule.kind!=='recharge'?rule.anchor:''}/></label>}
    <label>{mode==='recharge'?'充值金额':'周期金额'}<input name="amount" required type="number" min="0.01" max="999999999" step="0.01" defaultValue={rule?.amount}/></label>
    <label>币种<input name="currency" required pattern="[a-zA-Z]{3}" maxLength={3} defaultValue={rule?.currency || row.forecast?.balance?.currency || row.forecast?.currency || ''} placeholder="USD"/></label>
    <button disabled={busy} type="submit">保存规则</button>
    {rule && <button disabled={busy} type="button" onClick={()=>void submit(null)}>清除规则</button>}
    <small role="status">{notice||'仅用于估算。不会修改平台套餐、开通充值或发起付款。'}</small>
  </form>
}

export function Cashflow({rows,save,connect,locate}:{rows:CostRow[];save:Save;connect:(id:string)=>void;locate:(id:string)=>void}) {
  const [mode,setMode]=useState<'all'|'next'|'missing'|'history'>('all')
  const [open,setOpen]=useState('')
  const active=rows.filter(x=>x.enabled&&!x.forecast?.detail)
  const next=active.filter(x=>x.forecast?.days!=null && x.forecast.days>=0 && x.forecast.days<30)
  const missing=active.filter(x=>!x.forecast?.date||!validMoney(x.forecast))
  const history=active.flatMap(x=> (x.forecast?.events||[]).map(e=>({...e,source:x}))).sort((a,b)=>b.date.localeCompare(a.date))
  const paid=history.filter(e=>e.kind==='paid' && e.date.slice(0,7)===e.source.forecast?.today.slice(0,7))
  const refunds=history.filter(e=>e.kind==='refund' && e.date.slice(0,7)===e.source.forecast?.today.slice(0,7))
  const visible=[...(mode==='next'?next:mode==='missing'?missing:rows)].sort((a,b)=>(a.forecast?.days??1e6)-(b.forecast?.days??1e6))
  const selected=visible.find(s=>s.id===open)
  const mail = active.some(s=>s.mailConfigured)
  const failedMail = active.some(s=>s.forecast?.mailSync?.ok===false)
  return <section className="cf-panel" aria-label="扣款总表">
    <header><h2>扣款总表</h2><span>{active[0]?.forecast?.today} · 北京时间</span></header>
    <div className="cf-stats">
      <div><span>未来 30 天预计扣款</span><strong>{combine(next.map(s=>s.forecast))}</strong><small>各来源下一笔 · 已知 {next.filter(s=>validMoney(s.forecast)).length} 笔</small></div>
      <div><span>本月付款凭证</span><strong>{combine(paid)}</strong><small>{paid.length} 笔已识别付款 · 退款另列</small></div>
      <div><span>本月退款凭证</span><strong>{combine(refunds)}</strong><small>{refunds.length} 笔已识别退款</small></div>
      <div><span>日期或金额待核验</span><strong>{missing.length} / {active.length}</strong><small>未计停用来源及存储分项</small></div>
    </div>
    <p className="cf-note">{!mail?'账单邮箱未连接。':failedMail?'最近有邮件同步失败，保留历史记录。':active.some(s=>s.forecast?.mailSync?.ok)?'账单邮箱已读取。':'账单邮箱待首次同步。'} 仅汇总已识别的凭证，发票不代表已扣款。各币种分列，缺失值以 — 显示。</p>
    <nav aria-label="扣款视图">{([['all','来源总表',rows.length],['next','未来 30 天',next.length],['missing','待核验',missing.length],['history','凭证记录',history.length]] as const).map(([key,title,count])=>
      <button type="button" key={key} aria-pressed={mode===key} onClick={()=>{setOpen('');setMode(key)}}>{title} · {count}</button>)}</nav>
    {mode==='history'?<div className="cf-ledger">
      {!history.length && <p>尚未识别到可归属的账单邮件。可从来源总表查看各平台连接状态。</p>}
      {history.map(e=><div key={e.id}><span>{e.date} {e.dateBasis==='received'?'收信':''}</span><b>{e.source.name}</b><span>{kind[e.kind]}</span><b>{e.kind==='review'?'$'+e.amount.toFixed(2):show(e)}</b></div>)}
    </div>:<>
      <div className="cf-grid cf-head"><span>费用来源</span><span>本期费用 / 余额</span><span>预计扣款日</span><span>预计下一笔</span><span>依据与状态</span></div>
      {!visible.length&&<p className="cf-note">此范围暂无符合条件的记录。</p>}
      {visible.map(s=>{
        const f=s.forecast
        return <div key={s.id}>
          <button type="button" className="cf-grid cf-line" aria-expanded={open===s.id} onClick={()=>setOpen(open===s.id?'':s.id)}>
            <b>{s.name}<small>{!s.enabled?'已停用':s.status==='failed'?'同步失败':s.directImport?'官方接口':s.connection?.label??'待核实'}</small></b><span>{show(f?.current)}{f?.balance&&<small>余额 {show(f.balance)}</small>}</span>
            <span>{day(f?.date)}{f?.days!=null && <small>{f.days===0?'今天':f.days+' 天后'}</small>}</span>
            <b>{show(f)}</b><span className="cf-kind" data-missing={!!s.enabled&&!f?.detail&&(!f?.date||!validMoney(f))}>{f?.label||'等待同步'} {open===s.id?'−':'+'}</span>
          </button>
          {selected===s && <div className="cf-detail">
            <b>{f?.reason||'请更新费用来源'}</b>
            {f?.events?.some(e=>e.kind==='review')&&<p>收到 API 充值凭证，币种待核验，未计入合计。请查看凭证记录。</p>}
            <p>{s.directImport?'官方数据 · ':''}{access[s.id] || s.connection?.detail} {s.lastFailureReason}</p>
            {(f?.due||f?.settlement||f?.estimate)&&<p>{f.due&&'到期或应付日 '+f.due+'　'}{f.settlement&&'结算日 '+f.settlement+'　'}{f.estimate&&'预计本期费用 '+show(f.estimate)}</p>}
            <div className="cf-actions">
              <button type="button" onClick={()=>locate(s.id)}>查看来源及更新</button>
              {s.enabled && s.billing?.connectable && <button type="button" onClick={()=>connect(s.id)}>连接设置</button>}
            </div>
            {s.enabled && !f?.detail && <EditRule key={s.id+JSON.stringify(s.costRule)} row={s} save={save}/>}
          </div>}
        </div>
      })}
    </>}
  </section>
}
