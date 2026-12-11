/* Estante 3D — interacoes de acabamento (isolado, additive). */
(function(){
  "use strict";
  var doc=document, root=doc.documentElement;

  /* 1) Zoom some sozinho no mobile quando parado */
  (function(){
    var z=doc.getElementById('shelfZoomControl'); if(!z) return;
    var coarse=matchMedia('(max-width:600px)');
    var t;
    function show(){
      z.classList.remove('idle'); clearTimeout(t);
      if(coarse.matches) t=setTimeout(function(){ z.classList.add('idle'); }, 2200);
    }
    ['pointerdown','pointermove','touchstart','wheel','keydown'].forEach(function(ev){
      window.addEventListener(ev, show, {passive:true});
    });
    z.addEventListener('pointerenter', show);
    z.addEventListener('focusin', show);
    if(coarse.addEventListener) coarse.addEventListener('change', show);
    show();
  })();

  /* 2) Parallax leve do spotlight ao mover/arrastar (so ponteiro fino) */
  (function(){
    if(matchMedia('(pointer:coarse)').matches) return;
    var cur=50, tgt=50, running=false;
    function loop(){
      cur += (tgt-cur)*0.08;
      root.style.setProperty('--spotx', cur.toFixed(2)+'%');
      if(Math.abs(tgt-cur)>0.05){ requestAnimationFrame(loop); } else { running=false; }
    }
    window.addEventListener('pointermove', function(e){
      tgt = 50 + ((e.clientX/window.innerWidth) - 0.5) * 16;
      if(!running){ running=true; requestAnimationFrame(loop); }
    }, {passive:true});
  })();
})();
