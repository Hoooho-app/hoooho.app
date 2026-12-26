import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'
import { costImportConfigured, collectCostImport } from './cost-imports.mjs'

const now = new Date('2026-12-27T13:00:00Z')
const rail = { OPS_RAILWAY_API_TOKEN: 'fake', OPS_RAILWAY_WORKSPACE: 'workspace-id' }
const gh = { OPS_GITHUB_BILLING_TOKEN: 'fake', OPS_GITHUB_BILLING_ORG: 'example' }

test('no access by default, including when unrelated service credentials exist', async () => {
  const env = { GITHUB_TOKEN: 'not-billing', RAILWAY_API_TOKEN: 'not-billing' }
  for (const id of ['github', 'aliyun', 'railway', 'railway-volume', 'other']) {
    assert.equal(costImportConfigured(id, env), false)
    assert.equal(await collectCostImport(id, { env }), null)
  }
  assert.equal(costImportConfigured('github', { ...gh, OPS_GITHUB_BILLING_USER: 'username' }), false)
})

test('Railway CLI workspace total, forecast and child cost do not imply a payment date', async () => {
  const report = {
    workspace: { id: 'workspace-id' }, billingPeriod: { start: '2026-12-03T00:00:00+00:00', end: '2027-01-03T00:00:00+00:00' },
    isCurrentPeriod: true, currentBillDollars: 22.30, estimatedBillDollars: 26.40,
    lineItems: [{ label: 'CPU', currentUsageDollars: 19.1 }, { label: 'Volume', currentUsageDollars: 3.2 }]
  }
  const opts = { now, env: { ...rail, OTHER_SECRET: 'private' }, runCli: async (cmd, args, options) => {
    assert.equal(cmd, 'railway')
    assert.deepEqual(args, ['usage', '--workspace', 'workspace-id', '--period', 'current', '--json'])
    assert.equal(options.env.OTHER_SECRET, undefined)
    assert.equal(options.env.RAILWAY_API_TOKEN, 'fake')
    return { stdout: JSON.stringify(report) }
  } }
  const main = await collectCostImport('railway', opts)
  assert.deepEqual(main.facts.metrics, {
    currentCost: { value: 22.3, currency: 'USD' }, estimatedCost: { value: 26.4, currency: 'USD' },
    billingPeriodStart: { value: '2026-12-03T00:00:00.000Z' },
    billingPeriodEnd: { value: '2027-01-03T00:00:00.000Z' }
  })
  const volume = await collectCostImport('railway-volume', opts)
  assert.equal(volume.facts.metrics.currentCost.value, 3.2)
  assert.equal(volume.facts.metrics.estimatedCost, undefined)
  report.lineItems = []
  await assert.rejects(collectCostImport('railway-volume', opts), { code: 'COST_IMPORT_FORMAT' })
  report.workspace.id = 'wrong-account'
  await assert.rejects(collectCostImport('railway', opts), { code: 'COST_IMPORT_FORMAT' })
})

test('GitHub requests scoped monthly net usage with no redirects or secret leakage', async () => {
  for (const owner of ['organization', 'user']) {
    const data = { [owner]: 'example', timePeriod: { year: 2026, month: 12 },
      usageItems: [{ grossAmount: 12, netAmount: 2.054321 }, { netAmount: 2.11 }] }
    const env = owner === 'organization' ? gh : { OPS_GITHUB_BILLING_USER: 'example', OPS_GITHUB_BILLING_TOKEN: 'fake' }
    const fetchImpl = async (url, options) => {
      assert.equal(url, 'https://api.github.com/' + owner + 's/example/settings/billing/usage/summary?year=2026&month=12')
      assert.equal(options.redirect, 'error')
      return Response.json(data)
    }
    const result = await collectCostImport('github', { now, env, fetchImpl })
    assert.deepEqual(result.facts.metrics.currentCost, { value: 4.164321, currency: 'USD' })
    assert.equal(result.facts.metrics.nextChargeAt, undefined)
    data.timePeriod.month = 11
    await assert.rejects(collectCostImport('github', { now, env, fetchImpl }), { code: 'COST_IMPORT_FORMAT' })
    data.timePeriod.month = 12
    data.usageItems.push({ netAmount: null })
    await assert.rejects(collectCostImport('github', { now, env, fetchImpl }), { code: 'COST_IMPORT_FORMAT' })
  }
  await assert.rejects(collectCostImport('github', { env: gh, fetchImpl: async () => new Response('fake', { status: 403 }) }),
    { code: 'AUTH_REQUIRED' })
  await assert.rejects(collectCostImport('railway', { env: rail, runCli: async () => { throw Error('secret') } }),
    { code: 'COST_IMPORT_FAILED', message: 'Billing import unavailable' })
})

// A tiny split ZIP fixture with a real central directory, compression and CRC.
function archive(parts) {
  const local = [], central = []
  let offset = 0
  for (const [i, input] of parts.entries()) {
    const name = Buffer.from('bill-' + i + '.csv')
    const bytes = Buffer.from(input), zipped = deflateRawSync(bytes)
    const header = Buffer.alloc(30), entry = Buffer.alloc(46)
    header.writeUInt32LE(0x04034b50)
    header.writeUInt16LE(20, 4)
    header.writeUInt16LE(8, 8)
    header.writeUInt32LE(crc32(bytes), 14)
    header.writeUInt32LE(zipped.length, 18)
    header.writeUInt32LE(bytes.length, 22)
    header.writeUInt16LE(name.length, 26)
    entry.writeUInt32LE(0x02014b50)
    header.copy(entry, 6, 4)
    entry.writeUInt32LE(offset, 42)
    local.push(header, name, zipped)
    central.push(entry, name)
    offset += header.length + name.length + zipped.length
  }
  const footer = Buffer.alloc(22)
  footer.writeUInt32LE(0x06054b50)
  footer.writeUInt16LE(parts.length, 8)
  footer.writeUInt16LE(parts.length, 10)
  footer.writeUInt32LE(Buffer.concat(central).length, 12)
  footer.writeUInt32LE(offset, 16)
  return Buffer.concat([...local, ...central, footer])
}

async function oss(t) {
  const dir = await mkdtemp(join(tmpdir(), 'cost-import-'))
  t.after(() => rm(dir, { force: true, recursive: true }))
  return { OPS_ALIYUN_BILL_DIR: dir, OPS_ALIYUN_BILL_UID: '123' }
}
const csv = '\ufeff账期,产品,应付金额,实付金额,币种\r\n2026-12,"云,\n计算","1,234.50",0,人民币\r\n2026-12,退款,-19.4,0,人民币\r\n'
const mtime = new Date('2026-12-26T19:00:00Z')

test('OSS legacy monthly file preserves freshness, quotes and refunds, rejecting mixed currencies and periods', async t => {
  const env = await oss(t)
  const file = join(env.OPS_ALIYUN_BILL_DIR, '123_BillingItemDetailMonthly_202612.csv')
  await writeFile(file, csv)
  await utimes(file, mtime, mtime)
  const result = await collectCostImport('aliyun', { env, now })
  assert.deepEqual(result.facts.metrics.currentCost, { value: 1215.1, currency: 'CNY' })
  assert.equal(result.observedAt, mtime.toISOString())
  for (const value of [csv.replace('人民币', 'USD'), csv.replace('2026-12', '2026-11'), csv.replace('应付金额', '其他')]) {
    await writeFile(file, value)
    await utimes(file, mtime, mtime)
    await assert.rejects(collectCostImport('aliyun', { env, now }), { code: 'COST_IMPORT_FORMAT' })
  }
})

test('OSS sums split CSV files but never sums separate monthly snapshots, ignores daily reports', async t => {
  const env = await oss(t)
  for (const stamp of ['20261225001122', '20261226001122']) {
    const dir = join(env.OPS_ALIYUN_BILL_DIR, '202612', stamp)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, '123_456_BillingItemDetail_20261226.csv'), csv)
    const file = join(dir, '123_456_BillingItemDetailMonthly_202612.zip')
    await writeFile(file, archive([csv, '账期,应付金额\n202612,0.04']))
    await utimes(file, mtime, mtime)
  }
  const main = await collectCostImport('aliyun', { env, now })
  assert.deepEqual(main.facts.metrics.currentCost, { value: 1215.14, currency: 'CNY' })
  await assert.rejects(collectCostImport('aliyun', { now, env: { ...env, OPS_ALIYUN_BILL_SITE: '789' } }), { code: 'COST_IMPORT_FORMAT' })
})

test('Cloudflare Billing Read paginates, groups the nearest due batch and avoids claiming usage or payment', async () => {
  const env = { OPS_CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), OPS_CLOUDFLARE_BILLING_TOKEN: 'fake' }
  const item = { id: 'sub-1', state: 'Paid', price: 9.99, currency: 'USD', current_period_end: '2027-01-01T02:00:00Z' }
  const pages = [
    [item, { ...item, id: 'sub-2', state: 'Cancelled' }, { ...item, id: 'sub-3', current_period_end: '2027-02-01T02:00:00Z' }],
    [{ ...item, id: 'sub-4', price: 8 }, { ...item, id: 'sub-5', rate_plan: { externally_managed: true } }]
  ]
  let page = 0
  const fetchImpl = async (url, opts) => {
    const result = pages[page++]
    assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/' + env.OPS_CLOUDFLARE_ACCOUNT_ID + '/subscriptions?per_page=50&page=' + page)
    assert.equal(opts.redirect, 'error')
    return Response.json({ success: true, result, result_info: { page, count: result.length, total_count: 5 } })
  }
  const { facts } = await collectCostImport('cloudflare', { now, env, fetchImpl })
  assert.equal(page, 2)
  assert.equal(facts.dueAt, '2027-01-01T02:00:00.000Z')
  assert.equal(facts.dueKind, 'payment')
  assert.deepEqual(facts.metrics.subscriptionAmount, { currency: 'USD', value: 17.99 })
  assert.equal(facts.metrics.currentCost, undefined)
  assert.equal(facts.metrics.nextChargeAt, undefined)
  for (const result of [[item, item], [{ ...item, currency: 'EUR' }], [{ ...item, price: null }], [{ id: 'missing-state' }]]) {
    await assert.rejects(collectCostImport('cloudflare', { now, env, fetchImpl: async () => Response.json({ success: true, result }) }),
      { code: 'COST_IMPORT_FORMAT' })
  }
  await assert.rejects(collectCostImport('cloudflare', { now, env, fetchImpl: async () => new Response('', { status: 401 }) }),
    { code: 'AUTH_REQUIRED' })
})

test('Cloudflare successful empty or free-only lists verify access without inventing costs or dates', async () => {
  const env = { OPS_CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), OPS_CLOUDFLARE_BILLING_TOKEN: 'fake' }
  const read = payload => collectCostImport('cloudflare', { now, env, fetchImpl: async () => Response.json(payload) })
  const free = { id: 'sub-1', state: 'Provisioned', price: 0 }
  for (const result of [[], [free]]) {
    for (const result_info of [null, { page: null, per_page: null, count: null, total_count: null },
      { page: 1, count: result.length, total_count: result.length }]) {
      const { facts } = await read({ success: true, result, result_info })
      assert.match(facts.plan, /按量费用待核验/)
      assert.deepEqual(facts, { plan: facts.plan, metrics: { plan: { value: facts.plan } } })
    }
  }
  for (const payload of [
    { success: false, result: [] }, { success: true, result: null }, { success: true, result: [], errors: [{}] },
    ...[{ count: 1 }, { page: 2 }, { total_count: 1 }, { per_page: 0 }, false].map(result_info =>
      ({ success: true, result: [], result_info }))
  ]) await assert.rejects(read(payload), { code: 'COST_IMPORT_FORMAT' })
})

test('OpenAI organization costs use actual amounts once per UTC bucket, across pages, without inferring credit or charges', async () => {
  const env = { OPS_OPENAI_ADMIN_KEY: 'admin-fixture' }
  assert.equal(costImportConfigured('openai', { OPENAI_API_KEY: 'project' }), false)
  const page = (offset, currency = 'usd') => Response.json({
    object: 'page', has_more: !offset, next_page: offset ? null : 'page&2',
    data: [{ start_time: Date.UTC(2026, 11, 1 + offset) / 1000,
      results: [{ amount: { value: offset ? -0.3 : 2.5, currency }, list_amount: { value: 100, currency } }] }]
  })
  let called = 0
  const res = await collectCostImport('openai', { now, env, fetchImpl: async (url, init) => {
    const endpoint = new URL(url)
    assert.equal(endpoint.origin + endpoint.pathname, 'https://api.openai.com/v1/organization/costs')
    assert.equal(init.redirect, 'error')
    assert.equal(init.headers.Authorization, 'Bearer admin-fixture')
    assert.equal(endpoint.searchParams.get('start_time'), String(Date.UTC(2026, 11, 1) / 1000))
    assert.equal(endpoint.searchParams.get('page'), called ? 'page&2' : null)
    return page(called++)
  } })
  assert.equal(called, 2)
  assert.deepEqual(res.facts.metrics.currentCost, { value: 2.2, currency: 'USD' })
  assert.equal(res.facts.metrics.nextChargeAt, undefined)
  assert.equal(res.facts.balance, undefined)
  for (const fetchImpl of [async () => page(1, 'EUR'), async () => page(0),
    async () => Response.json({ object: 'page', has_more: false, data: [] })]) {
    await assert.rejects(collectCostImport('openai', { now, env, fetchImpl }), { code: 'COST_IMPORT_FORMAT' })
  }
  await assert.rejects(collectCostImport('openai', { now, env, fetchImpl: async () => new Response('', { status: 403 }) }),
    { code: 'AUTH_REQUIRED' })
})

test('Railway defaults to read-only public GraphQL without CLI, matching the CLI standard rate for Volume and estimates', async () => {
  const usage = [{ measurement: 'DISK_USAGE_GB', value: 43200 }]
  const workspace = { id: rail.OPS_RAILWAY_WORKSPACE, customer: { currentUsage: 3.15, billingPeriod: {
    start: '2026-12-03T00:00:00Z', end: '2027-01-03T00:00:00Z' } } }
  const fetchImpl = async (url, options) => {
    assert.equal(url, 'https://backboard.railway.com/graphql/v2')
    assert.equal(options.headers.Authorization, 'Bearer fake')
    const { query, variables } = JSON.parse(options.body)
    assert.match(query, /^query/)
    assert.equal(variables.workspace, workspace.id)
    return Response.json({ data: variables.measurements
      ? { usage, estimatedUsage: [{ measurement: 'DISK_USAGE_GB', estimatedValue: 86400 }] }
      : { workspace } })
  }
  const opts = { now, env: rail, fetchImpl }
  const main = await collectCostImport('railway', opts)
  assert.equal(main.facts.metrics.currentCost.value, 3.15)
  assert.equal(main.facts.metrics.estimatedCost.value, 3.3)
  const disk = await collectCostImport('railway-volume', opts)
  assert.equal(disk.facts.metrics.currentCost.value, 0.15)
  assert.equal(disk.facts.metrics.estimatedCost, undefined)
  usage.length = 0
  await assert.rejects(collectCostImport('railway-volume', opts), { code: 'COST_IMPORT_FORMAT' })
  assert.equal((await collectCostImport('railway', opts)).facts.metrics.currentCost.value, 3.15)
  await assert.rejects(collectCostImport('railway', { ...opts, fetchImpl: async () =>
    Response.json({ errors: [{ message: 'access denied' }], data: null }) }), { code: 'COST_IMPORT_FAILED' })
})

test('Aliyun BSS reads available credit and monthly payable costs via signed RPC requests without OSS', async () => {
  const env = { OPS_ALIYUN_BILL_ACCESS_KEY_ID: 'billing-id', OPS_ALIYUN_BILL_ACCESS_KEY_SECRET: 'test-secret',
    OPS_ALIYUN_BILL_SECURITY_TOKEN: 'ephemeral' }
  const nonces = new Set()
  let currency = 'CNY'
  const fetchImpl = async (url, { method, headers, redirect }) => {
    assert.equal(new URL(url).origin, 'https://business.aliyuncs.com')
    assert.equal(method, 'POST')
    assert.equal(redirect, 'error')
    assert.equal(headers['x-acs-version'], '2017-12-14')
    assert.equal(headers['x-acs-security-token'], 'ephemeral')
    assert.equal(headers['x-acs-date'], '2026-12-27T13:00:00Z')
    assert.match(headers.Authorization, /^ACS3-HMAC-SHA256 Credential=billing-id,SignedHeaders=host;x-acs-action;x-acs-content-sha256;x-acs-date;x-acs-security-token;x-acs-signature-nonce;x-acs-version,Signature=[0-9a-f]{64}$/)
    assert.equal(JSON.stringify(headers).includes('test-secret'), false)
    nonces.add(headers['x-acs-signature-nonce'])
    if (headers['x-acs-action'] === 'QueryAccountBalance') return Response.json({
      Success: true, Data: { AvailableAmount: '1,200.05', AvailableCashAmount: '900', Currency: 'CNY' } })
    assert.equal(headers['x-acs-action'], 'QueryAccountBill')
    const params = new URL(url).searchParams
    assert.equal(params.get('BillingCycle'), '2026-12')
    const page = Number(params.get('PageNum'))
    return Response.json({ Success: true, Data: {
      BillingCycle: '2026-12', PageNum: page, TotalCount: 2,
      Items: { Item: [{ PretaxAmount: page === 1 ? 15.20 : -1, CashAmount: 7, Currency: currency }] }
    } })
  }
  const result = await collectCostImport('aliyun', { env, now, fetchImpl })
  assert.equal(nonces.size, 3)
  assert.deepEqual(result.facts.metrics.currentCost, { value: 14.2, currency: 'CNY' })
  assert.deepEqual(result.facts.metrics.balance, { value: 1200.05, currency: 'CNY' })
  assert.equal(result.facts.metrics.nextChargeAt, undefined)
  currency = 'USD'
  await assert.rejects(collectCostImport('aliyun', { env, now, fetchImpl }), { code: 'COST_IMPORT_FORMAT' })
})
