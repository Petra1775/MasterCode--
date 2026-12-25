import { AUDIO_FILES } from './audio.js';

const scenes = new WeakMap();
const warned = new Set();
const iosVolumeLocked = /iPad|iPhone|iPod/.test(navigator.userAgent||'');
function trackFor(key){ return AUDIO_FILES.find(track=>track.key===key); }
function stateFor(scene){
  let state=scenes.get(scene);
  if(!state){state={bgm:null,ambience:null,ambienceDuck:1,manualDuck:1,extras:new Map(),unlockBound:false,muted:false};scenes.set(scene,state);}
  return state;
}
function muted(scene,state){return state.muted||!!scene.muted||!!scene.sound?.mute;}
function volumeOf(audio,value){if(iosVolumeLocked)return;try{audio.volume=Math.max(0,Math.min(1,value));}catch{}}
function warnOnce(key,message){if(warned.has(key))return;warned.add(key);console.warn(message);}
function clearAudio(audio){if(!audio)return;audio.pause();audio.onended=null;audio.onerror=null;audio.removeAttribute('src');audio.load();}
function ramp(scene,audio,from,to,duration,done){
  if(!audio)return;
  audio._fadeToken=(audio._fadeToken||0)+1;const token=audio._fadeToken;
  if(!duration||iosVolumeLocked||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){volumeOf(audio,to);if(done)done();return;}
  const began=performance.now();
  const step=now=>{
    if(audio._fadeToken!==token)return;
    const ratio=Math.min(1,(now-began)/duration);volumeOf(audio,from+(to-from)*ratio);
    if(ratio<1)requestAnimationFrame(step);else done?.();
  };
  volumeOf(audio,from);requestAnimationFrame(step);
}
function resumePending(scene,state){
  if(muted(scene,state))return;
  [state.bgm,state.ambience,...state.extras.values()].filter(Boolean).forEach(entry=>{
    if(entry.pending){entry.pending=false;entry.audio.play().catch(()=>{entry.pending=true;});}
  });
}
function bindUnlock(scene,state){
  if(state.unlockBound)return;state.unlockBound=true;
  const unlock=()=>{resumePending(scene,state);if(![state.bgm,state.ambience,...state.extras.values()].some(entry=>entry?.pending)){
    document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);state.unlockBound=false;
  }};
  document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);
}
function makeEntry(scene,key,loop,volume,onEnd){
  const track=trackFor(key);if(!track)return null;
  const audio=new Audio();audio.src=track.file;audio.preload='none';audio.loop=loop;audio.playsInline=true;
  const entry={key,audio,base:volume??track.volume,pending:false};
  audio.onerror=()=>{warnOnce(key,`Audio track could not be loaded: ${key} (${track.file}).`);if(onEnd)onEnd();};
  audio.onended=()=>{if(onEnd)onEnd();};
  return entry;
}
function startEntry(scene,state,entry,from=0,duration=0,target){
  if(!entry||muted(scene,state))return;
  volumeOf(entry.audio,from);
  const play=entry.audio.play();
  if(play?.then)play.then(()=>{entry.pending=false;ramp(scene,entry.audio,from,target??entry.base,duration);}).catch(()=>{entry.pending=true;bindUnlock(scene,state);});
  else ramp(scene,entry.audio,from,target??entry.base,duration);
}
function bgmTarget(state){return (state.bgm?.base||0)*Math.min(state.ambienceDuck,state.manualDuck);}
function applyBgm(scene,state,duration=200){if(state.bgm)ramp(scene,state.bgm.audio,iosVolumeLocked?1:state.bgm.audio.volume,bgmTarget(state),duration);}
function fadeAndClear(scene,entry,duration=250){if(!entry)return;ramp(scene,entry.audio,iosVolumeLocked?1:entry.audio.volume,0,duration,()=>clearAudio(entry.audio));}

export function playStreamBgm(scene,key,{fade=800,volume}={}){
  const state=stateFor(scene);
  if(key===null){const old=state.bgm;state.bgm=null;fadeAndClear(scene,old,fade);return;}
  const track=trackFor(key);if(!track)return;
  if(state.bgm?.key===key){state.bgm.base=volume??track.volume;if(state.bgm.audio.paused)startEntry(scene,state,state.bgm,iosVolumeLocked?1:0,fade,bgmTarget(state));else applyBgm(scene,state,fade);return;}
  const old=state.bgm;const next=makeEntry(scene,key,track.loop??true,volume??track.volume);state.bgm=next;
  if(old)fadeAndClear(scene,old,fade);
  startEntry(scene,state,next,0,fade,bgmTarget(state));
}

export function playStreamAmbience(scene,key,{fade=300}={}){
  const state=stateFor(scene);
  if(key===null||key===undefined){if(!key){const old=state.ambience;state.ambience=null;state.ambienceDuck=1;fadeAndClear(scene,old,fade);applyBgm(scene,state,fade);}return;}
  const track=trackFor(key);if(!track)return;
  if(state.ambience?.key===key&&!state.ambience.audio.paused)return;
  const old=state.ambience;const next=makeEntry(scene,key,true,track.volume);state.ambience=next;state.ambienceDuck=.35;applyBgm(scene,state,Math.min(fade,400));
  if(old)fadeAndClear(scene,old,fade);
  startEntry(scene,state,next,0,fade,track.volume);
}

export function playStream(scene,key,{volume,loop=false,onDone}={}){
  const state=stateFor(scene),track=trackFor(key);if(!track)return null;
  const old=state.extras.get(key);if(old)clearAudio(old.audio);
  const entry=makeEntry(scene,key,loop,volume??track.volume,()=>{if(state.extras.get(key)===entry)state.extras.delete(key);onDone?.();});
  state.extras.set(key,entry);startEntry(scene,state,entry,0,0,entry.base);return entry.audio;
}
export function stopStream(scene,key,fade=0){const state=stateFor(scene);const entry=state.extras.get(key);if(!entry)return;state.extras.delete(key);if(fade>0)fadeAndClear(scene,entry,fade);else clearAudio(entry.audio);}
export function stopStreamsExcept(scene,keys=[]){
  const keep=new Set(keys),state=stateFor(scene);
  for(const [key,entry] of [...state.extras])if(!keep.has(entry.key)){state.extras.delete(key);fadeAndClear(scene,entry,120);}
  if(state.ambience&&!keep.has(state.ambience.key)){const old=state.ambience;state.ambience=null;state.ambienceDuck=1;fadeAndClear(scene,old,120);applyBgm(scene,state,150);}
  if(state.bgm&&!keep.has(state.bgm.key)){const old=state.bgm;state.bgm=null;fadeAndClear(scene,old,120);}
}
export function playStreamJingle(scene,key,onDone){
  const state=stateFor(scene),track=trackFor(key);if(!track){onDone?.();return;}
  const previous=state.extras.get('active-jingle');if(previous)clearAudio(previous.audio);
  const entry=makeEntry(scene,key,false,track.volume,()=>{if(state.extras.get('active-jingle')===entry)state.extras.delete('active-jingle');onDone?.();});
  state.extras.set('active-jingle',entry);if(state.bgm)ramp(scene,state.bgm.audio,iosVolumeLocked?1:state.bgm.audio.volume,0,300,()=>state.bgm?.audio.pause());startEntry(scene,state,entry,0,300,entry.base);
}
export function duckStreams(scene,amount=.15,ms=0){
  const state=stateFor(scene);state.manualDuck=Math.max(0,Math.min(1,amount));applyBgm(scene,state,180);
  if(state.duckTimer)clearTimeout(state.duckTimer);
  if(ms>0)state.duckTimer=setTimeout(()=>unduckStreams(scene),ms);
}
export function unduckStreams(scene){const state=stateFor(scene);state.manualDuck=1;clearTimeout(state.duckTimer);state.duckTimer=null;applyBgm(scene,state,450);}
export function setStreamsMuted(scene,value){
  const state=stateFor(scene);state.muted=!!value;
  const entries=[state.bgm,state.ambience,...state.extras.values()].filter(Boolean);
  if(value)entries.forEach(entry=>entry.audio.pause());
  else entries.forEach(entry=>{if(entry.pending||entry.audio.paused){entry.pending=false;entry.audio.play().catch(()=>{entry.pending=true;bindUnlock(scene,state);});}});
}
export function pauseStreams(scene){
  const state=stateFor(scene);
  for(const [key,entry] of [...state.extras]){state.extras.delete(key);clearAudio(entry.audio);}
  [state.bgm,state.ambience].filter(Boolean).forEach(entry=>entry.audio.pause());
}
export function resumeStreams(scene){
  const state=stateFor(scene);
  if(!muted(scene,state))[state.bgm,state.ambience].filter(Boolean).forEach(entry=>entry.audio.play().catch(()=>{entry.pending=true;bindUnlock(scene,state);}));
}
export function releaseStreams(scene){
  const state=stateFor(scene);
  clearTimeout(state.duckTimer);state.duckTimer=null;
  const entries=[state.bgm,state.ambience,...state.extras.values()].filter(Boolean);
  state.bgm=null;state.ambience=null;state.extras.clear();state.ambienceDuck=1;state.manualDuck=1;
  for(const entry of entries){entry.audio._fadeToken=(entry.audio._fadeToken||0)+1;clearAudio(entry.audio);}
}
