import type {Parameters} from '../../../types'
import {wifiNames} from '../../../utils/validation'

export type GuideItem={id:string;title:string;page:string;address:'factory'|'configured';instructions:string[]}
export function buildGuide(p:Parameters):GuideItem[]{
 const names=wifiNames(p.ssid)
 return [
  {id:'login',title:'Acessar e autenticar',page:'/admin/login.asp',address:'factory',instructions:['Conecte o Android ao Wi-Fi de fábrica da ONT autorizada. Confira o modelo na etiqueta.','Faça login manualmente e digite o código exibido pela ONT. Se exigido, altere a senha administrativa e entre novamente.']},
  {id:'wan',title:'Configurar WAN / PPPoE',page:'/net_eth_links.asp',address:'factory',instructions:['Crie ou ajuste a conexão PPPoE usando os parâmetros revisados. VLAN: '+p.vlan+'.','Confira a conexão existente antes de excluir qualquer WAN. Não exclua conexões de gerenciamento ou serviço que não sejam da instalação.']},
  {id:'wifi5',title:'Configurar Wi-Fi 5 GHz',page:'/admin/wlbasic.asp',address:'factory',instructions:['SSID: '+names.five+'. Perfil observado: 80 MHz, canal 52 (DFS); use apenas se permitido e disponível no país e na ONT.','Configure a segurança antes de mudar a LAN, mantendo o celular inicialmente no Wi-Fi 2.4 GHz.']},
  {id:'lan',title:'Ajustar rede LAN / DHCP',page:'/net_dhcpd.asp',address:'factory',instructions:['Perfil LAN observado: 192.168.200.254 / 255.255.255.0. Confira se a nova sub-rede não conflita com a instalação.','Pool sugerido para revisão manual: 192.168.200.33 a 192.168.200.253, excluindo o endereço do roteador. Aplique somente se o plano de endereçamento permitir.','A alteração pode interromper a sessão. Reconecte e confirme o novo endereço antes de continuar.']},
  {id:'reconnect',title:'Reconectar e autenticar novamente',page:'/admin/login.asp',address:'configured',instructions:['Conecte ao Wi-Fi 5 GHz configurado e confirme o acesso em 192.168.200.254. Faça login novamente.']},
  {id:'wifi2',title:'Configurar Wi-Fi 2.4 GHz',page:'/admin/wlbasic.asp',address:'configured',instructions:['SSID: '+names.two+'. Perfil observado: 40 MHz, canal 6, se disponível e autorizado.','Configure a segurança na página WLAN de segurança enquanto permanece conectado ao Wi-Fi 5 GHz.']},
  {id:'check',title:'Salvar e conferir a instalação',page:'/net_eth_links.asp',address:'configured',instructions:['Confira WAN, VLAN, Internet e ambas as redes Wi-Fi. Não altere gerenciamento remoto sem autorização específica.','Salve pela interface do equipamento conforme o procedimento aprovado. Se reiniciar, espere a reconexão e confirme novamente a persistência dos parâmetros. Não sobrescreva padrões de fábrica sem autorização.']}
 ]
}
