import {getDeviceProfile} from './deviceProfiles'
import type { Equipment, EquipmentAdapter } from '../types'
export function getAdapter(e:Equipment|undefined):EquipmentAdapter|undefined{
 const p=getDeviceProfile(e)
 return p?{key:p.key,status:{ready:false,reason:p.validated?'Fluxo Android 0.5.0 validado em bancada; execução disponível pelo botão de automação no APK.':'Perfil Android disponível para teste; validação física pendente.'}}:undefined
}
export function integrationStatus(e:Equipment|undefined){
 return getAdapter(e)?.status ?? {ready:false,reason:'Nenhum adaptador validado para este equipamento.'}
}
