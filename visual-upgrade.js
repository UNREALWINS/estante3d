/* Estante 3D — interacoes de acabamento (isolado, additive). */
(function(){
  "use strict";
  var doc=document, root=doc.documentElement;

  /* 1) Zoom some sozinho no mobile quando parado */
  (function(){
    var z=doc.getElementById('shelfZoomControl'); if(!z) return;
    var coarse=matchMedia('(max-width:600px)');
    var t;
    function show(){
      z.classList.remove('idle'); clearTimeout(t);
      if(coarse.matches) t=setTimeout(function(){ z.classList.add('idle'); }, 2200);
    }
    ['pointerdown','pointermove','touchstart','wheel','keydown'].forEach(function(ev){
      window.addEventListener(ev, show, {passive:true});
    });
    z.addEventListener('pointerenter', show);
    z.addEventListener('focusin', show);
    if(coarse.addEventListener) coarse.addEventListener('change', show);
    show();
  })();

  /* 2) Parallax leve do spotlight ao mover/arrastar (so ponteiro fino) */
  (function(){
    if(matchMedia('(pointer:coarse)').matches) return;
    var cur=50, tgt=50, running=false;
    function loop(){
      cur += (tgt-cur)*0.08;
      root.style.setProperty('--spotx', cur.toFixed(2)+'%');
      if(Math.abs(tgt-cur)>0.05){ requestAnimationFrame(loop); } else { running=false; }
    }
    window.addEventListener('pointermove', function(e){
      tgt = 50 + ((e.clientX/window.innerWidth) - 0.5) * 16;
      if(!running){ running=true; requestAnimationFrame(loop); }
    }, {passive:true});
  })();
})();

/* URLs diretas de arte — usa o mesmo estado por jogo das pesquisas existentes. */
(function(){
  "use strict";
  var webButton=document.getElementById("webCoverSearch");
  if(!webButton||document.getElementById("directArtLinks"))return;
  var addButton=document.createElement("button");
  addButton.type="button";addButton.className="ui";addButton.id="directArtLinks";
  addButton.textContent="🔗 Colar links";addButton.setAttribute("aria-expanded","false");
  webButton.insertAdjacentElement("afterend",addButton);

  var style=document.createElement("style");
  style.textContent="#directArtPanel{display:grid;gap:9px;padding:12px;margin:6px 0;border:1px solid var(--line,#ffffff30);border-radius:10px;background:#111820}#directArtPanel[hidden]{display:none!important}#directArtPanel .direct-art-row{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;align-items:center}#directArtPanel .direct-art-thumb{width:64px;height:78px;display:grid;place-items:center;background:#090d12;border:1px solid #ffffff22;border-radius:6px;overflow:hidden;font-size:10px;color:#ffffff88;text-align:center}#directArtPanel .direct-art-thumb img{width:100%;height:100%;object-fit:contain;display:block}#directArtPanel label{display:grid;gap:4px;min-width:0;font-weight:600}#directArtPanel input{box-sizing:border-box;width:100%;font-size:16px}#directArtSave{width:100%;min-height:38px;background:#079447;color:#fff;border-color:#13c568}#directArtStatus{overflow-wrap:anywhere;min-height:1.2em}";
  document.head.appendChild(style);

  // O piloto WebGL de PS2 só conhece os scans originais. Se houver um link
  // manual, usa o modelo CSS existente, que respeita as três artes do jogo.
  if(typeof mountPS2Case==="function"){
    var originalMountPS2=mountPS2Case;
    mountPS2Case=function(cube,g,s,host){
      var manual=g&&g.key==="ps2"&&(FACE_OVR[ovrKey(g)]||{});
      if(manual&&["front","spine","back"].some(function(face){return /^https:\/\//i.test(manual[face]||"");}))return;
      return originalMountPS2.call(this,cube,g,s,host);
    };
  }

  var panel=document.createElement("section");
  panel.id="directArtPanel";panel.hidden=true;
  panel.innerHTML='<strong>Links diretos de imagens</strong><small>Cole links públicos HTTPS. Deixe em branco as faces que não deseja alterar.</small>';
  webButton.parentElement.insertAdjacentElement("afterend",panel);
  var fields={},labels={front:"Frente",spine:"Lombada",back:"Verso"};
  var status=document.createElement("small");status.id="directArtStatus";status.setAttribute("role","status");
  var save=document.createElement("button");save.type="button";save.className="ui";save.id="directArtSave";save.textContent="Salvar imagens";
  var gameKey=null,busy=false;
  function getKey(){return typeof selected!=="undefined"&&selected!=null&&view[selected]?ovrKey(view[selected]):null;}
  function imageUrl(value){
    var u;
    try{u=new URL(value.trim());}catch(_){throw Error("Informe um link direto válido (HTTPS).");}
    if(u.protocol!=="https:"||u.username||u.password||u.href.length>16000)throw Error("Use um link público HTTPS válido, sem usuário ou senha.");
    return u.href;
  }
  function loadImage(url){
    return new Promise(function(resolve,reject){
      var im=new Image(),timer=setTimeout(function(){finish(false);},12000);
      function finish(ok){clearTimeout(timer);im.onload=im.onerror=null;ok?resolve(im):reject(Error("A imagem não carregou. Verifique se o link é público e direto."));}
      im.referrerPolicy="no-referrer";
      im.onload=function(){finish(im.naturalWidth>0&&im.naturalHeight>0);};
      im.onerror=function(){finish(false);};im.src=url;
    });
  }
  function preview(f){
    clearTimeout(f.timer);
    var seq=++f.seq;
    f.thumb.textContent="Sem prévia";
    var v=f.input.value.trim();if(!v)return;
    f.timer=setTimeout(async function(){
      try{
        var im=await loadImage(imageUrl(v));
        if(seq!==f.seq)return;
        im.alt="Prévia de "+f.label.toLowerCase();
        f.thumb.replaceChildren(im);
      }catch(_){if(seq===f.seq)f.thumb.textContent="Link indisponível";}
    },300);
  }
  Object.keys(labels).forEach(function(face){
    var row=document.createElement("div");row.className="direct-art-row";
    var thumb=document.createElement("div");thumb.className="direct-art-thumb";thumb.textContent="Sem prévia";
    var label=document.createElement("label");label.textContent=labels[face];
    var input=document.createElement("input");input.type="url";input.className="ui";
    input.placeholder="https://…";input.autocomplete="off";input.autocapitalize="off";input.spellcheck=false;
    input.setAttribute("aria-label","Link direto — "+labels[face]);
    var f={input:input,thumb:thumb,label:labels[face],seq:0,timer:null};fields[face]=f;
    input.addEventListener("input",function(){preview(f);});
    label.appendChild(input);row.append(thumb,label);panel.appendChild(row);
  });
  panel.append(save,status);
  function reset(){
    Object.values(fields).forEach(function(f){clearTimeout(f.timer);f.seq++;f.input.value="";f.thumb.textContent="Sem prévia";});
    status.textContent="";
  }
  function show(){
    var key=getKey();if(!key||busy)return;
    if(gameKey!==key){reset();gameKey=key;}
    panel.hidden=false;addButton.setAttribute("aria-expanded","true");
  }
  function hide(){panel.hidden=true;addButton.setAttribute("aria-expanded","false");}
  addButton.addEventListener("click",function(){if(panel.hidden||gameKey!==getKey())show();else hide();});
  var scraperPanel=document.getElementById("coverSearchPanel");
  if(scraperPanel&&typeof MutationObserver==="function")new MutationObserver(function(){
    if(!scraperPanel.classList.contains("open"))hide();
  }).observe(scraperPanel,{attributes:true,attributeFilter:["class"]});
  save.addEventListener("click",async function(){
    if(busy||!gameKey||gameKey!==getKey())return;
    var token=document.getElementById("ssAccess");
    if(!token||!token.value.trim()){status.textContent="Informe o código de acesso no campo acima para salvar no servidor.";if(token)token.focus();return;}
    var key=gameKey,faces={};
    try{
      Object.keys(fields).forEach(function(face){var v=fields[face].input.value.trim();if(v)faces[face]=imageUrl(v);});
      if(!Object.keys(faces).length)throw Error("Cole pelo menos um link.");
    }catch(e){status.textContent=e.message;return;}
    busy=true;save.disabled=true;Object.values(fields).forEach(function(f){f.input.disabled=true;});
    var persisted=false;
    try{
      status.textContent="Verificando imagens…";
      await Promise.all(Object.entries(faces).map(async function(entry){
        try{await loadImage(entry[1]);}catch(e){throw Error(labels[entry[0]]+": "+e.message);}
      }));
      if(getKey()!==key)throw Error("Seleção alterada. Abra o jogo novamente.");
      status.textContent="Salvando no servidor…";
      await saveGameState(key,faces);persisted=true;
      if(getKey()===key){
        if(!commitLiveFaces(key,faces))throw Error("Atualize a página para ver as imagens.");
        var msg=document.getElementById("dOvrMsg");if(msg)msg.textContent="Imagens salvas no servidor.";
        if(typeof closeCoverSearch==="function")closeCoverSearch();
        reset();hide();
      }else status.textContent="Imagens salvas no jogo original.";
    }catch(e){status.textContent=persisted?"Salvo no servidor. Atualize a página para conferir.":e.message||"Não foi possível salvar as imagens.";}
    finally{busy=false;save.disabled=false;Object.values(fields).forEach(function(f){f.input.disabled=false;});}
  });
})();

/* A janela 360° do PS2 usa uma câmera ortográfica com altura de 240 px.
   Garanta que o viewport comporte a diagonal horizontal da caixa em todos
   os ângulos, sem modificar a geometria nem a escala do modelo. */
(function(){
  "use strict";
  if(typeof buildCube!=="function"||typeof mountPS2Case!=="function")return;
  var baseBuild=buildCube,baseMount=mountPS2Case,styles=new WeakMap();
  function restore(host){
    var old=styles.get(host);if(!old)return;
    host.style.minWidth=old.minWidth;host.style.overflow=old.overflow;
    styles.delete(host);
  }
  buildCube=function(g,s,host){
    if(host&&host.id==="dCover"){
      restore(host);
      if(g&&g.key==="ps2"){
        styles.set(host,{minWidth:host.style.minWidth,overflow:host.style.overflow});
        host.style.overflow="visible";
      }
    }
    return baseBuild.call(this,g,s,host);
  };
  mountPS2Case=function(cube,g,s,host){
    if(g&&g.key==="ps2"&&host&&host.id==="dCover"&&s&&s.h>0){
      // A câmera mantém 240 px de altura aparente, independentemente
      // da altura do host. A maior largura projetada é hypot(w,d).
      var needed=Math.ceil(240*Math.hypot(s.w,s.d)/s.h)+16;
      if(host.clientWidth<needed)host.style.minWidth=needed+"px";
      // Se a tela não comportar o viewport, o modelo CSS existente
      // permanece visível em vez de iniciar um canvas que corta a capa.
      if(host.clientWidth<needed)return;
    }
    return baseMount.call(this,cube,g,s,host);
  };
})();
