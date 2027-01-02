import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
const script=await readFile('android/app/src/main/automation/vsol.js','utf8')
function fixture(endpoint,fields,button='Entrar',hostname='192.168.1.1'){
 let clicks=0, commits=0
 const queue=[]; const window={}; const listeners=new Map();
 class HTMLFormElement{submit(){commits++}}
 const list=Object.entries(fields).map(([name,value])=>({name,value:typeof value==='object'?value.value:value,type:typeof value==='object'?value.type:'text',tagName:'INPUT',disabled:false,getClientRects:()=>[{}],dispatchEvent(){},focus(){}}))
 const btn={name:'submit',type:'submit',value:button,tagName:'INPUT',getClientRects:()=>[{}],click(){clicks++}}
 list.push(btn)
 const form=Object.assign(new HTMLFormElement(),{elements:list,getAttribute:k=>k==='action'?endpoint:k==='method'?'post':null})
 const context={URL,location:{hostname,protocol:'http:',port:'',origin:'http://'+hostname,href:'http://'+hostname+'/admin/login.asp'},document:{forms:[form],addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:(n,f)=>{if(listeners.get(n)===f)listeners.delete(n)}},window,HTMLFormElement,getComputedStyle:()=>({visibility:'visible'}),Event:class{},setTimeout:f=>queue.push(f)}
 function runResult(step,data){const r=runInNewContext('(()=>{const STEP_ARG='+JSON.stringify(step)+';const DATA_ARG='+JSON.stringify(data)+';return ('+script+');})()',context);while(queue.length)queue.shift()();return r}
 function run(step,data){return runResult(step,data).code}
 function wanHandler(action='sv',change=()=>{}){
  btn.name='applyWan';btn.type='button';btn.click=()=>{clicks++;change();list.find(e=>e.name==='action').value=action;list.find(e=>e.name==='encodePppUserName').value='encoded-user';list.find(e=>e.name==='encodePppPassword').value='encoded-password';form.submit()}
 }
 return {run,runResult,list,form,context,wanHandler,clicks:()=>clicks,commits:()=>commits}
}
const loginFields={username1:'',psd1:{value:'',type:'password'},username:{value:'',type:'hidden'},psd:{value:'',type:'hidden'},verification_code:'',csrftoken:{value:'TEST-TOKEN',type:'hidden'}}
test('Login integrated: only submits after captcha, exact form and token',()=>{
 const f=fixture('/boaform/admin/formLogin',loginFields);const data={admin:'testing',adminPassword:'sample-password'}
 assert.equal(f.run('loginPrepare',data),'captcha');assert.equal(f.clicks(),0)
 assert.equal(f.run('loginSend',data),'captcha_empty');assert.equal(f.clicks(),0)
 f.list.find(x=>x.name==='verification_code').value='ABCD'
 assert.equal(f.run('loginSend',data),'submitted');assert.equal(f.clicks(),1)
})
test('No submission for unknown origin, endpoint, token, or hidden password',()=>{
 const data={admin:'testing',adminPassword:'sample-password'}
 for(const [f,expected] of [
  [fixture('/boaform/admin/formLogin',loginFields,'Entrar','example.com'),'origin'],
  [fixture('/unknown',loginFields),'form_login'],
  [fixture('/boaform/admin/formLogin',{...loginFields,csrftoken:{value:'',type:'hidden'}}),'token'],
  [fixture('/boaform/admin/formLogin',{...loginFields,psd1:{value:'',type:'hidden'}}),'field_psd1']
 ]){assert.equal(f.run('loginSend',data),expected);assert.equal(f.clicks(),0)}
})
test('Password change fills only original visible inputs, never assumes encoding',()=>{
 const f=fixture('/boaform/admin/formLogPassCheck',{oldPasswd:{value:'',type:'password'},newPasswd:{value:'',type:'password'},affirmPasswd:{value:'',type:'password'},csrftoken:'token'},'Aplicar Mudanças')
 assert.equal(f.run('password',{adminPassword:'old-pass',newPassword:'new-pass'}),'submitted')
 assert.equal(f.clicks(),1);assert.equal(f.list.find(e=>e.name==='affirmPasswd').value,'new-pass')
})
test('WLAN wrong index or region stops before submission; no preset guessing',()=>{
 const fields={wlan_idx:{value:'0',type:'hidden'},Band2G5GSupport:{value:'2',type:'hidden'},regDomain:'14',csrftoken:'token'}
 const f=fixture('/boaform/admin/formWlanSetup',fields,'Apply Changes')
 assert.equal(f.run('radioCheck',{band:'1'}),'band_selection_expected_1_actual_0');assert.equal(f.clicks(),0)
 assert.equal(f.run('wifi',{band:'1',ssid:'Rede'}),'band_selection_expected_1_actual_0');assert.equal(f.clicks(),0)
 const g=fixture('/boaform/admin/formWlanSetup',{...fields,regDomain:'99'},'Apply Changes')
 assert.equal(g.run('wifi',{band:'0',ssid:'Rede'}),'regulatory_domain');assert.equal(g.clicks(),0)
})
test('LAN sets pool ending .253, not the router itself',()=>{
 const fields={uIp:'192.168.1.1',uMask:'255.255.255.0',uDhcpType:'1',dhcpRangeStart:'192.168.1.2',dhcpRangeEnd:'192.168.1.254',ipMaskMode:'0',ulTime:'86400',ipv4landnsmode:'2',csrftoken:'test'}
 const f=fixture('/boaform/formDhcpServer',fields,'Apply Changes')
 assert.equal(f.run('lan',{}),'submitted')
 assert.equal(f.run('lanVerify',{}),'verified');assert.equal(f.list.find(e=>e.name==='dhcpRangeEnd').value,'192.168.200.253')
})
test('WAN creation requires actual credential inputs, does not encode directly and never deletes',()=>{
 const fields={lkname:'new',lkmode:'1',IpProtocolType:'3',ipmode:'2',napt:'on',vlan:'on',vid:'100',vprio:'0',mtu:'1492',pppCtype:'0',applicationtype:'1',AddrMode:'16',iapd:'ON',iana:'ON',itfGroup:'531',action:{value:'sv',type:'hidden'},encodePppUserName:{value:'',type:'hidden'},encodePppPassword:{value:'',type:'hidden'},pppUsername:'',pppPassword:{value:'',type:'password'},csrftoken:'test'}
 const data={pppoeUser:'bench-user',pppoePassword:'bench-password',vlan:'200'}
 const f=fixture('/boaform/admin/formEthernet',fields,'Add');f.wanHandler()
 assert.equal(f.run('wan',data),'submitted');assert.equal(f.clicks(),1)
 assert.equal(f.list.find(e=>e.name==='lkname').value,'new')
 assert.equal(f.list.find(e=>e.name==='encodePppPassword').value,'encoded-password');assert.equal(f.commits(),1)
 const g=fixture('/boaform/admin/formEthernet',{...fields,action:{value:'delete',type:'hidden'}},'Add')
 g.wanHandler();assert.equal(g.run('wan',data),'submitted');assert.equal(g.commits(),1)
 const bad=fixture('/boaform/admin/formEthernet',fields,'Add');bad.wanHandler('delete')
 assert.equal(bad.run('wan',data),'submitted');assert.equal(bad.commits(),0);assert.equal(bad.context.window.__configureWanCommit,'blocked_action')
 const wrong=fixture('/boaform/admin/formEthernet',fields,'Add');wrong.wanHandler('sv',()=>{wrong.list.find(e=>e.name==='vid').value='999'})
 assert.equal(wrong.run('wan',data),'submitted');assert.equal(wrong.commits(),0);assert.equal(wrong.context.window.__configureWanCommit,'blocked_values')
})
test('Diagnóstico estrutural inclui somente nomes, não valores ou token',()=>{
 const f=fixture('/boaform/admin/formLogin',{username1:'private-user',psd1:'private-password',csrftoken:'private-token'})
 const r=f.runResult('inspect',{})
 assert.equal(r.code,'inspected');assert.ok(r.fields.includes('username1'));assert.ok(!r.fields.includes('private'));assert.equal(f.clicks(),0)
})
test('Salvar padrão exige página, formulário original e botão real; nunca reset/upload',()=>{
 function save(endpoint,label,fields={csrftoken:'test'}){
  const f=fixture(endpoint,fields,label,'192.168.200.254')
  f.context.location.href='http://192.168.200.254/mgm_config_file.asp'
  return f
 }
 const f=save('/boaform/admin/formMgmCurrToDfConfig','Salvar atual como padrão')
 const btn=f.list.at(-1);btn.click=()=>{f.form.submit();f.form.submit()}
 assert.equal(f.run('save',{}),'save_not_authorized');assert.equal(f.commits(),0)
 assert.equal(f.run('save',{saveAuthorized:true}),'submitted');assert.equal(f.commits(),1)
 assert.equal(f.context.window.__configureSaveCommit,'authorized')
 const g=save('/boaform/admin/formMgmCurrToDfConfig','Cancelar padrão de auto-atendimento')
 assert.equal(g.run('save',{saveAuthorized:true}),'button_save');assert.equal(g.clicks(),0)
 const h=save('/boaform/admin/formRestore','Salvar atual como padrão')
 assert.equal(h.run('save',{saveAuthorized:true}),'form_save');assert.equal(h.clicks(),0)
 const upload=save('/boaform/formMgmCurrToDfConfig','Salvar atual como padrão',{csrftoken:'test',config:{value:'',type:'file'}})
 assert.equal(upload.run('save',{saveAuthorized:true}),'form_save');assert.equal(upload.clicks(),0)
 const wrongPage=save('/boaform/formMgmCurrToDfConfig','Salvar atual como padrão')
 wrongPage.context.location.href='http://192.168.200.254/other.asp'
 assert.equal(wrongPage.run('save',{saveAuthorized:true}),'save_page');assert.equal(wrongPage.clicks(),0)
 const changed=save('/boaform/formMgmCurrToDfConfig','Salvar atual como padrão')
 changed.list.at(-1).click=()=>{changed.form.getAttribute=k=>k==='action'?'/boaform/formRestore':k==='method'?'post':null;changed.form.submit()}
 assert.equal(changed.run('save',{saveAuthorized:true}),'submitted');assert.equal(changed.commits(),0);assert.equal(changed.context.window.__configureSaveCommit,'blocked_form')
})
test('Exclusão WAN exige duas INTERNET distintas; nunca remove TR069 ou candidata nova',()=>{
 function wan(options){
  const f=fixture('/boaform/admin/formEthernet',{lkname:'old',csrftoken:'test'},'Excluir')
  const e=f.list.find(e=>e.name==='lkname');e.tagName='SELECT';e.options=options.map(([value,text])=>({value,textContent:text,disabled:false}));return f
 }
 const f=wan([['new','Nova'],['old','INTERNET']])
 assert.equal(f.runResult('wanSnapshot',{}).candidate,'old');assert.equal(f.clicks(),0)
 const g=wan([['new','Nova'],['old','INTERNET'],['next','INTERNET']])
 assert.equal(g.runResult('wanDeletePlan',{originalWan:'old'}).candidate,'next')
 assert.equal(g.run('wanDelete',{originalWan:'old',newWan:'next'}),'submitted');assert.equal(g.clicks(),1)
 const b=wan([['old','TR069 INTERNET'],['next','INTERNET']])
 assert.equal(b.run('wanDelete',{originalWan:'old',newWan:'next'}),'wan_candidate_unknown');assert.equal(b.clicks(),0)
 const c=wan([['old','INTERNET'],['next','INTERNET'],['third','INTERNET']])
 assert.equal(c.run('wanDelete',{originalWan:'old',newWan:'next'}),'wan_candidate_unknown');assert.equal(c.clicks(),0)
})
test('Acesso remoto exige linha HTTP, cabeçalhos LAN/WAN e porta inequívocos',()=>{
 const f=fixture('/boaform/formSAC',{lan:'on',wan:'on',wanPort:'80',csrftoken:'test'},'Apply Changes')
 const [lan,wan,port]=f.list
 for(const e of [lan,wan]){e.type='checkbox';e.checked=false;e.click=()=>{e.checked=!e.checked};e.form=f.form}
 port.form=f.form;port.labels=[]
 const td=(text,items=[])=>({innerText:text,querySelectorAll:()=>items})
 const table={rows:[{cells:[td('Service'),td('LAN'),td('WAN'),td('WAN Port')]},{cells:[td('HTTP'),td('',[lan]),td('',[wan]),td('',[port])]}]}
 f.form.querySelectorAll=()=>[table]
 assert.equal(f.run('remote',{remoteAuthorized:true,firewallConfirmed:true}),'submitted');assert.equal(f.clicks(),1);assert.equal(port.value,'8080')
 assert.equal(f.run('remoteVerify',{}),'verified')
 const bad=fixture('/boaform/formSAC',{csrftoken:'test'},'Apply Changes');bad.form.querySelectorAll=()=>[]
 assert.equal(bad.run('remote',{}),'remote_controls');assert.equal(bad.clicks(),0)
})
test('Control names observed on real ONT override ambiguous button labels; never click rmWan for create',()=>{
 const fields={lkname:'new',lkmode:'1',IpProtocolType:'3',ipmode:'2',napt:'on',vlan:'on',vid:'100',vprio:'0',mtu:'1492',pppCtype:'0',applicationtype:'1',AddrMode:'16',iapd:'ON',iana:'ON',itfGroup:{value:'0',type:'hidden'},action:{value:'',type:'hidden'},encodePppUserName:{value:'',type:'hidden'},encodePppPassword:{value:'',type:'hidden'},pppUsername:'',pppPassword:{value:'',type:'password'},csrftoken:'test'}
 const f=fixture('/boaform/admin/formEthernet',fields,'Aplicar alterações WAN');f.wanHandler()
 let deleted=0;f.list.push({name:'rmWan',type:'button',value:'Aplicar mudanças',getClientRects:()=>[{}],click(){deleted++}})
 assert.equal(f.run('wan',{pppoeUser:'test-user',pppoePassword:'sample-password',vlan:'200'}),'submitted')
 assert.equal(f.clicks(),1);assert.equal(deleted,0);assert.equal(f.list.find(e=>e.name==='action').value,'sv');assert.equal(f.commits(),1);assert.equal(f.list.find(e=>e.name==='itfGroup').value,'0')
 const bad=fixture('/boaform/admin/formEthernet',fields,'Aplicar');bad.list.at(-1).name='applyWan';bad.list.at(-1).disabled=true
 assert.equal(bad.run('wan',{pppoeUser:'test-user',pppoePassword:'sample-password',vlan:'200'}),'button_wan');assert.equal(bad.clicks(),0)
})
test('Real formSAC names: set only l_web, w_web and w_web_port',()=>{
 const f=fixture('/boaform/formSAC',{l_web:{value:'ON',type:'checkbox'},w_web:{value:'ON',type:'checkbox'},w_web_port:'80',l_telnet:{value:'ON',type:'checkbox'},csrftoken:'test'},'Aplicar acesso');f.list.at(-1).name='set'
 for(const e of f.list.filter(e=>e.type==='checkbox')){e.checked=false;e.click=()=>{e.checked=!e.checked}}
 assert.equal(f.run('remote',{remoteAuthorized:true,firewallConfirmed:true}),'submitted');assert.equal(f.clicks(),1);assert.equal(f.list.find(e=>e.name==='w_web_port').value,'8080')
 assert.equal(f.list.find(e=>e.name==='l_telnet').checked,false)
 assert.equal(f.run('remoteVerify',{}),'verified')
})
test('Real save control name accepted for WLAN security, without relying on the displayed label',()=>{
 const f=fixture('/boaform/admin/formWlEncrypt',{wlan_idx:'1',wpaSSID:'0',security_method:'0',wpaAuth:'psk',pskFormat:'0',pskValue:{value:'',type:'password'},csrftoken:'test'},'Salvar alterações WLAN')
 f.list.at(-1).name='save'
 assert.equal(f.run('security',{band:'1',wifiPassword:'test-password'}),'submitted');assert.equal(f.clicks(),1)
})

test('Firmware redirect must produce actual radio and support; wrong radio is never submitted',()=>{
 const fields={wlan_idx:{value:'0',type:'hidden'},Band2G5GSupport:{value:'2',type:'hidden'},wlanBand2G5GSelect:{value:'2',type:'hidden'},band:'75',mode:'0',ssid:'Old',chanwid:'2',chan:'52',regDomain:'14',csrftoken:'test'}
 const f=fixture('/boaform/admin/formWlanSetup',fields,'Apply Changes');f.list.at(-1).name='save'
 assert.equal(f.run('radioCheck',{band:'0'}),'radio_confirmed');assert.equal(f.clicks(),0)
 assert.equal(f.run('radioCheck',{band:'1'}),'band_selection_expected_1_actual_0')
 assert.equal(f.run('wifi',{band:'1',ssid:'Rede'}),'band_selection_expected_1_actual_0');assert.equal(f.clicks(),0)
 assert.equal(f.list.find(e=>e.name==='wlan_idx').value,'0')
 const g=fixture('/boaform/admin/formWlanSetup',{...fields,wlan_idx:{value:'1',type:'hidden'},Band2G5GSupport:{value:'1',type:'hidden'},band:'10'},'Apply Changes');g.list.at(-1).name='save'
 assert.equal(g.run('radioCheck',{band:'1'}),'radio_confirmed');assert.equal(g.clicks(),0)
 assert.equal(g.run('wifi',{band:'1',ssid:'Rede'}),'submitted')
 assert.equal(g.list.find(e=>e.name==='ssid').value,'Rede_2.4G');assert.equal(g.clicks(),1)
 assert.equal(g.run('wifiVerify',{band:'1',ssid:'Rede'}),'verified')
 assert.equal(g.list.find(e=>e.name==='wlan_idx').value,'1')
 const bad=fixture('/boaform/admin/formWlanSetup',{...fields,wlan_idx:{value:'1',type:'hidden'}},'Apply Changes')
 assert.equal(bad.run('radioCheck',{band:'1'}),'band_support_mismatch')
 assert.equal(bad.run('wifi',{band:'1',ssid:'Rede'}),'band_support_mismatch');assert.equal(bad.clicks(),0)
 const h=fixture('/boaform/admin/formWlEncrypt',{wlan_idx:{value:'1',type:'hidden'},wpaSSID:'0',csrftoken:'test'},'Apply Changes')
 assert.equal(h.run('security',{band:'0'}),'band_selection_expected_0_actual_1');assert.equal(h.clicks(),0)
 assert.equal(h.run('securityVerify',{band:'0'}),'band_selection_expected_0_actual_1');assert.equal(h.clicks(),0)
})
test('Resume after WAN never creates or removes WAN; confirms existing settings by readback',()=>{
 const data={resumeAfterWan:true,pppoeUser:'bench',vlan:'200'}
 const f=fixture('/boaform/admin/formEthernet',{lkname:'old',pppUsername:'other',vid:'100',ipmode:'2',csrftoken:'token'},'Apply')
 const e=f.list.find(x=>x.name==='lkname');e.tagName='SELECT';e.options=[{value:'old'},{value:'new-wan'}]
 assert.equal(f.run('wan',data),'wan_already_matches');assert.equal(f.clicks(),0)
 const r=f.runResult('wanVerify',data);assert.equal(r.code,'wan_selected');assert.equal(r.candidate,'new-wan');assert.equal(f.commits(),0)
 f.list.find(x=>x.name==='pppUsername').value='bench';f.list.find(x=>x.name==='vid').value='200'
 assert.equal(f.run('wanVerify',{...data,wanTried:['new-wan']}),'verified');assert.equal(f.clicks(),0);assert.equal(f.commits(),0)
})

test('Remote readback reports actual flags and port without sending another request',()=>{
 const f=fixture('/boaform/formSAC',{l_web:{value:'ON',type:'checkbox'},w_web:{value:'ON',type:'checkbox'},w_web_port:'80',csrftoken:'test'},'Aplicar acesso')
 f.list.at(-1).name='set';f.list.find(e=>e.name==='l_web').checked=true;f.list.find(e=>e.name==='w_web').checked=false
 const r=f.runResult('remoteAudit',{});assert.equal(r.code,'remote_audit');assert.equal(r.lan,true);assert.equal(r.wan,false);assert.equal(r.port,'80')
 assert.equal(f.run('remoteVerify',{}),'remote_lan_on_wan_off_port_80');assert.equal(f.clicks(),0);assert.equal(f.commits(),0)
 f.list.find(e=>e.name==='w_web_port').value='private-value'
 assert.equal(f.runResult('remoteAudit',{}).port,'unknown');assert.equal(f.clicks(),0)
})

test('Firewall low is independently verified before an authorized HTTP change; no unnecessary submission',()=>{
 const f=fixture('/boaform/admin/formFirewall',{filterLevel:'2',csrftoken:'test'},'Aplicar');f.list.at(-1).name='apply'
 assert.equal(f.run('firewall',{}),'firewall_not_authorized');assert.equal(f.clicks(),0)
 assert.equal(f.run('firewallVerify',{}),'unknown_firewall')
 assert.equal(f.run('firewall',{remoteAuthorized:true}),'submitted');assert.equal(f.clicks(),1)
 assert.equal(f.run('firewallVerify',{}),'verified')
 assert.equal(f.run('firewall',{remoteAuthorized:true}),'verified');assert.equal(f.clicks(),1)
 const r=fixture('/boaform/formSAC',{l_web:{value:'ON',type:'checkbox'},w_web:{value:'ON',type:'checkbox'},w_web_port:'80',csrftoken:'test'},'Aplicar')
 r.list.at(-1).name='set'
 for(const e of r.list.filter(e=>e.type==='checkbox')){e.checked=false;e.click=()=>{e.checked=!e.checked}}
 assert.equal(r.run('remote',{remoteAuthorized:true,firewallConfirmed:false}),'remote_prerequisite');assert.equal(r.clicks(),0)
 assert.equal(r.run('remote',{remoteAuthorized:false,firewallConfirmed:true}),'remote_prerequisite');assert.equal(r.clicks(),0)
 assert.equal(r.run('remote',{remoteAuthorized:true,firewallConfirmed:true}),'submitted');assert.equal(r.clicks(),1)
 assert.equal(r.run('remoteVerify',{}),'verified')
 assert.equal(r.run('remote',{remoteAuthorized:true,firewallConfirmed:true}),'verified');assert.equal(r.clicks(),1)
})
test('Displayed login challenge is filled without returning its value; hidden challenge ignored',()=>{
 const data={admin:'testing',adminPassword:'sample-password',autoCaptcha:true}
 const f=fixture('/boaform/admin/formLogin',{...loginFields,Create_Code:{value:'Ab12',type:'button'}})
 assert.equal(f.run('loginPrepare',data),'captcha_ready')
 assert.equal(f.list.find(e=>e.name==='verification_code').value,'Ab12')
 assert.equal(f.clicks(),0)
 assert.equal(f.run('loginSend',data),'submitted')
 const hidden=fixture('/boaform/admin/formLogin',{...loginFields,Create_Code:{value:'Ab12',type:'hidden'}})
 assert.equal(hidden.run('loginPrepare',data),'captcha')
 assert.equal(hidden.clicks(),0)
 assert.equal(hidden.run('loginFill',{...data,captchaCode:'bad!'}),'captcha')
})

test('MAXPRINT factory origin runs the same validated login form, but other hosts stay blocked',()=>{
 const params={admin:'telecom',adminPassword:'factory-test',autoCaptcha:false}
 const f=fixture('/boaform/admin/formLogin',loginFields,'Entrar','192.168.10.1')
 assert.equal(f.run('loginPrepare',params),'captcha')
 assert.equal(f.list.find(e=>e.name==='username1').value,'telecom')
 f.list.find(e=>e.name==='verification_code').value='ABCD'
 assert.equal(f.run('loginSend',params),'submitted')
 assert.equal(f.clicks(),1)
 const unknown=fixture('/boaform/admin/formLogin',loginFields,'Entrar','192.168.10.2')
 assert.equal(unknown.run('loginPrepare',params),'origin')
 assert.equal(unknown.clicks(),0)
})

function maxPasswordFixture(endpoint='/boaform/admin/formPassword',host='192.168.200.254'){
 const f=fixture(endpoint,{account:'telecom',old:{type:'password',value:''},next:{type:'password',value:''},confirm:{type:'password',value:''},csrftoken:{type:'hidden',value:'token'}},'Aplicar mudanças',host)
 f.context.location.href='http://'+host+'/mgm_usr_user.asp'
 const labels={account:'Nome do usuário:',old:'Senha Antiga:',next:'Nova senha:',confirm:'Confirme a Senha:'}
 for(const e of f.list)if(labels[e.name])e.closest=()=>({cells:[{textContent:labels[e.name]},{}]})
 f.list[0].disabled=true
 f.list.at(-1).click=()=>f.form.submit()
 return f
}
const maxPasswordData={latePasswordAuthorized:true,admin:'telecom',adminPassword:'factory-test',newPassword:'Example9!'}
test('MAXPRINT management identifies labelled password fields with locked account and original submit',()=>{
 const f=maxPasswordFixture()
 assert.equal(f.run('latePassword',maxPasswordData),'submitted')
 assert.equal(f.commits(),1)
 assert.equal(f.list[0].value,'telecom')
 assert.equal(f.list[1].value,'factory-test')
 assert.equal(f.list[2].value,'Example9!')
 assert.equal(f.list[3].value,'Example9!')
})
test('MAXPRINT refuses wrong page, external action, unlocked or different username, missing label, or unauthorized write',()=>{
 const variants=[
  f=>{f.context.location.href='http://192.168.200.254/other.asp'},
  f=>{f.list[0].disabled=false},
  f=>{f.list[0].value='other'},
  f=>{f.list[3].closest=()=>({cells:[{textContent:'Other'},{}]})}
 ]
 for(const change of variants){const f=maxPasswordFixture();change(f);assert.equal(f.run('latePassword',maxPasswordData),'form_management_password');assert.equal(f.commits(),0)}
 const external=maxPasswordFixture('http://example.com/boaform/admin/formPassword');assert.equal(external.run('latePassword',maxPasswordData),'form_management_password')
 const f=maxPasswordFixture();assert.equal(f.run('latePassword',{...maxPasswordData,latePasswordAuthorized:false}),'form_management_password')
 const policy=maxPasswordFixture();assert.equal(policy.run('latePassword',{...maxPasswordData,newPassword:'abc'}),'management_password_policy')
})
test('MAXPRINT password handler blocks second or changed-target submission',()=>{
 const f=maxPasswordFixture()
 f.list.at(-1).click=()=>{f.form.submit();f.form.submit()}
 assert.equal(f.run('latePassword',maxPasswordData),'submitted');assert.equal(f.commits(),1)
 const g=maxPasswordFixture();g.list.at(-1).click=()=>{g.list[3].value='changed';g.form.submit()}
 assert.equal(g.run('latePassword',maxPasswordData),'submitted');assert.equal(g.commits(),0)
 assert.equal(g.context.window.__configurePasswordCommit,'blocked_form')
})
test('MAXPRINT login proof requires authenticated WAN form with token',()=>{
 const f=fixture('/boaform/admin/formEthernet',{csrftoken:{type:'hidden',value:'token'}},'Apply','192.168.10.1')
 assert.equal(f.run('loginProof',{}),'authenticated');assert.equal(f.commits(),0)
 const missing=fixture('/boaform/admin/formEthernet',{csrftoken:{type:'hidden',value:''}},'Apply','192.168.10.1')
 assert.equal(missing.run('loginProof',{}),'token')
})

function maxWanFixture(label='Aplicar mudanças',name=''){
 const fields={lkname:'new',lkmode:'1',IpProtocolType:'3',ipmode:'2',napt:'on',vlan:'on',vid:'100',vprio:'0',mtu:'1492',pppCtype:'0',applicationtype:'1',AddrMode:'16',iapd:'ON',iana:'ON',itfGroup:'531',action:{value:'',type:'hidden'},encodePppUserName:{value:'',type:'hidden'},encodePppPassword:{value:'',type:'hidden'},pppUsername:'',pppPassword:{value:'',type:'password'},csrftoken:'test'}
 const f=fixture('/boaform/admin/formEthernet',fields,label,'192.168.10.1')
 f.wanHandler();const b=f.list.at(-1);b.name=name;b.form=f.form
 return f
}
const maxWanData={maxprintWan:true,pppoeUser:'bench-user',pppoePassword:'bench-password',vlan:'200'}
test('MAXPRINT accepts unique unnamed or differently named WAN apply button in exact form',()=>{
 for(const [label,name] of [['Aplicar mudanças',''],['Adicionar','addConnection'],['Aplicar alterações','save']]){
  const f=maxWanFixture(label,name)
  assert.equal(f.run('wan',maxWanData),'submitted');assert.equal(f.commits(),1)
 }
 const v=maxWanFixture();assert.equal(v.run('wan',{...maxWanData,maxprintWan:false}),'button_wan');assert.equal(v.clicks(),0)
})
test('MAXPRINT rejects competing buttons, deletion-looking button, form overrides, detached controls',()=>{
 for(const modify of [
  f=>{f.list.push({...f.list.at(-1),name:'other',value:'Aplicar alterações'})},
  f=>{f.list.at(-1).name='rmWan'},
  f=>{f.list.at(-1).getAttribute=n=>n==='formaction'?'/other':null},
  f=>{f.list.at(-1).form=null},
  f=>{f.list.at(-1).value='Excluir'}
 ]){
  const f=maxWanFixture();modify(f);assert.equal(f.run('wan',maxWanData),'button_wan');assert.equal(f.commits(),0);assert.equal(f.clicks(),0)
 }
})
test('MAXPRINT original apply handler still must generate save action and encoded data',()=>{
 const f=maxWanFixture();f.wanHandler('delete');const b=f.list.at(-1);b.name='';b.form=f.form
 assert.equal(f.run('wan',maxWanData),'submitted');assert.equal(f.commits(),0);assert.equal(f.context.window.__configureWanCommit,'blocked_action')
 const g=maxWanFixture();g.wanHandler('sv',()=>{g.list.find(e=>e.name==='vid').value='999'});g.list.at(-1).name='';g.list.at(-1).form=g.form
 assert.equal(g.run('wan',maxWanData),'submitted');assert.equal(g.commits(),0);assert.equal(g.context.window.__configureWanCommit,'blocked_values')
})
test('WAN diagnostics describe unnamed button safely and never include arbitrary labels or values',()=>{
 const f=maxWanFixture()
 f.list.push({name:'other',type:'button',value:'private arbitrary string',form:f.form,getClientRects:()=>[{}]})
 const r=f.runResult('inspect',{})
 assert.ok(r.fields.includes('sem-nome/button/aplicar-adicionar/visivel/form-wan'))
 assert.ok(r.fields.includes('other/button/outro'));assert.ok(!r.fields.includes('private arbitrary string'));assert.equal(f.clicks(),0)
})

test('MAXPRINT selects existing INTERNET WAN only; no duplicate creation or submission',()=>{
 const f=maxWanFixture('Aplicar','')
 const e=f.list.find(x=>x.name==='lkname');e.tagName='SELECT';e.options=[{value:'new',text:'New'},{value:'existing',text:'2_INTERNET_R_VID_200'}];e.value='existing'
 f.list.find(x=>x.name==='pppUsername').value=maxWanData.pppoeUser
 f.list.find(x=>x.name==='vid').value=maxWanData.vlan
 assert.equal(f.run('wan',maxWanData),'wan_already_matches')
 assert.equal(f.run('wanVerify',{...maxWanData,resumeAfterWan:true}),'verified')
 assert.equal(f.clicks(),0);assert.equal(f.commits(),0)
 e.options[1].text='TR069_INTERNET'
 assert.equal(f.run('wanVerify',{...maxWanData,resumeAfterWan:true}),'unknown_wan')
 assert.equal(f.commits(),0)
})
test('MAXPRINT recognizes the exact Aplicar label from the physical page',()=>{
 const f=maxWanFixture('Aplicar','')
 assert.equal(f.run('wan',maxWanData),'submitted');assert.equal(f.commits(),1)
})
test('Filtragem comum recognizes Submeter when named set is absent',()=>{
 const f=fixture('/boaform/formSAC',{l_web:{value:'ON',type:'checkbox'},w_web:{value:'ON',type:'checkbox'},w_web_port:'80',csrftoken:'test'},'Submeter')
 for(const e of f.list.filter(e=>e.type==='checkbox')){e.checked=false;e.click=()=>{e.checked=!e.checked}}
 assert.equal(f.run('remote',{remoteAuthorized:false,firewallConfirmed:true}),'remote_prerequisite')
 assert.equal(f.clicks(),0)
 assert.equal(f.run('remote',{remoteAuthorized:true,firewallConfirmed:true}),'submitted')
 assert.equal(f.clicks(),1);assert.equal(f.run('remoteVerify',{}),'verified')
})

function maxWifiFixture(idx='0',regionLabel='(14) Global'){
 const f=fixture('/boaform/admin/formWlanSetup',{
  wlan_idx:{value:idx,type:'hidden'},Band2G5GSupport:{value:idx==='0'?'2':'1',type:'hidden'},
  band:idx==='0'?'75':'10',mode:'0',ssid:'Old',chanwid:idx==='0'?'2':'0',chan:'0',
  regdomain_demo:'firmware-global',dfs_enable:{value:'0',type:'hidden'},csrftoken:'test'
 },'Aplicar mudanças','192.168.10.1')
 const region=f.list.find(e=>e.name==='regdomain_demo')
 region.tagName='SELECT';region.options=[{value:'firmware-global',text:regionLabel},{value:'other',text:'Outro'}]
 f.list.at(-1).name='save'
 return f
}
test('MAXPRINT accepts observed regulatory selector on both bands without forcing channel or DFS',()=>{
 for(const idx of ['0','1']){
  const f=maxWifiFixture(idx)
  const data={band:idx,ssid:'Rede',maxprintWifi:true}
  assert.equal(f.run('wifi',data),'submitted')
  assert.equal(f.run('wifiVerify',data),'verified')
  assert.equal(f.list.find(e=>e.name==='chan').value,'0')
  assert.equal(f.list.find(e=>e.name==='dfs_enable').value,'0')
  assert.equal(f.list.find(e=>e.name==='regdomain_demo').value,'firmware-global')
  assert.equal(f.clicks(),1)
 }
})
test('MAXPRINT does not guess unknown or ambiguous region, or use fallback for VSOL',()=>{
 for(const label of ['Other','Global test','(13) Global']){
  const f=maxWifiFixture('0',label);assert.equal(f.run('wifi',{band:'0',ssid:'Rede',maxprintWifi:true}),'regulatory_domain');assert.equal(f.clicks(),0)
 }
 const f=maxWifiFixture();assert.equal(f.run('wifi',{band:'0',ssid:'Rede'}),'field_regDomain');assert.equal(f.clicks(),0)
 const g=maxWifiFixture();g.list.push({...g.list.find(e=>e.name==='regdomain_demo')})
 assert.equal(g.run('wifi',{band:'0',ssid:'Rede',maxprintWifi:true}),'regulatory_domain');assert.equal(g.clicks(),0)
 const h=maxWifiFixture();h.list.push({name:'regDomain',value:'99',type:'hidden'})
 assert.equal(h.run('wifi',{band:'0',ssid:'Rede',maxprintWifi:true}),'regulatory_domain');assert.equal(h.clicks(),0)
})
test('MAXPRINT stops when firmware changes the channel or region during preparation',()=>{
 for(const name of ['chan','regdomain_demo']){
  const f=maxWifiFixture()
  f.list.find(e=>e.name==='ssid').dispatchEvent=()=>{f.list.find(e=>e.name===name).value='other'}
  assert.equal(f.run('wifi',{band:'0',ssid:'Rede',maxprintWifi:true}),'regulatory_domain')
  assert.equal(f.clicks(),0)
 }
})
test('MAXPRINT supports read-only original regDomain when present, without modifying it',()=>{
 const f=maxWifiFixture()
 const r=f.list.find(e=>e.name==='regdomain_demo');r.name='regDomain';r.value='14';r.type='hidden'
 assert.equal(f.run('wifi',{band:'0',ssid:'Rede',maxprintWifi:true}),'submitted')
 assert.equal(f.run('wifiVerify',{band:'0',ssid:'Rede',maxprintWifi:true}),'verified')
 assert.equal(r.value,'14')
})

function editWanFixture(maxprint=false){
 const f=maxWanFixture('Aplicar',maxprint?'':'applyWan')
 const sel=f.list.find(e=>e.name==='lkname')
 sel.tagName='SELECT';sel.value='internet-id';sel.options=[{value:'new',text:'New'},{value:'internet-id',text:'1_INTERNET_R_VID_100'},{value:'tr-id',text:'TR069'}]
 f.list.find(e=>e.name==='pppUsername').value='old-user';f.list.find(e=>e.name==='vid').value='100'
 return f
}
test('WAN-only edits a unique existing Internet PPPoE and preserves all other controls',()=>{
 for(const maxprint of [false,true]){
  const f=editWanFixture(maxprint)
  const data={...maxWanData,maxprintWan:maxprint}
  const old=f.list.find(e=>e.name==='mtu').value
  const r=f.runResult('wanUpdate',data)
  assert.equal(r.code,'submitted');assert.equal(r.candidate,'internet-id');assert.equal(f.commits(),1)
  assert.equal(f.list.find(e=>e.name==='lkname').value,'internet-id')
  assert.equal(f.list.find(e=>e.name==='mtu').value,old)
  assert.equal(f.run('wanUpdateVerify',{...data,wanUpdateId:r.candidate}),'verified')
  assert.equal(f.commits(),1)
 }
})
test('WAN-only refuses multiple Internet options, non-PPPoE and unknown identities without sending',()=>{
 for(const mod of [
  f=>f.list.find(e=>e.name==='lkname').options.push({value:'another',text:'2_INTERNET'}),
  f=>f.list.find(e=>e.name==='ipmode').value='1',
  f=>f.list.find(e=>e.name==='vlan').value='off'
 ]){
  const f=editWanFixture();mod(f)
  assert.notEqual(f.run('wanUpdate',{...maxWanData,maxprintWan:false}),'submitted')
  assert.equal(f.commits(),0);assert.equal(f.clicks(),0)
 }
 const f=editWanFixture();assert.equal(f.run('wanUpdateVerify',{...maxWanData,wanUpdateId:'wrong-id'}),'wan_candidate_unknown')
 assert.equal(f.commits(),0)
})
test('WAN-only selects existing WAN for read first, without submitting or creating',()=>{
 const f=editWanFixture();f.list.find(e=>e.name==='lkname').value='new'
 assert.equal(f.run('wanUpdate',{...maxWanData,maxprintWan:false}),'wan_selected')
 assert.equal(f.commits(),0);assert.equal(f.clicks(),0)
})

function voiceFixture(edit=false){
 const f=edit?editWanFixture(true):maxWanFixture('Aplicar','');
 const mode=f.list.find(e=>e.name==='applicationtype')
 mode.tagName='SELECT';mode.options=[{value:'1',text:'INTERNET'},{value:'37',text:'VOIP_INTERNET'},{value:'2',text:'TR069'}]
 if(edit){mode.value='37';f.list.find(e=>e.name==='lkname').options[1].text='2_VOIP_INTERNET_R_VID_100'}
 return f
}
const voiceData={...maxWanData,voipInternet:true}
test('323H selects VOIP_INTERNET by actual option label rather than hard-coded value',()=>{
 const f=voiceFixture()
 assert.equal(f.run('wan',voiceData),'submitted')
 assert.equal(f.list.find(e=>e.name==='applicationtype').value,'37')
 assert.equal(f.commits(),1)
 for(const options of [[{value:'1',text:'INTERNET'}],[{value:'3',text:'VOIP_INTERNET'},{value:'4',text:'VOIP_INTERNET'}]]){
  const g=voiceFixture();g.list.find(e=>e.name==='applicationtype').options=options
  assert.equal(g.run('wan',voiceData),'option_voip_internet');assert.equal(g.commits(),0);assert.equal(g.clicks(),0)
 }
})
test('323H WAN-only preserves VOIP_INTERNET and refuses plain INTERNET or ambiguous service',()=>{
 const f=voiceFixture(true)
 const r=f.runResult('wanUpdate',voiceData)
 assert.equal(r.code,'submitted');assert.equal(f.commits(),1)
 assert.equal(f.run('wanUpdateVerify',{...voiceData,wanUpdateId:r.candidate}),'verified')
 f.list.find(e=>e.name==='applicationtype').value='1'
 assert.equal(f.run('wanUpdateVerify',{...voiceData,wanUpdateId:r.candidate}),'unknown_wan_service')
 const g=editWanFixture(true);assert.equal(g.run('wanUpdate',voiceData),'wan_candidate_unknown');assert.equal(g.commits(),0)
 assert.equal(f.run('wanDeletePlan',voiceData),'wan_candidate_unknown')
 assert.equal(f.run('wanDelete',voiceData),'wan_candidate_unknown')
})

test('323H recognizes real VOICE_INTERNET connection name and verifies VOIP_INTERNET service',()=>{
 const f=voiceFixture(true), sel=f.list.find(e=>e.name==='lkname')
 sel.options[1].text='2_VOICE_INTERNET_R_VID_100'
 sel.value='tr-id'
 const data={...voiceData,vlan:'100',pppoeUser:'old-user',resumeAfterWan:true}
 assert.equal(f.runResult('wanVerify',data).candidate,'internet-id')
 assert.equal(f.run('wanVerify',{...data,wanTried:['internet-id']}),'verified')
 assert.equal(f.clicks(),0);assert.equal(f.commits(),0)
 f.list.find(e=>e.name==='applicationtype').value='1'
 assert.equal(f.run('wanVerify',data),'unknown_wan_service')
 sel.value='tr-id'
 assert.equal(f.run('wan',voiceData),'wan_voice_exists')
 assert.equal(f.clicks(),0);assert.equal(f.commits(),0)
})
test('323H accepts VOICE name after new WAN snapshot, rejects ambiguous or TR069 mixed names',()=>{
 const f=voiceFixture(true), sel=f.list.find(e=>e.name==='lkname')
 sel.options[1].text='2_VOICE_INTERNET_R_VID_100';sel.value='tr-id'
 const data={...voiceData,vlan:'100',pppoeUser:'old-user',wanSnapshotKnown:true,wanBefore:['tr-id']}
 assert.equal(f.run('wanVerify',data),'wan_selected')
 assert.equal(f.run('wanVerify',data),'verified')
 sel.options.push({value:'third',text:'3_VOICE_INTERNET_R_VID_100'})
 assert.equal(f.run('wanVerify',data),'wan_candidate_unknown')
 sel.options.pop();sel.options[1].text='2_TR069_VOICE_INTERNET_R_VID_100'
 assert.equal(f.run('wanVerify',data),'wan_candidate_unknown')
 assert.equal(f.commits(),0)
})

function wifi323Fixture(idx='0',hidden='13'){
 const f=maxWifiFixture(idx);f.list.push({name:'regDomain',type:'hidden',value:hidden})
 return f
}
test('323H accepts visible Global with firmware-specific hidden value while preserving both, channel and DFS',()=>{
 for(const idx of ['0','1']){
  const f=wifi323Fixture(idx),data={band:idx,ssid:'Rede',maxprintWifi:true,vsol323Wifi:true}
  assert.equal(f.run('wifi',data),'submitted');assert.equal(f.run('wifiVerify',data),'verified')
  assert.equal(f.list.find(e=>e.name==='regDomain').value,'13')
  assert.equal(f.list.find(e=>e.name==='regdomain_demo').value,'firmware-global')
  assert.equal(f.list.find(e=>e.name==='chan').value,'0')
  assert.equal(f.list.find(e=>e.name==='dfs_enable').value,'0')
 }
 const m=wifi323Fixture();assert.equal(m.run('wifi',{band:'0',ssid:'Rede',maxprintWifi:true}),'regulatory_domain')
 assert.equal(m.clicks(),0)
})
test('323H rejects missing, ambiguous or non-Global region; stops on domain/channel/DFS mutation',()=>{
 const data={band:'0',ssid:'Rede',maxprintWifi:true,vsol323Wifi:true}
 for(const [mutate,expected] of [
  [f=>f.list.find(e=>e.name==='regDomain').value='', 'regulatory_domain_hidden'],
  [f=>f.list.push({name:'regDomain',type:'hidden',value:'13'}),'regulatory_domain_hidden'],
  [f=>f.list.find(e=>e.name==='regdomain_demo').options[0].text='Brazil','regulatory_domain_label']
 ]){
  const f=wifi323Fixture();mutate(f);assert.equal(f.run('wifi',data),expected);assert.equal(f.clicks(),0)
 }
 for(const [field,value,expected] of [['regDomain','14','regulatory_domain_changed'],['chan','6','wifi_channel_changed'],['dfs_enable','1','wifi_channel_changed']]){
  const f=wifi323Fixture();f.list.find(e=>e.name==='ssid').dispatchEvent=()=>{f.list.find(e=>e.name===field).value=value}
  assert.equal(f.run('wifi',data),expected);assert.equal(f.clicks(),0)
 }
})
