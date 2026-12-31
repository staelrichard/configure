export type Equipment = {id:string; manufacturer:string; model:string; variant:string; ip:string; adminUser:string; auth:string; saveMethod:string; verifyMethod:string; notes:string; adapterKey?:string}
export type Defaults = {vlan:string; ssidPrefix:string; theme:'dark'|'light'|'system'}
export type Parameters = {pppoeUser:string; pppoePassword:string; vlan:string; ssid:string; wifiPassword:string}
export type StepState = 'pending'|'running'|'done'|'failed'|'cancelled'
export type ExecutionStep = {id:string; label:string; state:StepState; message:string}
export type RecordEntry = {id:string; equipment:string; time:string; result:'blocked'|'cancelled'|'failed'|'verified'|'manual'|'experimental'|'completed'; steps:ExecutionStep[]}
export type AdapterStatus = {ready:boolean; reason:string}
export interface EquipmentAdapter {key:string; status:AdapterStatus; configure?: (parameters:Parameters, signal:AbortSignal, emit:(step:ExecutionStep)=>void)=>Promise<void>}
