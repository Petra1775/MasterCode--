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
  { key: 'serunai_song', file: 'assets/sound/serunai.mp3.mp3', type: 'sfx', volume: 0.65, title: 'Serunai' },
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
  stateFor(scene).audioLoadComplete = false;
  const failed = new Set();
  const requested = new Set(AUDIO_FILES.map(track => track.key));
  scene.load.on('loaderror', file => {
    if (!requested.has(file?.key)) return;
    failed.add(file.key);
    failedAudioKeys.add(file.key);
    const warningKey = file.url || file.key;
    if (!warnedAudio.has(warningKey)) {
      warnedAudio.add(warningKey);
      warnedAudioKeys.add(file.key);
      console.warn('Audio failed to load:', file.key, file.url);
    }
  });
  scene.load.once('complete', () => {
    stateFor(scene).audioLoadComplete = true;
    if (new URLSearchParams(window.location.search).get('debug') === '1')
      console.info(`audio loaded: ${AUDIO_FILES.length - failed.size}/${AUDIO_FILES.length}`);
    // Start the music for whichever screen is active when background loading ends.
    if (Number.isFinite(scene.screen)) audioForScreen(scene, scene.screen);
  });
  AUDIO_FILES.forEach(({ key, file }) => scene.load.audio(key, file));
  // loadAudio now runs after the opening screen is drawn, so explicitly start this batch.
  scene.load.start();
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
  const state = stateFor(scene);
  if (key && !byKey.has(key)) return;
  if (key === null) {
    state.pendingBgm = null;
    if (state.loopTimer) { scene.time.removeEvent(state.loopTimer); state.loopTimer = null; }
    state.bgmKey = null;
    const old = state.bgm; state.bgm = null; state.bgmVolume = null;
    if (old) setVolume(scene, old, 0, fade, () => { old.stop?.(); old.destroy?.(); });
    return;
  }
  if (!hasTrack(scene, key)) {
    if (state.loopTimer) { scene.time.removeEvent(state.loopTimer); state.loopTimer = null; }
    const old=state.bgm;state.bgm=null;state.bgmKey=key;state.bgmVolume=byKey.get(key)?.volume??null;
    if(old)setVolume(scene,old,0,fade,()=>{old.stop?.();old.destroy?.();});
    return;
  }
  if (state.bgmKey === key && state.bgm?.isPlaying) { state.bgmVolume = volume ?? byKey.get(key).volume; applyBgmVolume(scene, fade); return; }
  if (state.loopTimer) { scene.time.removeEvent(state.loopTimer); state.loopTimer = null; }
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
  // Diraja uses a non-seamless soft loop; other BGM tracks keep Phaser's normal loop.
  const sound = scene.sound.add(key, { loop: key === 'bgm_diraja' ? false : (byKey.get(key).loop ?? true), volume: 0 });
  state.bgm = sound;
  sound.play();
  const target = effectiveBgmVolume(scene, state);
  setVolume(scene, sound, target, fade);
  if (key === 'bgm_diraja') scheduleDirajaLoop(scene, sound);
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
  const waitingForTrack = bgm && ((byKey.has(bgm) && !hasTrack(scene, bgm)) || ['bgm_map', 'bgm_quiz'].includes(bgm));
  if (waitingForTrack && !state.audioLoadComplete) return;
  playAmbience(scene, ambience, { fade: leavingTokWakGarden ? 800 : 300 });
  let volume;
  if (['bgm_map', 'bgm_quiz', 'bgm_diraja'].includes(bgm) && !hasTrack(scene, bgm) && hasTrack(scene, 'bgm_menu')) {
    const missingFile=byKey.get(bgm)?.file||bgm;
    if (!failedAudioKeys.has(bgm) && !warnedAudioKeys.has(bgm)) {
      warnedAudio.add(missingFile);
      warnedAudioKeys.add(bgm);
      console.warn('Audio failed to load:', bgm, missingFile, 'Using bgm_menu at reduced volume.');
    }
    volume = bgm === 'bgm_diraja' ? 0.2 : 0.18;
    bgm = 'bgm_menu';
  }
  if (screen === 30 && bgm === 'bgm_palace') volume = 0.18;
  if (bgm) playBgm(scene, bgm, { volume });
  else playBgm(scene, null);
}
