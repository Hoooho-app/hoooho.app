import { useEffect, useRef, useState, type FormEvent } from 'react'
import { opsApiRequest } from '../../services/opsAuth'
import './cost-connections.css'

const path = '/api/ops/billing-connections'
const labels = { gmail: '账单邮箱', railway: 'Railway', aliyun: '阿里云', github: 'GitHub', cloudflare: 'Cloudflare', openai: 'OpenAI API' }
type Provider = keyof typeof labels
type Connections = { configured: string[]; managed: string[]; mailLastSeen?: string; mailPaired: boolean }
type Files = { script: string; manifest: string }
type Props = { token: string; initial: string; onClose: () => void; onChanged: () => Promise<void> }
type Field = [name: string, title: string, kind?: 'secret' | 'optional']
const fields: Record<Exclude<Provider, 'gmail'>, { guide: string; entries: Field[] }> = {
  railway: {
    guide: '工作区费用已含 Volume。请使用限定工作区的专用令牌，其权限可能超出账单读取范围。',
    entries: [['OPS_RAILWAY_WORKSPACE', '工作区 ID'], ['OPS_RAILWAY_API_TOKEN', '工作区 API 令牌', 'secret']]
  },
  aliyun: {
    guide: '查询中国站可用额度和当月应付金额。请为 RAM 账号授予 bss:QueryAccountBill 和 bss:DescribeAcccount。账单约延迟一天。',
    entries: [['OPS_ALIYUN_BILL_ACCESS_KEY_ID', 'AccessKey ID'], ['OPS_ALIYUN_BILL_ACCESS_KEY_SECRET', 'AccessKey Secret', 'secret'],
      ['OPS_ALIYUN_BILL_SECURITY_TOKEN', '使用临时凭据时填写 STS Token', 'optional']]
  },
  github: {
    guide: '按月读取净用量费用。组织需 Administration 读取权限，个人需 Plan 读取权限。',
    entries: [['OPS_GITHUB_BILLING_TOKEN', '访问令牌', 'secret']]
  },
  cloudflare: {
    guide: '需要 Billing Read 权限。读取最近一批订阅的基价和应付日，不含额外用量和税费。',
    entries: [['OPS_CLOUDFLARE_ACCOUNT_ID', '账户 ID'], ['OPS_CLOUDFLARE_BILLING_TOKEN', 'API 令牌', 'secret']]
  },
  openai: {
    guide: '使用专用组织管理密钥，仅读取 UTC 当月组织费用。密钥本身有管理权限，请勿填入项目密钥。充值和订阅另看账单邮箱。',
    entries: [['OPS_OPENAI_ADMIN_KEY', '组织 Admin API Key', 'secret']]
  }
}
const channel = (id: string): Provider => id === 'railway-volume' ? 'railway' :
  Object.hasOwn(labels, id) ? id as Provider : 'gmail'

export function CostConnections({ token, initial, onClose, onChanged }: Props) {
  const panel = useRef<HTMLDialogElement>(null)
  const [provider, setProvider] = useState(channel(initial))
  const [status, setStatus] = useState<Connections>()
  const [files, setFiles] = useState<Files>()
  const [personal, setPersonal] = useState(false)
  const [pair, setPair] = useState('')
  const [busy, setBusy] = useState('读取连接状态…')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [manualCopy, setManualCopy] = useState<keyof Files>()
  const gmail = provider === 'gmail'
  const configured = status?.configured.includes(provider) || (gmail && status?.mailPaired)
  const managed = status?.managed.includes(provider)
  const server = configured && !managed
  const last = status?.mailPaired && status.mailLastSeen ? Date.parse(status.mailLastSeen) : NaN
  const seen = Number.isFinite(last)
  const setup = gmail ? null : fields[provider]
  const entries: Field[] = [...(setup?.entries ?? [])]
  if (provider === 'github') entries.unshift(personal ? ['OPS_GITHUB_BILLING_USER', 'GitHub 用户名'] : ['OPS_GITHUB_BILLING_ORG', '组织名'])
  const read = (signal = AbortSignal.timeout(15000)) => opsApiRequest<Connections>(path, { token, signal })

  useEffect(() => {
    const dialog = panel.current!
    dialog.showModal()
    const controller = new AbortController()
    read(AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])).then(setStatus).catch(() => {
      if (!controller.signal.aborted) setError('读取连接状态失败，请重试。')
    }).finally(() => { if (!controller.signal.aborted) setBusy('') })
    return () => { controller.abort(); dialog.close() }
  }, [token])

  const clear = () => { setNotice(''); setError(''); setManualCopy(undefined) }
  const leave = () => !pair || window.confirm('离开后无法再次查看当前令牌。已保存到脚本属性了吗？')
  const close = () => { if (!busy && leave()) onClose() }
  const act = async (task: 'refresh' | 'save' | 'pair' | 'remove' | 'files', form?: HTMLFormElement) => {
    if (busy) return
    if (task === 'remove' && !window.confirm(gmail ? '撤销邮箱配对？新账单将停止同步。请另在 Google 中移除脚本触发器并撤销授权。'
      : '移除此处保存的' + labels[provider] + '凭据？请到服务商处另行撤销令牌。')) return
    if (task === 'pair' && (status?.mailPaired || pair) && !window.confirm('重置后原配对令牌立即失效，需更新脚本属性。继续吗？')) return
    clear()
    setBusy({ refresh: '读取连接状态…', save: '正在验证账单权限…', pair: '生成令牌…', remove: '移除中…', files: '读取脚本…' }[task])
    let updated = false
    try {
      if (task === 'files') {
        const result = await opsApiRequest<Files>(path + '/script', { token, signal: AbortSignal.timeout(15000) })
        if (!result.script || !result.manifest) throw Error()
        setFiles(result)
        return
      }
      if (task === 'save' && form) {
        const data = new FormData(form)
        const values: Record<string, string> = {}
        for (const [name, , kind] of entries) {
          const value = String(data.get(name) || '').trim()
          if (value) values[name] = value
          else if (kind !== 'optional') { setError('请填写所有必填字段。'); return }
        }
        await opsApiRequest(path, { token, method: 'POST', body: { provider, values }, signal: AbortSignal.timeout(60000) })
        form.reset()
        setNotice('已验证账单读取权限并保存。')
      } else if (task === 'pair') {
        const result = await opsApiRequest<{ token: string }>(path, { token, method: 'POST', body: { provider }, signal: AbortSignal.timeout(15000) })
        if (!result.token) throw Error()
        setPair(result.token)
        setStatus(prev => prev && ({ ...prev, mailPaired: true, mailLastSeen: undefined }))
      } else if (task === 'remove') {
        await opsApiRequest(path, { token, method: 'DELETE', body: { provider }, signal: AbortSignal.timeout(15000) })
        setPair('')
        setNotice(gmail ? '配对已撤销。运行 removeBilling 清理触发器，再到 Google 撤销脚本授权。' : '已移除本地配置。')
      }
      updated = task !== 'refresh'
      const next = await read()
      setStatus(next)
      if (next.mailPaired && next.mailLastSeen) setPair('')
      await onChanged()
    } catch {
      setError(updated ? '操作已提交，状态同步失败，请刷新确认。' : task === 'save'
        ? '未能确认保存。请核对账号、读取权限和凭据有效期，刷新状态后重试。' : '请求失败，请检查网络并重试。')
    } finally { setBusy('') }
  }
  const copy = async (item: keyof Files | 'pair') => {
    clear()
    try {
      await navigator.clipboard.writeText(item === 'pair' ? pair : files![item])
      setNotice(({ pair: '令牌', script: '脚本', manifest: '清单' })[item] + '已复制。')
    } catch {
      if (item !== 'pair') setManualCopy(item)
      setError('浏览器未允许复制，请手动选取内容。')
    }
  }
  return <dialog ref={panel} className="cc-drawer" aria-labelledby="cc-title" onCancel={e => { e.preventDefault(); close() }}>
    <header><div><h2 id="cc-title">连接费用来源</h2><p>只通过官方接口或账单邮件更新</p></div>
      <button type="button" aria-label="关闭连接面板" disabled={!!busy} onClick={close}>×</button></header>
    <div className="cc-inside">
      <nav aria-label="连接渠道">{(Object.keys(labels) as Provider[]).map(id =>
        <button key={id} disabled={!!busy} aria-pressed={provider === id} onClick={() => {
          if (id !== provider && leave()) { clear(); setPair(''); setProvider(id) }
        }}>{labels[id]}</button>)}</nav>
      <div className="cc-status">
        <div><strong>{labels[provider]}</strong><span>{!status ? '待查询' : gmail ? seen ? '已收到同步' :
          status.mailPaired ? '等待首次同步' : '尚未配对' : configured ? '已配置' : '待授权'}</span>
          {server && <p>由服务器维护，请联系管理员变更。</p>}
          {seen && gmail && <p>最近同步 {new Date(last).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })}（北京时间）</p>}
        </div>
        <button disabled={!!busy} onClick={() => act('refresh')}>刷新状态</button>
      </div>
      {status && !server && (setup ? <form key={provider} method="post" autoComplete="off"
        onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void act('save', e.currentTarget) }}>
        <p>{setup.guide}</p>
        {provider === 'github' && <label>账号类型<select value={personal ? 'user' : 'org'} disabled={!!busy}
          onChange={e => setPersonal(e.target.value === 'user')}><option value="org">组织</option><option value="user">个人</option></select></label>}
        {entries.map(([name, title, kind]) => <label key={name}>{title}
          <input type={kind ? 'password' : 'text'} autoComplete="off" spellCheck={false} autoCapitalize="none"
            name={name} required={kind !== 'optional'} disabled={!!busy} /></label>)}
        <p>凭据经验证后加密保存在服务器，本页不回显已保存的密钥。</p>
        <button type="submit" className="cc-main" disabled={!!busy}>{configured ? '验证并替换' : '验证并保存'}</button>
      </form> : <section>
        <p>脚本在你的 Google 账户运行。Gmail 只读权限覆盖整个邮箱，脚本按供应商查找近 120 天的账单，仅回传提取字段和去重摘要。</p>
        <ol>
          <li>在 <a target="_blank" rel="noopener noreferrer" href="https://script.google.com/home">Google Apps Script</a> 新建私有项目，无需发布或共享。把脚本粘贴到 Code.gs，在项目设置中显示并替换 appsscript.json 清单，确认高级服务 Gmail v1 已启用。
            <div className="cc-row">{files ? <>
              <button onClick={() => copy('script')}>复制脚本</button>
              <button onClick={() => copy('manifest')}>复制清单</button></> :
              <button onClick={() => act('files')} disabled={!!busy}>获取脚本和清单</button>}</div>
            {manualCopy && files && <textarea aria-label="手动复制内容" readOnly onFocus={e => e.target.select()} value={files[manualCopy]} />}
          </li>
          <li>将配对令牌存入项目设置的脚本属性 <code>HOOOHO_BILLING_TOKEN</code>。
            <div className="cc-row"><button className="cc-main" disabled={!!busy} onClick={() => act('pair')}>
              {status.mailPaired ? '重置配对令牌' : '生成配对令牌'}</button></div>
            {pair && <div className="cc-pair"><p>仅显示本次，请立即保存，勿分享。</p>
              <input readOnly aria-label="本次配对令牌" spellCheck={false} value={pair} onFocus={e => e.target.select()} />
              <button onClick={() => copy('pair')}>复制令牌</button></div>}
          </li>
          <li>保存项目，运行 <code>setupBilling</code> 并亲自授权，再点“刷新状态”。首次同步成功后，每天北京时间 7–8 点自动更新。具体账单以费用明细为准。</li>
        </ol>
        <details><summary>限定搜索范围或立即同步</summary><p>每次最多匹配 300 封候选邮件。可将脚本属性 HOOOHO_BILLING_LABEL_NAME 设为已有 Gmail 标签名，再运行 syncBilling 立即同步。</p></details>
      </section>)}
      {managed && <button className="cc-remove" disabled={!!busy} onClick={() => act('remove')}>{gmail ? '撤销配对' : '移除已保存凭据'}</button>}
    </div>
    {(busy || notice || error) && <footer role={error ? 'alert' : 'status'}>{busy || error || notice}</footer>}
  </dialog>
}
