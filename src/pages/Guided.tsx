import {useState} from 'react'
import {ArrowLeft,ArrowRight,ExternalLink,Eye,EyeOff} from 'lucide-react'
import {Badge,Notice} from '../components/ui'
import {buildGuide} from '../adapters/vsol/2802/guide'
import {isNative,nativeRequest} from '../services/native'
import type {Parameters,RecordEntry,Equipment} from '../types'
export function Guided({parameters,device,back,onFinish}:{parameters:Parameters;device:Equipment;back:()=>void;onFinish:(record:RecordEntry)=>Promise<void>}){
 const items=buildGuide(parameters)
 const [checks,setChecks]=useState<string[]>([])
 const [index,setIndex]=useState(0)
 const [show,setShow]=useState(false)
 const [busy,setBusy]=useState(false)
 const [openError,setOpenError]=useState('')
 const item=items[index]
 const ip=item.address==='factory'?device.ip as '192.168.1.1'|'192.168.10.1':'192.168.200.254'
 const url='http://'+ip+item.page
 const record=(complete:boolean):RecordEntry=>({id:crypto.randomUUID(),equipment:device.manufacturer+' '+device.model,time:new Date().toISOString(),result:complete?'manual':'cancelled',steps:items.map(s=>({id:s.id,label:s.title,state:checks.includes(s.id)?'done':'pending',message:checks.includes(s.id)?'Confirmado manualmente pelo técnico; não verificado pelo aplicativo.':'Não confirmado.'}))})
 async function finish(complete:boolean){setShow(false);setBusy(true);try{await onFinish(record(complete))}finally{setBusy(false)}}
 return <section className="panel wizard-panel">
 <div className="panel-heading"><div><h2>Configuração guiada · {device.manufacturer} {device.model}</h2><p>Etapa {index+1} de {items.length} · {checks.length} confirmadas</p></div><Badge tone="neutral">Manual</Badge></div>
 <Notice title="Sem envio automático">Realize as alterações pela interface original da ONT. O aplicativo não executa comandos nem verifica o resultado por você.</Notice>
 <div className="section-divider"/><h3>{item.title}</h3>
 <ol className="guide-list">{item.instructions.map(s=><li key={s}>{s}</li>)}</ol>
 <p className="muted">Abra o navegador Android e acesse o endereço abaixo. Você pode voltar ao CONFIGURE após concluir.</p>
 <p className="guide-url"><ExternalLink size={17}/> {url}</p>
 {isNative()&&<button className="secondary" disabled={busy} onClick={async()=>{setOpenError('');setShow(false);setBusy(true);try{const r=await nativeRequest('openPage',ip,item.page);if(r.kind!=='opened')setOpenError('Não foi possível abrir a página. Use o navegador manualmente.')}catch{setOpenError('Não foi possível abrir a página. Use o navegador manualmente.')}finally{setBusy(false)}}}><ExternalLink size={17}/> Abrir página da ONT</button>}
 {openError&&<p role="alert" className="error">{openError}</p>}
 {(item.id==='wan'||item.id==='wifi2'||item.id==='wifi5')&&<div className="guide-values">
 {item.id==='wan'&&<p>Usuário PPPoE: <strong>{parameters.pppoeUser}</strong></p>}
 <p>Senha: <strong>{show?(item.id==='wan'?parameters.pppoePassword:parameters.wifiPassword):'••••••••'}</strong></p>
 <button className="secondary" type="button" onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={17}/>:<Eye size={17}/>} {show?'Ocultar senha':'Mostrar senha'}</button>
 </div>}
 <label className="check-label"><input type="checkbox" checked={checks.includes(item.id)} disabled={busy} onChange={e=>setChecks(v=>e.target.checked?[...v,item.id]:v.filter(x=>x!==item.id))}/> Concluí e conferi esta etapa manualmente.</label>
 <div className="wizard-actions"><button className="secondary" disabled={busy} onClick={()=>{setShow(false);if(index>0)setIndex(i=>i-1);else back()}}><ArrowLeft size={18}/> Voltar</button>
 {index<items.length-1?<button className="primary" disabled={busy||!checks.includes(item.id)} onClick={()=>{setShow(false);setIndex(i=>i+1)}}>Próxima <ArrowRight size={18}/></button>:<button className="primary" disabled={busy||checks.length!==items.length} onClick={()=>void finish(true)}>Concluir registro</button>}</div>
 <button className="text-button cancel-link" disabled={busy} onClick={()=>void finish(false)}>Encerrar e registrar etapas confirmadas</button>
 </section>
}
