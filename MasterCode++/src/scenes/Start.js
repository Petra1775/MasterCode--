import { drawNotes } from './Note.js';
import { authErrorMessage, currentUser, loadProgress, migrateMissionKeys, saveProgress, signIn, signUp, signOut, updateAccount, resetPassword, deleteCurrentAccount } from '../progress.js';
import { drawGuide, drawProfile, drawProgress } from './Profile.js';
import { QUIZ, quiz, answer, showQuizRetryPopup } from './quiz2.js';
import { finishAchievement, drawBadge } from './achievement.js';
import { challenge } from './coding_challenge.js';
import { continueGame as resumeSavedGame, hasSavedGame, rememberScreen } from './continue.js';
import { AUDIO_FILES, audioForScreen, duck, loadAudio, pauseSceneAudio, playSfx, playStreamTrack, resumeSceneAudio, setAudioScreenToken, setSceneMuted, stopAllExcept, stopStreamTrack, unduck } from '../audio.js';
import { element, getOverlayRoot, iconSvg, openPanel, openModal, panelButton } from '../ui/overlay.js';
import { normalizeInventory } from '../items.js';
import { KIJANG_PRICE, TICKET_PRICE, RAJA_GIFT } from '../economy.js';
import { cacheLeaderboardTop, clearLeaderboardCache, fetchLeaderboardTop, finishRun, formatDuration, getMyRank, heartbeat, readCachedLeaderboardTop, startRun } from '../leaderboard.js';
import { openLeaderboard as openLeaderboardPanel } from '../leaderboard-ui.js';
import { openClickTheCoin } from '../minigame.js';

const NAMES = ['Create account','Login','Home','Progress','Guide','Profile','Function notes: basics','Function notes: types','Function notes: declaration','Function notes: examples','Function notes: scope and mistakes','Your room','Village request','Jelasin Palace','Main mission','Kota Jelasin','Pak Yong quiz','Game over','Village shop','Inside shop','Tok Wak quiz','Harbor','Island route','Harbor Ayutthaya','Capital','King Narai','Function challenge','King Narai faints','Cucuk Sanggul','Princess Saadong','Congratulations'];
const NEXT = {3:12,12:13,13:14,14:15,15:16,16:17,17:19,19:20,20:21,21:22,22:23,23:24,24:25,25:26,26:27,27:28,28:29,29:30,30:31,31:3};
const GAME_FONT='Nunito, Arial, Helvetica, sans-serif';
const TITLE_FONT='Cinzel, Georgia, serif';
const KEEP_BADGES_ON_RESTART = false;
const REQUIRE_TYPED_DELETE = false;

function addHomeHover(buttonContainer){
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const shape=buttonContainer.getAt(0);
  shape?.on('pointerover',()=>buttonContainer.setScale(1.04));
  shape?.on('pointerout',()=>buttonContainer.setScale(1));
}
function logLeaderboardResult(rpc,result){
  if(!window.CODEMASTER_DEBUG)return;
  const rowCount=Array.isArray(result?.data)?result.data.length:(result?.data==null?0:1);
  if(result?.error)console.error(`[leaderboard] ${rpc} failed`,{rowCount,error:result.error});
  else console.log(`[leaderboard] ${rpc}`,{rowCount,error:null});
}
function leaderboardErrorInfo(error){
  const status=Number(error?.status??error?.statusCode??error?.cause?.status)||null;
  const code=String(error?.code||error?.cause?.code||'');
  const message=String(error?.message||error||'Unknown error').replace(/\s+/g,' ').trim();
  const lower=`${code} ${message}`.toLowerCase();
  const network=error?.name==='AbortError'||error?.name==='TypeError'||/failed to fetch|network|timed out|connection|load failed|service is unavailable/i.test(lower);
  let friendly='';
  if(status===404||code==='PGRST202')friendly='The leaderboard is not set up yet.';
  else if(status===401||status===403)friendly='You need to log in again.';
  else if(network)friendly='Please check your connection.';
  return {status,code,message,friendly,network};
}
function logLeaderboardError(rpc,error,rowCount=0){
  if(window.CODEMASTER_DEBUG)console.error(`[leaderboard] ${rpc} failed`,{rowCount,error});
}

// Progress bersama untuk nyawa, mata, item, checkpoint, dan tiket kapal.
function defaults(){return {username:'Adventurer',email:'',coins:0,xp:0,hearts:3,inventory:['Serunai'],completed:[],lifetimeCompleted:[],badges:[],metRajaAbdullah:false,rajaGift:false,hintsBought:{},hintsUsed:0,miniBest:0,miniRounds:0,kijang:false,kijangGifted:false,kijangGiven:false,melurGiven:false,bungaGiven:false,muted:false,q17:0,q21:0,qf:0,ticketPurchased:false,quizAttempt:null,codingRun:null,startedAt:null,completedAt:null,codingStep:0,runSubmitted:false,runSubmissionPending:false,runSubmissionError:null,officialRunSeconds:null,runRank:null,runTotal:null,runIsNewBest:false};}

// Lazy texture paths use resized WebP backgrounds and keep pixel-art sprites as PNG.
const ASSET_FILES={home_ui:'assets/home_ui.webp',room:'assets/room.webp',outside_house:'assets/outside_house.webp',istana_jembal_inside:'assets/istana_jembal_inside.webp',Jembal:'assets/Jembal.webp',shop:'assets/shop.webp',inside_shop:'assets/inside_shop.webp',pakyong_house:'assets/pakyong_house.webp',tokwak_gardens:'assets/tokwak_gardens.webp',harborjembal:'assets/harborjembal.webp',Ayutthaya:'assets/Ayutthaya.webp',harborayutthaya:'assets/harborayutthaya.webp',ayutthaya_castle_outside:'assets/ayutthaya_castle_outside.webp',ayutthaya_castle_inside:'assets/ayutthaya_castle_inside.webp',king_naraithrone:'assets/king_naraithrone.webp',narairoom:'assets/narairoom.webp',mc_idle:'assets/main_character/mc_idle.png',mc_head:'assets/main_character/mc_head.png',hulubalang:'assets/hulubalang.png',sultan_abdullah:'assets/sultan_abdullah.png',pakyong:'assets/pakyong.png',tokwak:'assets/tok_wak/Tok_Wak.png',King_Narai1:'assets/King_Narai1.png',King_Naraidie:'assets/King_Naraidie.png',gameover:'assets/main_character/gameover.png',tryagain:'assets/main_character/tryagain.png',bunga_melur:'assets/bunga_melur.png',cucuk_sanggul:'assets/cucuk_sanggul.png',serunai:'assets/serunai.png',kijang:'assets/kijang/kijang.png',saadong:'assets/saadong/saadong.png',badges:'assets/badges.jpg',xp:'assets/xp.png',boat_ticket:'assets/boatticket.jpg',badge_firststep:'assets/firststep.png',badge_pointeradept:'assets/pointeradept.png',badge_explorer:'assets/explorer.png',badge_rescuer:'assets/rescuer.png',furniture:'assets/furniture.png'};
const CORE_TEXTURES=new Set(['mc_idle']);
const SCREEN_ASSETS={3:['home_ui'],4:['home_ui'],5:['home_ui'],6:['home_ui'],7:['home_ui'],8:['home_ui'],9:['home_ui'],10:['home_ui'],11:['home_ui'],12:['room'],13:['outside_house','hulubalang'],14:['istana_jembal_inside','sultan_abdullah'],15:['istana_jembal_inside','sultan_abdullah'],16:['Jembal'],17:['pakyong_house','pakyong'],18:['gameover','tryagain'],19:['shop'],20:['inside_shop','kijang'],21:['tokwak_gardens','tokwak'],22:['harborjembal','boat_ticket'],23:['Ayutthaya'],24:['harborayutthaya'],25:['ayutthaya_castle_outside'],26:['king_naraithrone','King_Narai1'],27:['ayutthaya_castle_inside','King_Narai1'],28:['ayutthaya_castle_inside','King_Naraidie','cucuk_sanggul'],29:['narairoom','cucuk_sanggul'],30:['narairoom','saadong','cucuk_sanggul','bunga_melur'],31:['badge_firststep','badge_pointeradept','badge_explorer','badge_rescuer']};
const BACKGROUND_KEYS={3:'home_ui',4:'home_ui',5:'home_ui',6:'home_ui',7:'home_ui',8:'home_ui',9:'home_ui',10:'home_ui',11:'home_ui',12:'room',13:'outside_house',14:'istana_jembal_inside',15:'istana_jembal_inside',16:'Jembal',17:'pakyong_house',18:'gameover',19:'shop',20:'inside_shop',21:'tokwak_gardens',22:'harborjembal',23:'Ayutthaya',24:'harborayutthaya',25:'ayutthaya_castle_outside',26:'king_naraithrone',27:'ayutthaya_castle_inside',28:'ayutthaya_castle_inside',29:'narairoom',30:'narairoom'};

export class Start extends Phaser.Scene {
  constructor(){super('Start');this.screen=1;this.progress=defaults();this.history=[];this.domForm=null;this.sceneBackground=null;this.challengeIndex=0;}
  ensureTextures(keys,screen){
    const job=()=>new Promise(resolve=>{
      if(this.screen!==screen)return resolve();
      const missing=[...new Set(keys)].filter(key=>ASSET_FILES[key]&&!this.textures.exists(key));
      if(!missing.length)return resolve();
      const onComplete=()=>{this.load.off('loaderror',onError);resolve();};
      const onError=file=>console.warn('Game image failed to load:',file?.key,file?.url);
      this.load.on('loaderror',onError);this.load.once('complete',onComplete);
      missing.forEach(key=>this.load.image(key,ASSET_FILES[key]));
      this.load.start();
    });
    this.textureQueue=(this.textureQueue||Promise.resolve()).then(job,job);
    return this.textureQueue;
  }
  releaseUnusedTextures(nextKeys){
    const keep=new Set([...CORE_TEXTURES,...nextKeys]);
    (this.activeTextureKeys||[]).forEach(key=>{if(!keep.has(key)&&this.textures.exists(key))this.textures.remove(key);});
    this.activeTextureKeys=[...nextKeys];
  }
  showLoadingCard(){
    this.ui.removeAll(true);
    this.ui=this.add.container(0,0);
    const panel=this.add.rectangle(640,360,420,120,0x18212f,.96).setStrokeStyle(2,0xc9a95f);
    const title=this.add.text(640,328,'Preparing this area…',{fontFamily:TITLE_FONT,fontSize:'20px',color:'#fff1d2'}).setOrigin(.5);
    const track=this.add.rectangle(640,390,320,14,0xf2e3c5).setStrokeStyle(1,0xc9a95f);
    const fill=this.add.rectangle(482,390,0,8,0xc99a45).setOrigin(0,.5);
    this.ui.add([panel,title,track,fill]);
    this.assetProgressHandler=value=>fill.setDisplaySize(312*value,8);
    this.load.on('progress',this.assetProgressHandler);
  }
  renderScreen(screen){
    this.ui.removeAll(true);this.ui=this.add.container(0,0);this.loadingTarget=null;
    this.bg.setFillStyle(screen===18?0x351d27:[12,13,14,20,26,30].includes(screen)?0x69492f:[16,17,19,21,22,23,24,25].includes(screen)?0x568451:0x27443e);
    this.drawScreenBackground(screen);
    if(screen===1||screen===2)this.auth(screen===1);
    else if(screen===3)this.home();
    else if(screen===4)drawProgress(this);
    else if(screen===5)drawGuide(this);
    else if(screen===6)drawProfile(this);
    else if(screen>=7&&screen<=11)drawNotes(this,screen);
    else if(screen===12)this.room();
    else if(screen===13)this.villageDialogue();
    else if(screen===14)this.palaceDialogue();
    else if(screen===15)this.mission();
    else if(screen===16)this.map();
    else if(screen===17||screen===21){if(this.quizIntroStage===screen)this.quizDialogue(screen);else this.quiz(screen);}
    else if(screen===18)this.gameOver();
    else if(screen===19)this.shopOutside();
    else if(screen===20)this.shopInside();
    else if(screen===22)this.harbor();
    else if(screen===23)this.islands();
    else if(screen===24)this.dock();
    else if(screen===25)this.capital();
    else if(screen===26)this.king();
    else if(screen===27)this.challenge();
    else if(screen===28)this.kingFaints();
    else if(screen===29)this.collectCucuk();
    else if(screen===30)this.princess();
    else if(screen===31)this.finish();
    if(this.resumeCheckpoint){const position=this.progress.resumePosition;if(position&&this.actor&&this.move)this.actor.setPosition(Phaser.Math.Clamp(position.x,50,1230),Phaser.Math.Clamp(position.y,125,625));this.resumeCheckpoint=false;}
    if(this.assetProgressHandler){this.load.off('progress',this.assetProgressHandler);this.assetProgressHandler=null;}
    this.queuedMessages?.filter(item=>item.screen===screen).forEach(item=>this.message(item.title,item.body,item.nextScreen));
    this.queuedMessages=[];
    if(this.pendingResetToast){this.pendingResetToast=false;this.showToast('Your progress was reset');}
    if([3,16].includes(screen))this.grantLegacyRajaGift();
    if(!this.isTextEntryFocused())this.restoreGameKeyboard();
    audioForScreen(this,screen);
    if(window.CODEMASTER_DEBUG)console.info('screen memory',screen,{usedJSHeapSize:performance.memory?.usedJSHeapSize??null,textures:this.textures.getTextureKeys().length,activeTweens:this.tweens.getTweens().length});
  }
  preload(){
    // Keep users informed while large backgrounds are being downloaded.
    const loading=this.add.container(0,0).setDepth(10000);
    loading.add(this.add.rectangle(640,360,1280,720,0x18212f));
    loading.add(this.add.text(640,300,'Loading your adventure...',{fontFamily:TITLE_FONT,fontSize:'30px',color:'#fff1d2'}).setOrigin(.5));
    loading.add(this.add.rectangle(640,370,420,22,0xf2e3c5).setStrokeStyle(2,0xc9a95f));
    const fill=this.add.rectangle(432,370,0,14,0xc99a45).setOrigin(0,.5);
    loading.add(fill);
    this.load.on('progress',value=>{fill.width=416*value;const bar=document.querySelector('#loading-progress');if(bar)bar.style.width=`${Math.round(value*100)}%`;});
    this.load.once('complete',()=>{loading.destroy();const overlay=document.querySelector('#loading');if(overlay)overlay.hidden=true;});
    // Only the initial game background and player are decoded at startup.
    [['home_ui',ASSET_FILES.home_ui],['mc_idle',ASSET_FILES.mc_idle]].forEach(([key,path])=>this.load.image(key,path));
    this.activeTextureKeys=['home_ui'];
  }
  async create(){
    const boot=window.CodeMasterBoot||{};
    const user=boot.ready&&boot.user?.id?await currentUser().catch(()=>null):null;
    if(!user||user.id!==boot.user.id){this.scene.stop();window.codeMasterRequireLogin?.();return;}
    this.currentAccountUser=user;
    this.progress=migrateMissionKeys({...defaults(),...(boot.progress||{})});
    this.lowPower=!!this.sys.game.device.input.touch||Number(navigator.deviceMemory||8)<=4;
    if(!this.progress.startedAt)this.progress.startedAt=new Date().toISOString();
    const storedMute=localStorage.getItem('codemasterMuted');
    this.muted=storedMute===null?!!this.progress.muted:storedMute==='true';this.sound.mute=this.muted;
    const resetOnBoot=this.ensureAlive();
    this.bg=this.add.rectangle(640,360,1280,720,0x27443e).setDepth(-5);
    this.ui=this.add.container(0,0);
    // Temporary coordinate helper for scene layout work; only enabled with ?debug=1.
    if(window.CODEMASTER_DEBUG){
      this.input.on('pointerdown',p=>console.log(Math.round(p.x),Math.round(p.y)));
    }
    this.keys=this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,E,SPACE,HOME,P,C,L');
    this.input.keyboard.on('keydown-L',()=>{if(!this.isGameInputBlocked())this.openLeaderboard();});
    this.cursors=this.input.keyboard.createCursorKeys();
    this.installKeyboardFocusGuard();
    // Bind E directly so map interactions do not depend on polling timing.
    this.input.keyboard.off('keydown-E',this.handleInteractKey,this);
    this.input.keyboard.on('keydown-E',this.handleInteractKey,this);
    this.input.keyboard.on('keydown-HOME',()=>{if(!this.isGameInputBlocked())this.show(3);});
    // Escape leaves the active adventure and returns the player to the main menu.
    this.lastFullscreenChange=0;
    this.fullscreenChangeHandler=()=>{
      this.lastFullscreenChange=Date.now();
      this.scale.refresh();
      if(window.CODEMASTER_DEBUG){
        const root=getOverlayRoot();
        const fullscreen=document.fullscreenElement;
        console.log(`overlay root: ${root.id}, fullscreen element: ${fullscreen?.id||fullscreen?.tagName?.toLowerCase()||'none'}`);
      }
    };
    document.addEventListener('fullscreenchange',this.fullscreenChangeHandler);
    this.input.keyboard.on('keydown-ESC',()=>{
      const changedRecently=Date.now()-(this.lastFullscreenChange||0)<600;
      if(!this.isGameInputBlocked()&&this.screen!==3&&!document.fullscreenElement&&!changedRecently)this.show(3);
    });
    this.input.keyboard.on('keydown-P',()=>{if(!this.isGameInputBlocked())this.openProgress();});
    this.input.keyboard.on('keydown-C',()=>{if(!this.isGameInputBlocked())this.openMission();});
    this.confirmKeyHandler=event=>this.handleConfirmKey(event);
    window.addEventListener('keydown',this.confirmKeyHandler,true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>window.removeEventListener('keydown',this.confirmKeyHandler,true));
    this.visibilityHandler=()=>{if(document.hidden){this.stopSerunai({fade:150,reason:'tab hidden'});pauseSceneAudio(this);this.game.loop.sleep();}else{this.game.loop.wake();if(!this.isTextEntryFocused())this.restoreGameKeyboard();resumeSceneAudio(this);audioForScreen(this,this.screen);}};
    document.addEventListener('visibilitychange',this.visibilityHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>document.removeEventListener('visibilitychange',this.visibilityHandler));
    this.pageHideHandler=()=>this.stopRunHeartbeatLoop();window.addEventListener('pagehide',this.pageHideHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{this.stopRunHeartbeatLoop();window.removeEventListener('pagehide',this.pageHideHandler);});
    if(!resetOnBoot)this.save();
    if(resetOnBoot)await this.beginTimedRun();
    this.show(3,false);
    loadAudio(this,3);
    this.startRunHeartbeatLoop();
  }
  update(_t,delta){
    if(!this.isTextEntryFocused()&&!this.input.keyboard.enabled)this.restoreGameKeyboard();
    if(this.isGameInputBlocked()){this.touchDirections={};return;}
    if(!this.move||!this.actor||this.dialogOpen)return;
    const v=.22*delta;let dx=0,dy=0;
    if(this.cursors.left.isDown)dx-=v;
    if(this.cursors.right.isDown)dx+=v;
    if(this.cursors.up.isDown)dy-=v;
    if(this.cursors.down.isDown)dy+=v;
    if(this.keys.A.isDown)dx-=v;
    if(this.keys.D.isDown)dx+=v;
    if(this.keys.W.isDown)dy-=v;
    if(this.keys.S.isDown)dy+=v;
    if(this.touchDirections){for(const direction of Object.values(this.touchDirections)){dx+=direction.x*v;dy+=direction.y*v;}}
    this.actor.x=Phaser.Math.Clamp(this.actor.x+dx,50,1230);
    this.actor.y=Phaser.Math.Clamp(this.actor.y+dy,125,625);
    this.resumeSaveElapsed=(this.resumeSaveElapsed||0)+delta;
    if(this.resumeSaveElapsed>=1000){this.resumeSaveElapsed=0;this.progress.resumePosition={x:this.actor.x,y:this.actor.y};this.save(false);}
    // On the Jembal map, walking close to a landmark selects it automatically.
    if(this.screen===16&&this.mapLocations?.length){
      const nearby=this.mapLocations.find(location=>Phaser.Math.Distance.Between(this.actor.x,this.actor.y,location.x,location.y)<95);
      if(nearby)this.move={x:nearby.x,y:nearby.y,label:nearby.label,next:nearby.enter};
    }
    const close=Phaser.Math.Distance.Between(this.actor.x,this.actor.y,this.move.x,this.move.y)<115;
    // Letakkan lencana E seragam berhampiran pintu atau lokasi aktif.
    this.eButton.setPosition(this.move.x,Phaser.Math.Clamp(this.move.y-48,48,670));
    this.eButton.setVisible(close);
    this.eInteractButton?.setVisible((!!this.sys.game.device.input.touch||Number(navigator.maxTouchPoints)>0)&&close);
    this.hint.setText(close?(this.screen===16?'E KEY  →  Press E to enter '+this.move.label:'Press E to '+this.move.label):(this.screen===16?'Move near a place, then press E':(this.move.far||'Move with the arrow keys')));
    if(close&&Phaser.Input.Keyboard.JustDown(this.keys.SPACE))this.interact();
  }
  save(syncCloud=true){
    normalizeInventory(this.progress);
    if(!this.currentAccountUser?.id){window.codeMasterRequireLogin?.();return Promise.resolve({sessionExpired:true,savedToCloud:false});}
    const pending=saveProgress(this.progress,{syncCloud}).then(result=>{
      if(result?.sessionExpired){this.currentAccountUser=null;window.codeMasterRequireLogin?.();return;}
      if(syncCloud&&result?.savedToCloud===false)this.retryCloudSave();
      else if(result?.savedToCloud)this.cloudSaveRetryShown=false;
      return result;
    }).catch(error=>{if(syncCloud)this.retryCloudSave();throw error;});
    this.pendingSavePromise=pending;
    return pending;
  }
  retryCloudSave(){
    if(this.cloudSaveRetryTimer||!this.currentAccountUser?.id)return;
    if(!this.cloudSaveRetryShown){this.cloudSaveRetryShown=true;this.showToast('Progress could not be saved. Retrying...');}
    this.cloudSaveRetryTimer=setTimeout(()=>{
      this.cloudSaveRetryTimer=null;
      if(!this.currentAccountUser?.id)return;
      saveProgress(this.progress,{syncCloud:true}).then(result=>{
        if(result?.sessionExpired){this.currentAccountUser=null;window.codeMasterRequireLogin?.();return;}
        if(result?.savedToCloud)this.cloudSaveRetryShown=false;
      }).catch(error=>console.warn('Progress retry failed:',error));
    },5000);
  }
  // Let letters and symbols go into account fields instead of triggering game shortcuts.
  isTextEntryFocused(){const active=document.activeElement;return !!active&&(active.matches?.('input,textarea,select,[contenteditable="true"]')||this.domForm?.node?.contains(active));}
  isGameInputBlocked(){return this.isTextEntryFocused()||!!this.domForm?.node?.isConnected||!!this.dialogOpen;}
  restoreGameKeyboard(){const keyboard=this.input?.keyboard;if(!keyboard)return;keyboard.enabled=true;keyboard.enableGlobalCapture();keyboard.resetKeys();}
  handleConfirmKey(event){
    if(event.repeat||!['Enter',' ','Spacebar'].includes(event.key))return;
    const target=event.target,active=document.activeElement;
    if(window.CODEMASTER_DEBUG)console.info('Confirm key', {key:event.key,dialogOpen:!!this.dialogOpen,confirmAction:typeof this.confirmAction==='function'?'set':'not set',activeElementTag:active?.tagName?.toLowerCase()||'none',keyboardEnabled:this.input.keyboard.enabled});
    const textSelector='input,textarea,select,[contenteditable="true"]';
    if(event.key==='Enter'&&(target?.closest?.('#fullscreen-toggle')||active?.closest?.('#fullscreen-toggle'))){event.preventDefault();return;}
    if(active?.matches?.(textSelector)||target?.matches?.(textSelector)||this.isTextEntryFocused())return;
    const overlayOpen=!!this.domForm?.node?.isConnected||!!getOverlayRoot().querySelector('.cm-overlay')||!!document.querySelector('#auth-screen:not([hidden])');
    if(overlayOpen)return;
    if(this.dialogOpen){event.preventDefault();this.advanceDialogue();return;}
    if(event.key==='Enter'&&typeof this.confirmAction==='function'){
      event.preventDefault();const action=this.confirmAction;this.confirmAction=null;action();
    }
  }
  installKeyboardFocusGuard(){
    const selector='input,textarea,select,[contenteditable="true"]';
    const isTextField=element=>!!element?.matches?.(selector);
    const keyboard=this.input.keyboard;
    const suspend=()=>{keyboard.enabled=false;keyboard.disableGlobalCapture();};
    const resume=()=>{keyboard.enabled=true;keyboard.enableGlobalCapture();keyboard.resetKeys();};
    this.keyboardFocusIn=event=>{if(isTextField(event.target))suspend();};
    this.keyboardFocusOut=event=>{
      if(isTextField(event.relatedTarget))return;
      queueMicrotask(()=>{if(isTextField(document.activeElement))suspend();else resume();});
    };
    this.keyboardFocusCleanup=()=>{
      document.removeEventListener('focusin',this.keyboardFocusIn,true);
      document.removeEventListener('focusout',this.keyboardFocusOut,true);
      resume();
    };
    document.addEventListener('focusin',this.keyboardFocusIn,true);
    document.addEventListener('focusout',this.keyboardFocusOut,true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,this.keyboardFocusCleanup);
    if(isTextField(document.activeElement))suspend();
  }
  // Record the current scene and player position before opening the Progress screen.
  openProgress(){if(this.screen===4)return;this.progressReturn={screen:this.screen,position:this.actor?{x:this.actor.x,y:this.actor.y}:null};this.show(4);}
  openMission(){if(this.screen===15)return;this.missionReturn={screen:this.screen,position:this.actor?{x:this.actor.x,y:this.actor.y}:null};this.show(15);}
  returnFromMission(){const saved=this.missionReturn;this.missionReturn=null;this.show(saved?.screen??16,false);if(saved?.position&&this.actor)this.actor.setPosition(saved.position.x,saved.position.y);}
  // Return to the scene that opened Progress and restore the player's last position.
  returnFromProgress(){const saved=this.progressReturn;const historyScreen=this.history.pop();const target=saved?.screen??historyScreen??3;this.progressReturn=null;if(target===12)this.skipRoomReminderOnce=true;this.show(target,false);if(saved?.position&&this.actor)this.actor.setPosition(saved.position.x,saved.position.y);}
  async continueGame(){
    if(this.ensureAlive()){await this.beginTimedRun();this.show(12,false);return false;}
    if(this.progress.gameComplete){
      if(this.progress.runSubmissionPending&&!this.progress.runSubmitted)this.submitRunResult();
      return resumeSavedGame(this);
    }
    const beat=await heartbeat();
    if(beat.error){this.runActive=true;if(window.CODEMASTER_DEBUG)console.warn('Run heartbeat failed:',beat.error);}
    else if(beat.data===null){await this.beginTimedRun();}
    else this.runActive=true;
    this.startRunHeartbeatLoop();
    return resumeSavedGame(this);
  }
  async beginTimedRun(){
    if(this.signingOut)return false;
    this.runActive=false;this.stopRunHeartbeatLoop();
    const result=await startRun(this.progress.username);
    if(this.signingOut)return false;
    if(result.error){if(window.CODEMASTER_DEBUG)console.warn('Could not start leaderboard run:',result.error);return false;}
    this.runActive=true;this.progress.runSubmitted=false;this.progress.runSubmissionPending=false;this.progress.runSubmissionError=null;
    this.progress.officialRunSeconds=null;this.progress.runRank=null;this.progress.runTotal=null;this.progress.runIsNewBest=false;
    clearLeaderboardCache();this.save();this.startRunHeartbeatLoop();return true;
  }
  startRunHeartbeatLoop(){
    if(this.signingOut||this.runHeartbeatTimer)return;
    this.runHeartbeatTimer=setInterval(async()=>{
      if(this.signingOut||!this.runActive||document.visibilityState!=='visible'||!navigator.onLine||[18,31].includes(this.screen))return;
      const result=await heartbeat();
      if(this.signingOut)return;
      if(result.error&&window.CODEMASTER_DEBUG)console.warn('Run heartbeat failed:',result.error);
      if(!result.error&&result.data===null){await this.beginTimedRun();this.startRunHeartbeatLoop();}
    },20000);
  }
  stopRunHeartbeatLoop(){if(this.runHeartbeatTimer){clearInterval(this.runHeartbeatTimer);this.runHeartbeatTimer=null;}}
  async submitRunResult(){
    if(this.runSubmitInFlight||this.progress.runSubmitted||!this.progress.runSubmissionPending)return;
    this.runSubmitInFlight=true;
    this.progress.runSubmissionError=null;
    this.updateCompletionResult?.();
    try{
      const previous=await getMyRank('all',true);
      logLeaderboardResult('get_my_rank',previous);
      const result=await finishRun({xp:this.progress.xp||0,coins:this.progress.coins||0,hearts:this.progress.hearts||0});
      logLeaderboardResult('finish_run',result);
      const finished=Array.isArray(result.data)?result.data[0]:result.data;
      if(result.error||!finished)throw result.error||new Error('No finish result returned.');
      const current=await getMyRank('all',true);
      logLeaderboardResult('get_my_rank',current);
      const rank=Array.isArray(current.data)?current.data[0]:current.data;
      this.progress.runSubmitted=true;this.progress.runSubmissionPending=false;
      this.progress.runSubmissionError=null;
      this.progress.officialRunSeconds=Number(finished.out_seconds);
      this.progress.runRank=Number(finished.out_rank||rank?.out_rank)||null;
      this.progress.runTotal=Number(rank?.out_total)||null;
      const old=Array.isArray(previous.data)?previous.data[0]:previous.data;
      this.progress.runIsNewBest=!previous.error&&(!old||Number(finished.out_seconds)<Number(old.out_seconds));
      this.runActive=false;this.stopRunHeartbeatLoop();clearLeaderboardCache();this.save();
    }catch(error){
      if(window.CODEMASTER_DEBUG)console.warn('Leaderboard result submission failed:',error);
      this.progress.runSubmissionPending=true;
      this.progress.runSubmissionError=String(error?.message||error||'Please retry your result.').trim();
    }finally{this.runSubmitInFlight=false;this.updateCompletionResult?.();}
  }
  openLeaderboard(){return openLeaderboardPanel(this);}
  fullReset(){
    const current=this.progress||defaults();
    const username=current.username||'Adventurer',email=current.email||'';
    const muted=typeof this.muted==='boolean'?this.muted:!!current.muted;
    const badges=KEEP_BADGES_ON_RESTART?[...(current.badges||[])]:[];
    const lifetimeCompleted=KEEP_BADGES_ON_RESTART?[...new Set([...(current.lifetimeCompleted||[]),...(current.completed||[])])]:[];
    this.progress={...defaults(),username,email,muted,badges,lifetimeCompleted,startedAt:new Date().toISOString()};
    this.progress.coins=0;this.progress.xp=0;this.progress.hearts=3;this.progress.inventory=['Serunai'];
    this.progress.miniBest=0;this.progress.miniRounds=0;
    this.progress.rajaGift=false;this.progress.hintsBought={};this.progress.hintsUsed=0;
    this.progress.completed=[];this.progress.q17=0;this.progress.q21=0;this.progress.qf=0;this.progress.codingStep=0;
    this.progress.quizAttempt=null;this.progress.codingRun=null;this.progress.kijang=false;this.progress.ticketPurchased=false;
    this.progress.gameComplete=false;this.progress.metRajaAbdullah=false;this.progress.completedAt=null;
    ['resumeScreen','resumePosition','resumeUpdatedAt','lastScreen','lastPosition','retryScreen','retryCoins'].forEach(key=>delete this.progress[key]);
    this.history=[];this.progressReturn=null;this.missionReturn=null;this.retry=null;this.retryCoins=null;
    this.challengeIndex=0;this.quizIntroStage=null;this.skipRoomReminderOnce=true;
    this.save();
    return this.progress;
  }
  ensureAlive(){
    if(Number(this.progress?.hearts)>0)return false;
    this.fullReset();this.pendingResetToast=true;return true;
  }
  showToast(message){
    this.toastTimer?.remove();
    const toast=this.add.container(640,92).setDepth(1000);
    const label=this.add.text(0,0,message,{fontFamily:GAME_FONT,fontSize:'16px',fontStyle:'bold',color:'#fff2cf',align:'center',wordWrap:{width:590},lineSpacing:2}).setOrigin(.5);
    const width=Math.min(650,Math.max(340,label.width+36)),height=Math.max(42,label.height+16);
    const background=this.add.rectangle(0,0,width,height,0x101b24,.97).setStrokeStyle(2,0xe0c981);
    toast.add([background,label]);this.ui.add(toast);
    this.toastTimer=this.time.delayedCall(2800,()=>{toast.destroy();this.toastTimer=null;});
  }
  grantLegacyRajaGift(){
    if(!this.progress.metRajaAbdullah||this.progress.rajaGift)return false;
    this.progress.rajaGift=true;this.progress.coins=(Number(this.progress.coins)||0)+RAJA_GIFT;this.save();playSfx(this,'sfx_coin');
    this.animateCoinChange(RAJA_GIFT);
    this.showToast('Raja Abdullah gave you 50 coins');return true;
  }
  giveRajaGift(){
    if(this.progress.rajaGift)return false;
    this.progress.rajaGift=true;this.progress.coins=(Number(this.progress.coins)||0)+RAJA_GIFT;this.save();playSfx(this,'sfx_coin');
    this.animateCoinChange(RAJA_GIFT);
    openModal(this,{title:'Raja Abdullah’s gift',message:'Raja Abdullah gives you 50 coins.',detail:'Spend coins on hints during quizzes: 5 coins per hint.',icon:'coin',confirmLabel:'Continue',onConfirm:({close})=>{close();this.show(15);}});
    return true;
  }
  // Starting over clears the run and its accumulated game totals.
  async startAdventure(){
    if(hasSavedGame(this.progress)){
      this.ui.add(this.add.rectangle(640,360,1280,720,0x111820,.58).setInteractive());
      this.rounded(640,360,620,300,0xfff4dc,0x986b3f);
      this.text(640,270,'Start a new adventure?',29,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);
      this.text(640,330,'Your current run, coins, XP, items, and badges will be reset.',18,'#4b2d22',{align:'center',wordWrap:{width:500}}).setOrigin(.5);
      const cancel=()=>this.show(3,false);
      this.button(500,445,190,48,'Cancel',cancel);
      this.button(780,445,210,48,'Start over',()=>this.beginNewAdventure(12));
      this.confirmAction=cancel;
      return;
    }
    await this.beginNewAdventure(12);
  }
  async beginNewAdventure(screen=12){this.fullReset();await this.beginTimedRun();this.show(screen,false);}
  show(n,remember=true){
    const target=Phaser.Math.Clamp(n,1,NAMES.length),flowScreens=[27,28,29];
    const continuingSerunaiFlow=flowScreens.includes(this.screen)&&flowScreens.includes(target);
    if(!continuingSerunaiFlow)this.stopSerunai({fade:150,reason:target===18?'game over':target===3?'home':'screen change'});
    this.currentScreenToken=(Number(this.currentScreenToken)||0)+(continuingSerunaiFlow?0:1);setAudioScreenToken(this,this.currentScreenToken);
    if(target===18){this.challengeTimer?.remove();this.challengeTimer=null;this.quizTimer?.remove();this.quizTimer=null;this.serunaiMoment?.remove?.();this.serunaiMoment=null;stopAllExcept(this,['jingle_lose']);}
    if(remember&&n!==this.screen)this.history.push(this.screen);
    this.screen=target;
    if(rememberScreen(this.progress,this.screen))this.save();
    this.domForm?.destroy();this.domForm=null;this.syncKeyboardAfterDomClose?.();if(!this.isTextEntryFocused())this.restoreGameKeyboard();this.confirmAction=null;this.timer?.remove();this.timer=null;this.challengeTimer?.remove();this.challengeTimer=null;this.mapArrivalTimer?.remove();this.mapArrivalTimer=null;
    this.homeLeaderboardTween?.remove();this.homeLeaderboardTween=null;this.ui.removeAll(true);this.ui=this.add.container(0,0);this.muteIcon=null;this.muteButton=null;this.muteBackground=null;this.move=null;this.actor=null;this.dialogOpen=false;this.domForm=null;
    const s=this.screen,keys=SCREEN_ASSETS[s]||[];
    this.releaseUnusedTextures(keys);
    const missing=keys.some(key=>ASSET_FILES[key]&&!this.textures.exists(key));
    if(missing){
      this.loadingTarget=s;this.queuedMessages=(this.queuedMessages||[]).filter(item=>item.screen===s);this.showLoadingCard();
      this.ensureTextures(keys,s).then(()=>{if(this.screen!==s)return;this.renderScreen(s);});
      return;
    }
    this.renderScreen(s);
  }
  drawScreenBackground(screen){
    const key=BACKGROUND_KEYS[screen];if(!key||!this.textures.exists(key)){this.hasSceneBackground=false;return;}
    const source=this.textures.get(key).getSourceImage();const scale=Math.max(1280/source.width,720/source.height);
    this.sceneBackground=this.add.image(640,screen===12?230:360,key).setDisplaySize(source.width*scale,source.height*scale).setDepth(-1);this.ui.add(this.sceneBackground);this.hasSceneBackground=true;
  }
  text(x,y,str,size=20,color='#38271d',opts={}){const requestedFont=opts.fontFamily||GAME_FONT,scale=this.scale.displaySize.width/1280,minSize=scale<.8?Math.min(24,14/Math.max(scale,.35)):16,readableSize=requestedFont.toLowerCase().includes('mono')?size:Math.max(size,minSize);let t=this.add.text(x,y,str,{fontFamily:requestedFont,fontSize:readableSize+'px',resolution:Math.min(window.devicePixelRatio||1,1.5),color,lineSpacing:6,letterSpacing:.15,...opts});this.ui.add(t);return t;}
  addText(x,y,str,size=20,color='#38271d',opts={}){return this.text(x,y,str,size,color,opts);}
  panel(x,y,w,h,color=0xfff1d2,stroke=0x8d6034){let p=this.add.rectangle(x,y,w,h,color).setStrokeStyle(4,stroke);this.ui.add(p);return p;}
  rounded(x,y,w,h,color=0xfff1d2,stroke=0x8d6034){let g=this.add.graphics();g.fillStyle(color,1).fillRoundedRect(x-w/2,y-h/2,w,h,22);g.lineStyle(4,stroke,1).strokeRoundedRect(x-w/2,y-h/2,w,h,22);this.ui.add(g);return g;}
  button(x,y,w,h,label,fn,selected=false,fill=null,fixedDesignSize=false){
    const scale=this.scale.displaySize.width/1280;if(!fixedDesignSize&&scale<.8)h=Math.max(h,Math.min(80,48/Math.max(scale,.35)));
    let color=fill??(selected?0xb68547:0xecd19c),c=this.add.container(x,y),r=this.add.rectangle(0,0,w,h,color).setStrokeStyle(3,0x65452c).setInteractive({useHandCursor:true});
    const red=(color>>16)&255,green=(color>>8)&255,blue=color&255;
    const labelColor=(.299*red+.587*green+.114*blue)>155?'#38271d':'#fff5dc';
    const labelSize=scale<.8?Math.min(24,14/Math.max(scale,.35)):(h<48?17:19);
    let t=this.add.text(0,0,label,{fontFamily:GAME_FONT,fontSize:labelSize+'px',fontStyle:'bold',letterSpacing:.2,color:labelColor,align:'center',wordWrap:{width:w-20},lineSpacing:2}).setOrigin(.5);
    r.on('pointerover',()=>r.setFillStyle(fill??0xffe8b5));r.on('pointerout',()=>r.setFillStyle(color));r.on('pointerdown',()=>{this.confirmAction=null;playSfx(this,'sfx_click');fn();});c.add([r,t]);this.ui.add(c);return c;
  }
  backButton(label,onClick,host=null){
    if(host?.append){
      const control=panelButton(`← ${label.replace(/^←\s*/, '')}`,()=>{playSfx(this,'sfx_click');onClick();},'secondary');
      host.append(control);return control;
    }
    const control=this.add.container(24,92);
    const plate=this.add.graphics().fillStyle(0x182b36,.96).lineStyle(2,0xc9a95f,1).fillRoundedRect(0,0,230,40,20).strokeRoundedRect(0,0,230,40,20);
    const arrow=this.add.graphics().lineStyle(3,0xfff2cf,1).lineBetween(26,20,14,20).lineBetween(14,20,21,14).lineBetween(14,20,21,26);
    const caption=this.add.text(126,20,label.replace(/^←\s*/, ''),{fontFamily:GAME_FONT,fontSize:'16px',fontStyle:'bold',color:'#fff2cf',align:'center',wordWrap:{width:180},lineSpacing:0}).setOrigin(.5);
    this.fitText(caption,180,25,12);
    const hit=this.add.rectangle(115,20,230,40,0xffffff,0).setInteractive({useHandCursor:true});
    control.add([plate,arrow,caption,hit]);this.ui.add(control);
    hit.on('pointerover',()=>{plate.clear().fillStyle(0x294553,1).lineStyle(2,0xe0a82e,1).fillRoundedRect(0,0,230,40,20).strokeRoundedRect(0,0,230,40,20);control.setScale(1.025);});
    hit.on('pointerout',()=>{plate.clear().fillStyle(0x182b36,.96).lineStyle(2,0xc9a95f,1).fillRoundedRect(0,0,230,40,20).strokeRoundedRect(0,0,230,40,20);control.setScale(1);});
    hit.on('pointerdown',()=>{playSfx(this,'sfx_click');onClick();});
    return control;
  }
  addButton(x,y,w,h,label,fn,selected=false,fill=null){return this.button(x,y,w,h,label,fn,selected,fill);}
  drawPanel(x,y,w,h,color=0xfff1d2,stroke=0x8d6034){return this.panel(x,y,w,h,color,stroke);}
  drawAvatar(x,y,scale=1){return this.avatar(x,y,scale);}
  homeButton(){this.button(1190,42,125,42,'Home',()=>this.show(3));}
  hud(){
    // Use a wider, high-contrast HUD chip so all three values remain readable over any map art.
    // Keep the capsule close to the readout while leaving a small safe margin around the text.
    this.rounded(131,28,242,44,0x101b24,0xe0c981);
    this.drawHudCounters();
    const missionButton=this.button(885,42,140,42,'C: Mission',()=>this.openMission());
    const progressButton=this.button(1040,42,130,42,'Progress',()=>this.openProgress());
    const homeButton=this.button(1190,42,125,42,'Home',()=>this.show(3));
    const bounds=button=>{const rect=button.getBounds();return{x:rect.x,y:rect.y,width:rect.width,height:rect.height};};
    this.hudLayout={mission:bounds(missionButton),progress:bounds(progressButton),home:bounds(homeButton),objective:{x:360,y:4,width:390,height:60},mute:{x:763,y:20,width:44,height:44}};
    if(this.screen>=12&&this.screen<=30)this.createSoundToggle();
    if(this.screen>=12&&this.screen<=30){
      const objective=this.objectiveForScreen();
      this.rounded(555,34,390,60,0x182b36,0xc9a95f);
      this.text(555,34,objective,14,'#fff2cf',{fontStyle:'bold',align:'center',wordWrap:{width:360},lineSpacing:2}).setOrigin(.5);
    }
  }
  drawHudCounters(){
    const icons=this.add.graphics();
    icons.fillStyle(0xe85d54).fillCircle(22,22,5).fillCircle(30,22,5).fillTriangle(17,24,35,24,26,35);
    icons.fillStyle(0xe0a82e).fillCircle(141,28,8);icons.lineStyle(1.5,0xfff4d8).strokeCircle(141,28,5);
    this.ui.add(icons);
    this.hudCounterTexts=[this.text(37,18,String(this.progress.hearts??0),16,'#fff4d8',{fontStyle:'bold'}),this.text(66,18,`XP ${this.progress.xp??0}`,16,'#fff4d8',{fontStyle:'bold'}),this.text(155,18,`Coins ${this.progress.coins??0}`,16,'#fff4d8',{fontStyle:'bold'})];
  }
  animateCoinChange(delta){
    const counter=this.hudCounterTexts?.[2];
    if(counter?.active)counter.setText(`Coins ${this.progress.coins??0}`);
    if(!this.ui?.active)return;
    const float=this.add.text(195,18,`${delta>0?'+':''}${delta}`,{fontFamily:GAME_FONT,fontSize:'16px',fontStyle:'bold',color:delta>0?'#ffd36b':'#fff4d8'}).setOrigin(.5);
    this.ui.add(float);this.tweens.add({targets:float,y:0,alpha:0,duration:900,onComplete:()=>float.destroy()});
  }
  createSoundToggle(){
    const button=this.add.container(785,42);
    const background=this.add.rectangle(0,0,44,44,0xecd19c).setStrokeStyle(3,0x65452c);
    const icon=this.add.graphics();
    const hit=this.add.rectangle(0,0,44,44,0xffffff,0).setInteractive({useHandCursor:true});
    button.add([background,icon,hit]);this.ui.add(button);this.muteButton=button;this.muteIcon=icon;this.muteBackground=background;
    this.drawSoundIcon();
    hit.on('pointerover',()=>{background.setFillStyle(0xffe8b5);button.setScale(1.04);this.showSoundTooltip();});
    hit.on('pointerout',()=>{background.setFillStyle(0xecd19c);button.setScale(1);this.soundTooltip?.destroy();this.soundTooltip=null;});
    hit.on('pointerdown',()=>{playSfx(this,'sfx_click');this.toggleAudio();});
  }
  drawSoundIcon(){
    if(!this.muteIcon)return;
    const graphics=this.muteIcon;graphics.clear();
    graphics.fillStyle(0x2a1d14).fillPoints([
      {x:-15,y:-5},{x:-8,y:-5},{x:1,y:-12},{x:1,y:12},{x:-8,y:5},{x:-15,y:5}
    ],true);
    graphics.lineStyle(2.5,0x2a1d14,1);
    if(this.muted){graphics.lineStyle(3,0x8d2f27,1);graphics.lineBetween(7,-10,18,10);}
    else{
      graphics.beginPath();graphics.arc(2,0,8,-.85,.85,false,20);graphics.strokePath();
      graphics.beginPath();graphics.arc(2,0,15,-.85,.85,false,20);graphics.strokePath();
    }
  }
  showSoundTooltip(){
    this.soundTooltip?.destroy();
    this.soundTooltip=this.add.text(785,13,'Sound on/off',{fontFamily:GAME_FONT,fontSize:'14px',fontStyle:'bold',color:'#fff4dc',backgroundColor:'#2a1d14',padding:{x:8,y:5}}).setOrigin(.5,1).setDepth(100);
    this.ui.add(this.soundTooltip);
  }
  objectiveForScreen(){
    if(this.screen<=12)return 'Objective: Leave home through the hallway';
    if(!this.progress.metRajaAbdullah)return this.screen===13||this.screen===14?'Objective: Meet Raja Abdullah at the palace':'Objective: Follow the Hulubalang to the palace';
    if(!this.progress.completed.includes('pakYong'))return 'Objective: Visit Pak Yong and complete his quiz';
    if(!this.progress.completed.includes('bunga'))return "Objective: Go to Tok Wak's Garden and earn the Bunga Melur";
    if(!this.progress.kijang)return 'Objective: Buy a Kijang at the village shop';
    if(!this.progress.completed.includes('ayutthaya'))return 'Objective: Buy a boat ticket at the harbor and sail to Ayutthaya';
    if(!this.progress.completed.includes('tribute'))return 'Objective: Meet King Narai and offer the Kijang';
    if(!this.progress.completed.includes('rescue'))return 'Objective: Play the Serunai and pass the function challenge';
    if(!this.progress.completed.includes('melurGiven'))return 'Objective: Give the Bunga Melur to Princess Saadong';
    return 'Objective: Return home';
  }
  overlay(title,sub){this.ui.add(this.add.rectangle(640,360,1280,720,0x16120e,.38));this.rounded(640,360,900,620,0xfff4dc,0x986b3f);this.text(640,100,title,34,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,151,sub,17,'#735538',{align:'center',wordWrap:{width:760}}).setOrigin(.5);}
  drawOverlayPanel(title,sub){return this.overlay(title,sub);}
  drawHomeButton(){this.homeButton();}
  drawText(x,y,s,size,color,opts){return this.text(x,y,s,size,color,opts);}
  drawItemIcon(x,y,item){let c=this.add.circle(x,y,34,item==='Kijang'?0xa97334:0x5b8b50).setStrokeStyle(3,0x65452c);this.ui.add(c);this.text(x,y,item==='Kijang'?'K':'✿',25,'#fff1d2').setOrigin(.5);}
  avatar(x,y,scale=1){let c=this.add.container(x,y);c.add(this.add.ellipse(0,48*scale,42*scale,14*scale,0x201710,.42));if(this.textures.exists('mc_idle'))c.add(this.add.image(0,0,'mc_idle').setDisplaySize(68*scale,128*scale));else c.add([this.add.circle(0,-8*scale,16*scale,0xf0c79a),this.add.rectangle(0,24*scale,32*scale,44*scale,0x8e3434)]);this.ui.add(c);return c;}
  npc(x,y,name,color=0x355276){const key=name==='Hulubalang'?'hulubalang':name==='King Narai'?'King_Narai1':null;let a;if(key&&this.textures.exists(key)){a=this.add.container(x,y);a.add(this.add.image(0,0,key).setDisplaySize(128,210));this.ui.add(a);}else a=this.avatar(x,y,1.2);this.text(x,y+78,name,16,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);return a;}
  home(){
    if(this.progress.runSubmissionPending&&!this.progress.runSubmitted)this.submitRunResult();
    this.scenery();
    const shade=this.add.graphics();
    for(let i=0;i<10;i++)shade.fillStyle(0x2a1d14,.55*(1-i/10)).fillRect(i*58,0,58,720);
    this.ui.add(shade);

    const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
    const actualScale=this.scale.displaySize.width/1280;
    const designScale=Phaser.Math.Clamp(actualScale,.55,1);
    const minReadableFont=Math.min(40,14/designScale);
    const title=this.text(42,42,'CodeMaster++',64,'#f1e6c9',{
      fontFamily:TITLE_FONT,fontStyle:'bold',stroke:'#2a1d14',strokeThickness:5,
      wordWrap:{width:540},lineSpacing:0
    }).setOrigin(0,0);
    this.fitText(title,540,82,Math.max(30,minReadableFont));
    const tagline=this.text(46,title.y+title.height+8,'Development of a Web-Based Game for Learning C++ Programming',22,'#f1e6c9',{
      fontStyle:'italic',wordWrap:{width:530},lineSpacing:2
    }).setOrigin(0,0);
    this.fitText(tagline,530,96,Math.max(17,minReadableFont));

    const cardY=tagline.y+tagline.height+34;
    const cardWidth=262,padding=16,innerWidth=cardWidth-padding*2;
    const buildCard=(centerX,heading,description,actionLabel,action,options={})=>{
      const card=this.add.container(0,0).setDepth(1);this.ui.add(card);
      const titleText=this.text(centerX,cardY+padding,heading,24,'#3b2a1a',{
        fontStyle:'bold',align:'center',wordWrap:{width:innerWidth},lineSpacing:2
      }).setOrigin(.5,0);
      this.fitText(titleText,innerWidth,54,Math.max(17,minReadableFont));card.add(titleText);
      const desc=this.text(centerX,cardY+padding+titleText.height+8,description,17,'#3b2a1a',{
        align:'center',wordWrap:{width:innerWidth},lineSpacing:3
      }).setOrigin(.5,0);
      this.fitText(desc,innerWidth,104,Math.max(16,minReadableFont));card.add(desc);
    const buttonHeight=actualScale<.8?Math.max(50,Math.min(80,48/Math.max(actualScale,.35))):50;
      const buttonY=desc.y+desc.height+14+buttonHeight/2;
      const actionButton=this.button(centerX,buttonY,innerWidth,buttonHeight,actionLabel,action,false,options.primary?0x8d2f27:0xecd19c);
      card.add(actionButton);addHomeHover(actionButton);
      let contentBottom=buttonY+buttonHeight/2;
      if(options.savedRun){
        const newGame=this.text(centerX,contentBottom+8,'New game',15,'#70482d',{fontStyle:'bold',align:'center',underline:true}).setOrigin(.5,0).setInteractive({useHandCursor:true});
        newGame.on('pointerover',()=>newGame.setColor('#8d2f27'));newGame.on('pointerout',()=>newGame.setColor('#70482d'));
        newGame.on('pointerdown',()=>{playSfx(this,'sfx_click');this.startAdventure();});card.add(newGame);contentBottom=newGame.y+newGame.height;
      }
      const cardHeight=contentBottom-cardY+padding;
      card.addAt(this.rounded(centerX,cardY+cardHeight/2,cardWidth,cardHeight,0xf1e6c9,0xe0a82e),0);
      if(reduceMotion||this.lowPower)card.setAlpha(1);else{card.setAlpha(0);card.y=12;this.tweens.add({targets:card,alpha:1,y:0,duration:250,ease:'Sine.easeOut'});}
      return {card,cardHeight};
    };
    const savedRun=hasSavedGame(this.progress);
    const first=buildCard(176,'Start Adventure',actualScale<.8?'Rescue Princess Saadong.':'Explore Kota Jelasin and help rescue Princess Saadong.',savedRun?'Continue Adventure':'Start Adventure',savedRun?()=>this.continueGame():()=>this.startAdventure(),{primary:true,savedRun});
    const second=buildCard(458,'Function Notes',actualScale<.8?'Study C++ functions.':'Review C++ functions with clear examples.','Open Notes',()=>{this.notePageIndex=0;this.show(7);});

    // Keep the established home controls in their original position and order.
    const utility=this.add.container(0,0).setDepth(2),bar=this.add.graphics();
    bar.fillStyle(0x2a1d14,.82).fillRoundedRect(24,632,826,64,18);
    bar.lineStyle(2,0xe0a82e,.8).strokeRoundedRect(24,632,826,64,18);
    utility.add(bar);this.ui.add(utility);
    const controls=[['Progress',()=>this.openProgress()],['Sound: '+(this.muted?'Off':'On'),()=>this.toggleAudio()],['Guide',()=>this.show(5)],['Profile',()=>this.show(6)],['Credits',()=>this.showAudioCredits()],['Sign out',()=>this.requestSignOut()]];
    controls.forEach(([label,action],index)=>{
      const control=this.button(90+index*138,664,130,44,label,action,false,0xecd19c);
      this.fitText(control.getAt(1),110,29,Math.max(13,12/actualScale));utility.add(control);addHomeHover(control);
    });
    if(!reduceMotion&&!this.lowPower){utility.setAlpha(0);utility.y=8;this.tweens.add({targets:utility,alpha:1,y:0,duration:250,delay:60,ease:'Sine.easeOut'});}

    const cardTop=cardY,cardBottom=cardY+Math.max(first.cardHeight,second.cardHeight);
    const zoneA={left:24,right:590,top:42,bottom:tagline.y+tagline.height};
    const zoneB={left:45,right:45+262*2+20,top:cardTop,bottom:cardBottom};
    const boardTop=zoneB.bottom+16,boardHeight=Math.min(220,616-boardTop);
    const boardRect={x:45,y:boardTop,width:544,height:Math.max(0,boardHeight)};
    const zoneC={left:boardRect.x,right:boardRect.x+boardRect.width,top:boardRect.y,bottom:boardRect.y+boardRect.height};
    const zoneD={left:24,right:850,top:632,bottom:696};
    this.homeZoneBounds={A:zoneA,B:zoneB,C:zoneC,D:zoneD};
    if(window.CODEMASTER_DEBUG){
      const zones=Object.entries(this.homeZoneBounds);
      for(let i=0;i<zones.length;i++)for(let j=i+1;j<zones.length;j++){
        const [aName,a]=zones[i],[bName,b]=zones[j];
        if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)console.assert(false,'Home layout zones overlap:',aName,bName,a,b);
      }
    }
    // The optional card is isolated and always built after the home is usable.
    if(boardRect.height>=96)this.buildHomeLeaderboardCard(boardRect);
  }
  buildHomeLeaderboardCard(rect){
    const uiCount=this.ui.list.length;
    try{return this.drawCompactHomeLeaderboard(rect.x+rect.width/2,rect.y,rect.height,rect.width);}
    catch(error){
      console.error('[leaderboard] Home card failed to render:',error);
      this.ui.list.slice(uiCount).forEach(item=>item.destroy?.());
      const fallback=this.add.container(0,0).setDepth(1);this.ui.add(fallback);
      const panel=this.rounded(rect.x+rect.width/2,rect.y+rect.height/2,rect.width,rect.height,0xf1e6c9,0xe0a82e);fallback.add(panel);
      const centerX=rect.x+rect.width/2,centerY=rect.y+rect.height/2;
      const crown=this.add.graphics().fillStyle(0xe0a82e,1).fillTriangle(rect.x+18,rect.y+27,rect.x+24,rect.y+10,rect.x+31,rect.y+27).fillTriangle(rect.x+28,rect.y+27,rect.x+37,rect.y+6,rect.x+46,rect.y+27).fillTriangle(rect.x+43,rect.y+27,rect.x+50,rect.y+10,rect.x+57,rect.y+27);fallback.add(crown);
      const heading=this.text(rect.x+68,rect.y+13,'Fastest Finishers',18,'#3b2a1a',{fontFamily:TITLE_FONT,fontStyle:'bold'}).setOrigin(0,0);fallback.add(heading);
      const label=this.text(centerX,centerY-12,'Leaderboard offline · -- : --',15,'#594a3b',{fontStyle:'bold',align:'center'}).setOrigin(.5);fallback.add(label);
      const more=this.button(centerX,centerY+36,126,40,'See more',()=>this.openLeaderboard(),false,0xecd19c);fallback.add(more);addHomeHover(more);
      return fallback;
    }
  }
  drawHomeLeaderboard(centerX,top,height,width=544){
    if(this.scale.displaySize.width/1280<.8||height<170)return this.drawCompactHomeLeaderboard(centerX,top,height,width);
    const left=centerX-width/2,right=left+width;
    this.homeLeaderboardTween?.remove();
    this.homeLeaderboardTween=null;
    const card=this.add.container(0,0).setDepth(1);this.ui.add(card);
    const background=this.rounded(centerX,top+height/2,width,height,0xf1e6c9,0xe0a82e);card.addAt(background,0);
    const crown=this.add.graphics();
    crown.fillStyle(0xe0a82e,1).fillTriangle(left+14,top+24,left+20,top+7,left+27,top+24).fillTriangle(left+24,top+24,left+33,top+3,left+42,top+24).fillTriangle(left+39,top+24,left+46,top+8,left+52,top+24);
    crown.fillStyle(0xb47e26,1).fillRect(left+15,top+25,38,4);card.add(crown);
    const heading=this.text(left+61,top+10,'Fastest Finishers',18,'#3b2a1a',{fontFamily:TITLE_FONT,fontStyle:'bold'}).setOrigin(0,0);this.fitText(heading,width-170,23,14);card.add(heading);
    const allTimeBg=this.add.rectangle(right-43,top+20,62,24,0xead6ac).setStrokeStyle(1,0xb89558);card.add(allTimeBg);
    const allTime=this.text(right-43,top+13,'All time',12,'#765134',{fontStyle:'bold',align:'center'}).setOrigin(.5,0);card.add(allTime);
    const rows=[];const compact=height<122,cellGap=7,cellWidth=(width-28-cellGap*2)/3,cellTop=top+(compact?31:39),cellHeight=compact?36:63;
    for(let index=0;index<3;index++){
      const cellLeft=left+10+index*(cellWidth+cellGap),cellCenter=cellLeft+cellWidth/2;
      const shell=this.add.rectangle(cellCenter,cellTop+cellHeight/2,cellWidth,cellHeight,0xd9c8a8,.62).setStrokeStyle(1,0xc8b58f,.8);card.add(shell);
      const plate=this.add.rectangle(cellCenter,cellTop+cellHeight/2,cellWidth,cellHeight,0xf4e5bf).setStrokeStyle(1,0xd5bd87).setVisible(false);card.add(plate);
      const name=this.text(cellCenter,cellTop+12,'',14,'#3b2a1a',{fontStyle:'bold',align:'center'}).setOrigin(.5,0).setVisible(false);card.add(name);
      const time=this.text(cellCenter,cellTop+36,'',13,'#2a1d14',{fontStyle:'bold',align:'center',fontFamily:GAME_FONT}).setOrigin(.5,0).setVisible(false);card.add(time);
      rows.push({shell,plate,name,time,cellLeft,cellWidth,cellTop});
    }
    const stateMessage=this.text(centerX,compact?top+49:top+height-39,'',compact?10:12,'#594a3b',{fontStyle:'bold',align:'center',wordWrap:{width:width-28}}).setOrigin(.5).setVisible(false);card.add(stateMessage);
    const footerY=top+height-27;
    const best=this.text(left+12,footerY,'Fastest completion first',13,'#594a3b',{fontStyle:'bold',wordWrap:{width:width-220}}).setOrigin(0,.5);this.fitText(best,width-220,20,11);card.add(best);
    const view=this.button(right-97,footerY,174,30,'View full leaderboard',()=>this.openLeaderboard(),false,0xecd19c,true);this.fitText(view.getAt(1),160,23,12);card.add(view);addHomeHover(view);
    let shimmer=null;
    let currentState='loading';
    const setMiddleState=(state,error=null,rpcName='get_leaderboard')=>{
      currentState=state;
      const showing=state==='rows';
      rows.forEach(row=>{row.shell.setVisible(state==='loading');const placeholder=state==='empty';row.plate.setVisible(showing||(placeholder&&!compact));row.name.setVisible(showing||(placeholder&&!compact));row.time.setVisible(showing);if(placeholder){row.plate.setFillStyle(0xf7edda).setStrokeStyle(1,0xd5bd87).setSize(row.cellWidth,compact?cellHeight:30).setPosition(row.cellLeft+row.cellWidth/2,row.cellTop+(compact?cellHeight/2:15));row.name.setText('?').setOrigin(.5,0).setPosition(row.cellLeft+row.cellWidth/2,row.cellTop+5);row.time.setVisible(false);}});
      heading.setText('Fastest Finishers');
      allTime.setText('All time');
      allTimeBg.setFillStyle(0xead6ac).setStrokeStyle(1,0xb89558);
      stateMessage.setVisible(state==='error'||state==='empty');
      if(state==='empty'){
        stateMessage.setPosition(centerX,compact?top+49:top+height-39).setText('No finishers yet. Be the first!');
        stateMessage.setColor('#594a3b');
        this.fitText(stateMessage,width-28,compact?16:20,10);
      }else if(state==='error'){
        const info=leaderboardErrorInfo(error);
        stateMessage.setPosition(centerX,compact?top+49:top+height-54);
        const detail=window.CODEMASTER_DEBUG
          ? `${rpcName} · HTTP ${info.status??'—'} · ${info.code||'no code'} · ${info.message.slice(0,72)}`
          : info.friendly;
        stateMessage.setText(detail||'Please try again later.');
        stateMessage.setColor(info.friendly?'#594a3b':'#765134');
        this.fitText(stateMessage,width-28,compact?20:27,9);
        logLeaderboardError(rpcName,error);
      }
      if(state==='loading'){
        shimmer?.remove();
        shimmer=(!reduceMotion&&!this.lowPower)?this.tweens.add({targets:rows.map(row=>row.shell),alpha:.3,duration:720,yoyo:true,repeat:-1,ease:'Sine.easeInOut'}):null;
        this.homeLeaderboardTween=shimmer;
      }else{
        shimmer?.remove();shimmer=null;this.homeLeaderboardTween=null;
      }
    };
    let requestId=0;
    const valid=id=>id===requestId&&this.screen===3&&card.active&&card.scene===this&&best.active&&rows.every(row=>row.active);
    const showBoard=entries=>{
      rows.forEach((row,index)=>{
        const entry=entries[index]||null;row.entry=entry;
        row.plate.setSize(row.cellWidth,cellHeight).setPosition(row.cellLeft+row.cellWidth/2,row.cellTop+cellHeight/2).setFillStyle(0xf7edda).setStrokeStyle(1,0xd5bd87);
        const displayName=entry?String(entry.out_name||'Player'):'';row.name.setText(displayName).setVisible(!!entry);while(entry&&row.name.width>row.cellWidth-20&&row.name.text.length>5)row.name.setText(row.name.text.slice(0,-2)+'…');
        this.fitText(row.name,row.cellWidth-20,19,10);
        row.name.setOrigin(.5,0).setPosition(row.cellLeft+row.cellWidth/2,row.cellTop+12);
        const seconds=Math.max(0,Math.floor(Number(entry?.out_seconds)||0));row.time.setText(entry?`${Math.floor(seconds/60)} min ${seconds%60} s`:'').setVisible(!!entry).setOrigin(.5,0).setPosition(row.cellLeft+row.cellWidth/2,row.cellTop+36);
        this.fitText(row.time,row.cellWidth-20,18,10);
      });
      setMiddleState('rows');
    };
    const load=async(force=false)=>{
      const id=++requestId;
      setMiddleState('loading');
      const withTimeout=(promise,label)=>new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(new Error(`${label} timed out after 8 seconds.`)),8000);
        Promise.resolve(promise).then(value=>{clearTimeout(timeout);resolve(value);},error=>{clearTimeout(timeout);reject(error);});
      });
      try{
        if(window.CODEMASTER_DEBUG&&new URLSearchParams(location.search).get('boardfail')==='1')throw new Error('Forced leaderboard failure (?boardfail=1).');
        const boardResult=await withTimeout(fetchLeaderboardTop(3,'all',{refresh:force}),'get_leaderboard');
        if(!valid(id))return;
        if(boardResult.error)throw boardResult.error;
        logLeaderboardResult('get_leaderboard',boardResult);
        const entries=Array.isArray(boardResult.data)?boardResult.data.slice().sort((a,b)=>Number(a.out_seconds)-Number(b.out_seconds)||String(a.out_finished_at||'').localeCompare(String(b.out_finished_at||''))):[];
        if(entries.length)showBoard(entries);else setMiddleState('empty');
      }catch(error){
        if(!valid(id))return;
        setMiddleState('error',error,'get_leaderboard');
      }finally{
        if(valid(id)&&rows.every(row=>row.active)&&best.active){
          if(rows[0].shell.visible)setMiddleState('error');
        }
      }
    };
    allTimeBg.setInteractive({useHandCursor:true}).on('pointerdown',()=>{if(currentState==='error'&&this.screen===3&&card.active)load(true);});
    if(!reduceMotion&&!this.lowPower){card.setAlpha(0);card.y=8;this.tweens.add({targets:card,alpha:1,y:0,duration:250,delay:90,ease:'Sine.easeOut'});}
    load(false);
    return card;
  }
  drawAllPlayersHomeLeaderboard(centerX,top,height,width=544){
    const left=centerX-width/2,right=left+width,card=this.add.container(0,0).setDepth(1);this.ui.add(card);
    card.addAt(this.rounded(centerX,top+height/2,width,height,0xf1e6c9,0xe0a82e),0);
    const crown=this.add.graphics();crown.fillStyle(0xe0a82e,1).fillTriangle(left+13,top+23,left+19,top+8,left+26,top+23).fillTriangle(left+24,top+23,left+32,top+4,left+40,top+23).fillTriangle(left+38,top+23,left+45,top+9,left+51,top+23).fillStyle(0xb47e26,1).fillRect(left+14,top+24,38,4);card.add(crown);
    const title=this.text(left+60,top+8,'All Players',18,'#3b2a1a',{fontFamily:TITLE_FONT,fontStyle:'bold'}).setOrigin(0,0);this.fitText(title,width-150,24,13);card.add(title);
    const sortLabel=this.text(right-12,top+12,'Fastest first',12,'#765134',{fontStyle:'bold',align:'right'}).setOrigin(1,0);this.fitText(sortLabel,110,18,10);card.add(sortLabel);
    const footerY=top+height-18,bodyTop=top+34,bodyBottom=footerY-18,bodyHeight=Math.max(36,bodyBottom-bodyTop);
    const list=this.add.container(0,0);card.add(list);
    const maskGraphics=this.make.graphics({x:0,y:0,add:false});maskGraphics.fillStyle(0xffffff).fillRect(left+8,bodyTop,width-16,bodyHeight);list.setMask(maskGraphics.createGeometryMask());
    let entries=[],scrollY=0,requestId=0,state='loading';
    const message=this.text(centerX,bodyTop+bodyHeight/2,'Loading players…',14,'#594a3b',{fontStyle:'bold',align:'center'}).setOrigin(.5);card.add(message);
    const retry=this.button(centerX,bodyTop+bodyHeight/2+22,116,34,'Try again',()=>load(true),false,0xecd19c,true).setVisible(false);card.add(retry);addHomeHover(retry);
    const view=this.button(right-82,footerY,154,28,'View full leaderboard',()=>this.openLeaderboard(),false,0xecd19c,true);this.fitText(view.getAt(1),140,21,10);card.add(view);addHomeHover(view);
    const valid=id=>id===requestId&&this.screen===3&&card.active&&card.scene===this;
    const clearList=()=>list.removeAll(true);
    const scrollTo=value=>{const rowHeight=22,contentHeight=entries.length*rowHeight;scrollY=Phaser.Math.Clamp(value,0,Math.max(0,contentHeight-bodyHeight));list.y=-scrollY;};
    const setRows=()=>{
      clearList();const rowHeight=22;
      entries.forEach((entry,index)=>{
        const y=bodyTop+index*rowHeight,rank=Number(entry.out_rank)||index+1;
        if(index%2===0)list.add(this.add.rectangle(centerX,y+rowHeight/2,width-20,rowHeight-1,0xfff8e9,.55));
        const rankText=this.text(left+18,y+3,`#${rank}`,13,'#765134',{fontStyle:'bold'}).setOrigin(0,0);list.add(rankText);
        const name=this.text(left+58,y+2,String(entry.out_name||'Player'),14,'#3b2a1a',{fontStyle:'bold'}).setOrigin(0,0);this.fitText(name,width*.44,18,10);list.add(name);
        const seconds=Math.max(0,Math.floor(Number(entry.out_seconds)||0)),duration=`${Math.floor(seconds/60)} min ${seconds%60} s`;
        const time=this.text(right-16,y+2,duration,14,'#2a1d14',{fontStyle:'bold',align:'right'}).setOrigin(1,0);this.fitText(time,width*.34,18,10);list.add(time);
        const divider=this.add.rectangle(centerX,y+rowHeight-1,width-20,1,0xcdb88d,.5);list.add(divider);
      });
      message.setVisible(false);retry.setVisible(false);scrollTo(scrollY);
    };
    const setError=error=>{
      clearList();scrollY=0;message.setPosition(centerX,bodyTop+bodyHeight/2-13).setText('Could not load all players').setVisible(true);this.fitText(message,width-28,20,11);
      retry.setPosition(centerX,bodyTop+bodyHeight/2+22).setVisible(true);
      if(window.CODEMASTER_DEBUG)logLeaderboardError('get_leaderboard',error);
    };
    const cleanupScroll=()=>{if(!this.homeLeaderboardScrollHandlers)return;this.input.off('wheel',this.homeLeaderboardScrollHandlers.wheel);this.input.off('pointerdown',this.homeLeaderboardScrollHandlers.down);this.input.off('pointermove',this.homeLeaderboardScrollHandlers.move);this.input.off('pointerup',this.homeLeaderboardScrollHandlers.up);this.homeLeaderboardScrollHandlers=null;};
    cleanupScroll();
    const insideList=pointer=>pointer.x>=left+8&&pointer.x<=right-8&&pointer.y>=bodyTop&&pointer.y<=bodyBottom;
    let dragging=false,lastY=0;
    const handlers={
      wheel:(pointer,_objects,_dx,dy)=>{if(this.screen===3&&card.active&&insideList(pointer))scrollTo(scrollY+dy);},
      down:pointer=>{if(this.screen===3&&card.active&&insideList(pointer)){dragging=true;lastY=pointer.y;}},
      move:pointer=>{if(dragging&&pointer.isDown){scrollTo(scrollY+(lastY-pointer.y));lastY=pointer.y;}},
      up:()=>{dragging=false;}
    };
    this.homeLeaderboardScrollHandlers=handlers;this.input.on('wheel',handlers.wheel);this.input.on('pointerdown',handlers.down);this.input.on('pointermove',handlers.move);this.input.on('pointerup',handlers.up);
    card.once('destroy',()=>{cleanupScroll();maskGraphics.destroy();});
    const load=async(force=false)=>{
      const id=++requestId;state='loading';message.setText('Loading players…').setPosition(centerX,bodyTop+bodyHeight/2).setVisible(true);retry.setVisible(false);clearList();
      try{
        const result=await fetchLeaderboardTop(100,'all',{refresh:force});if(!valid(id))return;if(result.error)throw result.error;
        entries=Array.isArray(result.data)?result.data.slice().sort((a,b)=>Number(a.out_seconds)-Number(b.out_seconds)||String(a.out_finished_at||'').localeCompare(String(b.out_finished_at||''))):[];
        state=entries.length?'rows':'empty';
        if(state==='rows')setRows();else{message.setText('No finishers yet. Be the first!').setPosition(centerX,bodyTop+bodyHeight/2).setVisible(true);}
      }catch(error){if(!valid(id))return;state='error';setError(error);}
    };
    if(!reduceMotion&&!this.lowPower){card.setAlpha(0);card.y=8;this.tweens.add({targets:card,alpha:1,y:0,duration:250,delay:90,ease:'Sine.easeOut'});}
    load(false);return card;
  }
  drawCompactHomeLeaderboard(centerX,top,height,width){
    const left=centerX-width/2,right=left+width,scale=this.scale.displaySize.width/1280;
    this.homeLeaderboardTween?.remove();this.homeLeaderboardTween=null;
    const card=this.add.container(0,0).setDepth(1);this.ui.add(card);
    card.addAt(this.rounded(centerX,top+height/2,width,height,0xf1e6c9,0xe0a82e),0);
    const crown=this.add.graphics();
    crown.fillStyle(0xe0a82e,1).fillTriangle(left+14,top+24,left+20,top+7,left+27,top+24).fillTriangle(left+24,top+24,left+33,top+3,left+42,top+24).fillTriangle(left+39,top+24,left+46,top+8,left+52,top+24).fillStyle(0xb47e26,1).fillRect(left+15,top+25,38,4);card.add(crown);
    const heading=this.text(left+61,top+10,'Fastest Finishers',18,'#3b2a1a',{fontFamily:TITLE_FONT,fontStyle:'bold'}).setOrigin(0,0);this.fitText(heading,width-150,25,14);card.add(heading);
    const allTimeBg=this.add.rectangle(right-45,top+20,70,26,0xead6ac).setStrokeStyle(1,0xb89558);card.add(allTimeBg);
    const allTime=this.text(right-45,top+13,'All time',12,'#765134',{fontStyle:'bold',align:'center'}).setOrigin(.5,0);this.fitText(allTime,60,19,10);card.add(allTime);
    const footerY=top+height-27;
    const view=this.button(right-63,footerY,110,34,'See more',()=>this.openLeaderboard(),false,0xecd19c,true);this.fitText(view.getAt(1),94,24,Math.max(12,13/scale));card.add(view);addHomeHover(view);
    let state='loading',requestId=0,shimmer=null;
    const bodyTop=top+40,bodyBottom=footerY-22,bodyHeight=Math.max(48,bodyBottom-bodyTop);
    const columns=[];
    for(let i=0;i<3;i++){
      const colWidth=(width-34)/3,x=left+12+i*(colWidth+5),cx=x+colWidth/2;
      const shell=this.add.rectangle(cx,bodyTop+bodyHeight/2,colWidth,Math.min(56,bodyHeight),0xd9c8a8,.58).setStrokeStyle(1,0xc8b58f,.8);card.add(shell);
      const name=this.text(cx,bodyTop+8,'',14,'#3b2a1a',{fontStyle:'bold',align:'center'}).setOrigin(.5,0).setVisible(false);card.add(name);
      const time=this.text(cx,bodyTop+31,'',13,'#2a1d14',{fontStyle:'bold',align:'center'}).setOrigin(.5,0).setVisible(false);card.add(time);
      const pedestal=this.add.ellipse(cx,bodyTop+21,34,12,0xe5d2ad).setStrokeStyle(1,0xb89558).setVisible(false);card.add(pedestal);
      const question=this.text(cx,bodyTop+4,'?',20,'#9b7136',{fontStyle:'bold',align:'center'}).setOrigin(.5,0).setVisible(false);card.add(question);
      const rank=this.text(x+8,bodyTop+6,`#${i+1}`,12,'#765134',{fontStyle:'bold'}).setVisible(false);card.add(rank);
      const you=this.text(cx,bodyTop+bodyHeight-6,'YOU',10,'#8d2f27',{fontStyle:'bold',align:'center'}).setOrigin(.5,1).setVisible(false);card.add(you);
      columns.push({x,colWidth,cx,shell,name,time,pedestal,question,rank,you});
    }
    const message=this.text(centerX,bodyTop+bodyHeight/2,'',15,'#594a3b',{fontStyle:'bold',align:'center',wordWrap:{width:width-40}}).setOrigin(.5).setVisible(false);card.add(message);
    const warning=this.add.graphics().setVisible(false);card.add(warning);
    const detail=this.text(centerX,bodyTop+bodyHeight/2+22,'',10,'#765134',{align:'center',wordWrap:{width:width-36}}).setOrigin(.5).setVisible(false);card.add(detail);
    const tight=height<205;
    const actionHeight=Math.min(scale<.8?40/Math.max(scale,.35):40,Math.max(40,height-148));
    const offlineIcon=this.add.graphics().setVisible(false);card.add(offlineIcon);
    const formatTime=value=>{const seconds=Math.max(0,Math.floor(Number(value)||0));return `${Math.floor(seconds/60)} min ${seconds%60} s`;};
    const setState=(next,error=null,rpc='get_leaderboard')=>{
      state=next;message.setVisible(false);detail.setVisible(false);warning.setVisible(false);offlineIcon.setVisible(false);
      columns.forEach(col=>{col.shell.setVisible(next==='loading'||next==='offline');col.name.setVisible(false);col.time.setVisible(false);col.pedestal.setVisible(false);col.question.setVisible(false);col.rank.setVisible(false);col.you.setVisible(false);});
      shimmer?.remove();shimmer=null;this.homeLeaderboardTween=null;
      if(next==='loading'){
        if(!reduceMotion&&!this.lowPower){shimmer=this.tweens.add({targets:columns.map(col=>col.shell),alpha:.3,duration:720,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});this.homeLeaderboardTween=shimmer;}
      }else if(next==='rows'){
        columns.forEach((col,index)=>{const entry=entries[index];col.shell.setVisible(true).setFillStyle(entry?0xf7edda:0xd9c8a8).setStrokeStyle(1,entry?0xd5bd87:0xc8b58f);if(!entry){col.pedestal.setVisible(true);col.question.setVisible(true);return;}col.rank.setVisible(true);let name=String(entry.out_name||'Player');col.name.setText(name).setVisible(true);while(col.name.width>col.colWidth-18&&name.length>5){name=`${name.slice(0,-2)}…`;col.name.setText(name);}this.fitText(col.name,col.colWidth-18,19,9);col.time.setText(formatTime(entry.out_seconds)).setVisible(true);this.fitText(col.time,col.colWidth-18,18,9);if(entry.out_is_me){col.shell.setStrokeStyle(2,0x8d2f27);col.you.setVisible(true);}});
      }else if(next==='empty'){
        columns.forEach(col=>{col.shell.setVisible(false);col.pedestal.setVisible(true);col.question.setVisible(true);});
        message.setText('No finishers yet. Be the first champion!').setPosition(centerX,bodyTop+bodyHeight-18).setVisible(true);this.fitText(message,width-34,21,10);
      }else if(next==='offline'){
        columns.forEach(col=>{col.shell.setVisible(true).setFillStyle(0xe8dfca).setStrokeStyle(1,0xc8b58f);col.name.setText('—').setVisible(true);col.time.setText('-- : --').setVisible(true);this.fitText(col.time,col.colWidth-12,18,10);col.shell.setInteractive({useHandCursor:true}).setDataEnabled().setData('tooltip','Leaderboard offline');});
        offlineIcon.clear().setVisible(true).fillStyle(0x765134,1).fillCircle(centerX-50,bodyTop+bodyHeight/2,8).lineStyle(2,0xf1e6c9,1).strokeCircle(centerX-50,bodyTop+bodyHeight/2,8).lineBetween(centerX-54,bodyTop+bodyHeight/2,centerX-46,bodyTop+bodyHeight/2);
        message.setText('Leaderboard offline').setPosition(centerX+14,bodyTop+bodyHeight/2).setVisible(true);this.fitText(message,width-100,22,10);columns.forEach(col=>{col.shell.setInteractive({useHandCursor:true});col.shell.removeAllListeners?.('pointerover');col.shell.on('pointerover',()=>this.showToast('Leaderboard offline'));});
        if(window.CODEMASTER_DEBUG)logLeaderboardError(rpc,error);
      }
    };
    let entries=[];
    const valid=id=>id===requestId&&this.screen===3&&card.active&&card.scene===this;
    const withTimeout=(promise,label)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error(`${label} timed out after 8 seconds.`)),8000);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});
    const load=async(force=false)=>{
      const id=++requestId;if(!entries.length)setState('loading');
      let failure=null;
      for(let attempt=0;attempt<3;attempt++){
        if(attempt)await new Promise(resolve=>setTimeout(resolve,attempt===1?1000:3000));
        if(!valid(id))return;
        try{
          if(window.CODEMASTER_DEBUG&&new URLSearchParams(location.search).get('boardfail')==='1')throw new Error('Forced leaderboard failure (?boardfail=1).');
          const result=await withTimeout(fetchLeaderboardTop(3,'all',{refresh:force||attempt>0}),'get_leaderboard');if(!valid(id))return;if(result.error)throw result.error;
          entries=Array.isArray(result.data)?result.data.slice().sort((a,b)=>Number(a.out_seconds)-Number(b.out_seconds)||String(a.out_finished_at||'').localeCompare(String(b.out_finished_at||''))):[];
          if(entries.length)cacheLeaderboardTop(entries);setState(entries.length?'rows':'empty');return;
        }catch(error){failure=error;}
      }
      if(!valid(id))return;
      if(!entries.length)setState('offline',failure,'get_leaderboard');
    };
    const cached=readCachedLeaderboardTop();
    if(cached?.rows?.length){entries=cached.rows.slice(0,3);setState('rows');}
    if(!reduceMotion&&!this.lowPower){card.setAlpha(0);card.y=8;this.tweens.add({targets:card,alpha:1,y:0,duration:250,delay:90,ease:'Sine.easeOut'});}
    load(false);return card;
  }
  fitText(textObj,maxWidth,maxHeight,minFontPx){
    const startingSize=Number.parseFloat(textObj.style?.fontSize)||20;
    const floor=Math.max(1,minFontPx||1);
    for(let size=startingSize;size>floor;size-=1){
      textObj.setFontSize(size);
      if(textObj.width<=maxWidth&&textObj.height<=maxHeight)break;
    }
    if(textObj.width>maxWidth||textObj.height>maxHeight)textObj.setFontSize(floor);
    return textObj;
  }
  showAudioCredits(){
    const panel=openPanel(this,{title:'Audio credits',subtitle:'Modular programming and functions · Sound files used in CodeMaster++.',closeLabel:'← Home',onClose:()=>this.show(3,false)});
    const list=element('div','cm-credit-list');
    AUDIO_FILES.filter(track=>track.title).forEach(track=>{
      const row=element('article','cm-credit-row');
      row.append(element('strong','',track.title),element('span','',track.file.split('/').pop()));list.append(row);
    });
    panel.body.append(list);
  }
  scenery(){if(this.hasSceneBackground)return;let g=this.add.graphics();g.fillStyle(0x365d4e).fillRect(0,0,1280,720);g.fillStyle(0x73904e).fillCircle(100,600,160).fillCircle(1180,170,185);g.fillStyle(0x274b43).fillRect(0,0,1280,95);this.ui.add(g);}
  modal(title,sub){this.overlay(title,sub);}
  auth(signup){
    // Native fixed overlay keeps fields legible regardless of Phaser's canvas scaling.
    this.scenery();
    const overlay=document.createElement('div');
    overlay.className='auth-overlay';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-label',signup?'Create your CodeMaster account':'Log in to CodeMaster');
    overlay.innerHTML=`
      <section class="auth-panel ${signup?'auth-signup':'auth-login'}">
        <button class="auth-back" type="button">← Back</button>
        <div class="auth-brand">
          <span class="auth-brand-mark">◆</span>
          <h1>CodeMaster++</h1>
          <p>Development of a Web-Based Game for Learning C++ Programming</p>
          <img class="auth-photocard" src="assets/photocard-optimized.png" alt="CodeMaster++ player photocard" width="427" height="640" loading="lazy" draggable="false">
          <span class="auth-brand-caption">Learn C++ through an adventure</span>
        </div>
        <div class="auth-content">
          <div class="auth-ornament" aria-hidden="true">◆</div>
          <h2>${signup?'Create your account':'Welcome back'}</h2>
          <p class="auth-subtitle">${signup?'Save your journey and return anytime.':'Log in to continue your saved journey.'}</p>
          <div class="auth-tabs" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected="${!signup}" class="${!signup?'is-active':''}" data-tab="login">Log in</button>
            <button type="button" role="tab" aria-selected="${signup}" class="${signup?'is-active':''}" data-tab="signup">Create account</button>
          </div>
          <form class="auth-form" method="post" novalidate>
            ${signup?`<div class="auth-field-group" data-group="username"><label for="auth-name">Username</label><input id="auth-name" name="username" type="text" autocomplete="nickname" required minlength="2" maxlength="24" aria-describedby="auth-name-error"><span class="auth-error" id="auth-name-error" role="alert"></span></div>`:''}
            <div class="auth-field-group" data-group="email"><label for="auth-email">Email</label><input id="auth-email" name="email" type="email" inputmode="email" autocapitalize="none" autocomplete="email" required aria-describedby="auth-email-error"><span class="auth-error" id="auth-email-error" role="alert"></span></div>
            <div class="auth-field-group" data-group="password"><label for="auth-password">Password</label><div class="auth-password-wrap"><input id="auth-password" name="password" type="password" autocomplete="${signup?'new-password':'current-password'}" required aria-describedby="auth-password-error${signup?' auth-strength-hint':''}"><button class="auth-eye" type="button" aria-label="Show password" aria-pressed="false">Show</button></div><span class="auth-error" id="auth-password-error" role="alert"></span>${signup?'<div class="auth-strength" aria-hidden="true"><span></span></div><p class="auth-strength-hint" id="auth-strength-hint">At least 8 characters</p>':''}</div>
            ${signup?`<div class="auth-field-group" data-group="confirm"><label for="auth-confirm">Confirm password</label><div class="auth-password-wrap"><input id="auth-confirm" name="confirmPassword" type="password" autocomplete="new-password" required aria-describedby="auth-confirm-error"><button class="auth-eye" type="button" aria-label="Show confirm password" aria-pressed="false">Show</button></div><span class="auth-error" id="auth-confirm-error" role="alert"></span></div>`:''}
            ${!signup?'<button class="auth-forgot" type="button">Forgot password?</button>':''}
            <button class="auth-submit" type="submit"><span class="auth-spinner" aria-hidden="true"></span><span class="auth-submit-label">${signup?'Create account':'Log in'}</span></button>
            <div class="auth-validation-summary" role="status" aria-live="polite"></div>
            <div class="auth-status" role="status" aria-live="polite"></div>
          </form>
        </div>
      </section>`;
    getOverlayRoot().append(overlay);
    // Keep keyboard events from activating Phaser shortcuts while typing in the form.
    overlay.addEventListener('keydown',event=>event.stopPropagation(),true);
    overlay.addEventListener('keyup',event=>event.stopPropagation(),true);
    overlay.addEventListener('keypress',event=>event.stopPropagation(),true);
    const panel=overlay.querySelector('.auth-panel'),form=overlay.querySelector('form');
    const email=form.elements.email,password=form.elements.password;
    const username=signup?form.elements.username:null,confirmPassword=signup?form.elements.confirmPassword:null;
    const status=overlay.querySelector('.auth-status'),summary=overlay.querySelector('.auth-validation-summary');
    const submit=overlay.querySelector('.auth-submit'),submitLabel=overlay.querySelector('.auth-submit-label');
    const setError=(name,message)=>{
      const group=overlay.querySelector(`[data-group="${name}"]`);if(!group)return;
      const field=group.querySelector('input'),error=group.querySelector('.auth-error');
      if(message)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid');
      error.textContent=message||'';group.classList.toggle('has-error',!!message);
    };
    const checkField=name=>{
      const field=form.elements[name];if(!field)return true;
      const raw=field.value,value=(name==='username'||name==='email')?raw.trim():raw;let message='';
      if(name==='username'){
        if(!value)message='Enter a username.';
        else if(value.length<2||value.length>24)message='Username must be 2–24 characters.';
        else if(!/^[A-Za-z0-9 ._-]+$/.test(value))message='Use letters, numbers, spaces, dots, underscores or hyphens.';
      }
      if(name==='email'){
        if(!value)message='Enter your email address.';
        else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))message='Enter a valid email address.';
      }
      if(name==='password'){
        if(!raw)message=signup?'Use a password with at least 8 characters.':'Enter your password.';
        else if(signup&&raw.length<8)message='Use a password with at least 8 characters.';
      }
      if(name==='confirmPassword'&&(!raw||raw!==password.value))message='Passwords do not match.';
      const groupName=name==='confirmPassword'?'confirm':name;
      setError(groupName,message);return !message;
    };
    const updateSummary=()=>{
      const invalid=!!overlay.querySelector('.auth-field-group input[aria-invalid="true"]');
      summary.textContent=invalid?'Please check the highlighted fields.':'';
      summary.classList.toggle('is-error',invalid);
    };
    const validate=()=>{
      const names=signup?['username','email','password','confirmPassword']:['email','password'];
      const valid=names.map(checkField).every(Boolean);updateSummary();return valid;
    };
    overlay.querySelector('[data-tab="login"]').addEventListener('click',()=>{if(signup)this.show(2);});
    overlay.querySelector('[data-tab="signup"]').addEventListener('click',()=>{if(!signup)this.show(1);});
    overlay.querySelector('.auth-back').addEventListener('click',()=>window.codeMasterExitToLanding?.());
    overlay.querySelectorAll('.auth-eye').forEach(button=>button.addEventListener('click',()=>{
      const input=button.parentElement.querySelector('input'),visible=input.type==='password';input.type=visible?'text':'password';
      button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',`${visible?'Hide':'Show'} ${input.id==='auth-confirm'?'confirm password':'password'}`);button.textContent=visible?'Hide':'Show';input.focus();
    }));
    overlay.querySelectorAll('.auth-field-group input').forEach(input=>{
      const edited=()=>{
        const errorGroup=input.name==='confirmPassword'?'confirm':input.name;
        setError(errorGroup,'');
        // A changed password can invalidate the confirmation even before it blurs.
        if(signup&&input.name==='password'&&confirmPassword.value)checkField('confirmPassword');
        updateSummary();
      };
      input.addEventListener('input',edited);
      input.addEventListener('change',edited);
      input.addEventListener('blur',()=>{checkField(input.name);updateSummary();});
    });
    if(signup){
      password.addEventListener('input',()=>{
        const value=password.value,score=(value.length>=8?1:0)+(/[A-Za-z]/.test(value)&&/\d/.test(value)?1:0)+(/[^A-Za-z0-9]/.test(value)?1:0);
        const meter=overlay.querySelector('.auth-strength');meter.dataset.level=value?score<2?'weak':score<3?'okay':'strong':'';
      });
    }
    overlay.querySelector('.auth-forgot')?.addEventListener('click',async()=>{
      if(!email.value.trim()||email.validity.typeMismatch){setError('email',email.value.trim()?'Enter a valid email address.':'Enter your email address first.');email.focus();return;}
      setError('email','');status.classList.remove('is-error','is-success');status.textContent='Sending reset link...';
      try{const sent=await resetPassword(email.value.trim());status.classList.toggle('is-success',sent);status.classList.toggle('is-error',!sent);status.textContent=sent?'If an account exists for that email, a reset link has been sent.':'Password reset is unavailable right now.';}
      catch(error){status.classList.add('is-error');status.textContent=error.message||'Password reset is unavailable right now.';}
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();status.classList.remove('is-error','is-success');status.textContent='';
      // Read current DOM values here so browser autofill is captured even without input events.
      const usernameValue=signup?username.value.trim():'';
      const emailValue=email.value.trim();
      const passwordValue=password.value;
      const confirmValue=signup?confirmPassword.value:'';
      if(window.CODEMASTER_DEBUG){
        console.log('Auth submit fields:',{names:Array.from(form.elements).filter(field=>field.name).map(field=>field.name),lengths:{username:usernameValue.length,email:emailValue.length,password:passwordValue.length,confirmPassword:confirmValue.length}});
      }
      if(!validate()){overlay.querySelector('[aria-invalid="true"]')?.focus();return;}
      submit.disabled=true;panel.classList.add('is-loading');submitLabel.textContent='Connecting to your account...';status.textContent='Connecting to your account...';
      try{
        const name=usernameValue;
        if(signup)await signUp(emailValue,passwordValue,name);else await signIn(emailValue,passwordValue);
        this.currentAccountUser=await currentUser();
        if(!this.currentAccountUser){status.classList.add('is-success');status.textContent='Account created. Confirm your email, then log in to continue.';return;}
        localStorage.setItem('codemasterAuthReturning','yes');
        const cloudProgress=await loadProgress();this.progress={...defaults(),...cloudProgress,username:signup?name:(cloudProgress.username||name||'Adventurer'),email:emailValue};
        if(localStorage.getItem('codemasterMuted')===null){this.muted=!!this.progress.muted;this.sound.mute=this.muted;}
        if(!Array.isArray(this.progress.inventory))this.progress.inventory=[];
        if(!this.progress.inventory.includes('Serunai'))this.progress.inventory.unshift('Serunai');
        normalizeInventory(this.progress);
        await saveProgress(this.progress);this.show(3);
      }catch(error){status.classList.add('is-error');status.textContent=authErrorMessage(error);}
      finally{if(overlay.isConnected){submit.disabled=false;panel.classList.remove('is-loading');submitLabel.textContent=signup?'Create account':'Log in';}}
    });
    // Avoid opening the mobile keyboard automatically; desktop keyboard users can start immediately.
    if(!matchMedia('(pointer: coarse)').matches)requestAnimationFrame(()=>overlay.querySelector('input')?.focus({preventScroll:true}));
    this.domForm={node:overlay,destroy:()=>overlay.remove()};
    window.codeMasterShowAuth=()=>{if(!document.querySelector('.auth-overlay'))this.show(2,false);};
  }
  drawProfile(){drawProfile(this);}
  drawProgress(){drawProgress(this);}
  drawGuide(){drawGuide(this);}
  showScreen(n){this.show(n);}
  async changeProfileField(field){let v=window.prompt('Enter new '+field,field==='password'?'':this.progress[field]||'');if(v===null||!v.trim())return;try{if(field==='password')await updateAccount({password:v});else if(field==='email'){await updateAccount({email:v.trim()});this.progress.email=v.trim();}else{await updateAccount({data:{full_name:v.trim()}});this.progress.username=v.trim();}this.save();this.show(6,false);this.message('Profile updated',field==='email'?'Check your inbox if Supabase requires email confirmation.':'Your profile change was saved.');}catch(error){if(field==='username'){this.progress.username=v.trim();this.save();this.show(6,false);this.message('Profile updated','Your username is saved with game progress.');return;}this.message('Could not update '+field,error.message||'Try again after signing in.');}}
  deleteAccount(){
    const dialog=openModal(this,{title:'Delete your account?',message:'This permanently deletes your account, your game progress and your leaderboard entries. This cannot be undone.',icon:'warning',cancelLabel:'Cancel',confirmLabel:'Yes, delete my account',destructive:true,inputLabel:REQUIRE_TYPED_DELETE?'Type DELETE to confirm':'',requireText:REQUIRE_TYPED_DELETE?'DELETE':'',busyLabel:'Deleting...',errorText:'We could not delete your account. Please try again.',onConfirm:async({close})=>{
      await deleteCurrentAccount();
      close();window.location.replace(window.location.pathname+'?accountDeleted=1');
    }});
    if(dialog.input)dialog.input.name='accountDeletionConfirmation';
  }
  toggleAudio(){this.muted=!this.muted;this.progress.muted=this.muted;localStorage.setItem('codemasterMuted',String(this.muted));this.sound.mute=this.muted;setSceneMuted(this,this.muted);this.save();this.drawSoundIcon();if(!this.muted)audioForScreen(this,this.screen);if(this.screen===3)this.show(3,false);}
  requestSignOut(){
    let modal=null;
    const performSignOut=async()=>{this.stopSerunai({fade:150,reason:'sign out'});stopAllExcept(this,[]);this.signingOut=true;try{await signOut();}catch(error){this.signingOut=false;throw error;}this.stopRunHeartbeatLoop();if(this.cloudSaveRetryTimer){clearTimeout(this.cloudSaveRetryTimer);this.cloudSaveRetryTimer=null;}clearLeaderboardCache();window.location.replace(window.location.pathname);};
    const waitForSave=promise=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Progress save timed out.')),6000);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});
    modal=openModal(this,{title:'Sign out?',message:'Your progress is saved to your account. You can log back in at any time.',icon:'exit',cancelLabel:'Stay signed in',confirmLabel:'Sign out',destructive:true,busyLabel:'Saving your progress...',errorText:'We could not sign you out. Please try again.',maxWidth:480,extraActions:[{id:'retry-save',label:'Try again',hidden:true,onClick:()=>{modal.confirm.textContent='Sign out';modal.confirm.click();}}],onConfirm:async({setMessage,submittedLabel})=>{
      if(submittedLabel==='Sign out anyway'){await performSignOut();return;}
      try{
        const saveLatest=async()=>{if(this.pendingSavePromise)await this.pendingSavePromise.catch(()=>null);if(!modal.root.isConnected)return null;return this.save(true);};
        const result=await waitForSave(saveLatest());
        if(!modal.root.isConnected)return;
        if(!result||result.savedToCloud!==true||result.sessionExpired)throw new Error('Latest progress was not saved to the account.');
      }catch(error){if(!modal.root.isConnected)return;if(window.CODEMASTER_DEBUG)console.warn('Sign-out save failed:',error);setMessage('We could not save your latest progress. Sign out anyway?');modal.root.querySelector('[data-modal-action="retry-save"]').hidden=false;return {keepOpen:true,confirmLabel:'Sign out anyway'};}
      await performSignOut();
    }});
  }
  sceneryForWorld(kind){
    if(this.hasSceneBackground)return;let g=this.add.graphics();if(kind==='room'){g.fillStyle(0x593e30).fillRect(0,0,1280,160);g.fillStyle(0x9f7047).fillRect(0,160,1280,560);for(let y=200;y<720;y+=70)g.lineStyle(2,0x7b5338,.7).lineBetween(0,y,1280,y);g.fillStyle(0xead2a7).fillRect(210,330,230,130);g.fillStyle(0x4a2926).fillRect(1080,310,130,315);}
    else if(kind==='castle'){g.fillStyle(0x765840).fillRect(0,0,1280,720);for(let i=0;i<8;i++){let x=80+i*160;g.fillStyle(i%2?0xb88649:0x9a4d3b).fillRect(x,130,85,590);g.fillStyle(0xe0c07c).fillTriangle(x-8,130,x+42,50,x+93,130);}}
    else if(kind==='water'){g.fillStyle(0x367d91).fillRect(0,0,1280,720);g.fillStyle(0xd2b580).fillRect(1000,0,280,720);for(let y=100;y<710;y+=75)g.lineStyle(2,0x6db0b3,.8).lineBetween(0,y,970,y);}
    else{g.fillStyle(0x78a85b).fillRect(0,0,1280,720);g.fillStyle(0xd0b77d).fillRoundedRect(0,500,1280,115,45);for(let i=0;i<8;i++){let x=70+i*165;g.fillStyle(0x2e6740).fillCircle(x,170+(i%2)*60,55);g.fillStyle(0x715037).fillRect(x-8,215+(i%2)*60,16,85);}}
    this.ui.add(g);
  }
  beginMove(sx,sy,tx,ty,label,next){this.actor=this.avatar(sx,sy,1.1);this.move={x:tx,y:ty,label,next};this.hint=this.text(640,655,'Move with arrow keys or WASD',19,'#fff8e9',{fontStyle:'bold',backgroundColor:'#1d2935',padding:{x:14,y:8}}).setOrigin(.5);this.eButton=this.button(tx,Phaser.Math.Clamp(ty-48,48,670),48,40,'E',()=>this.handleInteractKey(),true);this.eButton.setVisible(false);this.createTouchPad();}
  doorMarker(x,y,label){
    // Soft light sits behind the doorway and remains part of this screen's UI container.
    const glow=this.add.ellipse(x,y-52,150,180,0xffd36b,.28).setBlendMode(Phaser.BlendModes.ADD);
    this.ui.add(glow);
    if(!this.lowPower)this.tweens.add({targets:glow,alpha:{from:.15,to:.5},scale:{from:.95,to:1.12},duration:900,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    const frame=this.add.graphics();
    frame.fillStyle(0x382319,1).fillRoundedRect(x-40,y-108,80,108,{tl:34,tr:34,bl:0,br:0});
    frame.lineStyle(4,0xe0a82e,1).strokeRoundedRect(x-40,y-108,80,108,{tl:34,tr:34,bl:0,br:0});
    frame.fillStyle(0x805034,1).fillRoundedRect(x-32,y-100,64,100,{tl:28,tr:28,bl:0,br:0});
    frame.lineStyle(2,0xd8b06a,.95).lineBetween(x,y-96,x,y-4);
    frame.fillStyle(0xe0a82e,1).fillCircle(x-8,y-50,3).fillCircle(x+8,y-50,3);
    this.ui.add(frame);
    const arrow=this.add.text(x,y-129,'▼',{fontFamily:GAME_FONT,fontSize:'22px',fontStyle:'bold',color:'#e0a82e',stroke:'#2a1d14',strokeThickness:4}).setOrigin(.5);
    this.ui.add(arrow);
    if(!this.lowPower)this.tweens.add({targets:arrow,y:y-118,duration:500,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    this.text(x,y+22,label,15,'#fff4d8',{fontStyle:'bold',align:'center',backgroundColor:'#302019',padding:{x:9,y:5}}).setOrigin(.5);
  }
  createTouchPad(){
    this.touchDirections={};
    const touchDevice=!!this.sys.game.device.input.touch||Number(navigator.maxTouchPoints)>0;
    this.eInteractButton=this.button(1150,590,110,58,'E / Interact',()=>this.handleInteractKey(),true);
    this.eInteractButton.setVisible(false);
    const pad=this.add.container(110,575).setDepth(30);this.ui.add(pad);
    pad.setVisible(touchDevice);
    const directions=[
      {name:'↑',x:0,y:-50,dx:0,dy:-1},{name:'↓',x:0,y:50,dx:0,dy:1},
      {name:'←',x:-50,y:0,dx:-1,dy:0},{name:'→',x:50,y:0,dx:1,dy:0}
    ];
    directions.forEach(({name,x,y,dx,dy})=>{
      const circle=this.add.circle(x,y,24,0x142433,.78).setStrokeStyle(3,0xe0c981,.95).setInteractive({useHandCursor:true});
      const label=this.add.text(x,y,name,{fontFamily:GAME_FONT,fontSize:'27px',fontStyle:'bold',color:'#fff3d3'}).setOrigin(.5);
      circle.on('pointerdown',pointer=>{pointer.event?.stopPropagation?.();if(this.isGameInputBlocked())return;this.touchDirections[pointer.id]={x:dx,y:dy};circle.setFillStyle(0x8c6535,.95);});
      const release=pointer=>{if(pointer)delete this.touchDirections[pointer.id];else this.touchDirections={};circle.setFillStyle(0x142433,.78);};
      circle.on('pointerup',release);circle.on('pointerout',release);
      pad.add([circle,label]);
    });
  }
  // Interact only when the player is close to the selected destination.
  handleInteractKey(){if(!this.isGameInputBlocked()&&this.move&&this.actor&&Phaser.Math.Distance.Between(this.actor.x,this.actor.y,this.move.x,this.move.y)<115)this.interact();}
  interact(){if(!this.move)return;const action=this.move.next;if(typeof action==='function')action();else if(Number.isInteger(action))this.show(action);}

  complete(k){
    if(!this.progress.completed.includes(k))this.progress.completed.push(k);
    this.progress.lifetimeCompleted||=[];if(!this.progress.lifetimeCompleted.includes(k))this.progress.lifetimeCompleted.push(k);
    const badge={room:['First Steps','Start the story and leave home.'],pakYong:['Function Adept','Answer all ten questions about C++ functions in Pak Yong’s quiz.'],bunga:['Explorer','Explore Tok Wak’s garden and pass her quiz.'],rescue:['Rescuer','Rescue Princess Saadong from King Narai.']}[k];
    if(badge){this.progress.badges||=[];const legacyBadge=['P','o','i','n','t','e','r',' ','A','d','e','p','t'].join('');const alreadyEarned=this.progress.badges.includes(badge[0])||(k==='pakYong'&&this.progress.badges.includes(legacyBadge));if(!alreadyEarned){this.progress.badges.push(badge[0]);playSfx(this,'sfx_coin');this.time.delayedCall(250,()=>this.showBadgePopup(badge[0],badge[1]));}}
    this.save();
  }
  showBadgePopup(name,reason){
    const popup=this.add.container(0,0).setDepth(500);this.ui.add(popup);
    popup.add(this.add.rectangle(640,360,1280,720,0x101820,.58).setInteractive());
    const card=this.add.graphics();card.fillStyle(0xfff4dc,1).lineStyle(4,0xc59a52,1).fillRoundedRect(340,225,600,270,22).strokeRoundedRect(340,225,600,270,22);popup.add(card);
    popup.add(this.add.text(640,275,'BADGE EARNED',{fontFamily:GAME_FONT,fontSize:'17px',fontStyle:'bold',letterSpacing:2,color:'#9b7136'}).setOrigin(.5));
    popup.add(this.add.text(640,325,`★ ${name}`,{fontFamily:GAME_FONT,fontSize:'31px',fontStyle:'bold',color:'#43291f',align:'center'}).setOrigin(.5));
    popup.add(this.add.text(640,375,reason,{fontFamily:GAME_FONT,fontSize:'19px',color:'#4b2d22',align:'center',wordWrap:{width:500},lineSpacing:5}).setOrigin(.5));
    popup.add(this.add.text(640,445,'This badge has been added to your profile.',{fontFamily:GAME_FONT,fontSize:'15px',color:'#765334',align:'center'}).setOrigin(.5));
    this.tweens.add({targets:popup,alpha:0,delay:3500,duration:450,onComplete:()=>popup.destroy()});
  }
  world(screenTitle,kind){this.sceneryForWorld(kind);this.hud();this.text(640,95,screenTitle,28,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);}
  room(){this.world('A quiet morning at home','room');const skipReminder=!!this.skipRoomReminderOnce;this.skipRoomReminderOnce=false;const returning=!!this.progress.metRajaAbdullah&&this.progress.completed.includes('room')&&!skipReminder;this.complete('room');if(returning){this.message('Mission reminder','Go rescue Princess Saadong. Visit the palace and follow the map to continue your adventure.',16);return;}this.startDialogue([['You','Welcome! Begin your journey to save Princess Saadong.'],['You','Use the arrow keys to walk through the hallway at the bottom, then press E.']],()=>{this.doorMarker(640,625,'Hallway exit');this.beginMove(520,470,640,625,'leave through the hallway',13);});}
  dialogueScreen(kind,npcName,npcColor,lines,next,npcKey=null,playerScale=1.1,playerY=470){
    this.sceneryForWorld(kind);this.hud();if(npcKey&&this.textures.exists(npcKey)){const portrait=this.add.image(900,390,npcKey).setDisplaySize(150,260);this.ui.add(portrait);}else this.npc(880,390,npcName,npcColor);this.avatar(400,playerY,playerScale);this.startDialogue(lines,()=>this.show(next));
  }
  villageDialogue(){this.sceneryForWorld('village');this.hud();this.startDialogue([['Hulubalang','Good day, sir. Raja Abdullah would like to meet you. Please follow me to the palace.']],()=>this.show(14));}
  palaceDialogue(){
    // The throne room already shows Raja Abdullah seated; avoid duplicate character PNG overlays.
    this.sceneryForWorld('castle');this.hud();
    this.startDialogue([['Raja Abdullah','King Narai has taken Princess Saadong. First, earn coins by completing Pak Yong’s quiz.'],['Raja Abdullah','Then visit Tok Wak’s Garden and answer her questions to obtain the Bunga Melur.'],['Raja Abdullah','Use your coins to buy a Kijang at the village shop.'],['Raja Abdullah','Sail from the harbor to Ayutthaya and offer the Kijang to King Narai as tribute.'],['Raja Abdullah','Sound the Serunai to rescue Princess Saadong, then give her the Bunga Melur.'],['Raja Abdullah','Take these 50 coins. You can spend 5 coins to reveal a hint during any quiz.']],()=>{this.progress.metRajaAbdullah=true;this.complete('metRajaAbdullah');if(!this.giveRajaGift())this.show(15);});
  }
  mission(){
    this.scenery();
    const panel=openPanel(this,{title:'Main Mission',subtitle:'Follow the quest steps from Raja Abdullah.',closeLabel:'← Back to previous place',onClose:()=>this.returnFromMission()});
    panel.root.classList.add('cm-mission-overlay');
    const steps=[
      ['Find Pak Yong','Visit Pak Yong at his house and pass his quiz to earn coins.','pakYong'],
      ["Go to Tok Wak's Garden","Answer Tok Wak's questions to obtain the Bunga Melur.",'bunga'],
      ['Buy a Kijang','Spend your coins at the village shop to buy a Kijang.','kijang'],
      ['Travel to Ayutthaya','Buy a boat ticket and sail from the harbor.','ayutthaya'],
      ['Meet King Narai','Speak with King Narai and offer the Kijang as tribute.','tribute'],
      ['Rescue Princess Saadong','Defeat King Narai by sounding the Serunai.','rescue'],
      ['Give Princess Saadong the Bunga Melur','Present the Bunga Melur to the princess to complete your journey.','melurGiven']
    ];
    const isDone=key=>this.progress.completed.includes(key)||(key==='kijang'&&this.progress.kijang)||(key==='tribute'&&this.progress.kijangGifted)||(key==='melurGiven'&&this.progress.melurGiven);
    const completedCount=steps.filter(([, ,key])=>isDone(key)).length;
    const header=panel.panel.querySelector('.cm-panel__header');
    const progressRow=element('div','cm-mission-header-progress');
    progressRow.append(element('strong','cm-mission-count',`${completedCount} / ${steps.length} completed`));
    const progressBar=element('div','cm-mission-segments');progressBar.setAttribute('role','progressbar');progressBar.setAttribute('aria-label','Main mission progress');progressBar.setAttribute('aria-valuemin','0');progressBar.setAttribute('aria-valuemax',String(steps.length));progressBar.setAttribute('aria-valuenow',String(completedCount));
    steps.forEach((_,index)=>progressBar.append(element('span',index<completedCount?'is-filled':'')));
    progressRow.append(progressBar);header.append(progressRow);
    const currentIndex=steps.findIndex(([, ,key])=>!isDone(key));
    const list=element('div','cm-mission-list');
    steps.forEach(([title,description,key],index)=>{
      const complete=isDone(key),current=!complete&&index===currentIndex;
      const row=element('article',`cm-mission-step${complete?' is-complete':current?' is-current':' is-upcoming'}`);
      const node=element('span','cm-mission-node',complete?'✓':current?String(index+1):'');
      if(!complete&&!current)node.append(iconSvg('lock'));
      const copy=element('div','cm-mission-copy');
      const heading=element('div','cm-mission-copy__heading');heading.append(element('h2','',title));
      heading.append(element('span',`cm-mission-status${complete?' is-complete':current?' is-current':' is-locked'}`,complete?'Completed':current?'Current objective':'Locked'));
      copy.append(heading,element('p','',description));
      row.append(node,copy);list.append(row);
    });
    panel.body.append(list);
  }
  // Peta Jembal menggunakan peta ilustrasi dan penanda lokasi yang boleh dipilih untuk berjalan.
  map(){
    this.sceneryForWorld('village');this.hud();
    this.rounded(165,82,310,70,0xf2dfb8,0x8d6034);
    this.text(165,82,'Kota Jelasin',27,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);
    this.beginMove(520,300,-1000,-1000,'',()=>{});
    const locations=[
      {x:286,y:385,label:'Home',target:12},
      {x:705,y:140,label:'Istana',target:15},
      {x:490,y:590,label:'Pak Yong house',target:17,done:'pakYong'},
      {x:664,y:375,label:'Shop',target:19},
      {x:1110,y:355,label:'Tok Wak Garden',target:21,done:'bunga'},
      {x:105,y:455,label:'Harbor',target:22}
    ];
    this.mapLocations=locations.map(location=>({...location,marker:null,enter:()=>{
      if(location.target===21&&!this.progress.completed.includes('pakYong'))return this.message('Tok Wak is not ready yet',"Complete Pak Yong's quiz first, then visit Tok Wak's Garden.",16);
      if(location.done&&this.progress.completed.includes(location.done)){
        if(location.done==='pakYong')return this.message('Pak Yong','You have completed this quiz. Choose another place on the map.');
        return this.message('Tok Wak','Bunga Melur is already in your inventory. Choose another place on the map.');
      }
      if(location.target===17||location.target===21)return this.quizIntroduction(location.target);
      this.show(location.target);
    }}));
    this.mapLocations.forEach(location=>{
      const marker=this.text(location.x,location.y,location.label,19,'#43291f',{fontStyle:'bold',align:'center',backgroundColor:'#f2dfb8',padding:{x:10,y:5}}).setOrigin(.5).setInteractive({useHandCursor:true});
      location.marker=marker;
      marker.on('pointerdown',()=>this.selectMapLocation(location.x,location.y,location.label,location.enter));
    });
    this.addClickCoinLauncher();
  }
  addClickCoinLauncher(){
    const home=this.hudLayout?.home;if(!home)return;
    const width=250,height=64,gap=10,x=home.x+home.width-width/2,y=Math.max(home.y+home.height,this.hudLayout.progress.y+this.hudLayout.progress.height,this.hudLayout.mission.y+this.hudLayout.mission.height)+gap+height/2;
    const card=this.add.container(x,y).setDepth(20),glow=this.add.graphics().fillStyle(0xe0a82e,.35).fillRoundedRect(-width/2-4,-height/2-4,width+8,height+8,15),bg=this.add.graphics();
    const draw=(fill,border)=>bg.clear().fillStyle(fill,1).lineStyle(2,border,1).fillRoundedRect(-width/2,-height/2,width,height,12).strokeRoundedRect(-width/2,-height/2,width,height,12);
    draw(0xf1e6c9,0xe0a82e);
    const coin=this.add.graphics();coin.fillStyle(0xe0a82e,1).fillCircle(-104,-12,10).lineStyle(2,0x765134,1).strokeCircle(-104,-12,10).lineStyle(1,0xfff4dc,1).strokeCircle(-104,-12,6);
    const title=this.add.text(-86,-22,'Click the Coin',{fontFamily:TITLE_FONT,fontSize:'16px',fontStyle:'bold',color:'#3b2a1a'}).setOrigin(0,.5);
    const caption=this.add.text(-104,12,'Earn coins for hints',{fontFamily:GAME_FONT,fontSize:'14px',color:'#594a3b'}).setOrigin(0,.5);
    this.fitText(title,180,22,13);this.fitText(caption,205,20,12);
    const need=this.add.graphics();
    if((Number(this.progress.coins)||0)<5){need.fillStyle(0x8d2f27,1).fillCircle(111,-22,5);if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)this.tweens.add({targets:need,alpha:{from:.45,to:1},duration:650,yoyo:true,repeat:-1});}
    glow.setAlpha(0);const hit=this.add.rectangle(0,0,width,height,0xffffff,0).setInteractive({useHandCursor:true});card.add([glow,bg,coin,title,caption,need,hit]);this.ui.add(card);this.clickCoinLauncher=card;
    hit.on('pointerover',()=>{draw(0xfff4dc,0xd49a20);glow.setAlpha(.65);card.setScale(1.025);});hit.on('pointerout',()=>{draw(0xf1e6c9,0xe0a82e);glow.setAlpha(0);card.setScale(1);});hit.on('pointerdown',()=>{card.setScale(.97);playSfx(this,'sfx_click');openClickTheCoin(this);});hit.on('pointerup',()=>card.setScale(1.025));
    if(window.CODEMASTER_DEBUG){const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,rect={left:x-width/2,right:x+width/2,top:y-height/2,bottom:y+height/2},toBox=b=>({left:b.x,right:b.x+b.width,top:b.y,bottom:b.y+b.height});const others=[this.hudLayout.objective,this.hudLayout.mute,{x:165-155,y:82-35,width:310,height:70},...(this.mapLocations||[]).map(item=>item.marker?.getBounds?.()).filter(Boolean),...(this.actor?[this.actor.getBounds()]:[])].map(toBox);const fullscreen=document.querySelector('#fullscreen-toggle'),canvas=this.game?.canvas,fullRect=fullscreen?.getBoundingClientRect(),canvasRect=canvas?.getBoundingClientRect();if(fullRect&&canvasRect?.width&&canvasRect?.height)others.push({left:(fullRect.left-canvasRect.left)*1280/canvasRect.width,right:(fullRect.right-canvasRect.left)*1280/canvasRect.width,top:(fullRect.top-canvasRect.top)*720/canvasRect.height,bottom:(fullRect.bottom-canvasRect.top)*720/canvasRect.height});for(const other of others){const overlap=overlaps(rect,other);console.assert(!overlap,'[Click the Coin] launcher must not overlap map content',rect,other);if(overlap)console.warn('[Click the Coin] launcher overlaps map content',rect,other);}}
  }
  // Arahkan watak ke penanda yang dipilih; tekan E apabila sudah sampai.
  selectMapLocation(x,y,label,next){this.move={x,y,label,next};this.hint?.setText('E KEY  →  Walk to '+label+' and press E');this.eButton?.setVisible(false);}
  // Open the character's own scene first, then show their quiz introduction there.
  quizIntroduction(stage){this.quizIntroStage=stage;this.show(stage,false);}
  // Use the standard dialogue panel on the outside-house or garden scene, never on the map.
  quizDialogue(stage){
    const pakYong=stage===17;
    const speaker=pakYong?'Pak Yong':'Tok Wak';
    const line=pakYong
      ? 'Welcome! Answer all ten questions about functions correctly, and I will reward you with 100 coins. Are you ready?'
      : 'Welcome, traveler. Answer all five questions about functions correctly, and I will reward you with 75 coins and Bunga Melur. Are you ready?';
    this.hud();
    // Pak Yong's new house artwork already contains both characters; do not draw duplicate sprites.
    // Both character artworks are part of the custom Pak Yong and Tok Wak backgrounds.
    if(!this.textures.exists(pakYong?'pakyong_house':'tokwak_gardens')){this.avatar(400,390,1.4);this.npc(900,385,speaker);}
    this.button(365,42,190,42,'← Back to Kota Jelasin',()=>{this.quizIntroStage=null;this.show(16,false);});
    this.startDialogue([[speaker,line]],()=>{this.quizIntroStage=null;this.show(stage,false);});
  }
  mapHouses(){if(this.hasSceneBackground)return;let g=this.add.graphics();for(let i=0;i<6;i++){let x=240+(i%3)*280,y=190+Math.floor(i/3)*280;g.fillStyle(0x946343).fillRect(x,y,120,75);g.fillStyle(0x5a3b2b).fillTriangle(x-10,y,x+60,y-48,x+130,y);g.fillStyle(0x235a36).fillCircle(x-30,y+94,25);}this.ui.add(g);}
  npc(x,y,label,color=0x355276){const key=label==='Hulubalang'?'hulubalang':label==='King Narai'?'King_Narai1':label==='Raja Abdullah'?'sultan_abdullah':label==='Pak Yong'?'pakyong':label==='Tok Wak'?'tokwak':null;let a;if(key&&this.textures.exists(key)){a=this.add.container(x,y);a.add(this.add.image(0,0,key).setDisplaySize(120,200));this.ui.add(a);}else a=this.avatar(x,y,1.1);this.text(x,y+80,label,16,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);return a;}
  quiz(stage) { if(stage===21&&!this.progress.completed.includes('pakYong'))return this.message('Tok Wak is not ready yet',"Complete Pak Yong's quiz first, then visit Tok Wak's Garden.",16);return quiz.call(this, stage); }
  answer(stage, choice, correct) { return answer.call(this, stage, choice, correct); }
  // Hantar keputusan gagal ke popup kuiz yang berada dalam modul soalan.
  showQuizRetryPopup(stage, score, total) { return showQuizRetryPopup(this, stage, score, total); }
  // Game over selepas tiga retry; pemain kembali ke bilik dengan tiga nyawa baharu.
  gameOver(){this.hud();this.rounded(640,360,650,410,0x5a211f,0xd09e56);this.text(640,230,'GAME OVER',42,'#fff0d5',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,300,'You used all three lives. Start again from home.',20,'#fff0d5',{align:'center',wordWrap:{width:520}}).setOrigin(.5);const startFromHome=()=>this.startAdventure();this.button(640,410,260,52,'Start from home',startFromHome);this.confirmAction=startFromHome;}
  shopOutside(){this.world('Village Shop','village');this.mapHouses();this.beginMove(280,550,760,430,'enter the shop',20);}
  // Kedai menawarkan Kijang 135 mata atau laluan ke Tok Wak untuk tambah 50 mata.
  shopInside(){
    this.sceneryForWorld('room');this.hud();
    if(!this.progress.completed.includes('bunga')&&!this.progress.kijang){
      this.startDialogue([['Seller','I am saving the Kijang for travellers who are ready. Come back once you have the Bunga Melur.']],()=>this.show(16,false),true);
      return;
    }
    // Show the Seller's response on its own shop view so it never overlaps the purchase card.
    if(this.shopInsufficientCoins){
      this.startDialogue([['Seller','You do not have enough coins for the Kijang. Please leave and earn more from Pak Yong or Tok Wak.']],()=>{
        this.shopInsufficientCoins=false;
        this.show(16,false);
      },true);
      return;
    }
    this.rounded(850,325,440,280,0xfff8eb,0x68452e);
    if(this.textures.exists('kijang'))this.ui.add(this.add.image(715,285,'kijang').setDisplaySize(68,68));else this.drawItemIcon(715,285,'Kijang');
    this.text(885,225,'Kijang',25,'#38271d',{fontFamily:'Arial, Helvetica, sans-serif',fontStyle:'bold'}).setOrigin(.5);
    this.text(885,267,`Price: ${KIJANG_PRICE} coins · You have ${this.progress.coins}`,18,'#38271d',{fontFamily:'Arial, Helvetica, sans-serif',align:'center',wordWrap:{width:360}}).setOrigin(.5);
    // Keep the purchase option available so the Seller can explain when funds are short.
    this.button(885,350,280,46,this.progress.kijang?'Return to Kota Jelasin map':`Buy Kijang · ${KIJANG_PRICE} coins`,()=>this.buyKijang());
    this.button(885,410,280,42,'Back to Kota Jelasin',()=>this.show(16));
  }
  drawItemIcon(x,y,item){let c=this.add.circle(x,y,35,item==='Kijang'?0xa97334:0x5b8b50).setStrokeStyle(3,0x65452c);this.ui.add(c);this.text(x,y,item==='Kijang'?'K':'✿',26,'#fff1d2').setOrigin(.5);}
  // Buy the Kijang only after Tok Wak has awarded Bunga Melur.
  buyKijang(){if(this.progress.kijang){this.show(16);return;}if(!this.progress.completed.includes('bunga')){this.shopInsufficientCoins=false;this.show(20,false);return;}if(this.progress.coins<KIJANG_PRICE){this.shopInsufficientCoins=true;this.show(20,false);return;}playSfx(this,'sfx_buy');this.progress.coins-=KIJANG_PRICE;this.progress.kijang=true;if(!this.progress.inventory.includes('Kijang'))this.progress.inventory.push('Kijang');this.complete('kijang');this.save();this.message('Kijang purchased!',`You bought a Kijang for ${KIJANG_PRICE} coins. It has been added to your inventory.`);}
  // Tiket 15 mata diperlukan sebelum kapal membawa pemain ke Harbor Ayutthaya.
  harbor(){this.sceneryForWorld('water');this.hud();this.button(390,42,190,42,'← Back to Kota Jelasin',()=>this.show(16));this.text(640,130,'Kota Jelasin Harbor',30,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,555,`Coins: ${this.progress.coins}`,18,'#fff1d2',{align:'center'}).setOrigin(.5);this.button(640,620,300,48,this.progress.ticketPurchased?'Board the boat':`Buy boat ticket · ${TICKET_PRICE} coins`,()=>this.buyBoatTicket());if(!this.progress.kijang&&!this.harborKijangHintShown){this.harborKijangHintShown=true;this.startDialogue([['Harbor Keeper','You will need a Kijang to offer as tribute before you sail.']],()=>{});}}
  // Tiket dibayar sekali; pembelian menukar scene ke latar Harbor Ayutthaya.
  buyBoatTicket(){if(this.progress.ticketPurchased){this.show(23);return;}if(!this.progress.kijang||!this.progress.inventory.includes('Kijang')){this.message('Kijang required','You will need a Kijang to offer as tribute before you sail.');return;}if(this.progress.coins<TICKET_PRICE){this.message('Not enough coins',`You need ${TICKET_PRICE} coins for the boat ticket.`);return;}playSfx(this,'sfx_buy');this.progress.coins-=TICKET_PRICE;this.progress.ticketPurchased=true;if(!this.progress.inventory.includes('Boat Ticket'))this.progress.inventory.push('Boat Ticket');this.complete('ticket');this.save();this.show(23); }
  boat(x,y){let g=this.add.graphics();g.fillStyle(0x67452d).fillTriangle(x-145,y+45,x+145,y+45,x+90,y+100);g.fillStyle(0xe2d4ae).fillTriangle(x-25,y-80,x-20,y+35,x+70,y+35);g.fillStyle(0x73503c).fillRect(x-10,y-100,12,145);this.ui.add(g);}
  // Peta Ayutthaya dipaparkan seketika selepas kapal berlepas, kemudian tiba di pelabuhan.
  islands(){if(!this.progress.ticketPurchased){this.show(22);this.message('Ticket required','Buy the 15-coin ticket before boarding the boat.');return;}if(!this.progress.completed.includes('ayutthaya'))this.complete('ayutthaya');this.hud();this.rounded(160,82,300,70,0xf2dfb8,0x8d6034);this.text(160,82,'Ayutthaya',27,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(175,235,'Harbor',19,'#43291f',{fontStyle:'bold',align:'center',backgroundColor:'#f2dfb8',padding:{x:10,y:5}}).setOrigin(.5);this.text(850,300,'Prasat Nakhon Luang',18,'#43291f',{fontStyle:'bold',align:'center',backgroundColor:'#f2dfb8',padding:{x:10,y:5}}).setOrigin(.5);this.avatar(95,235,.8);this.mapArrivalTimer=this.time.delayedCall(1800,()=>this.show(24,false));}
  // Dock seterusnya dikunci jika pemain belum membeli tiket kapal.
  dock(){if(!this.progress.ticketPurchased){this.show(22);this.message('Ticket required','Buy the 15-point ticket before travelling.');return;}this.sceneryForWorld('water');this.hud();this.text(640,130,'Harbor Ayutthaya',30,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.avatar(230,430,.9);this.button(480,620,260,48,'← Return to Jelasin',()=>this.show(22));this.button(800,620,260,48,'Go to Siam Palace →',()=>this.show(25));}
  capital(){this.sceneryForWorld('castle');this.hud();this.text(640,140,'Capital of Siam',31,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.button(480,620,260,48,'← Return to Harbor',()=>this.show(24));this.button(800,620,260,48,'Enter the palace →',()=>{const required=['Kijang','Serunai'];const missing=required.filter(item=>!this.progress.inventory.includes(item));if(missing.length)this.message('The castle gate is sealed','Bring these items to King Narai: '+missing.join(', '));else this.show(26);});}
  king(){const required=['Kijang','Serunai'];const missing=required.filter(item=>!this.progress.inventory.includes(item));if(missing.length)return this.message('King Narai is waiting','Bring the Kijang and Serunai to King Narai. Missing: '+missing.join(', '));this.hud();this.startDialogue([['You','I have come to ask for Princess Saadong’s release.'],['King Narai','I will consider it if you prove your skill and bring me a tribute.'],['You','I offer this Kijang as tribute. Please release Princess Saadong.'],['King Narai','I accept the Kijang. Now sound the Serunai and prove your C++ function skills.']],()=>{this.progress.kijangGifted=true;this.progress.kijangGiven=true;this.complete('tribute');this.complete('king');this.show(27);});}
  kingFaints(){
    // Hentikan lagu apabila Raja Narai rebah dan beri Cucuk Sanggul secara automatik.
    this.stopSerunai();
    if(!this.progress.inventory.includes('Cucuk Sanggul'))this.progress.inventory.push('Cucuk Sanggul');
    this.complete('cucuk');this.save();
    this.hud();this.homeButton();

    // Tunjukkan popup pengesahan; pergerakan bermula selepas pemain menekan OK.
    this.dialogOpen=false;
    const popup=this.add.container(0,0);
    popup.add(this.add.rectangle(640,360,1280,720,0x111820,.48).setInteractive());
    popup.add(this.add.graphics().fillStyle(0xfff4dc,1).fillRoundedRect(315,180,650,375,22).lineStyle(4,0x8d6034,1).strokeRoundedRect(315,180,650,375,22));
    popup.add(this.add.text(640,225,'King Narai has fainted!',{fontFamily:GAME_FONT,fontSize:'29px',fontStyle:'bold',color:'#43291f',align:'center'}).setOrigin(.5));
    // Place King Narai's illustration above the reward text as requested.
    if(this.textures.exists('King_Naraidie'))popup.add(this.add.image(640,290,'King_Naraidie').setDisplaySize(190,74));
    popup.add(this.add.text(640,365,'You have obtained the Cucuk Sanggul!',{fontFamily:GAME_FONT,fontSize:'20px',fontStyle:'bold',color:'#38271d',align:'center',wordWrap:{width:500}}).setOrigin(.5));
    if(this.textures.exists('cucuk_sanggul'))popup.add(this.add.image(850,365,'cucuk_sanggul').setDisplaySize(32,56));
    const ok=this.add.container(640,500);
    const okRect=this.add.rectangle(0,0,150,44,0xe6c98f).setStrokeStyle(3,0x65452c).setInteractive({useHandCursor:true});
    const okText=this.add.text(0,0,'OK',{fontFamily:'Arial, Helvetica, sans-serif',fontSize:'18px',fontStyle:'bold',color:'#38271d'}).setOrigin(.5);
    const confirmFaint=()=>{
      this.confirmAction=null;
      popup.destroy();this.dialogOpen=false;
      this.doorMarker(1110,300,"Princess Saadong's room");
      this.beginMove(420,540,1110,300,'enter the princess room',()=>this.show(30));
      this.move.far='Walk to the glowing door';
      // Match the player's size more closely to the guards already drawn in this throne room.
      this.actor.setScale(.75);
    };
    this.confirmAction=confirmFaint;
    okRect.on('pointerdown',()=>{playSfx(this,'sfx_click');confirmFaint();});
    ok.add([okRect,okText]);popup.add(ok);this.ui.add(popup);
  }
  collectCucuk(){this.hud();this.homeButton();this.text(640,130,'Find the Cucuk Sanggul and reach the door',25,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);const item=this.add.image(760,390,'cucuk_sanggul').setDisplaySize(92,200).setInteractive({useHandCursor:true});this.ui.add(item);item.on('pointerdown',()=>this.pickCucuk());this.text(760,510,'Press E or click to pick up',15,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);this.beginMove(340,540,760,390,'pick up the Cucuk Sanggul',()=>this.pickCucuk());}
  pickCucuk(){if(!this.progress.inventory.includes('Cucuk Sanggul'))this.progress.inventory.push('Cucuk Sanggul');this.save();this.doorMarker(1080,330,"Princess Saadong's room");this.move={x:1080,y:330,label:'enter the princess room',far:'Walk to the glowing door',next:()=>this.show(30)};this.hint.setText('Walk to the glowing door');this.eButton.setVisible(false);}
  princess(){this.hud();this.homeButton();if(this.progress.melurGiven){this.show(31,false);return;}if(!this.progress.inventory.includes('Cucuk Sanggul'))return this.message('You need the Cucuk Sanggul','Return to the room and collect the item first.');if(!this.progress.inventory.includes('Bunga Melur'))return this.message('Bunga Melur needed','Bring the Bunga Melur from Tok Wak to Princess Saadong.');this.startDialogue([['Princess Saadong','Thank you for rescuing me!']],()=>{this.complete('rescue');this.startDialogue([['You','Princess Saadong, I brought you Bunga Melur from Tok Wak.'],['Princess Saadong','Thank you. The Bunga Melur is precious to me.']],()=>{this.progress.inventory=this.progress.inventory.filter(item=>item!=='Bunga Melur');this.progress.melurGiven=true;this.progress.bungaGiven=true;this.complete('melurGiven');this.complete('bungaGiven');this.progress.completedAt=new Date().toISOString();this.save();this.show(31);});});}
  finish() { return finishAchievement.call(this, defaults); }
  drawBadge(x, y, label, earned) { return drawBadge.call(this, x, y, label, earned); }
  startDialogue(lines,done,instant=false){
    this.confirmAction=null;this.dialogOpen=true;this.lines=lines;this.line=0;this.dialogDone=done;
    this.instantDialogue=instant;
    this.dialogPanel=this.rounded(640,588,960,190,0x111a20,0xe0c981);
    this.speaker=this.text(190,510,'',17,'#f2d89f',{fontStyle:'bold'});
    this.dialog=this.text(190,548,'',21,'#fff7e4',{wordWrap:{width:820},lineSpacing:8});
    const desktopKeyboard=window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches;
    this.dialogKeyHint=this.text(925,642,'Press Enter',13,'#f2d89f',{align:'center'}).setOrigin(.5).setVisible(desktopKeyboard);
    this.dialogButton=this.button(1065,642,170,46,'Continue · Enter',()=>this.advanceDialogue());this.typeLine();
  }
  typeLine(){let [who,s]=this.lines[this.line],i=0;this.speaker.setText(who);this.dialog.setText('');if(this.instantDialogue){this.dialog.setText(s);return;}this.timer=this.time.addEvent({delay:28,repeat:s.length,callback:()=>{i++;this.dialog.setText(s.slice(0,i));const ch=s[i-1];if(ch&&ch!==' '&&i%3===0)playSfx(this,'sfx_blip',{rate:.95+Math.random()*.1});if(i>=s.length){this.timer?.remove();this.timer=null;}}});}
  advanceDialogue(){
    if(this.timer){this.timer.remove();this.timer=null;this.dialog.setText(this.lines[this.line][1]);return;}
    this.line++;if(this.line<this.lines.length){this.typeLine();return;}
    this.dialogOpen=false;this.dialogPanel?.destroy();this.speaker?.destroy();this.dialog?.destroy();this.dialogKeyHint?.destroy();this.dialogButton?.destroy();this.dialogDone?.();
  }
  message(title,body,nextScreen=this.screen){if(this.loadingTarget===this.screen){this.queuedMessages||=[];this.queuedMessages.push({screen:this.screen,title,body,nextScreen});return;}this.ui.add(this.add.rectangle(640,360,1280,720,0x111820,.42).setInteractive());this.rounded(640,360,650,320,0xfff4dc,0x986b3f);this.text(640,270,title,29,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,350,body,20,'#4b2d22',{align:'center',wordWrap:{width:530}}).setOrigin(.5);const close=()=>this.show(nextScreen,false);this.button(640,455,190,50,'Continue',close);this.confirmAction=close;}
  challenge() { return challenge.call(this); }
  // Mainkan fail serunai sebenar untuk setiap jawapan coding yang betul.
  playSerunai(){if(this.muted||this.screen===18||document.hidden)return;const token=this.currentScreenToken;if(window.CODEMASTER_DEBUG)console.info('[serunai] start',{reason:'coding challenge',screen:this.screen,token});stopStreamTrack(this,'serunai_song');duck(this,.15);this.serunaiSound=playStreamTrack(this,'serunai_song',{token,volume:.65,onDone:()=>{if(token!==this.currentScreenToken)return;this.serunaiSound=null;unduck(this);if(window.CODEMASTER_DEBUG)console.info('[serunai] stop',{reason:'track ended',screen:this.screen,token});}});}
  // Lagu berhenti hanya apabila adegan Raja Narai rebah bermula.
  stopSerunai({fade=150,reason='stopped'}={}){const wasPlaying=!!this.serunaiSound;stopStreamTrack(this,'serunai_song',{fade});this.serunaiSound=null;this.serunaiTimers?.forEach(timer=>timer?.remove?.());this.serunaiTimers=[];this.serunaiTimer?.remove?.();this.serunaiTimer=null;this.serunaiMoment?.remove?.();this.serunaiMoment=null;this.serunaiTween?.stop?.();this.serunaiTween=null;unduck(this);if(window.CODEMASTER_DEBUG&&wasPlaying)console.info('[serunai] stop',{reason,screen:this.screen,token:this.currentScreenToken});}

}
