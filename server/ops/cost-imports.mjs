// Read-only sources. The billing server must opt in explicitly for each account.
// Never forward child-process errors, credentials or raw responses to the dashboard.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { constants, open, readdir } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { crc32, inflateRawSync } from 'node:zlib'

const run = promisify(execFile)
const fail = (code = 'COST_IMPORT_FORMAT') => Object.assign(new Error('Billing import unavailable'), { code })
const check = ok => { if (!ok) throw fail() }
const money = (value, currency = 'USD') => {
  check(Number.isFinite(value) && Math.abs(value) < 1e12)
  return { value: Math.round(value * 1e6) / 1e6, currency }
}
const billingPeriod = (start, end) => ({
  billingPeriodStart: { value: start }, billingPeriodEnd: { value: end }
})

export function costImportConfigured(id, env = process.env) {
  switch (id) {
    case 'railway':
    case 'railway-volume': return Boolean(env.OPS_RAILWAY_WORKSPACE && env.OPS_RAILWAY_API_TOKEN)
    case 'github': return Boolean(env.OPS_GITHUB_BILLING_TOKEN &&
      (!!env.OPS_GITHUB_BILLING_ORG !== !!env.OPS_GITHUB_BILLING_USER))
    case 'cloudflare': return Boolean(env.OPS_CLOUDFLARE_ACCOUNT_ID && env.OPS_CLOUDFLARE_BILLING_TOKEN)
    case 'aliyun': return Boolean(env.OPS_ALIYUN_BILL_UID && env.OPS_ALIYUN_BILL_DIR)
    default: return false
  }
}

// railwayapp/cli src/commands/usage.rs usage_summary_json, v5.90.6.
// The workspace total already includes Volume. Period end is NOT a confirmed debit date.
async function railway(id, { env, now, signal, runCli = run }) {
  const workspace = env.OPS_RAILWAY_WORKSPACE
  check(/^[A-Za-z0-9_-]{1,100}$/.test(workspace))
  const { stdout } = await runCli('railway', ['usage', '--workspace', workspace, '--period', 'current', '--json'], {
    signal, timeout: 15000, maxBuffer: 1024 * 1024, windowsHide: true,
    env: { PATH: env.PATH, HOME: env.HOME, CI: 'true', RAILWAY_API_TOKEN: env.OPS_RAILWAY_API_TOKEN }
  })
  const data = JSON.parse(stdout)
  check(data.workspace?.id === workspace && data.isCurrentPeriod === true)
  const start = Date.parse(data.billingPeriod?.start), end = Date.parse(data.billingPeriod?.end)
  check(start <= now.getTime() && end > now.getTime())
  const metrics = billingPeriod(new Date(start).toISOString(), new Date(end).toISOString())
  if (id === 'railway-volume') {
    check(Array.isArray(data.lineItems))
    const items = data.lineItems.filter(line => line.label === 'Volume')
    // The CLI omits zero-cost items. Do not infer a zero if the schema changes.
    check(items.length === 1)
    metrics.currentCost = money(items[0].currentUsageDollars)
  } else {
    metrics.currentCost = money(data.currentBillDollars)
    if (data.estimatedBillDollars != null) metrics.estimatedCost = money(data.estimatedBillDollars)
  }
  return { metrics }
}

// GitHub reports net metered usage for a calendar month, excluding other invoices.
async function github({ env, now, fetchImpl, signal }) {
  const org = env.OPS_GITHUB_BILLING_ORG
  const name = org || env.OPS_GITHUB_BILLING_USER
  check(/^[A-Za-z0-9_-]{1,100}$/.test(name))
  const year = now.getUTCFullYear(), month = now.getUTCMonth() + 1
  const path = (org ? 'organizations/' : 'users/') + name + '/settings/billing/usage/summary'
  const response = await fetchImpl('https://api.github.com/' + path + '?year=' + year + '&month=' + month, {
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + env.OPS_GITHUB_BILLING_TOKEN,
      'X-GitHub-Api-Version': '2026-03-10' },
    signal, redirect: 'error'
  })
  if ([401, 403].includes(response.status)) throw fail('AUTH_REQUIRED')
  if (!response.ok || /rel="next"/.test(response.headers.get('link') || '')) throw fail('COST_IMPORT_FAILED')
  const data = await response.json()
  check(data[org ? 'organization' : 'user']?.toLowerCase() === name.toLowerCase())
  check(data.timePeriod?.year === year && data.timePeriod?.month === month && Array.isArray(data.usageItems))
  let total = 0
  for (const item of data.usageItems) {
    check(Number.isFinite(item.netAmount) && (item.currency == null || item.currency === 'USD'))
    total += item.netAmount
  }
  return { metrics: {
    currentCost: money(total),
    ...billingPeriod(new Date(Date.UTC(year, month - 1, 1)).toISOString(),
      new Date(Date.UTC(year, month, 1) - 1).toISOString())
  } }
}

// Cloudflare Billing Read, /accounts/{account_id}/subscriptions. Only the
// nearest batch of directly billed, active subscriptions is reported. A due
// date is not proof of a card debit. No usage, tax or payment is inferred.
async function cloudflare({ env, now, fetchImpl, signal }) {
  const account = env.OPS_CLOUDFLARE_ACCOUNT_ID
  check(/^[a-f0-9]{32}$/i.test(account))
  const seen = new Set(), renewals = []
  let count
  for (let page = 1; ; page++) {
    check(page <= 20)
    const url = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/subscriptions?per_page=50&page=' + page
    const response = await fetchImpl(url, {
      headers: { Authorization: 'Bearer ' + env.OPS_CLOUDFLARE_BILLING_TOKEN, Accept: 'application/json' },
      signal, redirect: 'error'
    })
    if ([401, 403].includes(response.status)) throw fail('AUTH_REQUIRED')
    if (!response.ok) throw fail('COST_IMPORT_FAILED')
    const data = await response.json()
    check(data.success === true && Array.isArray(data.result))
    const info = data.result_info
    if (info) {
      check(info.page === page && info.count === data.result.length)
      if (info.total_count != null) {
        count ??= info.total_count
        check(Number.isInteger(count) && count === info.total_count)
      }
    }
    for (const item of data.result) {
      check(typeof item.id === 'string' && item.id.length && !seen.has(item.id))
      seen.add(item.id)
      if (!['Paid', 'Provisioned'].includes(item.state) || item.rate_plan?.externally_managed ||
          item.rate_plan?.is_contract || item.price === 0) continue
      const end = Date.parse(item.current_period_end)
      check(end > now.getTime() && item.currency === 'USD' && Number.isFinite(item.price) && item.price > 0)
      renewals.push({ end, price: item.price })
    }
    if (count != null) {
      check(seen.size <= count)
      if (seen.size === count) break
      check(data.result.length > 0)
    } else if (data.result.length < (info?.per_page ?? 50)) break
  }
  // An empty response or free-only plan says nothing about metered charges.
  check(renewals.length)
  const first = Math.min(...renewals.map(item => item.end))
  const batch = renewals.filter(item => item.end === first)
  const dueAt = new Date(first).toISOString()
  return { dueAt, dueKind: 'payment', plan: '最近一期订阅基价（' + batch.length + ' 项）', metrics: {
    subscriptionAmount: money(batch.reduce((sum, item) => sum + item.price, 0)),
    billingPeriodEnd: { value: dueAt }
  } }
}

// Aliyun can split one monthly report into CSV parts in a single ZIP.
// Decode in memory, never extract paths. Reject ZIP64, encryption and damaged archives.
const maxSize = 16 * 1024 * 1024
function* csvParts(bytes) {
  const footer = bytes.lastIndexOf(Buffer.from('PK\x05\x06'))
  check(footer >= 0 && footer + 22 + bytes.readUInt16LE(footer + 20) === bytes.length)
  const count = bytes.readUInt16LE(footer + 10)
  check(count > 0 && count <= 64 && bytes.readUInt32LE(footer + 4) === 0 && bytes.readUInt16LE(footer + 8) === count)
  let index = bytes.readUInt32LE(footer + 16), remaining = maxSize
  check(index + bytes.readUInt32LE(footer + 12) === footer)
  const names = new Set()
  for (let i = 0; i < count; i++) {
    check(bytes.readUInt32LE(index) === 0x02014b50 && !(bytes.readUInt16LE(index + 8) & 1))
    const method = bytes.readUInt16LE(index + 10), crc = bytes.readUInt32LE(index + 16)
    const size = bytes.readUInt32LE(index + 20), expanded = bytes.readUInt32LE(index + 24)
    const length = bytes.readUInt16LE(index + 28), local = bytes.readUInt32LE(index + 42)
    const name = bytes.toString('utf8', index + 46, index + 46 + length)
    check(/\.csv$/i.test(name) && !names.has(name) && [0, 8].includes(method) && expanded > 0 && expanded <= remaining)
    names.add(name)
    check(bytes.readUInt32LE(local) === 0x04034b50)
    const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28)
    const content = bytes.subarray(start, start + size)
    const decoded = method === 0 ? content : inflateRawSync(content, { maxOutputLength: expanded })
    check(content.length === size && decoded.length === expanded && crc32(decoded) === crc)
    remaining -= expanded
    index += 46 + length + bytes.readUInt16LE(index + 30) + bytes.readUInt16LE(index + 32)
    yield decoded
  }
  check(index === footer)
}

function* csvRows(bytes) {
  let text
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
  catch { text = new TextDecoder('gb18030', { fatal: true }).decode(bytes) }
  let row = [], field = '', quoted = false
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? '\n'
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++ }
      else quoted = !quoted
    } else if (!quoted && (ch === ',' || ch === '\n')) {
      check(row.length < 1024)
      row.push(field.trim())
      field = ''
      if (ch === '\n') {
        if (row.some(Boolean)) yield row
        row = []
      }
    } else field += ch
  }
  check(!quoted)
}

function sumCSV(bytes, month, totals) {
  const rows = csvRows(bytes), header = rows.next().value
  check(header?.length)
  const column = names => header.findIndex(field => names.includes(field))
  const charge = column(['应付金额', '应付金额（元）', '应付金额(元)', 'PretaxAmount', 'Pretax Amount'])
  const period = column(['账期', '账单月份', 'BillingCycle', 'Billing Cycle'])
  const unit = column(['币种', '货币单位', 'Currency'])
  check(charge !== -1)
  for (const row of rows) {
    check(row.length === header.length)
    if (period !== -1) check(row[period].replace(/^([0-9]{4})[-/]([0-9]{2})$/, '$1$2') === month)
    const currency = unit === -1 ? 'CNY' : ['元', '人民币', 'RMB'].includes(row[unit]) ? 'CNY' : row[unit]
    check(/^[A-Z]{3}$/.test(currency) && (!totals.currency || currency === totals.currency))
    check(/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(row[charge]))
    totals.currency = currency
    totals.value += Number(row[charge].replaceAll(',', ''))
    totals.count++
  }
}

// Read a private OSS subscription via a dedicated read-only ossfs mount.
// BillingItemDetailMonthly overwrites the month-to-date file daily (legacy), or
// emits a new timestamp folder (new console). Never sum snapshots or daily deltas.
async function aliyun({ env, now, signal }) {
  const dir = env.OPS_ALIYUN_BILL_DIR, uid = env.OPS_ALIYUN_BILL_UID, site = env.OPS_ALIYUN_BILL_SITE
  check(isAbsolute(dir) && /^\d+$/.test(uid) && (!site || /^\d+$/.test(site)))
  const local = new Date(now.getTime() + 8 * 3600000)
  const month = local.toISOString().slice(0, 7).replace('-', '')
  const root = await readdir(dir, { withFileTypes: true })
  let folder = dir, files = root
  if (root.some(entry => entry.isDirectory() && entry.name === month)) {
    const current = join(dir, month)
    const newest = (await readdir(current, { withFileTypes: true }))
      .filter(entry => entry.isDirectory() && /^\d{14}$/.test(entry.name) && entry.name.startsWith(month))
      .map(entry => entry.name).sort().at(-1)
    check(newest)
    folder = join(current, newest)
    files = await readdir(folder, { withFileTypes: true })
  }
  const candidates = files.filter(entry => {
    const match = /^(\d+)_(?:(\d*)_)?BillingItemDetailMonthly_(\d{6})\.(csv|zip)$/i.exec(entry.name)
    return entry.isFile() && match?.[1] === uid && (!site || match[2] === site) && match[3] === month
  })
  check(candidates.length === 1)
  const handle = await open(join(folder, candidates[0].name), constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const metadata = await handle.stat()
    check(metadata.isFile() && metadata.size > 0 && metadata.size <= maxSize && metadata.mtimeMs <= now.getTime() + 60000)
    const bytes = await handle.readFile({ signal })
    check(bytes.length === metadata.size)
    const parts = /\.zip$/i.test(candidates[0].name) ? csvParts(bytes) : [bytes]
    const totals = { value: 0, count: 0 }
    for (const data of parts) sumCSV(data, month, totals)
    check(totals.count > 0)
    const start = local.toISOString().slice(0, 7) + '-01'
    const end = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)
    return { observedAt: metadata.mtime.toISOString(), metrics: {
      currentCost: money(totals.value, totals.currency), ...billingPeriod(start, end)
    } }
  } finally { await handle.close() }
}

export async function collectCostImport(id, { env = process.env, now = new Date(), fetchImpl = fetch, signal, runCli } = {}) {
  if (!costImportConfigured(id, env)) return null
  const timeout = AbortSignal.timeout(18000)
  const options = { env, now, fetchImpl, signal: signal ? AbortSignal.any([signal, timeout]) : timeout, runCli }
  try {
    options.signal.throwIfAborted()
    const importers = { aliyun, github, cloudflare }
    const result = await (importers[id] ? importers[id](options) : railway(id, options))
    options.signal.throwIfAborted()
    const { observedAt = now.toISOString(), ...facts } = result
    return { facts, origin: 'api', observedAt }
  } catch (error) {
    if (options.signal.aborted) throw fail('COLLECTOR_TIMEOUT')
    if (['AUTH_REQUIRED', 'COST_IMPORT_FORMAT'].includes(error?.code)) throw fail(error.code)
    throw fail('COST_IMPORT_FAILED')
  }
}
