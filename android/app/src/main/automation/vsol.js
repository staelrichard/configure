// Executed only in the dedicated ONT WebView at the expected local origin.
// Results contain fixed diagnostic codes, never values, HTML, tokens or credentials.
(function run(step, data) {
  'use strict';
  const endpoints={login:'/boaform/admin/formLogin',password:'/boaform/admin/formLogPassCheck',wan:'/boaform/admin/formEthernet',wifi:'/boaform/admin/formWlanSetup',security:'/boaform/admin/formWlEncrypt',lan:'/boaform/formDhcpServer',firewall:'/boaform/admin/formFirewall',remote:'/boaform/formSAC'};
  const result=(code)=>({code});
  const safeHost=location.protocol==='http:'&&['192.168.1.1','192.168.10.1','192.168.200.254'].includes(location.hostname)&&!location.port;
  if(!safeHost)return result('origin');
  function form(key){
    const found=[...document.forms].filter(f=>{
      const a=new URL(f.getAttribute("action")||"",location.href);
      return a.origin===location.origin&&(key==='save'?/^\/boaform\/(?:admin\/)?formMgmCurrToDfConfig$/.test(a.pathname):a.pathname===endpoints[key])&&!a.search&&(f.getAttribute('method')||'get').toLowerCase()==='post';
    });
    if(found.length!==1)throw Error('form_'+key);
    const f=found[0], t=one(f,'csrftoken');
    if(!t.value)throw Error('token');
    return f;
  }
  function all(f,name){return [...f.elements].filter(e=>e.name===name);}
  function one(f,name){const a=all(f,name);if(a.length!==1)throw Error('field_'+name);return a[0];}
  function visible(e){return !e.disabled&&e.type!=='hidden'&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';}
  function set(f,name,value,requireVisible=false){
    const a=all(f,name);if(!a.length)throw Error('field_'+name);
    if(a.every(e=>e.type==='radio')){
      const r=a.find(e=>e.value===value&&!e.disabled&&(!requireVisible||visible(e)));
      if(!r)throw Error('option_'+name);
      if(!r.checked)r.click();
      if(!r.checked)throw Error('value_'+name);return;
    }
    if(a.length!==1)throw Error('field_'+name);
    const e=a[0];if(e.disabled||(requireVisible&&!visible(e)))throw Error('inactive_'+name);
    if(e.type==='checkbox'){const v=String(value).toLowerCase();if(v!=='on'&&v!=='off')throw Error('option_'+name);if(e.checked!==(v==='on'))e.click();if(e.checked!==(v==='on'))throw Error('value_'+name);return;}
    if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===value&&!o.disabled))throw Error('option_'+name);
    if(e.value===value)return;
    e.value=value;
    e.dispatchEvent(new Event('input',{bubbles:true}));
    e.dispatchEvent(new Event('change',{bubbles:true}));
    if(e.value!==value)throw Error('value_'+name);
  }
  function button(f,kind){
    // Exact control names observed in the real V2802DAC 0.4.0 diagnostic.
    const names={wan:'applyWan',wanDelete:'rmWan',wifi:'save',security:'save',remote:'set',firewall:'apply'};
    const name=names[kind];
    if(name){
      const mapped=all(f,name);
      if(mapped.length){
        const candidates=mapped.filter(e=>visible(e)&&/^(submit|button|image)$/.test(e.type));
        if(mapped.length!==1||candidates.length!==1)throw Error('button_'+kind);
        return candidates[0];
      }
    }
    const words={login:/^(entrar|login|log in|sign in)$/i,password:/^(aplicar mudanças|aplicar alterac(?:ões|oes)|apply changes|apply|save|salvar)$/i,wan:/^(adicionar|add|aplicar mudanças|apply changes|apply|salvar|save)$/i,wifi:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i,security:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i,lan:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i,wanDelete:/^(excluir|delete|remove|remover)$/i,save:/^(salvar atual como padrão|salvar como o padrão|save as default|save current as default)$/i,remote:/^(aplicar mudanças|apply changes|apply|salvar|save|submeter)$/i,firewall:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i};
    const candidates=[...f.elements].filter(e=>visible(e)&&(/^(submit|button|image)$/.test(e.type))&&words[kind].test((e.value||e.innerText||e.alt||'').trim()));
    if(candidates.length!==1)throw Error('button_'+kind);
    return candidates[0];
  }
  function send(f,key){const b=button(f,key);if(premature)throw Error('premature_submit');setTimeout(()=>b.click(),150);return result('submitted');}
  // MAXPRINT firmware may omit the VSOL button name. Resolve only a unique
  // visible apply/add control belonging to the exact, already validated WAN form.
  function wanControlLabel(e){
    const text=e.tagName==='BUTTON'?(e.innerText||e.textContent||e.value||''):(e.value||e.innerText||e.alt||'');
    return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
  }
  const wanApplyLabel=/^(adicionar|adicionar wan|adicionar conexao|adicionar nova conexao|add|add wan|add connection|aplicar|aplicar mudancas|aplicar alteracoes|aplicar alteracoes wan|aplicar mudancas wan|apply|apply changes|apply wan|salvar|save)$/;
  const destructiveControl=/delete|remove|remover|excluir|apagar|reset|restore|cancel|reboot|rmwan|delwan/i;
  function safeWanButton(f,b){
    if(form('wan')!==f||!visible(b)||!['button','submit'].includes(b.type)||b.form!==f)return false;
    if(destructiveControl.test(String(b.name||'')+' '+String(b.id||'')+' '+wanControlLabel(b)))return false;
    if(f.getAttribute('target')&&!['_self',''].includes(f.getAttribute('target')))return false;
    if(/multipart/i.test(f.getAttribute('enctype')||'')||[...f.elements].some(e=>e.type==='file'))return false;
    if(b.getAttribute&&['formaction','formmethod','formtarget','formenctype'].some(n=>b.getAttribute(n)!==null))return false;
    return true;
  }
  function maxprintWanButton(f){
    const named=all(f,'applyWan');
    if(named.length){
      if(named.length!==1||!safeWanButton(f,named[0]))throw Error('button_wan');
      return named[0];
    }
    const candidates=[...f.elements].filter(e=>safeWanButton(f,e)&&wanApplyLabel.test(wanControlLabel(e)));
    if(candidates.length!==1)throw Error('button_wan');
    return candidates[0];
  }
  function wanButton(f,maxprint){
    return maxprint?maxprintWanButton(f):button(f,'wan');
  }
  // Diagnostic records only structure and fixed categories, not arbitrary
  // labels, input values, onclick code, tokens or credentials.
  function describeWanButtons(f){
    const items=[...f.elements].filter(e=>['button','submit','image','reset'].includes(e.type));
    return items.slice(0,12).map(e=>{
      const label=wanControlLabel(e);
      const kind=destructiveControl.test(String(e.name||'')+' '+String(e.id||'')+' '+label)?'excluir-ou-outro':wanApplyLabel.test(label)?'aplicar-adicionar':'outro';
      const name=/^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(e.name||'')?e.name:'sem-nome';
      return name+'/'+e.type+'/'+kind+'/'+(visible(e)?'visivel':'inativo')+'/'+(e.form===f?'form-wan':'sem-vinculo');
    }).join(', ')||'nenhum botao interno';
  }
  // The firmware may initialize action to a different value until applyWan runs.
  // Authorize exactly one submission, only AFTER its own handler sets action=sv.
  function sendWan(f,expected,maxprint=false){
    const b=wanButton(f,maxprint);
    if((!maxprint&&b.name!=='applyWan')||!proto||premature)throw Error('button_wan');
    window.__configureWanCommit='pending';
    setTimeout(()=>{
      let committed=false;
      function authorize(target,submitter){
        if(committed)return false;
        try{
          if(target!==f||form('wan')!==f||(maxprint&&((submitter&&submitter!==b)||maxprintWanButton(f)!==b))){window.__configureWanCommit='blocked_target';return false;}
          if(one(f,'action').value!=='sv'){window.__configureWanCommit='blocked_action';return false;}
          for(const [n,v] of Object.entries(expected)){
            const es=all(f,n);
            const valid=es.every(e=>e.type==='radio')?es.some(e=>e.checked&&e.value===v&&!e.disabled):
              es.length===1&&!es[0].disabled&&(es[0].type==='checkbox'?es[0].checked===(String(v).toLowerCase()==='on'):es[0].value===v);
            if(!valid){window.__configureWanCommit='blocked_values';return false;}
          }
          if(!one(f,'encodePppUserName').value||!one(f,'encodePppPassword').value){window.__configureWanCommit='blocked_encoding';return false;}
          committed=true;window.__configureWanCommit='authorized';return true;
        }catch(_){window.__configureWanCommit='blocked_form';return false;}
      }
      proto.submit=function(){if(authorize(this))return originalSubmit.call(this);};
      document.addEventListener('submit',e=>{
        if(!authorize(e.target,e.submitter)){e.preventDefault();e.stopImmediatePropagation();}
      },true);
      try{b.click();}catch(_){if(!committed&&window.__configureWanCommit==='pending')window.__configureWanCommit='click_error';}
    },150);
    return result('submitted');
  }
  function safeSaveTarget(f,b){
    if(form('save')!==f||all(f,'csrftoken').length!==1||!one(f,'csrftoken').value)return false;
    if([...f.elements].some(e=>e.type==='file'))return false;
    if(/multipart/i.test(f.getAttribute('enctype')||''))return false;
    if(b.getAttribute&&['formaction','formmethod','formtarget','formenctype'].some(n=>b.getAttribute(n)!==null))return false;
    if(f.getAttribute('target')&&!['_self',''].includes(f.getAttribute('target')))return false;
    return button(f,'save')===b;
  }
  function sendSave(f){
    const b=button(f,'save');
    if(!proto||premature||!safeSaveTarget(f,b))throw Error('form_save');
    window.__configureSaveCommit='pending';
    setTimeout(()=>{
      let committed=false;
      function authorize(target,submitter){
        if(committed)return false;
        try{
          if(target!==f||(submitter&&submitter!==b)||!safeSaveTarget(f,b)){window.__configureSaveCommit='blocked_form';return false;}
          committed=true;window.__configureSaveCommit='authorized';return true;
        }catch(_){window.__configureSaveCommit='blocked_form';return false;}
      }
      proto.submit=function(){if(authorize(this,null))return originalSubmit.call(this);};
      document.addEventListener('submit',e=>{if(!authorize(e.target,e.submitter)){e.preventDefault();e.stopImmediatePropagation();}},true);
      try{b.click();}catch(_){if(!committed&&window.__configureSaveCommit==='pending')window.__configureSaveCommit='click_error';}
    },150);
    return result('submitted');
  }
  // MAXPRINT: captured GET /mgm_usr_user.asp. Identify the live, labelled form,
  // never infer the field names or hard-code an unobserved POST endpoint.
  function managementPassword(data){
    if(new URL(location.href).pathname!=='/mgm_usr_user.asp'||data.latePasswordAuthorized!==true)throw Error('form_management_password');
    const label=e=>{
      const row=e.closest&&e.closest('tr');
      const text=row&&row.cells&&row.cells.length>=2?row.cells[0].textContent:'';
      return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/:$/,'').trim();
    };
    const matches=[];
    for(const f of document.forms){
      const action=new URL(f.getAttribute('action')||'',location.href);
      if(action.origin!==location.origin||action.search||action.hash||!/^\/boaform\/(?:admin\/)?form[A-Za-z0-9_]+$/.test(action.pathname)||(f.getAttribute('method')||'get').toLowerCase()!=='post')continue;
      if(f.getAttribute('target')&&!['_self',''].includes(f.getAttribute('target')))continue;
      if(/multipart/i.test(f.getAttribute('enctype')||''))continue;
      const elements=[...f.elements];
      if(elements.some(e=>e.type==='file'))continue;
      const locked=elements.filter(e=>e.type==='text'&&(e.disabled||e.readOnly)&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&/^(nome do usuario|nome de usuario|usuario|user name|username)$/.test(label(e))&&e.value===data.admin);
      const fields=elements.filter(e=>e.type==='password');
      if(locked.length!==1||fields.length!==3||!fields.every(e=>visible(e)&&!e.readOnly&&e.name&&all(f,e.name).length===1))continue;
      const old=fields.filter(e=>/^(senha antiga|senha atual|old password|current password)$/.test(label(e)));
      const next=fields.filter(e=>/^(nova senha|new password)$/.test(label(e)));
      const confirm=fields.filter(e=>/^(confirme a senha|confirmar senha|confirmacao da senha|confirm password)$/.test(label(e)));
      const buttons=elements.filter(e=>visible(e)&&/^(submit|button)$/.test(e.type)&&/^(aplicar mudancas|aplicar alteracoes|apply changes)$/.test(String(e.value||e.innerText||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()));
      const tokens=all(f,'csrftoken');
      if(old.length!==1||next.length!==1||confirm.length!==1||buttons.length!==1||tokens.length>1||(tokens.length===1&&!tokens[0].value))continue;
      const b=buttons[0];
      if(b.getAttribute&&['formaction','formmethod','formtarget','formenctype'].some(n=>b.getAttribute(n)!==null))continue;
      matches.push({f,action:action.href,old:old[0],next:next[0],confirm:confirm[0],button:b});
    }
    if(matches.length!==1)throw Error('form_management_password');
    return matches[0];
  }
  function sendManagementPassword(data){
    const c=managementPassword(data),n=data.newPassword;
    if(typeof n!=='string'||n.length<6||n.length>16||n===data.adminPassword||[/[a-z]/,/[A-Z]/,/[0-9]/,/[^a-zA-Z0-9]/].filter(r=>r.test(n)).length<2)return result('management_password_policy');
    set(c.f,c.old.name,data.adminPassword,true);set(c.f,c.next.name,n,true);set(c.f,c.confirm.name,n,true);
    if(premature||!proto)throw Error('premature_submit');
    window.__configurePasswordCommit='pending';
    setTimeout(()=>{
      let committed=false;
      function authorize(target,submitter){
        if(committed)return false;
        try{
          const now=managementPassword(data);
          if(target!==c.f||now.f!==c.f||now.action!==c.action||now.button!==c.button||(submitter&&submitter!==c.button)||now.old!==c.old||now.next!==c.next||now.confirm!==c.confirm||c.old.value!==data.adminPassword||c.next.value!==n||c.confirm.value!==n){window.__configurePasswordCommit='blocked_form';return false;}
          committed=true;window.__configurePasswordCommit='authorized';return true;
        }catch(_){window.__configurePasswordCommit='blocked_form';return false;}
      }
      proto.submit=function(){if(authorize(this,null))return originalSubmit.call(this);};
      document.addEventListener('submit',e=>{if(!authorize(e.target,e.submitter)){e.preventDefault();e.stopImmediatePropagation();}},true);
      try{c.button.click();}catch(_){if(!committed)window.__configurePasswordCommit='click_error';}
    },150);
    return result('submitted');
  }
  const same=(f,n,v)=>one(f,n).value===v;
  const read=(f,n)=>one(f,n).value;
  // Prevent automatic submit invoked by change handlers during preparation.
  // Allow the firmware's original click handler only after all checks have passed.
  const proto=typeof HTMLFormElement!=='undefined'?HTMLFormElement.prototype:null;
  const originalSubmit=proto&&proto.submit, originalRequestSubmit=proto&&proto.requestSubmit;
  let premature=false;
  const guard=e=>{premature=true;e.preventDefault();e.stopImmediatePropagation();};
  const block=()=>{premature=true;};
  if(proto){proto.submit=block;if(originalRequestSubmit)proto.requestSubmit=block;document.addEventListener('submit',guard,true);}
  function restore(){if(proto){proto.submit=originalSubmit;if(originalRequestSubmit)proto.requestSubmit=originalRequestSubmit;document.removeEventListener('submit',guard,true);}}
  // Radio selection is performed by the firmware's observed GET
  // /boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx=1
  // Never patch the hidden radio fields. Inspect only the returned form.
  function checkRadio(f,idx,basic){
    if(!['0','1'].includes(idx))throw Error('band_selection');
    const actual=read(f,'wlan_idx');
    if(actual!==idx)return 'band_selection_expected_'+idx+'_actual_'+(['0','1'].includes(actual)?actual:'unknown');
    if(basic){
      const support=read(f,'Band2G5GSupport');
      if(support!==(idx==='1'?'1':'2'))return 'band_support_mismatch';
    }
    return '';
  }
  // MAXPRINT presents a visible region selector instead of VSOL's regDomain.
  // Recognize the technician-observed Global label without guessing its value,
  // modifying the domain, or forcing a channel/DFS policy from another model.
  // HG323DAC reports both a visible Global selector and a hidden firmware
  // value. Never infer the hidden numeric mapping from the displayed label.
  // Require the observed label and preserve both controls exactly.
  function wifiDomain323(f){
    const actual=all(f,'regDomain'), demo=all(f,'regdomain_demo');
    if(actual.length!==1||actual[0].type!=='hidden'||!/^\d{1,3}$/.test(actual[0].value))throw Error('regulatory_domain_hidden');
    if(demo.length!==1||demo[0].tagName!=='SELECT'||!demo[0].options||!demo[0].getClientRects().length||getComputedStyle(demo[0]).visibility==='hidden')throw Error('regulatory_domain_selector');
    const e=demo[0], selected=[...e.options].filter(o=>o.value===e.value);
    if(selected.length!==1||!/^\s*(?:\(14\)\s*)?global\s*$/i.test(selected[0].textContent||selected[0].text||''))throw Error('regulatory_domain_label');
    return JSON.stringify([actual[0].value,e.value]);
  }
  function wifiDomain(f,maxprint){
    if(!maxprint){
      if(!same(f,'regDomain','14'))throw Error('regulatory_domain');
      return 'vsol:14';
    }
    const actual=all(f,'regDomain'), demo=all(f,'regdomain_demo');
    if(actual.length>1||demo.length>1)throw Error('regulatory_domain');
    if(actual.length&&actual[0].value!=='14')throw Error('regulatory_domain');
    if(!demo.length){
      if(actual.length)return 'regDomain:14';
      throw Error('field_regdomain_demo');
    }
    const e=demo[0];
    if(e.tagName!=='SELECT'||!e.options||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')throw Error('regulatory_domain');
    const selected=[...e.options].filter(o=>o.value===e.value);
    if(selected.length!==1||!/^\s*(?:\(14\)\s*)?global\s*$/i.test(selected[0].textContent||selected[0].text||''))throw Error('regulatory_domain');
    return 'regdomain_demo:'+e.value;
  }
  function remoteControls(f){
    // Exact names confirmed by the real 0.4.0 report; don't change other protocols/IP ACLs.
    if(['l_web','w_web','w_web_port'].some(n=>all(f,n).length)){
      const lan=one(f,'l_web'),wan=one(f,'w_web'),port=one(f,'w_web_port');
      if(lan.type!=='checkbox'||wan.type!=='checkbox'||!['text','number'].includes(port.type)||![lan,wan].every(visible)||!port.getClientRects().length)throw Error('remote_controls');
      return {lan,wan,port};
    }
    // Resolve semantically only from an actual HTTP row and exact table headers.
    // No guessed field names or broad checkbox operations.
    const candidates=[];
    for(const table of f.querySelectorAll('table')){
      const rows=[...table.rows], headers=rows.filter(r=>{
        const t=[...r.cells].map(c=>c.innerText.trim().toUpperCase());
        return t.includes('LAN')&&t.includes('WAN');
      });
      if(headers.length!==1)continue;
      const heading=[...headers[0].cells].map(c=>c.innerText.trim().toUpperCase());
      const httpRows=rows.filter(r=>[...r.cells].some(c=>c.innerText.trim().toUpperCase()==='HTTP'));
      if(httpRows.length!==1||httpRows[0].cells.length!==heading.length)continue;
      const row=httpRows[0],lanCell=row.cells[heading.indexOf('LAN')],wanCell=row.cells[heading.indexOf('WAN')];
      if(!lanCell||!wanCell)continue;
      const lan=[...lanCell.querySelectorAll('input[type=checkbox]')],wan=[...wanCell.querySelectorAll('input[type=checkbox]')];
      if(lan.length!==1||wan.length!==1||!visible(lan[0])||!visible(wan[0]))continue;
      const ports=[...f.elements].filter(e=>{
        if(!visible(e)||!['text','number'].includes(e.type))return false;
        const label=[...(e.labels||[])].map(l=>l.innerText.trim()).join(' ');
        return /^(porta wan|wan port|porta http wan|wan http port)$/i.test(label);
      });
      const portCol=heading.findIndex(t=>/^(PORTA WAN|WAN PORT|PORTA|PORT)$/.test(t));
      if(portCol>=0){for(const e of row.cells[portCol].querySelectorAll('input[type=text],input[type=number]'))if(visible(e)&&!ports.includes(e))ports.push(e);}
      if(ports.length===1)candidates.push({lan:lan[0],wan:wan[0],port:ports[0]});
    }
    if(candidates.length!==1)throw Error('remote_controls');
    const c=candidates[0];
    if([c.lan,c.wan,c.port].some(e=>!e.name||e.form!==f||all(f,e.name).length!==1))throw Error('remote_controls');
    return c;
  }
  function wanRow(data){return [...document.querySelectorAll('tr')].some(r=>{const cells=[...r.cells].map(c=>c.innerText.trim());return r.getClientRects().length>0&&cells.includes(data.pppoeUser)&&cells.includes(data.vlan)&&cells.some(t=>/pppoe/i.test(t));});}
  function wanOptions(f){
    const e=one(f,'lkname');
    if(e.tagName!=='SELECT')throw Error('field_lkname');
    return [...e.options].filter(o=>!o.disabled&&o.value!=='new'&&o.value!==''&&/^[A-Za-z0-9_.-]{1,64}$/.test(o.value));
  }
  function displayInternet(o){return /internet/i.test(o.textContent||o.text||'')&&!/tr069|tr-069|voip|iptv|management|acs/i.test(o.textContent||o.text||'');}
  // Resolve the combined service from the actual selectable label, not a guessed code.
  function voiceServiceLabel(text){return /^voip[\s_+/-]+internet$/i.test(String(text||'').trim());}
  function voiceServiceValue(f){
    const e=one(f,'applicationtype');
    if(e.tagName!=='SELECT'||!visible(e))throw Error('field_applicationtype');
    const matches=[...e.options].filter(o=>!o.disabled&&voiceServiceLabel(o.textContent||o.text));
    if(matches.length!==1||!matches[0].value||[...e.options].filter(o=>o.value===matches[0].value).length!==1)throw Error('option_voip_internet');
    return matches[0].value;
  }
  function matchesVoiceService(f){return read(f,'applicationtype')===voiceServiceValue(f);}
  function displayVoiceInternet(o){
    const label=String(o.textContent||o.text||'');
    // HG323DAC FW V2.3.00-230609 uses VOICE_INTERNET in connection names,
    // but VOIP_INTERNET in the actual service selector. Both name variants are valid.
    return /(?:^|[^a-z0-9])(?:voip|voice)[\s_+/-]+internet(?:$|[^a-z0-9])/i.test(label)&&!/tr069|tr-069|iptv|management|acs/i.test(label);
  }
  function selectedWanMatches(f,data,options){
    const selected=read(f,'lkname');
    return selected!=='new'&&options.some(o=>o.value===selected&&(data.voipInternet?displayVoiceInternet(o):!data.maxprintWan||displayInternet(o)))&&(!data.voipInternet||matchesVoiceService(f))&&read(f,'pppUsername')===data.pppoeUser&&read(f,'vid')===data.vlan&&all(f,'ipmode').some(e=>e.value==='2'&&(e.type!=='radio'||e.checked));
  }
  function inspect(){
    const keys=Object.keys(endpoints).concat('save'), parts=[];
    for(const key of keys){
      const fs=[...document.forms].filter(f=>{const a=new URL(f.getAttribute('action')||'',location.href);return a.origin===location.origin&&(key==='save'?/^\/boaform\/(?:admin\/)?formMgmCurrToDfConfig$/.test(a.pathname):a.pathname===endpoints[key])});
      for(const f of fs.slice(0,2)){
        const names=[...new Set([...f.elements].map(e=>e.name).filter(n=>typeof n==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(n)))].slice(0,55);
        const controls=[...f.elements].filter(e=>/^(applyWan|rmWan|save|set|apply|lkname|wlanBand2G5GSelect|wlan_idx|regDomain|regdomain_demo|band|chanwid|chan|l_web|w_web|w_web_port|pppUsername|pppPassword|action|itfGroup)$/.test(e.name||'')).map(e=>e.name+'/'+String(e.type||e.tagName||'unknown').replace(/[^a-zA-Z0-9_-]/g,'')+(e.disabled?'/disabled':'')+(e.tagName==='SELECT'?'/options'+e.options.length:''));
        const radio=all(f,'wlan_idx'), sel=all(f,'wlanBand2G5GSelect');
        const id=e=>['0','1'].includes(e.value)?e.value:'unknown';
        const support=all(f,'Band2G5GSupport');
        const bands=radio.length===1?' | indice radio: '+id(radio[0])+(sel.length===1?' | seletor radio: '+id(sel[0]):'')+(support.length===1?' | suporte radio: '+(['1','2'].includes(support[0].value)?support[0].value:'unknown'):''):'';
        parts.push(key+': '+(key==='wan'?'botoes WAN: '+describeWanButtons(f)+' | ':'')+names.join(', ')+(controls.length?' | controles: '+controls.join(', '):'')+bands);
      }
    }
    const out=parts.join(' | ').slice(0,1200);
    return {code:'inspected',fields:out||'Nenhum formulário mapeado encontrado'};
  }
  try{
    if(step==='inspect')return inspect();
    if(step==='loginProof'){form('wan');return result('authenticated');}
    if(step==='latePassword')return sendManagementPassword(data);
    if(step==='remote'||step==='remoteVerify'||step==='remoteAudit'){
      const f=form('remote'),c=remoteControls(f);
      const port=/^[0-9]{1,5}$/.test(c.port.value)&&Number(c.port.value)>=1&&Number(c.port.value)<=65535?String(Number(c.port.value)):'unknown';
      const lan=c.lan.checked===true,wan=c.wan.checked===true;
      if(step==='remoteAudit')return {code:'remote_audit',lan,wan,port};
      if(step==='remoteVerify')return result(lan&&wan&&port==='8080'?'verified':'remote_lan_'+(lan?'on':'off')+'_wan_'+(wan?'on':'off')+'_port_'+port);
      if(data.remoteAuthorized!==true||data.firewallConfirmed!==true)return result('remote_prerequisite');
      if(lan&&wan&&port==='8080')return result('verified');
      button(f,'remote');
      set(f,c.lan.name,'on',true);set(f,c.wan.name,'on',true);set(f,c.port.name,'8080',true);
      if(!c.lan.checked||!c.wan.checked||c.port.value!=='8080')throw Error('remote_controls');
      return send(f,'remote');
    }
    if(step==='firewall'||step==='firewallVerify'){
      const f=form('firewall');
      const low=all(f,'filterLevel').some(e=>e.value==='0'&&(e.type!=='radio'||e.checked)&&!e.disabled);
      if(step==='firewallVerify')return result(low?'verified':'unknown_firewall');
      if(data.remoteAuthorized!==true)return result('firewall_not_authorized');
      if(low)return result('verified');
      button(f,'firewall');set(f,'filterLevel','0',true);return send(f,'firewall');
    }
    if(step==='save'){
      if(data.saveAuthorized!==true)return result('save_not_authorized');
      if(new URL(location.href).pathname!=='/mgm_config_file.asp')return result('save_page');
      const f=form('save');return sendSave(f);
    }
    if(step==='wanSnapshot'){
      const f=form('wan'),o=wanOptions(f);
      return {code:!data.voipInternet&&o.length===1&&displayInternet(o[0])?'wan_candidate':'wan_candidate_unknown',candidate:!data.voipInternet&&o.length===1&&displayInternet(o[0])?o[0].value:'',options:o.map(e=>e.value).slice(0,32)};
    }
    if(step==='wanDelete'||step==='wanDeleteVerify'){
      if(data.resumeAfterWan===true||data.voipInternet===true)return result('wan_candidate_unknown');
      const f=form('wan'),opts=wanOptions(f);
      const original=opts.find(o=>o.value===data.originalWan);
      const others=opts.filter(o=>o.value!==data.originalWan);
      if(step==='wanDeleteVerify')return result(!original&&others.length===1&&others[0].value===data.newWan&&wanRow(data)?'verified':'unknown_wan_delete');
      if(!original||!displayInternet(original)||others.length!==1||!displayInternet(others[0])||others[0].value!==data.newWan)throw Error('wan_candidate_unknown');
      button(f,'wanDelete');set(f,'lkname',data.originalWan,true);
      if(!same(f,'lkname',data.originalWan))throw Error('wan_candidate_unknown');
      return send(f,'wanDelete');
    }
    if(step==='wanDeletePlan'){
      if(data.voipInternet===true)return result('wan_candidate_unknown');
      const f=form('wan'),opts=wanOptions(f),old=opts.find(o=>o.value===data.originalWan),others=opts.filter(o=>o.value!==data.originalWan);
      if(!old||!displayInternet(old)||others.length!==1||!displayInternet(others[0]))return result('wan_candidate_unknown');
      return {code:'wan_delete_ready',candidate:others[0].value};
    }
    if(step==='loginPrepare'||step==='loginSend'||step==='loginFill'){
      const f=form('login');one(f,'username');one(f,'psd');
      set(f,'username1',data.admin,true);const p=one(f,'psd1');if(p.type!=='password')throw Error('field_psd1');set(f,'psd1',data.adminPassword,true);
      const c=one(f,'verification_code');if(!visible(c))throw Error('field_verification_code');button(f,'login');
      const length=Number(c.maxLength)>=4&&Number(c.maxLength)<=8?Number(c.maxLength):0;
      const valid=v=>typeof v==='string'&&/^[A-Za-z0-9]{4,8}$/.test(v)&&(!length||v.length===length);
      if(step==='loginFill'){
        if(!valid(data.captchaCode))return result('captcha');
        set(f,'verification_code',data.captchaCode,true);return result('captcha_ready');
      }
      if(step==='loginPrepare'){
        if(data.autoCaptcha===true){
          // Only the displayed verification challenge. Never read hidden codes or tokens.
          const rendered=new Set(all(f,'Create_Code'));
          if(typeof document.querySelectorAll==='function'){
            for(const e of document.querySelectorAll('[id="Create_Code"],[id="checkCode"],[id="captchaCode"]'))rendered.add(e);
          }
          const displayed=e=>e.type!=='hidden'&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
          const codes=[...rendered].filter(e=>e!==c&&displayed(e)&&(e.type==='button'||e.readOnly===true||e.disabled===true||['SPAN','DIV','LABEL'].includes(e.tagName))).map(e=>String(e.value||e.textContent||'').trim()).filter(valid);
          if(codes.length===1){set(f,'verification_code',codes[0],true);return result('captcha_ready');}
          if(typeof document.querySelectorAll==='function'){
            const images=[...document.querySelectorAll('img,canvas')].filter(e=>visible(e)&&/captcha|verification|verify|check.?code|create.?code/i.test([e.id,e.name,e.alt,e.getAttribute('src')].join(' ')));
            if(images.length===1){
              try{
                const e=images[0],canvas=document.createElement('canvas');
                if(e.tagName==='IMG'&&new URL(e.getAttribute('src'),location.href).origin!==location.origin)return result('captcha');
                const w=e.naturalWidth||e.width,h=e.naturalHeight||e.height;
                if(w>=20&&w<=500&&h>=10&&h<=200){
                  canvas.width=w*2;canvas.height=h*2;
                  canvas.getContext('2d').drawImage(e,0,0,canvas.width,canvas.height);
                  const image=canvas.toDataURL('image/png').slice('data:image/png;base64,'.length);
                  if(image.length>0&&image.length<=180000)return {code:'captcha_image',image,length};
                }
              }catch(_){}
            }
          }
        }
        c.focus();return result('captcha');
      }
      if(!c.value.trim())return result('captcha_empty');return send(f,'login');
    }
    if(step==='password'){
      const f=form('password');button(f,'password');
      for(const [n,v] of [['oldPasswd',data.adminPassword],['newPasswd',data.newPassword],['affirmPasswd',data.newPassword]]){
        if(one(f,n).type!=='password')throw Error('field_'+n);set(f,n,v,true);
      }
      return send(f,'password');
    }
    if(step==='wanUpdate'||step==='wanUpdateVerify'){
      const f=form('wan'),options=wanOptions(f),internet=options.filter(data.voipInternet?displayVoiceInternet:displayInternet);
      const candidate=step==='wanUpdateVerify'?internet.find(o=>o.value===data.wanUpdateId):internet.length===1?internet[0]:null;
      if(!candidate||internet.length!==1)return result('wan_candidate_unknown');
      if(read(f,'lkname')!==candidate.value){
        set(f,'lkname',candidate.value,true);if(premature)throw Error('wan_readback');
        return {code:'wan_selected',candidate:candidate.value};
      }
      const pppoe=all(f,'ipmode').some(e=>e.value==='2'&&(e.type!=='radio'||e.checked));
      const vlan=one(f,'vlan');
      if(!pppoe||vlan.disabled||(vlan.type==='checkbox'?!vlan.checked:!/^on$/i.test(vlan.value)))return result('wan_readback');
      if(data.voipInternet&&!matchesVoiceService(f))return result('unknown_wan_service');
      if(step==='wanUpdateVerify')return result(selectedWanMatches(f,data,options)?'verified':'unknown_wan');
      // Only edit existing Internet PPPoE. No replacement of bindings or defaults.
      one(f,'action');one(f,'encodePppUserName');one(f,'encodePppPassword');
      wanButton(f,data.maxprintWan===true);
      set(f,'vid',data.vlan,true);set(f,'pppUsername',data.pppoeUser,true);set(f,'pppPassword',data.pppoePassword,true);
      const expected={lkname:candidate.value,vid:data.vlan,ipmode:'2',vlan:'on'};
      if(data.voipInternet)expected.applicationtype=voiceServiceValue(f);
      if(!same(f,'lkname',candidate.value)||!same(f,'vid',data.vlan))throw Error('wan_readback');
      return {...sendWan(f,expected,data.maxprintWan===true),candidate:candidate.value};
    }
    if(step==='wan'){
      if(data.resumeAfterWan===true)return result('wan_already_matches');
      const f=form('wan');one(f,'encodePppUserName');one(f,'encodePppPassword');
      if(data.voipInternet&&one(f,'lkname').tagName==='SELECT'&&wanOptions(f).some(displayVoiceInternet))throw Error('wan_voice_exists');
      if(!data.voipInternet&&typeof document.querySelectorAll==='function'&&wanRow(data))throw Error('wan_already_matches');
      if(data.maxprintWan===true&&one(f,'lkname').tagName==='SELECT'&&selectedWanMatches(f,data,wanOptions(f)))throw Error('wan_already_matches');
      one(f,'action');
      // action, itfGroup and encoded credentials are maintained by the original handler.
      if(all(f,'applyWan').length>1)throw Error('button_wan');
      // Creation only. No deletion, no guessing encoded credentials.
      const expected={lkname:'new',lkmode:'1',IpProtocolType:'3',ipmode:'2',napt:'on',vlan:'on',vid:data.vlan,vprio:'0',mtu:'1492',pppCtype:'0',applicationtype:'1',AddrMode:'16',iapd:'ON',iana:'ON'};
      if(data.voipInternet)delete expected.applicationtype;
      for(const [n,v] of Object.entries(expected)){
        const e=all(f,n);if(e.length===1&&e[0].type==='hidden'&&e[0].value!==v)throw Error('hidden_'+n);set(f,n,v);
      }
      if(data.voipInternet){expected.applicationtype=voiceServiceValue(f);set(f,'applicationtype',expected.applicationtype,true);if(!matchesVoiceService(f))throw Error('unknown_wan_service');}
      set(f,'pppUsername',data.pppoeUser,true);set(f,'pppPassword',data.pppoePassword,true);
      if(!same(f,'lkname','new')||!same(f,'vid',data.vlan))throw Error('wan_readback');
      return sendWan(f,expected,data.maxprintWan===true);
    }
    if(step==='wanVerify'){
      // Require a displayed row with user, exact VLAN and PPPoE. Never accept a redirect alone.
      if(!data.voipInternet&&typeof document.querySelectorAll==='function'&&wanRow(data))return result('verified');
      const f=form('wan'), options=wanOptions(f), selected=read(f,'lkname');
      if(data.voipInternet){
        // Do not select an unrelated management WAN or silently accept duplicate voice WANs.
        const candidates=options.filter(displayVoiceInternet);
        if(candidates.length!==1)return result('wan_candidate_unknown');
        const candidate=candidates[0];
        if(selected!==candidate.value){
          const tried=Array.isArray(data.wanTried)?data.wanTried:[];
          if(tried.includes(candidate.value))return result('unknown_wan');
          if(!data.resumeAfterWan&&(!data.wanSnapshotKnown||(data.wanBefore||[]).includes(candidate.value)))return result('unknown_wan');
          set(f,'lkname',candidate.value,true);if(premature)throw Error('wan_readback');
          return {code:'wan_selected',candidate:candidate.value};
        }
        if(!matchesVoiceService(f))return result('unknown_wan_service');
        const vlan=one(f,'vlan');
        if(vlan.disabled||(vlan.type==='checkbox'?!vlan.checked:!/^on$/i.test(vlan.value)))return result('wan_readback');
        return result(selectedWanMatches(f,data,options)?'verified':'unknown_wan');
      }
      if(selectedWanMatches(f,data,options))return result('verified');
      if(data.resumeAfterWan===true){
        // Read-only selection of existing candidates. No creation, removal or submit.
        const tried=Array.isArray(data.wanTried)?data.wanTried:[];
        const candidate=options.find(o=>o.value!==selected&&!tried.includes(o.value));
        if(!candidate||tried.length>=8)return result('unknown_wan');
        set(f,'lkname',candidate.value,true);if(premature)throw Error('wan_readback');
        return {code:'wan_selected',candidate:candidate.value};
      }
      const old=Array.isArray(data.wanBefore)?data.wanBefore:[];
      const ids=options.filter(o=>!old.includes(o.value));
      if(data.wanSnapshotKnown===true&&ids.length===1&&selected!==ids[0].value){
        set(f,'lkname',ids[0].value,true);if(premature)throw Error('wan_readback');
        return result('wan_selected');
      }
      return result('unknown_wan');
    }
    if(step==='radioCheck'){
      const mismatch=checkRadio(form('wifi'),data.band,true);
      return result(mismatch||'radio_confirmed');
    }
    if(step==='wifi'||step==='wifiVerify'){
      const f=form('wifi'), idx=data.band;const mismatch=checkRadio(f,idx,true);if(mismatch)return result(mismatch);
      const settings={band:idx==='1'?'10':'75',mode:'0',ssid:data.ssid+(idx==='1'?'_2.4G':'_5G'),chanwid:idx==='1'?'1':'2',chan:idx==='1'?'6':'52'};
      // MAXPRINT keeps the firmware's existing channel and DFS policy.
      // The VSOL preset remains unchanged.
      const maxprint=data.maxprintWifi===true;
      const voiceWifi=data.vsol323Wifi===true&&maxprint;
      const domain=voiceWifi?wifiDomain323(f):wifiDomain(f,maxprint);
      const initialDfs=voiceWifi?all(f,'dfs_enable').map(e=>e.value):null;
      const currentChannel=maxprint?read(f,'chan'):null;
      if(maxprint){
        if(!currentChannel)throw Error('field_chan');
        delete settings.chan;
      }
      if(step==='wifiVerify')return result(Object.entries(settings).every(([n,v])=>same(f,n,v))?'verified':'unknown_wifi');
      button(f,'wifi');for(const [n,v] of Object.entries(settings))set(f,n,v);
      const prepared=checkRadio(f,idx,true);if(prepared)return result(prepared);
      if(voiceWifi){
        if(wifiDomain323(f)!==domain)throw Error('regulatory_domain_changed');
        if(read(f,'chan')!==currentChannel||JSON.stringify(all(f,'dfs_enable').map(e=>e.value))!==JSON.stringify(initialDfs))throw Error('wifi_channel_changed');
      }else if(maxprint&&(wifiDomain(f,true)!==domain||read(f,'chan')!==currentChannel))throw Error('regulatory_domain');
      return send(f,'wifi');
    }
    if(step==='security'||step==='securityVerify'){
      const f=form('security');const mismatch=checkRadio(f,data.band,false);if(mismatch)return result(mismatch);if(!same(f,'wpaSSID','0'))throw Error('band_selection');
      if(step==='securityVerify'){
        const auth=all(f,'wpaAuth').some(e=>e.value==='psk'&&(e.type!=='radio'||e.checked));
        return result(same(f,'security_method','6')&&auth&&same(f,'pskFormat','0')&&read(f,'pskValue')===data.wifiPassword?'verified':'unknown_security');
      }
      button(f,'security');for(const [n,v] of Object.entries({security_method:'6',wpaAuth:'psk',pskFormat:'0'}))set(f,n,v);
      set(f,'pskValue',data.wifiPassword,true);const prepared=checkRadio(f,data.band,false);if(prepared)return result(prepared);if(!same(f,'wpaSSID','0'))throw Error('band_selection');return send(f,'security');
    }
    if(step==='lan'||step==='lanVerify'){
      const f=form('lan');const settings={uIp:'192.168.200.254',uMask:'255.255.255.0',uDhcpType:'1',dhcpRangeStart:'192.168.200.33',dhcpRangeEnd:'192.168.200.253',ipMaskMode:'0',ulTime:'86400',ipv4landnsmode:'2'};
      if(step==='lanVerify'){
        const ok=Object.entries(settings).every(([n,v])=>all(f,n).some(e=>e.value===v&&(e.type!=='radio'||e.checked)));
        return result(ok?'verified':'unknown_lan');
      }
      button(f,'lan');for(const [n,v] of Object.entries(settings))set(f,n,v);return send(f,'lan');
    }
    return result('invalid_step');
  }catch(e){const m=String(e.message||'');return result(/^(field_|option_|value_|inactive_|hidden_|form_|button_)[a-zA-Z0-9_]{1,42}$/.test(m)||['token','band_selection','regulatory_domain','regulatory_domain_hidden','regulatory_domain_selector','regulatory_domain_label','regulatory_domain_changed','wifi_channel_changed','wan_readback','premature_submit','wan_candidate_unknown','remote_controls','wan_already_matches','wan_voice_exists','unknown_wan_service'].includes(m)?m:'dom_error');}finally{restore();}
})(STEP_ARG, DATA_ARG)
