import {StrictMode,useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutDashboard, Router, Clock3, Settings2, Plus, Moon, Sun, WifiOff, Download, PanelTop, X} from 'lucide-react'
import {Home,type Page} from './pages/Home'
import {Equipment} from './pages/Equipment'
import {NewConfiguration} from './pages/NewConfiguration'
import {History} from './pages/History'
import {Settings} from './pages/Settings'
import {initialData,readData,writeData,type Data} from './database'
import {Lab} from './pages/Lab'
import {isNative} from './services/native'
import './styles.css'
interface InstallEvent extends Event {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
const nav=[{id:'home',label:'Início',icon:LayoutDashboard},{id:'new',label:'Configurar',icon:Plus},{id:'equipment',label:'Equipamentos',icon:Router},{id:'history',label:'Histórico',icon:Clock3},{id:'settings',label:'Configurações',icon:Settings2}] as const
function App(){
 const [page,setPage]=useState<Page>('home');const [selected,setSelected]=useState('');const [data,setData]=useState<Data>(initialData);const current=useRef(initialData)
 const [ready,setReady]=useState(false);const [storageError,setStorageError]=useState('');const [online,setOnline]=useState(navigator.onLine)
 const [installEvent,setInstallEvent]=useState<InstallEvent|null>(null);const [installed,setInstalled]=useState(isNative()||matchMedia('(display-mode: standalone)').matches);const [installInfo,setInstallInfo]=useState(false);const [systemDark,setSystemDark]=useState(matchMedia('(prefers-color-scheme: dark)').matches)
 useEffect(()=>{let alive=true;readData().then(d=>{if(alive){current.current=d;setData(d);setReady(true)}}).catch(()=>{if(alive){setStorageError('Armazenamento local indisponível. Alterações não serão salvas.');setReady(true)}});return()=>{alive=false}},[])
 useEffect(()=>{const conn=()=>setOnline(navigator.onLine);const media=matchMedia('(prefers-color-scheme: dark)');const theme=()=>setSystemDark(media.matches);const before=(e:Event)=>{e.preventDefault();setInstallEvent(e as InstallEvent)};const done=()=>{setInstalled(true);setInstallEvent(null)};window.addEventListener('online',conn);window.addEventListener('offline',conn);window.addEventListener('beforeinstallprompt',before);window.addEventListener('appinstalled',done);media.addEventListener('change',theme);return()=>{window.removeEventListener('online',conn);window.removeEventListener('offline',conn);window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',done);media.removeEventListener('change',theme)}},[])
 const theme=data.defaults.theme==='system'?(systemDark?'dark':'light'):data.defaults.theme
 useEffect(()=>{document.documentElement.dataset.theme=theme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#101b2c':'#f4f7fa')},[theme])
 const queue=useRef(Promise.resolve(true))
 function persist(update:(d:Data)=>Data):Promise<boolean>{
 const task=queue.current.then(async()=>{const next=update(current.current);try{await writeData(next);current.current=next;setData(next);setStorageError('');return true}catch{setStorageError('Não foi possível salvar no dispositivo.');return false}});queue.current=task;return task
 }
 function go(p:Page){if(p!==page){setPage(p);window.scrollTo(0,0)}}
 async function install(){if(isNative()){setInstallInfo(true);return}if(installEvent){try{await installEvent.prompt();await installEvent.userChoice;setInstallEvent(null)}catch{setInstallInfo(true)}}else setInstallInfo(true)}
 return <div className="shell"><aside className="sidebar"><div className="brand"><div className="brand-icon"><Router size={26}/></div><div><strong>ONU<span>/</span>ONT</strong><small>CONFIGURADOR</small></div></div><nav aria-label="Navegação principal">{nav.map(n=><button key={n.id} className={'nav-item '+(page===n.id?'active':'')} aria-current={page===n.id?'page':undefined} onClick={()=>go(n.id)}><n.icon size={21}/>{n.label}</button>)}</nav><div className="sidebar-bottom"><button className="install-side" onClick={install}><Download size={19}/> {installed?'App instalado':'Instalar aplicativo'}</button><div className="version"><span className="dot"/> v0.4.1 · Experimental</div></div></aside>
 <div className="main"><header className="topbar"><div className="mobile-brand"><span className="brand-icon"><Router size={22}/></span><strong>ONU/ONT <small className="mobile-version">0.4.1</small></strong></div><div className="desktop-context"><PanelTop size={17}/> Configurador de equipamentos</div><div className="top-actions"><span className="connection"><WifiOff size={17}/> <span>ONU não verificada</span></span><button className="icon-button" aria-label={theme==='dark'?'Ativar tema claro':'Ativar tema escuro'} onClick={()=>void persist(d=>({...d,defaults:{...d.defaults,theme:theme==='dark'?'light':'dark'}}))}>{theme==='dark'?<Sun size={21}/>:<Moon size={21}/>}</button></div></header>
 <main>{!ready?<div className="panel">Carregando dados locais…</div>:<>{storageError&&<div role="alert" className="error">{storageError}</div>}{!online&&<div className="offline">Navegador offline · A interface continua disponível. Isso não confirma a conexão com a ONU.</div>}
 {page==='home'&&<Home data={data} go={go}/>}
 {page==='equipment'&&<Equipment items={data.equipment} save={e=>persist(d=>({...d,equipment:d.equipment.some(x=>x.id===e.id)?d.equipment.map(x=>x.id===e.id?e:x):[...d.equipment,e]}))} select={id=>{setSelected(id);go('new')}}/>}
 {page==='new'&&<NewConfiguration items={data.equipment} defaults={data.defaults} selected={selected} onRecord={r=>persist(d=>({...d,history:[r,...d.history]}))} finish={()=>go('home')}/>}
 {page==='lab'&&<Lab back={()=>go('home')}/>}
 {page==='history'&&<History records={data.history} clear={()=>persist(d=>({...d,history:[]}))} start={()=>go('new')}/>}
 {page==='settings'&&<Settings defaults={data.defaults} save={defaults=>persist(d=>({...d,defaults}))} manage={()=>go('equipment')} logs={()=>go('history')} install={install} installed={installed}/>}</>}</main></div>
 <nav className="mobile-nav" aria-label="Navegação móvel">{nav.map(n=><button key={n.id} className={page===n.id?'active':''} aria-current={page===n.id?'page':undefined} onClick={()=>go(n.id)}><n.icon size={22}/><span>{n.label==='Configurações'?'Ajustes':n.label==='Equipamentos'?'Modelos':n.label}</span></button>)}</nav>
 {installInfo&&<div className="modal-backdrop"><section role="dialog" aria-modal="true" aria-label="Instalação" className="modal compact"><div className="section-head"><h2>Instalar aplicativo</h2><button className="icon-button" aria-label="Fechar" onClick={()=>setInstallInfo(false)}><X/></button></div><p className="muted">{isNative()?'Esta é a versão Android instalada.':'No Chrome Android, abra a versão publicada em HTTPS e use o menu ⋮ → Instalar aplicativo ou Adicionar à tela inicial.'}</p><button className="primary" onClick={()=>setInstallInfo(false)}>Entendi</button></section></div>}</div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
if(import.meta.env.PROD&&!isNative()&&location.hostname!=='appassets.androidplatform.net'&&'serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(()=>console.warn('Service worker não disponível.'))})}
