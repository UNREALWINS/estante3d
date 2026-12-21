// LaunchBox artwork picker — shared by Estante 3D and Coverflow.
(function(){
"use strict";
const web=document.getElementById("webCoverSearch");
if(!web||document.getElementById("lbArtSearch")||typeof liveRequest!=="function")return;
const trigger=document.createElement("button");trigger.type="button";trigger.className="ui";trigger.id="lbArtSearch";trigger.textContent="Buscar no LaunchBox";web.after(trigger);
const style=document.createElement("style");
style.textContent="#lbArtOverlay{position:fixed;inset:0;z-index:91;display:none;background:#06080cb8;backdrop-filter:blur(3px);padding:3vh 2vw;box-sizing:border-box}#lbArtOverlay.open{display:flex;align-items:center;justify-content:center}#lbArtModal{display:flex;flex-direction:column;gap:10px;width:min(980px,96vw);max-height:94vh;background:#12161d;color:var(--ink,#e7edf5);border:1px solid var(--line,#ffffff25);border-radius:14px;box-shadow:0 24px 70px #000a;padding:16px;box-sizing:border-box;min-width:0}#lbArtControls{display:flex;gap:8px;flex-wrap:wrap}#lbArtControls input{flex:1;min-width:120px}#lbArtEdition,#lbArtRegion{min-width:0;max-width:100%;width:100%}#lbArtTabs{display:flex;gap:6px}#lbArtTabs button{flex:1}#lbArtResults{flex:1 1 auto;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;align-content:start}#lbArtResults .lb-card{display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:6px;background:#0c0f14;border:1px solid #ffffff25;border-radius:9px;color:#e7edf5;text-align:center;cursor:pointer;min-width:0}#lbArtResults .lb-card:hover{border-color:#70c7ed}#lbArtResults .lb-card img{display:block;width:100%;height:150px;object-fit:contain}#lbArtResults .lb-card small{font-size:11px;overflow-wrap:anywhere}#lbArtResults .lb-card:disabled{opacity:.65;cursor:wait}#lbArtStatus{min-height:16px;overflow-wrap:anywhere}#lbArtSource{color:#75cbf0;font-size:12px;align-self:flex-start}#lbArtModal [hidden]{display:none!important}@media(max-width:600px){#lbArtModal{padding:12px}#lbArtResults{grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:7px}#lbArtResults .lb-card img{height:120px}#lbArtControls input{font-size:16px}}";
style.textContent+="#lbArtResults .lb-card{position:relative;padding-top:23px}#lbArtResults .lb-card input{position:absolute;top:5px;right:6px;width:17px;height:17px;margin:0;accent-color:#68d0f5;cursor:pointer}#lbArtResults .lb-card.lb-selected{border-color:#68d0f5;box-shadow:inset 0 0 0 1px #68d0f5;background:#13212d}#lbArtResults .lb-card:focus-within{outline:2px solid #68d0f5;outline-offset:1px}#lbArtResults .lb-card.lb-disabled{opacity:.65;cursor:wait}#lbArtActions{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid #ffffff18;padding-top:9px}#lbArtSelection{font-size:12px;color:#afc1d1;flex:1;min-width:120px;line-height:1.35}#lbArtApply{background:#68d0f5;color:#071823;font-weight:650;border-color:#68d0f5;white-space:nowrap}#lbArtApply:disabled{opacity:.45;cursor:not-allowed}#lbArtModal{max-height:94dvh}@media(max-width:600px){#lbArtActions{gap:6px}#lbArtApply{width:100%;min-height:39px}#lbArtSelection{font-size:11px}#lbArtResults .lb-card{padding-top:23px}}";
document.head.appendChild(style);
const overlay=document.createElement("div");overlay.id="lbArtOverlay";
overlay.innerHTML='<section id="lbArtModal" role="dialog" aria-modal="true" aria-label="Buscar no LaunchBox"><div class="wc-head"><strong>LaunchBox Games Database</strong><button type="button" id="lbArtClose" aria-label="Fechar">✕</button></div><div id="lbArtControls"><input class="ui" id="lbArtQuery" aria-label="Título do jogo" placeholder="Nome do jogo ou edição"><button class="ui" type="button" id="lbArtGo">Buscar</button></div><select class="ui" id="lbArtEdition" aria-label="Edição e plataforma" hidden></select><div id="lbArtTabs" role="tablist"><button type="button" class="wc-tab wc-on" data-mode="front">Frente</button><button type="button" class="wc-tab" data-mode="spine">Lombada</button><button type="button" class="wc-tab" data-mode="back">Verso</button></div><select class="ui" id="lbArtRegion" aria-label="Região" hidden></select><small id="lbArtStatus" role="status"></small><div id="lbArtResults"></div><div id="lbArtActions"><span id="lbArtSelection" aria-live="polite">0 de 3 selecionadas</span><button type="button" class="ui" id="lbArtApply" disabled>Importar selecionadas</button></div><a id="lbArtSource" target="_blank" rel="noopener noreferrer" href="https://gamesdb.launchbox-app.com/">Abrir no LaunchBox ↗</a></section>';
document.body.appendChild(overlay);
const $=id=>document.getElementById(id),query=$("lbArtQuery"),go=$("lbArtGo"),edition=$("lbArtEdition"),region=$("lbArtRegion"),status=$("lbArtStatus"),results=$("lbArtResults"),source=$("lbArtSource"),applyButton=$("lbArtApply"),selectionText=$("lbArtSelection");
const label={front:"Frente",spine:"Lombada",back:"Verso"};
const regionLabel=r=>({"North America":"América do Norte","United States":"Estados Unidos","Japan":"Japão","Europe":"Europa","World":"Mundial","Brazil":"Brasil","Germany":"Alemanha","Spain":"Espanha","France":"França","United Kingdom":"Reino Unido"}[r]||r||"Região não informada");
let seq=0,currentKey="",platform="",mode="front",games=[],media=[],oldOverflow="",busy=false;
const faces=["front","spine","back"],picks=new Map();let visibleCards=[];
const current=()=>selected!=null&&ovrKey(view[selected])===currentKey;
const open=()=>overlay.classList.contains("open");
function close(force=false){if(busy&&!force){status.textContent="Aguarde a importação das artes…";return;}seq++;overlay.classList.remove("open");document.body.style.overflow=oldOverflow;busy=false;go.disabled=false;}
function onOpen(){
 if(selected==null)return;
 if(!ssAccess.value.trim()){coverSearchPanel.classList.add("open");ssLiveStatus.textContent="Informe o código de acesso para consultar e salvar imagens.";ssAccess.focus();return;}
 const g=view[selected];currentKey=ovrKey(g);platform=g.p;query.value=(coverQuery.value.trim()||g.t).slice(0,140);
 if(typeof closeCoverSearch==="function")closeCoverSearch();
 oldOverflow=document.body.style.overflow;overlay.classList.add("open");document.body.style.overflow="hidden";
 mode="front";clearMedia();syncTabs();search();
}
function syncTabs(){for(const t of overlay.querySelectorAll(".wc-tab")){const face=t.dataset.mode,on=face===mode,checked=picks.has(face);t.classList.toggle("wc-on",on);t.setAttribute("aria-selected",String(on));t.textContent=label[face]+(checked?" ✓":"");t.setAttribute("aria-label",label[face]+(checked?", imagem selecionada":""));t.disabled=busy;}}
function syncSelection(){
 syncTabs();const n=picks.size;
 selectionText.textContent=n+"/3 selecionadas"+(n?" · "+faces.filter(face=>picks.has(face)).map(face=>label[face]).join(", "):"");
 applyButton.textContent=n===3?"Importar as 3 artes":n===1?"Importar 1 arte":n===2?"Importar 2 artes":"Importar selecionadas";
 applyButton.disabled=busy||!n;
 for(const {card,checkbox,item} of visibleCards){const chosen=picks.get(item.face)?.full===item.full;checkbox.checked=chosen;checkbox.disabled=busy;card.classList.toggle("lb-selected",chosen);card.classList.toggle("lb-disabled",busy);}
}
function clearMedia(){media=[];picks.clear();visibleCards=[];region.hidden=true;region.replaceChildren();results.replaceChildren();syncSelection();}
function toggleItem(item,checked){if(busy||!current()||!open())return;if(checked)picks.set(item.face,item);else if(picks.get(item.face)?.full===item.full)picks.delete(item.face);syncSelection();}
function setBusy(value){busy=value;go.disabled=value;edition.disabled=value;query.disabled=value;region.disabled=value;syncSelection();}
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
 results.replaceChildren();visibleCards=[];
 const face=media.filter(x=>x.face===mode);
 if(resetRegion){region.replaceChildren(new Option("Todas as regiões","*"));for(const r of [...new Set(face.map(x=>x.region||""))].sort())region.append(new Option(regionLabel(r),r));region.value="*";}
 region.hidden=!face.length;
 const list=face.filter(x=>region.value==="*"||x.region===region.value);
 status.textContent=list.length?list.length+" imagens de "+label[mode].toLowerCase()+" — marque uma imagem por aba.":"Sem imagens de "+label[mode].toLowerCase()+" para esta edição/região.";
 for(const item of list){
  const b=document.createElement("label");b.className="lb-card";
  const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.setAttribute("aria-label","Selecionar "+label[item.face].toLowerCase()+" — "+regionLabel(item.region));
  const im=document.createElement("img");im.src=item.thumb;im.alt=label[mode]+" — "+regionLabel(item.region);im.loading="lazy";im.referrerPolicy="no-referrer";
  const info=document.createElement("small");info.textContent=regionLabel(item.region)+(item.w&&item.h?" · "+item.w+"×"+item.h:"")+(item.reconstructed?" · Reconstruída":"");
  im.onerror=()=>{im.hidden=true;info.textContent+=" · Prévia indisponível";};
  b.append(checkbox,im,info);checkbox.addEventListener("change",()=>toggleItem(item,checkbox.checked));visibleCards.push({card:b,checkbox,item});results.append(b);
 }
 syncSelection();
}
function verifyImage(url){return new Promise((resolve,reject)=>{const im=new Image(),timeout=setTimeout(()=>{im.src="";reject(Error("Tempo excedido ao carregar a imagem original."));},15000);im.referrerPolicy="no-referrer";im.onload=()=>{clearTimeout(timeout);resolve(im.naturalWidth/im.naturalHeight);};im.onerror=()=>{clearTimeout(timeout);reject(Error("Não foi possível abrir a imagem original."));};im.src=url;});}
async function applySelected(){
 if(!current()||busy||!open()||!picks.size)return;
 const key=currentKey,requestSeq=seq,chosen=faces.filter(face=>picks.has(face)).map(face=>[face,picks.get(face)]);
 setBusy(true);status.textContent="Verificando "+chosen.length+(chosen.length===1?" imagem original…":" imagens originais…");
 try{
  // Verifica todas antes de qualquer gravação; não há importação parcial em caso de falha.
  const verified=await Promise.allSettled(chosen.map(([,item])=>verifyImage(item.full)));
  if(requestSeq!==seq||!current()||!open())return;
  const failures=chosen.filter((_,i)=>verified[i].status==="rejected").map(([face])=>label[face]);
  if(failures.length)throw Error("Não foi possível carregar: "+failures.join(", ")+". Nenhuma arte foi alterada. Selecione outra imagem ou tente novamente.");
  const updates={},ratios={};
  for(let j=0;j<chosen.length;j++){const [face,item]=chosen[j];updates[face]=item.full;const ratio=verified[j].value;if(Number.isFinite(ratio)&&ratio>0)ratios[face]=ratio;}
  status.textContent="Salvando "+chosen.length+(chosen.length===1?" arte…":" artes…");
  await saveGameState(key,updates);
  if(!current()||!open()||requestSeq!==seq)return;
  close(true);commitLiveFaces(key,updates,Object.keys(ratios).length?ratios:null);
  if(updates.front)$("dOvr").value=updates.front;
  const msg=$("dOvrMsg");if(msg)msg.textContent=chosen.length===1?"1 arte LaunchBox salva no servidor.":chosen.length+" artes LaunchBox salvas no servidor.";
 }catch(e){if(open()&&current())status.textContent=e.message||"Não foi possível salvar as artes.";}
 finally{setBusy(false);}
}
applyButton.addEventListener("click",applySelected);
trigger.addEventListener("click",onOpen);go.addEventListener("click",search);edition.addEventListener("change",loadEdition);region.addEventListener("change",()=>renderImages());query.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();search();}});
$("lbArtClose").addEventListener("click",()=>close());overlay.addEventListener("click",e=>{if(e.target===overlay)close();});for(const t of overlay.querySelectorAll(".wc-tab"))t.addEventListener("click",()=>{if(busy)return;mode=t.dataset.mode;syncTabs();renderImages(true);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&open()){e.preventDefault();e.stopImmediatePropagation();close();}},true);
})();
