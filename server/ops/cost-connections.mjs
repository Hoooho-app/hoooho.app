import {createHash,randomBytes,createCipheriv,createDecipheriv,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import path from 'node:path'
import {costImportConfigured} from './cost-imports.mjs'
import {costMailConfigured} from './cost-mail.mjs'
import {gmailScript,gmailManifest} from './cost-gmail-script.mjs'

const fields = {
  railway:['OPS_RAILWAY_WORKSPACE','OPS_RAILWAY_API_TOKEN'],
  github:['OPS_GITHUB_BILLING_TOKEN','OPS_GITHUB_BILLING_USER','OPS_GITHUB_BILLING_ORG'],
  cloudflare:['OPS_CLOUDFLARE_ACCOUNT_ID','OPS_CLOUDFLARE_BILLING_TOKEN'],
  aliyun:['OPS_ALIYUN_BILL_ACCESS_KEY_ID','OPS_ALIYUN_BILL_ACCESS_KEY_SECRET','OPS_ALIYUN_BILL_SECURITY_TOKEN'],
  openai:['OPS_OPENAI_ADMIN_KEY']
}
const providers=Object.keys(fields)
const ids=new Set([...providers,'resend','chatgpt-codex','apple-developer','godaddy-domain','figma'])
const problem=(message,status=400)=>Object.assign(new Error(message),{status,code:'COST_CONNECTION_ERROR'})
const digest=s=>createHash('sha256').update(s).digest()
const isIso=s=>typeof s==='string'&&s.length===24&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s

export function checkedBatch(body, now=Date.now()){
  if(!isIso(body?.at)||Math.abs(Date.parse(body.at)-now)>600000||!Array.isArray(body.events)||body.events.length>300)
    throw problem('请检查同步时间和数据量')
  const records=new Map()
  for(const e of body.events){
    const {id,sourceId,kind,amount,currency,date,dateBasis,observedAt}=e||{}
    if(!ids.has(sourceId)||typeof id!=='string'||!/^mail-[a-f0-9]{32}$/.test(id)||
      !(kind==='review' ? sourceId==='openai' && currency==='UNK' :
        ['paid','invoice','refund','upcoming'].includes(kind)&&['USD','CNY'].includes(currency))||
      !Number.isFinite(amount)||amount<=0||amount>=1e10||
      typeof date!=='string'||!/^20\d\d-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
      new Date(date).toISOString().slice(0,10)!==date||!['document','received'].includes(dateBasis)||
      (kind==='upcoming'&&dateBasis!=='document')||!isIso(observedAt)||Date.parse(observedAt)>now+600000)
      throw problem('凭证字段无效，未写入')
    records.set(id,{id,sourceId,kind,amount,currency,date,dateBasis,observedAt})
  }
  return [...records.values()]
}

// One owner, one application process. Store only encrypted credentials, separate
// from source records. Rotation/removal is serialized with authenticated delivery.
export class BillingConnections {
  #base; #dir; #file; #key; #probe; #saved={}; #queue=Promise.resolve(); #locked=false
  constructor(root, base, probe){
    this.#base=base
    this.env={...base}
    this.#probe=probe
    this.#dir=path.join(root,'ops','.billing-private')
    this.#file=path.join(this.#dir,'connections.bin')
    this.#key=path.join(this.#dir,'local.key')
    let blob
    try {blob=readFileSync(this.#file)}
    catch(e){if(e.code!=='ENOENT')this.#locked=true;return}
    try{
      const decipher=createDecipheriv('aes-256-gcm',readFileSync(this.#key),blob.subarray(0,12))
      decipher.setAuthTag(blob.subarray(12,28))
      this.#saved=JSON.parse(Buffer.concat([decipher.update(blob.subarray(28)),decipher.final()]).toString())
      this.#reload()
    } catch {this.#locked=true}
  }
  #reload(){
    for(const id of providers){
      for(const key of fields[id]){
        delete this.env[key]
        if(this.#base[key])this.env[key]=this.#base[key]
      }
      if(this.#saved[id]&&!costImportConfigured(id,this.#base)){
        for(const key of fields[id]){
          delete this.env[key]
          if(this.#saved[id][key])this.env[key]=this.#saved[id][key]
        }
      }
    }
  }
  #persist(next){
    if(this.#locked)throw problem('原连接配置不可用，未覆盖凭据',503)
    mkdirSync(this.#dir,{recursive:true,mode:0o700})
    let key
    try {key=readFileSync(this.#key)} catch(e){
      if(e.code!=='ENOENT'||Object.keys(this.#saved).length)throw problem('凭据保护不可用',503)
      key=randomBytes(32)
      writeFileSync(this.#key,key,{flag:'wx',mode:0o600})
    }
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
    const data=Buffer.concat([cipher.update(JSON.stringify(next)),cipher.final()])
    const tmp=this.#file+'.'+randomBytes(12).toString('hex')
    writeFileSync(tmp,Buffer.concat([iv,cipher.getAuthTag(),data]),{flag:'wx',mode:0o600})
    renameSync(tmp,this.#file)
    this.#saved=next
    this.#reload()
  }
  #serial(work){
    const op=this.#queue.then(work)
    this.#queue=op.catch(()=>{})
    return op
  }
  get mailActive(){return !!this.#saved.gmail?.at}
  status(){
    if(this.#locked)throw problem('凭据文件暂不可读，请检查服务器配置',503)
    const configured=providers.filter(id=>costImportConfigured(id,this.env))
    if(costMailConfigured(this.env)||this.mailActive)configured.push('gmail')
    return {configured,managed:Object.keys(this.#saved),mailLastSeen:this.#saved.gmail?.at,mailPaired:!!this.#saved.gmail}
  }
  configure({provider,values},remove=false){
    return this.#serial(async()=>{
      if(provider!=='gmail'&&!providers.includes(provider))throw problem('不支持的费用来源')
      const next={...this.#saved}
      if(remove){
        if(!next[provider])throw problem('该连接未在总控台保存')
        delete next[provider]
        this.#persist(next)
        return {ok:true}
      }
      if(provider==='gmail'){
        if(costMailConfigured(this.#base))throw problem('已由服务器配置 Gmail')
        const token=randomBytes(32).toString('base64url')
        this.#persist({...next,gmail:{hash:digest(token).toString('hex')}})
        return {token}
      }
      if(costImportConfigured(provider,this.#base))throw problem('已由服务器配置')
      if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(k=>
        !fields[provider].includes(k)||typeof values[k]!=='string'||!/^[!-~]{1,4096}$/.test(values[k]))||
        !costImportConfigured(provider,values))throw problem('请检查账单连接信息')
      try{
        const result=await this.#probe(provider,{env:{...values},now:new Date()})
        if(!result?.facts?.metrics||!Object.keys(result.facts.metrics).length)throw Error()
      }catch{throw problem('无法验证官方账单。请核对授权范围、账期和网络连通性，原连接未变更。',422)}
      this.#persist({...next,[provider]:{...values}})
      return {ok:true}
    })
  }
  allowed(header){
    const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(header||'')?.[1]
    return !!(token&&this.#saved.gmail?.hash&&timingSafeEqual(digest(token),Buffer.from(this.#saved.gmail.hash,'hex')))
  }
  deliver(header,body,ops){
    return this.#serial(async()=>{
      if(!this.allowed(header))throw problem('无效的邮箱连接',401)
      const batch=checkedBatch(body)
      const gmail=this.#saved.gmail
      if(gmail.at&&body.at<=gmail.at)return {ok:true,ignored:true}
      await ops.applyMail(batch,new Date(body.at))
      this.#persist({...this.#saved,gmail:{hash:gmail.hash,at:body.at}})
      return {ok:true,count:batch.length}
    })
  }
}

export async function billingIngest(request,response,pathname,ops,read,send){
  if(pathname!=='/api/ops/billing-ingest/gmail')return false
  const header=request.headers.authorization
  if(request.method!=='POST'||!ops.connections.allowed(header)){
    send(response,401,{error:{code:'UNAUTHORIZED',message:'需要专用账单授权'}})
    return true
  }
  send(response,200,await ops.connections.deliver(header,await read(request,120000),ops))
  return true
}
// Called only after assertOpsAccess. A push token is never an Ops session.
export async function connectionApi(request,response,pathname,ops,read,send){
  const route='/api/ops/billing-connections'
  if(pathname===route+'/script'&&request.method==='GET'){
    send(response,200,{script:gmailScript(),manifest:JSON.stringify(gmailManifest,null,2)})
    return true
  }
  if(pathname!==route)return false
  if(request.method==='GET')send(response,200,ops.connections.status())
  else if(['POST','DELETE'].includes(request.method)){
    const input=await read(request)
    const data=await ops.connections.configure(input,request.method==='DELETE')
    if(request.method==='POST'&&input.provider!=='gmail'){
      await ops.refresh(input.provider,new Date(),true)
      if(input.provider==='railway')await ops.refresh('railway-volume',new Date(),true)
    }
    send(response,200,data)
  }else send(response,405,{error:{message:'请求方法无效'}})
  return true
}
