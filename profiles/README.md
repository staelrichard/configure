# Atualizações de modelo
Ajustes → Atualizações de modelos → Importar atualização JSON.
Cada arquivo tem cinco chaves: schema=1, model (vsol-2802, vsol-323h, maxprint-1200gm-fxs), revision (inteiro crescente), wifiPolicy (vsol-original ou global-selector-preserve) e wanPolicy (named-apply, unique-apply ou voip-internet exclusivo da 323H).
Os presets correspondem exclusivamente às rotinas já incorporadas ao motor. Não carregam JavaScript, credenciais, destinos, regras de acesso remoto ou etapas arbitrárias. Os dois modelos validados mantêm os presets originais na revisão 1. Uma mudança de motor, novos formulários ou uma nova sequência ainda exigirá APK. Use somente arquivos recebidos da equipe técnica, pois o formato inicial não possui assinatura criptográfica. Restaurar perfil original em Ajustes é possível.

## 0.6.1 — VSOL 323H (HG323DAC)
HW V5.2 / FW V2.3.00-230609, observado em bancada. O arquivo VSOL_323H_r2.json exige motor 0.6.1 ou posterior. O preset voip-internet é exclusivo da 323H: resolve o rótulo VOIP_INTERNET na lista real de serviço, preserva WAN TR069 e bloqueia exclusão automática neste modelo. Também usa a política de Wi-Fi que preserva domínio e canal existentes, como MAXPRINT. O perfil original da 0.6.1 já traz essas mesmas políticas; importar r2 registra a revisão isoladamente. Não é atualização do firmware da ONT nem valida telefonia SIP.
