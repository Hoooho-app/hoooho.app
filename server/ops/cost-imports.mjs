// Read-only sources. The billing server must opt in explicitly for each account.
// Never forward child-process errors, credentials or raw responses to the dashboard.
import { execFile } from 'node:child_process'
import { createHash, createHmac, randomUUID } from 'node:crypto'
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
    case 'openai': return Boolean(env.OPS_OPENAI_ADMIN_KEY)
    case 'aliyun': return Boolean((env.OPS_ALIYUN_BILL_ACCESS_KEY_ID && env.OPS_ALIYUN_BILL_ACCESS_KEY_SECRET) ||
      (env.OPS_ALIYUN_BILL_UID && env.OPS_ALIYUN_BILL_DIR))
    default: return false
  }
}

async function requestJson({ fetchImpl, signal }, url, init) {
  const response = await fetchImpl(url, { ...init, signal, redirect: 'error' })
  if ([401, 403].includes(response.status)) throw fail('AUTH_REQUIRED')
  if (!response.ok) throw fail('COST_IMPORT_FAILED')
  return response.json()
}

// Only the organization costs endpoint. Amount is the net cost in USD, not the
// list price, prepaid credit balance, a ChatGPT subscription or a card charge.
async function openai(options) {
  const { env, now } = options
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000
  const end = Math.floor(now.getTime() / 1000)
  const query = new URLSearchParams({ start_time: start, end_time: end, bucket_width: '1d', limit: 31 })
  const buckets = new Set()
  let total = 0, count = 0
  for (let page = 0; ; page++) {
    check(page < 31 && end > start)
    const data = await requestJson(options, 'https://api.openai.com/v1/organization/costs?' + query, {
      headers: { Authorization: 'Bearer ' + env.OPS_OPENAI_ADMIN_KEY }
    })
    check(data.object === 'page' && Array.isArray(data.data) && typeof data.has_more === 'boolean')
    for (const bucket of data.data) {
      check(Number.isInteger(bucket.start_time) && bucket.start_time >= start && bucket.start_time < end &&
        !buckets.has(bucket.start_time) && Array.isArray(bucket.results))
      buckets.add(bucket.start_time)
      for (const { amount } of bucket.results) {
        check(amount?.currency?.toUpperCase() === 'USD' && Number.isFinite(amount.value))
        total += amount.value
        count++
      }
    }
    if (!data.has_more) break
    check(typeof data.next_page === 'string' && data.next_page.length > 0 && data.next_page !== query.get('page'))
    query.set('page', data.next_page)
  }
  check(count > 0)
  return { metrics: { currentCost: money(total), ...billingPeriod(new Date(start * 1000).toISOString(),
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1).toISOString()) } }
}

// Public Railway GraphQL, using the same measurements and standard USD rates
// as railwayapp/cli v5.90.6. These are usage estimates, not settled invoices.
async function railwayApi(id, options) {
  const { env, now } = options
  const workspace = env.OPS_RAILWAY_WORKSPACE
  const query = async (query, variables = {}) => {
    const response = await requestJson(options, 'https://backboard.railway.com/graphql/v2', {
      method: 'POST', body: JSON.stringify({ query, variables: { workspace, ...variables } }),
      headers: { Authorization: 'Bearer ' + env.OPS_RAILWAY_API_TOKEN, 'Content-Type': 'application/json' }
    })
    if (response.errors?.length || !response.data) throw fail('COST_IMPORT_FAILED')
    return response.data
  }
  const { workspace: entry } = await query(`query($workspace: String!) {
    workspace(workspaceId:$workspace) { id customer { currentUsage billingPeriod { start end } } }
  }`)
  check(entry?.id === workspace && entry.customer?.billingPeriod)
  const { currentUsage, billingPeriod: { start, end } } = entry.customer
  check(Date.parse(start) <= now.getTime() && Date.parse(end) > now.getTime())
  const metrics = billingPeriod(new Date(start).toISOString(), new Date(end).toISOString())
  const rates = { MEMORY_USAGE_GB: 10/43200, CPU_USAGE: 20/43200, NETWORK_TX_GB: 0.05,
    DISK_USAGE_GB: 0.15/43200, BACKUP_USAGE_GB: 0.15/43200 }
  const volume = id === 'railway-volume'
  const measurements = volume ? ['DISK_USAGE_GB'] : Object.keys(rates)
  const sum = (rows, key) => {
    check(Array.isArray(rows) && rows.length > 0)
    return rows.reduce((total, row) => {
      check(measurements.includes(row.measurement) && Number.isFinite(row[key]) && row[key] >= 0)
      return total + rates[row.measurement] * row[key]
    }, 0)
  }
  if (!volume && currentUsage != null) metrics.currentCost = money(currentUsage)
  try {
    const data = await query(`query($workspace: String!, $measurements: [MetricMeasurement!]!, $start: DateTime!, $end: DateTime!) {
      usage(workspaceId:$workspace, measurements:$measurements, groupBy:[PROJECT_ID], startDate:$start,
        endDate:$end, includeDeleted:true) { measurement value }
      ${volume ? '' : 'estimatedUsage(workspaceId:$workspace, measurements:$measurements, includeDeleted:true) { measurement estimatedValue }'}
    }`, { measurements, start, end })
    const usage = sum(data.usage, 'value')
    metrics.currentCost ??= money(usage)
    if (!volume && data.estimatedUsage?.length)
      metrics.estimatedCost = money(sum(data.estimatedUsage, 'estimatedValue') + Math.max(0, (currentUsage ?? usage) - usage))
  } catch (error) {
    // Projection may not yet exist. Never discard the separately verified current cost.
    if (!metrics.currentCost) throw error
  }
  return { metrics }
}

// railwayapp/cli src/commands/usage.rs usage_summary_json, v5.90.6.
// The workspace total already includes Volume. Period end is NOT a confirmed debit date.
async function railway(id, options) {
  const { env, now, signal, runCli = run } = options
  const workspace = env.OPS_RAILWAY_WORKSPACE
  check(/^[A-Za-z0-9_-]{1,100}$/.test(workspace))
  if (!options.runCli && env.OPS_RAILWAY_USAGE_MODE !== 'cli') return railwayApi(id, options)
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
    check(data?.success === true && Array.isArray(data.result) &&
      (data.errors == null || (Array.isArray(data.errors) && data.errors.length === 0)))
    const info = data.result_info
    if (info != null) {
      check(typeof info === 'object' && !Array.isArray(info))
      if (info.page != null) check(info.page === page)
      if (info.count != null) check(info.count === data.result.length)
      if (info.per_page != null) check(Number.isInteger(info.per_page) && info.per_page > 0 && data.result.length <= info.per_page)
      if (info.total_count != null) {
        count ??= info.total_count
        check(Number.isInteger(count) && count === info.total_count)
      }
    }
    for (const item of data.result) {
      check(typeof item?.id === 'string' && item.id.trim() && !seen.has(item.id))
      check(['Trial', 'Provisioned', 'Paid', 'AwaitingPayment', 'Cancelled', 'Failed', 'Expired'].includes(item.state))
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
  // A complete, authenticated list verifies read access even without a
  // billable subscription. Keep all amounts and payment dates unknown.
  if (!renewals.length) {
    const plan = seen.size ? '未找到可计价的直付订阅，按量费用待核验' : '订阅列表为空，按量费用待核验'
    return { plan, metrics: { plan: { value: plan } } }
  }
  const first = Math.min(...renewals.map(item => item.end))
  const batch = renewals.filter(item => item.end === first)
  const dueAt = new Date(first).toISOString()
  return { dueAt, dueKind: 'payment', plan: '最近一期订阅基价（' + batch.length + ' 项）', metrics: {
    subscriptionAmount: money(batch.reduce((sum, item) => sum + item.price, 0)),
    billingPeriodEnd: { value: dueAt }
  } }
}

// BSS OpenAPI 2017-12-14. Both operations use RPC POST with query parameters.
// ACS3 signature via node:crypto, per Alibaba Cloud's V3 signing specification.
async function aliyunApi(options) {
  const { env, now } = options
  const sha = text => createHash('sha256').update(text).digest('hex')
  const call = async (action, query = '') => {
    const headers = { host: 'business.aliyuncs.com', 'x-acs-action': action, 'x-acs-version': '2017-12-14',
      'x-acs-date': now.toISOString().slice(0, 19) + 'Z', 'x-acs-signature-nonce': randomUUID(),
      'x-acs-content-sha256': sha('') }
    if (env.OPS_ALIYUN_BILL_SECURITY_TOKEN) headers['x-acs-security-token'] = env.OPS_ALIYUN_BILL_SECURITY_TOKEN
    const names = Object.keys(headers).sort()
    const canonical = ['POST', '/', query, names.map(name => name + ':' + headers[name] + '\n').join(''),
      names.join(';'), headers['x-acs-content-sha256']].join('\n')
    const signature = createHmac('sha256', env.OPS_ALIYUN_BILL_ACCESS_KEY_SECRET)
      .update('ACS3-HMAC-SHA256\n' + sha(canonical)).digest('hex')
    headers.Authorization = 'ACS3-HMAC-SHA256 Credential=' + env.OPS_ALIYUN_BILL_ACCESS_KEY_ID +
      ',SignedHeaders=' + names.join(';') + ',Signature=' + signature
    const result = await requestJson(options, 'https://' + headers.host + '/' + (query ? '?' + query : ''),
      { method: 'POST', headers })
    check(result.Success === true && result.Data)
    return result.Data
  }
  const local = new Date(now.getTime() + 28800000)
  const month = local.toISOString().slice(0, 7)
  const end = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)
  const funds = await call('QueryAccountBalance')
  check(funds.Currency === 'CNY' && /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(funds.AvailableAmount))
  const balance = Number(String(funds.AvailableAmount).replaceAll(',', ''))
  const metrics = { balance: money(balance, 'CNY'), ...billingPeriod(month + '-01', end) }
  let total = 0, rows = 0, expected
  for (let page = 1; ; page++) {
    check(page <= 20)
    const bill = await call('QueryAccountBill', 'BillingCycle=' + month + '&Granularity=MONTHLY&PageNum=' + page + '&PageSize=300')
    expected ??= bill.TotalCount
    check(bill.BillingCycle === month && bill.PageNum === page && Number.isInteger(expected) &&
      expected === bill.TotalCount && Array.isArray(bill.Items?.Item))
    for (const item of bill.Items.Item) {
      check(item.Currency === 'CNY' && Number.isFinite(item.PretaxAmount))
      total += item.PretaxAmount
      rows++
    }
    if (rows === expected) break
    check(rows < expected && bill.Items.Item.length)
  }
  if (rows) metrics.currentCost = money(total, 'CNY')
  return { metrics, balance, currency: 'CNY' }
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
async function aliyun(options) {
  const { env, now, signal } = options
  if (env.OPS_ALIYUN_BILL_ACCESS_KEY_ID && env.OPS_ALIYUN_BILL_ACCESS_KEY_SECRET) return aliyunApi(options)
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
    const importers = { aliyun, github, cloudflare, openai }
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
