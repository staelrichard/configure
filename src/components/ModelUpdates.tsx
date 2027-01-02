import {useState} from 'react'
import {isNative,nativePickModelUpdate} from '../services/native'
import {Upload,RotateCcw} from 'lucide-react'
import {getModelUpdate,importModelUpdate,modelKeys,resetModelUpdate,type ModelUpdate} from '../adapters/modelUpdates'
const labels={'vsol-2802':'VSOL 2802','vsol-323h':'VSOL 323H','maxprint-1200gm-fxs':'MAXPRINT 1200GM FXS'}
export function ModelUpdates(){
 const [profiles,setProfiles]=useState(()=>modelKeys.map(getModelUpdate))
 const [picking,setPicking]=useState(false)
 const [message,setMessage]=useState(''),[error,setError]=useState(false)
 const refresh=()=>setProfiles(modelKeys.map(getModelUpdate))
 function installText(raw:string){
  try{
   const profile=importModelUpdate(raw)
   refresh();setError(false);setMessage(labels[profile.model]+' atualizado para revisão '+profile.revision+'.')
  }catch(e){setError(true);setMessage(e instanceof Error?e.message:'Falha ao importar perfil.')}
 }
 async function install(file:File){try{if(file.size>8192)throw Error('Arquivo excede 8 KB.');installText(await file.text())}catch(e){setError(true);setMessage(e instanceof Error?e.message:'Falha na leitura.')}}
 async function pick(){setPicking(true);try{const raw=await nativePickModelUpdate();if(raw!==null)installText(raw)}catch(e){setError(true);setMessage(e instanceof Error?e.message:'Falha ao selecionar.')}finally{setPicking(false)}}
 function reset(model:ModelUpdate['model']){
  try{resetModelUpdate(model);refresh();setError(false);setMessage(labels[model]+' voltou ao perfil original.')}catch{setError(true);setMessage('Não foi possível restaurar.')}
 }
 return <section className="panel"><div className="panel-heading"><span className="tile-icon"><Upload size={21}/></span><div><h2>Atualizações de modelos</h2><p>Importe um perfil JSON compatível sem reinstalar o aplicativo.</p></div></div>
 <div className="profile-list">{profiles.map(p=><div className="profile-row" key={p.model}><div><strong>{labels[p.model]}</strong><small>Revisão {p.revision} · {p.revision===1?'Original':'Importado'}</small></div>{p.revision>1&&<button className="icon-button" aria-label={'Restaurar '+labels[p.model]} onClick={()=>{if(confirm('Restaurar o perfil original de '+labels[p.model]+'?'))reset(p.model)}}><RotateCcw size={17}/></button>}</div>)}</div>
 {isNative()?<button className="secondary" disabled={picking} onClick={()=>void pick()}><Upload size={18}/> {picking?"Selecionando…":"Importar atualização JSON"}</button>:<label className="profile-import secondary"><Upload size={18}/> Importar atualização JSON<input type="file" accept=".json,application/json" aria-label="Arquivo de atualização do modelo" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void install(f)}}/></label>}
 <p className="muted">Use apenas arquivos fornecidos pela equipe responsável. A atualização é local e limitada às políticas já suportadas pelo motor. Alterações de fluxo nativo exigem novo APK.</p>{message&&<p role="status" className={error?'error':'success'}>{message}</p>}</section>
}
