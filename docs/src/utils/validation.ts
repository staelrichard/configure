import type {Parameters} from '../types'
export function validateParameters(p:Parameters):string[]{
 const errors:string[]=[]
 if(!p.pppoeUser.trim()) errors.push('Informe o usuário PPPoE.')
 if(!p.pppoePassword) errors.push('Informe a senha PPPoE.')
 if(!/^\d+$/.test(p.vlan)||Number(p.vlan)<1||Number(p.vlan)>4094) errors.push('Informe uma VLAN inteira entre 1 e 4094.')
 if(!p.ssid.trim()||new TextEncoder().encode(p.ssid).length>32) errors.push('Informe um SSID com até 32 bytes.')
 if(p.wifiPassword.length<8||p.wifiPassword.length>63) errors.push('Informe uma senha Wi-Fi de 8 a 63 caracteres (referência WPA2).')
 return errors
}
