import { duck, playSfx, unduck } from '../audio.js';
import { HINT_COST, PAK_YONG_REWARD, TOK_WAK_REWARD, canBuyHint } from '../economy.js';
import { element, openModal, panelButton, getOverlayRoot } from '../ui/overlay.js';
import { openClickTheCoin } from '../minigame.js';

// Question tuple: prompt, choices, correct choice index, explanation, optional code sample.
export const QUIZ = {
  17: [
    ['What is modular programming?', ['Breaking a program into smaller, manageable functions or modules', 'Writing the whole program inside main()', 'Using only global variables', 'Writing code without any variables'], 0, 'Modular programming splits a program into functions that each do one job.',null,'py-modular','Think of splitting one big job into small shops, each with one task.'],
    ['What is a function?', ['A collection of statements that performs a task', 'A variable that stores a number', 'A file that stores the program', 'A symbol that repeats code'], 0, 'A function groups statements that perform one task.',null,'py-function','It is a named group of statements that performs one task.'],
    ['What is a benefit of modular programming?', ['It improves maintainability and simplifies writing programs', 'It makes every program run faster', 'It removes the need for variables', 'It avoids using main()'], 0, 'Smaller functions are easier to write, test and change.',null,'py-benefit','Think about how easy the program is to maintain and write, not about speed.'],
    ['Which Computational Thinking technique breaks a big problem into smaller sub-problems?', ['decomposition', 'abstraction', 'pattern recognition', 'evaluation'], 0, 'Decomposition splits a problem into parts; in code each part often becomes a function.',null,'py-decomposition','Which technique splits one big problem into smaller parts?'],
    ['Which of these is a built-in (library) function in C++?', ['sqrt()', 'InputData()', 'calWages()', 'greeting()'], 0, 'sqrt() comes with C++ through <cmath>; the other names are written by programmers.',null,'py-library','Built-in means C++ already provides it, for example through <cmath>.'],
    ['A function that the programmer writes is called a…', ['user-defined function', 'built-in function', 'library function', 'header function'], 0, 'User-defined functions are written by you for a custom job.',null,'py-userdefined','Who writes this kind of function: C++ or the programmer?'],
    ['Which are the three main rules in writing a function?', ['Declaration, calling and definition', 'Input, process and output', 'Global, local and static', 'Include, compile and run'], 0, 'You declare the function, call it and provide its definition.',null,'py-three-rules','You announce it, use it, and describe what it does.'],
    ['Which is the correct declaration of InputData with no parameter and no return value?', ['void InputData();', 'void InputData', 'InputData();', 'function InputData();'], 0, 'A declaration has a return type, name, parentheses and a semicolon, but no body.',null,'py-declaration','Look for the type, name, parentheses and a semicolon, without a body.'],
    ['Inside main(), which statement calls InputData?', ['InputData();', 'void InputData();', 'void InputData() {', 'return InputData;'], 0, 'A call is the function name followed by parentheses.',null,'py-call','A call is the function name followed by parentheses, with no type in front.'],
    ['Which keyword sends a value back to the place that called the function?', ['return', 'send', 'output', 'back'], 0, 'return hands the value back to the caller.',null,'py-return','One keyword hands a value back to the caller.']
  ],
  21: [
    ['What is printed by this program?', ['50', '60', '10', 'Compile error'], 0, 'score is passed by value, so addBonus() changes only its own copy; the original remains 50.', 'void addBonus(int score) { score = score + 10; }\nint main() { int score = 50; addBonus(score); cout << score; }','tw-value','A by-value parameter receives a copy. Does changing the copy change the original?'],
    ['Assume #include <cmath>. What is printed by cout << pow(2, 3) + sqrt(16);?', ['12', '14', '20', '10'], 0, 'pow(2, 3) is 8 and sqrt(16) is 4, so 8 + 4 = 12.', 'cout << pow(2, 3) + sqrt(16);','tw-library-calc','Work out pow(2, 3) and sqrt(16) separately, then add them.'],
    ['A function must receive a rectangle’s length and width and return its area to main(), where it is printed. Which declaration is most appropriate?', ['float calArea(float length, float width);', 'void calArea(float length, float width);', 'float calArea();', 'void calArea();'], 0, 'Parameters bring the values in and the float return type gives the area back to main().','float calArea(float length, float width);','tw-area','Values come IN through parameters and the result comes OUT through the return type.'],
    ['What is printed by this program?', ['10', '5', '15', 'Compile error'], 0, 'show() uses the global total. main()’s local total is valid only inside main().', 'int total = 10;\nvoid show() { cout << total; }\nint main() { int total = 5; show(); }','tw-scope','Which total can show() see: the one inside main() or the one outside all functions?'],
    ['What happens in this program?', ['Compile error: greet() is called before it is declared', 'It prints Hello', 'It prints nothing', 'It crashes while running'], 0, 'Add void greet(); above main(), or define greet() before main(), so the compiler knows the function.', 'int main() { greet(); }\nvoid greet() { cout << "Hello"; }','tw-greet','The compiler reads from top to bottom. Is greet() known when main() calls it?']
  ]
};

export function quiz(stage) {
    const questions=QUIZ[stage]||[];
    if(!questions.length)return;
    let attempt=this.progress.quizAttempt;
    if(!attempt||attempt.stage!==stage||attempt.index>=questions.length){attempt={stage,index:0,score:0};this.progress.quizAttempt=attempt;this.save();}
    const question=questions[attempt.index],title=stage===17?'Quiz 1 · Pak Yong':'Quiz 2 · Tok Wak';
    this.hud();
    this.backButton('Back to Kota Jelasin',()=>this.show(16,false));
    const validation=questions.map(item=>Array.isArray(item)&&typeof item[0]==='string'&&Array.isArray(item[1])&&item[1].length===4&&Number.isInteger(item[2])&&item[2]>=0&&item[2]<4&&typeof item[3]==='string'&&item[3].trim()&&typeof item[6]==='string'&&item[6].trim());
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
    const hintId=question?.[5],owned=!!this.progress.hintsBought?.[hintId],hasCoins=Number(this.progress.coins||0)>=HINT_COST,affordable=canBuyHint(this.progress);
    const hintLabel=owned?'View hint':(!hasCoins||!affordable?'Not enough coins':'Hint · 5 coins');
    const hintButton=panelButton(hintLabel,()=>openQuestionHint(this,question),'secondary');hintButton.classList.add('cm-quiz-hint');
    hintRow.append(hintButton);
    if(!owned&&(!hasCoins||!affordable))hintRow.append(panelButton('Earn coins',()=>openClickTheCoin(this),'primary'));
    const next=panelButton(attempt.index===questions.length-1?'Finish':'Next →',()=>{if(selected===null)return;this.domForm?.destroy?.();recordQuizAnswer(this,stage,selected,question[2]);},'primary');next.disabled=true;next.classList.add('cm-quiz-next');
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
        const prompt=element('p','cm-quiz-question',question[0]);body.append(prompt);
        if(question[4])body.append(element('pre','cm-quiz-code',question[4]));
        const options=element('div','cm-quiz-options');
        const feedback=element('section','cm-quiz-feedback');feedback.setAttribute('aria-live','polite');feedback.append(element('div','cm-quiz-feedback__head',''),element('p','cm-quiz-feedback__answer',''),element('p','cm-quiz-feedback__why',''));
        question[1].forEach((copy,index)=>{
          const button=element('button','cm-quiz-option');button.type='button';button.dataset.choice=String(index);
          button.append(element('span','cm-quiz-option__letter',String.fromCharCode(65+index)),element('span','cm-quiz-option__copy',copy),element('span','cm-quiz-option__mark',''));
          button.addEventListener('click',()=>{
            if(selected!==null)return;selected=index;const correct=Number(index)===Number(question[2]);playSfx(this,correct?'sfx_correct':'sfx_wrong');
            options.querySelectorAll('button').forEach((option,i)=>{option.disabled=true;if(i===Number(question[2])){option.classList.add('is-correct');option.querySelector('.cm-quiz-option__mark').textContent='✓';}else if(i===selected){option.classList.add('is-wrong');option.querySelector('.cm-quiz-option__mark').textContent='×';}});
            feedback.classList.add('is-visible',correct?'is-success':'is-error');feedback.querySelector('.cm-quiz-feedback__head').textContent=correct?'✓  Correct!':'!  Not quite';feedback.querySelector('.cm-quiz-feedback__answer').textContent=`Answer: ${question[1][question[2]]}`;feedback.querySelector('.cm-quiz-feedback__why').textContent=question[3];next.disabled=false;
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
    if(window.CODEMASTER_DEBUG)requestAnimationFrame(()=>{const rows=[panel,header,body,footer].map(node=>({name:node.className,height:node.getBoundingClientRect().height}));if(rows.some(row=>row.height<=0))console.warn('Quiz row height issue',rows);});
}

function openQuestionHint(scene, question) {
  const id=question[5], hint=question[6], bought=!!scene.progress.hintsBought?.[id];
  if (!bought && !canBuyHint(scene.progress)) {
    const hasCoins=Number(scene.progress.coins||0)>=HINT_COST;
    openModal(scene,{title:hasCoins?'Save your coins':'Not enough coins',message:hasCoins?'Save your coins: you still need them for the Kijang and the boat ticket.':'You need 5 coins to buy this hint.',detail:`Coins available: ${scene.progress.coins||0}`,confirmLabel:'Got it',icon:'warning',extraActions:[{label:'Earn coins',variant:'primary',onClick:()=>openClickTheCoin(scene)}]});return;
  }
  if (!bought && scene.progress.coins < HINT_COST) {
    openModal(scene,{title:'Not enough coins',message:'You need 5 coins to buy this hint.',detail:`Coins available: ${scene.progress.coins||0}`,confirmLabel:'Got it',icon:'warning',extraActions:[{label:'Earn coins',variant:'primary',onClick:()=>openClickTheCoin(scene)}]});return;
  }
  if (bought) { openHint(scene,hint);return; }
  openModal(scene,{title:'Buy a hint?',message:`This costs 5 coins. You have ${scene.progress.coins||0} coins.`,confirmLabel:'Buy hint (5 coins)',cancelLabel:'Cancel',icon:'coin',onConfirm:async ({close})=>{
    if(!scene.progress.hintsBought)scene.progress.hintsBought={};
    scene.progress.coins-=HINT_COST;scene.progress.hintsBought[id]=true;scene.progress.hintsUsed=(scene.progress.hintsUsed||0)+1;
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
    return recordQuizAnswer(this,stage,choice,correct);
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
    let attempt = scene.progress.quizAttempt;
    if (!attempt || attempt.stage !== stage) attempt = { stage, index: 0, score: 0 };
    attempt.index = Number(attempt.index) || 0; attempt.score = Number(attempt.score) || 0;
    if (Number(choice) === Number(correct)) attempt.score += 1;
    attempt.index += 1; scene.progress.quizAttempt = attempt;
    if (attempt.index < questions.length) { scene.save(); scene.show(stage, false); return; }
    const score = attempt.score, total = questions.length;
    scene.progress.quizAttempt = null;
    if (score < total) { scene.save(); scene.showQuizRetryPopup(stage, score, total); return; }
    if (stage === 17) {
        if (!scene.progress.completed.includes('pakYong')) {
            scene.progress.coins += PAK_YONG_REWARD; scene.progress.xp += 100; scene.complete('pakYong');
            const legacyBadge = ['P','o','i','n','t','e','r',' ','A','d','e','p','t'].join('');
            if (!scene.progress.badges.includes('Function Adept') && !scene.progress.badges.includes(legacyBadge)) { scene.progress.badges.push('Function Adept'); playSfx(scene,'sfx_coin'); }
        }
        scene.progress.q17 = total; scene.save();
        showQuizRewardPopup(scene, 'Quiz 1 complete!', `You earned ${PAK_YONG_REWARD} coins from Pak Yong.`, 16); return;
    }
    if (stage === 21) {
        if (!scene.progress.completed.includes('bunga')) { scene.progress.coins += TOK_WAK_REWARD; scene.progress.xp += 50; }
        scene.progress.q21 = total;
        if (!scene.progress.inventory.includes('Bunga Melur')) scene.progress.inventory.push('Bunga Melur');
        scene.complete('bunga'); scene.save();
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
    const retry=()=>{scene.progress.hearts=Math.max(0,(scene.progress.hearts||0)-1);if(scene.progress.hearts===0){scene.progress.quizAttempt=null;scene.save();scene.show(18,false);return;}scene.progress.quizAttempt={stage,index:0,score:0};scene.save();scene.show(stage,false);};
    scene.button(640,440,270,50,'Try Again (-1 life)',retry); scene.confirmAction=retry;
}
