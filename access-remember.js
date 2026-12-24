/* Personal access on this device. Never add credentials to the URL or repository. */
(function installRememberAccess(){
  const KEY="shelf.searchAccess.v1", PREF="shelf.searchRemember", SESSION="shelf.searchToken";
  const TTL=90*24*60*60*1000;
  const get=(store,key)=>{try{return window[store].getItem(key)||"";}catch(_){return "";}};
  const put=(store,key,value)=>{try{window[store].setItem(key,value);return true;}catch(_){return false;}};
  const remove=(store,key)=>{try{window[store].removeItem(key);}catch(_){}};
  function readSaved(){
    try{
      const v=JSON.parse(get("localStorage",KEY)||"null");
      if(v&&typeof v.token==="string"&&v.token.trim()&&Number.isFinite(v.expires)&&v.expires>Date.now())return v;
    }catch(_){}
    remove("localStorage",KEY);return null;
  }
  let saved=readSaved(),enabled=get("localStorage",PREF)==="1"||!!saved,version=0;
  ssAccess.value=get("sessionStorage",SESSION)||(saved?saved.token:"");
  const controls=document.createElement("div");
  controls.style.cssText="display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12px";
  controls.innerHTML='<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="ssRememberAccess"> Lembrar acesso por 90 dias neste aparelho</label><button type="button" class="ui" id="ssForgetAccess">Esquecer acesso</button><small id="ssRememberStatus" role="status"></small>';
  ssAccess.parentElement.insertAdjacentElement("afterend",controls);
  const checkbox=controls.querySelector("#ssRememberAccess"),status=controls.querySelector("#ssRememberStatus");
  function notify(message=""){
    checkbox.checked=enabled;
    status.textContent=message;
    window.dispatchEvent(new CustomEvent("shelf-access-change",{detail:{enabled,saved:!!readSaved(),message}}));
  }
  async function persist(){
    const token=ssAccess.value.trim();
    if(!enabled||!token)return;
    const existing=readSaved();
    if(existing?.token===token){notify("Acesso lembrado neste aparelho.");return;}
    const id=++version;
    try{
      const res=await fetch(SERVER_BASE+"/auth",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
      if(id!==version||!enabled||ssAccess.value.trim()!==token)return;
      if(!res.ok){notify("Código não confirmado; acesso não salvo.");return;}
      if(put("localStorage",KEY,JSON.stringify({token,expires:Date.now()+TTL})))notify("Acesso lembrado por até 90 dias.");
      else notify("O navegador não permitiu salvar o acesso.");
    }catch(_){if(id===version)notify("Não foi possível confirmar o código agora.");}
  }
  function setRemember(on){
    enabled=!!on;++version;
    put("localStorage",PREF,enabled?"1":"0");
    if(!enabled){remove("localStorage",KEY);notify("Acesso apenas nesta sessão.");}
    else{notify("Informe o código de acesso para lembrar.");persist();}
  }
  function forget(){
    ++version;enabled=false;
    remove("localStorage",KEY);remove("localStorage",PREF);remove("sessionStorage",SESSION);
    ssAccess.value="";notify("Acesso apagado deste aparelho.");
  }
  ssAccess.addEventListener("input",()=>{
    ++version;
    const value=ssAccess.value.trim();
    if(value)put("sessionStorage",SESSION,value);else remove("sessionStorage",SESSION);
    const previous=readSaved();
    if(previous&&previous.token!==value)remove("localStorage",KEY);
  });
  ssAccess.addEventListener("change",()=>{persist();});
  checkbox.addEventListener("change",()=>setRemember(checkbox.checked));
  controls.querySelector("#ssForgetAccess").addEventListener("click",forget);
  window.__shelfAccess={get enabled(){return enabled;},get saved(){return !!readSaved();},setRemember,forget,persist};
  notify(saved?"Acesso lembrado neste aparelho.":"");
})();