import { vsol2802 } from './vsol/2802'
import type { Equipment, EquipmentAdapter } from '../types'
const adapters: Record<string,EquipmentAdapter> = { [vsol2802.key]:vsol2802 }
export function getAdapter(e:Equipment|undefined){
 return e?.adapterKey === 'vsol-2802' && e.manufacturer === 'VSOL' && e.model === '2802' && e.variant === 'V2802DAC' ? adapters[e.adapterKey] : undefined
}
export function integrationStatus(e:Equipment|undefined){
 return getAdapter(e)?.status ?? {ready:false,reason:'Nenhum adaptador validado para este equipamento.'}
}
