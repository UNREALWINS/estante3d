(function(){
  if(window.__gateInit)return;window.__gateInit=1;
  var WORKER="https://estante3d-search.maikeandre.workers.dev";
  var USER="maikeandre";
  var ENABLED=false;                      // entrada direta nos dois modos; autenticação da API permanece separada
  var OKFLAG="shelf.gate.ok",OFF="shelf.gate.off";

  // Desativar/ativar fácil pela URL: ?gate=off  |  ?gate=on  |  ?gate=reset
  try{
    var gq=new URLSearchParams(location.search||"").get("gate");
    if(gq==="off")localStorage.setItem(OFF,"1");
    else if(gq==="on")localStorage.removeItem(OFF);
    else if(gq==="reset")localStorage.removeItem(OKFLAG);
  }catch(_){}

  var off=false,unlocked=false;
  try{off=localStorage.getItem(OFF)==="1";unlocked=localStorage.getItem(OKFLAG)==="1";}catch(_){}
  if(!ENABLED||off)return;                 // gate desligado: site abre normalmente

  var markup=''
    +'<div id="gamerGate" aria-hidden="true">'
    +  '<div class="gg-sun"></div><div class="gg-grid"></div><div class="gg-scan"></div><div class="gg-vig"></div>'
    +  '<div class="gg-wrap">'
    +    '<div class="gg-logo" data-text="ESTANTE 3D">ESTANTE 3D</div>'
    +    '<div class="gg-sub">Sistema bloqueado</div>'
    +    '<div class="gg-status"><b>&#9612;</b> aguardando operador</div>'
    +  '</div>'
    +  '<form class="gg-login" id="ggForm" autocomplete="off">'
    +    '<div class="gg-lt">// ACESSO RESTRITO</div>'
    +    '<label for="ggUser">Usu&aacute;rio</label>'
    +    '<input id="ggUser" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">'
    +    '<label for="ggPass">Senha</label>'
    +    '<input id="ggPass" type="password" autocomplete="off">'
    +    '<button type="submit" id="ggGo">&#9654; ENTRAR</button>'
    +    '<div class="gg-msg" id="ggMsg"></div>'
    +  '</form>'
    +  '<div class="gg-grant"><div class="gm">ACESSO LIBERADO</div><div class="gs">bem-vindo, operador</div></div>'
    +'</div>';

  function mount(){
    if(document.getElementById("gamerGate"))return;
    var root=document.body||document.documentElement;
    var host=document.createElement("div");host.innerHTML=markup;
    var g=host.firstElementChild;
    root.insertBefore(g,root.firstChild);
    init(g);
  }
  if(document.body)mount();else document.addEventListener("DOMContentLoaded",mount);

  function init(g){
    g.classList.add("on");g.setAttribute("aria-hidden","false");

    function dissolve(){
      g.classList.add("gg-out");
      setTimeout(function(){g.classList.remove("on","gg-ask","gg-grant-on");g.setAttribute("aria-hidden","true");},900);
    }

    // Já liberado neste navegador: só um "bem-vindo" rápido, sem pedir nada.
    if(unlocked){
      g.classList.add("gg-grant-on");
      var skip=function(){dissolve();};
      g.addEventListener("pointerdown",skip,{once:true});
      setTimeout(skip,1700);
      return;
    }

    var form=g.querySelector("#ggForm"),user=g.querySelector("#ggUser"),pass=g.querySelector("#ggPass"),msg=g.querySelector("#ggMsg"),go=g.querySelector("#ggGo");
    var revealed=false;
    function reveal(){if(revealed)return;revealed=true;g.classList.add("gg-ask");setTimeout(function(){try{user.focus();}catch(_){}},260);}

    // Segredo 1 (celular/desktop): tocar os 4 cantos em sentido horário TL -> TR -> BR -> BL
    var seq=["tl","tr","br","bl"],pos=0,timer=null;
    function corner(x,y){var w=innerWidth,h=innerHeight,m=Math.max(64,Math.min(w,h)*0.18);var l=x<m,r=x>w-m,t=y<m,b=y>h-m;if(t&&l)return"tl";if(t&&r)return"tr";if(b&&r)return"br";if(b&&l)return"bl";return"";}
    function tap(x,y){if(revealed)return;var c=corner(x,y);if(!c)return;if(c===seq[pos]){pos++;clearTimeout(timer);timer=setTimeout(function(){pos=0;},2500);if(pos===seq.length){pos=0;reveal();}}else{pos=(c===seq[0])?1:0;}}
    g.addEventListener("pointerdown",function(e){if(g.classList.contains("gg-ask"))return;tap(e.clientX,e.clientY);},true);

    // Segredo 2 (desktop): Konami Code
    var kon=["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"],kp=0;
    window.addEventListener("keydown",function(e){if(revealed)return;var k=e.key&&e.key.length===1?e.key.toLowerCase():e.key;if(k===kon[kp]){kp++;if(kp===kon.length){kp=0;reveal();}}else{kp=(k===kon[0])?1:0;}});

    async function verify(pw){
      if(typeof window.GATE_VERIFY==="function")return window.GATE_VERIFY(pw);
      try{var r=await fetch(WORKER+"/auth",{headers:{Authorization:"Bearer "+pw},cache:"no-store"});return r.ok;}catch(_){return null;}
    }
    function deny(t){msg.style.color="#ff5b7a";msg.textContent=t;g.classList.remove("gg-deny");void g.offsetWidth;g.classList.add("gg-deny");pass.value="";}
    function grant(pw){
      try{localStorage.setItem(OKFLAG,"1");}catch(_){}
      var ss=document.getElementById("ssAccess");if(ss)ss.value=pw;   // preenche a senha só nesta sessão (não guardo no navegador)
      g.classList.add("gg-grant-on");
      setTimeout(function(){g.classList.add("gg-out");},900);
      setTimeout(function(){g.classList.remove("on");g.setAttribute("aria-hidden","true");},1800);
    }
    form.addEventListener("submit",async function(e){
      e.preventDefault();
      var u=(user.value||"").trim().toLowerCase(),pw=(pass.value||"").trim();
      if(!u||!pw){deny("preencha usuário e senha");return;}
      go.disabled=true;msg.style.color="#5bd6ff";msg.textContent="verificando...";
      var okUser=(u===String(USER).toLowerCase());
      var okPass=await verify(pw);
      go.disabled=false;
      if(okPass===null){deny("servidor indisponível, tente de novo");return;}
      if(okUser&&okPass){msg.style.color="#49ffa6";msg.textContent="acesso liberado";grant(pw);}
      else{deny("acesso negado");}
    });
  }
})();
