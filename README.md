# CONFIGURE · Android · 0.3.0-lab

Atualização experimental do CONFIGURE para VSOL V2802DAC HW V4.2G, firmware de referência V3.2.00-250212. A versão 0.2.1 já teve o GET de conectividade e o acesso manual validados pelo técnico na ONT física (HTTP 302). Nesta versão, a execução automatizada está implementada como **tentativa conservadora em bancada**: sessão WebView própria, campos e ações reais, captcha humano e leitura posterior. Não é configuração integral validada em hardware.

## Atualizar o repositório existente

No repositório staelrichard/configure, branch main, substitua o conteúdo de src/, android/, tests/ e os arquivos package.json, package-lock.json, README.md, TESTES.md pelos deste pacote. A pasta scripts/ é fornecida também. Não envie o ZIP inteiro como um único arquivo nem crie uma pasta configure-android dentro da raiz. O workflow .github/workflows/android.yml acompanha a correção setup-android@v4; se o arquivo existente já tiver v4, não precisa recriá-lo. A dist/ pode ser reconstruída pelo CI e não é necessária para o APK. Preserve outros arquivos do repositório e a configuração Pages existente.

Depois de fazer commit, abra Actions → CONFIGURE Android (bancada). Aguarde o build e baixe o artifact CONFIGURE-Android-bancada; extraia app-debug.apk. O GitHub pode gerar uma nova chave debug a cada compilação, então pode ser necessário desinstalar a versão anterior (apaga dados locais). Não use uma chave debug para distribuição.

## Teste físico

1. Mantenha a ONT autorizada, resetada, sem conexão à rede de clientes, conecte o Android ao Wi-Fi de fábrica e mantenha a conexão mesmo sem Internet.
2. CONFIGURE → Nova configuração → VSOL 2802 → informe PPPoE, VLAN, SSID base e senha Wi-Fi de teste.
3. Revise e confirme conexão. Pressione **Configurar ONT**, não o roteiro manual nem Verificar disponibilidade.
4. Informe a credencial administrativa atual e nova senha de teste. Confirme explicitamente a autorização para gravar. Pressione **Configurar ONT (experimental)**.
5. Quando a tela integrada mostrar o captcha, digite somente o código e toque **Enviar código e continuar**. Após a troca de senha, a ONT exige novo login/captcha. O app tenta preencher e enviar os formulários, usando os handlers do firmware. Não preencha os outros campos manualmente.
6. Em caso de perda de conexão depois de LAN, reconecte o Wi-Fi pelo Android, volte ao CONFIGURE e pressione **Já reconectei — testar novo IP**. Se a conexão for perdida em outra etapa, a execução para com estado desconhecido. Não reinicie a automação nem resete o equipamento sem verificar o estado atual.
7. Em caso de pausa/erro, pressione **Encerrar e salvar relatório** e copie o relatório sem credenciais ou envie ao desenvolvedor o nome da etapa e código entre colchetes.

## Motor e limites
- Login e troca de senha: o aplicativo usa inputs visíveis mapeados e clica no controle original após preencher; o firmware cuida da codificação. Captcha permanece humano; nova autenticação confirma a troca quando o caminho de retorno coincide com o registrado.
- WAN: tenta criar conexão nova apenas; usa formulário original com campos conhecidos e requer leitura posterior com usuário, VLAN e PPPoE na mesma linha. Não exclui WAN antiga, não faz tentativa de adivinhar codificação.
- Wi-Fi: tenta 2.4 GHz e 5 GHz somente se a página já estiver com o índice correto. A seleção de banda não está validada; para se não corresponder. Exige domínio regulatório reconhecido, não muda região nem DFS. Segurança exige leitura posterior, podendo parar com senha mascarada.
- LAN: .254, máscara /24, pool .33–.253 intencionalmente exclui o roteador, diferente do fim .254 observado. Após a alteração, exige reconexão e novo login antes de confirmar a LAN.
- Salvar padrão/reiniciar e validação após reboot: bloqueados; caminho completo do formulário ainda não mapeado. Não habilita gerenciamento remoto, não exclui WAN de fábrica e não restaura configurações.
- Uma resposta HTTP, clique em botão ou redirecionamento de WAN não prova persistência. A tela distingue etapas confirmadas de estados desconhecidos. Não repete POST automaticamente; relatórios incompletos não significam que nenhuma alteração ocorreu.
- Seletores exatos, ações, valores e caminho de retorno dependem do firmware; um formulário incompatível interrompe a sequência. O motor não foi testado na ONT física nesta versão. Não há promessa de automação ponta a ponta.
- UIs isoladas: WebView da ONT não expõe ponte nativa e permite somente o IP selecionado. Wi-Fi explicitamente escolhido, HTTP local sem criptografia; usar rede de bancada. Dados ficam em memória, não em histórico, intents ou logs. Process death perde a execução e exige verificar o estado; não há retomada automática. 
- A região, canais e largura devem respeitar configuração regulamentar local; use apenas bancada autorizada. 

## Compilar em computador
Node 22+, JDK 17, Gradle 8.9, SDK Android 35, Build Tools 35.0.0:
```sh
npm ci
npm run android:prepare
gradle -p android :app:assembleDebug
```
Para testes: npx playwright install chromium; npm test. A interface PWA não possui acesso ao motor nativo.
