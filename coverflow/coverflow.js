/* Coverflow — visualização independente que reutiliza o catálogo, o motor
   de caixas e a ficha da Estante 3D. Carregado somente em /coverflow/. */
(function(){
"use strict";
function init(){
 if(document.getElementById("cfApp"))return;
 if(typeof ALL==="undefined"||typeof buildCube!=="function"||typeof physicalCaseSpec!=="function"){return;}
 const app=document.createElement("main"); app.id="cfApp";
 app.innerHTML=`<header class="cf-header"><div class="cf-brand"><strong>UNREALGAMES</strong><span>Coverflow</span></div><label class="cf-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="cfSearch" type="search" placeholder="Buscar jogo..." aria-label="Buscar jogo"></label><details id="cfMenu"><summary title="Opções do Coverflow" aria-label="Opções do Coverflow"><span aria-hidden="true">☰</span></summary><div class="cf-filters"><label class="cf-remember"><input type="checkbox" id="cfRemember"> Lembrar última visualização</label><label class="cf-spin-toggle"><span>Girar capa central em 3D</span><input type="checkbox" role="switch" id="cfSpin" aria-label="Girar capa central em 3D"><span class="cf-switch-track" aria-hidden="true"></span></label><label class="cf-spin-toggle"><span>Vídeo de fundo (teste)</span><input type="checkbox" role="switch" id="cfVideo" aria-label="Vídeo de fundo"><span class="cf-switch-track" aria-hidden="true"></span></label><label class="cf-spin-toggle"><span>Som do vídeo</span><input type="checkbox" role="switch" id="cfVideoSound" aria-label="Som do vídeo"><span class="cf-switch-track" aria-hidden="true"></span></label><div id="cfVideoAccess" hidden><input type="password" id="cfVideoToken" autocomplete="off" placeholder="Código de acesso" aria-label="Código de acesso à busca"><button type="button" id="cfVideoConnect">Conectar</button></div><small id="cfVideoStatus" hidden></small><a id="cfVideoLink" class="cf-shelf-link" target="_blank" rel="noopener noreferrer" hidden>Abrir trailer no YouTube</a><select id="cfPlatform" aria-label="Plataforma"><option value="">Todas as plataformas</option></select><select id="cfGenre" aria-label="Gênero"><option value="">Todos os gêneros</option></select><select id="cfSort" aria-label="Ordenar"><option value="title">Título · A–Z</option><option value="platform">Plataforma</option><option value="year">Lançamento</option><option value="franchise">Franquia · A–Z + lançamento</option><option value="added">Adicionados recentemente</option></select><a class="cf-shelf-link" href="./" title="Abrir Estante 3D" aria-label="Abrir Estante 3D"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 4v16M19 4v16M5 11h14M8 5v6M12 5v6M15 5v6M9 12v8M14 12v8"/></svg><span>Estante 3D</span></a></div></details></header>
 <section id="cfStage" aria-label="Carrossel de jogos" tabindex="0"><div class="cf-light"></div><div class="cf-floor"></div><div id="cfTrack"></div><div id="cfEmpty" hidden>Nenhum jogo encontrado.</div></section>
 <section class="cf-info" aria-live="polite"><h1 id="cfTitle">Carregando coleção…</h1><div id="cfMeta"></div><div class="cf-navigation"><button id="cfPrev" aria-label="Jogo anterior" type="button"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><input id="cfRange" type="range" min="0" max="0" value="0" aria-label="Posição na coleção"><span id="cfPosition"></span><button id="cfNext" aria-label="Próximo jogo" type="button"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div><button id="cfDetails" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/></svg> Ver detalhes</button><small class="cf-hint">↔ Arraste para navegar · Toque na capa central para abrir</small></section>`;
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
 const spinVisible=()=>!document.hidden&&!isOpen()&&!document.querySelector("#gamerGate.on");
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

 // Experimental trailer preview: one player only, after 2.5 seconds at rest.
 const videoToggle=$("cfVideo"),videoSound=$("cfVideoSound"),videoStatus=$("cfVideoStatus"),videoLink=$("cfVideoLink"),videoAccess=$("cfVideoAccess"),videoToken=$("cfVideoToken");
 try{videoToggle.checked=localStorage.getItem("coverflow.video")==="1";videoSound.checked=localStorage.getItem("coverflow.videoSound")==="1";}catch(_){}
 const trailerLayer=document.createElement("div");trailerLayer.id="cfTrailerLayer";trailerLayer.setAttribute("aria-hidden","true");
 app.prepend(trailerLayer);
 let trailerTimer=0,trailerSeq=0,trailerKey="",trailerPlayer=null,trailerAPI=null,trailerAbort=null,trailerLoadTimer=0;
 const trailerMemo=new Map();
 const trailerStatus=msg=>{videoStatus.textContent=msg;videoStatus.hidden=!msg;};
 function stopTrailer(){
   clearTimeout(trailerTimer);trailerTimer=0;clearTimeout(trailerLoadTimer);trailerLoadTimer=0;trailerSeq++;trailerKey="";
   if(trailerAbort){trailerAbort.abort();trailerAbort=null;}
   trailerLayer.classList.remove("playing");
   if(trailerPlayer){try{trailerPlayer.destroy();}catch(_){}trailerPlayer=null;}
   trailerLayer.replaceChildren();videoLink.hidden=true;
 }
 function token(){return typeof ssAccess!=="undefined"?ssAccess.value.trim():"";}
 function api(){
   if(window.YT&&typeof YT.Player==="function")return Promise.resolve(YT);
   if(trailerAPI)return trailerAPI;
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
 function setVideoSound(){
   if(trailerPlayer)try{if(videoSound.checked)trailerPlayer.unMute();else trailerPlayer.mute();}catch(_){}
 }
 function canTrailer(){return videoToggle.checked&&!document.hidden&&!isOpen()&&!document.querySelector("#gamerGate.on")&&!animation&&!dragState&&!drawFrame&&Math.abs(position-Math.round(position))<.001;}
 async function startTrailer(g,k,seq){
   const valid=()=>seq===trailerSeq&&trailerKey===k&&canTrailer()&&focused()===g;
   if(!valid())return;
   const auth=token();if(!auth){videoAccess.hidden=false;trailerStatus("Informe o código de acesso para buscar trailers.");return;}
   videoAccess.hidden=true;trailerStatus("Buscando trailer…");
   try{
     let data=trailerMemo.get(k);
     if(!data){
       const ctrl=new AbortController();trailerAbort=ctrl;
       const u=new URL("https://estante3d-search.maikeandre.workers.dev/trailer");
       u.searchParams.set("q",g.t);u.searchParams.set("platform",g.p);u.searchParams.set("year",String(g.y||""));
       const res=await fetch(u,{headers:{Authorization:"Bearer "+auth},signal:ctrl.signal,cache:"no-store"});
       if(!res.ok)throw Error(res.status===401?"Código de acesso inválido.":"Busca de trailer indisponível.");
       data=await res.json();
       if(!valid())return;
       if(trailerMemo.size>=60)trailerMemo.delete(trailerMemo.keys().next().value);
       trailerMemo.set(k,data);
     }
     if(!valid())return;
     const id=data.id;if(!/^[A-Za-z0-9_-]{11}$/.test(id||"")){trailerStatus("Nenhum trailer encontrado.");return;}
     videoLink.href="https://www.youtube.com/watch?v="+id;videoLink.hidden=false;
     const yt=await api();if(!valid())return;
     const host=document.createElement("div");host.className="cf-trailer-player";trailerLayer.appendChild(host);
     trailerLoadTimer=setTimeout(()=>{if(valid()){trailerStatus("Trailer não iniciou; abra o link no YouTube.");trailerLayer.classList.remove("playing");if(trailerPlayer){try{trailerPlayer.destroy();}catch(_){}trailerPlayer=null;}trailerLayer.replaceChildren();}},16000);
     let retriedAutoplay=false;
     trailerPlayer=new yt.Player(host,{videoId:id,host:"https://www.youtube-nocookie.com",playerVars:{autoplay:0,playsinline:1,controls:1,rel:0,loop:1,playlist:id,origin:location.origin},events:{
       onReady:e=>{if(!valid()){try{e.target.destroy();}catch(_){}return;}e.target.mute();e.target.playVideo();if(videoSound.checked)e.target.unMute();},
       onStateChange:e=>{if(!valid())return;if(e.data===1){clearTimeout(trailerLoadTimer);trailerLayer.classList.add("playing");trailerStatus("Trailer · "+(data.source||"YouTube"));}else if(e.data===0){try{e.target.playVideo();}catch(_){}}},
       onError:()=>{if(valid()){clearTimeout(trailerLoadTimer);trailerLayer.classList.remove("playing");trailerStatus("Este vídeo não permite reprodução incorporada.");}},
       onAutoplayBlocked:()=>{if(valid()){trailerStatus("Reprodução automática bloqueada pelo navegador.");if(!retriedAutoplay){retriedAutoplay=true;try{trailerPlayer.mute();trailerPlayer.playVideo();}catch(_){}}}}
     }});
   }catch(e){if(valid()){trailerStatus(e.message||"Trailer indisponível.");if(/acesso/i.test(e.message||""))videoAccess.hidden=false;}}
 }
 function syncTrailer(){
   const g=focused();
   if(!canTrailer()||!g){if(trailerKey)stopTrailer();return;}
   const k=ovrKey(g);
   if(trailerKey===k)return;
   stopTrailer();trailerKey=k;const seq=trailerSeq;
   trailerStatus("");videoAccess.hidden=!!token();
   if(!token()){trailerStatus("Informe o código de acesso para buscar trailers.");return;}
   trailerTimer=setTimeout(()=>{trailerTimer=0;startTrailer(g,k,seq);},2500);
 }
 videoToggle.addEventListener("change",()=>{try{localStorage.setItem("coverflow.video",videoToggle.checked?"1":"0");}catch(_){}stopTrailer();trailerStatus("");videoAccess.hidden=true;syncTrailer();});
 videoSound.addEventListener("change",()=>{try{localStorage.setItem("coverflow.videoSound",videoSound.checked?"1":"0");}catch(_){}setVideoSound();});
 $("cfVideoConnect").addEventListener("click",()=>{if(typeof ssAccess!=="undefined"){ssAccess.value=videoToken.value.trim();ssAccess.dispatchEvent(new Event("input"));}videoToken.value="";stopTrailer();syncTrailer();});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stopTrailer();else syncTrailer();});
 window.addEventListener("pagehide",stopTrailer);window.addEventListener("pageshow",syncTrailer);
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
   el.setAttribute("role","button");el.tabIndex=-1;el.setAttribute("aria-label",g.t+" · "+g.p);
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
 function updateMeta(){
   const g=focused();
   $("cfTitle").textContent=g?g.t:"Nenhum jogo";
   const meta=$("cfMeta");meta.replaceChildren();
   if(g){const p=document.createElement("span");p.className="cf-platform-pill";p.textContent=(SPECS[g.key]||{}).label||g.p;meta.append(p);for(const str of [g.y,g.g,g.pub].filter(Boolean)){const x=document.createElement("span");x.textContent=str;meta.append(x);}}
   $("cfPosition").textContent=g?String(active+1)+" de "+items.length:"0 jogos";
   $("cfDetails").disabled=!g; $("cfPrev").disabled=!g||active<=0; $("cfNext").disabled=!g||active>=items.length-1;
   $("cfEmpty").hidden=!!g;range.disabled=items.length<2;
 }
 function filter(){
   stopTrailer();cancel();const old=focused();
   const q=normalize(search.value);
   items=ALL.filter(g=>(!platform.value||platform.value===g.key)&&(!genre.value||genreParts(g).includes(genre.value))&&(!q||normalize([g.t,g.p,g.g,g.pub,g.dev].join(" ")).includes(q)));
   const byTitle=(a,b)=>a.t.localeCompare(b.t,"pt-BR",{sensitivity:"base"});
   items.sort((a,b)=>sort.value==="platform"?a.p.localeCompare(b.p,"pt-BR")||byTitle(a,b):sort.value==="franchise"?compareFranchise(a,b):sort.value==="year"?compareRelease(b,a)||byTitle(a,b):sort.value==="added"?(b.added_order||0)-(a.added_order||0):byTitle(a,b));
   let prior=items.indexOf(old);
   if(initial){let saved="";try{saved=localStorage.getItem("coverflow.focus")||"";}catch(_){}prior=items.findIndex(g=>ovrKey(g)===saved);if(prior<0)prior=items.findIndex(g=>g.t==="Samurai Western");if(prior<0)prior=Math.min(3,items.length-1);initial=false;}
   position=Math.max(0,prior);active=-1;range.max=String(Math.max(0,items.length-1));
   rebuildCards();updateMeta();
 }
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
 document.addEventListener("keydown",e=>{if(menu.open||isOpen()||document.querySelector("#gamerGate.on")||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();animateTo(navigationBase()+(e.key==="ArrowRight"?1:-1));}if(e.key==="Enter"&&e.target.closest("#cfStage")){e.preventDefault();openDetails();}});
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
