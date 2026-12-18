import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MaterialIcon } from '../../components/icons/MaterialIcon'
import { useAppStore } from '../../store/useAppStore'
import { opsApiRequest } from '../../services/opsAuth'
import './projects.css'

type Project = { id: string; name: string; url?: string; links?: { name: string; url: string }[] }
type Task = { id: string; projectId: string; title: string; important: boolean; completedAt: string | null }
type Board = { version: number; projects: Project[]; tasks: Task[] }
type Draft = { id: string; title: string; important: boolean }
type Dialog =
  | { kind: 'create' | 'rename'; id: string; name: string; url: string }
  | { kind: 'edit' | 'remove'; id: string; title: string }
const api = '/api/ops/project-board'
const blank = (): Draft => ({ id: crypto.randomUUID(), title: '', important: false })

export function OpsProjectsPage() {
  const token = useAppStore(s => s.opsAuthToken)!
  const [params, setParams] = useSearchParams()
  const [board, setBoard] = useState<Board>()
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [target, setTarget] = useState('')
  const [priority, setPriority] = useState(false)
  const [dialog, setDialog] = useState<Dialog>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [drag, setDrag] = useState<Task>()
  const lock = useRef(false)
  const modal = useRef<HTMLDialogElement>(null)
  const pendingList = useRef<HTMLDivElement>(null)
  const completedList = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const projects = board?.projects ?? []
  const active = projects.find(p => p.id === params.get('project'))
  const scope = active?.id ?? 'all'
  const projectId = active?.id ?? projects.find(p => p.id === target)?.id ?? ''
  const draft = drafts[projectId]
  const tasks = board?.tasks ?? []
  const visible = active ? tasks.filter(t => t.projectId === active.id) : tasks
  const todo = visible.filter(t => !t.completedAt)
  const important = todo.filter(t => t.important)
  const finished = visible.filter(t => t.completedAt)
  const shown = priority ? important : todo

  const load = useCallback(async (signal?: AbortSignal) => {
    if (lock.current) return
    try {
      const data = await opsApiRequest<Board>(api, { token, signal })
      if (!signal?.aborted && !lock.current) {
        setBoard(old => !old || old.version <= data.version ? data : old)
        setError('')
      }
    } catch {
      if (!signal?.aborted) setError('清单加载失败，请检查网络后刷新。')
    }
  }, [token])
  useEffect(() => {
    const abort = new AbortController()
    const refresh = () => { if (!modal.current?.open) void load(abort.signal) }
    refresh()
    window.addEventListener('focus', refresh)
    return () => { abort.abort(); window.removeEventListener('focus', refresh) }
  }, [load])
  useEffect(() => {
    setPriority(false)
    pendingList.current?.scrollTo(0, 0)
    completedList.current?.scrollTo(0, 0)
  }, [scope])
  useEffect(() => {
    if (dialog) modal.current?.showModal()
    else modal.current?.close()
  }, [dialog?.kind])

  function choose(id: string) {
    if (id !== 'all') setTarget(id)
    setParams(id === 'all' ? {} : { project: id })
  }

  async function save(change: Record<string, unknown>, success: () => void) {
    if (lock.current || !board) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const data = await opsApiRequest<Board>(api, { token, method: 'POST', body: { version: board.version, ...change } })
      setBoard(data)
      success()
    } catch (reason) {
      const { status, message } = reason as { status?: number; message?: string }
      setError(status === 409 ? '其他页面已更新清单。请刷新清单、核对后再保存。'
        : status === 400 && message ? message : '未确认保存结果，请刷新清单核对后再试。')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function updateDraft(fields: Partial<Draft>) {
    setDrafts(old => ({ ...old, [projectId]: { ...(old[projectId] ?? blank()), ...fields } }))
  }

  function add(event: FormEvent) {
    event.preventDefault()
    if (!projectId || !draft?.title.trim()) return
    void save({ type: 'add', projectId, ...draft }, () => {
      setDrafts(old => ({ ...old, [projectId]: blank() }))
      setPriority(false)
      pendingList.current?.scrollTo(0, 0)
      requestAnimationFrame(() => input.current?.focus())
    })
  }

  function move(task: Task, done: boolean) {
    setDrag(undefined)
    if (done === Boolean(task.completedAt)) return
    void save({ type: 'move', id: task.id, done }, () => {
      if (!done) setPriority(false)
      const list = done ? completedList : pendingList
      list.current?.scrollTo(0, 0)
    })
  }

  function confirm(event: FormEvent) {
    event.preventDefault()
    if (!dialog) return
    const { kind, ...values } = dialog
    void save({ type: kind, ...values }, () => {
      setDialog(undefined)
      if (kind === 'create') choose(values.id)
    })
  }

  const warning = error && <div className="pb-error" role="alert">{error}<button type="button" onClick={() => void load()}>刷新清单</button></div>
  const entry = (p?: Project) => {
    const count = tasks.filter(t => !t.completedAt && (!p || t.projectId === p.id)).length
    return <button type="button" key={p?.id ?? 'all'} aria-pressed={scope === (p?.id ?? 'all')} disabled={busy}
      onClick={() => choose(p?.id ?? 'all')}>{p?.name ?? '全部项目'}<span>{count}</span></button>
  }

  function row(task: Task) {
    const { id, title } = task
    const done = Boolean(task.completedAt)
    const owner = projects.find(p => p.id === task.projectId)!
    return <div key={id} className="pb-item" draggable={!busy} data-done={done}
      onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-ops-task', id); setDrag(task) }}
      onDragEnd={() => setDrag(undefined)}>
      <label className="pb-tick" title={done ? '恢复到待办' : '标记完成'}>
        <input type="checkbox" disabled={busy} checked={done} aria-label={(done ? '恢复待办：' : '完成：') + title}
          onChange={() => move(task, !done)}/>
        <MaterialIcon name={done ? 'check_circle' : 'radio_button_unchecked'} selected={done} size={21}/>
      </label>
      <div className="pb-copy">
        <span className="pb-title">{title}</span>
        {(!active || (done && task.completedAt !== 'prior')) && <div className="pb-meta">
          {!active && <button type="button" disabled={busy} onClick={() => choose(owner.id)}>{owner.name}</button>}
          {done && task.completedAt !== 'prior' && <time dateTime={task.completedAt!}>
            {new Date(task.completedAt!).toLocaleDateString('zh-CN',{ month: 'numeric', day: 'numeric' })} 完成</time>}
        </div>}
      </div>
      {!done && <button type="button" disabled={busy} className="pb-mark" aria-pressed={task.important}
        aria-label={(task.important ? '取消重点：' : '标记重点：') + title}
        onClick={() => void save({ type: 'priority', id, important: !task.important }, () => {})}>
        <span className="pb-dot"/>重点</button>}
      <button type="button" className="pb-icon" disabled={busy} title="编辑任务" aria-label={'编辑：' + title}
        onClick={() => setDialog({ kind: 'edit', id, title })}><MaterialIcon name="edit" size={16}/></button>
      {done && <button type="button" disabled={busy} className="pb-icon" title="恢复到待办" aria-label={'撤销完成：' + title}
        onClick={() => move(task, false)}><MaterialIcon name="undo" size={18}/></button>}
    </div>
  }

  function column(done: boolean) {
    const heading = done ? '已完成' : '待办'
    const items = done ? finished : shown
    const accepts = drag && Boolean(drag.completedAt) !== done
    return <section aria-label={heading} className="pb-column" data-drop={Boolean(accepts)}
      onDragOver={e => { if (accepts) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' } }}
      onDrop={e => { e.preventDefault(); if (accepts) move(drag, done) }}>
      <div className="pb-bar">
        <h2><MaterialIcon name={done ? 'check_circle' : 'checklist'} size={21}/>{heading}<span>{items.length}</span></h2>
        {done ? <span className="pb-hint">最近完成在前</span> :
          <button type="button" className="pb-mark" aria-pressed={priority} onClick={() => {
            setPriority(!priority); pendingList.current?.scrollTo(0, 0)
          }}><span className="pb-dot"/>只看重点 {important.length}</button>}
      </div>
      {!done && <form className="pb-compose" onSubmit={add}>
        {!active && <select aria-label="所属项目" disabled={busy} value={projectId} onChange={e => setTarget(e.target.value)}>
          <option disabled value="">选择项目</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
        <input ref={input} aria-label="新增待办" placeholder="写下待办，回车添加" maxLength={300} disabled={busy || !projectId}
          value={draft?.title ?? ''} onChange={e => updateDraft({ title: e.target.value })}/>
        <button type="button" className="pb-mark" aria-pressed={Boolean(draft?.important)} disabled={busy || !projectId}
          aria-label="新增时标为重点" onClick={() => updateDraft({ important: !draft?.important })}><span className="pb-dot"/>重点</button>
        <button className="pb-main" disabled={busy || !projectId || !draft?.title.trim()} type="submit">
          <MaterialIcon name="add" size={16}/>添加</button>
      </form>}
      <div className="pb-list" ref={done ? completedList : pendingList}>
        {items.length ? items.map(row) : <div className="pb-empty">
          <MaterialIcon name={done ? 'check_circle' : 'checklist'} size={32}/>
          {done ? '勾选左侧待办，完成的事项就会出现在这里。' : priority ? '当前没有重点待办' : '暂无待办'}
          {!done && priority && <button type="button" onClick={() => setPriority(false)}>查看全部待办</button>}
        </div>}
      </div>
    </section>
  }

  const labels = { create: '新建项目', rename: '编辑项目', edit: '编辑任务', remove: '删除任务' }
  return <main className="ops-pb">
    <header className="pb-top">
      <div><h1>项目管理</h1>
        {board && <p aria-live="polite">{projects.length} 个项目　·　{tasks.filter(t => !t.completedAt).length} 项待办　·　{tasks.filter(t => !t.completedAt && t.important).length} 项重点</p>}
      </div>
      <button type="button" disabled={busy} className="pb-icon" title="刷新清单" aria-label="刷新" onClick={() => void load()}>
        <MaterialIcon name="refresh" size={20}/></button>
      <button className="pb-main" disabled={busy || !board} onClick={() => setDialog({ kind: 'create', id: crypto.randomUUID(), name: '', url: '' })}>
        <MaterialIcon name="add" size={20}/>新建项目</button>
    </header>
    {!dialog && warning}
    {!board ? !error && <p role="status">正在读取项目…</p> : <>
      <nav className="pb-switch" aria-label="项目清单">
        {entry()}{projects.map(p => entry(p))}
      </nav>
      {active && <div className="pb-links">
        <strong>{active.name}</strong>
        <button type="button" className="pb-icon" title="编辑项目" aria-label="编辑项目" disabled={busy}
          onClick={() => setDialog({ kind: 'rename', id: active.id, name: active.name, url: active.url ?? '' })}>
          <MaterialIcon name="edit" size={16}/></button>
        {active.url && <a href={active.url} target="_blank" rel="noopener noreferrer">打开项目<MaterialIcon name="open_in_new" size={16}/></a>}
        {active.links?.map(item => <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
          {item.name}<MaterialIcon name="open_in_new" size={16}/></a>)}
      </div>}
      <div className="pb-columns" aria-busy={busy}>{column(false)}{column(true)}</div>
    </>}
    <dialog ref={modal} aria-labelledby="pb-heading" onCancel={event => {
      event.preventDefault()
      if (!busy) setDialog(undefined)
    }}>
      {dialog && <form onSubmit={confirm}>
        <h2 id="pb-heading">{labels[dialog.kind]}</h2>
        {warning}
        {'name' in dialog ? <>
          <label>项目名称<input autoFocus required maxLength={40} value={dialog.name} onChange={e => setDialog({ ...dialog, name: e.target.value })}/></label>
          <label>项目网址（选填）<input type="url" maxLength={1024} placeholder="https://" value={dialog.url}
            onChange={e => setDialog({ ...dialog, url: e.target.value })}/></label>
        </> : dialog.kind === 'remove' ? <p>确认删除「{dialog.title}」？删除后无法恢复。</p> :
          <label>任务内容<input autoFocus required maxLength={300} value={dialog.title} onChange={e => setDialog({ ...dialog, title: e.target.value })}/></label>}
        <div className="pb-actions">
          {dialog.kind === 'edit' && <button className="pb-danger" disabled={busy} type="button" onClick={() => setDialog({ ...dialog, kind: 'remove' })}>
            <MaterialIcon name="delete" size={16}/>删除</button>}
          <button disabled={busy} type="button" onClick={() => setDialog(undefined)}>取消</button>
          <button className="pb-main" data-danger={dialog.kind === 'remove'} type="submit"
            disabled={busy || !('name' in dialog ? dialog.name : dialog.title).trim()}>{dialog.kind === 'remove' ? '确认删除' : '保存'}</button>
        </div>
      </form>}
    </dialog>
  </main>
}
