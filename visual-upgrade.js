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

/* Ficha de informações — metadados da coleção + consulta ScreenScraper.
   Não altera as artes, descrições editadas, geometria ou dados do catálogo. */
(function(){
  "use strict";
  var editor=document.getElementById("gameDescriptionWrap"),input=document.getElementById("gameDescription");
  if(!editor||!input||typeof select!=="function"||document.getElementById("gameInfoCard"))return;
  var card=document.createElement("section");card.id="gameInfoCard";card.hidden=true;
  card.innerHTML='<div class="gi-head"><strong>Sobre o jogo</strong><button type="button" class="ui" id="giRefresh">Atualizar dados</button></div><p id="giSummary"></p><button type="button" class="ui" id="giMore" hidden>Ler mais</button><div class="gi-head gi-details"><strong>Ficha técnica</strong><span id="giRating" hidden></span></div><dl id="giFields"></dl><small id="giStatus" role="status"></small><div class="gi-market"><strong>Valor de mercado</strong><a id="giPrice" target="_blank" rel="noopener noreferrer">Consultar no PriceCharting</a></div><div class="gi-sources"><small id="giSources"></small><div id="giLinks"></div></div>';
  editor.insertAdjacentElement("beforebegin",card);
  var style=document.createElement("style");
  style.textContent="#gameInfoCard{display:grid;gap:12px;text-align:left;margin:12px 0 8px;padding:14px;border:1px solid #ffffff1c;border-radius:12px;background:#0e141c;color:var(--ink,#eee);font-size:14px}#gameInfoCard[hidden]{display:none!important}.gi-head,.gi-market{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.gi-head strong,.gi-market strong{font-size:15px}.gi-details{padding-top:10px;border-top:1px solid #ffffff1c}#giSummary{white-space:pre-line;line-height:1.55;margin:0;color:#d3d7de;overflow-wrap:anywhere}#giMore{justify-self:start}#giMore[hidden],#giRating[hidden]{display:none!important}#giFields{display:grid;grid-template-columns:minmax(93px,1fr) minmax(0,1.65fr);gap:9px 12px;margin:0;line-height:1.35}#giFields dt{color:#a3a9b4}#giFields dd{text-align:right;margin:0;overflow-wrap:anywhere}#giRating{font-size:13px;border-radius:6px;padding:4px 7px;background:#153c32;color:#9aebc1;font-weight:bold}#giStatus,#giSources{color:#a3a9b4;line-height:1.4}.gi-market,.gi-sources{border-top:1px solid #ffffff1c;padding-top:10px}.gi-market a,.gi-sources a,#giArtLinks a{color:var(--accent,#74d0ef);text-decoration:underline;text-underline-offset:2px}#giLinks,#giArtLinks{display:flex;flex-wrap:wrap;gap:12px;margin-top:7px;font-size:13px}#giRefresh{font-size:12px}#gameDescriptionWrap.gi-readonly #gameDescription:disabled{display:none}#giArtLinks{padding:8px;border:1px solid #ffffff20;border-radius:8px;align-items:center}#giArtLinks[hidden]{display:none!important}";
  document.head.appendChild(style);editor.classList.add("gi-readonly");
  var summary=card.querySelector("#giSummary"),more=card.querySelector("#giMore"),rows=card.querySelector("#giFields"),rating=card.querySelector("#giRating"),status=card.querySelector("#giStatus"),sources=card.querySelector("#giSources"),links=card.querySelector("#giLinks"),refresh=card.querySelector("#giRefresh"),price=card.querySelector("#giPrice");
  var coverLinks=document.getElementById("coverSearchLinks"),artLinks=document.createElement("div");artLinks.id="giArtLinks";artLinks.hidden=true;
  if(coverLinks)coverLinks.insertAdjacentElement("afterend",artLinks);
  var cache={};try{cache=JSON.parse(localStorage.getItem("shelf.gameInfo.v1")||"{}")||{};}catch(_){}
  var inflight=new Map(),attempted=new Set(),activeKey=null,expanded=false,timer=0;
  var regionNames={eu:"Europa",eur:"Europa",pal:"PAL",us:"Estados Unidos",usa:"Estados Unidos",jp:"Japão",jpn:"Japão",br:"Brasil",wor:"Mundial",fr:"França",de:"Alemanha",es:"Espanha",it:"Itália",uk:"Reino Unido",asi:"Ásia",au:"Austrália",pt:"Portugal",ss:"ScreenScraper"};
  function current(){return typeof selected!=="undefined"&&selected!=null&&view[selected]?view[selected]:null;}
  function regionFor(g){var key=ovrKey(g),manual=(typeof FACE_OVR!=="undefined"&&FACE_OVR[key]||{}).n64meta||{},scan=(typeof N64_SHAPES!=="undefined"&&N64_SHAPES[key])||{},cat=(typeof SS_CATALOG!=="undefined"&&SS_CATALOG[key])||[];return String(manual.region||scan.region||(cat[0]&&cat[0].region)||"").toLowerCase();}
  function clean(v){return Array.isArray(v)?v.filter(Boolean).join(" · "):String(v??"").trim();}
  function addRow(label,value){if(!clean(value))return;var dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=label;dd.textContent=clean(value);rows.append(dt,dd);}
  function dateDisplay(d){if(!d)return "";var parts=d.date.split("-");if(parts.length!==3)return d.date;var date=new Date(d.date+"T12:00:00Z");return Number.isNaN(+date)?d.date:date.toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});}
  function addLink(container,label,url){var a=document.createElement("a");a.textContent=label;a.href=url;a.target="_blank";a.rel="noopener noreferrer";container.appendChild(a);}
  function urls(g){return {igdb:"https://www.igdb.com/search?type=1&q="+encodeURIComponent(g.t),tgdb:"https://thegamesdb.net/search.php?name="+encodeURIComponent(g.t),price:"https://www.pricecharting.com/search-products?type=prices&q="+encodeURIComponent(g.t+" "+g.p)};}
  function setLinks(g){var u=urls(g);links.replaceChildren();addLink(links,"IGDB — consultar",u.igdb);addLink(links,"TheGamesDB — consultar",u.tgdb);price.href=u.price;
    artLinks.replaceChildren();var label=document.createElement("small");label.textContent="Outras fontes de capas:";artLinks.appendChild(label);addLink(artLinks,"IGDB",u.igdb);addLink(artLinks,"TheGamesDB",u.tgdb);artLinks.hidden=false;
  }
  function cached(key){return cache[key]&&Date.now()-cache[key].at<30*86400000?cache[key].data:null;}
  function storeInfo(key,data){cache[key]={at:Date.now(),data:data};var keys=Object.keys(cache).sort((a,b)=>cache[b].at-cache[a].at);keys.slice(120).forEach(k=>delete cache[k]);try{localStorage.setItem("shelf.gameInfo.v1",JSON.stringify(cache));}catch(_){}}
  function renderInfo(){
    var g=current();if(!g){card.hidden=true;artLinks.hidden=true;return;}
    var key=ovrKey(g),local=(window.__ENRICH__||{})[key]||{},info=cached(key)||{},data=info.details||{},region=regionFor(g);
    if(activeKey!==key){activeKey=key;expanded=false;status.textContent="";setLinks(g);}
    card.hidden=false;
    var existing=input.value.trim(),localDesc=String(local.d||"").trim();
    var manual=existing&&existing!==localDesc?existing:"";
    var description=manual||info.description||existing||localDesc;
    summary.textContent=description?(expanded||description.length<=310?description:description.slice(0,310).replace(/\s+\S*$/,"")+"…"):"Descrição ainda não disponível.";
    more.hidden=!description||description.length<=310;more.textContent=expanded?"Ler menos":"Ler mais";more.setAttribute("aria-expanded",String(expanded));
    rows.replaceChildren();
    var dates=Array.isArray(data.dates)?data.dates:[],chosen=dates.find(d=>d.region===region&&region)||dates.find(d=>d.region==="wor")||dates.find(d=>d.region==="us")||dates[0];
    addRow("Lançamento",chosen?dateDisplay(chosen)+(chosen.region&&regionNames[chosen.region]&&chosen.region!=="wor"?" · "+regionNames[chosen.region]:""):g.y);
    addRow("Gênero",g.g||data.genres);
    addRow("Plataforma",g.p);
    addRow("Desenvolvedora",data.developer||g.dev);
    addRow("Publicadora",data.publisher||g.pub);
    addRow("Jogadores",data.players);
    addRow("Série",local.s);
    addRow("Região da arte",regionNames[region]||"");
    addRow("Idioma registrado",local.lang);
    if(local.done)addRow("Progresso","Zerado");
    rating.hidden=typeof data.rating!=="number";if(!rating.hidden)rating.textContent=data.rating+"/100 · ScreenScraper";
    if(local.r)addRow("Sua nota",local.r+"/10");
    sources.textContent="Dados: catálogo CLZ"+(info.details?" · ScreenScraper":"")+(localDesc?" · descrições da coleção":"")+(info.translated&&!manual?" · tradução automática":"")+".";
    if(!inflight.has(key)&&!attempted.has(key)&&!cached(key))status.textContent="Dados do catálogo. A consulta online complementa a ficha.";
    refresh.disabled=inflight.has(key);
  }
  function systemFor(g){
    var id=typeof liveSystem!=="undefined"&&liveSystem[g.key];if(id)return id;
    var options=document.getElementById("ssPlatform");if(!options)return "";
    var norm=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"");
    var wanted=norm(g.p);var opt=Array.from(options.options).find(o=>norm(o.textContent)===wanted);
    return opt?opt.value:"";
  }
  async function queryInfo(force){
    var g=current();if(!g)return;var key=ovrKey(g);
    if(inflight.has(key)||(!force&&(cached(key)||attempted.has(key))))return;
    var token=document.getElementById("ssAccess");
    if(!token||!token.value.trim()){status.textContent="Informe o código de acesso ScreenScraper para completar a ficha online.";return;}
    var system=systemFor(g);
    if(!system){status.textContent="Plataforma ainda sem consulta automática. Consulte as bases externas.";return;}
    attempted.add(key);status.textContent="Consultando ScreenScraper…";refresh.disabled=true;
    var task=(async function(){
      try{
        var q=typeof normalizeScraperQuery==="function"?normalizeScraperQuery(g.t):g.t;
        var response=await liveRequest("/game-info",{system:system,q:q,strict:"1"});
        var data=await response.json();
        if(!data.details){if(current()&&ovrKey(current())===key)status.textContent="A integração de metadados ainda está sendo publicada.";return;}
        storeInfo(key,data);
        if(current()&&ovrKey(current())===key){renderInfo();status.textContent="Ficha atualizada pelo ScreenScraper.";}
      }catch(e){if(current()&&ovrKey(current())===key)status.textContent="Dados locais mantidos · "+(e.message||"consulta indisponível");}
      finally{inflight.delete(key);if(current()&&ovrKey(current())===key)refresh.disabled=false;}
    })();
    inflight.set(key,task);
  }
  function schedule(){clearTimeout(timer);renderInfo();var g=current();if(!g)return;timer=setTimeout(function(){queryInfo(false);},450);}
  var baseSelect=select;select=function(idx){var result=baseSelect.apply(this,arguments);schedule();return result;};
  if(typeof hydrateServerGame==="function"){var baseHydrate=hydrateServerGame;hydrateServerGame=async function(g){try{return await baseHydrate.apply(this,arguments);}finally{if(current()&&ovrKey(current())===ovrKey(g))renderInfo();}};}
  var oldReady=window.__enrichReady;window.__enrichReady=function(){if(typeof oldReady==="function")oldReady.apply(this,arguments);renderInfo();};
  var update=document.getElementById("updateGameButton");if(update&&typeof update.onclick==="function"){var oldUpdate=update.onclick;update.onclick=async function(){try{return await oldUpdate.apply(this,arguments);}finally{renderInfo();}};}
  var descSave=document.getElementById("saveDescriptionButton");if(descSave&&typeof descSave.onclick==="function"){var oldSave=descSave.onclick;descSave.onclick=async function(){try{return await oldSave.apply(this,arguments);}finally{renderInfo();}};}
  more.addEventListener("click",function(){expanded=!expanded;renderInfo();});
  refresh.addEventListener("click",function(){queryInfo(true);});
  input.addEventListener("input",renderInfo);
  schedule();
})();

/* Inércia mobile: restaura o deslize no iPhone sem voltar ao render a cada
   quadro. Mantém o limite atual de 21 caixas e os atlas de menor resolução. */
(function(){
  "use strict";
  if(typeof stage==="undefined"||typeof moveShelf!=="function"||typeof stopMotion!=="function"||typeof snap!=="function")return;
  var pending=null;
  function mobileTouch(e){return e.pointerType==="touch"&&matchMedia("(pointer:coarse)").matches&&!matchMedia("(prefers-reduced-motion: reduce)").matches;}
  function speedLimit(){
    var i=nearest(centerX);if(i<0||layout.length<2)return 0;
    var lo=Math.max(0,i-5),hi=Math.min(layout.length-1,i+5);
    var pitch=(layout[hi].x-layout[lo].x)/Math.max(1,hi-lo);
    // Até ~50 caixas por segundo; a desaceleração limita a distância
    // de um flick. Adaptado à espessura dos jogos nesta região.
    return Math.max(.25,Math.min(2.3,pitch*.05));
  }
  function mobileCoast(v){
    var limit=speedLimit();if(!limit)return;
    stopMotion();
    v=Math.max(-limit,Math.min(limit,v));
    var last=performance.now(),began=last,lastUpdate=last,lastIndex=nearest(centerX),tau=220;
    // Monta a vizinhança somente após o arrasto; não carrega atlas a cada frame.
    render(false);
    function frame(now){
      if(drag||selected!=null){raf=0;return;}
      var dt=Math.max(0,Math.min(35,now-last));last=now;
      var previous=centerX,decay=Math.exp(-dt/tau);
      moveShelf(centerX+v*tau*(1-decay));v*=decay;
      var index=nearest(centerX);
      // Atualiza o conjunto virtualizado em pontos espaçados, não a cada jogo.
      if(Math.abs(index-lastIndex)>=5&&now-lastUpdate>=120){
        render(false);lastUpdate=now;lastIndex=index;
      }
      if(Math.abs(v)>.045&&Math.abs(centerX-previous)>.001&&now-began<750){
        raf=requestAnimationFrame(frame);
      }else{raf=0;render(false);snap();}
    }
    raf=requestAnimationFrame(frame);
  }
  // Captura a velocidade antes do release original. Ele continua tratando
  // toques, seleção, cancelamento e pointer capture como antes.
  stage.addEventListener("pointerup",function(e){
    pending=null;
    if(!mobileTouch(e)||!drag||e.pointerId!==pid||moved<6||performance.now()-lastMove>=110)return;
    if(Math.abs(velocity)>.08)pending={id:e.pointerId,v:velocity};
  },true);
  // O release original do mobile inicia um snap. Substitui só esse snap
  // por uma desaceleração limitada, usando o mesmo RAF cancelável.
  stage.addEventListener("pointerup",function(e){
    var flick=pending;pending=null;
    if(!flick||flick.id!==e.pointerId||drag||selected!=null)return;
    mobileCoast(flick.v);
  });
  stage.addEventListener("pointercancel",function(){pending=null;});
})();


/* Fechar os detalhes pelo canto superior, na estante e no Coverflow. */
(function(){
  "use strict";
  var detail=document.getElementById("detail"),original=document.getElementById("dClose");
  var card=detail&&detail.querySelector(".card");
  if(!card||!original||document.getElementById("detailCloseTop"))return;
  var close=document.createElement("button");
  close.type="button";close.id="detailCloseTop";
  close.textContent="×";close.title="Fechar detalhes";
  close.setAttribute("aria-label","Fechar detalhes do jogo");
  close.addEventListener("click",function(e){e.stopPropagation();original.click();});
  card.prepend(close);card.classList.add("has-top-close");
  var style=document.createElement("style");
  style.textContent="#detail .card.has-top-close{position:relative;padding-top:46px}#detailCloseTop{position:absolute;top:10px;right:10px;width:34px;height:34px;display:grid;place-items:center;padding:0;z-index:15;background:#ffffff0b;border:1px solid #ffffff26;border-radius:10px;color:var(--ink,#f3f5f9);font:400 26px/1 system-ui,-apple-system,sans-serif;cursor:pointer;touch-action:manipulation}#detailCloseTop:hover{background:#ffffff20}#detailCloseTop:focus-visible{outline:2px solid var(--accent,#7ac9ff);outline-offset:2px}";
  document.head.appendChild(style);
})();
