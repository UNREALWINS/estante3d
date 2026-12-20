// LaunchBox artwork picker — shared by Estante 3D and Coverflow.
(function(){
"use strict";
const web=document.getElementById("webCoverSearch");
if(!web||document.getElementById("lbArtSearch")||typeof liveRequest!=="function")return;
const trigger=document.createElement("button");trigger.type="button";trigger.className="ui";trigger.id="lbArtSearch";trigger.textContent="Buscar no LaunchBox";web.after(trigger);
const style=document.createElement("style");
style.textContent="#lbArtOverlay{position:fixed;inset:0;z-index:91;display:none;background:#06080cb8;backdrop-filter:blur(3px);padding:3vh 2vw;box-sizing:border-box}#lbArtOverlay.open{display:flex;align-items:center;justify-content:center}#lbArtModal{display:flex;flex-direction:column;gap:10px;width:min(980px,96vw);max-height:94vh;background:#12161d;color:var(--ink,#e7edf5);border:1px solid var(--line,#ffffff25);border-radius:14px;box-shadow:0 24px 70px #000a;padding:16px;box-sizing:border-box;min-width:0}#lbArtControls{display:flex;gap:8px;flex-wrap:wrap}#lbArtControls input{flex:1;min-width:120px}#lbArtEdition,#lbArtRegion{min-width:0;max-width:100%;width:100%}#lbArtTabs{display:flex;gap:6px}#lbArtTabs button{flex:1}#lbArtResults{flex:1 1 auto;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;align-content:start}#lbArtResults .lb-card{display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:6px;background:#0c0f14;border:1px solid #ffffff25;border-radius:9px;color:#e7edf5;text-align:center;cursor:pointer;min-width:0}#lbArtResults .lb-card:hover{border-color:#70c7ed}#lbArtResults .lb-card img{display:block;width:100%;height:150px;object-fit:contain}#lbArtResults .lb-card small{font-size:11px;overflow-wrap:anywhere}#lbArtResults .lb-card:disabled{opacity:.65;cursor:wait}#lbArtStatus{min-height:16px;overflow-wrap:anywhere}#lbArtSource{color:#75cbf0;font-size:12px;align-self:flex-start}#lbArtModal [hidden]{display:none!important}@media(max-width:600px){#lbArtModal{padding:12px}#lbArtResults{grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:7px}#lbArtResults .lb-card img{height:120px}#lbArtControls input{font-size:16px}}";
document.head.appendChild(style);
const overlay=document.createElement("div");overlay.id="lbArtOverlay";
overlay.innerHTML='<section id="lbArtModal" role="dialog" aria-modal="true" aria-label="Buscar no LaunchBox"><div class="wc-head"><strong>LaunchBox Games Database</strong><button type="button" id="lbArtClose" aria-label="Fechar">✕</button></div><div id="lbArtControls"><input class="ui" id="lbArtQuery" aria-label="Título do jogo" placeholder="Nome do jogo ou edição"><button class="ui" type="button" id="lbArtGo">Buscar</button></div><select class="ui" id="lbArtEdition" aria-label="Edição e plataforma" hidden></select><div id="lbArtTabs" role="tablist"><button type="button" class="wc-tab wc-on" data-mode="front">Frente</button><button type="button" class="wc-tab" data-mode="spine">Lombada</button><button type="button" class="wc-tab" data-mode="back">Verso</button></div><select class="ui" id="lbArtRegion" aria-label="Região" hidden></select><small id="lbArtStatus" role="status"></small><div id="lbArtResults"></div><a id="lbArtSource" target="_blank" rel="noopener noreferrer" href="https://gamesdb.launchbox-app.com/">Abrir no LaunchBox ↗</a></section>';
document.body.appendChild(overlay);
const $=id=>document.getElementById(id),query=$("lbArtQuery"),go=$("lbArtGo"),edition=$("lbArtEdition"),region=$("lbArtRegion"),status=$("lbArtStatus"),results=$("lbArtResults"),source=$("lbArtSource");
const label={front:"Frente",spine:"Lombada",back:"Verso"};
const regionLabel=r=>({"North America":"América do Norte","United States":"Estados Unidos","Japan":"Japão","Europe":"Europa","World":"Mundial","Brazil":"Brasil","Germany":"Alemanha","Spain":"Espanha","France":"França","United Kingdom":"Reino Unido"}[r]||r||"Região não informada");
let seq=0,currentKey="",platform="",mode="front",games=[],media=[],oldOverflow="",busy=false;
const current=()=>selected!=null&&ovrKey(view[selected])===currentKey;
const open=()=>overlay.classList.contains("open");
function close(force=false){if(busy&&!force){status.textContent="Aguarde a gravação da imagem…";return;}seq++;overlay.classList.remove("open");document.body.style.overflow=oldOverflow;busy=false;go.disabled=false;}
function onOpen(){
 if(selected==null)return;
 if(!ssAccess.value.trim()){coverSearchPanel.classList.add("open");ssLiveStatus.textContent="Informe o código de acesso para consultar e salvar imagens.";ssAccess.focus();return;}
 const g=view[selected];currentKey=ovrKey(g);platform=g.p;query.value=(coverQuery.value.trim()||g.t).slice(0,140);
 if(typeof closeCoverSearch==="function")closeCoverSearch();
 oldOverflow=document.body.style.overflow;overlay.classList.add("open");document.body.style.overflow="hidden";
 mode="front";syncTabs();search();
}
function syncTabs(){for(const t of overlay.querySelectorAll(".wc-tab")){const on=t.dataset.mode===mode;t.classList.toggle("wc-on",on);t.setAttribute("aria-selected",String(on));}}
function clearMedia(){media=[];region.hidden=true;region.replaceChildren();results.replaceChildren();}
async function search(){
 if(!current()||busy)return;
 const q=query.value.trim();if(q.length<2){status.textContent="Digite pelo menos dois caracteres.";return;}
 const token=++seq;go.disabled=true;clearMedia();edition.hidden=true;edition.replaceChildren();games=[];status.textContent="Consultando LaunchBox…";source.href="https://gamesdb.launchbox-app.com/games/results?id="+encodeURIComponent(q);
 try{
  const data=await(await liveRequest("/launchbox-search",{q,platform})).json();
  if(token!==seq||!current()||!open())return;
  games=Array.isArray(data.results)?data.results:[];
  if(!games.length){status.textContent="Nenhum jogo encontrado. Tente outro nome ou título regional.";return;}
  edition.append(new Option("Selecione a edição / plataforma",""));
  for(const g of games)edition.append(new Option(g.title+" · "+g.platform+(g.match?" ✓":""),g.id));
  edition.hidden=false;
  const same=games.filter(g=>g.match);
  if(same.length){edition.value=same[0].id;await loadEdition();}
  else status.textContent="Nenhuma correspondência de plataforma automática. Escolha a edição correta na lista.";
 }catch(e){if(token===seq&&open())status.textContent=e.message||"Falha na consulta LaunchBox.";}
 finally{if(token===seq)go.disabled=false;}
}
async function loadEdition(){
 if(!current()||busy)return;
 const game=games.find(g=>g.id===edition.value),token=++seq;clearMedia();go.disabled=false;
 if(!game){status.textContent="Escolha a edição.";return;}
 source.href=game.page;status.textContent="Carregando as artes da edição…";
 try{
  const data=await(await liveRequest("/launchbox-media",{id:game.id})).json();
  if(token!==seq||!current()||!open())return;
  media=Array.isArray(data.results)?data.results:[];
  renderImages(true);
 }catch(e){if(token===seq&&open())status.textContent=e.message||"Falha ao carregar as artes.";}
}
function renderImages(resetRegion=false){
 results.replaceChildren();
 const face=media.filter(x=>x.face===mode);
 if(resetRegion){region.replaceChildren(new Option("Todas as regiões","*"));for(const r of [...new Set(face.map(x=>x.region||""))].sort())region.append(new Option(regionLabel(r),r));region.value="*";}
 region.hidden=!face.length;
 const list=face.filter(x=>region.value==="*"||x.region===region.value);
 status.textContent=list.length?list.length+" imagens de "+label[mode].toLowerCase()+" — selecione para salvar a original.":"Sem imagens de "+label[mode].toLowerCase()+" para esta edição/região.";
 for(const item of list){
  const b=document.createElement("button");b.type="button";b.className="lb-card";
  const im=document.createElement("img");im.src=item.thumb;im.alt=label[mode]+" — "+regionLabel(item.region);im.loading="lazy";im.referrerPolicy="no-referrer";
  const info=document.createElement("small");info.textContent=regionLabel(item.region)+(item.w&&item.h?" · "+item.w+"×"+item.h:"")+(item.reconstructed?" · Reconstruída":"");
  im.onerror=()=>{im.hidden=true;info.textContent+=" · Prévia indisponível";};
  b.append(im,info);b.addEventListener("click",()=>apply(item,b));results.append(b);
 }
}
function verifyImage(url){return new Promise((resolve,reject)=>{const im=new Image(),timeout=setTimeout(()=>{im.src="";reject(Error("Tempo excedido ao carregar a imagem original."));},15000);im.referrerPolicy="no-referrer";im.onload=()=>{clearTimeout(timeout);resolve(im.naturalWidth/im.naturalHeight);};im.onerror=()=>{clearTimeout(timeout);reject(Error("Não foi possível abrir a imagem original."));};im.src=url;});}
async function apply(item,button){
 if(!current()||busy||!open())return;
 const key=currentKey,face=item.face,requestSeq=seq;busy=true;button.disabled=true;go.disabled=true;edition.disabled=true;status.textContent="Verificando e salvando a imagem original…";
 try{
  const ratio=await verifyImage(item.full);if(requestSeq!==seq||!current()||!open())return;
  await saveGameState(key,{[face]:item.full});
  if(!current()||!open()||requestSeq!==seq)return;
  close(true);commitLiveFaces(key,{[face]:item.full},Number.isFinite(ratio)&&ratio>0?{[face]:ratio}:null);
  if(face==="front")$("dOvr").value=item.full;
  const msg=$("dOvrMsg");if(msg)msg.textContent="Arte LaunchBox salva no servidor.";
 }catch(e){if(open()&&current())status.textContent=e.message||"Não foi possível salvar a arte.";}
 finally{busy=false;button.disabled=false;go.disabled=false;edition.disabled=false;}
}
trigger.addEventListener("click",onOpen);go.addEventListener("click",search);edition.addEventListener("change",loadEdition);region.addEventListener("change",()=>renderImages());query.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();search();}});
$("lbArtClose").addEventListener("click",()=>close());overlay.addEventListener("click",e=>{if(e.target===overlay)close();});for(const t of overlay.querySelectorAll(".wc-tab"))t.addEventListener("click",()=>{if(busy)return;mode=t.dataset.mode;syncTabs();renderImages(true);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&open()){e.preventDefault();e.stopImmediatePropagation();close();}},true);
})();
