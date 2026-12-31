# CONFIGURE 0.4.0-lab — resultados
- TypeScript: OK. Vite e geração de assets Android: OK.
- 15 testes Node: OK. Cobrem login/captcha, troca de senha, WAN, validação de banda/região e DHCP, diagnóstico sem credenciais, seleção da WAN original, salvamento protegido, gerenciamento HTTP condicionado, verificação da versão da ponte e testes estruturais anteriores.
- Smoke test atualizado para botão sempre visível, PWA impedida de automatizar e ponte simulada confirmando 0.4.0. Ambiente local sem binário Chromium; este teste não foi executado e será executado pelo CI.
- Gradle e SDK ausentes; compilação Java/APK pendente no CI.
- ONT física: nenhum POST efetuado nesta sessão. A 0.3.0 não ofereceu ao técnico o botão de automação. A causa exata não foi reproduzida: a condição de renderização e a ausência de diagnóstico foram corrigidas. O motor completo permanece experimental.
