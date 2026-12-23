import {launchboxRequest,trailerRequest,trailerChoice} from "./launchbox.js";
// Private upstream credentials are Worker secrets, never returned to the browser.
const ORIGIN="https://unrealwins.github.io";
let systemCache=null;
const regions=/^[a-z]{2,4}$/;
const kinds=new Set(["box-2D","box-2D-side","box-2D-back","box-texture","box-scan"]);
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin","Cache-Control":"no-store"}});}
function cleanKey(value){value=String(value||"").trim();return value.length>=3&&value.length<=260?value:"";}
function parseCsv(text,delim){const rows=[];let row=[],field="",q=false;text=String(text||"").replace(/^﻿/,"");for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else q=false;}else field+=c;}else{if(c==='"')q=true;else if(c===delim){row.push(field);field="";}else if(c==="\n"){row.push(field);rows.push(row);row=[];field="";}else if(c!=="\r")field+=c;}}if(field.length||row.length){row.push(field);rows.push(row);}return rows;}
// Metadata only; never changes a game's saved artwork or collection record.
function gameInfoText(value){if(value==null)return "";if(typeof value==="string"||typeof value==="number")return String(value).trim();if(Array.isArray(value))return [...new Set(value.map(gameInfoText).filter(Boolean))].join(", ");return gameInfoText(value.text??value.nom??value.name??"");}
function gameInfoList(value){if(!value)return [];return Array.isArray(value)?value:typeof value==="object"&&("text" in value||"nom" in value)?[value]:typeof value==="object"?Object.values(value):[value];}
function screenScraperDetails(game){
 const dates=gameInfoList(game.dates).map(d=>({date:gameInfoText(d),region:String(d?.region||"").toLowerCase()})).filter(d=>/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(d.date)).slice(0,24);
 const genres=gameInfoList(game.genres).map(g=>{const names=gameInfoList(g?.noms||g?.nom);const preferred=names.find(n=>/^(pt|pt-br|br|por)$/i.test(n?.langue||n?.lang||""))||names.find(n=>/^(en|eng)$/i.test(n?.langue||n?.lang||""))||names[0];return gameInfoText(preferred||g);}).filter(Boolean);
 const raw=gameInfoText(game.note),rating=raw!==""&&Number.isFinite(Number(raw))&&Number(raw)>=0&&Number(raw)<=20?Math.round(Number(raw)*5):null;
 return {dates,genres:[...new Set(genres)].slice(0,12),developer:gameInfoText(game.developpeur).slice(0,400),publisher:gameInfoText(game.editeur).slice(0,400),players:gameInfoText(game.joueurs).slice(0,80),rating,source:"ScreenScraper"};
}
export class ShelfStore{
 constructor(ctx){this.ctx=ctx;}
 async fetch(req){
  const u=new URL(req.url);
  if(u.pathname==="/video-cache"){
   const k=String(u.searchParams.get("key")||"");if(!k||k.length>280)return reply({error:"Chave inválida"},400);
   const key="video:"+k;
   if(req.method==="GET")return reply(await this.ctx.storage.get(key)||null);
   if(req.method!=="PUT")return reply({error:"Método inválido"},405);
   let data;try{data=await req.json();}catch(_){return reply({error:"Dados inválidos"},400);}
   if(!data||JSON.stringify(data).length>12000)return reply({error:"Dados inválidos"},400);
   if(u.searchParams.get("ifAbsent")==="1"){
    const record=await this.ctx.storage.transaction(async txn=>{const existing=await txn.get(key);if(existing)return existing;await txn.put(key,data);return data;});
    return reply({saved:true,record});
   }
   await this.ctx.storage.put(key,data);return reply({saved:true,record:data});
  }
  if(u.pathname==="/state-all"){
   // Leitura de todas as artes/ajustes salvos de uma vez (sem descrições, para reduzir o tamanho).
   const all=await this.ctx.storage.list({prefix:"game:"}),games={};
   for(const [k,v] of all){const rest=k.slice(5),i=rest.lastIndexOf(":"),gameKey=rest.slice(0,i),field=rest.slice(i+1);if(field==="description"||v===""||v==null)continue;(games[gameKey]||(games[gameKey]={}))[field]=v;}
   return reply({games});
  }
  const key=cleanKey(u.searchParams.get("key"));if(!key)return reply({error:"Jogo inválido"},400);const prefix="game:"+key+":";
  if(req.method==="GET"){const values=await this.ctx.storage.get([prefix+"front",prefix+"back",prefix+"spine",prefix+"description",prefix+"rotations",prefix+"settings"]);return reply({front:values.get(prefix+"front")||"",back:values.get(prefix+"back")||"",spine:values.get(prefix+"spine")||"",description:values.get(prefix+"description")||"",rotations:values.get(prefix+"rotations")||{front:0,back:0,spine:0},settings:values.get(prefix+"settings")||{}});}
  if(req.method!=="PUT")return reply({error:"Método inválido"},405);let body;try{body=await req.json();}catch(_){return reply({error:"Dados inválidos"},400);}const writes=new Map();
  for(const face of ["front","back","spine"]){if(face in body){const v=String(body[face]||"");if(v.length>450000||v&&!/^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/i.test(v))return reply({error:"Arte inválida"},400);writes.set(prefix+face,v);}}
  if("description" in body){const v=String(body.description||"").trim();if(v.length>6000)return reply({error:"Descrição muito longa"},400);writes.set(prefix+"description",v);}
  if("rotations" in body){const r=body.rotations||{},out={};for(const face of ["front","back","spine"])out[face]=((Number(r[face])||0)%360+360)%360;writes.set(prefix+"rotations",out);}
  if("settings" in body){const s=body.settings||{},out={...((await this.ctx.storage.get(prefix+"settings"))||{})};if("caseFormat" in s&&["jewel","longbox",""] .includes(String(s.caseFormat||"")))out.caseFormat=String(s.caseFormat||"");if(typeof s.stretch==="boolean")out.stretch=s.stretch;if("orient" in s&&["portrait","landscape",""].includes(String(s.orient||"")))out.orient=String(s.orient||"");if(typeof s.jp==="boolean")out.jp=s.jp;if(typeof s.ps1LongboxHinge==="boolean")out.ps1LongboxHinge=s.ps1LongboxHinge;if(typeof s.displayTitle==="string")out.displayTitle=s.displayTitle.trim().slice(0,200);writes.set(prefix+"settings",out);}
  if(!writes.size)return reply({error:"Nenhuma alteração"},400);await this.ctx.storage.put(Object.fromEntries(writes));return reply({saved:true});
 }
}
export default {async fetch(req,env){
 let stage="inicialização";
 try{
  const u=new URL(req.url);
  if(req.headers.get("Origin")!==ORIGIN)return reply({error:"Origem não permitida"},403);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, PUT, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Vary":"Origin"}});
  if(!["GET","PUT"].includes(req.method))return reply({error:"Método inválido"},405);
  // Leitura pública do estado salvo (capas, rotações, ajustes): qualquer aparelho vê a estante como ela é.
  // Gravar (PUT /state) continua exigindo o código de acesso, mais abaixo.
  if(req.method==="GET"&&(u.pathname==="/state"||u.pathname==="/state-all")){
   const target=new URL("https://shelf.internal"+u.pathname);
   if(u.pathname==="/state"){const key=cleanKey(u.searchParams.get("key"));if(!key)return reply({error:"Jogo inválido"},400);target.searchParams.set("key",key);}
   return env.SHELF_STORE.get(env.SHELF_STORE.idFromName("collection")).fetch(new Request(target,{method:"GET"}));
  }
  stage="autenticação";
  const expected=typeof env.SEARCH_TOKEN==="string"?env.SEARCH_TOKEN.trim():"";
  if(!expected)return reply({error:"Código de acesso não configurado no Worker"},503);
  const header=req.headers.get("Authorization")||"";
  const supplied=header.startsWith("Bearer ")?header.slice(7).trim():"";
  if(!supplied)return reply({error:"Informe o código de acesso SEARCH_TOKEN"},401);
  const encoder=new TextEncoder();
  const a=await crypto.subtle.digest("SHA-256",encoder.encode(supplied));
  const b=await crypto.subtle.digest("SHA-256",encoder.encode(expected));
  const aa=new Uint8Array(a),bb=new Uint8Array(b);let diff=0;for(let i=0;i<32;i++)diff|=aa[i]^bb[i];
  if(diff!==0)return reply({error:"Código de acesso não corresponde ao cadastrado no Worker"},401);
  if(u.pathname==="/auth")return reply({ok:true});
  if(u.pathname==="/collection"){
   if(!env.COLLECTION_TOKEN)return reply({error:"Token de leitura da coleção não configurado no Worker (COLLECTION_TOKEN)."},501);
   let text;
   try{
    const gh=await fetch("https://api.github.com/repos/UNREALWINS/unrealgames/contents/colecao.csv?ref=main",{headers:{Authorization:"Bearer "+env.COLLECTION_TOKEN,Accept:"application/vnd.github.raw+json","User-Agent":"Estante3D"}});
    if(!gh.ok)return reply({error:"Falha ao ler a coleção (HTTP "+gh.status+")"},502);
    text=await gh.text();
   }catch(_){return reply({error:"Falha de rede ao ler a coleção"},502);}
   const rows=parseCsv(text,";");
   if(rows.length<2)return reply({error:"Coleção vazia ou ilegível"},502);
   const head=rows[0].map(x=>String(x||"").trim());
   const ti=head.indexOf("Título"),pi=head.indexOf("Plataforma");
   if(ti<0||pi<0)return reply({error:"Cabeçalho inválido no CSV (faltam Título/Plataforma)"},502);
   const keys=[];
   for(let i=1;i<rows.length;i++){const r=rows[i];const t=String(r[ti]||"").trim(),p=String(r[pi]||"").trim();if(t&&p)keys.push(p+"|"+t);}
   return reply({count:keys.length,keys});
  }
  if(u.pathname==="/state"){
   const key=cleanKey(u.searchParams.get("key"));if(!key)return reply({error:"Jogo inválido"},400);const id=env.SHELF_STORE.idFromName("collection");const target=new URL("https://shelf.internal/state");target.searchParams.set("key",key);return env.SHELF_STORE.get(id).fetch(new Request(target,{method:req.method,body:req.method==="PUT"?req.body:undefined,headers:{"Content-Type":"application/json"}}));
  }
  if(u.pathname==="/trailer-choice"||u.pathname==="/trailer-default"){
   if(req.method!=="PUT")return reply({error:"Método inválido"},405);
   const result=await trailerChoice(u,req,env,u.pathname==="/trailer-default");return reply(result.data,result.status);
  }
  stage="limite de consultas";
  if(!env.SEARCH_LIMITER)return reply({error:"Limite de consultas não configurado"},503);
  const limit=await env.SEARCH_LIMITER.limit({key:"personal-search"});
  if(!limit.success)return reply({error:"Limite temporário de consultas"},429);
  if(u.pathname==="/trailer"){
    if(req.method!=="GET")return reply({error:"Método inválido"},405);
    const result=await trailerRequest(u,env);return reply(result.data,result.status);
  }
  if(u.pathname==="/launchbox-search"||u.pathname==="/launchbox-media"){
    if(req.method!=="GET")return reply({error:"Método inválido"},405);
    const result=await launchboxRequest(u);return reply(result.data,result.status);
  }
  const system=u.searchParams.get("system")||"";
  const auth={devid:env.SS_DEVID,devpassword:env.SS_DEVPASSWORD,ssid:env.SS_USER,sspassword:env.SS_PASSWORD,softname:"Estante3D",output:"json"};
  if(!auth.devid||!auth.devpassword||!auth.ssid||!auth.sspassword)return reply({error:"Serviço não configurado"},503);
  async function upstream(endpoint,params){stage="conexão com ScreenScraper";const url=new URL("https://api.screenscraper.fr/api2/"+endpoint);for(const [k,v] of Object.entries({...auth,...params}))url.searchParams.set(k,v);const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),25000);
  try{
    for(let hop=0;hop<3;hop++){
      const response=await fetch(url.toString(),{redirect:"manual",signal:controller.signal,headers:{"User-Agent":"Estante3D","Accept":"*/*"}});
      if(![301,302,303,307,308].includes(response.status))return response;
      const location=response.headers.get("Location");
      if(!location)throw new Error("redirect_missing");
      const target=new URL(location,url);
      if(target.protocol!=="https:"||target.hostname!=="api.screenscraper.fr"||target.port||target.username||target.password)throw new Error("redirect_blocked");
      url.href=target.href;
    }
    throw new Error("redirect_limit");
  }finally{clearTimeout(timer);}}
  if(u.pathname==="/systems"){
   if(systemCache&&Date.now()-systemCache.at<3600000)return reply({systems:systemCache.items});
   const res=await upstream("systemesListe.php",{});
   if(!res.ok)return reply({error:"Lista de plataformas indisponível ("+res.status+")"},502);
   const data=await res.json();let rows=data.response?.systemes||data.systemes||[];
   if(!Array.isArray(rows))rows=rows.systeme||Object.values(rows);
   if(!Array.isArray(rows))rows=[rows];
   const items=rows.filter(x=>x&&/^\d{1,6}$/.test(String(x.id))).map(x=>({id:String(x.id),name:String(x.noms?.nom_eu||x.noms?.nom_us||x.noms?.nom_recalbox||x.nom||x.name||("Sistema "+x.id)).slice(0,150)}));
   if(!items.length)return reply({error:"Lista de plataformas vazia"},502);
   systemCache={at:Date.now(),items};return reply({systems:items});
  }
  if(u.pathname==="/image-search"){
   const q=(u.searchParams.get("q")||"").trim();
   if(q.length<2||q.length>140)return reply({error:"Pesquisa de 2 a 140 caracteres"},400);
   const type=(u.searchParams.get("type")||"front").toLowerCase();
   const mode=["front","spine","back"].includes(type)?type:"front";
   const term=mode==="spine"?q+" game spine":mode==="back"?q+" game back cover":q+" game cover";
   stage="busca de imagens na web";
   const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";
   const AL="pt-BR,pt;q=0.9,en;q=0.8";
   const decode=x=>String(x||"").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">");
   async function steamgrid(){
    if(!env.STEAMGRIDDB_KEY)return null;
    const h={Authorization:"Bearer "+env.STEAMGRIDDB_KEY,Accept:"application/json"};
    const sr=await fetch("https://www.steamgriddb.com/api/v2/search/autocomplete/"+encodeURIComponent(q),{headers:h});
    if(!sr.ok)return null;
    const sj=await sr.json();
    const games=(sj&&Array.isArray(sj.data))?sj.data.slice(0,3):[];
    if(!games.length)return [];
    const out=[];
    for(const gm of games){
     if(out.length>=24)break;
     try{
      const gr=await fetch("https://www.steamgriddb.com/api/v2/grids/game/"+gm.id+"?dimensions=600x900,342x482,660x930&nsfw=any&limit=20",{headers:h});
      if(!gr.ok)continue;
      const gj=await gr.json();
      for(const it of (gj&&Array.isArray(gj.data)?gj.data:[])){
       if(it.url)out.push({thumb:String(it.thumb||it.url),full:String(it.url),title:String(gm.name||"").slice(0,140),w:it.width||0,h:it.height||0});
       if(out.length>=24)break;
      }
     }catch(_){}
    }
    return out;
   }
   async function brave(t){
    if(!env.BRAVE_KEY)return null;
    const r=await fetch("https://api.search.brave.com/res/v1/images/search?count=30&q="+encodeURIComponent(t),{headers:{"X-Subscription-Token":env.BRAVE_KEY,"Accept":"application/json","Accept-Language":AL}});
    if(!r.ok)return null;
    const j=await r.json();
    return (j&&Array.isArray(j.results)?j.results:[]).map(it=>({thumb:String((it.thumbnail&&it.thumbnail.src)||(it.properties&&it.properties.url)||""),full:String((it.properties&&it.properties.url)||it.url||""),title:String(it.title||"").slice(0,140)}));
   }
   async function bing(t){
    const res=await fetch("https://www.bing.com/images/search?q="+encodeURIComponent(t)+"&form=HDRSC2&first=1&count=35",{headers:{"User-Agent":UA,"Accept":"text/html","Accept-Language":AL}});
    if(!res.ok)return [];
    const html=await res.text();const out=[];const re=/m="(\{[^"]+\})"/g;let m;
    while((m=re.exec(html))&&out.length<30){try{const o=JSON.parse(decode(m[1]));const thumb=o.turl||o.murl,full=o.murl||o.turl;if(thumb)out.push({thumb,full,title:String(o.t||"").slice(0,140)});}catch(_){}}
    return out;
   }
   async function yandex(t){
    const res=await fetch("https://yandex.com/images/search?text="+encodeURIComponent(t)+"&isize=medium",{headers:{"User-Agent":UA,"Accept":"text/html","Accept-Language":AL}});
    if(!res.ok)return [];
    const html=await res.text();const out=[];const re=/data-bem="([^"]+)"/g;let m;
    while((m=re.exec(html))&&out.length<40){try{const o=JSON.parse(decode(m[1]));const si=o["serp-item"];if(!si)continue;let full=si.img_href||"";let thumb=(si.preview&&si.preview[0]&&si.preview[0].url)||full;if(thumb&&thumb.startsWith("//"))thumb="https:"+thumb;if(full&&full.startsWith("//"))full="https:"+full;if(thumb)out.push({thumb,full:full||thumb,title:String((si.snippet&&si.snippet.title)||"").slice(0,140)});}catch(_){}}
    return out;
   }
   let results=null,usedSource="";
   if(mode==="front"){try{const s1=await steamgrid();if(s1&&s1.length){results=s1;usedSource="steamgriddb";}}catch(_){}}
   if(!results){try{const b=await brave(term);if(b&&b.length){results=b;usedSource="brave";}}catch(_){}}
   if(!results){try{const bg=await bing(term);if(bg.length){results=bg;usedSource="bing";}}catch(_){}}
   if(!results){try{const y=await yandex(term);if(y.length){results=y;usedSource="yandex";}}catch(_){}}
   results=(results||[]).filter(x=>/^https:\/\//.test(x.thumb)).slice(0,30);
   if(!results.length)return reply({error:"Nenhuma imagem encontrada para esse termo."},502);
   return reply({results,source:usedSource,mode});
  }
  if(!/^\d{1,6}$/.test(system))return reply({error:"Plataforma inválida"},400);
  // Preserve title hyphens; retry without them only when there are no results.
  async function searchGames(q){
   const alternatives=[...new Set([q,q.replace(/-+/g," ").replace(/\s+/g," ").trim(),q.replace(/-+/g,"")])];
   for(const term of alternatives){
    const res=await upstream("jeuRecherche.php",{systemeid:system,recherche:term});
    if(!res.ok){if(res.status===404)continue;return {status:res.status,games:[]};}
    stage="leitura da resposta ScreenScraper";
    const data=await res.json();let games=data.response?.jeux||data.jeux||[];
    if(!Array.isArray(games))games=games.jeu||(games.id?[games]:[]);
    if(!Array.isArray(games))games=[games];
    games=games.filter(g=>g?.id&&String(g.systeme?.id||system)===system);
    if(games.length)return {status:200,games};
   }
   return {status:200,games:[]};
  }
  if(u.pathname==="/search"){
   const q=(u.searchParams.get("q")||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\u2010-\u2015\u2212]/g,"-").replace(/[^a-zA-Z0-9-]+/g," ").replace(/(^|\s)-+|-+(?=\s|$)/g,"$1").replace(/\s+/g," ").trim();if(q.length<2||q.length>100)return reply({error:"Pesquisa de 2 a 100 caracteres"},400);
   const {status,games}=await searchGames(q);if(status!==200)return reply({error:"ScreenScraper indisponível",status},502);
   stage="processamento dos resultados";
   const results=games.filter(g=>g?.id&&String(g.systeme?.id||system)===system).map(g=>({id:String(g.id),names:(Array.isArray(g.noms)?g.noms:[]).map(n=>String(n.text||"").slice(0,160)).filter(Boolean),media:(Array.isArray(g.medias)?g.medias:[]).filter(m=>kinds.has(m.type)&&regions.test(m.region||"")).map(m=>({kind:m.type,region:m.region}))}));
   return reply({results});
  }
  if(u.pathname==="/game-info"){
   let id=u.searchParams.get("id")||"";
   if(!/^\d{1,10}$/.test(id)){const q=(u.searchParams.get("q")||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\u2010-\u2015\u2212]/g,"-").replace(/[^a-zA-Z0-9-]+/g," ").replace(/(^|\s)-+|-+(?=\s|$)/g,"$1").replace(/\s+/g," ").trim();if(q.length<2||q.length>100)return reply({error:"Pesquisa inválida"},400);const {status,games}=await searchGames(q);if(status!==200)return reply({error:"Jogo não encontrado"},404);const norm=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();const wanted=norm(q),exact=games.find(g=>(g.noms||[]).some(n=>norm(n.text)===wanted));if(u.searchParams.get("strict")==="1"&&!exact)return reply({error:"Nenhuma correspondência exata para este título"},404);id=String((exact||games[0]||{}).id||"");}
   if(!/^\d{1,10}$/.test(id))return reply({error:"Jogo não encontrado"},404);const res=await upstream("jeuInfos.php",{systemeid:system,gameid:id});if(!res.ok)return reply({error:"Informações indisponíveis"},502);const data=await res.json(),game=data.response?.jeu||data.jeu||{};let syn=game.synopsis||game.synopses||[];if(!Array.isArray(syn))syn=syn.synopsis||Object.values(syn);if(!Array.isArray(syn))syn=[syn];const pick=langs=>syn.find(x=>x&&langs.includes(String(x.langue||x.lang||x.region||"").toLowerCase())&&String(x.text||x.synopsis||"").trim());let item=pick(["pt","pt-br","br","por"]),description=String(item?.text||item?.synopsis||"").trim(),translated=false;if(!description){item=pick(["en","us","eng","wor"])||syn.find(x=>x&&String(x.text||x.synopsis||"").trim());description=String(item?.text||item?.synopsis||"").trim();}const sourceLang=String(item?.langue||item?.lang||item?.region||"").toLowerCase();if(description&&!/^(pt|pt-br|br|por)$/.test(sourceLang)){try{const tr=new URL("https://translate.googleapis.com/translate_a/single");for(const [k,v] of Object.entries({client:"gtx",sl:"auto",tl:"pt",dt:"t",q:description}))tr.searchParams.set(k,v);const rr=await fetch(tr);if(rr.ok){const j=await rr.json(),t=(j[0]||[]).map(x=>x?.[0]||"").join("").trim();if(t){description=t;translated=true;}}}catch(_){}}
   return reply({id,description,translated,sourceLang,details:screenScraperDetails(game)});
  }
  if(u.pathname==="/media"){
   const id=u.searchParams.get("id")||"",kind=u.searchParams.get("kind")||"",region=u.searchParams.get("region")||"";
   if(!/^\d{1,10}$/.test(id)||!kinds.has(kind)||!regions.test(region))return reply({error:"Imagem inválida"},400);
   const res=await upstream("mediaJeu.php",{systemeid:system,jeuid:id,media:kind+"("+region+")",maxwidth:"700",maxheight:"700"});
   const type=res.headers.get("Content-Type")||"";if(!res.ok||!/^image\/(jpeg|png|webp)(;|$)/i.test(type))return reply({error:"Imagem indisponível"},404);
   const bytes=await res.arrayBuffer();if(bytes.byteLength>8000000)return reply({error:"Imagem muito grande"},413);
   return new Response(bytes,{headers:{"Content-Type":type,"Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
  return reply({error:"Rota inválida"},404);
 }catch(e){const category=e?.name==="TimeoutError"||e?.name==="AbortError"?"tempo limite":e?.name==="SyntaxError"?"resposta inválida": ["redirect_missing","redirect_blocked","redirect_limit"].includes(e?.message)?"redirecionamento não permitido":e?.name==="TypeError"?"erro de rede ou transporte":"falha de execução";return reply({error:"Falha em "+stage+" ("+category+")"},502);}
}};
