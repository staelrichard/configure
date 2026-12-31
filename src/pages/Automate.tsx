import {useState} from 'react'
import {ArrowLeft,Play} from 'lucide-react'
import {Badge,Field,Notice} from '../components/ui'
import {nativeAutomation} from '../services/native'
import type {Equipment,Parameters,RecordEntry} from '../types'
export function Automate({parameters,device,back,onFinish}:{parameters:Parameters;device:Equipment;back:()=>void;onFinish:(r:RecordEntry)=>Promise<void>}){
 const [admin,setAdmin]=useState('admin'),[old,setOld]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState(''),[ack,setAck]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 async function run(){
  if(busy||!ack)return
  if(!admin.trim()||!old||next.length<8||next===old||next!==confirm){setError('Informe a credencial atual e confirme uma senha nova de pelo menos 8 caracteres, diferente da atual.');return}
  setError('');setBusy(true)
  try{
   const steps=await nativeAutomation({...parameters,admin,adminPassword:old,newPassword:next})
   setOld('');setNext('');setConfirm('')
   await onFinish({id:crypto.randomUUID(),equipment:device.manufacturer+' '+device.model,time:new Date().toISOString(),result:'experimental',steps:steps.length?steps:[{id:'session',label:'Sessão Android',state:'failed',message:'Relatório indisponível. Confira o estado antes de repetir.'}]})
  }catch(e){setOld('');setNext('');setConfirm('');setError(e instanceof Error?e.message:'Operação interrompida.')}
  finally{setBusy(false)}
 }
 return <section className="panel wizard-panel">
 <div className="panel-heading"><div><h2>Automação Android · VSOL V2802DAC</h2><p>Perfil experimental para ONT resetada de bancada.</p></div><Badge>0.3.0</Badge></div>
 <Notice title="Gravações reais">O CONFIGURE tentará executar os formulários originais em sequência. Pode mudar senhas, WAN, Wi-Fi e LAN, causando desconexão. Se não reconhecer o retorno ou o formulário, interromperá sem repetir gravações. A opção de salvar como padrão/reiniciar permanece bloqueada.</Notice>
 <form onSubmit={e=>{e.preventDefault();void run()}}>
 <div className="form-grid"><Field label="Usuário administrativo de fábrica" value={admin} required maxLength={128} onChange={e=>setAdmin(e.target.value)} disabled={busy}/><Field label="Senha administrativa atual" type="password" value={old} required maxLength={128} onChange={e=>setOld(e.target.value)} disabled={busy}/><Field label="Nova senha administrativa" type="password" value={next} required minLength={8} maxLength={128} onChange={e=>setNext(e.target.value)} disabled={busy}/><Field label="Confirmar nova senha administrativa" type="password" value={confirm} required minLength={8} maxLength={128} onChange={e=>setConfirm(e.target.value)} disabled={busy}/></div>
 <p className="muted">Os códigos de verificação serão digitados na tela integrada. Use credenciais de teste. DHCP previsto: .33 a .253 para não incluir o endereço do roteador .254.</p>
 <label className="check-label"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} disabled={busy}/> Confirmei o modelo V2802DAC, HW V4.2G, a ONT de bancada resetada, a conexão Wi-Fi e a autorização para alterar seus parâmetros.</label>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="wizard-actions"><button type="button" className="secondary" disabled={busy} onClick={back}><ArrowLeft size={17}/> Voltar</button><button className="primary" disabled={busy||!ack}><Play size={17}/> {busy?'Sessão Android em execução…':'Configurar ONT (experimental)'}</button></div>
 </form></section>
}
