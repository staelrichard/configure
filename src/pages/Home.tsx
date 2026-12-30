import {ArrowRight, Cable, Clock3, Router, Settings2, WifiOff, Plus, ShieldCheck} from 'lucide-react'
import type {Data} from '../database'
import {Badge} from '../components/ui'
export type Page='home'|'new'|'equipment'|'history'|'settings'
export function Home({data,go}:{data:Data;go:(p:Page)=>void}){
 const last=data.history[0]
 return <><div className="page-intro"><div><div className="eyebrow">OPERAÇÃO DE CAMPO</div><h1>Painel de configuração</h1><p>Prepare uma ONU/ONT para instalação, em poucos passos.</p></div><Badge>Integração pendente</Badge></div>
 <section className="hero"><div className="hero-content"><div className="hero-icon"><Router size={27}/></div><h2>Nova configuração</h2><p>Selecione o equipamento e informe os parâmetros de internet e Wi-Fi.</p><button className="primary" onClick={()=>go('new')}><Plus size={21}/> Nova Configuração <ArrowRight size={19}/></button></div><div className="router-art" aria-hidden="true"><div className="orbit o1"/><div className="orbit o2"/><Router size={116} strokeWidth={1.1}/><span className="art-light"/></div></section>
 <div className="section-head"><h2>Acesso rápido</h2></div><div className="quick-grid">
 {([{page:'equipment',icon:Router,title:'Equipamentos',sub:data.equipment.length+' modelo(s) no catálogo'},{page:'history',icon:Clock3,title:'Histórico',sub:data.history.length+' revisão(ões) local(is)'},{page:'settings',icon:Settings2,title:'Configurações',sub:'Preferências e parâmetros'}] as const).map(x=><button key={x.page} className="quick-card" onClick={()=>go(x.page)}><span className="tile-icon"><x.icon size={22}/></span><span><strong>{x.title}</strong><small>{x.sub}</small></span><ArrowRight size={18} className="quick-arrow"/></button>)}</div>
 <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div className="tile-icon"><WifiOff size={21}/></div><div><h3>Conexão com a ONU</h3><p>Estado do equipamento</p></div></div><Badge tone="neutral">Não verificada</Badge><p className="muted">Conecte-se ao Wi-Fi de fábrica. A comunicação com o equipamento será habilitada após validar o adaptador.</p></section>
 <section className="panel"><div className="panel-heading"><div className="tile-icon"><Cable size={21}/></div><div><h3>Última atividade</h3><p>Registro local</p></div></div>{last?<><strong>{last.equipment}</strong><p className="muted">{new Date(last.time).toLocaleString('pt-BR')} · Não executada</p></>:<><strong>Nenhuma configuração executada</strong><p className="muted">As revisões e resultados aparecerão aqui.</p></>}</section></div>
 <div className="privacy-line"><ShieldCheck size={17}/> Dados locais · Nenhuma credencial enviada a servidores externos</div></>
}
