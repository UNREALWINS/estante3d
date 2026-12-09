// Private upstream credentials are Worker secrets, never returned to the browser.
const ORIGIN="https://unrealwins.github.io";
const systems=new Set(["3","26","57","58","142","9","10","12"]);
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
  const system=u.searchParams.get("system");if(!systems.has(system))return reply({error:"Plataforma não suportada"},400);
  const auth={devid:env.SS_DEVID,devpassword:env.SS_DEVPASSWORD,ssid:env.SS_USER,sspassword:env.SS_PASSWORD,softname:"Estante3D",output:"json"};
  if(!auth.devid||!auth.devpassword||!auth.ssid||!auth.sspassword)return reply({error:"Serviço não configurado"},503);
  async function upstream(endpoint,params){stage="conexão com ScreenScraper";const url=new URL("https://api.screenscraper.fr/api2/"+endpoint);for(const [k,v] of Object.entries({...auth,...params}))url.searchParams.set(k,v);return fetch(url,{redirect:"error",signal:AbortSignal.timeout(15000)});}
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
 }catch(e){const category=e?.name==="TimeoutError"||e?.name==="AbortError"?"tempo limite":e?.name==="SyntaxError"?"resposta inválida": "falha de execução";return reply({error:"Falha em "+stage+" ("+category+")"},502);}
}};
