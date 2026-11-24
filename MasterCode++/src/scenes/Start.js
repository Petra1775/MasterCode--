import { drawNotes } from './Note.js';
import { loadProgress, saveProgress, signIn, signUp, signOut, updateAccount } from '../progress.js';
import { drawGuide, drawProfile, drawProgress } from './Profile.js';

const SAVE_KEY = 'codemaster-progress-v1';
const NAMES = ['Create account','Login','Home','Progress','Guide','Profile','Pointer notes: basics','Pointer notes: memory','Pointer notes: operators','Pointer notes: example','Pointer notes: mistakes','Your room','Village request','Jembal Palace','Main mission','Kota Jembal','Pak Yong quiz','Game over','Village shop','Inside shop','Tok Wak quiz','Harbor','Island route','Dock','Capital','King Narai','Pointer challenge','King Narai faints','Cucuk Sanggul','Princess Saadong','Congratulations'];
const NEXT = {3:12,12:13,13:14,14:15,15:16,16:17,17:19,19:20,20:21,21:22,22:23,23:24,24:25,25:26,26:27,27:28,28:29,29:30,30:31,31:3};
const QUIZ = {
  17:[
    ['What does &number give you?',['The value','The address','A new number','nullptr'],1],
    ['What does int* p declare?',['Pointer to int','Array','Function','Decimal'],0],
    ['What does *p read?',['p address','Value at its address','Variable name','A new pointer'],1],
    ['Which value means a pointer points nowhere?',['0.5','false','nullptr','empty'],2],
    ['What must be true before dereferencing?',['Pointer refers to valid memory','It is positive','It is a string','It is long'],0],
    ['Which stores number address in p?',['int p=number;','int* p=&number;','int& p=*number;','int p=nullptr;'],1],
    ['If value is 8 and p=&value, what is *p?',['Address','8','nullptr','Always error'],1],
    ['Which operator reads through a pointer?',['&','*','->>','%'],1],
    ['How should an unused pointer be initialized?',['nullptr','true','10','empty'],0],
    ['If p points to 10, what does cout << *p print?',['Address','10','p','nullptr'],1]
  ],
  21:[
    ['Which operator gets a variable address?',['*','&','->','%'],1],
    ['What does a pointer store?',['Memory address','Sentence','Loop count','File'],0],
    ['What is the safe value for an unused pointer?',['nullptr','"null"','1','true'],0],
    ['What should be true before using *p?',['It points to a valid object','It is positive','It is a string','It is unassigned'],0],
    ['Which expression reads the value stored at p?',['&p','*p','p&','nullptr'],1]
  ],
};
function defaults(){return {username:'Adventurer',email:'',coins:0,xp:0,hearts:3,inventory:[],completed:[],badges:[],muted:false,q17:0,q21:0,qf:0,kijang:false,startedAt:null,completedAt:null,codingStep:0};}

export class Start extends Phaser.Scene {
  constructor(){super('Start');this.screen=1;this.progress=defaults();this.history=[];this.domForm=null;this.sceneBackground=null;this.challengeIndex=0;}
  preload(){
    const assets=[
      ['signin_background','assets/signinbackground.png'],['home_ui','assets/home_ui.png'],
      ['room','assets/room.png'],['outside_house','assets/outside_house.png'],['istana_jembal_inside','assets/istana_jembal_inside.png'],
      ['Jembal','assets/Jembal.png'],['garden','assets/garden.png'],['shop','assets/shop.png'],['inside_shop','assets/inside_shop.png'],
      ['harborjembal','assets/harborjembal.png'],['Ayutthaya','assets/Ayutthaya.png'],['harborayutthaya','assets/harborayutthaya.png'],
      ['ayutthaya_castle_outside','assets/ayutthaya_castle_outside.png'],['ayutthaya_castle_inside','assets/ayutthaya_castle_inside.png'],
      ['narairoom','assets/narairoom.png'],['King_Narai1','assets/King_Narai1.png'],['King_Naraidie','assets/King_Naraidie.png'],
      ['hulubalang','assets/hulubalang.png'],['sultan_abdullah','assets/sultan_abdullah.png'],['pakyong','assets/pakyong.png'],
      ['tokwak','assets/tok_wak/Tok_Wak.png'],['photocard','assets/main_character/photocard.png'],['mc_idle','assets/main_character/mc_idle.png'],['mc_head','assets/main_character/mc_head.png'],
      ['gameover','assets/main_character/gameover.png'],['tryagain','assets/main_character/tryagain.png'],
      ['bunga_melur','assets/bunga_melur.png'],['cucuk_sanggul','assets/cucuk_sanggul.png'],['serunai','assets/serunai.png'],
      ['kijang','assets/kijang/kijang.png'],['saadong','assets/saadong/saadong.png'],['badges','assets/badges.jpg'],['xp','assets/xp.png']
    ];
    assets.forEach(([key,path])=>this.load.image(key,path));
    this.load.spritesheet('mc_walk','assets/main_character/walk_cycle.png',{frameWidth:144,frameHeight:152});
  }
  async create(){
    let legacy={};try{legacy=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}');}catch{}
    let saved={};try{saved=await loadProgress();}catch(error){console.warn('Progress load failed; using local defaults.',error);}
    this.progress={...defaults(),...legacy,...saved};
    if(!this.progress.startedAt)this.progress.startedAt=new Date().toISOString();
    this.muted=!!this.progress.muted;this.sound.mute=this.muted;
    this.bg=this.add.rectangle(640,360,1280,720,0x27443e).setDepth(-5);
    this.ui=this.add.container(0,0);
    this.keys=this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,E,SPACE,HOME,P,C');
    this.cursors=this.input.keyboard.createCursorKeys();
    this.input.keyboard.on('keydown-HOME',()=>this.show(3));
    this.input.keyboard.on('keydown-P',()=>this.show(4));
    this.input.keyboard.on('keydown-C',()=>this.show(27));
    this.save();
    this.show(1,false);
  }
  update(_t,delta){
    if(!this.move||!this.actor||this.dialogOpen)return;
    const v=.22*delta;let dx=0,dy=0;
    if(this.cursors.left.isDown||this.keys.A.isDown)dx-=v;
    if(this.cursors.right.isDown||this.keys.D.isDown)dx+=v;
    if(this.cursors.up.isDown||this.keys.W.isDown)dy-=v;
    if(this.cursors.down.isDown||this.keys.S.isDown)dy+=v;
    this.actor.x=Phaser.Math.Clamp(this.actor.x+dx,50,1230);
    this.actor.y=Phaser.Math.Clamp(this.actor.y+dy,125,625);
    const close=Phaser.Math.Distance.Between(this.actor.x,this.actor.y,this.move.x,this.move.y)<115;
    this.eButton.setVisible(close);
    this.hint.setText(close?'Press E to '+this.move.label:'Move with arrow keys or WASD');
    if(close&&(Phaser.Input.Keyboard.JustDown(this.keys.E)||Phaser.Input.Keyboard.JustDown(this.keys.SPACE)))this.interact();
  }
  save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(this.progress));}catch{};saveProgress(this.progress).catch(error=>console.warn('Progress sync failed.',error));}
  show(n,remember=true){
    if(remember&&n!==this.screen)this.history.push(this.screen);
    this.screen=Phaser.Math.Clamp(n,1,NAMES.length);
    this.domForm?.destroy();this.domForm=null;this.timer?.remove();this.timer=null;
    this.ui.removeAll(true);this.ui=this.add.container(0,0);this.move=null;this.actor=null;this.dialogOpen=false;this.domForm=null;
    this.bg.setFillStyle(this.screen===18?0x351d27:[12,13,14,20,26,30].includes(this.screen)?0x69492f:[16,17,19,21,22,23,24,25].includes(this.screen)?0x568451:0x27443e);
    const s=this.screen;this.drawScreenBackground(s);
    if(s===1||s===2)this.auth(s===1);
    else if(s===3)this.home();
    else if(s===4)drawProgress(this);
    else if(s===5)drawGuide(this);
    else if(s===6)drawProfile(this);
    else if(s>=7&&s<=11)drawNotes(this,s);
    else if(s===12)this.room();
    else if(s===13)this.villageDialogue();
    else if(s===14)this.palaceDialogue();
    else if(s===15)this.mission();
    else if(s===16)this.map();
    else if(s===17||s===21)this.quiz(s);
    else if(s===18)this.gameOver();
    else if(s===19)this.shopOutside();
    else if(s===20)this.shopInside();
    else if(s===22)this.harbor();
    else if(s===23)this.islands();
    else if(s===24)this.dock();
    else if(s===25)this.capital();
    else if(s===26)this.king();
    else if(s===27)this.challenge();
    else if(s===28)this.kingFaints();
    else if(s===29)this.collectCucuk();
    else if(s===30)this.princess();
    else if(s===31)this.finish();
  }
  drawScreenBackground(screen){
    const backgrounds={1:'signin_background',2:'signin_background',3:'home_ui',4:'home_ui',5:'home_ui',6:'home_ui',7:'home_ui',8:'home_ui',9:'home_ui',10:'home_ui',11:'home_ui',12:'room',13:'outside_house',14:'istana_jembal_inside',15:'istana_jembal_inside',16:'Jembal',17:'outside_house',18:'gameover',19:'shop',20:'inside_shop',21:'garden',22:'harborjembal',23:'Ayutthaya',24:'harborayutthaya',25:'ayutthaya_castle_outside',26:'ayutthaya_castle_inside',27:'ayutthaya_castle_inside',28:'ayutthaya_castle_inside',29:'narairoom',30:'narairoom',31:'signin_background'};
    const key=backgrounds[screen];if(!key||!this.textures.exists(key)){this.hasSceneBackground=false;return;}
    const source=this.textures.get(key).getSourceImage();const scale=Math.max(1280/source.width,720/source.height);
    this.sceneBackground=this.add.image(640,360,key).setDisplaySize(source.width*scale,source.height*scale).setDepth(-1);this.ui.add(this.sceneBackground);this.hasSceneBackground=true;
  }
  text(x,y,str,size=20,color='#38271d',opts={}){const heading=opts.fontStyle==='bold';let t=this.add.text(x,y,str,{fontFamily:opts.fontFamily||(heading?'Georgia, "Palatino Linotype", serif':'"Trebuchet MS", Arial, sans-serif'),fontSize:size+'px',color,lineSpacing:6,letterSpacing:.15,...opts});this.ui.add(t);return t;}
  addText(x,y,str,size=20,color='#38271d',opts={}){return this.text(x,y,str,size,color,opts);}
  panel(x,y,w,h,color=0xfff1d2,stroke=0x8d6034){let p=this.add.rectangle(x,y,w,h,color).setStrokeStyle(4,stroke);this.ui.add(p);return p;}
  rounded(x,y,w,h,color=0xfff1d2,stroke=0x8d6034){let g=this.add.graphics();g.fillStyle(color,1).fillRoundedRect(x-w/2,y-h/2,w,h,22);g.lineStyle(4,stroke,1).strokeRoundedRect(x-w/2,y-h/2,w,h,22);this.ui.add(g);return g;}
  button(x,y,w,h,label,fn,selected=false,fill=null){
    let color=fill??(selected?0xb68547:0xecd19c),c=this.add.container(x,y),r=this.add.rectangle(0,0,w,h,color).setStrokeStyle(3,0x65452c).setInteractive({useHandCursor:true});
    let t=this.add.text(0,0,label,{fontFamily:'"Trebuchet MS", Arial, sans-serif',fontSize:(h<48?15:17)+'px',fontStyle:'bold',letterSpacing:.2,color:fill?'#fff5dc':'#38271d',align:'center',wordWrap:{width:w-20},lineSpacing:2}).setOrigin(.5);
    r.on('pointerover',()=>r.setFillStyle(fill??0xffe8b5));r.on('pointerout',()=>r.setFillStyle(color));r.on('pointerdown',fn);c.add([r,t]);this.ui.add(c);return c;
  }
  addButton(x,y,w,h,label,fn,selected=false,fill=null){return this.button(x,y,w,h,label,fn,selected,fill);}
  drawPanel(x,y,w,h,color=0xfff1d2,stroke=0x8d6034){return this.panel(x,y,w,h,color,stroke);}
  drawAvatar(x,y,scale=1){return this.avatar(x,y,scale);}
  homeButton(){this.button(1190,42,125,42,'⌂ Home',()=>this.show(3));}
  hud(){this.button(1040,42,130,42,'Progress',()=>this.show(4));this.button(1190,42,125,42,'⌂ Home',()=>this.show(3));this.text(24,22,'❤ '+this.progress.hearts+'     XP '+this.progress.xp+'     Coins '+this.progress.coins,18,'#fff1d2',{fontStyle:'bold'});}
  overlay(title,sub){this.ui.add(this.add.rectangle(640,360,1280,720,0x16120e,.38));this.rounded(640,360,900,620,0xfff4dc,0x986b3f);this.text(640,100,title,34,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,151,sub,17,'#735538',{align:'center',wordWrap:{width:760}}).setOrigin(.5);}
  drawOverlayPanel(title,sub){return this.overlay(title,sub);}
  drawHomeButton(){this.homeButton();}
  drawText(x,y,s,size,color,opts){return this.text(x,y,s,size,color,opts);}
  drawItemIcon(x,y,item){let c=this.add.circle(x,y,34,item==='Kijang'?0xa97334:0x5b8b50).setStrokeStyle(3,0x65452c);this.ui.add(c);this.text(x,y,item==='Kijang'?'K':'✿',25,'#fff1d2').setOrigin(.5);}
  drawBadge(x,y,label,earned){this.ui.add(this.add.circle(x,y,32,earned?0xd7a446:0x99958a).setStrokeStyle(3,0x60462b));this.text(x,y-12,earned?'★':'·',24,'#fff5dc').setOrigin(.5);this.text(x,y+48,label+(earned?'':' (locked)'),14,'#4b2d22',{align:'center'}).setOrigin(.5);}
  avatar(x,y,scale=1){let c=this.add.container(x,y);c.add(this.add.ellipse(0,48*scale,42*scale,14*scale,0x201710,.42));if(this.textures.exists('mc_idle'))c.add(this.add.image(0,0,'mc_idle').setDisplaySize(68*scale,128*scale));else c.add([this.add.circle(0,-8*scale,16*scale,0xf0c79a),this.add.rectangle(0,24*scale,32*scale,44*scale,0x8e3434)]);this.ui.add(c);return c;}
  npc(x,y,name,color=0x355276){const key=name==='Hulubalang'?'hulubalang':name==='King Narai'?'King_Narai1':null;let a;if(key&&this.textures.exists(key)){a=this.add.container(x,y);a.add(this.add.image(0,0,key).setDisplaySize(128,210));this.ui.add(a);}else a=this.avatar(x,y,1.2);this.text(x,y+78,name,16,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);return a;}
  home(){
    this.scenery();this.rounded(640,360,950,520);
    this.text(640,115,'CodeMaster++',42,'#472b23',{fontStyle:'bold',align:'center'}).setOrigin(.5);
    this.text(640,168,'Learn C++ pointers through an adventure',19,'#765334',{align:'center'}).setOrigin(.5);
    this.avatar(1050,350,1.7);
    this.panel(445,315,330,165,0xf8e7c7);this.text(445,260,'Start Game',25,'#4b2d22',{fontStyle:'bold'}).setOrigin(.5);
    this.text(445,302,'Explore the village, answer quizzes,\nand help save Princess Saadong.',16,'#4b2d22',{align:'center'}).setOrigin(.5);
    this.button(445,400,235,46,'Start Adventure',()=>this.show(12));
    this.panel(830,315,330,165,0xf8e7c7);this.text(830,260,'Pointer Notes',25,'#4b2d22',{fontStyle:'bold'}).setOrigin(.5);
    this.text(830,310,'Review pointer ideas before\nstarting your journey.',16,'#4b2d22',{align:'center'}).setOrigin(.5);
    this.button(830,400,230,46,'Open Notes',()=>this.show(7));
    this.button(300,530,165,48,'Progress',()=>this.show(4));this.button(480,530,165,48,'Sound '+(this.muted?'Off':'On'),()=>this.toggleAudio());
    this.button(660,530,165,48,'Guide',()=>this.show(5));this.button(840,530,165,48,'Profile',()=>this.show(6));
    this.button(1020,530,165,48,'Sign out',()=>this.logOut());
  }
  scenery(){if(this.hasSceneBackground)return;let g=this.add.graphics();g.fillStyle(0x365d4e).fillRect(0,0,1280,720);g.fillStyle(0x73904e).fillCircle(100,600,160).fillCircle(1180,170,185);g.fillStyle(0x274b43).fillRect(0,0,1280,95);this.ui.add(g);}
  modal(title,sub){this.overlay(title,sub);}
  auth(signup){
    this.scenery();this.rounded(640,365,490,610,0xf4d8b4,0x8e6038);
    this.homeButton();
    this.text(640,115,signup?'Create your account':'Welcome back',30,'#233b53',{fontStyle:'bold',align:'center'}).setOrigin(.5);
    let f=document.createElement('div');f.style.cssText='box-sizing:border-box;width:390px;padding:16px;background:transparent;text-align:center;font:16px Arial,sans-serif';
    f.innerHTML='<input data-name placeholder="Username" autocomplete="name" style="display:'+(signup?'block':'none')+';box-sizing:border-box;width:100%;padding:14px;margin:0 0 12px;background:#fff8dc;border:2px solid #8a9a8b;border-radius:9px;font:16px Arial,sans-serif"><input data-email type="email" placeholder="Email" autocomplete="email" style="box-sizing:border-box;width:100%;padding:14px;margin:0 0 12px;background:#fff8dc;border:2px solid #8a9a8b;border-radius:9px;font:16px Arial,sans-serif"><input data-password type="password" placeholder="Password" autocomplete="current-password" style="box-sizing:border-box;width:100%;padding:14px;margin:0 0 12px;background:#fff8dc;border:2px solid #8a9a8b;border-radius:9px;font:16px Arial,sans-serif"><button data-submit style="padding:13px 36px;background:#704c3c;color:white;border:2px solid #3a271e;border-radius:8px;font:bold 17px Arial,sans-serif">'+(signup?'Sign Up':'Log In')+'</button><p style="margin:15px"><button data-switch style="border:0;background:transparent;color:#174f83;text-decoration:underline;font:15px Arial,sans-serif;cursor:pointer">'+(signup?'Already have an account? Log in':'Create an account')+'</button></p><button data-guest style="padding:9px 22px;background:#8b765b;color:white;border:0;border-radius:7px;font:16px Georgia">Continue as guest</button><div data-status style="min-height:24px;margin-top:12px;color:#842c24;overflow-wrap:anywhere"></div>';
    const status=f.querySelector('[data-status]'),submit=f.querySelector('[data-submit]');
    f.querySelector('[data-switch]').onclick=()=>this.show(signup?2:1);
    f.querySelector('[data-guest]').onclick=()=>this.show(3);
    submit.onclick=async()=>{
      const email=f.querySelector('[data-email]').value.trim(),pass=f.querySelector('[data-password]').value,name=f.querySelector('[data-name]').value.trim();
      if(!email||!pass||(signup&&!name)){status.textContent='Enter the required information.';return;}
      if(signup&&pass.length<8){status.textContent='Use a password with at least 8 characters.';return;}
      submit.disabled=true;status.textContent='Connecting to your account...';
      try{
        if(signup)await signUp(email,pass,name);else await signIn(email,pass);
        const cloudProgress=await loadProgress();this.progress={...defaults(),...cloudProgress,username:signup?name:(cloudProgress.username||name||'Adventurer'),email};
        await saveProgress(this.progress);this.show(3);
      }catch(error){status.textContent=error.message||'Account sign-in failed. You can continue as a guest.';submit.disabled=false;}
    };
    this.domForm=this.add.dom(640,365,f).setDepth(10);
  }
  drawProfile(){drawProfile(this);}
  drawProgress(){drawProgress(this);}
  drawGuide(){drawGuide(this);}
  showScreen(n){this.show(n);}
  async changeProfileField(field){let v=window.prompt('Enter new '+field,field==='password'?'':this.progress[field]||'');if(v===null||!v.trim())return;try{if(field==='password')await updateAccount({password:v});else if(field==='email'){await updateAccount({email:v.trim()});this.progress.email=v.trim();}else{await updateAccount({data:{full_name:v.trim()}});this.progress.username=v.trim();}this.save();this.show(6,false);this.message('Profile updated',field==='email'?'Check your inbox if Supabase requires email confirmation.':'Your profile change was saved.');}catch(error){if(field==='username'){this.progress.username=v.trim();this.save();this.show(6,false);this.message('Profile updated','Your username is saved with game progress.');return;}this.message('Could not update '+field,error.message||'Try again after signing in.');}}
  async deleteAccount(){if(!window.confirm('Delete saved game progress and sign out?'))return;localStorage.removeItem(SAVE_KEY);this.progress=defaults();await saveProgress(this.progress);await signOut().catch(()=>{});this.show(1,false);this.message('Game profile reset','Saved progress was cleared. Supabase login accounts must be removed by the project administrator.');}
  toggleAudio(){this.muted=!this.muted;this.progress.muted=this.muted;this.sound.mute=this.muted;this.save();this.show(3,false);}
  async logOut(){await signOut().catch(()=>{});this.show(1,false);}
  sceneryForWorld(kind){
    if(this.hasSceneBackground)return;let g=this.add.graphics();if(kind==='room'){g.fillStyle(0x593e30).fillRect(0,0,1280,160);g.fillStyle(0x9f7047).fillRect(0,160,1280,560);for(let y=200;y<720;y+=70)g.lineStyle(2,0x7b5338,.7).lineBetween(0,y,1280,y);g.fillStyle(0xead2a7).fillRect(210,330,230,130);g.fillStyle(0x4a2926).fillRect(1080,310,130,315);}
    else if(kind==='castle'){g.fillStyle(0x765840).fillRect(0,0,1280,720);for(let i=0;i<8;i++){let x=80+i*160;g.fillStyle(i%2?0xb88649:0x9a4d3b).fillRect(x,130,85,590);g.fillStyle(0xe0c07c).fillTriangle(x-8,130,x+42,50,x+93,130);}}
    else if(kind==='water'){g.fillStyle(0x367d91).fillRect(0,0,1280,720);g.fillStyle(0xd2b580).fillRect(1000,0,280,720);for(let y=100;y<710;y+=75)g.lineStyle(2,0x6db0b3,.8).lineBetween(0,y,970,y);}
    else{g.fillStyle(0x78a85b).fillRect(0,0,1280,720);g.fillStyle(0xd0b77d).fillRoundedRect(0,500,1280,115,45);for(let i=0;i<8;i++){let x=70+i*165;g.fillStyle(0x2e6740).fillCircle(x,170+(i%2)*60,55);g.fillStyle(0x715037).fillRect(x-8,215+(i%2)*60,16,85);}}
    this.ui.add(g);
  }
  beginMove(sx,sy,tx,ty,label,next){this.actor=this.avatar(sx,sy,1.1);this.move={x:tx,y:ty,label,next};this.hint=this.text(640,655,'Move with arrow keys or WASD',15,'#fff1d2',{backgroundColor:'#30251f',padding:{x:10,y:6}}).setOrigin(.5);this.eButton=this.button(640,605,90,42,'E',()=>this.interact());this.eButton.setVisible(false);}
  interact(){if(!this.move)return;const action=this.move.next;if(typeof action==='function')action();else if(Number.isInteger(action))this.show(action);}

  complete(k){if(!this.progress.completed.includes(k))this.progress.completed.push(k);this.save();}
  world(screenTitle,kind){this.sceneryForWorld(kind);this.hud();this.text(640,95,screenTitle,28,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);}
  room(){this.world('A quiet morning in your room','room');this.complete('room');this.startDialogue([['You','Welcome! Begin your journey to save Princess Saadong.'],['You','Use the arrow keys or WASD to walk to the door, then press E.']],()=>this.beginMove(520,470,1080,430,'leave the room',13));}
  dialogueScreen(kind,npcName,npcColor,lines,next,npcKey=null){
    this.sceneryForWorld(kind);this.hud();if(npcKey&&this.textures.exists(npcKey)){const portrait=this.add.image(900,390,npcKey).setDisplaySize(150,260);this.ui.add(portrait);}else this.npc(880,390,npcName,npcColor);this.avatar(400,470,1.1);this.startDialogue(lines,()=>this.show(next));
  }
  villageDialogue(){this.dialogueScreen('village','Hulubalang',0x344d70,[['Hulubalang','Assalamualaikum, good sir. Sultan Abdullah asks you to help save Princess Saadong. Please follow me to the palace.']],14,'hulubalang');}
  palaceDialogue(){this.dialogueScreen('castle','Sultan Abdullah',0x3b694a,[['Sultan Abdullah','King Narai has abducted Princess Saadong. I need your help to rescue her.'],['Sultan Abdullah','Complete the mission tasks and show what you know about pointers.']],15);}
  mission(){this.scenery();this.hud();this.rounded(640,370,790,520);this.text(640,140,'Main Mission',32,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);let a=[['Find Pak Yong','pakYong'],['Buy a Kijang','kijang'],['Obtain Bunga Melur','bunga'],['Speak with King Narai','king'],['Rescue Princess Saadong','rescue']];a.forEach(([s,k],i)=>{let done=this.progress.completed.includes(k);this.text(340,230+i*64,done?'✓':'○',24,done?'#367746':'#6b5943');this.text(390,234+i*64,s,19);});this.button(640,590,210,48,'Back to Kota Jembal',()=>this.show(16));}
  map(){this.world('Kota Jembal - find Pak Yong','village');this.mapHouses();this.npc(920,290,'Pak Yong',0x70502f);this.beginMove(270,570,920,290,'talk to Pak Yong',17);}
  mapHouses(){if(this.hasSceneBackground)return;let g=this.add.graphics();for(let i=0;i<6;i++){let x=240+(i%3)*280,y=190+Math.floor(i/3)*280;g.fillStyle(0x946343).fillRect(x,y,120,75);g.fillStyle(0x5a3b2b).fillTriangle(x-10,y,x+60,y-48,x+130,y);g.fillStyle(0x235a36).fillCircle(x-30,y+94,25);}this.ui.add(g);}
  npc(x,y,label,color=0x355276){const key=label==='Hulubalang'?'hulubalang':label==='King Narai'?'King_Narai1':label==='Sultan Abdullah'?'sultan_abdullah':label==='Pak Yong'?'pakyong':label==='Tok Wak'?'tokwak':null;let a;if(key&&this.textures.exists(key)){a=this.add.container(x,y);a.add(this.add.image(0,0,key).setDisplaySize(120,200));this.ui.add(a);}else a=this.avatar(x,y,1.1);this.text(x,y+80,label,16,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);return a;}
  quiz(stage){
    this.hud();let arr=QUIZ[stage],idx=stage===17?this.progress.q17:stage===21?this.progress.q21:this.progress.qf;idx=Math.max(0,idx);
    let q=arr[idx],title=stage===17?'Pak Yong’s Pointer Quiz':stage===21?'Tok Wak’s Quiz':'Final Pointer Quiz';
    this.rounded(995,370,510,570,0x10283a,0xb58b4e);this.text(995,120,title+'  '+(idx+1)+'/'+arr.length,21,'#f2d89f',{fontStyle:'bold',align:'center',wordWrap:{width:450}}).setOrigin(.5);this.text(780,185,q[0],20,'#fff5dc',{wordWrap:{width:430}});
    q[1].forEach((a,i)=>this.button(995,300+i*76,445,58,String.fromCharCode(65+i)+'. '+a,()=>this.answer(stage,i,q[2])));
    this.text(995,595,stage===17?'Each correct answer earns 10 coins.':'A wrong answer costs one heart.',14,'#f2d89f',{align:'center'}).setOrigin(.5);
    this.npc(280,480,stage===17?'Pak Yong':'Tok Wak',0x70502f);
  }
  answer(stage,choice,correct){
    if(choice!==correct){this.progress.hearts--;this.save();if(this.progress.hearts<=0){this.retry=stage;this.retryCoins=this.progress.coins;this.show(18);}else this.message('Try again','You have '+this.progress.hearts+' hearts left.');return;}
    if(stage===17){this.progress.q17++;this.progress.coins+=10;this.progress.xp+=5;if(this.progress.q17>=QUIZ[17].length){this.complete('pakYong');if(!this.progress.badges.includes('Pointer Adept'))this.progress.badges.push('Pointer Adept');this.show(19);}else this.show(17);}
    else if(stage===21){this.progress.q21++;this.progress.xp+=8;if(this.progress.q21>=QUIZ[21].length){if(!this.progress.inventory.includes('Bunga Melur'))this.progress.inventory.push('Bunga Melur');if(!this.progress.inventory.includes('Serunai'))this.progress.inventory.push('Serunai');this.complete('bunga');this.show(22);}else this.show(21);}
    else{this.progress.qf++;this.progress.xp+=10;if(this.progress.qf>=2){this.complete('rescue');this.progress.badges.push('Explorer');this.show(30);}else this.show(29);}
    this.save();
  }
  gameOver(){this.hud();this.rounded(640,360,650,410,0x5a211f,0xd09e56);this.text(640,230,'GAME OVER',42,'#fff0d5',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,300,'You ran out of hearts. Try again.',20,'#fff0d5',{align:'center'}).setOrigin(.5);this.button(640,390,230,52,'Try Again',()=>{this.progress.coins=this.retryCoins??this.progress.coins;this.progress.hearts=3;this.save();this.show(this.retry||17);});this.button(640,475,230,52,'Return to Menu',()=>this.show(3));}
  shopOutside(){this.world('Village Shop','village');this.mapHouses();this.beginMove(280,550,760,430,'enter the shop',20);this.button(760,320,280,190,'SHOP',()=>this.show(20));}
  shopInside(){this.sceneryForWorld('room');this.hud();this.npc(350,430,'Seller',0x65422d);this.rounded(850,315,450,250,0xf2dfb8);if(this.textures.exists('kijang'))this.ui.add(this.add.image(720,285,'kijang').setDisplaySize(95,95));else this.drawItemIcon(720,285,'Kijang');this.text(875,235,'Kijang',26,'#43291f',{fontStyle:'bold'}).setOrigin(.5);this.text(875,290,'A sturdy mount - 50 coins',18,'#43291f').setOrigin(.5);this.button(875,370,260,48,this.progress.kijang?'Continue':'Buy Kijang - 50 coins',()=>this.buyKijang());}
  drawItemIcon(x,y,item){let c=this.add.circle(x,y,35,item==='Kijang'?0xa97334:0x5b8b50).setStrokeStyle(3,0x65452c);this.ui.add(c);this.text(x,y,item==='Kijang'?'K':'✿',26,'#fff1d2').setOrigin(.5);}
  buyKijang(){if(this.progress.kijang){this.show(21);return;}if(this.progress.coins<50){this.message('Not enough coins','Complete Pak Yong’s quiz to earn 50 coins.');return;}this.progress.coins-=50;this.progress.kijang=true;this.progress.inventory.push('Kijang');this.complete('kijang');this.save();this.show(20);}
  harbor(){this.sceneryForWorld('water');this.hud();this.boat(850,365);this.beginMove(400,520,850,410,'board the boat',23);}
  boat(x,y){let g=this.add.graphics();g.fillStyle(0x67452d).fillTriangle(x-145,y+45,x+145,y+45,x+90,y+100);g.fillStyle(0xe2d4ae).fillTriangle(x-25,y-80,x-20,y+35,x+70,y+35);g.fillStyle(0x73503c).fillRect(x-10,y-100,12,145);this.ui.add(g);}
  islands(){this.world('Island Route','village');this.mapHouses();this.text(640,120,'Follow the path to the harbor.',21,'#fff1d2',{align:'center'}).setOrigin(.5);this.button(640,620,230,48,'Sail to the dock',()=>this.show(24));}
  dock(){this.sceneryForWorld('water');this.hud();this.button(640,620,260,48,'Travel to the capital',()=>this.show(25));}
  capital(){this.sceneryForWorld('castle');this.hud();this.text(640,140,'Capital of Siam',31,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.button(640,620,250,48,'Enter the palace',()=>{const required=['Kijang','Bunga Melur','Serunai'];const missing=required.filter(item=>!this.progress.inventory.includes(item));if(missing.length)this.message('The castle gate is sealed','Collect these items before entering: '+missing.join(', '));else this.show(26);});}
  king(){const required=['Kijang','Bunga Melur','Serunai'];const missing=required.filter(item=>!this.progress.inventory.includes(item));if(missing.length)return this.message('The castle gate is sealed','Collect these items before entering: '+missing.join(', '));this.dialogueScreen('castle','King Narai',0x8d3d36,[['King Narai','Who are you, and why have you come here?'],['You','I have come to rescue Princess Saadong.'],['King Narai','Play the serunai and prove your pointer skills!']],27,'King_Narai1');this.complete('king');}
  kingFaints(){this.hud();this.homeButton();this.rounded(640,360,760,430,0x10283a,0xb58b4e);this.text(640,185,'King Narai has fainted!',34,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);if(this.textures.exists('King_Naraidie'))this.ui.add(this.add.image(640,385,'King_Naraidie').setDisplaySize(250,250));this.text(640,535,'The serunai melody has weakened the curse.',20,'#fff1d2',{align:'center'}).setOrigin(.5);this.button(640,610,190,48,'Continue',()=>this.show(29));}
  collectCucuk(){this.hud();this.homeButton();this.text(640,130,'Find the Cucuk Sanggul and reach the door',25,'#fff1d2',{fontStyle:'bold',align:'center'}).setOrigin(.5);const item=this.add.image(760,390,'cucuk_sanggul').setDisplaySize(92,200).setInteractive({useHandCursor:true});this.ui.add(item);item.on('pointerdown',()=>this.pickCucuk());this.text(760,510,'Press E or click to pick up',15,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);this.beginMove(340,540,760,390,'pick up the Cucuk Sanggul',()=>this.pickCucuk());}
  pickCucuk(){if(!this.progress.inventory.includes('Cucuk Sanggul'))this.progress.inventory.push('Cucuk Sanggul');this.save();this.move={x:1080,y:330,label:'reach the door',next:()=>this.show(30)};this.hint.setText('Move to the door and press E');this.eButton.setVisible(false);this.text(1080,300,'Door',18,'#fff1d2',{backgroundColor:'#30251f',padding:{x:7,y:4}}).setOrigin(.5);}
  princess(){this.hud();this.homeButton();if(!this.progress.inventory.includes('Cucuk Sanggul'))return this.message('You need the Cucuk Sanggul','Return to the room and collect the item first.');if(this.textures.exists('saadong'))this.ui.add(this.add.image(900,400,'saadong').setDisplaySize(175,260));else this.npc(900,405,'Princess Saadong',0x8e3434);this.avatar(400,470,1.1);this.startDialogue([['Princess Saadong','Thank you for rescuing me!'],['You','Let us return to Jembal together.']],()=>{this.complete('rescue');this.progress.completedAt=new Date().toISOString();this.show(31);});}
  finish(){this.progress.completedAt=this.progress.completedAt||new Date().toISOString();this.progress.gameComplete=true;this.save();this.overlay('Congratulations!','You helped rescue Princess Saadong.');this.homeButton();const elapsed=Math.max(0,Math.floor((new Date(this.progress.completedAt)-new Date(this.progress.startedAt||this.progress.completedAt))/60000));this.text(640,280,'Time: '+Math.floor(elapsed/60)+'h '+(elapsed%60)+'m     XP '+this.progress.xp+'     Coins '+this.progress.coins,21,'#43291f',{align:'center'}).setOrigin(.5);this.drawBadge(480,400,'First Steps',this.progress.completed.includes('room'));this.drawBadge(640,400,'Pointer Adept',this.progress.completed.includes('pakYong'));this.drawBadge(800,400,'Explorer',this.progress.completed.includes('rescue'));this.button(640,570,210,48,'Play Again',()=>{this.progress=defaults();this.save();this.show(12,false);});}
  drawBadge(x,y,label,earned){this.ui.add(this.add.circle(x,y,32,earned?0xd7a446:0x99958a).setStrokeStyle(3,0x60462b));this.text(x,y-12,earned?'★':'·',24,'#fff5dc').setOrigin(.5);this.text(x,y+48,label,14,'#4b2d22',{align:'center'}).setOrigin(.5);}
  startDialogue(lines,done){
    this.dialogOpen=true;this.lines=lines;this.line=0;this.dialogDone=done;
    this.dialogPanel=this.rounded(640,588,900,178,0x111a20,0xe0c981);
    this.speaker=this.text(205,520,'',16,'#f2d89f',{fontStyle:'bold'});
    this.dialog=this.text(205,552,'',19,'#fff7e4',{wordWrap:{width:750}});
    this.dialogButton=this.button(1050,635,130,42,'Continue',()=>this.advanceDialogue());this.typeLine();
  }
  typeLine(){let [who,s]=this.lines[this.line],i=0;this.speaker.setText(who);this.dialog.setText('');this.timer=this.time.addEvent({delay:28,repeat:s.length,callback:()=>{i++;this.dialog.setText(s.slice(0,i));if(i>=s.length){this.timer?.remove();this.timer=null;}}});}
  advanceDialogue(){
    if(this.timer){this.timer.remove();this.timer=null;this.dialog.setText(this.lines[this.line][1]);return;}
    this.line++;if(this.line<this.lines.length){this.typeLine();return;}
    this.dialogOpen=false;this.dialogPanel?.destroy();this.speaker?.destroy();this.dialog?.destroy();this.dialogButton?.destroy();this.dialogDone?.();
  }
  message(title,body){this.rounded(640,360,580,300);this.text(640,260,title,27,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,330,body,18,'#4b2d22',{align:'center',wordWrap:{width:470}}).setOrigin(.5);this.button(640,450,180,46,'Close',()=>this.show(this.screen,false));}
  challenge(){
    const tasks=[
      {title:'Challenge 1 of 3: Declare a pointer',instruction:'Create int number = 10; then declare int* pointer = &number;.',check:code=>/\bint\s+number\s*=\s*10\s*;/.test(code)&&/\bint\s*\*\s*pointer\s*=\s*&\s*number\s*;/.test(code),hint:'Declare number, then store its address in an int* named pointer.'},
      {title:'Challenge 2 of 3: Read through the pointer',instruction:'Declare number and pointer, then print the pointed-to value using cout << *pointer.',check:code=>/\bint\s+number\s*=\s*10\s*;/.test(code)&&/\bint\s*\*\s*pointer\s*=\s*&\s*number\s*;/.test(code)&&/(?:std::)?cout\s*<<\s*\*\s*pointer\b/.test(code),hint:'Use the * operator with pointer in the cout expression.'},
      {title:'Challenge 3 of 3: Complete the program',instruction:'Write a complete program with iostream, main, int number = 10, int* pointer = &number, cout << *pointer, and return 0.',check:code=>/#\s*include\s*<iostream>/.test(code)&&/\bint\s+main\s*\(/.test(code)&&/\bint\s+number\s*=\s*10\s*;/.test(code)&&/\bint\s*\*\s*pointer\s*=\s*&\s*number\s*;/.test(code)&&/(?:std::)?cout\s*<<\s*\*\s*pointer\b/.test(code)&&/\breturn\s+0\s*;/.test(code),hint:'Check each required part: include, main, number, pointer, cout, and return.'}
    ];
    const task=tasks[Math.min(this.challengeIndex,2)];this.hud();this.rounded(640,370,900,585,0x10283a,0xb58b4e);this.text(640,100,'POINTER CODING CHALLENGE',29,'#f2d89f',{fontStyle:'bold',align:'center'}).setOrigin(.5);this.text(640,150,task.title+'\n'+task.instruction,18,'#fff5dc',{wordWrap:{width:830},align:'center'}).setOrigin(.5);
    let f=document.createElement('div');f.style.cssText='box-sizing:border-box;width:min(790px,calc(100vw - 40px));padding:10px;background:transparent';
    f.innerHTML='<textarea data-code spellcheck="false" style="box-sizing:border-box;width:100%;height:240px;padding:12px;background:#101b26;color:#e7f1dc;border:2px solid #b58b4e;border-radius:8px;font:15px Consolas,monospace">#include <iostream>\nusing namespace std;\n\nint main() {\n    int number = 10;\n    // Write your pointer code here\n    return 0;\n}</textarea><div style="display:flex;gap:12px;margin-top:8px"><span data-status style="flex:1;color:#f2d89f"></span><button data-check style="padding:10px 20px">Check Code</button></div>';
    const code=f.querySelector('[data-code]'),status=f.querySelector('[data-status]');f.querySelector('[data-check]').onclick=()=>{if(!task.check(code.value)){status.textContent=task.hint;return;}this.progress.xp+=10;this.progress.codingStep=this.challengeIndex+1;this.save();if(this.challengeIndex<2){status.textContent='Correct! +10 XP. Next challenge loading...';this.time.delayedCall(900,()=>{this.challengeIndex++;this.show(27,false);});}else{status.textContent='All three challenges complete! +10 XP';this.progress.inventory.push('Serunai');this.complete('serunai');this.playSerunai();this.save();this.time.delayedCall(1200,()=>this.show(28));}};this.domForm=this.add.dom(640,415,f).setDepth(10);
  }
  playSerunai(){if(this.muted)return;try{const ctx=new (window.AudioContext||window.webkitAudioContext)();const notes=[523.25,659.25,783.99];notes.forEach((freq,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,ctx.currentTime+i*.24);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+i*.24+.04);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+i*.24+.2);osc.connect(gain).connect(ctx.destination);osc.start(ctx.currentTime+i*.24);osc.stop(ctx.currentTime+i*.24+.22);});setTimeout(()=>ctx.close(),1200);}catch{}}

}
