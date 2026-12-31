# CONFIGURE Android 0.4.6-lab · VSOL V2802DAC

Teste físico 0.4.4: ambas as bandas Wi-Fi, segurança, LAN/DHCP, reconexão ao novo IP e WAN confirmadas. HTTP remoto parou em unknown_remote após tentativa de envio. A 0.4.5 introduziu a retomada no novo IP e auditoria HTTP. A 0.4.6 corrige a ordem requerida pelo técnico: firewall baixo confirmado por leitura antes de consultar e, quando necessário, configurar HTTP LAN e WAN (porta WAN 8080). Teste físico 0.4.3: retomada somente leitura da WAN confirmada; a query direta na página WLAN foi ignorada. Captura posterior do técnico mostrou GET /boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx=1, HTTP 302 para /wlbasic.asp e HTTP 200 com 2.4 GHz. A 0.4.4 usa esse menu para selecionar o rádio antes de cada etapa WLAN e confirma wlan_idx e Band2G5GSupport. Teste físico 0.4.2: WAN PPPoE/VLAN gravada e confirmada por leitura posterior. A primeira etapa Wi-Fi parou antes de envio com band_selection. A 0.4.3 introduziu a retomada somente leitura da WAN, preservada nesta versão. Correção do teste físico 0.4.1: retomada e login com senha atual confirmados; WAN interrompida antes do clique por hidden_action. O botão applyWan agora é acionado sem exigir action=sv antes do clique, mas o envio é bloqueado se o firmware não produzir action=sv, os valores previstos e as credenciais codificadas. No teste físico 0.4.0: login de fábrica, troca de senha e login com nova senha confirmados pelo técnico; a WAN foi interrompida antes do envio no código button_wan. Atualização para hardware V4.2G, firmware de referência V3.2.00-250212. Corrige a opção de automação que podia sumir: a ação é sempre exibida na revisão de equipamento compatível, independentemente do momento de inicialização da ponte. O motor só inicia quando o APK confirma a versão 0.4.6. Há um fallback local para WebView sem WEB_MESSAGE_LISTENER; a WebView da ONT nunca recebe a ponte.

## Atualizar o mesmo GitHub

No repositório staelrichard/configure, branch main, atualize as pastas android/, src/, tests/ e os arquivos package.json, package-lock.json, README.md, TESTES.md. Envie o conteúdo na raiz, não uma pasta configure-android adicional. O workflow .github/workflows/android.yml já corrigido para setup-android@v4 pode ser mantido. O workflow gera os assets e o APK automaticamente. Não é necessário alterar Pages, excluir repositório nem enviar dist/ para gerar APK.

Actions → CONFIGURE Android (bancada) → execução do commit novo → Artifacts → CONFIGURE-Android-bancada → app-debug.apk. Instale o novo APK. Se houver conflito de assinatura debug, desinstale a versão antiga antes (isso apaga os dados locais). Abra o APK, não o atalho PWA. A interface inicial exibe 0.4.6 também no celular.

## Retomar o teste interrompido no HTTP remoto

Não resete a ONT. Conecte ao novo Wi-Fi configurado; o endereço atual é 192.168.200.254. Use os mesmos parâmetros e a senha administrativa atual. Marque as três opções: **Retomar após troca de senha confirmada**, **WAN PPPoE/VLAN já confirmada** e **Wi-Fi e LAN já confirmados — retomar pelo novo IP**. O app confere WAN, LAN e ambas as bandas sem regravar. Se a etapa de bancada estiver explicitamente autorizada e a ONT estiver isolada, primeiro verifica o firewall e aplica nível baixo somente se necessário; confirma por leitura independente. Só então lê HTTP LAN, HTTP WAN e porta WAN. Se estiverem corretos, não regrava. Se divergirem, permite um único envio autorizado, seguido de leitura. Se o firewall ou a gravação HTTP não forem confirmados, interrompe sem repetir nem salvar. Se a etapa remota não for solicitada, apenas consulta o estado de HTTP e só permite seguir para o salvamento opcional se o HTTP WAN estiver desligado. Não habilite HTTP WAN nem reduza firewall em rede de produção. Nunca cria ou remove WAN durante essa retomada. O salvamento padrão é opcional e depende de confirmação do formulário original.

A correção usa os nomes reais do relatório: applyWan, rmWan, save (WLAN e segurança), apply (firewall), set (remoto) e l_web/w_web/w_web_port. Não força action ou itfGroup escondidos; preserva a lógica original do firmware. O envio WAN exige o endpoint local original, action=sv e os dados previstos no momento da submissão; resultados de bloqueio são relatados sem valores sensíveis. A seleção de rádio usa exclusivamente o menu original capturado: GET /boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx=1 (2.4 GHz) ou 0 (5 GHz, conforme índices observados). Valida a resposta WLAN Basic por wlan_idx e Band2G5GSupport; para segurança abre /wlwpa.asp após a seleção e confirma novamente wlan_idx e Root AP. Se a seleção falhar, registra o motivo sem alterar campos ocultos. O diagnóstico inclui tipos, contagem de opções e índices de rádio 0/1, sem credenciais. A remoção da WAN original continua condicionada à identificação inequívoca da conexão. Não repita gravação sem confirmar estado.

## Rodada única de bancada

1. ONT resetada, autorizada, isolada de Internet e de clientes. Conecte Android ao Wi-Fi de fábrica. Use credenciais de teste.
2. CONFIGURE → Nova configuração → VSOL 2802 (V2802DAC) → informe PPPoE, VLAN, nome base e senha Wi-Fi → Revisar → confirme Wi-Fi → **Configurar ONT — automação**.
3. A nova tela deve mostrar **Motor Android 0.4.6 disponível**. Se indisponível, use Verificar novamente e copie a mensagem. Não tente usar o PWA para configurar a ONT.
4. Informe credenciais administrativas e nova senha. Se quiser testar as funções adicionais, assinale separadamente remoção da WAN original e salvamento como padrão/reinício. A última opção modifica a configuração que pode ser usada em futuros resets, não é simples aplicar. A opção remota HTTP WAN 8080/firewall baixo é exclusivamente para equipamento de bancada sem Internet ou clientes; não habilite em produção. HTTP não é criptografado.
5. Marque confirmação de equipamento/autorização e pressione Configurar ONT (experimental). Digite somente os captchas na tela integrada e use Enviar código e continuar. Não altere campos da ONT manualmente.
6. Se perder conexão Wi-Fi/LAN após envio, reconecte o Android às redes configuradas e retorne à sessão pelo botão de reconexão. O aplicativo não garante troca de Wi-Fi sem intervenção do sistema.
7. Se a rotina parar, anote a etapa e o código. Encerrar e salvar relatório → Copiar relatório sem credenciais. Prints funcionam nas telas locais e no relatório nativo encerrado; a tela de execução/credenciais da ONT continua protegida. Não fotografe senhas ou identificadores de clientes. Não repita a execução nem resete antes de verificar o estado.

## Implementação experimental — condições de segurança

- Login, troca de senha e novo login usam página real, controles conhecidos e handlers do firmware. O código variável do login é humano. Sessão só reconhece os caminhos mapeados.
- Depois do login, faz GET estrutural de WAN, WLAN, segurança, DHCP, firewall e remoto; registra somente nomes de campos das ações esperadas, nunca valores ou HTML. O relatório ajuda a corrigir seletor incompatível sem repetir o mapeamento manual.
- Cria WAN, verifica linha contendo PPPoE, usuário e VLAN. Exclusão opcional da WAN original: apenas se havia uma única conexão INTERNET inequívoca antes da criação, a nova WAN estiver conferida, e o controle original de exclusão existir. Não exclui TR069, VOIP, IPTV ou gerenciamento. Verifica novamente após exclusão. Não inventa valor action de exclusão.
- Wi-Fi 2.4/5 GHz: seleciona banda somente se o índice já coincidir ou existir link GET real para o índice exato no formulário, e não muda domínio regulatório. Segurança deve ser lida depois. Se a senha vier mascarada, resultado desconhecido e pausa. Reconecta se a rede for perdida após gravação.
- DHCP .33 a .253 para não entregar .254 (IP do roteador). Confirma novo endereço após reconectar.
- Remoto opcional: tenta HTTP LAN/WAN e porta 8080 somente quando identifica linha HTTP, colunas LAN/WAN e único campo de porta por cabeçalho ou rótulo exato no formulário formSAC. Verifica antes de tentar baixar o firewall para nível 0. Isso altera proteção da rede; a opção fica desligada por padrão e é só bancada isolada. Nunca abre outros protocolos. Se os controles divergirem, para; pode ter havido alteração parcial.
- Salvar como padrão opcional: procura o link real “Arquivo de Configuração” no dashboard; segue somente caminho .asp local válido. Exige POST formMgmCurrToDfConfig e botão exato “Salvar como o Padrão”; nunca usa “Cancelar padrão” ou restauração. Depois da solicitação aguarda reconexão, novo login e verifica WAN, LAN, Wi-Fi/segurança e remoto (se escolhido). A leitura posterior não comprova por si só que houve reboot.
- Quando os formulários não forem reconhecidos, o motor interrompe ou pula apenas uma função opcional não identificada; não repete POST às cegas. Não confundir execução solicitada com gravação confirmada. Alterações anteriores não são desfeitas automaticamente.
- A WebView da ONT é local, sem ponte JS nativa, HTTPS externos ou acesso a arquivos; foi vinculada à rede Wi-Fi para o teste. Credenciais em memória, não armazenadas em histórico ou relatório. Se o processo for encerrado, a execução se perde e não deve ser refeita sem conferir o estado.

### Verificação
Versão web e 25 testes simulados passaram. A compilação Java/APK e o teste de interface completo no Chromium não puderam ser executados neste ambiente sem SDK/Gradle e binário Chromium. O GitHub Actions fará essas etapas. Nenhum comando 0.4.6 foi testado na ONT física; o mapeamento de WAN original, seleção da banda, remoto e salvamento foi implementado sob verificações condicionais baseadas no formulário real, não confirmado operacionalmente.

### Compilação local (opcional)
Node 22+, JDK 17, Gradle 8.9, SDK Android 35 e Build Tools 35.0.0:
```sh
npm ci
npm run android:prepare
npx playwright install chromium
npm test
gradle -p android :app:assembleDebug
```
