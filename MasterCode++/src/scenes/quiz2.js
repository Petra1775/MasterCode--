import { duck, playSfx, unduck } from '../audio.js';
import { HINT_COST, PAK_YONG_REWARD, TOK_WAK_REWARD } from '../economy.js';
import { element, openModal, panelButton, getOverlayRoot } from '../ui/overlay.js';
import { openClickTheCoin } from '../minigame.js';
import { applyReward, canBuyHint } from '../gamelogic.js';
import { QUIZ } from '../quizData.js';
import { buildAttempt } from '../quizShuffle.js';
export { QUIZ };

export function quiz(stage) {
    const sourceQuestions=QUIZ[stage]||[];
    if(!sourceQuestions.length)return;
    let attempt=this.quizActiveAttempt;
    if(!attempt||attempt.stage!==stage||attempt.index>=sourceQuestions.length){
      attempt={stage,questions:buildAttempt(sourceQuestions),index:0,score:0};
      this.quizActiveAttempt=attempt;
      this.progress.quizAttempt={stage,index:0,score:0};
      this.save();
    }
    const questions=attempt.questions;
    const question=questions[attempt.index],title=stage===17?'Quiz 1 · Pak Yong':'Quiz 2 · Tok Wak';
    this.hud();
    this.backButton('Back to Kota Jelasin',()=>this.show(16,false));
    const validation=questions.map(item=>!!item&&typeof item.id==='string'&&!!item.id&&typeof item.prompt==='string'&&!!item.prompt.trim()&&Array.isArray(item.options)&&item.options.length===4&&new Set(item.options.map(option=>option.id)).size===4&&item.options.every(option=>typeof option.id==='string'&&option.id&&typeof option.text==='string'&&option.text.trim())&&item.options.filter(option=>option.id===item.correctOptionId).length===1&&typeof item.why==='string'&&!!item.why.trim()&&typeof item.hint==='string'&&!!item.hint.trim());
    const validQuestion=!!validation[attempt.index];
    if(window.CODEMASTER_DEBUG)console.info('Quiz data validation',stage,validation);
    validation.forEach((valid,index)=>{if(!valid)console.warn('Invalid quiz question data',stage,index,questions[index]);});
    const root=element('div','cm-quiz-overlay');root.setAttribute('role','region');root.setAttribute('aria-label',title);
    const panel=element('section','cm-quiz-panel');panel.tabIndex=-1;
    const header=element('header','cm-quiz-header');
    const heading=element('h2','cm-quiz-title',`${title}  ${attempt.index+1}/${questions.length}`);
    const difficulty=element('span',`cm-quiz-difficulty ${stage===17?'is-easy':'is-medium'}`,stage===17?'Easy':'Medium');
    const stats=element('div','cm-quiz-stats',`Score ${attempt.score}/${questions.length} · Lives ${this.progress.hearts}`);
    header.append(heading,difficulty,stats);
    const body=element('div','cm-quiz-body');
    const footer=element('footer','cm-quiz-footer');
    const hintRow=element('div','cm-quiz-hint-row');
    const hintId=question?.id,owned=!!this.progress.hintsBought?.[hintId],hasCoins=Number(this.progress.coins||0)>=HINT_COST,affordable=canBuyHint(this.progress).allowed;
    const hintLabel=owned?'View hint':(!hasCoins||!affordable?'Not enough coins':'Hint · 5 coins');
    const hintButton=panelButton(hintLabel,()=>openQuestionHint(this,question),'secondary');hintButton.classList.add('cm-quiz-hint');
    hintRow.append(hintButton);
    if(!owned&&(!hasCoins||!affordable))hintRow.append(panelButton('Earn coins',()=>openClickTheCoin(this),'primary'));
    const next=panelButton(attempt.index===questions.length-1?'Finish':'Next →',()=>{if(selected===null)return;this.domForm?.destroy?.();recordQuizAnswer(this,stage,selected,question.correctOptionId);},'primary');next.disabled=true;next.classList.add('cm-quiz-next');
    footer.append(hintRow,next);
    const destroy=()=>{root.remove();if(this.domForm?.node===root)this.domForm=null;document.removeEventListener('keydown',onKey,true);};
    let selected=null;
    const renderFallback=()=>{
      const card=element('section','cm-quiz-feedback is-error');card.append(element('h3','cm-quiz-feedback__title','This question could not be loaded.'));
      const actions=element('div','cm-quiz-fallback-actions');
      actions.append(panelButton('Reload question',()=>this.show(stage,false),'primary'),panelButton('Back',()=>this.show(16,false),'secondary'));card.append(actions);body.replaceChildren(card);
    };
    if(validQuestion){
      try{
        const prompt=element('p','cm-quiz-question',question.prompt);body.append(prompt);
        if(question.code)body.append(element('pre','cm-quiz-code',question.code));
        const options=element('div','cm-quiz-options');
        const feedback=element('section','cm-quiz-feedback');feedback.setAttribute('aria-live','polite');feedback.append(element('div','cm-quiz-feedback__head',''),element('p','cm-quiz-feedback__answer',''),element('p','cm-quiz-feedback__why',''));
        question.options.forEach((option,index)=>{
          const letter=String.fromCharCode(65+index),button=element('button','cm-quiz-option');button.type='button';button.dataset.choice=String(index);button.dataset.optionId=option.id;button.setAttribute('aria-label',`Option ${letter}. ${option.text}`);
          button.append(element('span','cm-quiz-option__letter',letter),element('span','cm-quiz-option__copy',option.text),element('span','cm-quiz-option__mark',''));
          button.addEventListener('click',()=>{
            if(selected!==null)return;selected=option.id;const correct=selected===question.correctOptionId;playSfx(this,correct?'sfx_correct':'sfx_wrong');
            options.querySelectorAll('button').forEach(answerButton=>{answerButton.disabled=true;const answerId=answerButton.dataset.optionId;if(answerId===question.correctOptionId){answerButton.classList.add('is-correct');answerButton.querySelector('.cm-quiz-option__mark').textContent='✓';}else if(answerId===selected){answerButton.classList.add('is-wrong');answerButton.querySelector('.cm-quiz-option__mark').textContent='×';}});
            feedback.classList.add('is-visible',correct?'is-success':'is-error');feedback.querySelector('.cm-quiz-feedback__head').textContent=correct?'✓  Correct!':'!  Not quite';feedback.querySelector('.cm-quiz-feedback__answer').textContent=`Answer: ${question.options.find(answerOption=>answerOption.id===question.correctOptionId).text}`;feedback.querySelector('.cm-quiz-feedback__why').textContent=question.why;next.disabled=false;
          });options.append(button);
        });
        body.append(options,feedback);
      }catch(error){console.error('Quiz question render failed:',error);renderFallback();}
    }else{console.warn('Invalid quiz question data',stage,attempt.index,question);renderFallback();}
    panel.append(header,body,footer);root.append(panel);getOverlayRoot().append(root);
    const onKey=event=>{if(!root.isConnected)return;event.stopPropagation();if(/^[1-4a-d]$/i.test(event.key)&&selected===null){event.preventDefault();const i=/^[1-4]$/.test(event.key)?Number(event.key)-1:event.key.toLowerCase().charCodeAt(0)-97;optionsButton(i)?.click();}else if(event.key==='Enter'&&selected!==null&&!next.disabled){event.preventDefault();next.click();}else if(['a','b','c','d','1','2','3','4','Enter'].includes(event.key)){event.preventDefault();}};
    const stopKeyup=event=>event.stopPropagation();
    const optionsButton=i=>body.querySelector(`.cm-quiz-option[data-choice="${i}"]`);
    document.addEventListener('keydown',onKey,true);
    document.addEventListener('keyup',stopKeyup,true);
    document.addEventListener('keypress',stopKeyup,true);
    const cleanupKeys=()=>{document.removeEventListener('keydown',onKey,true);document.removeEventListener('keyup',stopKeyup,true);document.removeEventListener('keypress',stopKeyup,true);};
    const oldDestroy=destroy;
    this.domForm={node:root,destroy:()=>{cleanupKeys();oldDestroy();}};
    if(window.CODEMASTER_DEBUG)requestAnimationFrame(()=>{const rows=[panel,header,body,footer].map(node=>({name:node.className,height:node.offsetHeight}));if(rows.some(row=>row.height<=0))console.warn('Quiz row height issue',rows);});
}

function openQuestionHint(scene, question) {
  const id=question.id, hint=question.hint, bought=!!scene.progress.hintsBought?.[id];
  if (!bought && !canBuyHint(scene.progress).allowed) {
    const hasCoins=Number(scene.progress.coins||0)>=HINT_COST;
    openModal(scene,{title:hasCoins?'Save your coins':'Not enough coins',message:hasCoins?'Save your coins: you still need them for the Kijang and the boat ticket.':'You need 5 coins to buy this hint.',detail:`Coins available: ${scene.progress.coins||0}`,confirmLabel:'Got it',icon:'warning',extraActions:[{label:'Earn coins',variant:'primary',onClick:()=>openClickTheCoin(scene)}]});return;
  }
  if (!bought && scene.progress.coins < HINT_COST) {
    openModal(scene,{title:'Not enough coins',message:'You need 5 coins to buy this hint.',detail:`Coins available: ${scene.progress.coins||0}`,confirmLabel:'Got it',icon:'warning',extraActions:[{label:'Earn coins',variant:'primary',onClick:()=>openClickTheCoin(scene)}]});return;
  }
  if (bought) { openHint(scene,hint);return; }
  openModal(scene,{title:'Buy a hint?',message:`This costs 5 coins. You have ${scene.progress.coins||0} coins.`,confirmLabel:'Buy hint (5 coins)',cancelLabel:'Cancel',icon:'coin',onConfirm:async ({close})=>{
    if(!scene.progress.hintsBought)scene.progress.hintsBought={};
    if(Number(scene.progress.coins||0)<HINT_COST||!canBuyHint(scene.progress,HINT_COST).allowed)return {keepOpen:true,confirmLabel:'Not enough coins'};
    if(!applyReward(scene.progress,{key:`hint:quiz:${id}`,coins:-HINT_COST}))return {keepOpen:true,confirmLabel:'Already purchased'};
    scene.progress.hintsBought[id]=true;scene.progress.hintsUsed=(scene.progress.hintsUsed||0)+1;
    scene.save();playSfx(scene,'sfx_coin');scene.animateCoinChange?.(-HINT_COST);
    close();openHint(scene,hint);
  }});
}

function openHint(scene,hint) {
  openModal(scene,{title:'Hint',message:hint,detail:`Coins left: ${scene.progress.coins||0}`,icon:'lightbulb',confirmLabel:'Got it'});
}

export function answer(stage, choice, correct, question, choiceButtons) {
    // Retained for the scene facade; quiz answers now render inside the DOM panel.
    if(this.domForm?.node?.classList.contains('cm-quiz-overlay'))return;
    const activeQuestion=this.quizActiveAttempt?.questions?.[this.quizActiveAttempt.index];
    const correctId=typeof correct==='string'?correct:activeQuestion?.options?.[Number(correct)]?.id;
    return recordQuizAnswer(this,stage,choice,correctId);
}

function checkQuizLayout(stage,panelX,questionX,choiceStart){
  const zones={
    panel:{x:panelX-255,y:85,w:510,h:570},
    hud:{x:0,y:0,w:1280,h:64},
    back:stage===21?{x:1005,y:64,w:190,h:36}:{x:55,y:64,w:190,h:36},
    art:stage===21?{x:540,y:70,w:740,h:650}:{x:0,y:70,w:735,h:650},
    prompt:{x:questionX,y:185,w:430,h:46},
    answers:{x:panelX-223,y:choiceStart-26,w:446,h:238},
    hint:{x:panelX-110,y:559,w:220,h:42},
    score:{x:panelX-150,y:605,w:300,h:30}
  };
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  for(const name of ['hud','back','art'])if(overlap(zones.panel,zones[name]))console.warn(`[quiz layout] screen ${stage}: panel intersects ${name}`,zones.panel,zones[name]);
  for(const [a,b] of [['answers','hint'],['hint','score'],['prompt','answers']])if(overlap(zones[a],zones[b]))console.warn(`[quiz layout] screen ${stage}: ${a} intersects ${b}`,zones[a],zones[b]);
}

function recordQuizAnswer(scene, stage, choice, correct) {
    const questions = QUIZ[stage] || [];
    let attempt = scene.quizActiveAttempt;
    if (!attempt || attempt.stage !== stage) attempt = { stage, questions: buildAttempt(questions), index: 0, score: 0 };
    scene.quizActiveAttempt=attempt;
    attempt.index = Number(attempt.index) || 0; attempt.score = Number(attempt.score) || 0;
    const activeQuestion=attempt.questions[attempt.index];
    const selectedId=typeof choice==='string'&&activeQuestion.options.some(option=>option.id===choice)?choice:activeQuestion.options[Number(choice)]?.id;
    if (selectedId === correct) attempt.score += 1;
    attempt.index += 1;
    scene.progress.quizAttempt = {stage,index:attempt.index,score:attempt.score};
    if (attempt.index < attempt.questions.length) { scene.save(); scene.show(stage, false); return; }
    const score = attempt.score, total = attempt.questions.length;
    scene.quizActiveAttempt=null;
    scene.progress.quizAttempt = null;
    if (score < total) { scene.save(); scene.showQuizRetryPopup(stage, score, total); return; }
    if (stage === 17) {
        const firstClear=applyReward(scene.progress,{key:'quiz:pakYong:perfect',coins:PAK_YONG_REWARD,xp:100});
        if(firstClear){scene.complete('pakYong');scene.progress.badges||=[];if(!scene.progress.badges.includes('Functions High Skill'))scene.progress.badges.push('Functions High Skill');playSfx(scene,'sfx_coin');}
        scene.progress.q17 = total; scene.save();
        showQuizRewardPopup(scene, 'Quiz 1 complete!', `You earned ${PAK_YONG_REWARD} coins from Pak Yong.`, 16); return;
    }
    if (stage === 21) {
        const firstClear=applyReward(scene.progress,{key:'quiz:tokWak:perfect',coins:TOK_WAK_REWARD,xp:50,item:'Bunga Melur'});
        scene.progress.q21 = total;
        if(firstClear)scene.complete('bunga');
        scene.save();
        showQuizRewardPopup(scene, 'Quiz 2 complete!', `You earned ${TOK_WAK_REWARD} coins and received Bunga Melur from Tok Wak.`, 16, 'bunga_melur');
    }
}

export function showQuizRewardPopup(scene, title, reward, nextScreen, itemTexture = null) {
    playSfx(scene,'sfx_coin');
    const tokWakReward=scene.screen===21&&itemTexture==='bunga_melur';
    if(tokWakReward)duck(scene,.4);
    scene.ui.add(scene.add.rectangle(640,360,1280,720,0x111820,.5).setInteractive());
    scene.rounded(640,360,700,360,0xfff4dc,0x986b3f);
    scene.text(640,255,title,30,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);
    if(itemTexture&&scene.textures.exists(itemTexture)){scene.ui.add(scene.add.image(640,325,itemTexture).setDisplaySize(66,66));scene.text(640,385,reward,19,'#4b2d22',{align:'center',wordWrap:{width:590}}).setOrigin(.5);}
    else scene.text(640,340,reward,21,'#4b2d22',{align:'center',wordWrap:{width:590}}).setOrigin(.5);
    const continueAfterReward=()=>{scene.show(nextScreen,false);if(tokWakReward)unduck(scene);};
    scene.button(640,455,220,50,'Continue',continueAfterReward); scene.confirmAction=continueAfterReward;
}

export function showQuizRetryPopup(scene, stage, score, total) {
    scene.rounded(640,360,680,330,0xf2dfb8,0x8d6034);
    scene.text(640,250,'Try again',30,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);
    scene.text(640,310,`Score: ${score}/${total}. You need all ${total} correct answers to pass.`,19,'#4b2d22',{align:'center',wordWrap:{width:560}}).setOrigin(.5);
    scene.text(640,365,`Lives remaining: ${scene.progress.hearts}. Retrying costs one life.`,17,'#765334',{align:'center'}).setOrigin(.5);
    const retry=()=>{scene.progress.hearts=Math.max(0,(scene.progress.hearts||0)-1);scene.quizActiveAttempt=null;if(scene.progress.hearts===0){scene.progress.quizAttempt=null;scene.save();scene.show(18,false);return;}scene.progress.quizAttempt={stage,index:0,score:0};scene.save();scene.show(stage,false);};
    scene.button(640,440,270,50,'Try Again (-1 life)',retry); scene.confirmAction=retry;
}
