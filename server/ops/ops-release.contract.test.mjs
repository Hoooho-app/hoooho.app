import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('Ops billing shows the cash forecast and preserves historical evidence behind the original entry', async () => {
  const page = await readFile(new URL('../../src/pages/Ops/index.tsx', import.meta.url), 'utf8')
  const cashflow = await readFile(new URL('../../src/pages/Ops/Cashflow.tsx', import.meta.url), 'utf8')
  assert.match(page, /<Cashflow\b/)
  assert.match(page, /\.get\(['"]connect['"]\)/)
  for (const required of ['查看大图', '打开原平台', '立即更新', '最近 30 天']) assert.ok(page.includes(required), required)
  for (const required of ['扣款总表', '未来 30 天', '付款', '退款', '待核验']) assert.ok(cashflow.includes(required), required)
  for (const view of [page, cashflow]) {
    assert.doesNotMatch(view, /localStorage|sessionStorage/)
    assert.doesNotMatch(view, /\/api\/ops\/capture\/|账单浏览器|核对网页连接|首次平台登录|截图目标区域/)
  }
})

test('snapshot image endpoints remain behind Ops authorization', async () => {
  const production = await readFile(new URL('../app.mjs', import.meta.url), 'utf8')
  const development = await readFile(new URL('./vite-ops-plugin.mjs', import.meta.url), 'utf8')
  for (const source of [production, development]) {
    assert.match(source, /assertOpsAccess/)
    assert.match(source, /snapshots/)
    assert.match(source, /image/)
    assert.match(source, /private, no-store/)
  }
})
