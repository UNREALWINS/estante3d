// Public LaunchBox Games Database pages. No ScreenScraper credentials or
// quota are used. Only the requested lookup is fetched, never the full catalog.
const BASE="https://gamesdb.launchbox-app.com";
const CDN="https://images.launchbox-app.com/";
const R2="https://gamesdb-images.launchbox.gg/";
const cache=new Map();
const norm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const aliases={
 "playstation":["Sony Playstation"],"ps1":["Sony Playstation"],"playstation 2":["Sony Playstation 2"],"ps2":["Sony Playstation 2"],
 "playstation 3":["Sony Playstation 3"],"ps3":["Sony Playstation 3"],"playstation 4":["Sony Playstation 4"],"ps4":["Sony Playstation 4"],
 "playstation 5":["Sony Playstation 5"],"ps5":["Sony Playstation 5"],"psp":["Sony PSP"],"playstation vita":["Sony Playstation Vita"],
 "xbox":["Microsoft Xbox"],"xbox 360":["Microsoft Xbox 360"],"xbox one":["Microsoft Xbox One"],"xbox series x":["Microsoft Xbox Series X/S","Microsoft Xbox Series X"],
 "nes":["Nintendo Entertainment System"],"family computer famicom":["Nintendo Famicom","Nintendo Entertainment System"],
 "family computer disk system":["Nintendo Famicom Disk System"],"super famicom":["Nintendo Super Famicom","Super Nintendo Entertainment System"],
 "snes":["Super Nintendo Entertainment System"],"nintendo 64":["Nintendo 64"],"gamecube":["Nintendo GameCube"],"wii":["Nintendo Wii"],"wii u":["Nintendo Wii U"],
 "nintendo switch":["Nintendo Switch"],"nintendo switch 2":["Nintendo Switch 2"],"nintendo ds":["Nintendo DS"],"nintendo 3ds":["Nintendo 3DS"],
 "game boy":["Nintendo Game Boy"],"game boy color":["Nintendo Game Boy Color"],"game boy advance":["Nintendo Game Boy Advance"],
 "genesis mega drive":["Sega Genesis","Sega Mega Drive"],"sega master system":["Sega Master System"],"sega cd":["Sega CD","Sega Mega CD"],"sega 32x":["Sega 32X"],
 "saturn":["Sega Saturn"],"dreamcast":["Sega Dreamcast"],"game gear":["Sega Game Gear"],
 "neo geo aes":["SNK Neo Geo AES","SNK Neo Geo"],"neo geo mvs":["SNK Neo Geo MVS"],"neo geo cd":["SNK Neo Geo CD"],"neo geo pocket color":["SNK Neo Geo Pocket Color"],
 "pc engine":["NEC PC Engine","NEC TurboGrafx-16"],"pc":["Windows","MS-DOS"],"atari 2600 vcs":["Atari 2600"],"n gage":["Nokia N-Gage"]
};
function platformMatches(a,b){const n=norm(a);return !!n&&(n===norm(b)||(aliases[n]||[]).some(v=>norm(v)===norm(b)));}
function decode(s){return String(s||"").replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi,(m,v)=>{const k=v.toLowerCase(),named={amp:"&",quot:'"',apos:"'",lt:"<",gt:">",nbsp:" "};if(k in named)return named[k];const n=k.startsWith("#x")?parseInt(k.slice(2),16):Number(k.slice(1));return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m;});}
const plain=s=>decode(String(s||"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
function attr(s,key){const m=new RegExp("\\b"+key+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')","i").exec(s);return m?decode(m[1]??m[2]):"";}
function safeImage(s){try{const u=new URL(s,BASE);if(u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&["images.launchbox-app.com","gamesdb-images.launchbox.gg"].includes(u.hostname)&&/\.(?:jpe?g|png|webp)$/i.test(u.pathname))return u.href;}catch(_){}return "";}
function imageFile(file){file=String(file||"");if(!/^[a-z0-9_.-]+\.(?:jpe?g|png|webp)$/i.test(file)||file.includes(".."))return "";return safeImage((/^r2_/i.test(file)?R2:CDN)+file);}
export function parseLaunchboxSearch(html,query,platform){
 const out=[],seen=new Set();
 for(const m of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a\s*>/gi)){
  const href=attr(m[1],"href");const id=/^\/games\/details\/(\d{1,12})(?:-[^/?#]*)?$/i.exec(href)?.[1];if(!id||seen.has(id))continue;
  const title=plain(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(m[2])?.[1]);
  const cardTitle=/<div\b[^>]*class=["'][^"']*\bcardTitle\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(m[2])?.[1]||"";
  const system=plain(/<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(cardTitle)?.[1]);
  if(!title||!system)continue;seen.add(id);
  const thumb=safeImage(attr(/<img\b[^>]*>/i.exec(m[2])?.[0]||"","src"));
  out.push({id,title:title.slice(0,180),platform:system.slice(0,100),thumb,page:BASE+href,match:platformMatches(platform,system)});
 }
 const q=norm(query);
 function score(g){const t=norm(g.title);return (g.match?100:0)+(t===q?50:t.includes(q)?25:0);}
 return out.sort((a,b)=>score(b)-score(a)).slice(0,50);
}
export function parseLaunchboxMedia(html){
 const script=/<script\b[^>]*\bid=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script\s*>/i.exec(html);
 if(!script)throw Error("Página de mídia sem dados reconhecidos.");
 const raw=JSON.parse(script[1]);if(!Array.isArray(raw))throw Error("Formato de mídia não reconhecido.");
 const game=raw.find(v=>v&&typeof v==="object"&&!Array.isArray(v)&&"gameImages" in v&&"gameKey" in v);
 if(!game||!Array.isArray(raw[game.gameImages]))throw Error("Lista de mídias não encontrada.");
 const read=(o,k)=>raw[o?.[k]],name=String(read(game,"name")||"");
 const platform=String(read(read(game,"platform"),"name")||"");
 const results=[],seen=new Set();
 for(const ref of raw[game.gameImages]){
  const v=raw[ref];if(!v||typeof v!=="object")continue;
  const type=String(read(v,"imageTypeName")||"");
  const match=/^Box - (Front|Back|Spine)( - Reconstructed)?$/i.exec(type);if(!match)continue;
  const full=imageFile(read(v,"fullGameImageFileName"));if(!full||seen.has(full))continue;seen.add(full);
  const thumb=imageFile(read(v,"imageFileName"))||full;
  results.push({face:match[1].toLowerCase(),reconstructed:!!match[2],region:String(read(v,"regionName")||"").slice(0,100),w:Number(read(v,"fullGameImageWidth"))||0,h:Number(read(v,"fullGameImageHeight"))||0,thumb,full});
 }
 results.sort((a,b)=>Number(a.reconstructed)-Number(b.reconstructed)||(b.w*b.h-a.w*a.h));
 return {title:name,platform,results:results.slice(0,150)};
}
async function htmlPage(path,timeout=15000){
 const original=new URL(path,BASE);let u=original;
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);
 try{
  for(let i=0;i<3;i++){
   const r=await fetch(u.href,{redirect:"manual",signal:ctl.signal,headers:{"User-Agent":"UNREALGAMES Estante3D (personal cover lookup)","Accept":"text/html"}});
   if([301,302,303,307,308].includes(r.status)){
    const loc=r.headers.get("Location");if(!loc)throw Error("Redirecionamento inválido.");
    const next=new URL(loc,u);if(next.origin!==BASE)throw Error("Redirecionamento fora do LaunchBox.");u=next;continue;
   }
   if(!r.ok)throw Error("LaunchBox indisponível (HTTP "+r.status+").");
   if(Number(r.headers.get("Content-Length")||0)>6000000)throw Error("Resposta muito grande.");
   const html=await r.text();if(html.length>6000000)throw Error("Resposta muito grande.");
   return html;
  }throw Error("Redirecionamentos em excesso.");
 }finally{clearTimeout(timer);}
}
function cached(key){const x=cache.get(key);if(x&&Date.now()-x.at<15*60000)return x.value;cache.delete(key);return null;}
function put(key,value){if(cache.size>=60)cache.delete(cache.keys().next().value);cache.set(key,{at:Date.now(),value});return value;}
export async function launchboxRequest(u){
 try{
  if(u.pathname==="/launchbox-search"){
   const q=(u.searchParams.get("q")||"").trim(),platform=(u.searchParams.get("platform")||"").trim().slice(0,120);
   if(q.length<2||q.length>140)return {status:400,data:{error:"Pesquisa de 2 a 140 caracteres."}};
   const key="search:"+q.toLowerCase()+"|"+platform.toLowerCase();let results=cached(key);
   if(!results){
    const html=await htmlPage("/games/results?id="+encodeURIComponent(q));results=parseLaunchboxSearch(html,q,platform);
    if(!results.length&&!/0\s+results|no results|no games found/i.test(html))throw Error("Estrutura dos resultados do LaunchBox não reconhecida.");
    put(key,results);
   }
   return {status:200,data:{source:"LaunchBox Games Database",results}};
  }
  const id=u.searchParams.get("id")||"";if(!/^\d{1,12}$/.test(id))return {status:400,data:{error:"Jogo inválido."}};
  const key="media:"+id;let data=cached(key);
  if(!data)data=put(key,parseLaunchboxMedia(await htmlPage("/games/details/"+id)));
  return {status:200,data:{source:"LaunchBox Games Database",page:BASE+"/games/details/"+id,...data}};
 }catch(e){return {status:502,data:{error:String(e.message||"LaunchBox indisponível.").slice(0,200)}};}
}

const ytID=/^[A-Za-z0-9_-]{11}$/;
export function youtubeID(value){
 try{
  const u=new URL(decode(String(value||"")));if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
  let id="";
  if(u.hostname==="youtu.be")id=u.pathname.split("/")[1];
  else if(["www.youtube.com","youtube.com","m.youtube.com","www.youtube-nocookie.com"].includes(u.hostname)){
   id=u.pathname==="/watch"?u.searchParams.get("v"):(/^\/(?:embed|shorts)\/([^/]+)$/.exec(u.pathname)||[])[1];
  }
  return ytID.test(id||"")?id:"";
 }catch(_){return "";}
}
export function parseLaunchboxTrailer(html){
 const script=/<script\b[^>]*\bid=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script\s*>/i.exec(html);
 if(script)try{
  const raw=JSON.parse(script[1]);
  const game=raw.find(v=>v&&typeof v==="object"&&!Array.isArray(v)&&"gameImages" in v&&"gameKey" in v);
  if(game)for(const [k,v] of Object.entries(game))if(/video/i.test(k)){const id=youtubeID(raw[v]);if(id)return id;}
 }catch(_){}
 // Prefer the explicit Video field; never take unrelated links elsewhere.
 const section=/<(?:dt|label|h[2345]|strong|span|div|p)\b[^>]*>\s*Video\s*<\/(?:dt|label|h[2345]|strong|span|div|p)>([\s\S]{0,800})/gi;
 for(const m of html.matchAll(section)){
  for(const a of m[1].matchAll(/<a\b([^>]+)>/gi)){const id=youtubeID(attr(a[1],"href"));if(id)return id;}
  const u=m[1].match(/https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)[A-Za-z0-9_-]{11}/i);if(u){const id=youtubeID(u[0]);if(id)return id;}
 }
 return "";
}

const trailerCache=new Map(),pendingTrailers=new Map();
// Normaliza algarismos romanos usados em títulos, sem relaxar a identidade do jogo.
const videoNorm=v=>norm(v).replace(/\b(ii|iii|iv|vi|vii|viii|ix|xi|xii)\b/g,s=>({ii:"2",iii:"3",iv:"4",vi:"6",vii:"7",viii:"8",ix:"9",xi:"11",xii:"12"})[s]);
const verifiedNinja=[["CYS60ObbyZo","Ninja Gaiden 2 Black — Announcement Trailer | PS5 Games (PlayStation)","trailer"],["45eAlLDQA6I","Ninja Gaiden 2 Black — Launch Trailer (Koei Tecmo)","trailer"],["MFjWCZIVZDw","Ninja Gaiden 2 Black — Official Launch Trailer (Xbox)","trailer"],["Kocz8EoGT5U","Ninja Gaiden 2 Black — Gameplay PS5 Pro No Commentary","gameplay"],["8sBnry47L8M","Ninja Gaiden 2 Black — Full Game Gameplay PS5 Pro","gameplay"]];
function verifiedRows(q,platform){return videoNorm(q)==="ninja gaiden 2 black"&&/^(?:sony )?(?:playstation 5|ps5)$/.test(norm(platform))?verifiedNinja.map(([id,title])=>({url:"https://www.youtube.com/watch?v="+id,title,source:"Vídeo verificado"})):[];}
export function rankTrailerResults(rows,q,platform,year,mode){
 const words=videoNorm(q).split(" ").filter(Boolean),target=words.join(" "),plat=norm(platform),out=[];
 const hints=[plat,...(aliases[plat]||[]).map(norm)];
 if(plat.startsWith("neo geo"))hints.push("neo geo");
 const ps=/^(?:sony )?playstation(?: (\d))?$/.exec(plat);if(ps)hints.push("ps"+(ps[1]||"1"));
 for(const it of rows||[]){
  const id=youtubeID(it.url),label=plain(it.title).slice(0,180),title=videoNorm(label),tokens=title.split(" ");
  if(!id||!title||!words.every(word=>tokens.includes(word))||/\b(reaction|review|fan made|concept trailer|podcast|commentary reaction|shorts)\b/.test(title)||/\/shorts\//.test(it.url))continue;
  const after=title.includes(target)?title.slice(title.indexOf(target)+target.length).trim():"";
  if(/^(?:[2-9]|ii|iii|iv|v|vi|vii|viii|ix|x)\b/.test(after))continue;
  const announcement=/\b(announcement|announce|reveal|teaser)\b/.test(title),trailer=/\btrailer\b/.test(title)||announcement,launch=/\blaunch trailer\b/.test(title),official=/\bofficial\b/.test(title);
  const gameplay=/\b(gameplay|longplay|walkthrough|playthrough|full game|no commentary|sem comentarios)\b/.test(title),silent=/\b(no commentary|no comment|without commentary|sem comentarios|sem comentario|no comments|longplay)\b/.test(title);
  const preview=/\b(preview|demo)\b/.test(title),platformHit=hints.some(h=>h&&(" "+title+" ").includes(" "+h+" "));
  if(!trailer&&!gameplay&&!preview&&!(title.includes(target)&&platformHit))continue;
  const score=(mode==="background"?(gameplay&&silent?600:launch?500:gameplay?400:trailer?300:preview?200:100):(launch?650:trailer&&official?630:trailer?600:gameplay&&silent?500:gameplay?400:preview?200:100))+(title.includes(target)?20:0)+(platformHit?(mode==="trailer"?45:12):0)+(announcement?15:0)+(year&&tokens.includes(year)?5:0);
  out.push({id,title:label,score,kind:trailer?"trailer":gameplay?"gameplay":preview?"preview":"video",source:it.source||"Brave Search"});
 }
 const seen=new Set();return out.sort((a,b)=>b.score-a.score).filter(v=>{if(seen.has(v.id))return false;seen.add(v.id);return true;});
}
async function braveVideoRows(query,env,web=false){
 const b=new URL("https://api.search.brave.com/res/v1/"+(web?"web":"videos")+"/search");
 b.searchParams.set("q",query+" site:youtube.com");b.searchParams.set("count","20");b.searchParams.set("safesearch","moderate");b.searchParams.set("spellcheck","false");
 try{const r=await fetch(b,{headers:{"X-Subscription-Token":env.BRAVE_KEY,Accept:"application/json"},signal:AbortSignal.timeout(3500)});if(r.ok){const j=await r.json();return {ok:true,rows:(web?j.web?.results||[]:j.results||j.videos?.results||[]).map(v=>({...v,source:"Brave Search"}))};}}catch(_){}
 return {ok:false,rows:[]};
}
async function youtubeRows(q,env){
 if(!env.YOUTUBE_API_KEY)return {ok:false,rows:[]};
 const u=new URL("https://www.googleapis.com/youtube/v3/search");
 for(const [k,v] of Object.entries({part:"snippet",type:"video",videoEmbeddable:"true",videoSyndicated:"true",maxResults:"20",q,key:env.YOUTUBE_API_KEY}))u.searchParams.set(k,v);
 try{const r=await fetch(u,{signal:AbortSignal.timeout(3500)});if(r.ok){const j=await r.json();return {ok:true,rows:(j.items||[]).map(v=>({url:"https://www.youtube.com/watch?v="+v.id?.videoId,title:v.snippet?.title,source:"YouTube"}))};}}catch(_){}
 return {ok:false,rows:[]};
}
async function launchboxVideo(q,platform){
 try{
  const searchKey="search:"+q.toLowerCase()+"|"+platform.toLowerCase();
  let games=cached(searchKey);
  if(!games)games=put(searchKey,parseLaunchboxSearch(await htmlPage("/games/results?id="+encodeURIComponent(q),3500),q,platform));
  const exact=games.find(g=>g.match&&norm(g.title)===norm(q));
  if(exact){const id=parseLaunchboxTrailer(await htmlPage("/games/details/"+exact.id,3500));if(id)return {id,title:q+" — vídeo cadastrado",kind:"video",source:"LaunchBox"};}
 }catch(_){}
 return null;
}
async function findVideo(q,platform,year,mode,env){
 const empty={id:"",kind:"",source:"",results:[]};
 const response=ranked=>{const results=ranked.slice(0,8).map(({score,...v})=>v);return {...results[0],results};};
 // Independent providers run concurrently; do not wait for LaunchBox if the search succeeds.
 const term=q+" "+platform, extra=mode==="trailer"?"trailer":"gameplay";
 const fallback=launchboxVideo(q,platform);
 const jobs=[];
 if(env.YOUTUBE_API_KEY)jobs.push(youtubeRows(q+" "+(mode==="trailer"?"trailer|announcement|reveal":"gameplay|trailer|announcement"),env));
 if(env.BRAVE_KEY)jobs.push(braveVideoRows(term+" "+extra,env),braveVideoRows(q+" gameplay no commentary",env,true),braveVideoRows(q+" announcement",env,true),braveVideoRows(q+" trailer",env,true));
 const answers=await Promise.all(jobs),rows=answers.flatMap(a=>a.rows).concat(verifiedRows(q,platform)),ranked=rankTrailerResults(rows,q,platform,year,mode);
 const searchState=!jobs.length?"unconfigured":!answers.some(a=>a.ok)?"unavailable":"complete";
 if(ranked.length)return {...response(ranked),searchState};
 const other=await fallback;return {...(other?response([other]):empty),searchState};
}
function videoStore(env){return env.SHELF_STORE.get(env.SHELF_STORE.idFromName("video-cache"));}
function trailerKey(u){return [norm(u.searchParams.get("q")),norm(u.searchParams.get("platform")),String(u.searchParams.get("year")||"").slice(0,4)].join("|");}
async function storedVideo(env,key,value,ifAbsent=false){
 const u=new URL("https://shelf.internal/video-cache");u.searchParams.set("key",key);if(ifAbsent)u.searchParams.set("ifAbsent","1");
 try{const r=await videoStore(env).fetch(new Request(u,{method:value===undefined?"GET":"PUT",body:value===undefined?undefined:JSON.stringify(value)}));if(r.ok)return await r.json();}catch(_){}
 return null;
}
export async function trailerChoice(u,req,env,automatic=false){
 const key=trailerKey(u);if(key.length>250||!norm(u.searchParams.get("q")))return {status:400,data:{error:"Jogo inválido"}};
 let body;try{body=await req.json();}catch(_){return {status:400,data:{error:"Dados inválidos"}};}
 if(!ytID.test(body?.id||""))return {status:400,data:{error:"Vídeo inválido"}};
 const choice={id:body.id,kind:["trailer","gameplay","preview"].includes(body.kind)?body.kind:"video",source:automatic?"Padrão automático":"Escolha manual",title:plain(body.title).slice(0,180)};
 const r=await storedVideo(env,"choice|"+key,{at:Date.now(),data:choice},automatic);return r?.saved?{status:200,data:{saved:true,preferred:r.record?.data||choice}}:{status:503,data:{error:"Não foi possível salvar no servidor"}};
}
export async function trailerRequest(u,env){
 const q=(u.searchParams.get("q")||"").trim(),platform=(u.searchParams.get("platform")||"").trim().slice(0,100),year=(u.searchParams.get("year")||"").slice(0,4),mode=u.searchParams.get("mode")==="trailer"?"trailer":"background";
 if(q.length<2||q.length>140)return {status:400,data:{error:"Título inválido"}};
 const gameKey=trailerKey(u),key="v4|"+gameKey+"|"+mode,refresh=u.searchParams.get("refresh")==="1";
 const [saved,choice]=await Promise.all([storedVideo(env,key),storedVideo(env,"choice|"+gameKey)]);
 const preferred=choice?.data;
 const wrap=data=>({status:200,data:{...data,preferred:preferred||null}});
 const found=trailerCache.get(key)||saved;
 // Um padrão confirmado dispensa qualquer nova busca em segundo plano.
 if(!refresh&&mode==="background"&&ytID.test(preferred?.id||""))return wrap({...found?.data,...preferred,results:found?.data?.results||[]});
 if(!refresh&&found&&Date.now()-found.at<(found.data.results?.length>=5?2592000000:found.data.id?86400000:300000))return wrap(found.data);
 if(!pendingTrailers.has(key)){
  const p=findVideo(q,platform,year,mode,env).then(async data=>{if(!data.id&&found?.data?.id)data=found.data;const record={at:Date.now(),data};if(trailerCache.size>=200)trailerCache.delete(trailerCache.keys().next().value);trailerCache.set(key,record);if(data.id)await storedVideo(env,key,record);return data;}).finally(()=>pendingTrailers.delete(key));
  pendingTrailers.set(key,p);
 }
 return wrap(await pendingTrailers.get(key));
}
