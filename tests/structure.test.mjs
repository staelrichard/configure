import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
async function load(path){
 const source=await readFile(path,'utf8')
 const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
 return import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
}
test('Perfil VSOL: regras de senha e nomes; limite em bytes',async()=>{
 const v=await load('src/utils/validation.ts')
 assert.equal(v.suggestPppoePassword('demo.12345'),'demo.12345')
 assert.equal(v.suggestPppoePassword('demo@12345'),'12345@demo')
 assert.equal(v.suggestPppoePassword('manual'),'')
 assert.deepEqual(v.wifiNames('Rede'),{five:'Rede_5G',two:'Rede_2.4G'})
 assert.equal(v.validateVsolNames('a'.repeat(27)).length,0)
 assert.equal(v.validateVsolNames('a'.repeat(28)).length,1)
 assert.equal(v.validateVsolNames('é'.repeat(14)).length,1)
})
test('Ponte JavaScript: sem fallback web, resposta simulada e isolamento',async()=>{
 globalThis.window={}
 const n=await load('src/services/native.ts')
 assert.equal(n.isNative(),false)
 await assert.rejects(n.nativeRequest('probe','192.168.1.1'))
 const sent=[]
 window.ConfigureNative={onmessage:null,postMessage(raw){const r=JSON.parse(raw);sent.push(r);queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,kind:'http',status:302,loginRedirect:true,body:'não propagar'})}))}}
 assert.equal(n.isNative(),true)
 assert.deepEqual(await n.nativeRequest('probe','192.168.1.1'),{kind:'http',status:302,loginRedirect:true})
 assert.equal(window.ConfigureNative.onmessage,null)
 assert.equal(sent.length,1);assert.deepEqual(Object.keys(sent[0]).sort(),['id','ip','type'])
 delete globalThis.window
})
test('Pacote de assets Android: CSP e scripts existentes, sem service worker',async()=>{
 const root='android/app/src/main/assets/'
 const html=await readFile(root+'index.html','utf8')
 assert.match(html,/connect-src 'none'/);assert.match(html,/frame-src 'none'/)
 const js=html.match(/src="\.\/([^"]+\.js)"/)[1]
 assert.ok((await readFile(root+js)).length>1000)
 await assert.rejects(readFile(root+'sw.js'))
})
test('Roteiro manual: endereços separados, DHCP sem conflito, nomes previstos',async()=>{
 const validation=await readFile('src/utils/validation.ts','utf8')
 const vjs=ts.transpileModule(validation,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 const vurl='data:text/javascript;base64,'+Buffer.from(vjs).toString('base64')
 const source=(await readFile('src/adapters/vsol/2802/guide.ts','utf8')).replace("'../../../utils/validation'",JSON.stringify(vurl))
 const gjs=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 const {buildGuide}=await import('data:text/javascript;base64,'+Buffer.from(gjs).toString('base64'))
 const steps=buildGuide({pppoeUser:'teste',pppoePassword:'privada1',vlan:'100',ssid:'Rede',wifiPassword:'privada2'})
 assert.equal(steps.length,7)
 assert.equal(steps[0].address,'factory')
 assert.equal(steps[4].address,'configured')
 const raw=JSON.stringify(steps)
 assert.ok(raw.includes('Rede_5G')&&raw.includes('Rede_2.4G')&&raw.includes('192.168.200.253'))
 assert.ok(!raw.includes('privada'))
})
test('Handshake de versão Android é partilhado e recusa APK antigo',async()=>{
 globalThis.window={}
 const n=await load('src/services/native.ts')
 let calls=0
 window.ConfigureNative={onmessage:null,postMessage(raw){calls++;const r=JSON.parse(raw);queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,kind:'hello',version:'0.6.1-lab',automation:true,transport:'web-message'})}))}}
 const [a,b]=await Promise.all([n.getNativeInfo(0),n.getNativeInfo(0)])
 assert.equal(calls,1);assert.equal(a.available,true);assert.deepEqual(a,b)
 window.ConfigureNative.postMessage=function(raw){const r=JSON.parse(raw);queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,kind:'hello',version:'0.3.0-lab',automation:true})}))}
 assert.equal((await n.getNativeInfo(0)).available,false)
 delete globalThis.window
})

test('Native radio selection matches captured GET and confirms basic form before security',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 assert.ok(java.includes('/boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx='))
 assert.ok(java.includes('evaluate("radioCheck")'))
 assert.ok(java.includes('code.equals("radio_confirmed")'))
 assert.ok(java.includes('web.loadUrl("http://"+ip+path(operation));return;'))
 assert.ok(java.includes('current==4||current==5||(current==13&&(finalIndex==2||finalIndex==3))'))
 assert.ok(!java.includes('bandProbeAttempted'))
})

test('Resume at configured address verifies all core steps and audits optional remote before save',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 const ui=await readFile('src/pages/Automate.tsx','utf8')
 const bridge=await readFile('android/app/src/main/java/br/com/staelrichard/configure/MainActivity.java','utf8')
 assert.ok(java.includes('if(resumeAfterCore){ip="192.168.200.254";preSaveReadback=true;}'))
 assert.ok(java.includes('int[] coreSteps={3,6,4,5,8,9}'))
 assert.ok(java.includes('load("remoteAudit",path("remoteAudit"),"verify")'))
 assert.ok(java.includes('stop("remote_wan_enabled"'))
 assert.ok(java.includes('stop("remote_readback"'))
 assert.ok(ui.includes('resumeAfterCore:resume&&resumeWan&&resumeCore'))
 assert.ok(bridge.includes('DeviceProfile.startIp(params)'))
})

test('Both native paths gate HTTP behind verified firewall and one authorized write',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 assert.ok(java.includes('case 5: finishCore();'))
 assert.ok(java.includes('if(remoteRequested){startBenchFirewall();}else{current=14;load("remoteAudit"'))
 assert.ok(java.includes('case 15: firewallConfirmed=true;current=14;load("remoteAudit"'))
 assert.ok(java.includes('!remoteRequested||!firewallConfirmed||remoteWriteAttempted'))
 assert.ok(java.includes('remoteWriteAttempted=true'))
 assert.ok(java.includes('case 14: remoteConfirmed=true;startSave();'))
 assert.ok(java.includes('remoteRequested&&(!firewallConfirmed||!remoteConfirmed)'))
 assert.ok(java.includes('finalIndex==finalOps.length?"firewallVerify":"remoteVerify"'))
})

test('Save uses the captured GET page, not menu guessing, and requires explicit authorization',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 assert.ok(java.includes('if(op.equals("save"))return "/mgm_config_file.asp";'))
 assert.ok(java.includes('if(saveRequested){load("save",path("save"),"prepare");}'))
 assert.ok(java.includes('d.put("saveAuthorized",saveRequested)'))
 assert.ok(java.includes('window.__configureSaveCommit'))
 assert.ok(!java.includes('saveDiscover'))
})
test('Handoff sequence configures the other radio first and protects transient credentials',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 const profile=await readFile('android/app/src/main/java/br/com/staelrichard/configure/CredentialProfile.java','utf8')
 assert.match(java,/case 8: current=9;load\("security"/)
 assert.match(java,/case 9: current=6;load\("lan"/)
 assert.match(java,/case 7: .*current=4;load\("wifi"/)
 assert.match(java,/case 4: current=5;load\("security"/)
 assert.ok(!java.includes('FLAG_SECURE')&&java.includes('onExpectedWifi()')&&java.includes('fullScroll'))
 assert.ok(profile.includes('AndroidKeyStore')&&profile.includes('AES/GCM/NoPadding'))
})

test('Three model profiles and non-destructive catalog upgrade',async()=>{
 const source=await readFile('src/adapters/deviceProfiles.ts','utf8')
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 const url='data:text/javascript;base64,'+Buffer.from(js).toString('base64')
 const {deviceProfiles,getDeviceProfile}=await import(url)
 assert.equal(Object.keys(deviceProfiles).length,3)
 assert.equal(deviceProfiles['vsol-323h'].ip,'192.168.1.1')
 assert.equal(deviceProfiles['maxprint-1200gm-fxs'].ip,'192.168.10.1')
 assert.equal(deviceProfiles['maxprint-1200gm-fxs'].admin,'telecom')
 assert.equal(deviceProfiles['maxprint-1200gm-fxs'].validated,true)
 const dbSource=(await readFile('src/database/index.ts','utf8')).replace("'../adapters/deviceProfiles'",JSON.stringify(url))
 const dbJs=ts.transpileModule(dbSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 const {builtInEquipment,mergeEquipment}=await import('data:text/javascript;base64,'+Buffer.from(dbJs).toString('base64'))
 const custom={...builtInEquipment[0],id:'custom',manufacturer:'Outra',model:'ABC',adapterKey:undefined}
 const merged=mergeEquipment([builtInEquipment[0],custom])
 assert.equal(merged.length,4);assert.deepEqual(merged.find(x=>x.id==='custom'),custom)
 assert.equal(mergeEquipment(merged).length,4)
 assert.equal(getDeviceProfile(merged.find(x=>x.model==='1200GM FXS')).key,'maxprint-1200gm-fxs')
 assert.equal(getDeviceProfile({...builtInEquipment[2],ip:'192.168.1.1'}),undefined)
})
test('Bridge sends model key and matching factory address; resume at configured IP',async()=>{
 globalThis.window={}
 const n=await load('src/services/native.ts')
 const sent=[]
 window.ConfigureNative={onmessage:null,postMessage(raw){const r=JSON.parse(raw);sent.push(r);queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,kind:'automation',steps:[]})}))}}
 const base={modelKey:'maxprint-1200gm-fxs',factoryIp:'192.168.10.1'}
 await n.nativeAutomation(base);await n.nativeAutomation({...base,resumeAfterCore:true})
 assert.equal(sent[0].ip,'192.168.10.1');assert.equal(sent[0].parameters.modelKey,'maxprint-1200gm-fxs')
 assert.equal(sent[1].ip,'192.168.200.254')
 delete globalThis.window
})
test('Model-specific native address, independent credential storage, and no screenshot restriction',async()=>{
 const base='android/app/src/main/java/br/com/staelrichard/configure/'
 const [p,credential,activity,bridge,manifest,probe,xml]=await Promise.all([
 readFile(base+'DeviceProfile.java','utf8'),readFile(base+'CredentialProfile.java','utf8'),readFile(base+'AutomationActivity.java','utf8'),readFile(base+'MainActivity.java','utf8'),
 readFile('android/app/src/main/AndroidManifest.xml','utf8'),readFile(base+'LocalProbe.java','utf8'),readFile('android/app/src/main/res/xml/network_security_config.xml','utf8')])
 assert.ok(p.includes('maxprint-1200gm-fxs')&&p.includes('"192.168.10.1"')&&p.includes('factory.equals(p.optString("factoryIp"))'))
 assert.ok(credential.includes('"configure_profile_"+model')&&credential.includes('"configure_profile_private"'))
 assert.ok(bridge.includes('CredentialProfile.clear(this,request.optString("modelKey"))'))
 assert.ok(activity.includes('ip=DeviceProfile.startIp(job)')&&activity.includes("ip.substring(0,ip.lastIndexOf('.')+1)"))
 assert.ok(probe.includes('192.168.10.1')&&xml.includes('192.168.10.1'))
 assert.ok(![activity,bridge,manifest].some(x=>x.includes('FLAG_SECURE')))
})

test('MAXPRINT retains factory credential until late password is submitted, proves fresh login before save',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 assert.ok(java.includes('if(current==0&&!deferredPassword&&"/formAdminPSK.asp".equals(p))'))
 assert.ok(java.includes('if(deferredPassword)return (resumeAfterLogin||latePasswordAttempted||latePasswordConfirmed)?"newPassword":"adminPassword"'))
 assert.ok(java.includes('if(deferredPassword&&!resumeAfterLogin&&!latePasswordConfirmed)'))
 assert.ok(java.includes('current=1;load("latePassword",path("latePassword"),"prepare");return;'))
 assert.ok(java.includes('if(op.equals("latePassword"))return "/mgm_usr_user.asp"'))
 assert.ok(java.includes('latePasswordConfirmed=true;states[1]="done"'))
 assert.ok(java.includes('CookieManager.getInstance().removeAllCookies(ok->{if(!finished)load("loginPrepare"'))
 assert.ok(java.includes('if(!"authenticated".equals(code))'))
 assert.ok(java.indexOf('if(remoteRequested&&(!firewallConfirmed||!remoteConfirmed))')<java.indexOf('if(deferredPassword&&!resumeAfterLogin&&!latePasswordConfirmed)'))
})

test('MAXPRINT finishes only after save response and fresh login, without post-save reconnect',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 const ui=await readFile('src/pages/Automate.tsx','utf8')
 assert.ok(java.includes('finishMaxprintSave();return;'))
 assert.ok(java.includes('(!resumeAfterLogin&&!latePasswordConfirmed)'))
 const method=java.split('private void finishMaxprintSave(){')[1].split('private void pauseReboot(){')[0]
 assert.ok(method.includes('mark("done"')&&method.includes('complete("Configuração concluída")')&&!method.includes('offerReconnect'))
 assert.ok(java.includes('else if(deferredPassword)stop("save_unconfirmed"'))
 assert.ok(ui.includes("?'completed':'experimental'"))
})

test('MAXPRINT early WAN resume is model-specific, does not imply new password or WAN deletion',async()=>{
 const ui=await readFile('src/pages/Automate.tsx','utf8')
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 const job=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationJob.java','utf8')
 assert.ok(ui.includes('maxprintResumeWan:latePassword&&!resume&&maxprintResumeWan'))
 assert.ok(ui.includes('deleteOriginal:deleteOriginal&&!resumeExistingWan'))
 assert.ok(java.includes('resumeAfterWan=(resumeAfterLogin||(deferredPassword&&job.optBoolean("maxprintResumeWan",false)))'))
 assert.ok(job.includes('earlyWan&&(!DeviceProfile.passwordAtEnd'))
 assert.ok(java.includes('if(resumeAfterWan){states[11]="cancelled"'))
})

test('MAXPRINT regulatory profile is gated by native model and passed to WLAN verification',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 assert.ok(java.includes('deferredPassword=DeviceProfile.passwordAtEnd(job.optString("modelKey"))'))
 assert.ok(java.includes('getJSONObject("modelUpdate").getString("wifiPolicy")'))
})

test('Model updates validate exact schema, revisions and independent local storage; rollback restores default',async()=>{
 const p=await load('src/adapters/modelUpdates.ts')
 const map=new Map();globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
 try{
  const original=p.getModelUpdate('vsol-2802')
  const update={schema:1,model:'vsol-323h',revision:2,wifiPolicy:'global-selector-preserve',wanPolicy:'voip-internet'}
  assert.deepEqual(p.importModelUpdate(JSON.stringify(update)),update)
  assert.deepEqual(p.getModelUpdate('vsol-323h'),update)
  assert.deepEqual(p.getModelUpdate('vsol-2802'),original)
  assert.throws(()=>p.importModelUpdate(JSON.stringify(update)))
  for(const bad of [{...update,revision:3,code:'evil'},{...update,revision:3,wifiPolicy:'unknown'},{...update,model:'other'},{...update,revision:'3'}])assert.throws(()=>p.importModelUpdate(JSON.stringify(bad)))
  p.resetModelUpdate('vsol-323h');assert.equal(p.getModelUpdate('vsol-323h').revision,1)
 }finally{delete globalThis.localStorage}
})
test('WAN-only validation permits blank Wi-Fi, and does not skip WAN input',async()=>{
 const v=await load('src/utils/validation.ts')
 const p={pppoeUser:'u',pppoePassword:'p',vlan:'100',ssid:'',wifiPassword:''}
 assert.deepEqual(v.validateParameters(p,true),[])
 assert.ok(v.validateParameters(p).length>0)
 assert.ok(v.validateParameters({...p,vlan:'4095'},true).length>0)
})
test('WAN-only native state machine uses current address and saves without WLAN or firewall mutation',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationActivity.java','utf8')
 const job=await readFile('android/app/src/main/java/br/com/staelrichard/configure/AutomationJob.java','utf8')
 assert.ok(java.includes('if(wanOnly){current=3;load("wanUpdate"'))
 assert.ok(java.includes('case 3: if(wanOnly){startSave();break;}'))
 assert.ok(java.includes('offerReconnect(!wanOnly,'))
 assert.ok(job.includes('if(!p.optBoolean("saveDefault",false))return false'))
 assert.ok(job.includes('if(!wanOnly&&!p.optBoolean("remoteLab",false))return false'))
})
test('Native model import uses Android scoped document picker, no WebView content access',async()=>{
 const java=await readFile('android/app/src/main/java/br/com/staelrichard/configure/MainActivity.java','utf8')
 assert.ok(java.includes('Intent.ACTION_OPEN_DOCUMENT'))
 assert.ok(java.includes('bytes.size()+n>8192'))
 assert.ok(java.includes('setAllowContentAccess(false)'))
 assert.ok(java.includes('new JSONObject(value)'))
 globalThis.window={}
 const n=await load('src/services/native.ts')
 window.ConfigureNative={onmessage:null,postMessage(raw){const r=JSON.parse(raw);assert.equal(r.type,'profileImport');queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,kind:'profile_file',profileText:'{}'})}))}}
 try{assert.equal(await n.nativePickModelUpdate(),'{}')}finally{delete globalThis.window}
})
