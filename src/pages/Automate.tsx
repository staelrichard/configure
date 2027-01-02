import {useState,useEffect} from 'react'
import {ArrowLeft,Play,CheckCircle2} from 'lucide-react'
import {Badge,Field,Notice} from '../components/ui'
import {nativeAutomation,getNativeInfo,clearNativeProfile,type NativeInfo} from '../services/native'
import type {Equipment,Parameters,RecordEntry} from '../types'
import {getDeviceProfile} from '../adapters/deviceProfiles'
import {getModelUpdate} from '../adapters/modelUpdates'
export function Automate({parameters,device,back,onFinish,initialWanOnly=false}:{initialWanOnly?:boolean;parameters:Parameters;device:Equipment;back:()=>void;onFinish:(r:RecordEntry)=>Promise<void>}){
 const profile=getDeviceProfile(device)!
 const latePassword=profile.key==='maxprint-1200gm-fxs'
 const combinedVoice=profile.key==='vsol-323h'
 const minPassword=latePassword?6:8, maxPassword=latePassword?16:128
 const [admin,setAdmin]=useState(profile.admin as string),[old,setOld]=useState(initialWanOnly?'':profile.factoryPassword as string),[next,setNext]=useState(''),[confirm,setConfirm]=useState(''),[ack,setAck]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [mode,setMode]=useState(initialWanOnly?'wan-only':'full')
 const wanOnly=mode==='wan-only',resume=mode==='after-login'||mode==='after-wan'||mode==='after-core'||wanOnly,resumeWan=mode==='after-wan'||mode==='after-core',resumeCore=mode==='after-core',maxprintResumeWan=mode==='max-wan'
 const resumeExistingWan=(resume&&resumeWan)||(latePassword&&!resume&&maxprintResumeWan)
 const [wanAddress,setWanAddress]=useState<'configured'|'factory'>('configured')
 const [deleteOriginal,setDeleteOriginal]=useState(false)
 const saveDefault=true,remoteLab=!wanOnly
 const modelUpdate=getModelUpdate(profile.key)
 const hasWifi=parameters.ssid.trim().length>0&&parameters.wifiPassword.length>=8
 const modeChoices=[
  {id:'full',label:'Configuração completa',description:'Equipamento de fábrica: WAN, Wi-Fi, LAN, acesso remoto e salvar.'},
  {id:'wan-only',label:'Atualizar somente WAN',description:'Mudança de circuito/CTO. Edita a WAN de Internet existente (VOIP_INTERNET na 323H), sem alterar Wi-Fi, LAN, senha administrativa ou firewall.'},
  {id:'after-login',label:'Retomar após troca de senha',description:'Usar senha atual e continuar pela WAN no IP de fábrica.'},
  {id:'after-wan',label:'Retomar após WAN',description:'Conferir WAN já gravada e seguir pelo Wi-Fi 5 GHz, com senha atual.'},
  {id:'after-core',label:'Retomar no IP configurado',description:'Conferir WAN, Wi-Fi e LAN existentes antes da finalização.'},
  ...(latePassword?[{id:'max-wan',label:'Retomar MAXPRINT com senha de fábrica',description:'WAN já criada; continuar sem regravar e trocar a senha no final.'}]:[])
 ]
 function selectMode(value:string){setMode(value);setOld(value==='full'||value==='max-wan'?profile.factoryPassword:'');setNext('');setConfirm('');setDeleteOriginal(false);setAck(false);setError('')}
 const [info,setInfo]=useState<NativeInfo|null>(null)
 const [attempt,setAttempt]=useState(0)
 const [useSaved,setUseSaved]=useState(false),[remember,setRemember]=useState(true)
 useEffect(()=>{let active=true;setInfo(null);getNativeInfo().then(v=>{if(active){setInfo(v);setUseSaved(v.savedProfiles?.includes(profile.key)===true)}}).catch(()=>{if(active)setInfo({available:false,reason:'Falha na verificação Android.'})});return()=>{active=false}},[attempt,profile.key])
 async function run(){
  if(busy||!ack||!info?.available||(!wanOnly&&!hasWifi))return
  if(!useSaved&&(!admin.trim()||!old||(!resume&&(next.length<minPassword||next.length>maxPassword||next===old||next!==confirm||(latePassword&&[/[a-z]/,/[A-Z]/,/[0-9]/,/[^a-zA-Z0-9]/].filter(r=>r.test(next)).length<2))))){setError(latePassword?'Informe a senha nova de 6 a 16 caracteres, com pelo menos duas categorias de caracteres, diferente da atual, e confirme.':'Informe a credencial atual e confirme uma senha nova de pelo menos 8 caracteres, diferente da atual.');return}
  setError('');setBusy(true)
  try{
   const steps=await nativeAutomation({...parameters,modelKey:profile.key,factoryIp:profile.ip,modelUpdate,wanOnly,wanAddress,admin:useSaved?'':admin,adminPassword:useSaved?'':old,newPassword:useSaved?'':resume?old:next,useSavedProfile:useSaved,rememberProfile:remember&&!wanOnly,resumeAfterLogin:resume,resumeAfterWan:resumeExistingWan,maxprintResumeWan:latePassword&&!resume&&maxprintResumeWan,resumeAfterCore:resume&&resumeWan&&resumeCore,deleteOriginal:deleteOriginal&&!resumeExistingWan&&!wanOnly&&!combinedVoice,saveDefault,remoteLab})
   setOld('');setNext('');setConfirm('')
   await onFinish({id:crypto.randomUUID(),equipment:device.manufacturer+' '+device.model,time:new Date().toISOString(),result:steps.some(s=>s.id==='save'&&s.state==='done')&&steps.some(s=>s.id==='relogin'&&s.state==='done')&&!steps.some(s=>s.state==='failed'||s.state==='running'||s.state==='pending')?'completed':'experimental',steps:steps.length?steps:[{id:'session',label:'Sessão Android',state:'failed',message:'Relatório indisponível. Confira o estado antes de repetir.'}]})
  }catch(e){setOld('');setNext('');setConfirm('');setError(e instanceof Error?e.message:'Operação interrompida.')}
  finally{setBusy(false)}
 }
 return <section className="panel wizard-panel">
 <div className="panel-heading"><div><h2>Automação Android · {device.manufacturer} {device.model}</h2><p>{profile.validated?'Fluxo anterior validado em bancada · perfil r'+modelUpdate.revision:'Teste físico pendente · perfil r'+modelUpdate.revision}</p></div><Badge>0.6.3</Badge></div>
 <Notice title="Gravações reais">Escolha o escopo antes de iniciar. O motor utiliza formulários originais e interrompe se os dados não forem confirmados. A configuração completa inclui acesso remoto HTTP e firewall baixo somente na rede de gestão restrita da empresa.</Notice>
 <div className="automation-entry" role="status"><strong>{info===null?'Verificando a versão Android…':info.available?'Motor Android 0.6.3 disponível':'Motor Android indisponível'}</strong><p>{info===null?'Aguarde alguns segundos.':info.available?info.transport+' · '+info.version:info.reason}</p>{info&&!info.available&&<button type="button" className="secondary" onClick={()=>setAttempt(x=>x+1)}>Verificar novamente</button>}</div>
 <form onSubmit={e=>{e.preventDefault();void run()}}>
 <div className="automation-entry"><h3>Modo de execução</h3><div className="mode-list">{modeChoices.map(m=><label className="mode-card" key={m.id}><input type="radio" name="execution" value={m.id} checked={mode===m.id} disabled={busy||(!hasWifi&&m.id!=='wan-only')} onChange={()=>selectMode(m.id)}/><span><strong>{m.label}</strong><small>{m.description}</small></span></label>)}</div>{!hasWifi&&<p className="muted">Para escolher outro modo, volte e informe os dados Wi-Fi.</p>}{wanOnly&&<label className="field"><span>Endereço atual da ONT</span><select value={wanAddress} onChange={e=>{setWanAddress(e.target.value as 'configured'|'factory');setAck(false)}}><option value="configured">192.168.200.254 (configurada)</option><option value="factory">{profile.ip} (IP original)</option></select></label>}</div>
 <div className="automation-entry"><h3>Perfil administrativo {device.manufacturer} {device.model}</h3>{info?.savedProfiles?.includes(profile.key)?<><label className="check-label"><input type="checkbox" checked={useSaved} disabled={busy} onChange={e=>setUseSaved(e.target.checked)}/> Usar perfil administrativo salvo neste aparelho</label><button type="button" className="secondary" disabled={busy} onClick={async()=>{try{await clearNativeProfile(profile.key);setUseSaved(false);setAttempt(x=>x+1)}catch(e){setError(e instanceof Error?e.message:'Falha ao excluir perfil.')}}}>Excluir perfil salvo</button></>:<p className="muted">{resume?"Informe a senha administrativa atual da ONT.":"Cadastre a senha administrativa nova uma única vez. A senha de fábrica já vem preenchida."}</p>}{!useSaved&&!wanOnly&&<label className="check-label"><input type="checkbox" checked={remember} disabled={busy} onChange={e=>setRemember(e.target.checked)}/> Salvar perfil protegido neste Android para as próximas ONTs</label>}</div>
 {!useSaved&&<div className="form-grid"><Field label="Usuário administrativo" value={admin} required maxLength={128} onChange={e=>setAdmin(e.target.value)} disabled={busy}/><Field label="Senha administrativa atual" type="password" value={old} required maxLength={128} onChange={e=>setOld(e.target.value)} disabled={busy}/>{!resume&&<><Field label="Nova senha administrativa" type="password" value={next} required minLength={minPassword} maxLength={maxPassword} onChange={e=>setNext(e.target.value)} disabled={busy}/><Field label="Confirmar nova senha administrativa" type="password" value={confirm} required minLength={minPassword} maxLength={maxPassword} onChange={e=>setConfirm(e.target.value)} disabled={busy}/></>}</div>}
 <p className="muted">Capturas e gravações de tela liberadas. Compartilhe dados de clientes apenas com a equipe autorizada. O código de verificação será lido localmente quando identificável; se falhar, o app pedirá apenas o código. Use credenciais de teste. DHCP previsto: .33 a .253 para não incluir o endereço do roteador .254.</p>
 <div className="automation-entry"><h3>Finalização obrigatória</h3><div className="mandatory-list"><span><CheckCircle2 size={18}/> Salvar atual como padrão, após confirmação da configuração.</span>{!wanOnly&&<span><CheckCircle2 size={18}/> Acesso remoto HTTP LAN/WAN na porta 8080 e firewall baixo, na rede de gestão restrita da empresa.</span>}</div>{wanOnly?<p className="muted">Somente WAN e salvamento: as demais configurações ficam intactas.</p>:<><h3>Opção adicional</h3><label className="check-label"><input type="checkbox" checked={deleteOriginal} onChange={e=>setDeleteOriginal(e.target.checked)} disabled={busy||resumeExistingWan||combinedVoice}/> {combinedVoice?'WAN original preservada na 323H (TR069/telefonia).':'Remover WAN original apenas se identificada sem ambiguidade e após confirmação da nova.'}</label></>}</div>
 <label className="check-label"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} disabled={busy}/> {wanOnly?'Confirmo que estou conectado à ONT correta, tenho autorização para editar a WAN existente e salvar como padrão.':'Confirmo o equipamento, a autorização de configuração, o salvamento como padrão e que o acesso de gerenciamento WAN ficará restrito à rede interna da Nova ISP, sem exposição à Internet.'}</label>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="wizard-actions"><button type="button" className="secondary" disabled={busy} onClick={back}><ArrowLeft size={17}/> Voltar</button><button className="primary" disabled={busy||!ack||!info?.available||(!wanOnly&&!hasWifi)}><Play size={17}/> {busy?'Sessão Android em execução…':'Configurar ONT (experimental)'}</button></div>
 </form></section>
}
