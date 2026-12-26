// Calendar dates on vendor receipts keep their labels. Instants use Shanghai time.
const DAY = 86400000
export const dayOf = instant => new Date(instant).toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)
const plus = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && plus(s, 0) === s
const currencyOk = s => typeof s === 'string' && /^[A-Z]{3}$/.test(s)
const okAmount = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n < 1e10
const dateOf = value => isDate(value) ? value : Number.isFinite(Date.parse(value)) ? dayOf(value) : null
const metricMoney = m => okAmount(m?.value) && currencyOk(m.currency) ? {amount: m.value, currency: m.currency} : null

export function parseCostRule(input) {
  if (input === null) return null
  if (!input || !okAmount(input.amount) || !currencyOk(input.currency)) throw new Error('Invalid amount')
  const {kind, amount, currency} = input
  if (kind === 'recharge' && okAmount(input.threshold) && amount > 0) return {kind, amount, currency, threshold: input.threshold}
  if (['monthly','yearly'].includes(kind) && isDate(input.anchor)) return {kind, amount, currency, anchor: input.anchor}
  throw new Error('Invalid cycle')
}

function occurrence(anchor, today, step = 1) {
  const [y,m,d] = anchor.split('-').map(Number)
  const [ty,tm] = today.split('-').map(Number)
  const months = Math.max(0, Math.floor(((ty-y)*12 + tm-m) / step) * step)
  for (const delta of [months, months + step]) {
    const end = new Date(Date.UTC(y, m+delta, 0)).getUTCDate()
    const candidate = new Date(Date.UTC(y, m+delta-1, Math.min(end, d))).toISOString().slice(0,10)
    if (candidate >= today) return candidate
  }
}

// Keep the last verified amounts only. No page text, account IDs or email bodies.
export function rememberCost(item, observation) {
  if (observation === undefined) return {}
  const samples = new Map((item.costSamples || []).map(sample => [sample.date, sample]))
  for (const obs of [item.observation, observation]) {
    if (!obs?.observedAt) continue
    const metrics = obs.facts?.metrics
    const balance = metricMoney(metrics?.balance), cost = metricMoney(metrics?.currentCost)
    if (!balance && !cost) continue
    const date = dayOf(obs.observedAt)
    samples.set(date, {date, balance, cost})
  }
  return {observation, costSamples:[...samples.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-93)}
}

function recurring(paid, today) {
  const [last, prev, first] = paid
  if (!first || ![prev,first].every(p=>p.amount===last.amount && p.currency===last.currency)) return
  const monthly = (a,b) => gap(a.date,b.date) >= 27 && gap(a.date,b.date) <= 32 &&
    Math.abs(gap(occurrence(a.date,plus(a.date,1)),b.date)) <= 2
  if (!monthly(first,prev) || !monthly(prev,last) || gap(last.date,today)>32) return
  const date = occurrence(last.date,plus(last.date,1))
  if (date>=today) return {date,amount:last.amount,currency:last.currency, label:'历史推算', reason:'连续三笔同币种、同金额的月度付款'}
}

function recharge(samples, rule, today) {
  const list = []
  for (const sample of [...samples].reverse()) {
    if (sample.date > today || gap(sample.date,today)>14 || sample.balance?.currency !== rule.currency) break
    if (list.length && list.at(-1).balance.amount > sample.balance.amount) break
    list.push(sample)
  }
  if (!list.length || gap(list[0].date,today)>1) return
  const current = list[0].balance.amount
  if (current < rule.threshold) return {label:'待核验',reason:'余额低于设置阈值，需核对充值状态及限额'}
  if (list.length < 3) return
  const avg = (list.at(-1).balance.amount - current) / gap(list.at(-1).date,list[0].date)
  if (!(avg>0)) return
  const days = Math.floor((current-rule.threshold)/avg)+1
  if (days > 365) return
  return {date:plus(list[0].date,days),amount:rule.amount,currency:rule.currency,label:'余额推算',reason:'按余额下降速度推算低于阈值的日期，未核验充值限额'}
}

export function forecastFor(item, health, now = new Date()) {
  const today = dayOf(now), {id, costRule:rule} = item
  const metrics = health.facts.metrics
  const current = health.fresh && item.status==='success' ? metrics : {}
  const events = [...(item.costEvents || [])].sort((a,b)=>b.date.localeCompare(a.date))
  const paid = events.filter(e=>e.kind==='paid' && e.date<=today)
  const history = events.filter(e => e.kind!=='upcoming' && e.date<=today)
  const recent = item.mailSync?.ok && +now - Date.parse(item.mailSync.at) < 36*3600000
  const detail = id==='railway-volume'
  const base = {
    today, detail, current:metricMoney(current.currentCost), balance:metricMoney(current.balance),
    settlement:dateOf(current.billingPeriodEnd?.value), due:dateOf(current.dueAt?.value),
    estimate:metricMoney(current.estimatedCost), events:history.slice(0,150), mailSync:item.mailSync ?? null
  }
  if (!item.enabled) return {...base,label:'已停用', reason:'暂停采集和预测'}
  if (detail) return {...base,label:'仅明细', reason:'已归入 Railway 工作区，不另计扣款'}
  const alreadyPaid = date => paid.some(e=>e.date===date)
  const upcoming = events.filter(e=>e.kind==='upcoming' && e.date>=today && !alreadyPaid(e.date)).reverse()
  const disabled = current.autoRenew?.value === false
  const nextDate = dateOf(current.nextChargeAt?.value)
  let next
  if (recent && upcoming.length && !disabled) {
    const {date, amount, currency} = upcoming[0]
    next = {date,amount,currency,label:'邮件预告',reason:'来自账单邮件中的明确预扣日期和金额'}
    if (upcoming.some(e=>e.date===date && (e.amount!==amount || e.currency!==currency)) || (nextDate && nextDate!==date)) {
      return {...base,label:'待核验',reason:'预告金额或日期不一致，请核实平台最新账单'}
    }
  } else if (nextDate && nextDate>=today && !alreadyPaid(nextDate) && !disabled) {
    const amount = base.estimate || metricMoney(current.subscriptionAmount)
    next = {date:nextDate, ...amount, label:amount?'平台预测':'仅日期',
      reason:base.estimate?'平台预计费用，尚未实际扣款':amount?'按订阅价估算，未含可能的超额用量':'已读到下次扣款日，缺金额'}
  } else if (id==='railway' && base.settlement>=today && base.estimate && !alreadyPaid(base.settlement)) {
    next = {date:base.settlement, ...base.estimate,label:'账期推算',reason:'以结算日估算，银行扣款时间可能不同'}
  } else if (disabled) {
    return {...base,label:'续订已关',reason:'不推算自动续订，仍需核实按量费用'}
  } else if (rule?.kind==='recharge') {
    if (base.balance) next = recharge(item.costSamples || [], rule, today)
    if (!next) return {...base,label:'待核验',reason:'需同币种近期余额及至少三天有效下降记录'}
  } else if (rule) {
    const date = occurrence(rule.anchor, alreadyPaid(today)?plus(today,1):today, rule.kind==='monthly'?1:12)
    next = {date, amount:rule.amount, currency:rule.currency, label:'规则推算',reason:'按本人设置的周期与金额估算'}
  } else if (recent && ['chatgpt-codex','figma','resend','github','cloudflare'].includes(id) && !events.some(e=>e.kind==='refund' && e.date>=paid[0]?.date)) {
    next = recurring(paid,today)
  }
  if (next) return {...base,...next, days:next.date?gap(today,next.date):null}
  return {...base,label:'待核验',reason:base.due?'仅有到期信息，不推定扣款':base.settlement?'仅有结算期，不推定扣款':health.observedAt && !health.fresh?'上次数据已过期':!health.observedAt?'尚无已核实的账单数据':'缺少可用扣款日期或有效周期'}
}
