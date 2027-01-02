# Assinatura permanente do CONFIGURE 0.6.0
O APK anterior era assinado com a chave debug temporária de cada runner. Android exige o mesmo ID e certificado para atualização. A versão 0.6.0 mantém br.com.staelrichard.configure; a primeira instalação assinada com a nova chave poderá exigir desinstalar a antiga, apagando dados locais. Depois, use sempre a mesma chave, nunca gere outra a cada build.

## Configurar uma única vez, antes de enviar a versão
1. Em um terminal do seu computador com Java JDK instalado, fora do repositório, execute:
   ```sh
   keytool -genkeypair -v -keystore configure-signing.p12 -storetype PKCS12 -alias configure -keyalg RSA -keysize 3072 -validity 10000
   ```
   Escolha uma senha forte, guarde-a em local seguro e preencha os dados solicitados. O arquivo PKCS12 e sua senha são privados. Faça backup seguro e restrito.
2. Gere a representação Base64 para o Secret, sem publicar o arquivo. Linux/macOS:
   ```sh
   base64 < configure-signing.p12 | tr -d '\n' > configure-signing.b64
   ```
   Windows PowerShell:
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD/configure-signing.p12")) | Set-Content -NoNewline configure-signing.b64
   ```
3. No GitHub, repositório staelrichard/configure → Settings → Secrets and variables → Actions → New repository secret:
   - CONFIGURE_KEYSTORE_B64: conteúdo integral de configure-signing.b64.
   - CONFIGURE_STORE_PASSWORD: a senha escolhida.
   Não envie estes dados para o chat, commits, issues, GitHub Pages ou artefatos. Apague a cópia Base64 após inserir o Secret; mantenha o backup seguro do .p12.
4. Envie as pastas e arquivos do pacote (incluindo .github/workflows/android.yml). O workflow para se os Secrets faltarem, em vez de criar outro APK incompatível.
5. Actions → CONFIGURE Android (bancada) → artefato CONFIGURE-Android-bancada → app-debug.apk.
6. Instale a primeira versão assinada. Se Android informar conflito com versão antiga, não há migração automática da chave antiga: registre o que precisar antes de desinstalar.
7. As próximas versões devem manter a mesma chave e incrementar versionCode. O APK ainda é debug para testes; versão final de distribuição precisa revisão de segurança e build release com a mesma chave.

## Verificação incorporada à versão 0.6.3
Atualize também o arquivo oculto .github/workflows/android.yml. A etapa Verificar assinatura do APK imprime somente SHA-256 do certificado público e interrompe se o APK não corresponder à chave dos Secrets. Compare a impressão com o certificado da chave privada local (keytool -list -v -keystore ~/.configure-signing/configure-signing.p12 -alias configure) e com o APK anteriormente instalado (apksigner verify --print-certs APK). Não compartilhe senhas ou chave. A confirmação do build novo não comprova compatibilidade com APK antigo de assinatura diferente.
