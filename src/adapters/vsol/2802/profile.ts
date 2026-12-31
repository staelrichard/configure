// Captured on V2802DAC, HW V4.2G, FW V3.2.00-250212. Reference only.
export const profile = {
 model:'V2802DAC', hardware:'V4.2G', firmware:'V3.2.00-250212',
 addresses:['192.168.1.1','192.168.200.254','192.168.10.1'] as const,
 wifi:{five:{suffix:'_5G',index:0,widthMHz:80,channel:52},two:{suffix:'_2.4G',index:1,widthMHz:40,channel:6}},
 lan:{ip:'192.168.200.254',mask:'255.255.255.0',start:'192.168.200.33',end:'192.168.200.253'},
 operations:[
 {label:'Conectividade local',status:'experimental',note:'GET / sem autenticação; implementado apenas no transporte Android.'},
 {label:'Login e senha administrativa',status:'mapped',note:'Automação experimental em WebView dedicada; código digitado pelo técnico. Sessão ainda não validada.'},
 {label:'WAN PPPoE e VLAN',status:'mapped',note:'Criação mapeada; exclusão da WAN original depende de identificar a conexão e a ação correta.'},
 {label:'Wi-Fi 2.4 GHz',status:'mapped',note:'40 MHz, canal 6; separar configuração básica e segurança.'},
 {label:'LAN / DHCP',status:'partial',note:'Novo IP confirmado; retorno da solicitação perdido. Verificar reserva do IP do roteador no pool.'},
 {label:'Reconectar e autenticar',status:'partial',note:'Pausar ao mudar rede/IP; não repetir gravações automaticamente.'},
 {label:'Wi-Fi 5 GHz',status:'mapped',note:'80 MHz, canal 52; verificar domínio regulamentar e DFS.'},
 {label:'Gerenciamento remoto',status:'optional',note:'Somente política administrativa autorizada; não habilitado automaticamente.'},
 {label:'Salvar como padrão',status:'partial',note:'Nome da função observado, caminho completo e persistência pendentes. Exige confirmação separada.'},
 {label:'Reinício e validação',status:'partial',note:'Aguardar reconexão e comparar parâmetros; logout ainda não mapeado.'}
 ] as const
}
export type LocalAddress=typeof profile.addresses[number]
