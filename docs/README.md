# Configurador ONU/ONT · v0.1.0

Primeira entrega: estrutura PWA e interface de preparação (etapas 1 e 2 do projeto). Não é um configurador operacional nesta versão. Não há comunicação real com ONU/ONT, provisionamento de OLT, backend, endpoints inventados, autenticação no equipamento ou envio de parâmetros.

## Executar localmente

Requisitos: Node.js 22+ e npm.

```bash
npm ci
npm run dev
```

Abra o endereço indicado pelo Vite. Para testar a versão de produção e o Service Worker:

```bash
npm run build
npm run preview
```

O modo de desenvolvimento não registra Service Worker para evitar cache de arquivos em edição. Não abra index.html diretamente por file://.

## Publicar e instalar

A pasta **dist/** contém a versão pronta para hospedagem estática HTTPS. O código é independente do domínio e utiliza caminhos relativos.

1. Crie um repositório dedicado no GitHub (não reutilize repositórios de outros aplicativos).
2. Selecione o conteúdo de dist/ (não a pasta exterior), incluindo assets/, icons/, index.html, manifest.webmanifest e sw.js, e coloque na raiz de um branch dedicado à publicação, por exemplo gh-pages.
3. Adicione um arquivo vazio .nojekyll na raiz (já incluído no pacote).
4. Nas configurações do repositório, Pages → Deploy from a branch → gh-pages / (root). Habilite HTTPS. A conta e as permissões do GitHub podem limitar a disponibilidade de Pages.
5. Abra o endereço publicado no Chrome do Android enquanto houver internet. Aguarde a primeira carga e a instalação do Service Worker. Use o menu do Chrome para instalar/adicionar à tela inicial.
6. Depois da primeira carga completa, a interface pode ser usada offline; a comunicação com ONU continua bloqueada.

Não foi criado ou publicado repositório nesta entrega. Não coloque informações de clientes, credenciais ou capturas administrativas em um repositório público.

## Disponível nesta versão

- Início, Equipamentos, Nova configuração, Histórico, Configurações.
- Layout responsivo, temas claro/escuro/sistema, componentes Lucide.
- Catálogo extensível em IndexedDB, seleção por fabricante e modelo; VSOL 2802 é identificação comercial provisória.
- Formulário de intenção PPPoE, VLAN, SSID e senha Wi-Fi; validações genéricas, não declaração de suporte da variante. Outros parâmetros (LAN/DHCP, 5 GHz, bridge, prioridade, segurança, reinício e senha administrativa) aguardam confirmação.
- Revisão local com relatório bloqueado e nenhuma requisição ao equipamento; revisão só registra que a conexão foi declarada manualmente.
- Persistência de configurações não sensíveis, registros e catálogo. Segredos e dados do formulário ficam apenas em memória; são descartados ao sair da tela ou registrar a revisão. Não há cofre de senhas nem criptografia de IndexedDB. Não insira segredos em observações do catálogo.
- Limpeza de histórico exige confirmação. O histórico atual representa revisões, não configurações realizadas.
- Manifest, ícones PNG, Service Worker de cache da interface. Sem CDN ou chamadas externas em tempo de execução.
- Gestão de credenciais administrativas, edição executável de procedimentos e autenticação da área administrativa ficam bloqueadas até a fase de integração e definição de segurança.

## Organização

```
src/
  adapters/               Registro de adaptadores independentes
    vsol/2802/index.ts    Contrato explicitamente indisponível
  components/             Componentes de interface
  database/               IndexedDB e persistência
  pages/                  Telas e fluxo
  services/preflight.ts   Revisão estritamente local
  types/                  Contratos tipados
  utils/                  Validações de formulário
public/                   Manifest e ícones
scripts/sw-build.mjs      Gera Service Worker com cache versionado
tests/                    Teste de fluxo em Chromium
dist/                     Saída de produção pronta para publicar
```

React + TypeScript + Vite + Lucide. CSS próprio em vez de Tailwind para evitar dependências extras. Playwright é apenas de desenvolvimento/teste.

## Próxima etapa — análise em equipamento autorizado

1. Confirmar foto da etiqueta (oculte MAC, serial, senhas e QR codes), fabricante, modelo completo e variante. Firmware pode auxiliar o diagnóstico de diferenças, mas não será chave de seleção.
2. Informar endereço administrativo e protocolo (HTTP/HTTPS), sem enviar senha.
3. Em equipamento de laboratório autorizado, acessar a interface administrativa em um navegador e mapear telas de login, WAN, WLAN, LAN/DHCP, administração, salvar e reiniciar. Confirmar quais funções a variante realmente expõe.
4. Em ambiente de teste, observar as requisições e respostas reais no DevTools → Network. Use credenciais de teste; não compartilhe um HAR bruto. Retire Authorization, Cookie, Set-Cookie, tokens, senhas, usuário PPPoE real, MAC e serial. Preserve nomes de campos, métodos, caminhos, estrutura das respostas, status e redirecionamentos. Não inventar endpoints.
5. Primeiro testar leitura/autenticação sem alterar equipamento e verificar CORS, permissão de rede local, cookies, TLS e redirecionamentos no Chrome Android real.
6. Se compatível, implementar adaptador isolado. Caso contrário, projetar um auxiliar Android local, com autorização explícita e interface de transporte restrita a dispositivos permitidos. Nada de backend público intermediando endereços privados.
7. Executar testes físicos um parâmetro por vez, com configuração de teste e estratégia de recuperação. Prever interrupção, confirmação antes de reinício/modificações destrutivas, perda de conexão ao trocar SSID/IP, reconexão e validação posterior. Resultado desconhecido se não houver evidência de leitura pós-aplicação.

### Limites de rede local

A instalação PWA não elimina políticas do navegador. A documentação atual do Chrome informa que acesso à rede privada pode exigir permissão de Local Network Access em contexto seguro; a permissão pode flexibilizar certos bloqueios de conteúdo misto, mas não elimina CORS. A ONU pode não permitir leitura de respostas de uma origem diferente, e autenticação/cookies/certificados podem impedir automação. Não usar no-cors como prova de sucesso, não desativar segurança do navegador e não contornar autenticação.

- Chrome: https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access?hl=pt-BR
- Chrome: https://developer.chrome.com/blog/local-network-access?hl=pt-br

## Testes

```bash
npm run build
npx playwright install chromium
npm test
```

Para usar Chromium previamente instalado, defina CHROMIUM_PATH com caminho para o binário. Os testes usam somente dados fictícios, em servidor local. Não testam equipamento físico nem instalação efetiva em Android.
