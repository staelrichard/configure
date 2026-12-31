# CONFIGURE 0.3.0-lab — verificação

- TypeScript e build Vite / assets Android: OK.
- Testes Node do motor de formulários com fixtures fictícias: login/captcha, bloqueio de origem, endpoint, token/campo oculto, troca de senha, seleção de banda/região, DHCP, WAN sem exclusão.
- Testes estruturais: perfil, ponte simulada, CSP e roteiro manual.
- Chromium local indisponível (binário ausente); smoke test de interface será executado pelo workflow.
- Gradle/SDK ausentes no ambiente local; APK e Activity Java ainda precisam compilar no GitHub.
- Teste físico 0.3.0 não realizado. Em 0.2.1 o técnico confirmou GET 302 e abertura do login, não a execução automatizada.
- Persistência após reinício e salvar padrão, remoção de WAN original e gerenciamento remoto: não implementados.
