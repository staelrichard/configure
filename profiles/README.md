# Atualizações de modelo
Ajustes → Atualizações de modelos → Importar atualização JSON.
O exemplo r2 mantém os parâmetros originais da 323H; serve para testar a importação, não é uma correção de firmware nem comprovação de compatibilidade.
Cada arquivo tem cinco chaves: schema=1, model (vsol-2802, vsol-323h, maxprint-1200gm-fxs), revision (inteiro crescente), wifiPolicy (vsol-original ou global-selector-preserve) e wanPolicy (named-apply ou unique-apply).
Os presets correspondem exclusivamente às rotinas já incorporadas ao motor. Não carregam JavaScript, credenciais, destinos, regras de acesso remoto ou etapas arbitrárias. Os dois modelos validados mantêm os presets originais na revisão 1. Uma mudança de motor, novos formulários ou uma nova sequência ainda exigirá APK. Use somente arquivos recebidos da equipe técnica, pois o formato inicial não possui assinatura criptográfica. Restaurar perfil original em Ajustes é possível.
