# CONFIGURE 0.4.2-lab — resultados
- Na ONT real com 0.4.0: login de fábrica, troca de senha e login com nova senha confirmados pelo técnico; relatório estrutural retornou nomes reais dos campos. WAN interrompida antes de envio em button_wan; demais etapas pendentes. Não é necessário repetir reset para este estado.
- Na ONT real com 0.4.1: login com senha atual em retomada confirmado; WAN interrompida por hidden_action antes de clicar.
- Na 0.4.2: validação de action após o clique do firmware e antes do envio; fixtures confirmam que action inicial diferente pode ser legítimo, ação de exclusão e VLAN incorreta são bloqueadas.
- Corrigidos seletores pelos nomes observados (applyWan, rmWan, save, apply, set, l_web, w_web, w_web_port); seleção de banda condicional; verificação WAN por leitura da opção criada quando identificável e retomada sem troca de senha.
- TypeScript, Vite, assets Android: OK.
- 18 testes Node de fixtures/estrutura: OK, incluindo regressão com applyWan e rmWan concorrentes, nomes reais remotos e save WLAN.
- Smoke test completo e compilação Java/APK ainda dependem do GitHub Actions; SDK, Gradle e Chromium efetivo não presentes no ambiente local.
- Nenhum POST executado no equipamento pela 0.4.2. A WAN original não será excluída sem evidência da identidade. As demais etapas precisam passar no equipamento real.
