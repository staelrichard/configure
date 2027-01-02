# CONFIGURE Android 0.6.3-lab · três modelos

A automação da 0.5.0 foi confirmada pelo técnico em teste físico na VSOL V2802DAC. Os dois modelos novos ainda precisam de validação física. Na 0.4.7, o técnico confirmou a leitura de WAN, LAN, ambos os rádios, HTTP de bancada, firewall e parâmetros após acionar o salvamento como padrão. Não houve comprovação isolada de reinício ou padrão de futuros resets.

## CONFIGURE 0.6.3 — WLAN 323H e auditoria da assinatura
- Teste físico 0.6.2: WAN existente confirmada sem gravar, Wi-Fi 5 GHz interrompido em regulatory_domain. A 323H possui simultaneamente o seletor regdomain_demo e o campo oculto regDomain. Não presumir que o valor interno seja 14. Exigir o rótulo observado (14) Global/Global e ambos os controles inequívocos, preservar os valores, canal e DFS durante preparação. A regra é exclusiva da 323H usando a política de preservação; demais modelos mantêm a validação anterior. O valor oculto real ainda não foi capturado.
- Se região, canal ou DFS mudar na preparação, não enviar. Diagnósticos separados para campo oculto, seletor, rótulo e alteração. Não comprova conformidade regulatória local, nem persistência de canal/DFS após a gravação.
- Workflow verifica a identidade SHA-256 do certificado do APK com a chave permanente antes de disponibilizar o artefato. Compare também com o APK instalado; isso não migra uma chave anterior diferente. Não enviar outra chave nem os secrets.
- Mesmo JSON r2, applicationId e chave; versionCode 23. Teste físico e build GitHub pendentes.

## CONFIGURE 0.6.2 — confirmação WAN 323H
- Teste físico 0.6.1 confirmou login, troca administrativa e gravação da WAN PPPoE/VLAN 100. O FW V2.3.00-230609 nomeou a conexão VOICE_INTERNET, enquanto o seletor Serviço Modo permanece VOIP_INTERNET. Agora reconhece ambos os nomes de conexão e exige o serviço VOIP_INTERNET no formulário, com usuário, VLAN e PPPoE conferidos.
- Retomada após WAN seleciona exclusivamente a conexão combinada única; não regrava nem remove. Configuração completa bloqueia criação se houver uma WAN combinada já existente. TR069 preservada.
- Não requer novo JSON: revisão r2 original é compatível. Teste físico da retomada pendente. VersionCode 22, mesma chave e applicationId.

## CONFIGURE 0.6.1 — VSOL 323H
- HG323DAC HW V5.2 / FW V2.3.00-230609: novo preset WAN VOIP_INTERNET por rótulo real, inclusive leitura e edição de WAN existente. Preserva TR069 e não remove WAN automaticamente neste modelo. Não provisiona SIP.
- Wi-Fi 323H utiliza a política MAXPRINT de preservar domínio/canal atualmente configurados. Perfil JSON r2 em profiles/VSOL_323H_r2.json; os mesmos presets já vêm no perfil original da versão 0.6.1. Importação no 0.6.0 não é compatível.
- Perfil ainda experimental; teste físico pendente. Mesmo applicationId, assinatura e secrets; versionCode 21.
 
## CONFIGURE 0.6.0 — base modular Nova ISP
- VSOL 2802 (0.5.0) e MAXPRINT (0.5.6) confirmadas em testes físicos. 323H ainda não testada; versão 0.6.0 e modo WAN-only precisam de nova validação física.
- Paleta roxa/magenta inspirada na referência Nova ISP, com tema claro/escuro e cores nativas.
- Ajustes > Atualizações de modelos: importa JSON declarativo por modelo e revisão, usando presets de WLAN e botão WAN já incorporados. Mantém os demais perfis e permite restaurar o original. Sem scripts externos, credenciais ou alteração da política de acesso. Consulte profiles/README.md.
- Seletor direto de modos, incluindo Atualizar somente WAN na etapa de parâmetros. Usa senha atual e IP escolhido, edita uma única WAN INTERNET PPPoE existente, confere identidade/usuário/VLAN, não cria nem exclui WAN, não altera Wi-Fi, LAN, senha administrativa, firewall nem HTTP; salva como padrão. Se múltiplas WAN INTERNET, interrompe sem escrever. O novo caminho de edição precisa testar no equipamento.
- No fluxo completo, salvar e acesso remoto de gestão são obrigatórios. Somente a remoção da WAN original é opcional. A confirmação de gestão exige isolamento pela rede da Nova ISP, sem exposição à Internet ou à rede de clientes. O motor não consegue provar o isolamento externo: responsabilidade da infraestrutura. HTTP é sem criptografia; migrar para HTTPS sempre que suportado. O modo somente WAN preserva o estado remoto já existente.
- Assinatura permanente: configurar os dois Repository Secrets descritos em ASSINATURA.md antes de enviar o workflow. A primeira migração pode exigir desinstalar o APK antigo. Os perfis importados não exigem reinstalação, mas novas rotinas nativas ainda exigem APK.
- Enviar android/, src/, tests/, profiles/, .github/workflows/android.yml, .gitignore, index.html, public/, package.json, package-lock.json, README.md, TESTES.md, ASSINATURA.md. Não enviar a chave ou senha.
 
## Correção 0.5.6 — domínio regulatório MAXPRINT
- Teste físico 0.5.5 confirmou login e WAN PPPoE/VLAN; WLAN 5 GHz interrompida antes do envio por ausência de regDomain. O formulário MAXPRINT expõe regdomain_demo. O perfil MAXPRINT agora aceita o seletor visível com rótulo Global ou (14) Global, confirmado no print. Não presume o valor numérico desse seletor e não altera o domínio.
- No perfil MAXPRINT, preserva o canal existente em ambas as bandas e não força canal 52/DFS ou 6 do perfil VSOL. Mantém SSID, banda, modo e largura previstos; interrompe se o domínio ou canal mudar durante a preparação. A leitura confirma os campos alterados e o domínio; não comprova a política DFS depois de gravar. A região Global já configurada não é uma certificação de conformidade local. Os perfis VSOL permanecem inalterados.
- Retomar com WAN existente e senha administrativa de fábrica, usando o mesmo cadastro. Não resetar ou recriar WAN.
 
## Correção 0.5.5 — retomada MAXPRINT antes da troca de senha
- Prints e relato físico confirmam WAN criada pelo CONFIGURE, não de fábrica. Se estiver no IP de fábrica e com senha de fábrica, marque WAN já criada pelo CONFIGURE. O app confere usuário, VLAN e PPPoE, sem criar ou remover WAN. A senha PPPoE mascarada não é verificada; confirme que o cadastro é o mesmo.
- Se a WAN selecionada já corresponde ao usuário e VLAN, o modo inicial interrompe antes de criar duplicata. O botão Aplicar da WAN já era reconhecido na 0.5.4; Filtragem comum também reconhece o rótulo Submeter (além de set). Mantidas as restrições de bancada e os demais formulários.
- A troca administrativa MAXPRINT permanece no fim, com novo login antes de salvar; os perfis VSOL não têm a opção de retomada antecipada.
 
## Correção 0.5.4 — botão WAN MAXPRINT
- O relatório físico 0.5.3 confirmou login de fábrica, formulário WAN, campos PPPoE/VLAN e leitura estrutural de WLAN, DHCP, firewall e acesso remoto. Falhou antes do envio WAN com button_wan: o controle applyWan da VSOL não aparece na estrutura da MAXPRINT.
- Exclusivamente para MAXPRINT, aceita o botão original visível e único do formulário WAN confirmado por nome conhecido ou rótulo inequívoco de aplicar/adicionar. Não aceita botão de exclusão, formulário externo, sobrescrita de destino ou controles ambíguos. Continua exigindo a ação de gravação sv produzida pelo próprio handler, parâmetros esperados e credenciais codificadas pelo firmware. Não cria ação oculta manualmente.
- O relatório passa a mostrar nomes (ou sem-nome), tipos, categoria de rótulo, visibilidade e associação dos botões WAN, sem valores ou código JavaScript do firmware.
- O HTML real do botão MAXPRINT ainda não foi capturado. Se permanecer button_wan, enviar print da página WAN e o HTML do botão em Elements, sem credenciais. Se ocorrer wan_blocked_action/encoding/values, obter a estrutura do handler original antes de ajustar. Não repetir gravações nem remover WAN original sem conferência.
- Os dois VSOL e a sequência final MAXPRINT permanecem inalterados.

## Correção 0.5.3 — encerramento MAXPRINT
- Após a troca administrativa, a ONT retorna ao login; o aplicativo abre uma sessão limpa, autentica usando a nova senha, confirma acesso à WAN e somente então salva como padrão.
- Com resposta ao salvamento recebida, conclui a configuração MAXPRINT e exibe o resultado Concluída no relatório e histórico. Não exige reconectar ou validar novamente depois do salvamento. A persistência em futuros resets não é verificada. Se faltar resposta, ocorrer um erro ou a sessão for perdida, não atesta sucesso nem repete o envio.
- A sequência VSOL foi preservada, inclusive sua validação após salvar. Capturas continuam liberadas.

## Correção 0.5.2 — MAXPRINT 1200GM FXS
- A MAXPRINT não exige troca no primeiro login. Entra com credencial de fábrica, comprova sessão pelo formulário WAN, configura WAN, 5 GHz, LAN, reconecta usando ainda a credencial de fábrica, configura 2.4 GHz e confere as etapas opcionais autorizadas.
- Só antes de salvar, abre Gestão > Gerenciamento de usuários no IP atual, caminho GET /mgm_usr_user.asp, capturado pelo técnico. Identifica o formulário POST local original pelo usuário bloqueado e pelos três campos com os rótulos observados. Não inventa um destino de POST. Exige botão Aplicar mudanças, campos únicos, senha de 6 a 16 caracteres e pelo menos duas categorias de caracteres. Se a estrutura não corresponder, interrompe antes de enviar.
- Após o envio único, limpa cookies e autentica com a nova senha. Somente se a sessão e o formulário WAN forem confirmados autoriza o salvamento padrão opcional. Uma retomada após troca confirmada não repete a troca. Se a alteração falhar ou houver dúvida sobre o estado, não repita a WAN sem conferir.
- A senha personalizada não é incorporada ao ZIP. Use o perfil administrativo cifrado no Android (ou cadastre uma vez). Os dois VSOL mantêm a troca no primeiro acesso.
- A versão 0.5.2 preserva capturas de tela. HTTP WAN e firewall baixo continuam opcionais, apenas para bancada isolada.
- O print comprova o GET, não o endpoint POST ou a resposta após aplicar; o fluxo depende de validação física.

## Perfis adicionados na 0.5.1

| Modelo | IP de fábrica | Status |
|---|---|---|
| VSOL 2802 / V2802DAC | 192.168.1.1 | Fluxo 0.5.0 testado em bancada |
| VSOL 323H | 192.168.1.1 | Hipótese: padrão administrativo VSOL; testar etiqueta/firmware |
| MAXPRINT 1200GM FXS | 192.168.10.1 | IP e credenciais de fábrica informados pelo técnico; testar firmware |

Os três modelos usam o motor validado da 2802 e o IP final 192.168.200.254. Os campos administrativos iniciais vêm preenchidos por modelo e podem ser editados; a senha nova fica cifrada no aparelho, em um perfil separado por equipamento. O perfil original da 2802 continua compatível. O catálogo inclui os novos modelos automaticamente sem apagar histórico ou preferências. O motor só aceita os IPs locais previstos e a origem ativa da sessão. Não há garantia de que todos os firmwares tenham a mesma troca obrigatória de senha, formulários, índices de rádios ou retorno: se divergirem, interrompe sem repetir gravações.

Capturas e gravações de tela liberadas em todas as telas, inclusive durante a execução. As senhas permanecem fora do relatório e do histórico. Compartilhe prints com credenciais de clientes apenas na equipe autorizada.

## Novidades
- Perfil administrativo local: senha de fábrica pré-preenchida, credencial nova cadastrada uma vez e protegida com Android Keystore/AES-GCM. O perfil salvo é selecionado automaticamente. Nunca coloque senha administrativa personalizada no repositório público. Pode excluir o perfil na tela de automação.
- Login: tenta ler somente o desafio exibido na página local, por texto ou imagem (OCR local integrado). Se não puder confirmar ou a ONT rejeitar, pede o código manualmente, sem sucessivas tentativas automáticas.
- Histórico de execução cronológico com rolagem automática. A senha Wi-Fi aparece apenas na área temporária durante a reconexão, não no relatório.
- Iniciar conectado ao 2.4 GHz de fábrica: WAN → Wi-Fi 5 GHz → segurança 5 GHz → LAN → trocar para 5 GHz configurado → autenticação e leitura LAN → Wi-Fi 2.4 GHz → segurança 2.4 GHz → etapas opcionais de bancada → salvar como padrão se autorizado → leitura final. O nome e a senha do 5 GHz são apresentados no momento da troca.
- O Android pode pedir permissão de localização para identificar SSID/frequência; o app não registra localização. Se o sistema ocultar o SSID, haverá uma confirmação manual. A troca da rede continua sob controle do usuário; a retomada é automática ao detectar o 5 GHz e a sub-rede esperados. Se o sistema encerrar o processo, confirme o estado antes de retomar.
- HTTP WAN 8080 e firewall baixo são opções EXCLUSIVAS de bancada isolada, desmarcadas por padrão; não habilitar em produção. Salvar padrão e excluir WAN também exigem autorização específica.

## Atualizar o mesmo GitHub

No repositório staelrichard/configure, branch main, atualize as pastas android/, src/, tests/ e os arquivos package.json, package-lock.json, README.md, TESTES.md. Envie o conteúdo na raiz, não uma pasta configure-android adicional. O workflow .github/workflows/android.yml já corrigido para setup-android@v4 pode ser mantido. O workflow gera os assets e o APK automaticamente. Não é necessário alterar Pages, excluir repositório nem enviar dist/ para gerar APK.

Actions → CONFIGURE Android (bancada) → execução do commit novo → Artifacts → CONFIGURE-Android-bancada → app-debug.apk. Instale o novo APK. Se houver conflito de assinatura debug, desinstale a versão antiga antes (isso apaga os dados locais). Abra o APK, não o atalho PWA. A interface inicial exibe 0.6.0 também no celular.

## Retomar em uma ONT já configurada

Não resete a ONT. Conecte ao novo Wi-Fi configurado; o endereço atual é 192.168.200.254. Use os mesmos parâmetros e a senha administrativa atual. Marque as três opções: **Retomar após troca de senha confirmada**, **WAN PPPoE/VLAN já confirmada** e **Wi-Fi e LAN já confirmados — retomar pelo novo IP**. O app confere WAN, LAN e ambas as bandas sem regravar. Se a etapa de bancada estiver explicitamente autorizada e a ONT estiver isolada, primeiro verifica o firewall e aplica nível baixo somente se necessário; confirma por leitura independente. Só então lê HTTP LAN, HTTP WAN e porta WAN. Se estiverem corretos, não regrava. Se divergirem, permite um único envio autorizado, seguido de leitura. Se o firewall ou a gravação HTTP não forem confirmados, interrompe sem repetir nem salvar. Se a etapa remota não for solicitada, apenas consulta o estado de HTTP e só permite seguir para o salvamento opcional se o HTTP WAN estiver desligado. Não habilite HTTP WAN nem reduza firewall em rede de produção. Nunca cria ou remove WAN durante essa retomada. O salvamento padrão é opcional. Para o teste atual, autorize as etapas de bancada já confirmadas e o salvamento como padrão, mantendo a ONT isolada. O app abre /mgm_config_file.asp e só aceita o formulário formMgmCurrToDfConfig com botão Salvar atual como padrão e token válido; bloqueia outros envios e não repete a ação. Após eventual reinicialização, reconecte ao Wi-Fi e confirme no app para reautenticação e leitura. A leitura posterior não comprova isoladamente o padrão de futuros resets; não faça reset para o teste.

A correção usa os nomes reais do relatório: applyWan, rmWan, save (WLAN e segurança), apply (firewall), set (remoto) e l_web/w_web/w_web_port. Não força action ou itfGroup escondidos; preserva a lógica original do firmware. O envio WAN exige o endpoint local original, action=sv e os dados previstos no momento da submissão; resultados de bloqueio são relatados sem valores sensíveis. A seleção de rádio usa exclusivamente o menu original capturado: GET /boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx=1 (2.4 GHz) ou 0 (5 GHz, conforme índices observados). Valida a resposta WLAN Basic por wlan_idx e Band2G5GSupport; para segurança abre /wlwpa.asp após a seleção e confirma novamente wlan_idx e Root AP. Se a seleção falhar, registra o motivo sem alterar campos ocultos. O diagnóstico inclui tipos, contagem de opções e índices de rádio 0/1, sem credenciais. A remoção da WAN original continua condicionada à identificação inequívoca da conexão. Não repita gravação sem confirmar estado.

## Rodada única de bancada

1. ONT resetada, autorizada, isolada de Internet e de clientes. Conecte Android ao Wi-Fi de fábrica. Use credenciais de teste.
2. CONFIGURE → Nova configuração → selecione VSOL 2802, VSOL 323H ou MAXPRINT 1200GM FXS → informe PPPoE, VLAN, nome base e senha Wi-Fi → Revisar → confirme Wi-Fi → **Configurar ONT — automação**.
3. A nova tela deve mostrar **Motor Android 0.6.3 disponível**. Se indisponível, use Verificar novamente e copie a mensagem. Não tente usar o PWA para configurar a ONT.
4. Cadastre a senha nova uma vez e mantenha o perfil protegido selecionado; a senha de fábrica já está preenchida. Se quiser testar as funções adicionais, assinale separadamente remoção da WAN original e salvamento como padrão/reinício. A última opção modifica a configuração que pode ser usada em futuros resets, não é simples aplicar. A opção remota HTTP WAN 8080/firewall baixo é exclusivamente para equipamento de bancada sem Internet ou clientes; não habilite em produção. HTTP não é criptografado.
5. Marque confirmação de equipamento/autorização e pressione Configurar ONT (experimental). O app tenta preencher os códigos automaticamente; se não reconhecer, digite o código exibido e use Enviar código e continuar. Não altere campos da ONT manualmente.
6. Se perder conexão Wi-Fi/LAN após envio, abra as configurações Wi-Fi pelo botão, conecte ao 5 GHz indicado após a LAN e retorne ao app; ele tenta continuar sozinho. O aplicativo não garante troca de Wi-Fi sem intervenção do sistema.
7. Se a rotina parar, anote a etapa e o código. Encerrar e salvar relatório → Copiar relatório sem credenciais. Prints funcionam nas telas locais e no relatório nativo encerrado; a tela de execução/credenciais da ONT também permite capturas. Não fotografe senhas ou identificadores de clientes. Não repita a execução nem resete antes de verificar o estado.

## Implementação experimental — condições de segurança

- Login, troca de senha e novo login usam página real, controles conhecidos e handlers do firmware. A leitura do código variável é local, com alternativa manual. Sessão só reconhece os caminhos mapeados.
- Depois do login, faz GET estrutural de WAN, WLAN, segurança, DHCP, firewall e remoto; registra somente nomes de campos das ações esperadas, nunca valores ou HTML. O relatório ajuda a corrigir seletor incompatível sem repetir o mapeamento manual.
- Cria WAN, verifica linha contendo PPPoE, usuário e VLAN. Exclusão opcional da WAN original: apenas se havia uma única conexão INTERNET inequívoca antes da criação, a nova WAN estiver conferida, e o controle original de exclusão existir. Não exclui TR069, VOIP, IPTV ou gerenciamento. Verifica novamente após exclusão. Não inventa valor action de exclusão.
- Wi-Fi 2.4/5 GHz: seleciona banda somente se o índice já coincidir ou existir link GET real para o índice exato no formulário, e não muda domínio regulatório. Segurança deve ser lida depois. Se a senha vier mascarada, resultado desconhecido e pausa. Reconecta se a rede for perdida após gravação.
- DHCP .33 a .253 para não entregar .254 (IP do roteador). Confirma novo endereço após reconectar.
- Remoto opcional: tenta HTTP LAN/WAN e porta 8080 somente quando identifica linha HTTP, colunas LAN/WAN e único campo de porta por cabeçalho ou rótulo exato no formulário formSAC. Exige confirmação por leitura do firewall baixo antes de consultar e eventualmente alterar HTTP. Isso altera proteção da rede; a opção fica desligada por padrão e é só bancada isolada. Nunca abre outros protocolos. Se os controles divergirem, para; pode ter havido alteração parcial.
- Salvar como padrão opcional: abre o caminho local capturado /mgm_config_file.asp. Exige POST formMgmCurrToDfConfig e botão exato “Salvar como o Padrão”; nunca usa “Cancelar padrão” ou restauração. Depois da solicitação aguarda reconexão, novo login e verifica WAN, LAN, Wi-Fi/segurança e remoto (se escolhido). A leitura posterior não comprova por si só que houve reboot.
- Quando os formulários não forem reconhecidos, o motor interrompe ou pula apenas uma função opcional não identificada; não repete POST às cegas. Não confundir execução solicitada com gravação confirmada. Alterações anteriores não são desfeitas automaticamente.
- A WebView da ONT é local, sem ponte JS nativa, HTTPS externos ou acesso a arquivos; foi vinculada à rede Wi-Fi para o teste. Credenciais em memória durante a execução e perfil opcional criptografado no Android, nunca armazenadas no histórico ou relatório. Se o processo for encerrado, a execução se perde e não deve ser refeita sem conferir o estado.

### Verificação
Versão web e 42 testes simulados passaram. A compilação Java/APK e o teste de interface completo no Chromium não puderam ser executados neste ambiente sem SDK/Gradle e binário Chromium. O GitHub Actions fará essas etapas. O fluxo 0.5.0 foi confirmado fisicamente pelo técnico na 2802. A 0.5.2 e os novos modelos ainda necessitam de validação física.

### Compilação local (opcional)
Node 22+, JDK 17, Gradle 8.9, SDK Android 35 e Build Tools 35.0.0:
```sh
npm ci
npm run android:prepare
npx playwright install chromium
npm test
gradle -p android :app:assembleDebug
```
