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
import type {ModelUpdate} from '../adapters/modelUpdates'
import type {DeviceProfileKey,FactoryAddress} from '../adapters/deviceProfiles'
export type AutomationParameters=Parameters&{modelKey:DeviceProfileKey;factoryIp:FactoryAddress;modelUpdate?:ModelUpdate;wanOnly?:boolean;wanAddress?:'configured'|'factory';admin:string;adminPassword:string;newPassword:string;deleteOriginal?:boolean;saveDefault?:boolean;remoteLab?:boolean;resumeAfterLogin?:boolean;resumeAfterWan?:boolean;maxprintResumeWan?:boolean;resumeAfterCore?:boolean;useSavedProfile?:boolean;rememberProfile?:boolean}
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
  try{bridge.postMessage(JSON.stringify({id,type:'automate',ip:parameters.resumeAfterCore||(parameters.wanOnly&&parameters.wanAddress==='configured')?'192.168.200.254':parameters.factoryIp,parameters}))}catch{clean();reject(new Error('Falha ao abrir automação Android.'))}
 })
}

export type NativeInfo={available:boolean;version?:string;transport?:string;reason?:string;profileSaved?:boolean;savedProfiles?:DeviceProfileKey[]}
let pendingInfo:Promise<NativeInfo>|null=null
export function getNativeInfo(waitMs=2500):Promise<NativeInfo>{
 if(pendingInfo)return pendingInfo
 pendingInfo=readNativeInfo(waitMs).finally(()=>{pendingInfo=null})
 return pendingInfo
}
async function readNativeInfo(waitMs:number):Promise<NativeInfo>{
 const deadline=Date.now()+waitMs
 while(!isNative()&&Date.now()<deadline)await new Promise(r=>setTimeout(r,100))
 const bridge=window.ConfigureNative
 if(!bridge||!isNative())return {available:false,reason:location.hostname==='appassets.androidplatform.net'?'Ponte nativa não carregada. Feche o CONFIGURE e abra novamente.':'Interface web/PWA. Instale e abra o APK 0.6.0.'}
 if(bridge.onmessage)return {available:false,reason:'Ponte ocupada. Aguarde a operação em andamento.'}
 const id=crypto.randomUUID()
 return new Promise(resolve=>{
  const clean=()=>{clearTimeout(timer);bridge.onmessage=null}
  const timer=setTimeout(()=>{clean();resolve({available:false,reason:'A ponte não respondeu à verificação de versão; confira se instalou o APK 0.6.0.'})},3000)
  bridge.onmessage=e=>{
   try{const r=JSON.parse(e.data);if(r.id!==id)return;clean();
    if(r.kind==='hello'&&r.version==='0.6.0-lab'&&r.automation===true)resolve({available:true,version:r.version,transport:r.transport==='legacy-local'?'Compatibilidade local':'Android',profileSaved:r.profileSaved===true,savedProfiles:Array.isArray(r.savedProfiles)?r.savedProfiles.filter((k:unknown)=>typeof k==='string'):(r.profileSaved===true?['vsol-2802']:[])})
    else resolve({available:false,version:typeof r.version==='string'?r.version:undefined,reason:'A versão nativa não corresponde à interface 0.6.0.'})
   }catch{clean();resolve({available:false,reason:'Resposta da ponte inválida.'})}
  }
  try{bridge.postMessage(JSON.stringify({id,type:'hello',ip:'192.168.1.1'}))}catch{clean();resolve({available:false,reason:'Falha na comunicação Android.'})}
 })
}

export async function clearNativeProfile(modelKey:DeviceProfileKey):Promise<void>{
 const bridge=window.ConfigureNative
 if(!bridge||bridge.onmessage)throw new Error('Motor Android indisponível ou ocupado.')
 const id=crypto.randomUUID()
 return new Promise((resolve,reject)=>{
  const clean=()=>{clearTimeout(timer);bridge.onmessage=null}
  const timer=setTimeout(()=>{clean();reject(new Error('Não foi possível excluir o perfil.'))},5000)
  bridge.onmessage=e=>{try{const r=JSON.parse(e.data);if(r.id!==id)return;clean();if(r.kind==='profile_cleared')resolve();else reject(new Error('Não foi possível excluir o perfil.'))}catch{clean();reject(new Error('Resposta inválida.'))}}
  try{bridge.postMessage(JSON.stringify({id,type:'profileClear',ip:'192.168.1.1',modelKey}))}catch{clean();reject(new Error('Ponte indisponível.'))}
 })
}

export async function nativePickModelUpdate():Promise<string|null>{
 const bridge=window.ConfigureNative
 if(!bridge||bridge.onmessage)throw new Error('Ponte Android indisponível ou ocupada.')
 const id=crypto.randomUUID()
 return new Promise((resolve,reject)=>{
  const clean=()=>{clearTimeout(timer);bridge.onmessage=null}
  const timer=setTimeout(()=>{clean();reject(new Error('Tempo para escolher arquivo esgotado.'))},180000)
  bridge.onmessage=e=>{try{const r=JSON.parse(e.data);if(r.id!==id)return;clean();if(r.kind!=='profile_file')throw Error();resolve(typeof r.profileText==='string'?r.profileText:null)}catch{clean();reject(new Error('Arquivo inválido ou maior que 8 KB.'))}}
  try{bridge.postMessage(JSON.stringify({id,type:'profileImport',ip:'192.168.1.1'}))}catch{clean();reject(new Error('Não foi possível abrir o seletor Android.'))}
 })
}
