import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { ProjectBoard, applyChange } from './project-board.mjs'

test('independent scopes, retries, ordering and reopen survive a real storage round trip', async t => {
  const dataDirectory = await mkdtemp(path.join(tmpdir(), 'ops-projects-'))
  t.after(() => rm(dataDirectory, { recursive: true, force: true }))
  const service = new ProjectBoard({ dataDirectory })
  const write = change => service.store.update(board => applyChange(board, change))
  const a = { version: 0, type: 'add', projectId: 'ops', id: 'a', title: ' 任务一 ', important: false }
  await write(a)
  await write(a)
  const b = { ...a, id: 'b', version: 1, title: '任务二', projectId: 'website' }
  const results = await Promise.allSettled([write(b), write({ ...b, id: 'c' })])
  assert.equal(results.filter(x => x.status === 'fulfilled').length, 1)
  assert.equal(results.find(x => x.status === 'rejected').reason.status, 409)
  const ordered = await write({ type: 'priority', id: 'a', version: 2, important: true })
  assert.deepEqual(ordered.tasks.map(x => x.id), ['b', 'a'])
  await write({ type: 'move', id: 'a', version: 3, done: true })
  await write({ type: 'move', id: 'b', version: 4, done: true })
  await write({ type: 'move', id: 'a', version: 5, done: false })
  const saved = JSON.parse(await readFile(path.join(dataDirectory, 'ops', 'project-board.json'), 'utf8'))
  assert.deepEqual(saved.tasks.map(x => [x.projectId, x.title, x.important, !!x.completedAt]),
    [['ops', '任务一', true, false], ['website', '任务二', false, true]])
  await write({ type: 'edit', id: 'a', version: 6, title: '更正' })
  const end = await write({ type: 'remove', id: 'b', version: 7 })
  assert.deepEqual(end.tasks.map(x => x.title), ['更正'])
})

test('project edits preserve identity and refuse invalid URLs, empty names, duplicate projects and orphan tasks', () => {
  const original = { version: 1, projects: [{ id: 'demo', name: '项目' }], tasks: [] }
  const rename = { version: 1, type: 'rename', id: 'demo', name: '改名', url: 'https://example.org/' }
  for (const invalid of [
    { ...rename, url: 'javascript:alert(1)' }, { ...rename, name: ' ' },
    { ...rename, type: 'create', id: 'other', name: '项目' },
    { ...rename, type: 'add', projectId: 'missing', important: false, title: '任务' }
  ]) assert.throws(() => applyChange(original, invalid), { status: 400 })
  const board = applyChange(original, rename)
  assert.deepEqual(board.projects, [{ id: 'demo', name: '改名', url: 'https://example.org/' }])
})
