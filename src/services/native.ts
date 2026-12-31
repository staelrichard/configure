import type {LocalAddress} from '../adapters/vsol/2802/profile'
type Bridge = {postMessage:(message:string)=>void;onmessage:((event:{data:string})=>void)|null}
declare global {interface Window {ConfigureNative?:Bridge}}
export type ProbeResult={kind:'http'|'no_wifi'|'ambiguous_wifi'|'timeout'|'error'|'busy'|'opened';status?:number;loginRedirect?:boolean}
export function isNative(){return typeof window.ConfigureNative?.postMessage==='function'}
export async function nativeRequest(type:'probe'|'openLogin'|'openPage',ip:LocalAddress,path?:string):Promise<ProbeResult>{
 const bridge=window.ConfigureNative
 if(!bridge)throw new Error('Disponível somente no Android nativo.')
 const id=crypto.randomUUID()
 return new Promise((resolve,reject)=>{
  if(bridge.onmessage){reject(new Error('Aguarde a operação anterior.'));return}
  const clean=()=>{clearTimeout(timer);bridge.onmessage=null}
  const timer=setTimeout(()=>{clean();reject(new Error('Tempo de espera esgotado.'))},15000)
  bridge.onmessage=e=>{try{const r=JSON.parse(e.data);if(r.id!==id)return
   if(!['http','no_wifi','ambiguous_wifi','timeout','error','busy','opened'].includes(r.kind))throw new Error()
   clean();resolve({kind:r.kind,status:typeof r.status==='number'?r.status:undefined,loginRedirect:r.loginRedirect===true})
  }catch{clean();reject(new Error('Resposta nativa inválida.'))}}
  try{bridge.postMessage(JSON.stringify({id,type,ip,...(type==='openPage'?{path}: {})}))}catch{clean();reject(new Error('Falha na comunicação nativa.'))}
 })
}

import type {ExecutionStep,Parameters} from '../types'
export type AutomationParameters=Parameters&{admin:string;adminPassword:string;newPassword:string}
export async function nativeAutomation(parameters:AutomationParameters):Promise<ExecutionStep[]>{
 const bridge=window.ConfigureNative
 if(!bridge)throw new Error('Disponível somente no aplicativo Android.')
 if(bridge.onmessage)throw new Error('Já existe uma operação em andamento.')
 const id=crypto.randomUUID()
 return new Promise((resolve,reject)=>{
  const clean=()=>{clearTimeout(timer);bridge.onmessage=null}
  const timer=setTimeout(()=>{clean();reject(new Error('O relatório ainda não retornou. Não repita a operação sem conferir a ONT.'))},30*60*1000)
  bridge.onmessage=e=>{
   try{
    const r=JSON.parse(e.data);if(r.id!==id)return
    if(r.kind!=='automation'||!Array.isArray(r.steps))throw new Error()
    const steps:ExecutionStep[]=r.steps.filter((s:ExecutionStep)=>s&&typeof s.id==='string'&&typeof s.label==='string'&&typeof s.message==='string'&&['pending','running','done','failed','cancelled'].includes(s.state)).map((s:ExecutionStep)=>({id:s.id,label:s.label,state:s.state,message:s.message}))
    clean();resolve(steps)
   }catch{clean();reject(new Error('Não foi possível iniciar ou receber o relatório. Confira o estado da ONT antes de repetir.'))}
  }
  try{bridge.postMessage(JSON.stringify({id,type:'automate',ip:'192.168.1.1',parameters}))}catch{clean();reject(new Error('Falha ao abrir automação Android.'))}
 })
}
