import {useState} from 'react'
import {ArrowLeft, ExternalLink, Radio, ShieldCheck} from 'lucide-react'
import {Badge,Notice} from '../components/ui'
import {profile,type LocalAddress} from '../adapters/vsol/2802/profile'
import {isNative,nativeRequest,type ProbeResult} from '../services/native'
const labels={experimental:'Experimental',mapped:'Mapeado',partial:'Parcial',optional:'Opcional'}
function describe(r:ProbeResult):string{
 switch(r.kind){
  case 'http':return 'Resposta HTTP '+r.status+(r.loginRedirect?' · Redirecionamento conhecido para login.':'.')+' Não confirma modelo, acesso administrativo ou configuração.'
  case 'no_wifi': return 'Nenhuma rede Wi-Fi disponível para o teste. Conecte à ONU pelas configurações do Android.'
  case 'ambiguous_wifi': return 'Mais de uma rede Wi-Fi detectada. Deixe somente a rede de bancada conectada e tente novamente.'
  case 'timeout':return 'Tempo de resposta esgotado. Confira a rede e o endereço.'
  case 'busy':return 'Já existe uma solicitação em andamento.'
  case 'opened':return 'Solicitação de abertura do navegador enviada. Faça login manualmente.'
  default:return 'Falha de acesso local. Confira a conexão, permissões e endereço selecionado.'
 }
}
export function Lab({back}:{back:()=>void}){
 const [ip,setIp]=useState<LocalAddress>(profile.addresses[0]);const [ack,setAck]=useState(false);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('')
 const native=isNative()
 async function run(type:'probe'|'openLogin'){setBusy(true);setMessage('');try{setMessage(describe(await nativeRequest(type,ip)))}catch(e){setMessage(e instanceof Error?e.message:'Falha na comunicação.')}finally{setBusy(false)}}
 return <><div className="page-intro"><div><h1>Teste Android</h1><p>VSOL {profile.model} · HW {profile.hardware}</p></div><Badge tone={native?'green':'neutral'}>{native?'Transporte nativo':'Modo navegador'}</Badge></div>
 <section className="panel"><div className="panel-heading"><span className="tile-icon"><Radio size={22}/></span><div><h2>Conectividade de bancada</h2><p>Teste local, sem alterar a ONT.</p></div></div>
 <label className="field"><span>Endereço administrativo</span><select value={ip} disabled={busy} onChange={e=>{setIp(e.target.value as LocalAddress);setAck(false);setMessage('')}}>{profile.addresses.map(a=><option key={a} value={a}>{a} — {a==='192.168.200.254'?'Configurado':a==='192.168.10.1'?'MAXPRINT fábrica':'VSOL fábrica'}</option>)}</select></label>
 <label className="check-label"><input type="checkbox" disabled={busy} checked={ack} onChange={e=>setAck(e.target.checked)}/> Estou conectado à ONT de bancada e autorizado a testá-la.</label>
 {!native&&<Notice title="Teste nativo indisponível no navegador">Abra a versão Android compilada. Esta página não tentará contornar CORS ou acessar a rede a partir do GitHub Pages.</Notice>}
 <div className="wizard-actions"><button className="secondary" disabled={!native||!ack||busy} onClick={()=>void run('openLogin')}><ExternalLink size={18}/> Login manual</button><button className="primary" disabled={!native||!ack||busy} onClick={()=>void run('probe')}>{busy?'Aguarde…':'Testar conexão'}</button></div>
 {message&&<p role="status" className="muted">{message}</p>}
 <p className="privacy-line"><ShieldCheck size={17}/> Nenhuma senha, token ou conteúdo da página é coletado pelo teste.</p></section>
 <section className="panel"><div className="panel-heading"><div><h2>Roteiro de integração</h2><p>Referência observada: firmware {profile.firmware}. Não é uma execução.</p></div></div><div className="steps">{profile.operations.map(op=><div key={op.label} className="step pending"><div><strong>{op.label}</strong><p>{op.note}</p></div><Badge tone="neutral">{labels[op.status]}</Badge></div>)}</div><div className="wizard-actions"><button className="secondary" onClick={back}><ArrowLeft size={18}/> Voltar</button></div></section></>
}
