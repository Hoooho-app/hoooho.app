// Compatibility for existing application bootstraps. Old clients cannot
// start, resume or proxy a browser session, even with legacy env enabled.
export class CaptureWorkerClient {
  configured = false
  cache = { profiles:{} }
  async refreshMetadata() {}
  profile() { return null }
}
export async function handleCaptureApi({request,response,pathname,send}) {
  if(!pathname.startsWith('/api/ops/capture/'))return false
  if(request.method==='GET' && pathname==='/api/ops/capture/runtime')
    send(response,200,{installed:false,available:false,configuredSources:[],disabled:true})
  else send(response,410,{error:{code:'BROWSER_DISABLED',message:'网页采集已停用，请连接官方接口或账单邮箱。'}})
  return true
}
