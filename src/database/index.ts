import type {Defaults, Equipment, RecordEntry} from '../types'
export const initialEquipment:Equipment = {id:'vsol-2802',manufacturer:'VSOL',model:'2802',variant:'',ip:'',adminUser:'',auth:'',saveMethod:'',verifyMethod:'',notes:'Identificação comercial inicial. Confirmar a etiqueta e a interface antes da integração.',adapterKey:'vsol-2802'}
export const initialDefaults:Defaults = {vlan:'',ssidPrefix:'',theme:'dark'}
export type Data = {equipment:Equipment[]; defaults:Defaults; history:RecordEntry[]}
export const initialData:Data={equipment:[initialEquipment],defaults:initialDefaults,history:[]}
const DB='onu-configurator-local'
function openDB():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('local');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Banco local ocupado'))})
}
export async function readData():Promise<Data>{
 const db=await openDB()
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction('local','readonly');const req=tx.objectStore('local').get('data');req.onsuccess=()=>resolve(req.result??initialData);req.onerror=()=>reject(req.error)})}finally{db.close()}
}
export async function writeData(value:Data):Promise<void>{
 // Only explicit non-secret domain fields are serialized; configuration inputs never enter this store.
 const safe:Data={equipment:value.equipment.map(({id,manufacturer,model,variant,ip,adminUser,auth,saveMethod,verifyMethod,notes,adapterKey})=>({id,manufacturer,model,variant,ip,adminUser,auth,saveMethod,verifyMethod,notes,adapterKey})),defaults:{vlan:value.defaults.vlan,ssidPrefix:value.defaults.ssidPrefix,theme:value.defaults.theme},history:value.history.map(({id,equipment,time,result,steps})=>({id,equipment,time,result,steps:steps.map(({id,label,state,message})=>({id,label,state,message}))}))}
 const db=await openDB()
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('local','readwrite');tx.objectStore('local').put(safe,'data');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
}
