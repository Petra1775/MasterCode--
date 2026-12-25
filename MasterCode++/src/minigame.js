import { element, getOverlayRoot, iconSvg, openModal, panelButton } from './ui/overlay.js';
import { MINI_CLICKS_PER_COIN, MINI_MAX_ACTIVE, MINI_MAX_COINS_PER_ROUND, MINI_ROUND_SECONDS } from './economy.js';
import { playSfx } from './audio.js';

const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const coinSvg=(rare,id)=>`<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="coin-${id}" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${rare?'#ff9b86':'#fff0a3'}"/><stop offset=".48" stop-color="${rare?'#c43f37':'#e0a82e'}"/><stop offset="1" stop-color="${rare?'#7f1f2a':'#a66e16'}"/></linearGradient></defs><circle cx="32" cy="32" r="27" fill="url(#coin-${id})" stroke="${rare?'#6b2028':'#765134'}" stroke-width="4"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fff4dc" stroke-width="2"/><path d="M24 24h16M24 32h16M24 40h16" stroke="#fff4dc" stroke-width="3" stroke-linecap="round"/></svg>`;

export function openClickTheCoin(scene){
  const previous=scene.domForm;
  const previousFocus=document.activeElement;
  const root=element('section','cm-mini-overlay');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','cm-mini-title');root.tabIndex=-1;
  const panel=element('div','cm-mini-panel');
  const header=element('header','cm-mini-header');const title=element('h2','cm-mini-title','Click the Coin');title.id='cm-mini-title';
  const subtitle=element('p','cm-mini-subtitle','Collect coins to pay for hints.');const closeButton=panelButton('Close',()=>requestClose(),'secondary');closeButton.classList.add('cm-mini-close');header.append(title,subtitle,closeButton);
  const chips=element('div','cm-mini-stats');
  const stat=(name,value)=>{const chip=element('div','cm-mini-stat');chip.append(element('span','cm-mini-stat-label',name),element('strong','cm-mini-stat-value',value));chips.append(chip);return chip.querySelector('strong');};
  const timeValue=stat('Time',`${MINI_ROUND_SECONDS}s`),scoreValue=stat('Score','0'),comboValue=stat('Combo','×1'),bestValue=stat('Best',String(scene.progress.miniBest||0));
  const timeBar=element('div','cm-mini-timebar');timeBar.setAttribute('role','progressbar');timeBar.setAttribute('aria-label','Round time remaining');timeBar.setAttribute('aria-valuemin','0');timeBar.setAttribute('aria-valuemax',String(MINI_ROUND_SECONDS));timeBar.setAttribute('aria-valuenow',String(MINI_ROUND_SECONDS));const timeFill=element('span','');timeBar.append(timeFill);
  const arena=element('div','cm-mini-arena');arena.setAttribute('aria-label','Coin collection arena');
  const footer=element('footer','cm-mini-footer');const total=element('strong','','Coins: '+(scene.progress.coins||0)),round=element('span','','This round: +0'),live=element('span','cm-sr-only');live.setAttribute('aria-live','polite');footer.append(total,round,live);
  panel.append(header,chips,timeBar,arena,footer);root.append(panel);getOverlayRoot().append(root);
  let closed=false, phase='ready', score=0,combo=0,roundCoins=0,remaining=MINI_ROUND_SECONDS,countdownElapsed=0,elapsed=0,lastFrame=0,lastSpawn=0,coinSeq=0,active=[],coinPool=[],raf=0,paused=false,paid=false,roundStarted=false,lastAnnouncedBand=0;
  const miniSounds=new Set();
  const playMiniSfx=options=>{const sound=playSfx(scene,'sfx_coin',options);if(sound){miniSounds.add(sound);sound.once?.('complete',()=>miniSounds.delete(sound));}return sound;};
  const lifecycle=[];
  const updateTotal=()=>{total.textContent=`Coins: ${scene.progress.coins||0}`;};
  const updateScore=()=>{scoreValue.textContent=String(score);comboValue.textContent=combo>=10?'×3':combo>=5?'×2':'×1';round.textContent=`This round: +${roundCoins}`;const band=Math.floor(score/5);if(band>lastAnnouncedBand){lastAnnouncedBand=band;live.textContent=`Score ${score}`;}};
  const announce=text=>{live.textContent=text;};
  const getPosition=()=>({x:(Math.random()*.76+.12)*100,y:(Math.random()*.70+.15)*100});
  const spawnCoin=now=>{
    if(active.length>=MINI_MAX_ACTIVE)return;
    const rare=Math.random()<.1;let pos=null;
    for(let attempt=0;attempt<30;attempt++){
      const next=getPosition(),ok=active.every(item=>Math.hypot((next.x-item.x)*arena.clientWidth/100,(next.y-item.y)*arena.clientHeight/100)>82);
      if(ok){pos=next;break;}
    }
    if(!pos)return;
    const node=coinPool.pop()||element('button','cm-mini-coin');node.className='cm-mini-coin'+(rare?' is-rare':'');node.type='button';node.setAttribute('aria-label',rare?'Rare ruby coin, worth 3 points':'Gold coin, worth 1 point');node.innerHTML=coinSvg(rare,++coinSeq);
    const ring=element('span','cm-mini-coin-ring');node.append(ring);node.style.left=`${pos.x}%`;node.style.top=`${pos.y}%`;node.style.setProperty('--coin-life',`${rare?1000:1400}ms`);arena.append(node);
    const record={node,rare,value:rare?3:1,x:pos.x,y:pos.y,born:now,life:rare?1000:1400};active.push(record);
    node._miniRecord=record;
    if(!node._miniPointerHandler){node._miniPointerHandler=event=>{event.preventDefault();event.stopPropagation();if(node._miniRecord)collect(node._miniRecord);};node.addEventListener('pointerdown',node._miniPointerHandler);}
  };
  const releaseCoin=item=>{item.node._miniRecord=null;item.node.remove();item.node.replaceChildren();coinPool.push(item.node);};
  const popNumber=(item,value)=>{if(reducedMotion())return;const label=element('span','cm-mini-pop',`+${value}`);label.style.left=`${item.x}%`;label.style.top=`${item.y}%`;label.addEventListener('animationend',()=>label.remove(),{once:true});arena.append(label);};
  const sparkle=item=>{if(reducedMotion())return;for(let index=0;index<6;index++){const dot=element('i','cm-mini-sparkle');dot.style.left=`${item.x}%`;dot.style.top=`${item.y}%`;dot.style.setProperty('--spark-angle',`${index*60}deg`);dot.addEventListener('animationend',()=>dot.remove(),{once:true});arena.append(dot);}};
  const collect=item=>{
    if(phase!=='playing'||!active.includes(item))return;
    active=active.filter(coin=>coin!==item);releaseCoin(item);combo++;const multiplier=combo>=10?3:combo>=5?2:1;score+=item.value*multiplier;
    popNumber(item,item.value*multiplier);sparkle(item);playMiniSfx({rate:Math.min(1.8,1+combo*.035)});
    comboValue.parentElement.classList.remove('is-pulsing');void comboValue.parentElement.offsetWidth;comboValue.parentElement.classList.add('is-pulsing');updateScore();
  };
  const miss=item=>{active=active.filter(coin=>coin!==item);releaseCoin(item);combo=0;updateScore();};
  const clearCoins=()=>{active.slice().forEach(releaseCoin);active=[];};
  const statCard=(heading,value)=>{const box=element('div','cm-mini-result-stat');box.append(element('span','cm-mini-result-label',heading),element('strong','cm-mini-result-value',value));return box;};
  const finish=()=>{
    if(phase!=='playing'||paid)return;paid=true;phase='result';clearCoins();
    const earned=Math.min(MINI_MAX_COINS_PER_ROUND,Math.floor(score/MINI_CLICKS_PER_COIN));roundCoins=earned;
    const oldBest=Number(scene.progress.miniBest)||0,isBest=score>oldBest;scene.progress.miniBest=Math.max(oldBest,score);scene.progress.miniRounds=(Number(scene.progress.miniRounds)||0)+1;scene.progress.coins=(Number(scene.progress.coins)||0)+earned;
    updateTotal();updateScore();bestValue.textContent=String(scene.progress.miniBest);scene.save();if(earned){scene.animateCoinChange?.(earned);playMiniSfx();}
    const progressPanel=previous?.node;
    const savedCoins=progressPanel?.querySelector('[data-progress-stat="coins"] .cm-stat__value');if(savedCoins)savedCoins.textContent=String(scene.progress.coins);
    const savedBest=progressPanel?.querySelector('[data-progress-stat="mini-best"] .cm-stat__value');if(savedBest)savedBest.textContent=String(scene.progress.miniBest);
    announce(`Round finished. Score ${score}. Coins earned ${earned}.`);
    const result=element('section','cm-mini-result-card');result.setAttribute('aria-labelledby','cm-mini-result-title');result.append(element('h3','cm-mini-result-title',"Time’s up!"));
    const grid=element('div','cm-mini-result-grid');grid.append(statCard('Score',String(score)),statCard('Best',String(scene.progress.miniBest)),statCard('Coins earned',`+${earned}`),statCard('New total',String(scene.progress.coins)));result.append(grid);
    if(isBest)result.append(element('span','cm-mini-new-best','New best!'));
    if(earned===0)result.append(element('p','cm-mini-almost','Almost! Get 4 points for your first coin.'));
    const actions=element('div','cm-mini-result-actions');const again=panelButton('Play again',()=>{result.remove();startReady();},'primary');const done=panelButton('Close',()=>closeMini(true), 'secondary');actions.append(again,done);result.append(actions);arena.append(result);again.focus({preventScroll:true});
  };
  const pauseState=()=>{if(['playing','countdown'].includes(phase)&&!paused){paused=true;lastFrame=0;}};
  const resumeState=()=>{if(paused&&!document.hidden){paused=false;lastFrame=0;}};
  const onVisibility=()=>document.hidden?pauseState():resumeState();
  const onBlur=()=>pauseState(),onFocus=()=>resumeState();
  const countdown=element('div','cm-mini-ready');
  const showReady=()=>{countdown.replaceChildren(element('h3','','Ready?'),element('p','','Click the coins before they vanish. Rare red coins are worth 3.'),panelButton('Start',startCountdown,'primary'));arena.append(countdown);phase='ready';};
  const startReady=()=>{clearCoins();paid=false;roundStarted=false;score=0;combo=0;roundCoins=0;remaining=MINI_ROUND_SECONDS;elapsed=0;countdownElapsed=0;lastAnnouncedBand=0;timeValue.textContent='20s';scoreValue.textContent='0';comboValue.textContent='×1';round.textContent='This round: +0';timeFill.style.transform='scaleX(1)';arena.replaceChildren();showReady();};
  const startCountdown=()=>{if(phase!=='ready')return;phase='countdown';countdown.replaceChildren(element('h3','','3'));countdownElapsed=0;if(!arena.contains(countdown))arena.append(countdown);};
  const askLeave=()=>{
    if(phase==='playing'||phase==='countdown'){pauseState();openModal(scene,{title:'Leave this round?',message:'You will lose the coins from this round.',icon:'warning',cancelLabel:'Keep playing',confirmLabel:'Leave',destructive:true,onCancel:()=>{resumeState();root.focus({preventScroll:true});},onConfirm:({close:closeModal})=>{closeModal();closeMini(false);}});}
    else closeMini(true);
  };
  const requestClose=()=>{
    if(phase==='playing'||phase==='countdown')askLeave();else closeMini(true);
  };
  const onKey=e=>{
    e.stopPropagation();
    if([' ','Enter','Spacebar'].includes(e.key)){
      if(phase==='ready'){e.preventDefault();startCountdown();return;}
      if(phase==='playing'){e.preventDefault();const oldest=active.reduce((a,b)=>a.born<b.born?a:b,null);if(oldest)collect(oldest);return;}
    }
    if(e.key==='Escape'){e.preventDefault();askLeave();return;}
    if(e.key==='Tab'){
      const items=[...root.querySelectorAll('button:not(:disabled)')];if(!items.length)return;
      if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}
    }
  };
  const frame=now=>{
    if(closed)return;
    raf=requestAnimationFrame(frame);
    if(paused||document.hidden){lastFrame=now;return;}
    const dt=lastFrame?Math.min(80,now-lastFrame):0;lastFrame=now;
    if(phase==='countdown'){
      countdownElapsed+=dt;const number=3-Math.floor(countdownElapsed/1000);
      if(number>0)countdown.querySelector('h3').textContent=String(number);
      else {phase='playing';roundStarted=true;elapsed=0;remaining=MINI_ROUND_SECONDS;lastSpawn=now;countdown.remove();}
    }else if(phase==='playing'){
      elapsed+=dt;remaining=Math.max(0,MINI_ROUND_SECONDS-elapsed/1000);timeValue.textContent=`${Math.ceil(remaining)}s`;timeBar.setAttribute('aria-valuenow',String(Math.ceil(remaining)));timeFill.style.transform=`scaleX(${remaining/MINI_ROUND_SECONDS})`;
      active.slice().forEach(item=>{if(now-item.born>=item.life)miss(item);});
      const interval=700-(350*Math.min(1,elapsed/(MINI_ROUND_SECONDS*1000)));
      if(now-lastSpawn>=interval){spawnCoin(now);lastSpawn=now;}
      if(remaining<=0)finish();
    }
  };
  const onPointerDown=e=>{if(e.target===root)e.stopPropagation();};
  const closeMini=(keepCoins=true,restoreFocus=true)=>{
    if(closed)return;closed=true;cancelAnimationFrame(raf);clearCoins();miniSounds.forEach(sound=>sound.stop?.());miniSounds.clear();lifecycle.forEach(([target,type,handler,opts])=>target.removeEventListener(type,handler,opts));
    root.removeEventListener('keydown',onKey,true);root.removeEventListener('keyup',stopKey,true);root.removeEventListener('keypress',stopKey,true);root.removeEventListener('pointerdown',onPointerDown,true);root.remove();
    coinPool.forEach(node=>{if(node._miniPointerHandler)node.removeEventListener('pointerdown',node._miniPointerHandler);node._miniPointerHandler=null;});
    if(scene.domForm?.node===root)scene.domForm=previous||null;
    if(restoreFocus&&previous?.node?.isConnected)previous.node.querySelector('button:not(:disabled),input:not(:disabled)')?.focus({preventScroll:true});
    else if(restoreFocus&&previousFocus?.isConnected)previousFocus.focus?.({preventScroll:true});
    if(!keepCoins&&roundStarted&&phase==='playing')roundCoins=0;
  };
  const stopKey=e=>e.stopPropagation();
  root.addEventListener('keydown',onKey,true);root.addEventListener('keyup',stopKey,true);root.addEventListener('keypress',stopKey,true);root.addEventListener('pointerdown',onPointerDown,true);
  lifecycle.push([document,'visibilitychange',onVisibility]);lifecycle.push([window,'blur',onBlur]);lifecycle.push([window,'focus',onFocus]);lifecycle.forEach(([target,type,handler])=>target.addEventListener(type,handler));
  showReady();scene.domForm={node:root,destroy:()=>{closeMini(false,false);previous?.destroy?.();}};updateTotal();raf=requestAnimationFrame(frame);root.focus({preventScroll:true});
  if(window.CODEMASTER_DEBUG && !window.CodeMasterStage?.shouldRotate?.())checkMiniLayout(root,arena);
  return {root,close:requestClose};
}

function checkMiniLayout(root,arena){
  const panel=root.querySelector('.cm-mini-panel'),rect={left:panel.offsetLeft,top:panel.offsetTop,right:panel.offsetLeft+panel.offsetWidth,bottom:panel.offsetTop+panel.offsetHeight};
  if(rect.left<0||rect.right>root.clientWidth||rect.top<0||rect.bottom>root.clientHeight)console.warn('[Click the Coin] panel exceeds overlay bounds',rect);
  if(arena.clientWidth>720.5||Math.abs(arena.clientWidth/arena.clientHeight-16/9)>.03)console.warn('[Click the Coin] arena aspect ratio/layout issue',{width:arena.clientWidth,height:arena.clientHeight});
  const children=[...panel.children].filter(node=>getComputedStyle(node).display!=='none');
  const localRect=node=>({left:node.offsetLeft,top:node.offsetTop,right:node.offsetLeft+node.offsetWidth,bottom:node.offsetTop+node.offsetHeight});
  for(let i=0;i<children.length;i++)for(let j=i+1;j<children.length;j++){const a=localRect(children[i]),b=localRect(children[j]);if(children[i].offsetWidth&&children[j].offsetWidth&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)console.warn('[Click the Coin] layout overlap',children[i],children[j]);}
}
