// Keep the music, ambience and effect paths/levels together for easy tuning.
// Make sure every track is properly licensed before public deployment.
export const AUDIO_FILES = [
  { key: 'bgm_menu', file: 'assets/audio/bgm_menu.mp3', type: 'bgm', volume: 0.30, title: 'Menu theme' },
  { key: 'bgm_map', file: 'assets/audio/bgm_map.mp3', type: 'bgm', volume: 0.30, title: 'Map theme' },
  { key: 'bgm_quiz', file: 'assets/audio/bgm_quiz.mp3', type: 'bgm', volume: 0.30, title: 'Quiz theme' },
  { key: 'bgm_forest', file: 'assets/audio/bgm_forest.mp3', type: 'bgm', volume: 0.30, loop: true, title: 'Mysterious Forest Sounds' },
  { key: 'bgm_palace', file: 'assets/audio/bgm_palace.mp3', type: 'bgm', volume: 0.30, title: 'Palace theme' },
  { key: 'amb_market', file: 'assets/audio/amb_market.mp3', type: 'amb', volume: 0.35, title: 'Market ambience' },
  { key: 'amb_harbor', file: 'assets/audio/amb_harbor.mp3', type: 'amb', volume: 0.35, title: 'Harbor ambience' },
  { key: 'amb_forest', file: 'assets/audio/amb_forest.mp3', type: 'amb', volume: 0.35, loop: true, title: 'Mysterious Forest Sounds' },
  { key: 'sfx_click', file: 'assets/audio/sfx_click.mp3', type: 'sfx', volume: 0.50, title: 'Button click' },
  { key: 'sfx_correct', file: 'assets/audio/sfx_correct.mp3', type: 'sfx', volume: 0.60, title: 'Correct answer' },
  { key: 'sfx_wrong', file: 'assets/audio/sfx_wrong.mp3', type: 'sfx', volume: 0.25, title: 'Incorrect answer' },
  { key: 'sfx_coin', file: 'assets/audio/sfx_coin.mp3', type: 'sfx', volume: 0.60, title: 'Coin reward' },
  { key: 'sfx_buy', file: 'assets/audio/sfx_buy.mp3', type: 'sfx', volume: 0.60, title: 'Purchase' },
  { key: 'sfx_blip', file: 'assets/audio/sfx_blip.mp3', type: 'sfx', volume: 0.25, title: 'Dialogue blip' },
  { key: 'serunai_song', file: 'assets/audio/serunai.mp3', type: 'sfx', volume: 0.65, title: 'Serunai' },
  { key: 'jingle_win', file: 'assets/audio/jingle_win.mp3', type: 'jingle', volume: 0.70, title: 'Victory jingle' },
  { key: 'jingle_lose', file: 'assets/audio/jingle_lose.mp3', type: 'jingle', volume: 0.70, title: 'Game over jingle' }
];

const byKey = new Map(AUDIO_FILES.map(track => [track.key, track]));
let didWarnMissing = false;
const states = new WeakMap();

function stateFor(scene) {
  let state = states.get(scene);
  if (!state) {
    state = { bgm: null, bgmKey: null, bgmVolume: null, ambience: null, ambienceKey: null,
      ambienceDuck: 1, manualDuck: 1, pendingBgm: null, pendingAmbience: undefined,
      pendingJingle: null, waitingForUnlock: false, jingle: null, duckTimer: null, currentScreen: null, lastJingleScreen: null };
    states.set(scene, state);
  }
  return state;
}

export function loadAudio(scene) {
  const failed = new Set();
  const requested = new Set(AUDIO_FILES.map(track => track.key));
  scene.load.on('loaderror', file => {
    if (requested.has(file?.key)) failed.add(file.key);
  });
  scene.load.once('complete', () => {
    if (failed.size && !didWarnMissing) {
      didWarnMissing = true;
      console.warn(`Some optional game audio files could not be loaded and will be skipped: ${[...failed].join(', ')}`);
    }
  });
  AUDIO_FILES.forEach(({ key, file }) => scene.load.audio(key, file));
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

export function playBgm(scene, key, { fade = 800, volume } = {}) {
  const state = stateFor(scene);
  if (key && !byKey.has(key)) return;
  if (key === null) {
    state.pendingBgm = null;
    state.bgmKey = null;
    const old = state.bgm; state.bgm = null; state.bgmVolume = null;
    if (old) setVolume(scene, old, 0, fade, () => { old.stop?.(); old.destroy?.(); });
    return;
  }
  if (!hasTrack(scene, key)) {
    const old=state.bgm;state.bgm=null;state.bgmKey=key;state.bgmVolume=byKey.get(key)?.volume??null;
    if(old)setVolume(scene,old,0,fade,()=>{old.stop?.();old.destroy?.();});
    return;
  }
  if (state.bgmKey === key && state.bgm?.isPlaying) { state.bgmVolume = volume ?? byKey.get(key).volume; applyBgmVolume(scene, fade); return; }
  state.bgmKey = key;
  state.bgmVolume = volume ?? byKey.get(key).volume;
  if (scene.sound?.locked) {
    state.pendingBgm = { key, options: { fade, volume } };
    requestUnlock(scene);
    return;
  }
  const previous = state.bgm; state.bgm = null;
  if (previous) setVolume(scene, previous, 0, fade, () => { previous.stop?.(); previous.destroy?.(); });
  if (isMuted(scene)) return;
  const sound = scene.sound.add(key, { loop: true, volume: 0 });
  state.bgm = sound;
  sound.play();
  const target = effectiveBgmVolume(scene, state);
  setVolume(scene, sound, target, fade);
}

function stopAmbience(scene, state, fade = 300) {
  const old = state.ambience;
  state.ambience = null; state.ambienceKey = null; state.ambienceDuck = 1;
  if (old) setVolume(scene, old, 0, fade, () => { old.stop?.(); old.destroy?.(); });
  applyBgmVolume(scene, fade);
}

export function playAmbience(scene, key, { fade = 300 } = {}) {
  const state = stateFor(scene);
  if (key === null) { state.pendingAmbience = null; stopAmbience(scene, state, fade); return; }
  if (!key) return;
  if (!hasTrack(scene, key)) { if(state.ambienceKey!==key)stopAmbience(scene,state,fade); return; }
  if (state.ambienceKey === key && state.ambience?.isPlaying) return;
  state.ambienceDuck = 0.35;
  state.ambienceKey = key;
  applyBgmVolume(scene, 300);
  if (scene.sound?.locked) { state.pendingAmbience = key; requestUnlock(scene); return; }
  const previous = state.ambience; state.ambience = null;
  if (previous) setVolume(scene, previous, 0, 200, () => { previous.stop?.(); previous.destroy?.(); });
  if (isMuted(scene)) return;
  const sound = scene.sound.add(key, { loop: true, volume: 0 });
  state.ambience = sound; sound.play();
  setVolume(scene, sound, byKey.get(key).volume, 350);
}

export function playSfx(scene, key, { rate = 1, volume } = {}) {
  if (isMuted(scene) || scene.sound?.locked || !hasTrack(scene, key)) return null;
  const track = byKey.get(key);
  return scene.sound.play(key, { rate, volume: volume ?? track.volume });
}

export function playJingle(scene, key, onDone) {
  const state = stateFor(scene);
  if (!byKey.has(key)) { onDone?.(); return; }
  if (!hasTrack(scene, key)) { onDone?.(); return; }
  if (scene.sound?.locked) { state.pendingJingle = { key, onDone }; requestUnlock(scene); return; }
  if (isMuted(scene)) { onDone?.(); return; }
  const start = () => {
    if (state.jingle?.isPlaying) return;
    const bgm = state.bgm;
    if (bgm) setVolume(scene, bgm, 0, 350, () => { bgm.stop?.(); bgm.destroy?.(); if (state.bgm === bgm) state.bgm = null; });
    const sound = scene.sound.add(key, { volume: 0 }); state.jingle = sound;
    sound.once('complete', () => { sound.destroy?.(); if (state.jingle === sound) state.jingle = null; onDone?.(); });
    sound.play(); setVolume(scene, sound, byKey.get(key).volume, 300);
  };
  if (state.bgm?.isPlaying) scene.time.delayedCall(360, start); else start();
}

export function duck(scene, amount = 0.15, ms = 0) {
  const state = stateFor(scene);
  state.manualDuck = Math.max(0, Math.min(1, amount));
  if (state.duckTimer) { scene.time?.removeEvent?.(state.duckTimer); state.duckTimer = null; }
  applyBgmVolume(scene, 180);
  if (ms > 0) state.duckTimer = scene.time.delayedCall(ms, () => unduck(scene));
}

export function unduck(scene) {
  const state = stateFor(scene);
  state.manualDuck = 1;
  if (state.duckTimer) { scene.time?.removeEvent?.(state.duckTimer); state.duckTimer = null; }
  applyBgmVolume(scene, 450);
}

export function audioForScreen(scene, screen) {
  const state=stateFor(scene);
  const previousScreen=state.currentScreen;
  if(state.currentScreen!==screen){state.currentScreen=screen;if(![18,31].includes(screen))state.lastJingleScreen=null;}
  const leavingTokWakGarden=previousScreen===21&&screen!==21;
  const ambience = screen === 20 ? 'amb_market' : [22, 23, 24].includes(screen) ? 'amb_harbor' : screen===21 ? 'amb_forest' : null;
  const bgm = [1,2,3,4,5,6,7,8,9,10,11,31].includes(screen) ? 'bgm_menu'
    : [12,13,16,19,20,22,23,24].includes(screen) ? 'bgm_map'
    : [17,21,27].includes(screen) ? 'bgm_quiz'
    : [14,15,25,26,28,29,30].includes(screen) ? 'bgm_palace' : null;
  if (screen === 18) { playAmbience(scene, null); playBgm(scene, null); if(state.lastJingleScreen!==18&&!isMuted(scene)){state.lastJingleScreen=18;playJingle(scene, 'jingle_lose');} return; }
  if (screen === 31) {
    playAmbience(scene, null); playBgm(scene, null);
    if(state.lastJingleScreen!==31&&!isMuted(scene)){state.lastJingleScreen=31;playJingle(scene, 'jingle_win', () => playBgm(scene, 'bgm_menu', { fade: 1400, volume: 0.16 }));}
    return;
  }
  playAmbience(scene, ambience, { fade: leavingTokWakGarden ? 800 : 300 });
  if (bgm) playBgm(scene, bgm);
  else playBgm(scene, null);
}
