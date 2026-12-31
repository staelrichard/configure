import type {Equipment} from '../types'
export const deviceProfiles = {
 'vsol-2802': {manufacturer:'VSOL',model:'2802',variant:'V2802DAC',ip:'192.168.1.1',admin:'admin',factoryPassword:'stdONU101',validated:true},
 'vsol-323h': {manufacturer:'VSOL',model:'323H',variant:'323H',ip:'192.168.1.1',admin:'admin',factoryPassword:'stdONU101',validated:false},
 'maxprint-1200gm-fxs': {manufacturer:'MAXPRINT',model:'1200GM FXS',variant:'1200GM FXS',ip:'192.168.10.1',admin:'telecom',factoryPassword:'admintelecom',validated:false}
} as const
export type DeviceProfileKey=keyof typeof deviceProfiles
export type FactoryAddress=typeof deviceProfiles[DeviceProfileKey]['ip']
export function getDeviceProfile(e:Equipment|undefined){
 if(!e)return undefined
 const key=e.adapterKey as DeviceProfileKey
 if(!Object.hasOwn(deviceProfiles,key))return undefined
 const p=deviceProfiles[key]
 return e.manufacturer===p.manufacturer&&e.model===p.model&&e.variant===p.variant&&e.ip===p.ip?{...p,key}:undefined
}
