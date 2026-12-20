/* Coverflow — visualização independente que reutiliza o catálogo, o motor
   de caixas e a ficha da Estante 3D. Carregado somente em /coverflow/. */
(function(){
"use strict";
function init(){
 if(document.getElementById("cfApp"))return;
 if(typeof ALL==="undefined"||typeof buildCube!=="function"||typeof physicalCaseSpec!=="function"){return;}
 const app=document.createElement("main"); app.id="cfApp";
 app.innerHTML=`<header class="cf-header"><div class="cf-brand"><strong>UNREALGAMES</strong><span>Coverflow</span></div><div class="cf-filters"><label class="cf-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="cfSearch" type="search" placeholder="Buscar jogo..." aria-label="Buscar jogo"></label><select id="cfPlatform" aria-label="Plataforma"><option value="">Todas as plataformas</option></select><select id="cfGenre" aria-label="Gênero"><option value="">Todos os gêneros</option></select><select id="cfSort" aria-label="Ordenar"><option value="title">Título · A–Z</option><option value="platform">Plataforma</option><option value="year">Lançamento</option><option value="franchise">Franquia · A–Z + lançamento</option><option value="added">Adicionados recentemente</option></select><a class="cf-shelf-link" href="./" title="Abrir Estante 3D" aria-label="Abrir Estante 3D"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 4v16M19 4v16M5 11h14M8 5v6M12 5v6M15 5v6M9 12v8M14 12v8"/></svg><span>Estante 3D</span></a></div></header>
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
 const mobile=matchMedia("(pointer:coarse)"), reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const normalize=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const genreParts=g=>String(g.g||"").split(/[;,/]/).map(x=>x.trim()).filter(Boolean);
 const platforms=new Map(); const genres=new Set();
 for(const g of ALL){platforms.set(g.key,g.p);genreParts(g).forEach(x=>genres.add(x));}
 for(const [k,p] of [...platforms].sort((a,b)=>a[1].localeCompare(b[1],"pt-BR")))platform.add(new Option(p,k));
 for(const g of [...genres].sort((a,b)=>a.localeCompare(b,"pt-BR")))genre.add(new Option(g,g));
 let initial=true,items=[],position=0,active=-1,animation=0,dragState=null,refreshTimer=0,refreshPending=false,lastWheel=0,liveCards=new Map();
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const focused=()=>items.length?items[clamp(Math.round(position),0,items.length-1)]:null;
 const isOpen=()=>detail.classList.contains("open");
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
   const g=items[i], spec=physicalCaseSpec(g);
   const el=document.createElement("div");el.className="cf-slot";el.dataset.cfIndex=String(i);
   el.setAttribute("role","button");el.tabIndex=-1;el.setAttribute("aria-label",g.t+" · "+g.p);
   const host=document.createElement("div");host.className="cf-model";
   el.appendChild(host);track.appendChild(el);
   try{drawing=true;buildCube(g,spec,host);}
   catch(err){console.warn("Coverflow: modelo indisponível",g.t,err);host.textContent=g.t;}
   finally{drawing=false;}
   const cube=host.querySelector(".cube");
   if(cube){cube.style.animation="none";cube.style.transform="none";}
   // O motor desenha sempre com H=240 px. A escala recoloca cada formato
   // na proporção física de sua altura real (jewel, DVD, caixas grandes).
   const card={el,host,cube,spec};
   liveCards.set(i,card);return card;
 }
 function removeCard(i){const c=liveCards.get(i);if(c){c.el.remove();liveCards.delete(i);}}
 function rebuildCards(){for(const i of [...liveCards.keys()])removeCard(i);draw();}
 function syncCards(){
   const n=mobile.matches?3:4,mid=Math.round(position);
   for(const i of [...liveCards.keys()])if(Math.abs(i-mid)>n)removeCard(i);
   for(let i=Math.max(0,mid-n);i<=Math.min(items.length-1,mid+n);i++)if(!liveCards.has(i))makeCard(i);
 }
 function draw(){
   position=clamp(position,0,Math.max(0,items.length-1));syncCards();
   const width=stageEl.clientWidth||innerWidth, height=stageEl.clientHeight||420;
   const narrow=width<650;
   const designH=Math.max(112,Math.min(narrow?height*.75:height*.82, width*(narrow?.73:.34),narrow?340:530));
   const step=Math.min(width*(narrow?.26:.175),designH*.66);
   let best=Math.round(position);
   for(const [i,c] of liveCards){
     const d=i-position,a=Math.abs(d),sign=Math.sign(d);
     const proximity=Math.min(a,1);
     const scale=designH/240*clamp(c.spec.h/190,.50,1.25)*(1-.22*proximity-.085*Math.max(0,a-1));
     const x=sign*(step*(Math.min(a,1)*1.12+Math.max(0,a-1)*.82));
     const z=-(Math.min(a,1)*215+Math.max(0,a-1)*58);
     const angle=-8+sign*46*proximity;
     c.el.style.transform=`translate3d(${x}px,0,${z}px) scale(${scale})`;
     c.el.style.zIndex=String(200-Math.round(a*25));
     c.el.style.opacity=String(a>3.8?Math.max(.15,1-(a-3.8)*.6):1);
     // Corrige somente a largura local da caixa no carrossel; altura e profundidade permanecem iguais.
     if(c.cube)c.cube.style.transform=`rotateX(-3deg) rotateY(${angle}deg) scaleX(.875)`;
     c.el.classList.toggle("cf-current",i===best);
     c.el.tabIndex=i===best?0:-1;
     c.el.setAttribute("aria-current",i===best?"true":"false");
   }
   if(best!==active){active=best;updateMeta();}
   range.value=String(best);
 }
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
   cancel();const old=focused();
   const q=normalize(search.value);
   items=ALL.filter(g=>(!platform.value||platform.value===g.key)&&(!genre.value||genreParts(g).includes(genre.value))&&(!q||normalize([g.t,g.p,g.g,g.pub,g.dev].join(" ")).includes(q)));
   const byTitle=(a,b)=>a.t.localeCompare(b.t,"pt-BR",{sensitivity:"base"});
   items.sort((a,b)=>sort.value==="platform"?a.p.localeCompare(b.p,"pt-BR")||byTitle(a,b):sort.value==="franchise"?compareFranchise(a,b):sort.value==="year"?compareRelease(b,a)||byTitle(a,b):sort.value==="added"?(b.added_order||0)-(a.added_order||0):byTitle(a,b));
   let prior=items.indexOf(old);
   if(initial){let saved="";try{saved=localStorage.getItem("coverflow.focus")||"";}catch(_){}prior=items.findIndex(g=>ovrKey(g)===saved);if(prior<0)prior=items.findIndex(g=>g.t==="Samurai Western");if(prior<0)prior=Math.min(3,items.length-1);initial=false;}
   position=Math.max(0,prior);active=-1;range.max=String(Math.max(0,items.length-1));
   rebuildCards();updateMeta();
 }
 function cancel(){if(animation)cancelAnimationFrame(animation);animation=0;}
 function animateTo(index){
   cancel();const target=clamp(Math.round(index),0,Math.max(0,items.length-1)),from=position;
   if(reduced.matches||Math.abs(from-target)>9){position=target;draw();return;}
   const began=performance.now(),duration=260;
   function tick(now){const t=clamp((now-began)/duration,0,1);position=from+(target-from)*(1-(1-t)**3);draw();if(t<1)animation=requestAnimationFrame(tick);else{animation=0;if(refreshPending){refreshPending=false;rebuildCards();}}}
   animation=requestAnimationFrame(tick);
 }
 function coast(v){
   cancel();if(reduced.matches||Math.abs(v)<.0015){animateTo(position);return;}
   let last=performance.now(),began=last;v=clamp(v,-.022,.022);
   function tick(now){const dt=Math.min(35,now-last);last=now;position+=v*dt;v*=Math.exp(-dt/185);position=clamp(position,0,Math.max(0,items.length-1));draw();if(Math.abs(v)>.0015&&now-began<650&&position>0&&position<items.length-1)animation=requestAnimationFrame(tick);else{animation=0;animateTo(position);}}
   animation=requestAnimationFrame(tick);
 }
 function openDetails(){
   const g=focused();if(!g||isOpen())return;cancel();
   // O seletor original trabalha em view. Usa o catálogo completo, sem
   // persistir os filtros do Coverflow nas preferências da estante.
   if(selected!=null)deselect();
   view=ALL.slice();buildLayout();
   const i=view.indexOf(g);if(i<0)return;
   select(i);if(typeof window.__shelfOpenDetail==="function")window.__shelfOpenDetail();
 }
 stageEl.addEventListener("pointerdown",e=>{
   if(!e.isPrimary||e.button!==0||!items.length||isOpen())return;cancel();
   dragState={id:e.pointerId,x:e.clientX,last:e.clientX,lastTime:performance.now(),distance:0,v:0,pressed:e.target.closest(".cf-slot")};
   stageEl.setPointerCapture(e.pointerId);stageEl.classList.add("cf-drag");
 });
 stageEl.addEventListener("pointermove",e=>{
   const d=dragState;if(!d||e.pointerId!==d.id)return;
   const now=performance.now(),dx=e.clientX-d.last,delta=-dx/Math.max(75,stageEl.clientWidth*.15);
   d.distance+=Math.abs(dx);d.v=d.v*.35+(delta/Math.max(8,now-d.lastTime))*.65;d.last=e.clientX;d.lastTime=now;
   if(d.distance>4){position+=delta;draw();}
 });
 function release(e,cancelled){
   const d=dragState;if(!d||d.id!==e.pointerId)return;
   dragState=null;stageEl.classList.remove("cf-drag");try{stageEl.releasePointerCapture(e.pointerId);}catch(_){}
   if(!cancelled&&d.distance<=5&&d.pressed){const i=Number(d.pressed.dataset.cfIndex);if(i===Math.round(position))openDetails();else animateTo(i);return;}
   coast(!cancelled&&performance.now()-d.lastTime<120?d.v:0);
 }
 stageEl.addEventListener("pointerup",e=>release(e,false));stageEl.addEventListener("pointercancel",e=>release(e,true));stageEl.addEventListener("lostpointercapture",e=>release(e,true));
 stageEl.addEventListener("wheel",e=>{if(isOpen()||!items.length)return;e.preventDefault();const now=performance.now();if(now-lastWheel<100)return;lastWheel=now;const v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(v)animateTo(Math.round(position)+Math.sign(v));},{passive:false});
 document.addEventListener("keydown",e=>{if(isOpen()||document.querySelector("#gamerGate.on")||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();animateTo(Math.round(position)+(e.key==="ArrowRight"?1:-1));}if(e.key==="Enter"&&e.target.closest("#cfStage")){e.preventDefault();openDetails();}});
 range.addEventListener("input",()=>{cancel();position=Number(range.value);draw();});
 $("cfPrev").onclick=()=>animateTo(Math.round(position)-1);$("cfNext").onclick=()=>animateTo(Math.round(position)+1);$("cfDetails").onclick=openDetails;
 search.addEventListener("input",filter);platform.addEventListener("change",filter);genre.addEventListener("change",filter);sort.addEventListener("change",filter);
 window.addEventListener("pagehide",()=>{const g=focused();if(g)try{localStorage.setItem("coverflow.focus",ovrKey(g));}catch(_){}});
 new ResizeObserver(()=>draw()).observe(stageEl);
 new MutationObserver(()=>{if(!isOpen()){refreshPending=false;rebuildCards();}}).observe(detail,{attributes:true,attributeFilter:["class"]});
 filter();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
