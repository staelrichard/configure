import { AlertCircle, Check, Circle, XCircle, Eye, EyeOff, ShieldAlert } from 'lucide-react'
import {useState, type ReactNode, type InputHTMLAttributes} from 'react'
import type {RecordEntry} from '../types'
export const Badge=({children,tone='amber'}:{children:ReactNode,tone?:'amber'|'green'|'neutral'})=><span className={'badge '+tone}><span className="dot"/>{children}</span>
export function Notice({title,children}:{title:string;children:ReactNode}){return <div className="notice"><ShieldAlert size={21}/><div><strong>{title}</strong><p>{children}</p></div></div>}
export function Field({label,hint,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string;hint?:string}){
 const [show,setShow]=useState(false);const secret=props.type==='password'
 return <label className="field"><span>{label}</span><div className="input-wrap"><input {...props} type={secret?(show?'text':'password'):props.type??'text'} autoComplete={secret?'off':props.autoComplete??'off'}/>{secret&&<button type="button" className="eye" aria-label={show?'Ocultar senha':'Mostrar senha'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>}</div>{hint&&<small>{hint}</small>}</label>
}
export function Report({record}:{record:RecordEntry}){return <div className="report"><div className="report-header"><AlertCircle size={27}/><div><h3>Configuração não executada</h3><p>Nenhuma configuração foi enviada à ONU.</p></div></div><div className="steps">{record.steps.map(s=><div className={'step '+s.state} key={s.id}>{s.state==='done'?<Check size={18}/>:s.state==='failed'?<XCircle size={18}/>:<Circle size={18}/>}<div><strong>{s.label}</strong><p>{s.message}</p></div><span>{s.state==='done'?'Concluída':s.state==='failed'?'Bloqueada':'Não executada'}</span></div>)}</div></div>}
