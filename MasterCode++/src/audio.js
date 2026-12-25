import { duckStreams, pauseStreams, playStream, playStreamAmbience, playStreamBgm, playStreamJingle, releaseStreams, resumeStreams, setStreamsMuted, stopStream, stopStreamsExcept, unduckStreams } from './audio-stream.js';

// Keep the music, ambience and effect paths/levels together for easy tuning.
// Make sure every track is properly licensed before public deployment.
export const AUDIO_FILES = [
  { key: 'bgm_menu', file: 'assets/sound/Warisan Gamelan Melayu - Lambang SariTurun Gambang - WarisanNusantara.mp3', type: 'bgm', volume: 0.30, title: 'Warisan Gamelan Melayu' },
  { key: 'bgm_map', file: 'assets/sound/Warisan Gamelan Melayu - Lambang SariTurun Gambang - WarisanNusantara.mp3', type: 'bgm', volume: 0.18, loop: true, title: 'Map music' },
  { key: 'bgm_quiz', file: 'assets/sound/Warisan Gamelan Melayu - Lambang SariTurun Gambang - WarisanNusantara.mp3', type: 'bgm', volume: 0.18, loop: true, title: 'Pak Yong quiz music' },
  { key: 'bgm_diraja', file: 'assets/sound/Gendang Besar Diraja Kelantan Istiadat Pertabalan YDPA-15 (2017) - Calaf.mp3', type: 'bgm', volume: 0.28, loop: true, title: 'Gendang Besar Diraja Kelantan – Istiadat Pertabalan YDPA-15 (2017)' },
  { key: 'bgm_palace', file: 'assets/sound/Royal Court Music & Dance of Thailand, 2021 presentation - Anant Narkkong.mp3', type: 'bgm', volume: 0.30, title: 'Royal Court Music & Dance of Thailand' },
  { key: 'amb_market', file: 'assets/sound/EFEK SUARA SUASANA PASAR  TRADISIONAL MARKET SOUND EFFECT - Kumpulan Sound Effect.mp3', type: 'amb', volume: 0.35, title: 'Traditional market ambience' },
  { key: 'amb_harbor', file: 'assets/sound/Ocean - Suara ombak laut di atas kapal - MAMANG CLIPER.mp3', type: 'amb', volume: 0.35, title: 'Ocean ambience' },
  { key: 'amb_forest', file: 'assets/sound/Mysterious Forest Sounds Fantasy Nature Ambience - The Guild of Ambience.mp3', type: 'amb', volume: 0.35, loop: true, title: 'Mysterious Forest Sounds' },
  { key: 'sfx_click', file: 'assets/sound/Free Button Click Sound Effect  Crisp UI Click SFX for Games - Game Audio.mp3', type: 'sfx', volume: 0.50, title: 'Button click' },
  { key: 'sfx_correct', file: 'assets/sound/Correct Ding - Sound effect (HD) - HighQualitySFX.mp3', type: 'sfx', volume: 0.60, title: 'Correct answer' },
  { key: 'sfx_wrong', file: 'assets/sound/EXTREMELY LOUD INCORRECT BUZZER - EverGrown.mp3', type: 'sfx', volume: 0.25, title: 'Incorrect answer' },
  { key: 'sfx_coin', file: 'assets/sound/level up coin sound effect - ff FUn.mp3', type: 'sfx', volume: 0.60, title: 'Coin reward' },
  { key: 'sfx_buy', file: 'assets/sound/Cha-Ching Sound Effect - Royalty Free Sounds.mp3', type: 'sfx', volume: 0.60, title: 'Purchase' },
  { key: 'sfx_blip', file: 'assets/sound/Text blip sound effect - JFLHV.mp3', type: 'sfx', volume: 0.25, title: 'Dialogue blip' },
  { key: 'serunai_song', file: 'assets/sound/serunai.mp3.mp3', type: 'stream', volume: 0.65, title: 'Serunai' },
  { key: 'jingle_win', file: 'assets/sound/Final Fantasy Victory Fanfare - Sound Effect [HQ] - AudioFX.mp3', type: 'jingle', volume: 0.70, title: 'Victory fanfare' },
  { key: 'jingle_lose', file: 'assets/sound/Sad Game Over Sound Effect - Sound Effect Land.mp3', type: 'jingle', volume: 0.70, title: 'Game over jingle' }
];

const byKey = new Map(AUDIO_FILES.map(track => [track.key, track]));
const states = new WeakMap();
const warnedAudio = new Set();
const warnedAudioKeys = new Set();
const failedAudioKeys = new Set();

function stateFor(scene) {
  let state = states.get(scene);
  if (!state) {
    state = { bgm: null, bgmKey: null, bgmVolume: null, ambience: null, ambienceKey: null,
      ambienceDuck: 1, manualDuck: 1, pendingBgm: null, pendingAmbience: undefined,
      pendingJingle: null, waitingForUnlock: false, jingle: null, duckTimer: null, loopTimer: null,
      audioLoadComplete: false, currentScreen: null, lastJingleScreen: null, activeTracks: [] };
    states.set(scene, state);
  }
  return state;
}

export function loadAudio(scene) {
  // Long tracks are streamed by HTMLAudio only when a screen requests them.
  stateFor(scene).audioLoadComplete = true;
}

function isMuted(scene) { return !!scene.muted || !!scene.sound?.mute; }
function hasTrack(scene, key) { return !!key && !!byKey.get(key) && !!scene.cache?.audio?.exists(key); }

function requestUnlock(scene) {
  const state = stateFor(scene);
  if (state.waitingForUnlock) return;
  state.waitingForUnlock = true;
  const resume = () => {
    if (scene.sound?.locked) return;
    state.waitingForUnlock = false;
    const pendingBgm = state.pendingBgm; state.pendingBgm = null;
    const pendingAmbience = state.pendingAmbience; state.pendingAmbience = undefined;
    const pendingJingle = state.pendingJingle; state.pendingJingle = null;
    if (pendingBgm) playBgm(scene, pendingBgm.key, pendingBgm.options);
    if (pendingAmbience !== undefined) playAmbience(scene, pendingAmbience);
    if (pendingJingle) playJingle(scene, pendingJingle.key, pendingJingle.onDone);
  };
  scene.sound?.once?.('unlocked', resume);
  const firstGesture=()=>{
    try{scene.sound?.context?.resume?.();}catch{}
    if (!scene.sound?.locked) resume();
  };
  document.addEventListener('pointerdown',firstGesture,{once:true,capture:true});
  scene.input?.once?.('pointerdown', firstGesture);
}

function effectiveBgmVolume(scene, state) {
  const track = byKey.get(state.bgmKey);
  const base = state.bgmVolume ?? track?.volume ?? 0;
  return base * Math.min(state.ambienceDuck, state.manualDuck);
}

function setVolume(scene, sound, volume, duration = 0, onComplete) {
  if (!sound || !sound.isPlaying) { onComplete?.(); return; }
  scene.tweens?.killTweensOf?.(sound);
  if (!duration || scene.sound?.locked) {
    sound.setVolume?.(volume);
    if (onComplete) onComplete();
    return;
  }
  scene.tweens.add({ targets: sound, volume, duration, ease: 'Sine.easeInOut', onComplete });
}

function applyBgmVolume(scene, fade = 180) {
  const state = stateFor(scene);
  if (state.bgm) setVolume(scene, state.bgm, effectiveBgmVolume(scene, state), fade);
}

// The diraja recording has a noticeable ending, so overlap its tail with a soft restart.
function scheduleDirajaLoop(scene, sound, fade = 1500) {
  const state = stateFor(scene);
  const durationMs = Math.max(0, (Number(sound.duration) || 0) * 1000);
  if (durationMs <= fade) return;
  state.loopTimer = scene.time.delayedCall(durationMs - fade, () => {
    state.loopTimer = null;
    if (state.bgm !== sound || state.bgmKey !== 'bgm_diraja' || !sound.isPlaying) return;
    const next = scene.sound.add('bgm_diraja', { loop: false, volume: 0 });
    next.play();
    state.bgm = next;
    setVolume(scene, next, effectiveBgmVolume(scene, state), fade);
    setVolume(scene, sound, 0, fade, () => { sound.stop?.(); sound.destroy?.(); });
    scheduleDirajaLoop(scene, next, fade);
  });
}

export function playBgm(scene, key, { fade = 800, volume } = {}) {
  const track=byKey.get(key);
  if(key&&track&&track.type!=='bgm')return;
  if(key&&!track)return;
  playStreamBgm(scene,key,{fade,volume});
}

function stopAmbience(scene, state, fade = 300) {
  const old = state.ambience;
  state.ambience = null; state.ambienceKey = null; state.ambienceDuck = 1;
  if (old) setVolume(scene, old, 0, fade, () => { old.stop?.(); old.destroy?.(); });
  applyBgmVolume(scene, fade);
}

export function playAmbience(scene, key, { fade = 300 } = {}) {
  const track=byKey.get(key);
  if(key&&track?.type!=='amb')return;
  playStreamAmbience(scene,key,{fade});
}

export function playSfx(scene, key, { rate = 1, volume, token = scene.currentScreenToken } = {}) {
  const screenToken=token;
  if(screenToken!==scene.currentScreenToken)return null;
  const track=byKey.get(key);
  if(!track||isMuted(scene))return null;
  if(!track.ownerScreens?.has(scene.screen)){if(window.CODEMASTER_DEBUG)console.warn('[audio owner] rejected sound',{key,screen:scene.screen,owners:[...(track.ownerScreens||[])]});return null;}
  if(track.type==='stream')return playStream(scene,key,{volume:volume??track.volume});
  if(track.type!=='sfx'||scene.sound?.locked)return null;
  const register=sound=>{
    if(!sound)return sound;
    const state=stateFor(scene);if(!state.activeTracks.includes(key))state.activeTracks.push(key);updateAudioDebugBadge(scene,state.currentScreen,state.activeTracks);
    sound.once?.('complete',()=>{state.activeTracks=state.activeTracks.filter(trackKey=>trackKey!==key);updateAudioDebugBadge(scene,state.currentScreen,state.activeTracks);});
    return sound;
  };
  if(scene.cache?.audio?.exists(key))return register(scene.sound.play(key,{rate,volume:volume??track.volume}));
  const state=stateFor(scene);state.pendingSfx??=new Set();
  if(state.pendingSfx.has(key))return null;
  state.pendingSfx.add(key);
  const play=()=>{state.pendingSfx.delete(key);scene.load.off('loaderror',failed);if(scene.currentScreenToken===screenToken&&scene.cache?.audio?.exists(key)&&!isMuted(scene))register(scene.sound.play(key,{rate,volume:volume??track.volume}));};
  const failed=file=>{if(file?.key!==key)return;state.pendingSfx.delete(key);scene.load.off('loaderror',failed);warnOnceAudio(key,track.file);};
  scene.load.audio(key,track.file);scene.load.once('filecomplete-audio-'+key,play);scene.load.on('loaderror',failed);scene.load.start();
  return null;
}

export function playJingle(scene, key, onDone, token=scene.currentScreenToken) {
  if(token!==scene.currentScreenToken)return null;
  if(byKey.get(key)?.type!=='jingle'){onDone?.();return;}
  return playStreamJingle(scene,key,()=>{
    if(token!==scene.currentScreenToken)return;
    const state=stateFor(scene);state.activeTracks=state.activeTracks.filter(track=>track!==key);updateAudioDebugBadge(scene,state.currentScreen,state.activeTracks);
    onDone?.();
  });
}

export function duck(scene, amount = 0.15, ms = 0) {
  duckStreams(scene,amount,ms);
}

export function unduck(scene) {
  unduckStreams(scene);
}

export function setSceneMuted(scene,value){setStreamsMuted(scene,value);}
export function pauseSceneAudio(scene){
  // Effects should not resume as stale tails after the tab returns. Music and
  // ambience are paused by the stream manager and resumed for the current screen.
  scene.sound?.stopAll?.();pauseStreams(scene);
}
export function resumeSceneAudio(scene){if(!isMuted(scene))resumeStreams(scene);}
export function playStreamTrack(scene,key,{token=scene.currentScreenToken,...options}={}){if(token!==scene.currentScreenToken)return null;const audio=playStream(scene,key,{...options,onDone:()=>{const state=stateFor(scene);state.activeTracks=state.activeTracks.filter(track=>track!==key);updateAudioDebugBadge(scene,state.currentScreen,state.activeTracks);if(token===scene.currentScreenToken)options.onDone?.();}});if(audio){const state=stateFor(scene);if(!state.activeTracks.includes(key))state.activeTracks.push(key);updateAudioDebugBadge(scene,state.currentScreen,state.activeTracks);}return audio;}
export function stopStreamTrack(scene,key,{fade=0}={}){stopStream(scene,key,fade);const state=stateFor(scene);state.activeTracks=state.activeTracks.filter(track=>track!==key);updateAudioDebugBadge(scene,state.currentScreen,state.activeTracks);}
export function setAudioScreenToken(scene,token){stateFor(scene).currentScreenToken=token;}
export function stopAllExcept(scene,keys=[]){
  stopStreamsExcept(scene,keys);
  const keep=new Set(keys);
  scene.sound?.getAllPlaying?.().forEach(sound=>{if(!keep.has(sound.key))sound.stop?.();});
}
export function releaseAllAudio(scene){
  const state=stateFor(scene);
  scene.sound?.stopAll?.();releaseStreams(scene);
  state.bgm=null;state.bgmKey=null;state.ambience=null;state.ambienceKey=null;
  state.pendingBgm=null;state.pendingAmbience=undefined;state.pendingJingle=null;
  state.activeTracks=[];state.duckTimer=null;state.currentScreen=null;state.lastJingleScreen=null;state.loopTimer?.remove?.();state.loopTimer=null;
}
function warnOnceAudio(key,file){if(warnedAudioKeys.has(key))return;warnedAudioKeys.add(key);console.warn('Audio failed to load:',key,file);}

const SCREEN_AUDIO_OWNERS = {
  bgm_menu: new Set([3,4,5,6,7,8,9,10,11]),
  bgm_map: new Set([12,13,16,19,20,22,23,24]),
  bgm_quiz: new Set([17]),
  bgm_diraja: new Set([14,15]),
  bgm_palace: new Set([25,26,27,28,29,30]),
  amb_market: new Set([20]),
  amb_harbor: new Set([22,23,24]),
  amb_forest: new Set([21]),
  sfx_click: new Set(Array.from({length:29},(_,index)=>index+3)),
  sfx_correct: new Set([17,21,27]),
  sfx_wrong: new Set([17,21,27]),
  sfx_coin: new Set([...Array.from({length:15},(_,index)=>index+3),...Array.from({length:12},(_,index)=>index+19),31]),
  sfx_buy: new Set([20,22]),
  sfx_blip: new Set([12,13,14,15,17,21,26,28,29,30]),
  jingle_lose: new Set([18]),
  jingle_win: new Set([31]),
  serunai_song: new Set([27,28,29])
};
for(const track of AUDIO_FILES)track.ownerScreens=SCREEN_AUDIO_OWNERS[track.key]||new Set();

function ownerTracks(screen){
  return Object.entries(SCREEN_AUDIO_OWNERS).filter(([,screens])=>screens.has(screen)).map(([key])=>key);
}
function updateAudioDebugBadge(scene,screen,keys){
  if(!window.CODEMASTER_DEBUG)return;
  const root=document.getElementById('ui-root');
  if(!root)return;
  let badge=root.querySelector('[data-cm-audio-debug]');
  if(!badge){badge=document.createElement('div');badge.dataset.cmAudioDebug='';badge.style.cssText='position:absolute;left:8px;bottom:8px;z-index:99999;padding:5px 8px;border:1px solid #e0a82e;border-radius:8px;background:#14222b;color:#fff1d2;font:11px/1.3 monospace;pointer-events:none;max-width:45vw;';root.append(badge);}
  badge.textContent=`Audio ${screen}: ${keys.length?keys.map(key=>{const owners=[...(byKey.get(key)?.ownerScreens||[])].join(',');return `${key}@${owners}`;}).join(' · '):'silent'}`;
}
function setActiveTrackList(scene,screen,keys){const state=stateFor(scene);state.activeTracks=[...new Set(keys.filter(Boolean))];updateAudioDebugBadge(scene,screen,state.activeTracks);}

export function enterScreen(scene,screen){
  const state=stateFor(scene);
  const previousScreen=state.currentScreen;
  const owned=ownerTracks(screen);
  const allowed=[...owned];
  if(previousScreen===21&&screen!==21)allowed.push('amb_forest');
  if(screen===18||screen===31)allowed.push(screen===18?'jingle_lose':'jingle_win');
  const playing=scene.sound?.getAllPlaying?.()||[];
  for(const sound of playing){if(!allowed.includes(sound.key)&&window.CODEMASTER_DEBUG)console.warn('[audio owner] stopping foreign sound',{key:sound.key,screen});}
  stopAllExcept(scene,allowed);
  if(window.CODEMASTER_DEBUG)console.info('[audio owner]',{screen,allowed});
  audioForScreen(scene,screen);
}

export function audioForScreen(scene, screen) {
  const state=stateFor(scene);
  const previousScreen=state.currentScreen;
  if(state.currentScreen!==screen){state.currentScreen=screen;if(![18,31].includes(screen))state.lastJingleScreen=null;}
  const leavingTokWakGarden=previousScreen===21&&screen!==21;
  const ambience = screen === 20 ? 'amb_market' : [22, 23, 24].includes(screen) ? 'amb_harbor' : screen===21 ? 'amb_forest' : null;
  let bgm = [3,4,5,6,7,8,9,10,11].includes(screen) ? 'bgm_menu'
    : [12,13,16,19,20,22,23,24].includes(screen) ? 'bgm_map'
    : screen===17 ? 'bgm_quiz'
    : [14,15].includes(screen) ? 'bgm_diraja'
    : [25,26,27,28,29,30].includes(screen) ? 'bgm_palace' : null;
  if (screen === 18) { playAmbience(scene, null); playBgm(scene, null);if(state.lastJingleScreen!==18&&!isMuted(scene)){state.lastJingleScreen=18;playJingle(scene, 'jingle_lose');}setActiveTrackList(scene,screen,isMuted(scene)?[]:['jingle_lose']);return; }
  if (screen === 31) {
    playAmbience(scene, null); playBgm(scene, null);
    if(state.lastJingleScreen!==31&&!isMuted(scene)){state.lastJingleScreen=31;playJingle(scene, 'jingle_win');}
    setActiveTrackList(scene,screen,isMuted(scene)?[]:['jingle_win']);
    return;
  }
  playAmbience(scene, ambience, { fade: leavingTokWakGarden ? 800 : 300 });
  let volume=['bgm_map','bgm_quiz'].includes(bgm)?0.18:undefined;
  if (screen === 30 && bgm === 'bgm_palace') volume = 0.18;
  if (bgm) playBgm(scene, bgm, { volume });
  else playBgm(scene, null);
  setActiveTrackList(scene,screen,[bgm,ambience,[27,28,29].includes(screen)&&scene.serunaiSound?'serunai_song':null]);
}
