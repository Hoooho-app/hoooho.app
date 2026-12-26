import { readFileSync } from 'node:fs'

const endpoint = 'https://hoooho.com/api/ops/billing-ingest/gmail'

export const gmailManifest = {
  timeZone: 'Asia/Shanghai',
  runtimeVersion: 'V8',
  dependencies: { enabledAdvancedServices: [{ userSymbol: 'Gmail', version: 'v1', serviceId: 'gmail' }] },
  oauthScopes: [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/script.external_request',
    'https://www.googleapis.com/auth/script.scriptapp',
  ],
  urlFetchWhitelist: [endpoint],
}

// Only share the local, pure parser. The Node OAuth code, env and HTTP client
// must never enter the script downloaded by the owner.
function parserSource() {
  const text = readFileSync(new URL('./cost-mail.mjs', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const take = (start, stop) => {
    const a = text.indexOf(start), b = text.indexOf(stop, a)
    if (a < 0 || b <= a) throw Error('邮件解析接口已变更，请复核脚本生成器')
    return text.slice(a,b)
  }
  const parser = (take('const providers =', 'export function costMailConfigured') +
    take('function mailBody(', '// Scan a bounded rolling window'))
    .replace('export function parseCostMailMessage', 'function parseCostMailMessage')
    .replaceAll("Buffer.from(data, 'base64url').toString('utf8')", 'decodeBody_(data)')
    .replace("createHash('sha256').update(", 'digest_(')
    .replace(".digest('hex')", '')
    .replaceAll(".replaceAll(',','')", ".replace(/,/g,'')")
    .replace(/(\d)_(?=\d)/g, '$1')
  if (/\b(?:Buffer|createHash|process\s*\.|fetch|async|require|import|export|UrlFetchApp|GmailApp|ScriptApp|console|Logger)\b/.test(parser) ||
      !parser.includes('function parseCostMailMessage(') || !parser.includes('digest_(') || !parser.includes('decodeBody_(')) {
    throw Error('邮件解析器无法安全地在 Apps Script 运行')
  }
  return parser
}

// The functions below are serialized as ordinary top-level Apps Script V8
// functions. Gmail v1 uses the advanced service, not a forwarded OAuth token.
function decodeBody_(s) {
  const bytes = Utilities.base64DecodeWebSafe(s + '='.repeat((4-s.length%4)%4))
  return Utilities.newBlob(bytes).getDataAsString('UTF-8')
}

function digest_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(n => ('0' + (n & 255).toString(16)).slice(-2)).join('')
}

function googleRead_(fn) {
  // Do not propagate Gmail service errors containing message IDs or queries.
  try { return fn() }
  catch (_) { throw Error('Gmail 读取失败，请检查只读授权、Gmail API 及当日配额') }
}

function collectBilling_(label) {
  const started = Date.now()
  const checkTime = () => {
    if (Date.now()-started > 270000) throw Error('账单邮件读取超时，请设置更精确的账单标签后重试')
  }
  const q = ['after:' + (Math.floor(started/1000) - 120*86400),
    '{' + Object.keys(providers).map(d=>'from:' + d).join(' ') + '}',
    '{' + billingTerms.map(t=>'subject:' + t).join(' ') + '}', '-from:notifications@github.com'].join(' ')
  const opts = {q, maxResults:100, fields:'nextPageToken,messages/id,resultSizeEstimate'}
  if (label) {
    const result = googleRead_(() => Gmail.Users.Labels.list('me', {fields:'labels(id,name)'}))
    const match = result && result.labels && result.labels.find(item=>item.name===label)
    if (!match || !match.id) throw Error('找不到指定的 Gmail 账单标签，未扩大读取范围')
    opts.labelIds = [match.id]
  }
  const ids = new Set()
  for (let page = 0; page < 3; page++) {
    checkTime()
    const result = googleRead_(() => Gmail.Users.Messages.list('me', opts))
    if (!result || typeof result !== 'object' || Array.isArray(result) ||
        (result.messages !== undefined && !Array.isArray(result.messages)) ||
        (!result.messages && result.resultSizeEstimate > 0)) throw Error('Gmail 未返回有效的列表')
    for (const message of result.messages || []) {
      if (!message || typeof message.id !== 'string' || !/^[\w-]{1,100}$/.test(message.id))
        throw Error('Gmail 未返回有效的邮件索引')
      ids.add(message.id)
    }
    if (ids.size > 300 || (page === 2 && result.nextPageToken))
      throw Error('超过每次 300 封的扫描上限，请设置 HOOOHO_BILLING_LABEL_NAME 限定账单标签')
    if (!result.nextPageToken) break
    opts.pageToken = result.nextPageToken
  }
  const events = new Map()
  for (const key of ids) {
    checkTime()
    const msg = googleRead_(() => Gmail.Users.Messages.get('me', key, {
      format:'full', fields:'id,internalDate,labelIds,payload'
    }))
    if (!msg || msg.id !== key || !msg.payload || !Array.isArray(msg.payload.headers) || !msg.internalDate)
      throw Error('Gmail 邮件读取不完整，未上传任何记录')
    if (label && !(msg.labelIds || []).includes(opts.labelIds[0])) continue
    let e
    try { e = parseCostMailMessage(msg) }
    catch (_) { throw Error('账单邮件解析失败，未上传任何记录') }
    if (!e || events.has(e.id)) continue
    const {id,sourceId,kind,date,dateBasis,amount,currency,observedAt} = e
    events.set(id, {id,sourceId,kind,date,dateBasis,amount,currency,observedAt})
  }
  checkTime()
  return [...events.values()].sort((a,b)=>a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

function deliverBilling_() {
  const settings = PropertiesService.getScriptProperties()
  const token = settings.getProperty('HOOOHO_BILLING_TOKEN')
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token))
    throw Error('请先在脚本属性设置 HOOOHO_BILLING_TOKEN，使用总控台生成的 43 位连接码')
  const events = collectBilling_(settings.getProperty('HOOOHO_BILLING_LABEL_NAME'))
  let response
  try {
    response = UrlFetchApp.fetch(BILLING_POST_URL, {
      method:'post', contentType:'application/json', followRedirects:false,
      validateHttpsCertificates:true, muteHttpExceptions:true,
      headers:{Authorization:'Bearer ' + token},
      payload:JSON.stringify({events, at:new Date().toISOString()}),
    })
  } catch (_) { throw Error('连接总控台失败，未确认入账') }
  const code = response.getResponseCode()
  if (code < 200 || code >= 300) {
    if (code === 401 || code === 403) throw Error('总控台拒绝连接，请核对脚本属性中的连接码')
    throw Error('总控台拒绝同步，HTTP ' + code)
  }
  let ok
  try { ok = JSON.parse(response.getContentText()).ok === true }
  catch (_) { throw Error('总控台回执无效，未确认入账') }
  if (!ok) throw Error('总控台未确认入账')
  return events.length
}

function billingTimers_() {
  return ScriptApp.getProjectTriggers().filter(t =>
    t.getHandlerFunction() === 'syncBilling' && t.getEventType() === ScriptApp.EventType.CLOCK)
}

function runBilling_(setup) {
  const lock = LockService.getScriptLock()
  if (!lock.tryLock(1000)) throw Error('账单同步正在进行中')
  try {
    const count = deliverBilling_()
    if (setup) {
      const timers = billingTimers_()
      if (!timers.length) ScriptApp.newTrigger('syncBilling').timeBased()
        .atHour(7).everyDays(1).inTimezone('Asia/Shanghai').create()
      for (const redundant of timers.slice(1)) ScriptApp.deleteTrigger(redundant)
    }
    return count
  } finally { lock.releaseLock() }
}

function setupBilling() { return runBilling_(true) }
function syncBilling() { return runBilling_(false) }
function removeBilling() {
  const lock = LockService.getScriptLock()
  if (!lock.tryLock(1000)) throw Error('账单同步正在进行中，请稍后再移除')
  try {
    for (const timer of billingTimers_()) ScriptApp.deleteTrigger(timer)
    PropertiesService.getScriptProperties().deleteProperty('HOOOHO_BILLING_TOKEN')
  } finally { lock.releaseLock() }
}

export function gmailScript() {
  return [
    '// 仅部署在本人的私有 Apps Script 项目中，请勿发布为 Web 应用或共享编辑权。',
    '// 同步安装 appsscript.json。在脚本属性中填写 HOOOHO_BILLING_TOKEN，勿写入代码。',
    '// 可选 HOOOHO_BILLING_LABEL_NAME 精确限定 Gmail 标签。默认查最近 120 天，每次最多 300 封候选邮件。',
    '// 运行 setupBilling 并授权。首次同步获确认后，每日北京时间 7 至 8 点运行。',
    '// syncBilling 立即同步一次。removeBilling 仅移除本脚本的每日同步及连接码，不删除邮箱邮件。',
    'const BILLING_POST_URL = ' + JSON.stringify(endpoint),
    parserSource(), decodeBody_, digest_, googleRead_, collectBilling_, deliverBilling_,
    billingTimers_, runBilling_, setupBilling, syncBilling, removeBilling,
  ].join('\n\n') + '\n'
}
