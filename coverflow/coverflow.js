/* Coverflow — visualização independente que reutiliza o catálogo, o motor
   de caixas e a ficha da Estante 3D. Carregado somente em /coverflow/. */
(function(){
"use strict";
function init(){
 if(document.getElementById("cfApp"))return;
 if(typeof ALL==="undefined"||typeof buildCube!=="function"||typeof physicalCaseSpec!=="function"){return;}
 const app=document.createElement("main"); app.id="cfApp";
 app.innerHTML=`<header class="cf-header"><div class="cf-brand"><strong>UNREALGAMES</strong><span>Coverflow</span></div><label class="cf-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="cfSearch" type="search" placeholder="Buscar jogo..." aria-label="Buscar jogo"></label><details id="cfMenu"><summary title="Opções do Coverflow" aria-label="Opções do Coverflow"><span aria-hidden="true">☰</span></summary><div class="cf-filters"><label class="cf-remember"><input type="checkbox" id="cfRemember"> Lembrar última visualização</label><label class="cf-spin-toggle"><span>Girar capa central em 3D</span><input type="checkbox" role="switch" id="cfSpin" aria-label="Girar capa central em 3D"><span class="cf-switch-track" aria-hidden="true"></span></label><label class="cf-spin-toggle"><span>Vídeo de fundo (teste)</span><input type="checkbox" role="switch" id="cfVideo" aria-label="Vídeo de fundo"><span class="cf-switch-track" aria-hidden="true"></span></label><label class="cf-spin-toggle"><span>Som do vídeo</span><input type="checkbox" role="switch" id="cfVideoSound" aria-label="Som do vídeo"><span class="cf-switch-track" aria-hidden="true"></span></label><div id="cfVideoAccess" hidden><input type="password" id="cfVideoToken" autocomplete="off" placeholder="Código de acesso" aria-label="Código de acesso à busca"><button type="button" id="cfVideoConnect">Conectar</button></div><label class="cf-remember"><input type="checkbox" id="cfRememberAccess"> Lembrar acesso por 90 dias</label><button type="button" id="cfForgetAccess">Esquecer acesso deste aparelho</button><small id="cfAccessStatus" role="status"></small><small id="cfVideoStatus" hidden></small><a id="cfVideoLink" class="cf-shelf-link" target="_blank" rel="noopener noreferrer" hidden>Abrir trailer no YouTube</a><select id="cfPlatform" aria-label="Plataforma"><option value="">Todas as plataformas</option></select><select id="cfGenre" aria-label="Gênero"><option value="">Todos os gêneros</option></select><select id="cfSort" aria-label="Ordenar"><option value="title">Título · A–Z</option><option value="platform">Plataforma</option><option value="year">Lançamento</option><option value="franchise">Franquia · A–Z + lançamento</option><option value="added">Adicionados recentemente</option></select><a class="cf-shelf-link" href="./" title="Abrir Estante 3D" aria-label="Abrir Estante 3D"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 4v16M19 4v16M5 11h14M8 5v6M12 5v6M15 5v6M9 12v8M14 12v8"/></svg><span>Estante 3D</span></a></div></details></header>
 <section id="cfStage" aria-label="Carrossel de jogos" tabindex="0"><div class="cf-light"></div><div class="cf-floor"></div><div id="cfTrack"></div><div id="cfEmpty" hidden>Nenhum jogo encontrado.</div></section><div id="cfVideoFeedback" hidden role="status" aria-live="polite"><span id="cfVideoFeedbackText"></span><span class="cf-video-progress" aria-hidden="true"></span></div>
 <section class="cf-info" aria-live="polite"><h1 id="cfTitle">Carregando coleção…</h1><div id="cfMeta"></div><div class="cf-navigation"><button id="cfPrev" aria-label="Jogo anterior" type="button"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><input id="cfRange" type="range" min="0" max="0" value="0" aria-label="Posição na coleção"><span id="cfPosition"></span><button id="cfNext" aria-label="Próximo jogo" type="button"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div><div class="cf-action-row"><button id="cfDetails" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/></svg> Ver detalhes</button><button id="cfTrailerButton" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5 19 12 9 18.5Z"/></svg> Trailer</button></div><small class="cf-hint">↔ Arraste para navegar · Toque na capa central para abrir</small></section>`;
 document.body.appendChild(app);
 // Reutiliza a data de publicação da Estante 3D (horário de Brasília).
 const updated=document.getElementById("shelfUpdated");
 if(updated){
   updated.textContent=updated.textContent.replace(/^Estante 3D · Atualizada em/,"Coverflow · Atualizado em");
   Object.assign(updated.style,{position:"static",color:"#96a4b5",fontSize:"10px",textAlign:"center"});
   app.querySelector(".cf-info").appendChild(updated);
 }
 document.title="Coverflow · UNREALGAMES";
 document.body.classList.add("coverflow-mode");
 const $=id=>document.getElementById(id), track=$("cfTrack"), stageEl=$("cfStage"), detail=$("detail"), range=$("cfRange");
 const search=$("cfSearch"), platform=$("cfPlatform"), genre=$("cfGenre"), sort=$("cfSort");
 const menu=$("cfMenu"),remember=$("cfRemember"),spinToggle=$("cfSpin");
 try{spinToggle.checked=localStorage.getItem("coverflow.spin")==="1";}catch(_){}
 // Share the existing sound preference/button between both modes.
 if(typeof soundButton!=="undefined"){soundButton.classList.add("cf-shelf-link");menu.querySelector(".cf-filters").appendChild(soundButton);}
 const closeMenu=()=>{menu.open=false;};
 document.addEventListener("click",e=>{if(menu.open&&!menu.contains(e.target))closeMenu();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open){closeMenu();menu.querySelector("summary").focus();}});
 const mobile=matchMedia("(pointer:coarse)"), reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const normalize=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const genreParts=g=>String(g.g||"").split(/[;,/]/).map(x=>x.trim()).filter(Boolean);
 const platforms=new Map(); const genres=new Set();
 for(const g of ALL){platforms.set(g.key,g.p);genreParts(g).forEach(x=>genres.add(x));}
 for(const [k,p] of [...platforms].sort((a,b)=>a[1].localeCompare(b[1],"pt-BR")))platform.add(new Option(p,k));
 for(const g of [...genres].sort((a,b)=>a.localeCompare(b,"pt-BR")))genre.add(new Option(g,g));
 // Preferências independentes da Estante 3D.
 const rememberKey="coverflow.remember", viewKey="coverflow.view";
 function saveView(){
   if(!remember.checked)return;
   try{localStorage.setItem(viewKey,JSON.stringify({platform:platform.value,genre:genre.value,sort:sort.value}));}catch(_){}
 }
 try{
   remember.checked=localStorage.getItem(rememberKey)==="1";
   if(remember.checked){
     const saved=JSON.parse(localStorage.getItem(viewKey)||"null");
     if(saved)for(const [select,key] of [[platform,"platform"],[genre,"genre"],[sort,"sort"]]){
       if([...select.options].some(o=>o.value===saved[key]))select.value=saved[key];
     }
   }
 }catch(_){}
 remember.addEventListener("change",()=>{try{localStorage.setItem(rememberKey,remember.checked?"1":"0");}catch(_){}saveView();});
 for(const select of [platform,genre,sort])select.addEventListener("change",saveView);
 let initial=true,items=[],position=0,active=-1,animation=0,dragState=null,refreshTimer=0,refreshPending=false,lastWheel=0,liveCards=new Map(),drawFrame=0,tweenTarget=null,tweenVelocity=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const focused=()=>items.length?items[clamp(Math.round(position),0,items.length-1)]:null;
 const isOpen=()=>detail.classList.contains("open");
 // Rotação independente: atualiza somente a capa central em repouso.
 // O giro retorna gradualmente ao ângulo lateral durante a navegação.
 let spinFrame=0,spinTime=0;
 const spinVisible=()=>!document.hidden&&!document.getElementById("cfTrailerModal")?.open&&!isOpen()&&!document.querySelector("#gamerGate.on");
 const spinTarget=()=>spinToggle.checked&&!reduced.matches&&!animation&&!dragState&&!drawFrame&&Math.abs(position-Math.round(position))<.001?liveCards.get(Math.round(position)):null;
 function paintCardAngle(c){
   if(c.cube)c.cube.style.transform=`rotateX(-3deg) rotateY(${c.baseAngle+(c.spinOffset||0)}deg)`;
 }
 function resetSpin(){
   if(spinFrame)cancelAnimationFrame(spinFrame);
   spinFrame=0;
   for(const c of liveCards.values())if(c.spinOffset){c.spinOffset=0;paintCardAngle(c);}
 }
 function ensureSpin(){
   if(spinFrame||!spinVisible())return;
   if(!spinTarget()&&![...liveCards.values()].some(c=>c.spinOffset))return;
   spinTime=performance.now();spinFrame=requestAnimationFrame(spinTick);
 }
 function spinTick(now){
   spinFrame=0;if(!spinVisible()){resetSpin();return;}
   const dt=clamp(now-spinTime,0,50),target=spinTarget();
   for(const c of liveCards.values()){
     const old=c.spinOffset||0;
     if(c===target)c.spinOffset=(old+.036*dt+180)%360-180;
     else if(old)c.spinOffset=reduced.matches||Math.abs(old*Math.exp(-dt/95))<.1?0:old*Math.exp(-dt/95);
     if(c.spinOffset!==old)paintCardAngle(c);
   }
   ensureSpin();
 }
 spinToggle.addEventListener("change",()=>{try{localStorage.setItem("coverflow.spin",spinToggle.checked?"1":"0");}catch(_){}ensureSpin();});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)resetSpin();else ensureSpin();});
 window.addEventListener("pageshow",ensureSpin);
 if(reduced.addEventListener)reduced.addEventListener("change",ensureSpin);
 const gate=document.getElementById("gamerGate");
 if(gate)new MutationObserver(()=>{if(spinVisible())ensureSpin();else resetSpin();}).observe(gate,{attributes:true,attributeFilter:["class"]});


 // Trailer preview: resolve during the dwell; play only when the selected game has rested 2.5s.
 const videoToggle=$("cfVideo"),videoSound=$("cfVideoSound"),videoStatus=$("cfVideoStatus"),videoLink=$("cfVideoLink"),videoAccess=$("cfVideoAccess"),videoToken=$("cfVideoToken");
 try{videoToggle.checked=localStorage.getItem("coverflow.video")==="1";videoSound.checked=localStorage.getItem("coverflow.videoSound")==="1";}catch(_){}
 const trailerLayer=document.createElement("div");trailerLayer.id="cfTrailerLayer";trailerLayer.setAttribute("aria-hidden","true");app.prepend(trailerLayer);
 const trailerModal=document.createElement("dialog");trailerModal.id="cfTrailerModal";trailerModal.setAttribute("aria-labelledby","cfTrailerHeading");
 trailerModal.innerHTML='<div class="cf-trailer-head"><strong id="cfTrailerHeading">Trailer</strong><button type="button" id="cfTrailerClose" aria-label="Fechar trailer">✕</button></div><div id="cfTrailerScreen"></div><p id="cfTrailerMessage" role="status"></p><div id="cfModalProgress" class="cf-video-progress" hidden aria-hidden="true"></div><form id="cfTrailerAuth" hidden><input id="cfTrailerPassword" type="password" autocomplete="off" placeholder="Código de acesso" aria-label="Código de acesso"><button type="submit">Buscar trailer</button></form><section id="cfTrailerSuggestions" hidden aria-label="Outros vídeos do jogo"><div class="cf-suggestions-head"><strong>Outros vídeos</strong><button type="button" id="cfVideoRefresh">Buscar novamente</button></div><div id="cfTrailerSuggestionsGrid"></div><form id="cfManualVideo"><input id="cfManualVideoURL" type="url" placeholder="Colar link de vídeo do YouTube" aria-label="Link de vídeo do YouTube"><button type="submit">Usar e salvar</button></form><small id="cfSuggestionStatus" role="status"></small></section><a id="cfTrailerExternal" target="_blank" rel="noopener noreferrer">Pesquisar no YouTube ↗</a>';
 document.body.appendChild(trailerModal);
 const trailerScreen=$("cfTrailerScreen"),modalMsg=$("cfTrailerMessage"),modalAuth=$("cfTrailerAuth"),modalLink=$("cfTrailerExternal");
 let trailerTimer=0,trailerSeq=0,trailerKey="",trailerPlayer=null,trailerAPI=null,trailerAbort=null,trailerLoadTimer=0,playTimer=0,modalAbort=null,modalSeq=0,modalGame=null,modalVideos=[],modalActive="";
 let modalPlayer=null,modalFrame=null,modalResume=false,bgReady=false,bgResume=false,bgStarted=false,bgDeadline=0,bgArmTimeout=null,tabInactive=document.hidden;
 const trailerMemo=new Map(),validID=id=>/^[A-Za-z0-9_-]{11}$/.test(id||"");
 const feedback=$("cfVideoFeedback"),feedbackText=$("cfVideoFeedbackText"),modalProgress=$("cfModalProgress");
 const trailerStatus=(msg,busy=false)=>{videoStatus.textContent=msg;videoStatus.hidden=!msg;feedbackText.textContent=msg;feedback.hidden=!msg;feedback.classList.toggle("busy",busy);};
 function modalBusy(busy){modalProgress.hidden=!busy;}
 const videoRoot="https://estante3d-search.maikeandre.workers.dev";
 const videoStorage="coverflow.videoCache.v3";
 let videoDisk={};try{videoDisk=JSON.parse(localStorage.getItem(videoStorage)||"{}")||{};}catch(_){}
 function persistVideo(k,data){if(!validID(data?.id))return;videoDisk[k]={at:Date.now(),data};try{localStorage.setItem(videoStorage,JSON.stringify(videoDisk));}catch(_){}}
 function diskVideo(k){return videoDisk[k]?.data||null;}
 const choiceKey=g=>ovrKey(g)+"|choice";
 function choiceFor(g){return g&&(diskVideo(choiceKey(g))||pinnedVideo(g));}
 function videoURL(g,path,mode){const u=new URL(videoRoot+path);u.searchParams.set("q",g.t);u.searchParams.set("platform",g.p);u.searchParams.set("year",String(g.y||""));if(mode)u.searchParams.set("mode",mode);return u;}
 function youtubeLinkID(value){try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port)return "";const id=u.hostname==="youtu.be"?u.pathname.split("/")[1]:["youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com"].includes(u.hostname)?u.pathname==="/watch"?u.searchParams.get("v"):/^\/(?:embed|shorts)\/([^/]+)/.exec(u.pathname)?.[1]:"";return validID(id)?id:"";}catch(_){return "";}}
 const choiceWrites=new Map();
 function queueChoice(g,fn){const k=choiceKey(g),p=(choiceWrites.get(k)||Promise.resolve()).catch(()=>{}).then(fn);choiceWrites.set(k,p);p.finally(()=>{if(choiceWrites.get(k)===p)choiceWrites.delete(k);}).catch(()=>{});return p;}
 async function writeChoice(g,v,automatic){const auth=token();if(!auth)return null;try{const r=await fetch(videoURL(g,automatic?"/trailer-default":"/trailer-choice"),{method:"PUT",headers:{Authorization:"Bearer "+auth,"Content-Type":"application/json"},body:JSON.stringify(v)});if(r.ok)return await r.json();}catch(_){}return null;}
 async function saveChoice(g,v){const chosen={id:v.id,title:v.title,kind:v.kind,source:"Escolha manual"};persistVideo(choiceKey(g),chosen);const result=await queueChoice(g,()=>writeChoice(g,chosen,false));const current=diskVideo(choiceKey(g));if(result?.saved&&current?.id===chosen.id&&current.source===chosen.source)persistVideo(choiceKey(g),{...chosen,synced:true});return result?.saved?"Vídeo salvo no servidor e neste aparelho.":token()?"Vídeo salvo neste aparelho; servidor indisponível.":"Vídeo salvo neste aparelho.";}
 function rememberPlayed(g,v){
   if(!g||!validID(v?.id))return;
   const k=choiceKey(g),existing=diskVideo(k);
   // A primeira reprodução confirmada é o padrão. Nenhuma busca ou reprodução posterior o troca.
   if(existing&&existing.id!==v.id||pinnedVideo(g)&&!existing)return;
   const chosen=existing||{id:v.id,title:v.title,kind:v.kind,source:"Padrão automático"};
   if(!existing)persistVideo(k,chosen);
   if(chosen.synced||chosen.source!=="Padrão automático"||!token()||choiceWrites.has(k))return;
   queueChoice(g,async()=>{const result=await writeChoice(g,chosen,true),current=diskVideo(k);if(result?.saved&&current?.id===chosen.id&&current.source==="Padrão automático"){const canonical=validID(result.preferred?.id)?result.preferred:chosen;persistVideo(k,{...canonical,synced:true});}}).catch(()=>{});
 }
 function adoptPreferred(g,v){if(!validID(v?.id))return;const current=diskVideo(choiceKey(g));if(!current||current.source==="Padrão automático"&&v.source==="Escolha manual")persistVideo(choiceKey(g),{...v,synced:true});}
 function tabPaused(){return document.hidden||tabInactive;}
 function pauseForTab(){
   tabInactive=true;clearTimeout(trailerLoadTimer);
   if(trailerPlayer)try{const s=trailerPlayer.getPlayerState();if(s===1||s===3||!bgStarted&&bgReady){bgResume=true;trailerPlayer.pauseVideo();}}catch(_){}
   if(modalPlayer)try{const s=modalPlayer.getPlayerState();if(s===1||s===3){modalResume=true;modalPlayer.pauseVideo();}}catch(_){}
 }
 function resumeFromTab(){
   if(document.hidden||!document.hasFocus())return;tabInactive=false;
   if(bgResume&&trailerPlayer){bgResume=false;clearTimeout(playTimer);playTimer=setTimeout(()=>{if(tabPaused()){bgResume=true;return;}try{if(!bgStarted)bgArmTimeout?.();trailerPlayer?.playVideo();}catch(_){}},Math.max(0,bgDeadline-performance.now()));}
   if(modalResume&&modalPlayer){modalResume=false;try{modalPlayer.playVideo();}catch(_){}}
   syncTrailer();
 }
 function destroyModalPlayer(){modalResume=false;modalFrame=null;if(modalPlayer){try{modalPlayer.destroy();}catch(_){}modalPlayer=null;}}


 function stopTrailer(){
   clearTimeout(trailerTimer);clearTimeout(playTimer);clearTimeout(trailerLoadTimer);trailerTimer=playTimer=trailerLoadTimer=0;trailerSeq++;trailerKey="";bgReady=bgResume=bgStarted=false;bgArmTimeout=null;
   if(trailerAbort){trailerAbort.abort();trailerAbort=null;}
   trailerLayer.classList.remove("playing","loading");
   if(trailerPlayer){try{trailerPlayer.destroy();}catch(_){}trailerPlayer=null;}
   trailerLayer.replaceChildren();videoLink.hidden=true;trailerStatus("");
 }
 function token(){return typeof ssAccess!=="undefined"?ssAccess.value.trim():"";}
 function setToken(value){if(typeof ssAccess!=="undefined"){ssAccess.value=value.trim();ssAccess.dispatchEvent(new Event("input"));ssAccess.dispatchEvent(new Event("change"));}}
 function preconnect(){
   for(const href of ["https://www.youtube.com","https://www.youtube-nocookie.com","https://i.ytimg.com"]){
     if(document.querySelector('link[rel="preconnect"][href="'+href+'"]'))continue;
     const l=document.createElement("link");l.rel="preconnect";l.href=href;l.crossOrigin="anonymous";document.head.append(l);
   }
 }
 function api(){
   if(window.YT&&typeof YT.Player==="function")return Promise.resolve(YT);
   if(trailerAPI)return trailerAPI;
   preconnect();
   trailerAPI=new Promise((resolve,reject)=>{
     const old=window.onYouTubeIframeAPIReady;
     const timeout=setTimeout(()=>{trailerAPI=null;reject(Error("Player indisponível."));},12000);
     window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);try{if(typeof old==="function")old();}catch(_){}resolve(window.YT);};
     if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){
       const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{clearTimeout(timeout);s.remove();trailerAPI=null;reject(Error("Player indisponível."));};document.head.append(s);
     }
   });
   return trailerAPI;
 }
 function frameFor(id,background){
   const frame=document.createElement("iframe");frame.title=background?"Prévia de vídeo":"Trailer do jogo";
   frame.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";
   const u=new URL("https://www.youtube.com/embed/"+id);
   const options=background?{autoplay:0,mute:1,playsinline:1,controls:1,enablejsapi:1,start:5,rel:0,origin:location.origin}:{autoplay:1,playsinline:1,controls:1,enablejsapi:1,start:0,rel:0,origin:location.origin};
   for(const [k,v] of Object.entries(options))u.searchParams.set(k,String(v));
   frame.src=u.href;return frame;
 }
 function verifiedVideos(g,mode="trailer"){
   if(!g||normalize(g.t).replace(/\bii\b/g,"2")!=="ninja gaiden 2 black"||!(g.key==="ps5"||/^(?:sony )?(?:playstation 5|ps5)$/.test(normalize(g.p))))return [];
   const rows=[["CYS60ObbyZo","Ninja Gaiden 2 Black — Announcement Trailer | PS5 Games (PlayStation)","trailer"],["45eAlLDQA6I","Ninja Gaiden 2 Black — Launch Trailer (Koei Tecmo)","trailer"],["MFjWCZIVZDw","Ninja Gaiden 2 Black — Official Launch Trailer (Xbox)","trailer"],["Kocz8EoGT5U","Ninja Gaiden 2 Black — Gameplay PS5 Pro No Commentary","gameplay"],["8sBnry47L8M","Ninja Gaiden 2 Black — Full Game Gameplay PS5 Pro","gameplay"]].map(([id,title,kind])=>({id,title,kind,source:"Vídeo verificado"}));return mode==="background"?rows.slice(3).concat(rows.slice(0,3)):rows;
 }
 function pinnedVideo(g){
   if(g&&normalize(g.t)==="ninja combat"&&(g.key==="ngcd"||normalize(g.p)==="neo geo cd"))return {id:"2xsNufdGIWU",kind:"gameplay",source:"Escolha manual",title:"Ninja Combat — Gameplay"};
   return null;
 }
 async function videoLookup(g,mode,signal,ignorePinned=false,refresh=false){
   const chosen=choiceFor(g);if(chosen&&!ignorePinned)return chosen;
   if(!refresh){const verified=verifiedVideos(g,mode);if(verified.length)return {...verified[0],results:verified};}
   if(mode==="background"&&!refresh){const local=diskVideo(ovrKey(g)+"|background")||diskVideo(ovrKey(g)+"|trailer");if(validID(local?.id))return local;}
   const k=ovrKey(g)+"|"+mode,known=trailerMemo.get(k)||videoDisk[k];
   if(!refresh&&known&&Date.now()-known.at<(known.data.results?.length>=5?2592000000:known.data.id?86400000:60000))return known.data;
   const auth=token();if(!auth){if(known?.data?.id)return known.data;throw Error("Informe o código de acesso.");}
   const u=videoURL(g,"/trailer",mode);if(refresh)u.searchParams.set("refresh","1");
   const res=await fetch(u,{headers:{Authorization:"Bearer "+auth},signal,cache:"no-store"});
   if(!res.ok)throw Error(res.status===401?"Código de acesso inválido.":res.status===429?"Muitas buscas. Tente novamente em instantes.":"Busca de vídeo indisponível.");
   const data=await res.json();
   if(trailerMemo.size>=100)trailerMemo.delete(trailerMemo.keys().next().value);
   trailerMemo.set(k,{at:Date.now(),data});persistVideo(k,data);
   adoptPreferred(g,data.preferred);
   return !ignorePinned&&choiceFor(g)?choiceFor(g):data;
 }
 function setVideoSound(){
   if(trailerPlayer)try{if(videoSound.checked){trailerPlayer.unMute();if(!tabPaused())trailerPlayer.playVideo();}else trailerPlayer.mute();}catch(_){}
 }
 function canTrailer(){return videoToggle.checked&&!trailerModal.open&&!document.hidden&&!isOpen()&&!document.querySelector("#gamerGate.on")&&!animation&&!dragState&&!drawFrame&&Math.abs(position-Math.round(position))<.001;}
 async function startTrailer(g,k,seq,deadline){
   const valid=()=>seq===trailerSeq&&trailerKey===k&&!trailerModal.open&&!isOpen()&&focused()===g;
   if(!valid())return;
   if(!token()&&!choiceFor(g)&&!verifiedVideos(g).length&&!diskVideo(ovrKey(g)+"|background")&&!diskVideo(ovrKey(g)+"|trailer")){videoAccess.hidden=false;trailerStatus("Informe o código de acesso para buscar vídeos.");return;}
   videoAccess.hidden=true;trailerStatus(choiceFor(g)||diskVideo(ovrKey(g)+"|background")||diskVideo(ovrKey(g)+"|trailer")?"Recuperando vídeo salvo…":"Buscando vídeo…",true);
   try{
     const ctrl=new AbortController();trailerAbort=ctrl;
     const [data,yt]=await Promise.all([videoLookup(g,"background",ctrl.signal),api()]);
     if(!valid())return;
     const id=data.id;if(!validID(id)){trailerStatus(data.searchState==="unconfigured"?"Busca automática não configurada.":data.searchState==="unavailable"?"Serviços de busca indisponíveis.":"Busca automática sem resultados.");return;}
     videoLink.href="https://www.youtube.com/watch?v="+id;videoLink.hidden=false;trailerStatus("Vídeo encontrado · Carregando player…",true);
     const host=frameFor(id,true);host.className="cf-trailer-player";host.tabIndex=-1;trailerLayer.appendChild(host);
     let retried=false;bgDeadline=deadline;bgStarted=false;
     const fail=msg=>{if(!valid())return;clearTimeout(trailerLoadTimer);trailerStatus(msg);trailerLayer.classList.remove("playing","loading");if(trailerPlayer){try{trailerPlayer.destroy();}catch(_){}trailerPlayer=null;}trailerLayer.replaceChildren();};
     bgArmTimeout=()=>{clearTimeout(trailerLoadTimer);if(!tabPaused())trailerLoadTimer=setTimeout(()=>{if(!tabPaused())fail("O vídeo não iniciou. Use o botão Trailer.");},18000);};bgArmTimeout();
     trailerPlayer=new yt.Player(host,{events:{
       onReady:e=>{
         if(!valid()){try{e.target.destroy();}catch(_){}return;}
         bgReady=true;e.target.mute();
         const play=()=>{if(!valid())return;if(tabPaused()){bgResume=true;return;}trailerLayer.classList.add("loading");trailerStatus("Iniciando vídeo…",true);bgArmTimeout?.();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!valid())return;if(tabPaused()){bgResume=true;return;}e.target.mute();e.target.playVideo();}));};
         playTimer=setTimeout(play,Math.max(0,deadline-performance.now()));
       },
       onStateChange:e=>{
         if(!valid())return;
         if(e.data===1){clearTimeout(trailerLoadTimer);if(tabPaused()){bgResume=true;try{e.target.pauseVideo();}catch(_){}return;}trailerLayer.classList.remove("loading");trailerLayer.classList.add("playing");trailerStatus("");if(!bgStarted){bgStarted=true;rememberPlayed(g,data);if(videoSound.checked&&!mobile.matches)e.target.unMute();}}
         else if(e.data===0){try{e.target.seekTo(5,true);if(tabPaused())bgResume=true;else e.target.playVideo();}catch(_){}}
       },
       onError:()=>fail("O vídeo não permite reprodução incorporada. Use Trailer."),
       onAutoplayBlocked:()=>{if(valid()){if(tabPaused()){bgResume=true;return;}trailerStatus("Reprodução automática bloqueada. Toque em Trailer para assistir.");if(!retried){retried=true;try{trailerPlayer.mute();trailerPlayer.playVideo();}catch(_){}}}}
     }});
   }catch(e){if(valid()){trailerStatus(e.message||"Vídeo indisponível.");if(/acesso/i.test(e.message||""))videoAccess.hidden=false;}}
 }
 function syncTrailer(){
   if(tabPaused())return;
   const g=focused();if(!canTrailer()||!g){if(trailerKey)stopTrailer();return;}
   const k=ovrKey(g);if(trailerKey===k)return;
   stopTrailer();trailerKey=k;const seq=trailerSeq,deadline=performance.now()+2500;
   trailerStatus("Preparando vídeo…",true);videoAccess.hidden=!!token()||!!choiceFor(g)||!!verifiedVideos(g).length;if(!token()&&!choiceFor(g)&&!verifiedVideos(g).length&&!diskVideo(ovrKey(g)+"|background")&&!diskVideo(ovrKey(g)+"|trailer")){trailerStatus("Informe o código de acesso para buscar vídeos.");return;}
   // Warm the player on selection; debounce the network lookup to avoid rapid-swipe requests.
   api().catch(()=>{});trailerTimer=setTimeout(()=>{trailerTimer=0;startTrailer(g,k,seq,deadline);},450);
 }
 const modalSuggestions=$("cfTrailerSuggestions"),suggestionsGrid=$("cfTrailerSuggestionsGrid");
 function videoList(...groups){const seen=new Set(),out=[];for(const data of groups.flat()){if(!data||!validID(data.id)||seen.has(data.id))continue;seen.add(data.id);out.push(data);}return out;}
 function videoKind(v){return v.kind==="trailer"?"Trailer":v.kind==="gameplay"?"Gameplay":v.kind==="preview"?"Preview":"Vídeo";}
 const suggestionStatus=$("cfSuggestionStatus");
 function renderSuggestions(){
   const choices=modalVideos.filter(v=>v.id!==modalActive).slice(0,4);suggestionsGrid.replaceChildren();modalSuggestions.hidden=!modalGame;if(!modalGame)return;
   for(const v of choices){const b=document.createElement("button");b.type="button";b.className="cf-video-choice";const img=document.createElement("img");img.loading="lazy";img.decoding="async";img.alt="";img.src="https://i.ytimg.com/vi/"+v.id+"/mqdefault.jpg";const label=document.createElement("span");label.className="cf-video-label";label.textContent=v.title||((modalGame?.t||"Jogo")+" · "+videoKind(v));b.title=label.textContent;b.append(img,label);b.addEventListener("click",()=>selectModalVideo(v));suggestionsGrid.appendChild(b);}
   const searches=["announcement trailer","launch trailer","gameplay no commentary","gameplay"];
   for(let j=choices.length;j<4;j++){const a=document.createElement("a");a.className="cf-video-choice cf-video-search-choice";a.target="_blank";a.rel="noopener noreferrer";a.href="https://www.youtube.com/results?search_query="+encodeURIComponent(modalGame.t+" "+modalGame.p+" "+searches[j]);a.textContent="↗ Buscar "+searches[j];suggestionsGrid.appendChild(a);}
   suggestionStatus.textContent=choices.length<4?"Se faltarem vídeos, busque no YouTube e cole o link aqui.":"Toque em um vídeo para reproduzir e salvar como preferido.";
 }
 function playModalVideo(v){
   if(!trailerModal.open||!validID(v.id))return;
   destroyModalPlayer();modalActive=v.id;const g=modalGame,frame=frameFor(v.id,false);modalFrame=frame;trailerScreen.replaceChildren(frame);modalLink.href="https://www.youtube.com/watch?v="+v.id;modalLink.textContent="Abrir no YouTube ↗";modalMsg.textContent=v.source==="Escolha manual"||v.source==="Padrão automático"?"Vídeo padrão do jogo.":v.source==="LaunchBox"?"Vídeo cadastrado no LaunchBox; pode não ser um trailer.":videoKind(v)+" · Se não iniciar, toque em reproduzir.";renderSuggestions();
   api().then(yt=>{if(modalFrame!==frame||!trailerModal.open)return;const current=()=>modalFrame===frame&&trailerModal.open&&modalGame===g;modalPlayer=new yt.Player(frame,{events:{
     onReady:e=>{if(!current())return;if(tabPaused()){modalResume=true;try{e.target.pauseVideo();}catch(_){}}else try{if(e.target.getPlayerState()===1)rememberPlayed(g,v);}catch(_){}},
     onStateChange:e=>{if(!current())return;if(e.data===1){if(tabPaused()){modalResume=true;try{e.target.pauseVideo();}catch(_){}return;}rememberPlayed(g,v);}},
     onError:()=>{if(current())modalMsg.textContent="O vídeo não permite reprodução incorporada. Escolha outro ou abra no YouTube.";}
   }});}).catch(()=>{});
 }
 async function selectModalVideo(v){const g=modalGame;if(!g)return;modalVideos=videoList(v,modalVideos);playModalVideo(v);suggestionStatus.textContent="Salvando vídeo…";const msg=await saveChoice(g,v);if(modalGame===g&&modalActive===v.id)suggestionStatus.textContent=msg;}
 function clearModal(){destroyModalPlayer();modalSeq++;if(modalAbort){modalAbort.abort();modalAbort=null;}trailerScreen.replaceChildren();modalVideos=[];modalActive="";modalGame=null;modalBusy(false);renderSuggestions();syncTrailer();}
 async function loadModal(g,refresh=false){
   const seq=++modalSeq;if(modalAbort)modalAbort.abort();const ctrl=new AbortController();modalAbort=ctrl;
   const saved=diskVideo(ovrKey(g)+"|trailer"),bg=diskVideo(ovrKey(g)+"|background"),chosen=choiceFor(g),authed=!!token();modalAuth.hidden=authed;
   if(!refresh){destroyModalPlayer();trailerScreen.replaceChildren();modalVideos=videoList(chosen,verifiedVideos(g),saved,[...(saved?.results||[])],bg,[...(bg?.results||[])]);modalActive="";renderSuggestions();if(modalVideos.length)playModalVideo(modalVideos[0]);}
   if(!authed){modalBusy(false);if(!modalActive)modalMsg.textContent="Informe o código de acesso ou pesquise no YouTube.";return;}
   modalBusy(true);suggestionStatus.textContent="Buscando outras opções…";if(!modalActive)modalMsg.textContent="Buscando vídeos…";
   try{const data=await videoLookup(g,"trailer",ctrl.signal,true,refresh);if(seq!==modalSeq||!trailerModal.open)return;modalVideos=videoList(choiceFor(g),data.preferred,[data,...(Array.isArray(data.results)?data.results:[])],modalVideos);if(!modalVideos.length){modalMsg.textContent=data.searchState==="unconfigured"?"Busca automática não configurada no servidor.":data.searchState==="unavailable"?"Serviços de busca indisponíveis no momento.":"A busca automática não retornou vídeos compatíveis.";renderSuggestions();return;}if(!modalActive)playModalVideo(modalVideos[0]);else renderSuggestions();}catch(e){if(seq===modalSeq&&trailerModal.open){if(!modalActive)modalMsg.textContent=e.message||"Busca indisponível.";suggestionStatus.textContent="Busca indisponível. Use as opções de pesquisa ou cole um link.";if(/acesso/i.test(e.message||""))modalAuth.hidden=false;}}finally{if(seq===modalSeq)modalBusy(false);}
 }
 $("cfVideoRefresh").addEventListener("click",()=>{if(modalGame)loadModal(modalGame,true);});
 $("cfManualVideo").addEventListener("submit",e=>{e.preventDefault();const field=$("cfManualVideoURL"),id=youtubeLinkID(field.value.trim());if(!id){suggestionStatus.textContent="Cole um endereço válido do YouTube.";return;}field.value="";selectModalVideo({id,kind:"video",title:modalGame.t+" — vídeo escolhido",source:"Escolha manual"});});
 function openTrailer(){
   const g=focused();if(!g||trailerModal.open)return;
   stopTrailer();closeMenu();cancel();resetSpin();modalGame=g;
   $("cfTrailerHeading").textContent=g.t+" · Trailer";
   modalLink.href="https://www.youtube.com/results?search_query="+encodeURIComponent(g.t+" "+g.p+" trailer");modalLink.textContent="Pesquisar no YouTube ↗";
   trailerModal.showModal();position=Math.round(position);draw();loadModal(g);
 }
 $("cfTrailerButton").addEventListener("click",openTrailer);
 $("cfTrailerClose").addEventListener("click",()=>trailerModal.close());
 trailerModal.addEventListener("close",()=>{clearModal();ensureSpin();$("cfTrailerButton").focus();});
 trailerModal.addEventListener("click",e=>{if(e.target===trailerModal)trailerModal.close();});
 modalAuth.addEventListener("submit",e=>{e.preventDefault();setToken($("cfTrailerPassword").value);$("cfTrailerPassword").value="";if(modalGame)loadModal(modalGame);});
 videoToggle.addEventListener("change",()=>{try{localStorage.setItem("coverflow.video",videoToggle.checked?"1":"0");}catch(_){}stopTrailer();trailerStatus("");videoAccess.hidden=true;syncTrailer();});
 videoSound.addEventListener("change",()=>{try{localStorage.setItem("coverflow.videoSound",videoSound.checked?"1":"0");}catch(_){}setVideoSound();});
 $("cfVideoConnect").addEventListener("click",()=>{setToken(videoToken.value);videoToken.value="";stopTrailer();syncTrailer();});
 const accessRemember=$("cfRememberAccess"),accessStatus=$("cfAccessStatus");
 function syncAccessMenu(message=""){accessRemember.checked=!!window.__shelfAccess?.enabled;accessStatus.textContent=message||(window.__shelfAccess?.saved?"Acesso lembrado neste aparelho.":"");}
 syncAccessMenu();
 accessRemember.addEventListener("change",()=>window.__shelfAccess?.setRemember(accessRemember.checked));
 $("cfForgetAccess").addEventListener("click",()=>{window.__shelfAccess?.forget();stopTrailer();syncTrailer();});
 window.addEventListener("shelf-access-change",e=>syncAccessMenu(e.detail?.message||""));
 document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseForTab();else resumeFromTab();});
 window.addEventListener("blur",()=>setTimeout(()=>{if(document.hidden||!document.hasFocus())pauseForTab();},0));
 window.addEventListener("focus",()=>setTimeout(resumeFromTab,0));
 window.addEventListener("pagehide",()=>{stopTrailer();if(trailerModal.open)trailerModal.close();});window.addEventListener("pageshow",syncTrailer);
 if(gate)new MutationObserver(syncTrailer).observe(gate,{attributes:true,attributeFilter:["class"]});
 new MutationObserver(syncTrailer).observe(detail,{attributes:true,attributeFilter:["class"]});
 // Os modelos do carrossel usam CSS 3D; o visualizador 360° mantém o
 // comportamento original e, quando disponível, o WebGL do PS2.
 const origSpin=startDetailSpin,origMount=mountPS2Case;
 let drawing=false;
 startDetailSpin=function(cube){if(!drawing)return origSpin.call(this,cube);};
 mountPS2Case=function(cube,g,s,host){if(!drawing)return origMount.call(this,cube,g,s,host);};
 // Desmonta a prateleira virtual invisível e evita alocar texturas em dobro.
 // O layout e a seleção originais continuam disponíveis para a ficha.
 stopMotion();
 for(const el of pool.values())el.remove();pool.clear();
 const originalRender=render;
 render=function(force){
   if(!document.body.classList.contains("coverflow-mode"))return originalRender.call(this,force);
   if(force){refreshPending=true;clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(!isOpen()&&!dragState&&!animation){refreshPending=false;rebuildCards();}},180);}
 };
 function makeCard(i){
   const g=items[i], shelfSpec=physicalCaseSpec(g);
   // A ficha de detalhes é a referência única de proporção: as correções
   // específicas de cada formato são aplicadas uma única vez, antes do build.
   const spec=typeof dvdDetailWidth==="function"?dvdDetailWidth(shelfSpec,$("dCover"),g):shelfSpec;
   const el=document.createElement("div");el.className="cf-slot";el.dataset.cfIndex=String(i);
   el.setAttribute("role","button");el.tabIndex=-1;el.setAttribute("aria-label",displayTitle(g)+" · "+g.p);
   const host=document.createElement("div");host.className="cf-model";
   el.appendChild(host);track.appendChild(el);
   try{drawing=true;buildCube(g,spec,host);}
   catch(err){console.warn("Coverflow: modelo indisponível",g.t,err);host.textContent=g.t;}
   finally{drawing=false;}
   const cube=host.querySelector(".cube");
   if(cube){cube.style.animation="none";cube.style.transition="none";cube.style.transform="none";}
   // O motor desenha sempre com H=240 px. A escala recoloca cada formato
   // na proporção física de sua altura real (jewel, DVD, caixas grandes).
   const card={el,host,cube,spec,baseAngle:-8,spinOffset:0};
   liveCards.set(i,card);return card;
 }
 function removeCard(i){const c=liveCards.get(i);if(c){c.el.remove();liveCards.delete(i);}}
 function rebuildCards(){for(const i of [...liveCards.keys()])removeCard(i);draw();}
 function geometry(){
   const width=stageEl.clientWidth||innerWidth,height=stageEl.clientHeight||420;
   const narrow=width<650;
   const designH=Math.max(112,Math.min(narrow?height*.75:height*.82,width*(narrow?.73:.34),narrow?340:530));
   // Ultrawide: allocate a bounded number of extra neighbors based on available width.
   // Touch devices retain their original seven-model budget.
   const wide=!mobile.matches&&width>=1500&&(width/Math.max(1,innerHeight)>=2.05||width/height>=2.7);
   const radius=mobile.matches?3:wide?clamp(Math.round(width/(designH*.60)),6,7):4;
   const edgeProjection=1600/(1600+Math.min(480,215+(radius-1)*42));
   const step=wide?Math.min(designH*.80,width*.45/((1.12+(radius-1)*.88)*edgeProjection)):Math.min(width*(narrow?.26:.175),designH*.66);
   return {wide,radius,designH,step};
 }
 function syncCards(g){
   // Keep one offscreen buffer at each end on desktop (never on mobile).
   const n=g.radius+(mobile.matches?0:1),mid=Math.round(position);
   for(const i of [...liveCards.keys()])if(Math.abs(i-mid)>n)removeCard(i);
   for(let i=Math.max(0,mid-n);i<=Math.min(items.length-1,mid+n);i++)if(!liveCards.has(i))makeCard(i);
 }
 function draw(){
   position=clamp(position,0,Math.max(0,items.length-1));
   const g=geometry();syncCards(g);
   const best=Math.round(position);
   for(const [i,c] of liveCards){
     const d=i-position,a=Math.abs(d),sign=Math.sign(d);
     const proximity=Math.min(a,1);
     const sideScale=g.wide?Math.max(.46,1-.20*proximity-.055*Math.max(0,a-1)):Math.max(.35,1-.22*proximity-.085*Math.max(0,a-1));
     const scale=g.designH/240*clamp(c.spec.h/190,.50,1.25)*sideScale;
     const x=sign*(g.step*(Math.min(a,1)*1.12+Math.max(0,a-1)*(g.wide?.88:.82)));
     const z=-(Math.min(a,1)*215+Math.min(g.wide?265:400,Math.max(0,a-1)*(g.wide?42:58)));
     const angle=-8+sign*46*proximity;
     // Fade reaches zero exactly where the mobile virtual window mounts/unmounts a card.
     const opacity=clamp((g.radius+.5-a)/.95,0,1);
     c.el.style.transform=`translate3d(${x}px,0,${z}px) scale(${scale})`;
     c.el.style.zIndex=String(200-Math.round(a*25));
     // Opacity on a preserve-3d ancestor forces flattening (used transform-style: flat).
     // Fade the individual faces instead, so that perspective stays continuous.
     c.el.style.setProperty("--cf-face-opacity",String(opacity));
     c.el.style.pointerEvents=opacity>.05?"":"none";
     c.baseAngle=angle;paintCardAngle(c);
     // Selection accessibility changes only when the focused game changes.
     if(c.current!==(i===best)){
       c.current=i===best;c.el.classList.toggle("cf-current",c.current);
       c.el.tabIndex=c.current?0:-1;c.el.setAttribute("aria-current",c.current?"true":"false");
     }
   }
   if(best!==active){if(active>=0)window.__uiSounds?.play("navigate");active=best;updateMeta();}
   if(range.value!==String(best))range.value=String(best);
   ensureSpin();syncTrailer();
 }
 function queueDraw(){if(!drawFrame)drawFrame=requestAnimationFrame(()=>{drawFrame=0;draw();});}
 let metaFrame=0;
 const metaMobile=matchMedia("(max-width:700px)");
 function queueMetaMarquee(){
   if(metaFrame)cancelAnimationFrame(metaFrame);
   metaFrame=requestAnimationFrame(()=>{
     metaFrame=0;
     const viewport=$("cfMeta").querySelector(".cf-meta-window"),track=viewport?.firstElementChild;
     if(!viewport||!track)return;
     const distance=Math.ceil(track.scrollWidth-viewport.clientWidth);
     const overflow=metaMobile.matches&&distance>2;
     if(overflow){track.style.setProperty("--cf-meta-travel",(-distance)+"px");track.style.setProperty("--cf-meta-duration",Math.max(5,2+distance/27)+"s");}
     viewport.classList.toggle("cf-meta-overflow",overflow);
   });
 }
 window.addEventListener("resize",queueMetaMarquee,{passive:true});
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(queueMetaMarquee).observe($("cfMeta"));
 function updateMeta(){
   const g=focused();
   $("cfTitle").textContent=g?displayTitle(g):"Nenhum jogo";
   const meta=$("cfMeta");meta.replaceChildren();
   if(g){
     const p=document.createElement("span");p.className="cf-platform-pill";p.textContent=(SPECS[g.key]||{}).label||g.p;meta.append(p);
     if(g.y){const year=document.createElement("span");year.textContent=g.y;meta.append(year);}
     const values=[g.copy_total>1?"Exemplar "+g.copy_no+"/"+g.copy_total:"",g.g,g.pub].filter(Boolean);
     if(values.length){
       const viewport=document.createElement("div"),track=document.createElement("div");
       viewport.className="cf-meta-window";track.className="cf-meta-track";
       for(const str of values){const x=document.createElement("span");x.textContent=str;track.append(x);}
       viewport.append(track);meta.append(viewport);
     }
   }
   $("cfTitle").classList.toggle("cf-long-title",($("cfTitle").textContent||"").length>46);
   queueMetaMarquee();
   $("cfPosition").textContent=g?String(active+1)+" de "+items.length:"0 jogos";
   $("cfDetails").disabled=!g; $("cfTrailerButton").disabled=!g; $("cfPrev").disabled=!g||active<=0; $("cfNext").disabled=!g||active>=items.length-1;
   $("cfEmpty").hidden=!!g;range.disabled=items.length<2;
 }
 function filter(){
   stopTrailer();cancel();const old=focused();
   const q=normalize(search.value);
   items=ALL.filter(g=>(!platform.value||platform.value===g.key)&&(!genre.value||genreParts(g).includes(genre.value))&&(!q||normalize([displayTitle(g),g.t,g.p,g.g,g.pub,g.dev].join(" ")).includes(q)));
   const byTitle=(a,b)=>displayTitle(a).localeCompare(displayTitle(b),"pt-BR",{sensitivity:"base"});
   items.sort((a,b)=>sort.value==="platform"?a.p.localeCompare(b.p,"pt-BR")||byTitle(a,b):sort.value==="franchise"?compareFranchise(a,b):sort.value==="year"?compareRelease(b,a)||byTitle(a,b):sort.value==="added"?(b.added_order||0)-(a.added_order||0):byTitle(a,b));
   let prior=items.indexOf(old);
   if(initial){let saved="";try{saved=localStorage.getItem("coverflow.focus")||"";}catch(_){}prior=items.findIndex(g=>ovrKey(g)===saved);if(prior<0)prior=items.findIndex(g=>g.t==="Samurai Western");if(prior<0)prior=Math.min(3,items.length-1);initial=false;}
   position=Math.max(0,prior);active=-1;range.max=String(Math.max(0,items.length-1));
   rebuildCards();updateMeta();
 }
 window.addEventListener("shelf-title-change",()=>{updateMeta();});
 function cancel(){
   if(animation)cancelAnimationFrame(animation);
   if(drawFrame)cancelAnimationFrame(drawFrame);
   animation=0;drawFrame=0;tweenTarget=null;tweenVelocity=0;
 }
 const navigationBase=()=>tweenTarget===null?Math.round(position):tweenTarget;
 function settle(){
   if(refreshPending){refreshPending=false;rebuildCards();}
 }
 function animateTo(index){
   stopTrailer();
   const target=clamp(Math.round(index),0,Math.max(0,items.length-1));
   if(reduced.matches||Math.abs(position-target)>12){cancel();position=target;draw();settle();return;}
   // Continuous critically damped motion: rapid inputs retarget the same
   // animation without resetting its velocity on each click or wheel event.
   if(tweenTarget!==null&&animation){tweenTarget=target;return;}
   cancel();tweenTarget=target;let last=performance.now();
   function tick(now){
     const dt=clamp((now-last)/1000,0,.05);last=now;
     const omega=17,x=position-tweenTarget,c=tweenVelocity+omega*x,decay=Math.exp(-omega*dt);
     position=tweenTarget+(x+c*dt)*decay;
     tweenVelocity=(tweenVelocity-omega*c*dt)*decay;
     if(Math.abs(position-tweenTarget)<.002&&Math.abs(tweenVelocity)<.025){
       position=tweenTarget;tweenTarget=null;tweenVelocity=0;animation=0;draw();settle();return;
     }
     position=clamp(position,0,Math.max(0,items.length-1));draw();
     animation=requestAnimationFrame(tick);
   }
   animation=requestAnimationFrame(tick);
 }
 function coast(v){
   stopTrailer();cancel();if(reduced.matches||Math.abs(v)<.0015){animateTo(position);return;}
   let last=performance.now(),began=last;v=clamp(v,-.022,.022);
   function tick(now){const dt=Math.min(35,now-last);last=now;position+=v*dt;v*=Math.exp(-dt/235);position=clamp(position,0,Math.max(0,items.length-1));draw();if(Math.abs(v)>.0012&&now-began<850&&position>0&&position<items.length-1)animation=requestAnimationFrame(tick);else{animation=0;animateTo(position);}}
   animation=requestAnimationFrame(tick);
 }
 function openDetails(){
   stopTrailer();closeMenu();const g=focused();if(!g||isOpen())return;cancel();resetSpin();
   // O seletor original trabalha em view. Usa o catálogo completo, sem
   // persistir os filtros do Coverflow nas preferências da estante.
   if(selected!=null)deselect();
   view=ALL.slice();buildLayout();
   const i=view.indexOf(g);if(i<0)return;
   select(i);if(typeof window.__shelfOpenDetail==="function")window.__shelfOpenDetail();
 }
 stageEl.addEventListener("pointerdown",e=>{
   if(menu.open){closeMenu();return;}
   if(!e.isPrimary||e.button!==0||!items.length||isOpen())return;stopTrailer();cancel();
   dragState={id:e.pointerId,x:e.clientX,last:e.clientX,lastTime:performance.now(),distance:0,v:0,sensitivity:mobile.matches?Math.max(75,stageEl.clientWidth*.15):Math.max(80,geometry().step*.78),pressed:e.target.closest(".cf-slot")};
   stageEl.setPointerCapture(e.pointerId);stageEl.classList.add("cf-drag");
 });
 stageEl.addEventListener("pointermove",e=>{
   const d=dragState;if(!d||e.pointerId!==d.id)return;
   const now=performance.now(),dx=e.clientX-d.last,delta=-dx/d.sensitivity;
   d.distance+=Math.abs(dx);d.v=d.v*.35+(delta/Math.max(8,now-d.lastTime))*.65;d.last=e.clientX;d.lastTime=now;
   if(d.distance>4){position=clamp(position+delta,0,Math.max(0,items.length-1));queueDraw();}
 });
 function release(e,cancelled){
   const d=dragState;if(!d||d.id!==e.pointerId)return;
   dragState=null;stageEl.classList.remove("cf-drag");try{stageEl.releasePointerCapture(e.pointerId);}catch(_){}
   if(!cancelled&&d.distance<=5&&d.pressed){const i=Number(d.pressed.dataset.cfIndex);if(i===Math.round(position))openDetails();else animateTo(i);return;}
   coast(!cancelled&&performance.now()-d.lastTime<120?d.v:0);
 }
 stageEl.addEventListener("pointerup",e=>release(e,false));stageEl.addEventListener("pointercancel",e=>release(e,true));stageEl.addEventListener("lostpointercapture",e=>release(e,true));
 stageEl.addEventListener("wheel",e=>{if(isOpen()||!items.length)return;e.preventDefault();const now=performance.now();if(now-lastWheel<85)return;lastWheel=now;const v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(v)animateTo(navigationBase()+Math.sign(v));},{passive:false});
 document.addEventListener("keydown",e=>{if(trailerModal.open||menu.open||isOpen()||document.querySelector("#gamerGate.on")||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();animateTo(navigationBase()+(e.key==="ArrowRight"?1:-1));}if(e.key==="Enter"&&e.target.closest("#cfStage")){e.preventDefault();openDetails();}});
 range.addEventListener("input",()=>{stopTrailer();cancel();position=Number(range.value);queueDraw();});
 $("cfPrev").onclick=()=>animateTo(navigationBase()-1);$("cfNext").onclick=()=>animateTo(navigationBase()+1);$("cfDetails").onclick=openDetails;
 search.addEventListener("input",filter);platform.addEventListener("change",filter);genre.addEventListener("change",filter);sort.addEventListener("change",filter);
 window.addEventListener("pagehide",()=>{resetSpin();const g=focused();if(g)try{localStorage.setItem("coverflow.focus",ovrKey(g));}catch(_){}});
 new ResizeObserver(queueDraw).observe(stageEl);
 new MutationObserver(()=>{if(!isOpen()){refreshPending=false;rebuildCards();}else resetSpin();}).observe(detail,{attributes:true,attributeFilter:["class"]});
 filter();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
