import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
test('Fluxo móvel, persistência sem senhas, catálogo, tema e uso offline',async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'ignore'})
 let browser
 try{
  for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:4179')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']})
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  const page=await context.newPage(),errors=[],external=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4179/'))external.push(r.url())})
  await page.goto('http://127.0.0.1:4179/');await page.getByRole('heading',{name:'Painel de configuração'}).waitFor()
  await page.screenshot({path:'/tmp/onu-mobile.png'})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),393)
  await page.getByRole('button',{name:'Nova Configuração',exact:true}).click()
  await page.getByRole('button',{name:'Continuar'}).click()
  await page.getByLabel('Usuário PPPoE').fill('cliente-teste');await page.getByLabel('Senha PPPoE',{exact:true}).fill('segredo-pppoe')
  await page.getByLabel('ID da VLAN').fill('4095');await page.getByLabel('Nome da rede (SSID)').fill('Rede teste');await page.getByLabel('Senha Wi-Fi',{exact:true}).fill('segredo-wifi')
  await page.getByRole('button',{name:'Revisar'}).click();await page.getByText('Informe uma VLAN inteira entre 1 e 4094.').waitFor()
  await page.getByLabel('ID da VLAN').fill('100');await page.getByRole('button',{name:'Revisar'}).click()
  assert.equal(await page.getByRole('button',{name:'Verificar disponibilidade'}).isDisabled(),true)
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Configurar ONT — automação'}).click()
  await page.getByText('Motor Android indisponível').waitFor()
  assert.equal(await page.getByRole('button',{name:'Configurar ONT (experimental)'}).isDisabled(),true)
  await page.getByRole('button',{name:'Voltar',exact:true}).click()
  await page.evaluate(()=>{window.ConfigureNative={onmessage:null,postMessage(raw){const r=JSON.parse(raw);if(r.type==='hello')queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,kind:'hello',version:'0.5.6-lab',automation:true,transport:'web-message'})}))}}})
  await page.getByRole('button',{name:'Configurar ONT — automação'}).click()
  await page.getByText('Motor Android 0.5.6 disponível').waitFor()
  await page.getByRole('button',{name:'Voltar',exact:true}).click()
  await page.evaluate(()=>{delete window.ConfigureNative})
  await page.getByRole('button',{name:'Verificar disponibilidade'}).click()
  await page.getByRole('heading',{name:'Configuração não executada'}).waitFor()
  await page.getByText('Nenhuma configuração foi enviada à ONU.').waitFor()
  await page.getByRole('button',{name:'Voltar ao início'}).click()
  await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('button',{name:'Histórico'}).click()
  await page.getByText('VSOL 2802').waitFor()
  const raw=await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('onu-configurator-local');req.onsuccess=()=>{const r=req.result.transaction('local').objectStore('local').get('data');r.onsuccess=()=>{resolve(JSON.stringify(r.result));req.result.close()};r.onerror=reject};req.onerror=reject}))
  for(const secret of ['segredo-pppoe','segredo-wifi','cliente-teste','Rede teste'])assert.equal(raw.includes(secret),false)
  await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('button',{name:'Modelos'}).click()
  await page.getByRole('button',{name:'Cadastrar modelo'}).click();await page.getByLabel('Fabricante',{exact:true}).fill('Teste');await page.getByLabel('Modelo',{exact:true}).fill('ABC')
  await page.getByRole('button',{name:'Salvar modelo'}).click();await page.getByRole('heading',{name:'ABC'}).waitFor()
  await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('button',{name:'Ajustes'}).click()
  await page.getByRole('button',{name:'Claro',exact:true}).click()
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light')
  await page.getByLabel('VLAN padrão (opcional)').fill('123');await page.getByRole('button',{name:'Salvar padrões'}).click();await page.getByText('Preferências salvas.').waitFor()
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await context.setOffline(true);await page.reload();await page.getByRole('heading',{name:'Painel de configuração'}).waitFor();await page.getByText('Navegador offline',{exact:false}).waitFor()
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'light')
  await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('button',{name:'Modelos'}).click();await page.getByRole('heading',{name:'ABC'}).waitFor()
  await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('button',{name:'Histórico'}).click();await page.getByText('VSOL 2802').waitFor()
  await page.getByRole('button',{name:'Limpar histórico'}).click();await page.getByRole('button',{name:'Cancelar'}).click();await page.getByText('VSOL 2802').waitFor()
  await page.getByRole('button',{name:'Limpar histórico'}).click();await page.getByRole('button',{name:'Apagar registros'}).click();await page.getByRole('heading',{name:'Nenhum registro'}).waitFor()
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  await context.close()
  const desktop=await browser.newPage({viewport:{width:1440,height:900}});await desktop.goto('http://127.0.0.1:4179/');await desktop.getByRole('heading',{name:'Painel de configuração'}).waitFor();await desktop.screenshot({path:'/tmp/onu-desktop.png'});assert.equal(await desktop.evaluate(()=>document.documentElement.scrollWidth),1440)
 }finally{await browser?.close();server.kill();await once(server,'exit').catch(()=>{})}
})
