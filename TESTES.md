# CONFIGURE 0.6.3-lab — resultados
- 0.6.2 retomou WAN corretamente no equipamento físico, mas WLAN 5 GHz falhou em regulatory_domain.
- TypeScript/Vite/assets e 64 testes simulados passaram. Testes WLAN 323H incluem valor interno hipotético diferente de 14, seletor Global, preservação de valores, canal e DFS, rejeição de formulário ambíguo e alteração durante preparação, isolamento de MAXPRINT.
- Workflow inclui auditoria SHA-256, ainda não executada no GitHub; APK e teste de WLAN físico pendentes. JSON r2 preservado, versionCode 23.

# CONFIGURE 0.6.2-lab — resultados
- Evidência física 0.6.1: WAN criada, com serviço VOIP_INTERNET e nome VOICE_INTERNET; erro ocorreu somente na confirmação. TR069 preservada.
- Vite/TypeScript e 62 testes simulados passaram. Inclui seleção de WAN pela nomenclatura observada, verificação do serviço real, bloqueio de criação duplicada, rejeição de candidatos ambíguos e TR069 combinado.
- APK/ensaio físico da retomada pendentes. Reutilizar JSON r2, assinatura permanente e Secrets existentes; versionCode 22.

# CONFIGURE 0.6.1-lab — resultados
- Base 0.6.0 com serviço VOIP_INTERNET exclusivo da 323H, por rótulo real do seletor. Revisão JSON 2 com política de canal preservado. Nenhuma remoção automática de WAN neste modelo.
- TypeScript/Vite/assets e 60 testes simulados passaram, incluindo seleção sem valor numérico fixo, ausência/ambiguidade, edição e leitura do serviço.
- Compilação Android e teste físico pendentes. Sem teste de SIP, sem confirmação de que os nomes internos dos controles são idênticos em todos os firmwares.
- Mesma chave, applicationId e secrets; versionCode incrementado para 21.

# CONFIGURE 0.6.0-lab — resultados
- VSOL 2802 (0.5.0) e MAXPRINT (0.5.6) validadas pelo técnico; 323H pendente.
- TypeScript, Vite, assets Android e 58 testes de estrutura/fixtures passaram: modos WAN-only, edição existente e leitura, seleção ambígua, revisão de perfil, rollback, ponte nativa para seleção de arquivo, regras de escopo.
- Smoke Chromium tentado mas o executável do ambiente está incompleto; GitHub Actions deverá executá-lo. SDK/Gradle e ONTs físicos não estão disponíveis localmente. A versão 0.6.0, especialmente edição de WAN, importação nativa, assinatura e finalização automática, exige compilação e teste de bancada.
- Nenhuma chave privada é incluída. Configurar os Secrets antes do primeiro build. O arquivo de exemplo não corrige a 323H; testa apenas importação.

# CONFIGURE 0.5.6-lab — resultados
- Teste físico 0.5.5: login e WAN PPPoE/VLAN concluídos; WLAN 5 GHz sem envio por field_regDomain. Log mostra regdomain_demo; print anterior confirma rótulo (14) Global.
- TypeScript, Vite, assets Android e 51 testes de estrutura/fixtures passaram. Novas fixtures: ambas as bandas MAXPRINT com seletor Global, preservação de canal/DFS, rejeição de região ambígua ou desconhecida e de alteração inesperada, separação do perfil VSOL.
- APK/Chromium e teste físico da 0.5.6 pendentes; valor real do seletor e resposta do firmware ainda não capturados. Sem garantia de sucesso da rodada completa.

# CONFIGURE 0.5.5-lab — resultados
- Técnico confirma que a WAN exibida na MAXPRINT foi criada pelo CONFIGURE, não é de fábrica. Retomada com senha de fábrica sem regravação WAN, opção explícita; guarda contra duplicação da conexão selecionada.
- TypeScript, Vite, assets Android e 46 testes de estrutura/fixtures passaram. Incluem rótulo Aplicar, seleção de WAN existente, proteção contra duplicação, retomada antecipada restrita à MAXPRINT e botão Submeter com autorização prévia.
- Senha PPPoE mascarada não é validada pela leitura. APK, Chromium e teste físico pendentes; usar GitHub Actions.

# CONFIGURE 0.5.4-lab — resultados
- MAXPRINT 0.5.3 (teste físico relatado): login e mapeamento estrutural OK; WAN interrompida em button_wan antes do envio. Demais etapas não executadas.
- TypeScript, Vite, assets e 42 testes simulados passaram. Novas fixtures: botão sem nome, nome alternativo, ambiguidade, controle de exclusão, ação/destino incorretos e diagnóstico sem valores sensíveis.
- O HTML real do botão WAN, a ação após clicar e todo o fluxo físico MAXPRINT continuam pendentes de confirmação. Sem alteração especulativa dos outros formulários. Compilação Android e smoke Chromium via GitHub Actions.

# CONFIGURE 0.5.3-lab — resultados
- TypeScript, Vite, assets Android e 38 testes simulados: OK.
- Encerramento MAXPRINT somente após resposta ao salvamento e novo login confirmado, sem reconexão pós-salvamento; resultado Concluída no relatório/histórico para fluxo completo. Sem resposta: interrupção.
- Teste físico e compilação APK ainda pendentes. As validações VSOL foram mantidas.

# CONFIGURE 0.5.2-lab — resultados
- TypeScript, Vite, assets Android e 37 testes simulados de estrutura/fixtures passaram.
- Novas fixtures MAXPRINT: identificação por rótulos e conta bloqueada na página Gestão; rejeição de destino externo, usuário incorreto, campos ambíguos, credencial fora da política; bloqueio de envio duplicado; prova de sessão WAN; sequência de troca final e bloqueio de salvamento antes da autenticação.
- Não houve teste físico ou compilação Java/APK local. GitHub Actions e teste do técnico necessários. A captura confirma GET /mgm_usr_user.asp, mas o POST e o retorno ainda não foram observados.

# CONFIGURE 0.5.1-lab — resultados
- Teste físico informado pelo técnico: fluxo completo 0.5.0 na VSOL V2802DAC funcionou perfeitamente.
- 0.5.1: TypeScript, Vite, assets Android e 32 testes automatizados de estrutura/fixtures passaram.
- Novos testes: origem MAXPRINT, bloqueio de outros hosts, catálogo migrado sem excluir modelos extras, roteamento de fábrica e retomada, separação de credenciais e ausência de FLAG_SECURE.
- APK nativo e smoke Chromium ainda dependem do GitHub Actions. VSOL 323H e MAXPRINT 1200GM FXS ainda requerem teste físico. O IP e credencial de fábrica da 323H foram assumidos iguais à 2802; confirmar antes da gravação.

# CONFIGURE 0.5.0-lab — resultados
- TypeScript, Vite, assets Android, 28 testes Node: OK.
- Novo teste do desafio visível, rejeição de desafio oculto/código inválido, ordem 5 GHz antes de LAN/2.4 GHz, armazenamento cifrado e rolagem.
- Compilação do APK e smoke Chromium dependem do GitHub Actions. Teste físico da sequência, OCR e retomada ainda pendente.
- Relatório físico da 0.4.7: leituras core e opcionais confirmadas após salvar; não comprova reinício nem configuração de futuros resets.

## Histórico anterior
- Na ONT real com 0.4.0: login de fábrica, troca de senha e login com nova senha confirmados pelo técnico; relatório estrutural retornou nomes reais dos campos. WAN interrompida antes de envio em button_wan; demais etapas pendentes. Não é necessário repetir reset para este estado.
- Na ONT real com 0.4.1: login com senha atual em retomada confirmado; WAN interrompida por hidden_action antes de clicar.
- Na ONT real com 0.4.2: WAN gravada e confirmada por leitura; Wi-Fi 2.4 GHz interrompido por band_selection antes de envio.
- Na ONT real com 0.4.3: retomada WAN confirmada, mas a query direta em WLAN retornou índice 0 em vez de 1.
- Captura real do técnico: menu 2.4G usa GET /boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx=1, 302 para /wlbasic.asp e 200.
- Na 0.4.4: navegador Android usa esse seletor antes de todas as etapas WLAN. Testes simulados confirmam bloqueio de índice e Band2G5GSupport incompatíveis; segurança só abre após confirmação da página básica. Retomada WAN mantida. O uso do seletor pelo próprio APK ainda requer teste físico.
- Na ONT real com 0.4.4: WAN, Wi-Fi 2.4/5 GHz, segurança, LAN/DHCP e reconexão confirmados; HTTP remoto falhou na leitura posterior, demais etapas opcionais pendentes.
- Na 0.4.5: retomada no novo IP com leitura de todo o núcleo e auditoria HTTP.
- Na 0.4.6: ordem corrigida conforme procedimento relatado pelo técnico. Firewall baixo é previamente conferido ou gravado e confirmado por GET. HTTP só é consultado para configuração depois disso, com autorização de bancada e no máximo um envio se necessário. Salvamento bloqueado se as duas etapas não forem confirmadas. Sem solicitação de bancada, a retomada apenas audita HTTP e bloqueia salvamento se WAN HTTP estiver ligado.
- Na ONT real com 0.4.6: firewall e HTTP remoto confirmados, salvamento interrompido antes de enviar (save_path_unknown).
- Na 0.4.7: captura GET /mgm_config_file.asp HTTP 200 e botão Salvar atual como padrão. A página é aberta diretamente. Fixtures exigem autorização, página e formulário corretos, token e botão adequado; rejeitam upload/restauração, alteração de destino e envio duplicado. Leitura após reconexão não prova isoladamente a gravação do padrão futuro.
- Na 0.4.2: validação de action após o clique do firmware e antes do envio; fixtures confirmam que action inicial diferente pode ser legítimo, ação de exclusão e VLAN incorreta são bloqueadas.
- Corrigidos seletores pelos nomes observados (applyWan, rmWan, save, apply, set, l_web, w_web, w_web_port); seleção de banda condicional; verificação WAN por leitura da opção criada quando identificável e retomada sem troca de senha.
- TypeScript, Vite, assets Android: OK.
- 26 testes Node de fixtures/estrutura: OK, incluindo regressão com applyWan e rmWan concorrentes, nomes reais remotos e save WLAN.
- Smoke test completo e compilação Java/APK ainda dependem do GitHub Actions; SDK, Gradle e Chromium efetivo não presentes no ambiente local.
- Nenhum POST executado no equipamento pela 0.4.7. A WAN original não será excluída sem evidência da identidade. As demais etapas precisam passar no equipamento real.
