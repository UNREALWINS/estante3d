/* Shared interface audio for Estante 3D and Coverflow. */
(function(){
"use strict";
const root=new URL(".",document.currentScript.src);
const files={
 navigate:["deck_ui_typing.wav",.36],
 open:["deck_ui_into_game_detail.wav",.25],
 close:["deck_ui_hide_modal.wav",.25],
 menuOpen:["deck_ui_side_menu_fly_in.wav",.28],
 menuClose:["deck_ui_side_menu_fly_out.wav",.28],
 filter:["deck_ui_tab_transition_01.wav",.23]
};
const raw=new Map(),buffers=new Map(),playing=new Map(),pending=new Map();
let context=null,decoding=false,lastNav=-Infinity;
const enabled=()=>typeof soundOn==="undefined"||soundOn;
const blocked=()=>!!document.querySelector("#gamerGate.on");
const now=()=>performance.now();
for(const [key,[file]] of Object.entries(files)){
 raw.set(key,fetch(new URL(file,root),{cache:"force-cache"}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
}
function stop(channel){
 const old=playing.get(channel);if(!old||!context)return;
 playing.delete(channel);
 try{const t=context.currentTime;old.gain.gain.cancelScheduledValues(t);old.gain.gain.setTargetAtTime(0,t,.009);old.source.stop(t+.04);}catch(_){}
}
function stopAll(){pending.clear();for(const channel of [...playing.keys()])stop(channel);}
function start(key){
 if(!enabled()||blocked()||!context||context.state!=="running"||!buffers.has(key))return false;
 const channel=key==="navigate"?"nav":"effect";
 try{
  stop(channel);
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=buffers.get(key);gain.gain.value=files[key][1];
  source.connect(gain);gain.connect(context.destination);
  const voice={source,gain};playing.set(channel,voice);
  source.onended=()=>{if(playing.get(channel)===voice)playing.delete(channel);try{source.disconnect();gain.disconnect();}catch(_){}};
  source.start();return true;
 }catch(_){return false;}
}
function flush(){
 if(!enabled()||blocked()){pending.clear();return;}
 for(const [channel,event] of pending){
  if(now()-event.time>450){pending.delete(channel);continue;}
  if(start(event.key))pending.delete(channel);
 }
}
function unlock(){
 if(!enabled()||blocked())return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!context)context=new AC();
  if(context.state!=="running")context.resume().then(flush).catch(()=>{});
  if(!decoding){
   decoding=true;
   for(const [key,promise] of raw)promise.then(data=>data?context.decodeAudioData(data):null).then(buffer=>{if(buffer){buffers.set(key,buffer);flush();}}).catch(()=>{});
  }
 }catch(_){}
}
function play(key){
 if(!enabled()||blocked()||!files[key]||!context)return;
 const t=now();
 if(key==="navigate"){if(t-lastNav<65)return;lastNav=t;}
 const channel=key==="navigate"?"nav":"effect";
 if(start(key))pending.delete(channel);else pending.set(channel,{key,time:t});
}
window.__uiSounds={play,unlock,stopAll};
for(const type of ["pointerdown","pointerup","click","keydown"])document.addEventListener(type,unlock,{capture:true,passive:true});
// Keep the original shelf's preference and button; replace its synthetic click.
if(typeof tick==="function")tick=()=>play("navigate");
if(typeof unlockSound==="function")unlockSound=unlock;
if(typeof soundButton!=="undefined")soundButton.addEventListener("click",()=>{if(!enabled())stopAll();});
const detail=document.getElementById("detail");
if(detail){
 let wasOpen=detail.classList.contains("open");
 new MutationObserver(()=>{const open=detail.classList.contains("open");if(open!==wasOpen){wasOpen=open;play(open?"open":"close");}}).observe(detail,{attributes:true,attributeFilter:["class"]});
}
document.addEventListener("toggle",e=>{
 const menu=e.target;if(menu.id!=="shelfMenu"&&menu.id!=="cfMenu")return;
 const cf=document.body.classList.contains("coverflow-mode");
 if((cf&&menu.id!=="cfMenu")||(!cf&&menu.id!=="shelfMenu"))return;
 play(menu.open?"menuOpen":"menuClose");
},true);
document.addEventListener("change",e=>{
 if(["fPlatform","fSort","fGenre","cfPlatform","cfSort","cfGenre"].includes(e.target.id))play("filter");
});
document.addEventListener("keydown",e=>{
 if(document.body.classList.contains("coverflow-mode")||blocked()||detail?.classList.contains("open")||document.getElementById("shelfMenu")?.open)return;
 if(/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)||e.target.isContentEditable||typeof selected==="undefined"||selected==null||typeof view==="undefined")return;
 if((e.key==="ArrowLeft"&&selected>0)||(e.key==="ArrowRight"&&selected<view.length-1))play("navigate");
},true);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopAll();});
})();
