// Private upstream credentials are Worker secrets, never returned to the browser.
const ORIGIN="https://unrealwins.github.io";
let systemCache=null;
const regions=/^[a-z]{2,4}$/;
const kinds=new Set(["box-2D","box-2D-side","box-2D-back","box-texture","box-scan"]);
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin","Cache-Control":"no-store"}});}
export default {async fetch(req,env){
 let stage="inicialização";
 try{
  const u=new URL(req.url);
  if(req.headers.get("Origin")!==ORIGIN)return reply({error:"Origem não permitida"},403);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Authorization","Vary":"Origin"}});
  if(req.method!=="GET")return reply({error:"Método inválido"},405);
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
  stage="limite de consultas";
  if(!env.SEARCH_LIMITER)return reply({error:"Limite de consultas não configurado"},503);
  const limit=await env.SEARCH_LIMITER.limit({key:"personal-search"});
  if(!limit.success)return reply({error:"Limite temporário de consultas"},429);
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
  if(!/^\d{1,6}$/.test(system))return reply({error:"Plataforma inválida"},400);
  if(u.pathname==="/search"){
   const q=(u.searchParams.get("q")||"").trim();if(q.length<2||q.length>100)return reply({error:"Pesquisa de 2 a 100 caracteres"},400);
   const res=await upstream("jeuRecherche.php",{systemeid:system,recherche:q});if(!res.ok)return reply({error:"ScreenScraper indisponível",status:res.status},502);
   stage="leitura da resposta ScreenScraper";
   const data=await res.json();let games=data.response?.jeux||data.jeux||[];if(!Array.isArray(games))games=games.jeu|| (games.id?[games]:[]);if(!Array.isArray(games))games=[games];
   stage="processamento dos resultados";
   const results=games.filter(g=>g?.id&&String(g.systeme?.id||system)===system).map(g=>({id:String(g.id),names:(Array.isArray(g.noms)?g.noms:[]).map(n=>String(n.text||"").slice(0,160)).filter(Boolean),media:(Array.isArray(g.medias)?g.medias:[]).filter(m=>kinds.has(m.type)&&regions.test(m.region||"")).map(m=>({kind:m.type,region:m.region}))}));
   return reply({results});
  }
  if(u.pathname==="/media"){
   const id=u.searchParams.get("id")||"",kind=u.searchParams.get("kind")||"",region=u.searchParams.get("region")||"";
   if(!/^\d{1,10}$/.test(id)||!kinds.has(kind)||!regions.test(region))return reply({error:"Imagem inválida"},400);
   const res=await upstream("mediaJeu.php",{systemeid:system,jeuid:id,media:kind+"("+region+")",maxwidth:"1200",maxheight:"1200"});
   const type=res.headers.get("Content-Type")||"";if(!res.ok||!/^image\/(jpeg|png|webp)(;|$)/i.test(type))return reply({error:"Imagem indisponível"},404);
   const bytes=await res.arrayBuffer();if(bytes.byteLength>8000000)return reply({error:"Imagem muito grande"},413);
   return new Response(bytes,{headers:{"Content-Type":type,"Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
  return reply({error:"Rota inválida"},404);
 }catch(e){const category=e?.name==="TimeoutError"||e?.name==="AbortError"?"tempo limite":e?.name==="SyntaxError"?"resposta inválida": ["redirect_missing","redirect_blocked","redirect_limit"].includes(e?.message)?"redirecionamento não permitido":e?.name==="TypeError"?"erro de rede ou transporte":"falha de execução";return reply({error:"Falha em "+stage+" ("+category+")"},502);}
}};
