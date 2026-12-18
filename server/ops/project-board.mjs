import path from 'node:path'
import { JsonStore } from '../auth/storage/json-store.mjs'
import { OPS_PROJECTS } from '../../shared/ops-projects.mjs'

const invalid = (message, status = 400) => {
  throw Object.assign(new Error(message), { status, code: status === 409 ? 'PROJECT_CONFLICT' : 'INVALID_PROJECT_INPUT' })
}
const clean = (value, limit) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) invalid('请检查输入内容和长度')
  return value.trim()
}
const link = value => {
  if (!value) return ''
  const url = URL.parse(clean(value, 1024))
  if (!url || url.protocol !== 'https:' || url.username || url.password) invalid('请输入有效的 https:// 网页地址')
  return url.href
}
const validateId = id => {
  if (typeof id !== 'string' || id === 'all' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) invalid('请选择有效的项目或任务')
}
const initial = {
  version: 0,
  projects: [...OPS_PROJECTS, { id: 'website', name: '护护官网' }, { id: 'ops', name: '总控台' }],
  tasks: []
}

// Single owner, independent of billing/feedback scopes. Order follows entry into a column,
// not wall-clock time, so ties and restored items work across all project filters.
export function applyChange(board, change, now = new Date()) {
  if (!change || typeof change !== 'object') invalid('请检查提交内容')
  const { type, id, version, projectId } = change
  validateId(id)
  const { projects, tasks } = board
  const task = tasks.find(item => item.id === id)
  const project = projects.find(item => item.id === id)
  if (type === 'add' && task && task.projectId === projectId && task.title === change.title?.trim?.() && task.important === change.important) return board
  if (type === 'create' && project && project.name === change.name?.trim?.() && project.url === link(change.url)) return board
  if (board.version !== version) invalid('清单已在其他页面修改，请刷新清单后再试。', 409)
  const next = { ...board, version: version + 1 }
  if (type === 'create' || type === 'rename') {
    if (type === 'create' ? project : !project) invalid('请刷新后核对项目')
    const name = clean(change.name, 40)
    if (projects.some(p => p.name === name && p.id !== id)) invalid('已有同名项目')
    const item = { ...project, id, name, url: link(change.url) }
    next.projects = project ? projects.map(p => p.id === id ? item : p) : [...projects, item]
    return next
  }
  if (type === 'add') {
    if (task || !projects.some(p => p.id === projectId) || typeof change.important !== 'boolean') invalid('请检查任务与所属项目')
    next.tasks = [{ id, projectId, title: clean(change.title, 300), important: change.important, createdAt: now.toISOString(), completedAt: null }, ...tasks]
    return next
  }
  if (!task) invalid('找不到该任务，请刷新清单')
  const others = tasks.filter(t => t.id !== id)
  if (type === 'remove') next.tasks = others
  else if (type === 'move' && typeof change.done === 'boolean') {
    if (Boolean(task.completedAt) === change.done) return board
    next.tasks = [{ ...task, completedAt: change.done ? now.toISOString() : null }, ...others]
  } else if (type === 'priority' && typeof change.important === 'boolean') {
    next.tasks = tasks.map(t => t.id === id ? { ...t, important: change.important } : t)
  } else if (type === 'edit') {
    const title = clean(change.title, 300)
    next.tasks = tasks.map(t => t.id === id ? { ...t, title } : t)
  } else invalid('未知的任务操作')
  return next
}

export class ProjectBoard {
  constructor({ dataDirectory }) {
    this.store = new JsonStore(path.join(dataDirectory, 'ops', 'project-board.json'), initial)
  }

  // Both callers enforce the existing Ops owner check before dispatching here.
  async handle(request, response, pathname, readJson, send) {
    if (pathname !== '/api/ops/project-board') return false
    if (request.method === 'GET') send(response, 200, await this.store.read())
    else if (request.method === 'POST') {
      const change = await readJson(request)
      send(response, 200, await this.store.update(board => applyChange(board, change)))
    } else send(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '不支持该操作' } })
    return true
  }
}
