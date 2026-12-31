import {useState,useEffect} from 'react'
import {ArrowLeft,Play} from 'lucide-react'
import {Badge,Field,Notice} from '../components/ui'
import {nativeAutomation,getNativeInfo,type NativeInfo} from '../services/native'
import type {Equipment,Parameters,RecordEntry} from '../types'
export function Automate({parameters,device,back,onFinish}:{parameters:Parameters;device:Equipment;back:()=>void;onFinish:(r:RecordEntry)=>Promise<void>}){
 const [admin,setAdmin]=useState('admin'),[old,setOld]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState(''),[ack,setAck]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [resume,setResume]=useState(false),[resumeWan,setResumeWan]=useState(false),[resumeCore,setResumeCore]=useState(false)
 const [deleteOriginal,setDeleteOriginal]=useState(false),[saveDefault,setSaveDefault]=useState(false),[remoteLab,setRemoteLab]=useState(false)
 const [info,setInfo]=useState<NativeInfo|null>(null)
 const [attempt,setAttempt]=useState(0)
 useEffect(()=>{let active=true;setInfo(null);getNativeInfo().then(v=>{if(active)setInfo(v)}).catch(()=>{if(active)setInfo({available:false,reason:'Falha na verificação Android.'})});return()=>{active=false}},[attempt])
 async function run(){
  if(busy||!ack||!info?.available)return
  if(!admin.trim()||!old||(!resume&&(next.length<8||next===old||next!==confirm))){setError('Informe a credencial atual e confirme uma senha nova de pelo menos 8 caracteres, diferente da atual.');return}
  setError('');setBusy(true)
  try{
   const steps=await nativeAutomation({...parameters,admin,adminPassword:old,newPassword:resume?old:next,resumeAfterLogin:resume,resumeAfterWan:resume&&resumeWan,resumeAfterCore:resume&&resumeWan&&resumeCore,deleteOriginal:deleteOriginal&&!(resume&&resumeWan),saveDefault,remoteLab})
   setOld('');setNext('');setConfirm('')
   await onFinish({id:crypto.randomUUID(),equipment:device.manufacturer+' '+device.model,time:new Date().toISOString(),result:'experimental',steps:steps.length?steps:[{id:'session',label:'Sessão Android',state:'failed',message:'Relatório indisponível. Confira o estado antes de repetir.'}]})
  }catch(e){setOld('');setNext('');setConfirm('');setError(e instanceof Error?e.message:'Operação interrompida.')}
  finally{setBusy(false)}
 }
 return <section className="panel wizard-panel">
 <div className="panel-heading"><div><h2>Automação Android · VSOL V2802DAC</h2><p>Perfil experimental para ONT de bancada.</p></div><Badge>0.4.7</Badge></div>
 <Notice title="Gravações reais">O CONFIGURE tentará executar os formulários originais em sequência. Pode mudar senhas, WAN, Wi-Fi e LAN, causando desconexão. Se não reconhecer o retorno ou o formulário, interromperá sem repetir gravações. A exclusão da WAN original e a gravação como padrão são opcionais e dependem de identificação inequívoca dos formulários. O gerenciamento remoto e o firewall só serão alterados mediante autorização específica e identificação inequívoca.</Notice>
 <div className="automation-entry" role="status"><strong>{info===null?'Verificando a versão Android…':info.available?'Motor Android 0.4.7 disponível':'Motor Android indisponível'}</strong><p>{info===null?'Aguarde alguns segundos.':info.available?info.transport+' · '+info.version:info.reason}</p>{info&&!info.available&&<button type="button" className="secondary" onClick={()=>setAttempt(x=>x+1)}>Verificar novamente</button>}</div>
 <form onSubmit={e=>{e.preventDefault();void run()}}>
 <div className="automation-entry"><h3>Modo de execução</h3><label className="check-label"><input type="checkbox" checked={resume} disabled={busy} onChange={e=>{setResume(e.target.checked);setResumeWan(false);setResumeCore(false);setNext('');setConfirm('')}}/> Retomar após troca de senha confirmada</label>{resume&&<label className="check-label"><input type="checkbox" checked={resumeWan} disabled={busy} onChange={e=>{setResumeWan(e.target.checked);setResumeCore(false);if(e.target.checked)setDeleteOriginal(false)}}/> WAN PPPoE/VLAN já confirmada — retomar pelo Wi-Fi 2.4 GHz</label>}{resume&&resumeWan&&<label className="check-label"><input type="checkbox" checked={resumeCore} disabled={busy} onChange={e=>setResumeCore(e.target.checked)}/> Wi-Fi e LAN já confirmados — retomar pelo novo IP, somente leitura dos dados anteriores</label>}<p className="muted">{resume?(resumeWan?(resumeCore?'Conecta em 192.168.200.254 e confere WAN, LAN e as duas bandas sem regravar. Se autorizado, configura apenas as etapas opcionais pendentes de bancada.':'Confere a WAN existente sem criar ou excluir conexões; continua pelo Wi-Fi.'):'Usa a senha atual. Se a WAN já foi gravada, marque também a opção acima; não recrie a WAN.'):'Modo inicial: login de fábrica e troca obrigatória de senha.'}</p></div>
 <div className="form-grid"><Field label="Usuário administrativo" value={admin} required maxLength={128} onChange={e=>setAdmin(e.target.value)} disabled={busy}/><Field label="Senha administrativa atual" type="password" value={old} required maxLength={128} onChange={e=>setOld(e.target.value)} disabled={busy}/>{!resume&&<><Field label="Nova senha administrativa" type="password" value={next} required minLength={8} maxLength={128} onChange={e=>setNext(e.target.value)} disabled={busy}/><Field label="Confirmar nova senha administrativa" type="password" value={confirm} required minLength={8} maxLength={128} onChange={e=>setConfirm(e.target.value)} disabled={busy}/></>}</div>
 <p className="muted">As telas locais permitem captura; não mostre senhas nem dados de clientes. Os códigos de verificação serão digitados na tela integrada. Use credenciais de teste. DHCP previsto: .33 a .253 para não incluir o endereço do roteador .254.</p>
 <div className="automation-entry"><h3>Etapas opcionais de bancada</h3><label className="check-label"><input type="checkbox" checked={deleteOriginal} onChange={e=>setDeleteOriginal(e.target.checked)} disabled={busy||(resume&&resumeWan)}/> Remover WAN original apenas se identificada como única INTERNET de fábrica e a nova WAN estiver confirmada.</label>
 <label className="check-label"><input type="checkbox" checked={saveDefault} onChange={e=>setSaveDefault(e.target.checked)} disabled={busy}/> Salvar configuração como padrão e reiniciar, somente se o formulário original for identificado. Isso pode mudar o comportamento de futuros resets.</label><label className="check-label"><input type="checkbox" checked={remoteLab} onChange={e=>setRemoteLab(e.target.checked)} disabled={busy}/> Testar somente em bancada isolada, sem Internet ou rede de clientes: confirmar firewall baixo primeiro, depois conferir e, se necessário, habilitar HTTP na LAN e na WAN, somente WAN na porta 8080, uma única vez. HTTP não é criptografado; não habilite em produção.</label></div>
 <label className="check-label"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} disabled={busy}/> Confirmei o modelo V2802DAC, HW V4.2G, a ONT de bancada no estado indicado, a conexão Wi-Fi e a autorização para alterar seus parâmetros.</label>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="wizard-actions"><button type="button" className="secondary" disabled={busy} onClick={back}><ArrowLeft size={17}/> Voltar</button><button className="primary" disabled={busy||!ack||!info?.available}><Play size={17}/> {busy?'Sessão Android em execução…':'Configurar ONT (experimental)'}</button></div>
 </form></section>
}
