import type {Equipment, RecordEntry} from '../types'
import {integrationStatus} from '../adapters'
export function preflight(e:Equipment, acknowledged:boolean):RecordEntry{
 const status=integrationStatus(e)
 // Pure local review. No network calls, authentication or device changes.
 return {id:crypto.randomUUID(),equipment:e.manufacturer+' '+e.model,time:new Date().toISOString(),result:'blocked',steps:[
 {id:'local',label:'Preparação local',state:'done',message:acknowledged?'Conexão Wi-Fi declarada pelo técnico; não verificada.':'Conexão Wi-Fi não confirmada pelo técnico.'},
 {id:'adapter',label:'Disponibilidade do adaptador',state:'failed',message:status.ready?'Motor de execução ainda indisponível nesta versão.':status.reason},
 {id:'connect',label:'Conexão e autenticação na ONU',state:'pending',message:'Não executada.'},
 {id:'wan',label:'Configuração WAN / PPPoE / VLAN',state:'pending',message:'Não executada.'},
 {id:'wlan',label:'Configuração Wi-Fi',state:'pending',message:'Não executada.'},
 {id:'verify',label:'Salvamento e validação',state:'pending',message:'Não executada.'}]}
}
