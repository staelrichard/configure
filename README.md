# CONFIGURE · Android / ONU-ONT · v0.2.1-lab

Versão experimental destinada a testes em uma ONT de bancada autorizada. Perfil VSOL V2802DAC HW V4.2G, firmware de referência V3.2.00-250212. A comunicação nativa implementa somente GET de conectividade e abertura de páginas conhecidas no navegador Android. Não automatiza autenticação, envio PPPoE, WLAN, LAN, alterações de senha, reinício nem gravação de padrões. O roteiro manual permite usar os parâmetros revisados na interface original da ONT; confirmações do técnico não são validação automática.

## Compilar o APK

### GitHub Actions
1. Extraia o ZIP e envie o conteúdo da pasta configure-android, inclusive .github, para um repositório GitHub **privado** dedicado.
2. Na aba Actions, escolha CONFIGURE Android (bancada), depois Run workflow. O fluxo também inicia em push ao branch main.
3. Após sucesso, baixe o artifact CONFIGURE-Android-bancada e extraia app-debug.apk.
4. Abra o APK no Android e autorize instalação pelo aplicativo que o abriu, se necessário. APK debug é somente para bancada; não é lançamento assinado para distribuição.

### Computador com SDK Android
Requisitos: Node 22+, JDK 17, Gradle 8.9, SDK Android 35 e Build Tools 35.0.0. Configure ANDROID_HOME (ou android/local.properties com sdk.dir).
```sh
npm ci
npm run android:prepare
gradle -p android :app:assembleDebug
```
APK: android/app/build/outputs/apk/debug/app-debug.apk. Para abrir o projeto no Android Studio, importe a pasta android depois de executar android:prepare.

## Teste físico
1. Na ONT VSOL autorizada e resetada, conecte o celular ao Wi-Fi de fábrica. Se o Android informar que a rede não tem Internet, mantenha a conexão. Não faça reset adicional.
2. Abra CONFIGURE > Teste Android > selecione 192.168.1.1 > confirme a autorização > Testar conexão. Um status HTTP não comprova autenticação nem modelo.
3. Use Login manual para abrir a interface. Digite a credencial e o código de verificação localmente. Não envie segredos para o chat.
4. Na tela Nova configuração, escolha VSOL 2802, preencha os parâmetros autorizados, revise e selecione Iniciar configuração guiada. Siga a interface da ONT em cada etapa e marque apenas o que conferiu.
5. Após alteração do Wi-Fi ou LAN, reconecte e confirme acesso em 192.168.200.254. O pool DHCP sugerido termina em .253 para excluir o IP do roteador .254; confira se isso atende ao plano da instalação.
6. Confirme Internet, WAN, SSIDs e persistência depois de um reinício autorizado. O histórico guarda apenas o modelo, horário e confirmações de etapa, sem credenciais.

## O que falta para automação
Mapeamento recuperado: login /boaform/admin/formLogin; troca de senha /boaform/admin/formLogPassCheck; WAN /boaform/admin/formEthernet; WLAN /boaform/admin/formWlanSetup e /boaform/admin/formWlEncrypt; LAN /boaform/formDhcpServer; firewall /boaform/admin/formFirewall; remoto /boaform/formSAC. Esses caminhos são documentação, não endpoints invocados pelo aplicativo. Ainda faltam capturas completas sanitizadas de campos, respostas, sessão, tokens, seleção e leitura pós-aplicação. Não use credenciais reais em capturas. O adaptador automático deve permanecer bloqueado até validação individual em bancada. Gerenciamento remoto e gravação como padrão não são habilitados automaticamente.

## Versão web e testes
```sh
npm ci
npm run dev
npm run android:prepare
npx playwright install chromium
npm test
```
Versão estática em dist/; o PWA não possui transporte nativo. Não use um backend público como proxy para a ONT. O código mantém senhas somente na memória do formulário, não as registra no IndexedDB nem no histórico. O navegador externo pode ter políticas próprias de armazenamento de sessão/senhas. A conexão administrativa HTTP não é criptografada; utilize exclusivamente rede local de bancada confiável.
