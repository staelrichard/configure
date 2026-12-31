// Executed only in the dedicated ONT WebView at the expected local origin.
// Results contain fixed diagnostic codes, never values, HTML, tokens or credentials.
(function run(step, data) {
  'use strict';
  const endpoints={login:'/boaform/admin/formLogin',password:'/boaform/admin/formLogPassCheck',wan:'/boaform/admin/formEthernet',wifi:'/boaform/admin/formWlanSetup',security:'/boaform/admin/formWlEncrypt',lan:'/boaform/formDhcpServer'};
  const result=(code)=>({code});
  const safeHost=location.protocol==='http:'&&['192.168.1.1','192.168.200.254'].includes(location.hostname)&&!location.port;
  if(!safeHost)return result('origin');
  function form(key){
    const found=[...document.forms].filter(f=>{
      const a=new URL(f.getAttribute("action")||"",location.href);
      return a.origin===location.origin&&a.pathname===endpoints[key]&&!a.search&&(f.getAttribute('method')||'get').toLowerCase()==='post';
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
      const r=a.find(e=>e.value===value&&!e.disabled);
      if(!r)throw Error('option_'+name);
      if(!r.checked)r.click();
      if(!r.checked)throw Error('value_'+name);return;
    }
    if(a.length!==1)throw Error('field_'+name);
    const e=a[0];if(e.disabled||(requireVisible&&!visible(e)))throw Error('inactive_'+name);
    if(e.type==='checkbox'){if(value!=='on'&&value!=='off')throw Error('option_'+name);if(e.checked!==(value==='on'))e.click();if(e.checked!==(value==='on'))throw Error('value_'+name);return;}
    if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===value&&!o.disabled))throw Error('option_'+name);
    e.value=value;
    e.dispatchEvent(new Event('input',{bubbles:true}));
    e.dispatchEvent(new Event('change',{bubbles:true}));
    if(e.value!==value)throw Error('value_'+name);
  }
  function button(f,kind){
    const words={login:/^(entrar|login|log in|sign in)$/i,password:/^(aplicar mudanças|aplicar alterac(?:ões|oes)|apply changes|apply|save|salvar)$/i,wan:/^(adicionar|add|aplicar mudanças|apply changes|apply|salvar|save)$/i,wifi:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i,security:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i,lan:/^(aplicar mudanças|apply changes|apply|salvar|save)$/i};
    const candidates=[...f.elements].filter(e=>visible(e)&&(/^(submit|button|image)$/.test(e.type))&&words[kind].test((e.value||e.innerText||e.alt||'').trim()));
    if(candidates.length!==1)throw Error('button_'+kind);
    return candidates[0];
  }
  function send(f,key){const b=button(f,key);if(premature)throw Error('premature_submit');setTimeout(()=>b.click(),150);return result('submitted');}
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
  try{
    if(step==='loginPrepare'||step==='loginSend'){
      const f=form('login');one(f,'username');one(f,'psd');
      set(f,'username1',data.admin,true);const p=one(f,'psd1');if(p.type!=='password')throw Error('field_psd1');set(f,'psd1',data.adminPassword,true);
      const c=one(f,'verification_code');if(!visible(c))throw Error('field_verification_code');button(f,'login');
      if(step==='loginPrepare'){c.focus();return result('captcha');}
      if(!c.value.trim())return result('captcha_empty');return send(f,'login');
    }
    if(step==='password'){
      const f=form('password');button(f,'password');
      for(const [n,v] of [['oldPasswd',data.adminPassword],['newPasswd',data.newPassword],['affirmPasswd',data.newPassword]]){
        if(one(f,n).type!=='password')throw Error('field_'+n);set(f,n,v,true);
      }
      return send(f,'password');
    }
    if(step==='wan'){
      const f=form('wan');button(f,'wan');one(f,'encodePppUserName');one(f,'encodePppPassword');
      // Creation only. No deletion, no guessing encoded credentials.
      for(const [n,v] of Object.entries({lkname:'new',lkmode:'1',IpProtocolType:'3',ipmode:'2',napt:'on',vlan:'on',vid:data.vlan,vprio:'0',mtu:'1492',pppCtype:'0',applicationtype:'1',AddrMode:'16',iapd:'ON',iana:'ON',itfGroup:'531',action:'sv'})){
        const e=all(f,n);if(e.length===1&&e[0].type==='hidden'&&e[0].value!==v)throw Error('hidden_'+n);set(f,n,v);
      }
      set(f,'pppUsername',data.pppoeUser,true);set(f,'pppPassword',data.pppoePassword,true);
      if(!same(f,'lkname','new')||!same(f,'vid',data.vlan))throw Error('wan_readback');
      return send(f,'wan');
    }
    if(step==='wanVerify'){
      // Require a displayed row with user, exact VLAN and PPPoE. Never accept a redirect alone.
      const ok=[...document.querySelectorAll('tr')].some(r=>{
        const cells=[...r.cells].map(c=>c.innerText.trim());
        return r.getClientRects().length>0&&cells.includes(data.pppoeUser)&&cells.includes(data.vlan)&&cells.some(t=>/pppoe/i.test(t));
      });
      return result(ok?'verified':'unknown_wan');
    }
    if(step==='wifi'||step==='wifiVerify'){
      const f=form('wifi'), idx=data.band; if(!same(f,'wlan_idx',idx))throw Error('band_selection');
      const settings={band:idx==='1'?'10':'75',mode:'0',ssid:data.ssid+(idx==='1'?'_2.4G':'_5G'),chanwid:idx==='1'?'1':'2',chan:idx==='1'?'6':'52'};
      // Do not modify country/regulatory domain, DFS, or unrelated defaults.
      if(!same(f,'regDomain','14'))throw Error('regulatory_domain');
      if(step==='wifiVerify')return result(Object.entries(settings).every(([n,v])=>same(f,n,v))?'verified':'unknown_wifi');
      button(f,'wifi');for(const [n,v] of Object.entries(settings))set(f,n,v);
      return send(f,'wifi');
    }
    if(step==='security'||step==='securityVerify'){
      const f=form('security');if(!same(f,'wlan_idx',data.band)||!same(f,'wpaSSID','0'))throw Error('band_selection');
      if(step==='securityVerify'){
        const auth=all(f,'wpaAuth').some(e=>e.value==='psk'&&(e.type!=='radio'||e.checked));
        return result(same(f,'security_method','6')&&auth&&same(f,'pskFormat','0')&&read(f,'pskValue')===data.wifiPassword?'verified':'unknown_security');
      }
      button(f,'security');for(const [n,v] of Object.entries({security_method:'6',wpaAuth:'psk',pskFormat:'0'}))set(f,n,v);
      set(f,'pskValue',data.wifiPassword,true);return send(f,'security');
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
  }catch(e){const m=String(e.message||'');return result(/^(field_|option_|value_|inactive_|hidden_|form_|button_)[a-zA-Z0-9_]{1,42}$/.test(m)||['token','band_selection','regulatory_domain','wan_readback','premature_submit'].includes(m)?m:'dom_error');}finally{restore();}
})(STEP_ARG, DATA_ARG)
