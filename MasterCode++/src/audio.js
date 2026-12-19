import { duckStreams, pauseStreams, playStream, playStreamAmbience, playStreamBgm, playStreamJingle, resumeStreams, setStreamsMuted, stopStream, stopStreamsExcept, unduckStreams } from './audio-stream.js';

// Keep the music, ambience and effect paths/levels together for easy tuning.
// Make sure every track is properly licensed before public deployment.
export const AUDIO_FILES = [
  { key: 'bgm_menu', file: 'assets/sound/Warisan Gamelan Melayu - Lambang SariTurun Gambang - WarisanNusantara.mp3', type: 'bgm', volume: 0.30, title: 'Warisan Gamelan Melayu' },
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
      audioLoadComplete: false, currentScreen: null, lastJingleScreen: null };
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
  // Map/quiz recordings are not in the project yet; preserve the former quiet-menu fallback.
  if(key&&track&&track.type!=='bgm')return;
  if(key&&!track){playStreamBgm(scene,'bgm_menu',{fade,volume:volume??0.18});return;}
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
  if(track.type==='stream')return playStream(scene,key,{volume:volume??track.volume});
  if(track.type!=='sfx'||scene.sound?.locked)return null;
  if(scene.cache?.audio?.exists(key))return scene.sound.play(key,{rate,volume:volume??track.volume});
  const state=stateFor(scene);state.pendingSfx??=new Set();
  if(state.pendingSfx.has(key))return null;
  state.pendingSfx.add(key);
  const play=()=>{state.pendingSfx.delete(key);scene.load.off('loaderror',failed);if(scene.currentScreenToken===screenToken&&scene.cache?.audio?.exists(key)&&!isMuted(scene))scene.sound.play(key,{rate,volume:volume??track.volume});};
  const failed=file=>{if(file?.key!==key)return;state.pendingSfx.delete(key);scene.load.off('loaderror',failed);warnOnceAudio(key,track.file);};
  scene.load.audio(key,track.file);scene.load.once('filecomplete-audio-'+key,play);scene.load.on('loaderror',failed);scene.load.start();
  return null;
}

export function playJingle(scene, key, onDone, token=scene.currentScreenToken) {
  if(token!==scene.currentScreenToken)return null;
  if(byKey.get(key)?.type!=='jingle'){onDone?.();return;}
  playStreamJingle(scene,key,onDone);
}

export function duck(scene, amount = 0.15, ms = 0) {
  duckStreams(scene,amount,ms);
}

export function unduck(scene) {
  unduckStreams(scene);
}

export function setSceneMuted(scene,value){setStreamsMuted(scene,value);}
export function pauseSceneAudio(scene){scene.sound?.pauseAll?.();pauseStreams(scene);}
export function resumeSceneAudio(scene){if(!isMuted(scene))scene.sound?.resumeAll?.();resumeStreams(scene);}
export function playStreamTrack(scene,key,{token=scene.currentScreenToken,...options}={}){if(token!==scene.currentScreenToken)return null;return playStream(scene,key,{...options,onDone:()=>{if(token===scene.currentScreenToken)options.onDone?.();}});}
export function stopStreamTrack(scene,key,{fade=0}={}){stopStream(scene,key,fade);}
export function setAudioScreenToken(scene,token){stateFor(scene).currentScreenToken=token;}
export function stopAllExcept(scene,keys=[]){
  stopStreamsExcept(scene,keys);
  const keep=new Set(keys);
  scene.sound?.getAllPlaying?.().forEach(sound=>{if(!keep.has(sound.key))sound.stop?.();});
}
function warnOnceAudio(key,file){if(warnedAudioKeys.has(key))return;warnedAudioKeys.add(key);console.warn('Audio failed to load:',key,file);}

export function audioForScreen(scene, screen) {
  const state=stateFor(scene);
  const previousScreen=state.currentScreen;
  if(state.currentScreen!==screen){state.currentScreen=screen;if(![18,31].includes(screen))state.lastJingleScreen=null;}
  const leavingTokWakGarden=previousScreen===21&&screen!==21;
  const ambience = screen === 20 ? 'amb_market' : [22, 23, 24].includes(screen) ? 'amb_harbor' : screen===21 ? 'amb_forest' : null;
  let bgm = [1,2,3,4,5,6,7,8,9,10,11,31].includes(screen) ? 'bgm_menu'
    : [12,13,16,19,20,22,23,24].includes(screen) ? 'bgm_map'
    : [17,21,27].includes(screen) ? 'bgm_quiz'
    : [14,15].includes(screen) ? 'bgm_diraja'
    : [25,26,28,29,30].includes(screen) ? 'bgm_palace' : null;
  if (screen === 18) { playAmbience(scene, null); playBgm(scene, null); if(state.lastJingleScreen!==18&&!isMuted(scene)){state.lastJingleScreen=18;playJingle(scene, 'jingle_lose');} return; }
  if (screen === 31) {
    playAmbience(scene, null); playBgm(scene, null);
    if(state.lastJingleScreen!==31&&!isMuted(scene)){state.lastJingleScreen=31;playJingle(scene, 'jingle_win', () => playBgm(scene, 'bgm_menu', { fade: 1400, volume: 0.16 }));}
    return;
  }
  playAmbience(scene, ambience, { fade: leavingTokWakGarden ? 800 : 300 });
  let volume;
  if (['bgm_map', 'bgm_quiz'].includes(bgm)) {
    const missingFile=byKey.get(bgm)?.file||bgm;
    volume = bgm === 'bgm_diraja' ? 0.2 : 0.18;
    bgm = 'bgm_menu';
  }
  if (screen === 30 && bgm === 'bgm_palace') volume = 0.18;
  if (bgm) playBgm(scene, bgm, { volume });
  else playBgm(scene, null);
}
