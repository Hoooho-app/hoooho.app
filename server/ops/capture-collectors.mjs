import { cleanBillingFacts } from './billing-health.mjs'
const fail = code => Object.assign(new Error('Billing collection unavailable'), { code })
export function parseBillingFields(values, config = {}) {
  const numeric = value => typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.replace(/,/g, '').trim()) ? Number(value.replace(/,/g, '').trim()) : null
  const money = value => { if (typeof value !== 'string') return null; const symbol = { USD: '$', CNY: '¥', EUR: '€', GBP: '£', JPY: '¥' }[config.currency]; let text = value.trim(); if (text.startsWith(config.currency + ' ')) text = text.slice(4); if (symbol && text.startsWith(symbol)) text = text.slice(symbol.length); return numeric(text) }
  let dueAt = values.dueAt?.trim()
  if (config.dateFormat === 'MM/DD/YYYY' || config.dateFormat === 'DD/MM/YYYY') { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dueAt || ''); dueAt = m ? `${m[3]}-${config.dateFormat === 'MM/DD/YYYY' ? m[1] : m[2]}-${config.dateFormat === 'MM/DD/YYYY' ? m[2] : m[1]}` : null }
  return cleanBillingFacts({ dueAt, dueKind: config.dueKind, balance: money(values.balance), lowBalanceThreshold: config.lowBalanceThreshold,
    currency: config.currency, quotaRemaining: numeric(values.quotaRemaining), quotaLimit: numeric(values.quotaLimit), quotaUnit: config.quotaUnit, plan: values.plan,
    autoRenew: values.autoRenew === config.autoRenewTrueText && Boolean(config.autoRenewTrueText) ? true : values.autoRenew === config.autoRenewFalseText && Boolean(config.autoRenewFalseText) ? false : null })
}
export function createBillingCollectors({ fetchImpl = fetch } = {}) {
  const status = item => item.id === 'godaddy-domain'
    ? { state:'ready', label:'官方域名到期记录', detail:'域名到期时间不等于扣款日。' }
    : { state:'unconfigured', label:'待接入', detail:'请连接官方接口或账单邮箱。' }
  const domain = async () => {
    const response = await fetchImpl('https://rdap.verisign.com/com/v1/domain/hoooho.com', { signal: AbortSignal.timeout(15000), redirect: 'error', headers: { Accept: 'application/rdap+json' } })
    if (!response.ok) throw fail('COLLECTOR_FAILED')
    const body = await response.json()
    const dueAt = body.events?.find(e => e.eventAction === 'expiration')?.eventDate
    if ((body.ldhName != null && String(body.ldhName).toLowerCase() !== 'hoooho.com') ||
        typeof dueAt !== 'string' || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.test(dueAt) ||
        !Number.isFinite(Date.parse(dueAt)) || !cleanBillingFacts({dueAt:dueAt.slice(0,10)}).dueAt) throw fail('COLLECTOR_FAILED')
    return { facts: cleanBillingFacts({ dueAt: dueAt.length===10 || dueAt.endsWith('Z') ? dueAt : new Date(dueAt).toISOString(), dueKind: 'domain-expiry' }), origin: 'api', evidenceUrl: 'https://rdap.verisign.com/com/v1/domain/hoooho.com' }
  }
  return { collectors: { 'godaddy-domain': domain }, status }
}
