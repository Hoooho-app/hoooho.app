import { Cashflow } from './Cashflow'
import { CaptureDialog } from './CaptureDialog'
import { BILLING_CATEGORIES, BILLING_MODES, billingDefinition } from '../../../shared/ops-billing-catalog.mjs'
import { CompleteImage } from '../../components/common/CompleteImage'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Camera, Check, Clock3, ExternalLink, Eye, History, ImageOff, LogIn, Plus, RefreshCw, Settings2, ShieldCheck, Upload, WalletCards, X } from '../../components/icons'
import { HohoButton } from '../../components/design-system/HohoButton'
import { OPS_PROJECTS, opsProjectId } from '../../../shared/ops-projects.mjs'
import { OpsProjectPicker, useOpsProject, useOpsViewedReceipt, useOpsInbox } from './workspace'
import { useAppStore } from '../../store/useAppStore'
import {
  formatBillingMetric, createBillingSource, getBillingHistory, getBillingSnapshotImage, getBillingSources, refreshAllBillingSources,
  refreshBillingSource, updateBillingSnapshot, updateBillingSource, uploadBillingSnapshot,
  type BillingFrequency, type BillingMethod, type BillingOverview, type BillingSnapshot, type BillingSource, type BillingSourceInput, type BillingStatus
} from '../../services/ops'
import './ops.css'

const statusMap: Record<BillingStatus, { label: string; detail: string; tone: string }> = {
  success: { label: '更新成功', detail: '当前显示最新成功快照', tone: 'success' },
  updating: { label: '正在更新', detail: '正在读取费用页面', tone: 'working' },
  relogin: { label: '需要重新登录', detail: '已停止自动任务并保留旧快照', tone: 'warning' },
  manual: { label: '采集待接入', detail: '原有截图保留，等待自动采集授权', tone: 'warning' },
  failed: { label: '更新失败', detail: '已保留上一张成功快照', tone: 'error' },
  unconfigured: { label: '尚未配置', detail: '采集方式已选，连接器尚未接入', tone: 'neutral' }
}
const methodMap: Record<BillingMethod, string> = { api: '官方 API', 'automatic-screenshot': '自动截图', 'manual-screenshot': '历史截图（兼容）' }
const frequencyMap: Record<BillingFrequency, string> = { daily: '每天', weekly: '每周', manual: '仅手动' }
const formatTime = (value: string | null) => value ? new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '尚无成功记录'
const stale = (source: BillingSource) => Boolean(source.latestSnapshot && source.lastAttemptAt && source.lastSuccessAt && source.lastAttemptAt > source.lastSuccessAt && source.status !== 'success')

export function OpsPage() {
  const token = useAppStore((state) => state.opsAuthToken)!
  const { project } = useOpsProject('hoooho')
  const [params, setParams] = useSearchParams()
  const inbox = useOpsInbox()
  const [category, setCategory] = useState('all')
  const [billingMode, setBillingMode] = useState('all')
  const targetSource = params.get('source')
  const targetEvent = params.get('event')
  const [focusedSource, setFocusedSource] = useState<string | null>(null)
  const [sources, setSources] = useState<BillingSource[]>([])
  const [inactiveSources, setInactiveSources] = useState<string[]>([])
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshingAll, setRefreshingAll] = useState(false)
  const [refreshingId, setRefreshingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [managing, setManaging] = useState<BillingSource | null>(null)
  const [uploading, setUploading] = useState<BillingSource | null>(null)
  const [healthFilter, setHealthFilter] = useState('all')
  const [large, setLarge] = useState<BillingSource | null>(null)

  const load = async (signal?: AbortSignal) => {
    setOverview(null)
    const data = await getBillingSources(token, signal)
    if (signal?.aborted) return
    setSources(data.sources); setInactiveSources(data.inactiveSources); setOverview(data.summary)
  }
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setSources([]); setError('')
    load(controller.signal).catch((cause) => { if (!controller.signal.aborted) setError(cause.message) }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [token])

  const refreshAll = async () => {
    setRefreshingAll(true); setError(''); setOverview(null)
    try { const data = await refreshAllBillingSources(token, project); setSources(data.sources); setInactiveSources(data.inactiveSources); setOverview(data.summary) }
    catch (cause) { setError(cause instanceof Error ? cause.message : '更新失败') }
    finally { setRefreshingAll(false) }
  }
  const refreshOne = async (source: BillingSource) => {
    setRefreshingId(source.id); setError(''); setOverview(null)
    try { const updated = await refreshBillingSource(token, source.id); setSources((all) => all.map((item) => item.id === updated.id ? updated : item)); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : '更新失败') }
    finally { setRefreshingId(null) }
  }
  const replace = (updated: BillingSource) => { setSources((all) => all.map((item) => item.id === updated.id ? updated : item)); load().catch(cause => setError(cause instanceof Error ? cause.message : '概览同步失败')) }

  const projectSources = sources.filter(source => project === 'all' || opsProjectId(source.projectId) === project)
  const visibleSources = projectSources.filter(source => (category === 'all' || source.category === category) && (billingMode === 'all' || source.billingModes?.includes(billingMode)))
  const filteredSources = visibleSources.filter(source => healthFilter === 'all' || (healthFilter === 'attention' ? ['critical','warning','notice'].includes(source.health?.level ?? '') : (source.health?.level ?? 'unknown') === healthFilter))
  const connecting = sources.find(source => source.id === params.get('connect') && source.billing?.connectable) ?? null
  const closeConnection = () => { setParams(previous => { const next = new URLSearchParams(previous); next.delete('connect'); return next }) }
  useEffect(() => { if (targetSource) { setCategory('all'); setBillingMode('all'); setHealthFilter('all') } }, [targetSource, targetEvent])
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
  const enabled = visibleSources.filter(source => source.enabled)
  const scopedOverview = !overview ? null : { total: enabled.length, updatedToday: enabled.filter(source => source.lastSuccessAt && new Date(source.lastSuccessAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) === today).length, relogin: enabled.filter(source => source.status === 'relogin').length, failed: enabled.filter(source => source.status === 'failed').length }
  useEffect(() => {
    setFocusedSource(null)
    if (loading || !targetSource || !visibleSources.some(source => source.id === targetSource)) return
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(`billing-source-${targetSource}`)
      element?.scrollIntoView({ block: 'center' })
      element?.focus({ preventScroll: true })
      if (element) setFocusedSource(targetSource)
    })
    return () => cancelAnimationFrame(frame)
  }, [loading, targetSource, targetEvent, project, sources])

  return <main className="ops-page">
    <header className="ops-topbar">
      <div className="ops-heading"><span><WalletCards size={17} />内部只读费用工作台</span><h1>Hoooho · 费用总控台</h1><p>集中查看各个平台的余额、用量、套餐与续费信息</p></div>
      <div className="ops-actions">

        <HohoButton variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />新增费用来源</HohoButton>
        <HohoButton loading={refreshingAll} onClick={refreshAll}><RefreshCw size={16} />立即更新全部</HohoButton>

      </div>
    </header>

    <div className="ops-billing-projects"><OpsProjectPicker fallback="hoooho" /></div>
    {targetSource && !loading && !visibleSources.some(source => source.id === targetSource) && <p className="ops-error" role="alert">该费用来源不存在或不属于当前项目，未确认已查看。</p>}
    <div className="ops-security-note"><ShieldCheck size={18} /><span><strong>仅管理员可见</strong> 快照通过已授权接口读取，不生成公开图片链接；自动任务不会绕过验证码、MFA 或 CAPTCHA。</span></div>
    {error && <div className="ops-error" role="alert"><AlertTriangle size={18} /><span>{error}</span><button onClick={() => setError('')} aria-label="关闭错误"><X size={16} /></button></div>}

    {!loading && !error && visibleSources.length > 0 && <Cashflow key={project} rows={visibleSources}
      save={async(id,costRule)=>{
        const updated=await updateBillingSource(token,id,{costRule})
        if (costRule ? (!updated.costRule || Object.entries(costRule).some(([key,v])=>Reflect.get(updated.costRule!,key)!==v)) : updated.costRule!==null) throw new Error('规则尚未保存')
        replace(updated)
      }}
      connect={id=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('connect',id);return next})}
      locate={id=>{
        setHealthFilter('all')
        requestAnimationFrame(()=>{
          const card = document.getElementById('billing-source-'+id)
          card?.scrollIntoView({block:'center'});card?.focus({preventScroll:true})
        })
      }}/>}
    <section className="ops-summary" aria-label="更新概览">
      <Summary label="费用来源总数" value={loading || !scopedOverview ? '—' : String(scopedOverview.total)} detail="已启用的采集来源" />
      <Summary label="今日已更新" value={loading || !scopedOverview ? '—' : String(scopedOverview.updatedToday)} detail="已启用来源 · 今天有成功采集（北京时间）" tone="success" />
      <Summary label="需要重新登录" value={loading || !scopedOverview ? '—' : String(scopedOverview.relogin)} detail="已启用来源 · 自动任务已暂停" tone={scopedOverview?.relogin ? 'warning' : undefined} />
      <Summary label="更新失败" value={loading || !scopedOverview ? '—' : String(scopedOverview.failed)} detail="已启用来源 · 仍保留最近成功快照" tone={scopedOverview?.failed ? 'error' : undefined} />
    </section>

    <nav className="ops-billing-categories" aria-label="费用用途分类">{[{id:'all',name:'全部分类'},...BILLING_CATEGORIES].map(item => <button type="button" key={item.id} aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}>{item.name}<span>{loading||error?'—':projectSources.filter(source=>item.id==='all'||source.category===item.id).length}</span></button>)}</nav>
    <label className="ops-billing-mode-filter">计费结构<select aria-label="筛选计费结构" value={billingMode} onChange={event=>setBillingMode(event.target.value)}><option value="all">全部计费结构</option>{BILLING_MODES.map(mode=><option key={mode.id} value={mode.id}>{mode.name}</option>)}</select><span>同一平台可以同时包含订阅与按量费用，以实际账单为准。</span></label>
    <section className="ops-finance-filters" aria-label="费用状态筛选">{[{ id: 'all', label: '全部费用' }, { id: 'attention', label: '到期或不足' }, { id: 'unknown', label: '待核验' }, { id: 'normal', label: '已读取项暂无异常' }].map(filter => <button key={filter.id} type="button" aria-pressed={healthFilter === filter.id} onClick={() => setHealthFilter(filter.id)}>{filter.label}<strong>{loading || error ? '—' : visibleSources.filter(source => filter.id === 'all' || filter.id === 'attention' ? filter.id === 'all' || ['critical', 'warning', 'notice'].includes(source.health?.level ?? '') : (source.health?.level ?? 'unknown') === filter.id).length}</strong></button>)}</section>
    <section className="ops-sources-section">
      <div className="ops-section-heading"><div><span>Latest snapshots</span><h2>费用来源快照</h2><p>自动读取费用字段并保留账单区域快照；未知或过期数据不视为正常。</p></div><p><Clock3 size={15} />自动任务每日 08:00（Asia/Shanghai）串行执行</p></div>
      {loading ? <LoadingGrid /> : BILLING_CATEGORIES.map(group => { const groupSources=filteredSources.filter(source=>source.category===group.id); return groupSources.length ? <section className="ops-billing-category-section" key={group.id} aria-label={group.name} role="region"><header><h2>{group.name}</h2><span>{groupSources.length} 个来源</span></header><div className="ops-source-grid">{groupSources.map(source=><SourceCard key={source.id} source={source} token={token} targetEvent={focusedSource===source.id?targetEvent:null} targeted={targetSource===source.id} refreshing={refreshingId===source.id} onRefresh={()=>refreshOne(source)} onManage={()=>setManaging(source)} onConnect={()=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('connect',source.id);return next})} onUpload={()=>setUploading(source)} onLarge={()=>setLarge(source)}/>)}</div></section> : null })}
      {!loading && !error && projectSources.length>0 && !filteredSources.length && <div className="ops-inbox-empty"><h2>当前筛选没有费用来源</h2><button type="button" onClick={()=>{setCategory('all');setBillingMode('all');setHealthFilter('all')}}>查看全部分类</button></div>}
    </section>

    {!loading && !error && !projectSources.length && <section className="ops-inbox-empty"><h2>该项目暂无费用来源</h2><p>可以新增来源，或在已有来源的管理中设置所属项目。</p></section>}
    <section className="ops-inactive"><div><h2>暂不采集</h2><p>尚未启用的平台保留为普通文字，不创建截图任务。</p></div><ul>{inactiveSources.map((item) => <li key={item}>{item}</li>)}</ul></section>

    {connecting && <CaptureDialog key={connecting.id} source={connecting} token={token} onClose={closeConnection} onConnected={source=>{replace(source);closeConnection();void inbox?.refresh()}}/>}
    {creating && <SourceDrawer projectId={project === 'all' ? 'hoooho' : project} title="新增费用来源" submitLabel="新增来源" onClose={() => setCreating(false)} onSubmit={async (values) => { const created = await createBillingSource(token, values); setSources((all) => [...all, created]); setCreating(false); await load() }} />}
    {managing && <ManageDrawer source={managing} token={token} onImport={() => { setUploading(managing); setManaging(null) }} onClose={() => setManaging(null)} onSaved={(updated) => { replace(updated); setManaging(updated) }} />}
    {uploading && <UploadDrawer source={uploading} token={token} onClose={() => setUploading(null)} onUploaded={(updated) => { replace(updated); setUploading(null) }} />}
    {large && large.latestSnapshot && <SnapshotModal source={large} token={token} onClose={() => setLarge(null)} />}
  </main>
}

function Summary({ label, value, detail, tone }: { label: string; value: string; detail: string; tone?: string }) {
  return <article data-tone={tone}><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>
}

function SourceCard({ source, token, targetEvent, targeted, refreshing, onRefresh, onManage, onConnect, onUpload, onLarge }: { source: BillingSource; token: string; targetEvent?: string | null; targeted?: boolean; refreshing: boolean; onRefresh: () => void; onManage: () => void; onConnect: () => void; onUpload: () => void; onLarge: () => void }) {
  const snapshot = useSnapshotUrl(token, source.id, source.latestSnapshot?.id ?? null)
  const [imageReady, setImageReady] = useState(false)
  const snapshotId = useRef(source.latestSnapshot?.id)
  snapshotId.current = source.latestSnapshot?.id
  useEffect(() => setImageReady(false), [source.latestSnapshot?.id])
  const viewed = useOpsViewedReceipt(targetEvent, Boolean(targetEvent?.startsWith(`billing:${source.id}:`) && (!targetEvent.includes(':snapshot:') || imageReady)))
  const state = statusMap[source.status]
  return <article className="ops-source-card" id={`billing-source-${source.id}`} tabIndex={-1} data-target={targeted}>
    <header>
      <div className="ops-source-identity"><span className="ops-source-icon" aria-hidden="true">{source.icon}</span><div><h3>{source.name}</h3><p>{source.directImport?'官方费用读取':methodMap[source.method]} · {frequencyMap[source.frequency]}</p></div></div>
      <span className="ops-status" data-tone={state.tone}>{source.status === 'updating' ? <RefreshCw className="ops-spin" /> : source.status === 'success' ? <Check /> : source.status === 'relogin' ? <LogIn /> : <Clock3 />}{state.label}</span>
    </header>
    <p className="ops-billing-mode-tags">{source.billing?.modeNames.join(' · ') || '计费结构待核实'}</p><BillingFacts source={source}/><div className="ops-source-meta"><span>最近成功更新</span><strong>{formatTime(source.lastVerifiedAt ?? source.lastSuccessAt)}</strong></div>
    {stale(source) && <div className="ops-stale"><AlertTriangle size={15} />最新更新失败，当前显示的是 {formatTime(source.lastSuccessAt)} 快照</div>}
    <button className="ops-snapshot" onClick={source.latestSnapshot ? onLarge : source.billing?.connectable ? onConnect : onManage} aria-label={source.latestSnapshot ? `查看 ${source.name} 快照大图` : `连接 ${source.name} 费用采集`}>
      {snapshot.loading ? <div className="ops-snapshot-state"><RefreshCw className="ops-spin" /><span>正在安全读取快照</span></div> : snapshot.url ? <CompleteImage loading="lazy" src={snapshot.url} data-snapshot-id={source.latestSnapshot?.id} onLoad={async event => { const image = event.currentTarget; const id = image.dataset.snapshotId; try { await image.decode() } catch { return }; if (id === snapshotId.current && image.isConnected) setImageReady(true) }} alt={`${source.name} 最新费用页面快照`} /> : <div className="ops-snapshot-state"><ImageOff /><strong>{source.id === 'godaddy-domain' && source.health?.observedAt ? '官方到期数据已读取' : '尚无页面快照'}</strong><span>{source.connection?.detail ?? '等待自动采集授权，旧快照会继续保留。'}</span></div>}
    </button>
    {viewed.error && <p className="ops-image-error" role="alert">查看状态同步失败：{viewed.error} <button type="button" onClick={viewed.retry}>重新确认查看</button></p>}
    {snapshot.error && <p className="ops-image-error">{snapshot.error}</p>}
    <footer>
      <button onClick={source.latestSnapshot ? onLarge : onManage}>{source.latestSnapshot ? <><Eye size={15} />查看大图</> : <><Settings2 size={15} />{'采集状态'}</>}</button>
      <a href={source.platformUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} />打开原平台</a>
      <button onClick={onRefresh} disabled={refreshing}>{<RefreshCw className={refreshing ? 'ops-spin' : ''} size={15} />}{refreshing ? '更新中' : source.status === 'relogin' ? '验证会话并更新' : '立即更新'}</button>
      {source.billing?.connectable && <button type="button" onClick={onConnect}><LogIn size={15}/>{source.connection?.state==='ready'?'重新核对连接':'连接采集'}</button>}
      <button onClick={onManage}><Settings2 size={15} />管理</button>
    </footer>
  </article>
}

function BillingFacts({ source }: { source: BillingSource }) {
  const h=source.health, rows=source.fieldRows??[], read=rows.filter(row=>row.state==='available').length
  return <section className="ops-billing-facts" aria-label={`${source.name} 费用状态`}><div><strong className="ops-module-status" data-state={h?.level??'unknown'}>{h?.label??'待核验'}</strong><span className="ops-module-muted">{read} / {rows.length} 项已读取</span></div>
    {h?.reasons.map(reason=><p className="ops-billing-reason" key={reason.code}>{reason.label}{!h.fresh?'（上次读取，尚待复核）':''}</p>)}
    <dl>{rows.map(row=><div key={row.key}><dt>{row.label}</dt><dd data-field-state={row.state}>{row.metric?formatBillingMetric(row.metric,row.kind):row.reason}</dd></div>)}</dl>
    {source.connection?.state!=='ready'&&<p className="ops-module-muted">{source.connection?.label} · {source.connection?.detail}</p>}
    <p className="ops-module-muted">{source.id==='godaddy-domain'?'本来源只读取域名注册到期，账户余额请查看注册商账户。':source.billing?.accountScope?'平台账单原始数据，未按项目分摊或跨币种合计。':'仅显示当前资源的已接入字段。'}</p>
    <p className="ops-module-muted">{h?.observedAt?`最近核验：${formatTime(h.observedAt)}`:'连接授权后记录实际核验时间'}{source.nextRunAt?` · 下次任务：${formatTime(source.nextRunAt)}`:''}</p>
  </section>
}

function useSnapshotUrl(token: string, sourceId: string, snapshotId: string | null) {
  const [url, setUrl] = useState<string | null>(null), [loading, setLoading] = useState(Boolean(snapshotId)), [error, setError] = useState('')
  useEffect(() => {
    if (!snapshotId) { setUrl(null); setLoading(false); setError(''); return }
    const controller = new AbortController(); let objectUrl = ''
    setLoading(true); setError('')
    getBillingSnapshotImage(token, sourceId, snapshotId, controller.signal).then((blob) => { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl) }).catch((cause) => { if (cause.name !== 'AbortError') setError(cause.message) }).finally(() => setLoading(false))
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [token, sourceId, snapshotId])
  return { url, loading, error }
}

function LoadingGrid() { return <div className="ops-source-grid" aria-label="正在读取费用来源">{Array.from({ length: 6 }, (_, index) => <div className="ops-source-card ops-source-skeleton" key={index}><i /><i /><i /></div>)}</div> }

const defaultInput: BillingSourceInput = { name: '', icon: '', platformUrl: '', method: 'automatic-screenshot', frequency: 'daily', notes: '', loginUrl: '', targetDescription: '', targetSelector: '', waitCondition: '', enabled: true }

function BillingClassificationFields({form,field}:{form:BillingSourceInput;field:<K extends keyof BillingSourceInput>(key:K,value:BillingSourceInput[K])=>void}) { return <><Field label="用途分类"><select aria-label="用途分类" value={form.category??'other'} onChange={event=>field('category',event.target.value)}>{BILLING_CATEGORIES.map(category=><option value={category.id} key={category.id}>{category.name}</option>)}</select></Field><fieldset className="ops-billing-mode-fieldset"><legend>计费结构（可多选）</legend><div className="ops-billing-mode-choices">{BILLING_MODES.map(mode=><label key={mode.id}><input type="checkbox" checked={form.billingModes?.includes(mode.id)??false} onChange={event=>field('billingModes',event.target.checked?[...(form.billingModes??[]),mode.id]:(form.billingModes??[]).filter(id=>id!==mode.id))}/>{mode.name}</label>)}</div></fieldset></> }

function SourceDrawer({ title, submitLabel, source, projectId = 'hoooho', onClose, onSubmit }: { title: string; submitLabel: string; source?: BillingSource; projectId?: string; onClose: () => void; onSubmit: (values: BillingSourceInput) => Promise<void> }) {
  const [form, setForm] = useState<BillingSourceInput>(source ? { category: billingDefinition(source).category, billingModes: billingDefinition(source).modes, projectId: opsProjectId(source.projectId), name: source.name, icon: source.icon, platformUrl: source.platformUrl, method: source.method, frequency: source.frequency, notes: source.notes, loginUrl: source.loginUrl, targetDescription: source.targetDescription, targetSelector: source.targetSelector, waitCondition: source.waitCondition, enabled: source.enabled } : { ...defaultInput, projectId, category: 'other', billingModes: [] })
  const [saving, setSaving] = useState(false), [error, setError] = useState('')
  const field = <K extends keyof BillingSourceInput>(key: K, value: BillingSourceInput[K]) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setSaving(true); setError(''); try { await onSubmit(form) } catch (cause) { setError(cause instanceof Error ? cause.message : '保存失败') } finally { setSaving(false) } }
  return <Drawer title={title} subtitle="凭据只允许存放在服务器端安全配置中，不在这里填写密码、Cookie 或 Token。" onClose={onClose}>
    <form onSubmit={submit}><div className="ops-form-grid">
      <BillingClassificationFields form={form} field={field}/><Field label="所属项目"><select value={form.projectId ?? 'hoooho'} onChange={event => field('projectId', event.target.value)}>{OPS_PROJECTS.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</select></Field><Field label="平台名称"><input required maxLength={120} value={form.name} onChange={(event) => field('name', event.target.value)} /></Field>
      <Field label="平台图标缩写"><input maxLength={8} placeholder="例如 RW" value={form.icon} onChange={(event) => field('icon', event.target.value)} /></Field>
      <Field wide label="原平台费用页面地址"><input required type="url" placeholder="https://" value={form.platformUrl} onChange={(event) => field('platformUrl', event.target.value)} /></Field>
      <Field label="更新方式"><select value={form.method} onChange={(event) => field('method', event.target.value as BillingMethod)}>{Object.entries(methodMap).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="更新频率"><select value={form.frequency} onChange={(event) => field('frequency', event.target.value as BillingFrequency)}>{Object.entries(frequencyMap).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      {form.method === 'automatic-screenshot' && <><Field wide label="登录页面地址（可选）"><input type="url" placeholder="https://" value={form.loginUrl ?? ''} onChange={(event) => field('loginUrl', event.target.value)} /></Field><Field wide label="截图目标区域说明"><textarea placeholder="例如：账单页中的余额、用量与套餐区域" value={form.targetDescription ?? ''} onChange={(event) => field('targetDescription', event.target.value)} /></Field><p className="ops-module-muted">账单区域、读取字段与隐私遮罩需在服务器采集配置中核验。</p></>}
      <Field wide label="备注"><textarea value={form.notes} onChange={(event) => field('notes', event.target.value)} /></Field>
    </div>{error && <p className="ops-form-error">{error}</p>}<DrawerFooter saving={saving} onClose={onClose} submitLabel={submitLabel} /></form>
  </Drawer>
}

function ManageDrawer({ source, token, onClose, onSaved, onImport }: { source: BillingSource; token: string; onImport: () => void; onClose: () => void; onSaved: (source: BillingSource) => void }) {
  const [history, setHistory] = useState<BillingSnapshot[]>([]), [historyError, setHistoryError] = useState('')
  useEffect(() => { getBillingHistory(token, source.id).then((data) => setHistory(data.snapshots)).catch((cause) => setHistoryError(cause.message)) }, [token, source.id])
  const toggleImportant = async (snapshot: BillingSnapshot) => { const updated = await updateBillingSnapshot(token, source.id, snapshot.id, !snapshot.important); setHistory((all) => all.map((item) => item.id === updated.id ? updated : item)) }
  return <Drawer title="管理费用来源" subtitle={source.name} onClose={onClose}>
    <p className="ops-module-muted">{source.connection?.label} · {source.connection?.detail}</p><p className="ops-module-muted">点击来源卡片的连接采集，在控制台完成首次平台登录和账单核对；以后由后台更新。</p>
    <SourceDrawerContent source={source} onSubmit={async (values) => onSaved(await updateBillingSource(token, source.id, values))} onClose={onClose} />
    <button type="button" className="ops-legacy-import" onClick={onImport}>补充历史截图（可选）</button>
    <section className="ops-history"><div><History size={18} /><span><h3>最近 30 天快照</h3><p>重要记录不会自动清理</p></span></div>{historyError && <p className="ops-form-error">{historyError}</p>}{history.length === 0 ? <p className="ops-history-empty">尚无快照记录。</p> : <ul>{history.map((snapshot) => <li key={snapshot.id} data-result={snapshot.result}><span><strong>{formatTime(snapshot.createdAt)}</strong><small>{methodMap[snapshot.method]} · {snapshot.result === 'success' ? '成功' : snapshot.failureReason}</small></span><button onClick={() => toggleImportant(snapshot)} aria-pressed={snapshot.important}>{snapshot.important ? '已标记重要' : '标记为重要'}</button></li>)}</ul>}</section>
  </Drawer>
}

function SourceDrawerContent({ source, onSubmit, onClose }: { source: BillingSource; onSubmit: (values: BillingSourceInput) => Promise<void>; onClose: () => void }) {
  const [form, setForm] = useState<BillingSourceInput>({ category: billingDefinition(source).category, billingModes: billingDefinition(source).modes, projectId: opsProjectId(source.projectId), name: source.name, icon: source.icon, platformUrl: source.platformUrl, method: source.method, frequency: source.frequency, notes: source.notes, loginUrl: source.loginUrl, targetDescription: source.targetDescription, targetSelector: source.targetSelector, waitCondition: source.waitCondition, enabled: source.enabled })
  const [saving, setSaving] = useState(false), [error, setError] = useState('')
  const field = <K extends keyof BillingSourceInput>(key: K, value: BillingSourceInput[K]) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setSaving(true); setError(''); try { await onSubmit(form) } catch (cause) { setError(cause instanceof Error ? cause.message : '保存失败') } finally { setSaving(false) } }
  return <form onSubmit={submit}><div className="ops-form-grid">
    <BillingClassificationFields form={form} field={field}/><Field label="所属项目"><select value={form.projectId ?? 'hoooho'} onChange={event => field('projectId', event.target.value)}>{OPS_PROJECTS.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</select></Field><Field label="平台名称"><input required value={form.name} onChange={(event) => field('name', event.target.value)} /></Field><Field label="图标缩写"><input maxLength={8} value={form.icon} onChange={(event) => field('icon', event.target.value)} /></Field>
    <Field wide label="原平台费用页面地址"><input required type="url" value={form.platformUrl} onChange={(event) => field('platformUrl', event.target.value)} /></Field><Field label="更新方式"><select value={form.method} onChange={(event) => field('method', event.target.value as BillingMethod)}>{Object.entries(methodMap).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field><Field label="更新频率"><select value={form.frequency} onChange={(event) => field('frequency', event.target.value as BillingFrequency)}>{Object.entries(frequencyMap).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field><Field wide label="截图目标区域说明"><textarea value={form.targetDescription ?? ''} onChange={(event) => field('targetDescription', event.target.value)} /></Field><Field wide label="备注"><textarea value={form.notes} onChange={(event) => field('notes', event.target.value)} /></Field>
  </div>{error && <p className="ops-form-error">{error}</p>}<DrawerFooter saving={saving} onClose={onClose} submitLabel="保存设置" /></form>
}

function UploadDrawer({ source, token, onClose, onUploaded }: { source: BillingSource; token: string; onClose: () => void; onUploaded: (source: BillingSource) => void }) {
  const [file, setFile] = useState<File | null>(null), [confirmed, setConfirmed] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!file || !confirmed) return
    setSaving(true); setError('')
    try { const dataUrl = await readFileAsDataUrl(file); onUploaded(await uploadBillingSnapshot(token, source.id, { name: file.name, type: file.type, dataUrl, privacyConfirmed: true })) }
    catch (cause) { setError(cause instanceof Error ? cause.message : '上传失败') } finally { setSaving(false) }
  }
  return <Drawer title="上传最新截图" subtitle={source.name} onClose={onClose}><form onSubmit={submit} className="ops-upload-form"><div className="ops-upload-drop"><Upload /><strong>{file ? file.name : '选择费用页面截图'}</strong><span>JPG、PNG 或 WebP，单张不超过 12MB</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></div><label className="ops-redaction-check"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /><span>我已检查并裁除邮箱、姓名、银行卡、地址、API Key、Token、订单号等无关隐私信息。</span></label>{error && <p className="ops-form-error">{error}</p>}<DrawerFooter saving={saving} disabled={!file || !confirmed} onClose={onClose} submitLabel="保存为最新快照" /></form></Drawer>
}

function SnapshotModal({ source, token, onClose }: { source: BillingSource; token: string; onClose: () => void }) {
  const snapshot = useSnapshotUrl(token, source.id, source.latestSnapshot!.id)
  return <div className="ops-modal-layer" role="dialog" aria-modal="true" aria-label={`${source.name} 快照大图`}><button className="ops-modal-backdrop" onClick={onClose} aria-label="关闭大图" /><section className="ops-modal"><header><div><h2>{source.name}</h2><p>{formatTime(source.lastSuccessAt)} · {methodMap[source.latestSnapshot!.method]}</p></div><button onClick={onClose} aria-label="关闭"><X /></button></header><div>{snapshot.url ? <CompleteImage loading="lazy" src={snapshot.url} alt={`${source.name} 费用页面大图`} /> : <div className="ops-snapshot-state"><ImageOff /><span>{snapshot.error || '正在读取快照'}</span></div>}</div></section></div>
}

function Drawer({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: React.ReactNode }) { return <div className="ops-drawer-layer"><button className="ops-backdrop" onClick={onClose} aria-label="关闭" /><aside className="ops-drawer" role="dialog" aria-modal="true" aria-labelledby="ops-drawer-title"><header><div><h2 id="ops-drawer-title">{title}</h2><p>{subtitle}</p></div><button onClick={onClose} aria-label="关闭"><X /></button></header>{children}</aside></div> }
function DrawerFooter({ saving, disabled, onClose, submitLabel }: { saving: boolean; disabled?: boolean; onClose: () => void; submitLabel: string }) { return <footer className="ops-drawer-footer"><HohoButton type="button" variant="secondary" onClick={onClose}>取消</HohoButton><HohoButton type="submit" loading={saving} disabled={disabled}>{submitLabel}</HohoButton></footer> }
function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) { return <label className={wide ? 'ops-field ops-field-wide' : 'ops-field'}><span>{label}</span>{children}</label> }
function readFileAsDataUrl(file: File) { return new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('无法读取截图')); reader.readAsDataURL(file) }) }
