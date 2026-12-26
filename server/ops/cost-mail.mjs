// Only request https://www.googleapis.com/auth/gmail.readonly. Never return raw
// headers, links, identifiers, invoice text, recipient addresses or attachments.
import { createHash } from 'node:crypto'

const account = 'https://gmail.googleapis.com/gmail/v1/users/me'
const gmail = account + '/messages'
const providers = {
  'figma.com': 'figma', 'resend.com': 'resend', 'cloudflare.com': 'cloudflare',
  'railway.com': 'railway', 'railway.app': 'railway', 'github.com': 'github',
  'openai.com': 'openai', 'chatgpt.com': 'chatgpt-codex', 'apple.com': 'apple-developer',
  'aliyun.com': 'aliyun', 'alibabacloud.com': 'aliyun',
}
const billingTerms = ['funded', 'receipt', 'invoice', 'renewal', 'payment', 'charged', 'renew', 'refund', 'upcoming', '收据', '发票', '账单', '扣款', '续费', '续订', '退款', '付款', '支付成功']
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']

export function costMailConfigured(env = process.env) {
  return Boolean(env.OPS_GMAIL_ACCESS_TOKEN || (env.OPS_GMAIL_CLIENT_ID && env.OPS_GMAIL_CLIENT_SECRET && env.OPS_GMAIL_REFRESH_TOKEN))
}

async function request(fetchImpl, url, options = {}) {
  try {
    const response = await fetchImpl(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(12_000) })
    if (response.status === 401 || response.status === 403 || response.status === 400) return null
    if (!response.ok) throw Error()
    return await response.json()
  } catch {
    throw new Error('账单邮箱暂不可用，请稍后重试')
  }
}

async function accessToken(env, fetchImpl) {
  if (!env.OPS_GMAIL_REFRESH_TOKEN || !env.OPS_GMAIL_CLIENT_ID || !env.OPS_GMAIL_CLIENT_SECRET) return env.OPS_GMAIL_ACCESS_TOKEN
  const result = await request(fetchImpl, 'https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams({
      client_id: env.OPS_GMAIL_CLIENT_ID, client_secret: env.OPS_GMAIL_CLIENT_SECRET,
      refresh_token: env.OPS_GMAIL_REFRESH_TOKEN, grant_type: 'refresh_token',
    }),
  })
  return result?.access_token
}

function mailBody(payload) {
  let plain = '', html = '', left = 100
  function visit(part, depth) {
    if (!part || depth > 8 || --left < 0 || part.filename || part.body?.attachmentId) return
    if (part.mimeType?.startsWith('multipart/')) {
      for (const child of part.parts || []) visit(child, depth + 1)
      return
    }
    if (!['text/plain','text/html'].includes(part.mimeType)) return
    const data = part.body?.data
    if (typeof data !== 'string' || data.length > 500_000) return
    if (part.mimeType === 'text/plain' && !plain) plain = Buffer.from(data, 'base64url').toString('utf8').trim()
    if (part.mimeType === 'text/html' && !html) html = Buffer.from(data, 'base64url').toString('utf8')
  }
  visit(payload, 0)
  return (plain || html.replace(/<(style|script|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]{0,3000}>/g, ' ').replace(/&(?:nbsp|#160);/gi, ' ').replace(/&#36;/g, '$').replace(/&amp;/g,'&'))
    .replace(/\s+/g,' ').trim().slice(0,30_000)
}

function identify(headers, subject, body) {
  const senders = headers.filter(h => h.name.toLowerCase() === 'from')
  if (senders.length !== 1) return
  const from = senders[0].value.trim().toLowerCase()
  if (/[\r\n,]/.test(from.replace(/"[^"]*"/g,'')) || /notifications@github\.com/.test(from)) return
  const mailbox = from.match(/^[^<>@]*<([^<>@\s]+@[a-z0-9.-]+)>$/)?.[1] || from
  if (!/^[^<>@\s]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(mailbox)) return
  const domain = mailbox.split('@')[1]
  const root = Object.keys(providers).find(key => domain === key || domain.endsWith('.' + key))
  if (!root) return
  // railway.app also hosts customer-controlled subdomains. Receipt mail may
  // come from the root domain; customer deployments are never trusted here.
  if (root === 'railway.app' && domain !== root) return
  const results = headers.filter(h => h.name.toLowerCase() === 'authentication-results' &&
    /^mx\.google\.com\s*;/i.test(h.value.trim()))
  if (results.length !== 1) return
  const auth = results[0].value.split(';').filter(s => /^\s*dmarc\s*=/i.test(s))
  if (auth.length !== 1 || !/^\s*dmarc=pass\b/i.test(auth[0]) ||
      auth[0].match(/\bheader\.from=([^\s;]+)/i)?.[1]?.toLowerCase() !== domain) return
  const text = subject + ' ' + body
  const source = providers[root]
  if (source === 'apple-developer' || source === 'openai') {
    const chat = source === 'apple-developer'
      ? /\bChatGPT\s*(?:Plus|Pro(?:lite)?|Go|Business|Team|订阅)\b|ChatGPT\s*订阅/i.test(text)
      : /\bChatGPT\b|\bCodex\b/i.test(text)
    if (source === 'apple-developer' && /\biCloud\b|Apple (?:Music|TV|One|Arcade|Fitness|News)\b|TestFlight|Xcode Cloud|App Store Connect|\bbuild\s+\d+/i.test(text)) return
    const api = /\bOpenAI API\b|\bAPI (?:usage|credits?|plan|billing)\b|\bplatform\.openai\.com\b/i.test(text)
    const apple = /Apple Developer (?:Program|Membership)\b|Apple\s*开发者计划/i.test(text)
    if (chat && !apple && !api) return 'chatgpt-codex'
    if (source === 'apple-developer' && apple && !chat && !api) return source
    if (source === 'openai' && api && !chat && !apple) return source
    return
  }
  if (source === 'aliyun' && /域名|domain\s+renewal/i.test(text)) {
    if (!/(?:^|[^\w.-])hoooho\.com(?:[^\w.-]|$)/i.test(text)) return
    return 'godaddy-domain'
  }
  return source
}

function classify(subject, body) {
  if (!billingTerms.some(t => subject.toLowerCase().includes(t))) return
  if (/\b(?:build|commit|pull request|workflow|testflight|xcode|deployment)\b|\[github\]|构建|测试版/i.test(subject)) return
  if (/payment (?:was )?(?:unsuccessful|failed|declined)|card was declined|could(?:n't| not) (?:charge|process)|未扣款|支付失败|扣款失败|续费失败|未成功支付|并未收费/i.test(body)) return
  if (/^(?:re|fw|fwd|答复|转发)[:：]|failed|declined|overdue|unpaid|cancell?ed|reminder to pay|pending|estimate|trial|expired|invoice void|失败|未支付|免费试用|已取消|退款申请/i.test(subject)) return
  if (/refund|退款/i.test(subject)) return /amount refunded|refund (?:issued|processed)|已退款|退款成功|退款金额/i.test(body) ? 'refund' : null
  if (/receipt|payment (?:succeeded|received|successful|confirmation)|invoice paid|收据|付款成功|扣款成功|支付成功/i.test(subject)) return 'paid'
  if (/renew|upcoming|will be charged|续费|续订|即将扣款/i.test(subject) &&
      !/not (?:automatically )?renew|won't renew|will not be charged|auto[- ]?renewal (?:is )?(?:off|disabled)|不会续订|取消自动续费|已关闭自动续订/i.test(body) && /auto[- ]?renew|will (?:be charged|renew)|自动续[费订]|将[于在]|下次扣款/i.test(body)) return 'upcoming'
  if (/invoice|发票|账单/i.test(subject)) return 'invoice'
}

const amountLabels = {
  paid: /\b(?:amount paid|total paid|payment amount)\b|实付金额|付款金额|扣款金额|支付金额/gi,
  refund: /\b(?:amount refunded|refund amount)\b|退款金额/gi,
  invoice: /\b(?:amount due|invoice total|total due)\b|应付金额|账单金额/gi,
  upcoming: /\b(?:renewal amount|next payment amount|will be charged(?! on))\b|续费金额|下次扣款金额/gi,
}
function money(body, kind) {
  let labels = [...body.matchAll(amountLabels[kind])]
  if (!labels.length && kind !== 'refund') labels = [...body.matchAll(/\b(?:grand )?total\b|总计|合计金额/gi)]
  const amounts = new Map()
  for (const label of labels) {
    const fragment = body.slice(label.index + label[0].length).slice(0,65)
    const match = fragment.match(/^\s*[:：]?\s*(USD\s*\$?|US\$|\$|CNY\s*[¥￥]?|RMB\s*[¥￥]?|人民币\s*[¥￥]?|[¥￥])?\s*(\d{1,3}(?:,\d{3})+|\d{1,10})(?:\.(\d{1,2}))?(?!\d|[.,]\d)\s*(USD\b|CNY\b|RMB\b|美元|人民币|元)?/i)
    if (!match) return
    if (/^(?:CAD|HKD|TWD|JPY|AUD|EUR|GBP|SGD)\b|^(?:港元|日元|加元|新台币|澳元)/i.test(fragment.slice(match[0].length))) return
    const tags = (match[1] || '') + (match[4] || '')
    const usd = /USD|US\$|美元/i.test(tags)
    const cny = /CNY|RMB|人民币|元/.test(tags.toUpperCase().replace('美元',''))
    if (usd === cny || (cny && tags.includes('$')) || (usd && /[¥￥]/.test(tags))) return
    const amount = Number(match[2].replaceAll(',','') + '.' + (match[3] || '00'))
    if (amount > 0 && Number.isFinite(amount)) amounts.set((usd ? 'USD' : 'CNY') + amount, { amount, currency: usd ? 'USD' : 'CNY' })
  }
  return amounts.size === 1 ? [...amounts.values()][0] : undefined
}

const dateLabels = {
  paid: /\b(?:date paid|paid on|payment date|receipt date)\b|付款日期|扣款时间|支付时间/gi,
  invoice: /\b(?:invoice date|date of issue|issued on)\b|开票日期|出账日期/gi,
  refund: /\b(?:refund date|refunded on)\b|退款时间|退款日期/gi,
  upcoming: /\b(?:next payment date|renewal date|will (?:be charged|(?:auto[- ]?)?renew) on|renews on)\b|下次扣款(?:日期|时间)|自动续费日期|将于/gi,
}
function dateFrom(body, kind) {
  const dates = new Set()
  for (const label of body.matchAll(dateLabels[kind])) {
    const rest = body.slice(label.index + label[0].length).slice(0,45).replace(/^\s*[:：]?\s*/,'')
    const iso = rest.match(/^(20\d\d)[年\/-](\d{1,2})[月\/-](\d{1,2})(?!\d)/)
    const en = rest.match(/^([A-Za-z]{3,9})\.? (\d{1,2}),? (20\d\d)\b/)
    if (!en && !iso) continue
    const [y,m,d] = iso ? iso.slice(1).map(Number) : [+en[3], months.indexOf(en[1].slice(0,3).toLowerCase()) + 1, +en[2]]
    const date = new Date(Date.UTC(y, m-1,d))
    if (date.getUTCMonth() === m-1 && date.getUTCDate() === d) dates.add(date.toISOString().slice(0,10))
  }
  return dates.size === 1 ? [...dates][0] : undefined
}

// Parse messages.get(format=full) only. Connector summaries are not proof of
// sender authenticity and must never be promoted to financial records.
export function parseCostMailMessage(message) {
  const headers = message?.payload?.headers
  if (!Array.isArray(headers) || headers.some(h => typeof h?.name !== 'string' || typeof h.value !== 'string') ||
      headers.filter(h => h.name.toLowerCase() === 'subject').length !== 1) return
  if (message.labelIds?.some(label => ['SPAM','TRASH','DRAFT','SENT'].includes(label))) return
  const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value?.trim()
  if (!subject || typeof message.id !== 'string' || !message.id || !/^\d{12,13}$/.test(String(message.internalDate))) return
  const body = mailBody(message.payload)
  const sourceId = identify(headers,subject,body)
  const topup = sourceId==='openai' && /^Your OpenAI API account has been funded$/i.test(subject) &&
    !/declined|failed|not charged|refund/i.test(body) &&
    body.match(/\bWe charged\s+\$(\d{1,8}\.\d{2})\s+to your credit card\b[^.]{0,100}\bto fund your OpenAI API credit balance/i)
  const kind = topup && Number(topup[1])>0 ? 'review' : classify(subject, body)
  if (!sourceId || !kind) return
  // Apple groups unrelated items on one receipt. Do not attribute the
  // combined payment to a single subscription.
  if (sourceId === 'apple-developer' || (sourceId === 'chatgpt-codex' && headers.some(h => h.name.toLowerCase() === 'from' && /apple\.com/i.test(h.value)))) {
    const values = new Set([...body.matchAll(/(?:US\$|USD|CNY|RMB|[$¥￥])\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:元|美元|CNY|RMB|USD)/gi)]
      .map(m => Number((m[1] || m[2]).replaceAll(',',''))).filter(n => n > 0))
    if (values.size > 1) return
  }
  const value = kind==='review' ? {currency:'UNK',amount:Number(topup[1])} : money(body, kind)
  if (!value) return
  const explicitDate = kind==='review' ? null : dateFrom(body,kind)
  if (kind!=='review' && !explicitDate && (kind === 'upcoming' || body.search(dateLabels[kind]) >= 0)) return
  const received = Number(message.internalDate)
  const observedAt = new Date(received).toISOString()
  const date = explicitDate || new Date(received + 8*3600_000).toISOString().slice(0,10)
  const ref = (subject + ' ' + body).match(/(?:\b(?:invoice|receipt|order)\s*(?:number|no\.?|#)|订单号|发票号码|收据编号)\s*[:：#]?\s*([\w-]{5,60})\b/i)?.[1]
  const id = 'mail-' + createHash('sha256').update([sourceId,kind,ref || message.id,value.amount,value.currency].join(':')).digest('hex').slice(0,32)
  return { id, sourceId, kind, ...value, date, observedAt, dateBasis: explicitDate ? 'document' : 'received' }
}

// Scan a bounded rolling window. Aggregate only the returned records; an empty
// result never means that the connected providers have a zero balance.
export async function collectCostMail({env = process.env, now = new Date(), fetchImpl = fetch} = {}) {
  if (!costMailConfigured(env)) return null
  const token = await accessToken(env,fetchImpl)
  const authError = () => new Error('请检查 Gmail 只读授权和标签设置')
  if (!token) throw authError()
  const headers = { Authorization: 'Bearer ' + token }
  const after = Math.floor(+now / 1000) - 120 * 86400
  const q = ['after:' + after, '{' + Object.keys(providers).map(d => 'from:' + d).join(' ') + '}',
    '{' + billingTerms.map(t => 'subject:' + t).join(' ') + '}', '-from:notifications@github.com'].join(' ')
  const params = new URLSearchParams({q, maxResults:'100', fields:'nextPageToken,messages/id'})
  let labelId = env.OPS_GMAIL_LABEL_ID
  if (!labelId && env.OPS_GMAIL_LABEL_NAME) {
    const labels = await request(fetchImpl, account + '/labels?fields=labels(id,name)', {headers})
    labelId = labels?.labels?.find(label => label.name === env.OPS_GMAIL_LABEL_NAME)?.id
    if (!labelId) throw authError() // never silently broaden to all mailbox labels
  }
  if (labelId) params.set('labelIds', labelId)
  const ids = new Set()
  for (let page = 0; page < 3; page++) {
    const result = await request(fetchImpl, gmail + '?' + params, {headers})
    if (!result) throw authError()
    for (const {id} of result.messages || []) if (/^[\w-]{1,100}$/.test(id)) ids.add(id)
    if (!result.nextPageToken) break
    if (page === 2) throw new Error('账单邮件超过扫描上限，请限定 Gmail 账单标签')
    params.set('pageToken', result.nextPageToken)
  }
  const events = new Map(), queue = [...ids]
  async function read() {
    while (queue.length) {
      const id = queue.shift()
      const row = await request(fetchImpl, gmail + '/' + id + '?format=full', {headers})
      if (!row) throw authError()
      if (labelId && !row.labelIds?.includes(labelId)) continue
      const e = parseCostMailMessage(row)
      if (e && !events.has(e.id)) events.set(e.id, e)
    }
  }
  await Promise.all(Array.from({ length: 4 }, read))
  return [...events.values()].sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}
