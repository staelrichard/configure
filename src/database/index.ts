import type {Defaults, Equipment, RecordEntry} from '../types'
import {deviceProfiles} from '../adapters/deviceProfiles'
export const builtInEquipment:Equipment[]=Object.entries(deviceProfiles).map(([id,p])=>({
 id,manufacturer:p.manufacturer,model:p.model,variant:p.variant,ip:p.ip,adminUser:p.admin,adapterKey:id,
 auth:'Login web com código de verificação',saveMethod:'Salvar como padrão',verifyMethod:'Leitura dos parâmetros após reconexão',
 notes:p.model==='2802'?'Fluxo 0.5.0 confirmado pelo técnico. HW V4.2G / FW V3.2.00-250212.':p.model==='1200GM FXS'?'Fluxo completo 0.5.6 confirmado pelo técnico.':'Interface compatível informada pelo técnico; teste físico pendente.'
}))
export const initialEquipment=builtInEquipment[0]
export function mergeEquipment(saved:Equipment[]):Equipment[]{
 const items=saved.map(e=>{
  const builtin=builtInEquipment.find(b=>b.id===e.id||(b.manufacturer.toUpperCase()===e.manufacturer.trim().toUpperCase()&&b.model.toUpperCase()===e.model.trim().toUpperCase()))
  return builtin?{...e,...builtin,id:e.id,notes:e.notes&&!e.notes.includes('validação física pendente')?e.notes:builtin.notes,adminUser:e.adminUser||builtin.adminUser}:e
 })
 return [...items,...builtInEquipment.filter(b=>!items.some(e=>e.adapterKey===b.adapterKey))]
}
export const initialDefaults:Defaults = {vlan:'',ssidPrefix:'',theme:'dark'}
export type Data = {equipment:Equipment[]; defaults:Defaults; history:RecordEntry[]}
export const initialData:Data={equipment:builtInEquipment,defaults:initialDefaults,history:[]}
const DB='onu-configurator-local'
function openDB():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('local');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Banco local ocupado'))})
}
export async function readData():Promise<Data>{
 const db=await openDB()
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction('local','readonly');const req=tx.objectStore('local').get('data');req.onsuccess=()=>{const saved:Data|undefined=req.result; if(!saved){resolve(initialData);return}resolve({...saved,equipment:mergeEquipment(saved.equipment)})};req.onerror=()=>reject(req.error)})}finally{db.close()}
}
export async function writeData(value:Data):Promise<void>{
 // Only explicit non-secret domain fields are serialized; configuration inputs never enter this store.
 const safe:Data={equipment:value.equipment.map(({id,manufacturer,model,variant,ip,adminUser,auth,saveMethod,verifyMethod,notes,adapterKey})=>({id,manufacturer,model,variant,ip,adminUser,auth,saveMethod,verifyMethod,notes,adapterKey})),defaults:{vlan:value.defaults.vlan,ssidPrefix:value.defaults.ssidPrefix,theme:value.defaults.theme},history:value.history.map(({id,equipment,time,result,steps})=>({id,equipment,time,result,steps:steps.map(({id,label,state,message})=>({id,label,state,message}))}))}
 const db=await openDB()
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('local','readwrite');tx.objectStore('local').put(safe,'data');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
}
