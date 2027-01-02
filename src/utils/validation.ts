import type {Parameters} from '../types'
export function validateParameters(p:Parameters,wanOnly=false):string[]{
 const errors:string[]=[]
 if(!p.pppoeUser.trim()) errors.push('Informe o usuário PPPoE.')
 if(!p.pppoePassword) errors.push('Informe a senha PPPoE.')
 if(!/^\d+$/.test(p.vlan)||Number(p.vlan)<1||Number(p.vlan)>4094) errors.push('Informe uma VLAN inteira entre 1 e 4094.')
 if(!wanOnly&&(!p.ssid.trim()||new TextEncoder().encode(p.ssid).length>32)) errors.push('Informe um SSID com até 32 bytes.')
 if(!wanOnly&&(p.wifiPassword.length<8||p.wifiPassword.length>63)) errors.push('Informe uma senha Wi-Fi de 8 a 63 caracteres (referência WPA2).')
 return errors
}

// Rules requested for the VSOL installation profile; the technician may override.
export function suggestPppoePassword(user:string):string{
 if(/^[^@\s]+\.\d+$/.test(user))return user
 const parts=/^([^@\s]+)@(\d+)$/.exec(user)
 return parts?parts[2]+'@'+parts[1]:''
}
export function wifiNames(base:string){return {five:base+'_5G',two:base+'_2.4G'}}
export function validateVsolNames(base:string):string[]{
 const names=wifiNames(base)
 return Object.values(names).some(n=>new TextEncoder().encode(n).length>32)?['Nome base muito longo para os sufixos _5G e _2.4G (máximo de 32 bytes por SSID).']:[]
}
