import { playSfx } from '../audio.js';
import { CODING_HINT_COST } from '../economy.js';
import { element, getOverlayRoot, openModal, panelButton } from '../ui/overlay.js';
import { openClickTheCoin } from '../minigame.js';
import { applyReward, canBuyHint } from '../gamelogic.js';

const REVEAL_ANSWER_AFTER_WRONG = 3;
const HINTS = {
  0: ['A declaration states the return type, name and parameters, and ends with a semicolon.', 'The function takes no parameters and returns no value. Add only its declaration above main().', 'Use the function name blowSerunai and return type void.'],
  1: ['The function returns a value. Store it in the variable already declared in main().', 'Call noteNumber with parentheses, then use assignment and a semicolon.', 'The existing variable is note. Do not write its type again.'],
  2: ['The call sends two values: 8 hours and a rate of 5.', 'The function returns an integer. Its definition needs two integer parameters.', 'The return expression multiplies the two parameters; their names are your choice.']
};
const EXPLANATIONS = {
  0: 'A declaration tells the compiler the return type, name and parameters before main() calls the function.',
  1: 'noteNumber() returns 5. Assigning that value to note lets main() use it in the output statement.',
  2: 'The call passes 8 and 5 by value. calWages receives copies in its parameters, returns their product (40), and main() stores that result in total.'
};

function starterFor(taskIndex) {
  return [
`#include <iostream>
using namespace std;

// TODO: Write the declaration of blowSerunai here (no parameter, no return value).

int main() {
    blowSerunai();
    return 0;
}

void blowSerunai() {
    cout << "The serunai sounds!" << endl;
}`,
`#include <iostream>
using namespace std;

int noteNumber();

int main() {
    int note;
    // TODO: Call noteNumber() and store the value it returns in note.
    cout << "Note: " << note << endl;
    return 0;
}

int noteNumber() {
    return 5;
}`,
`#include <iostream>
using namespace std;

int calWages(int hours, int rate);

int main() {
    int total;
    // TODO: Call calWages() with 8 hours and a rate of 5, and store the result in total.
    cout << "Wage: RM" << total << endl;
    return 0;
}

// TODO: Write the definition of calWages(). It returns hours multiplied by rate.`
  ][taskIndex] || '';
}

function withoutComments(source) {
  let out = '', state = 'code', quote = '', escaped = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i], next = source[i + 1];
    if (state === 'line') { if (char === '\n') { out += '\n'; state = 'code'; } else out += ' '; continue; }
    if (state === 'block') { if (char === '*' && next === '/') { out += '  '; i += 1; state = 'code'; } else out += char === '\n' ? '\n' : ' '; continue; }
    if (state === 'string') { out += char; if (escaped) escaped = false; else if (char === '\\') escaped = true; else if (char === quote) state = 'code'; continue; }
    if ((char === '"' || char === "'") && state === 'code') { state = 'string'; quote = char; out += char; continue; }
    if (char === '/' && next === '/') { out += '  '; i += 1; state = 'line'; continue; }
    if (char === '/' && next === '*') { out += '  '; i += 1; state = 'block'; continue; }
    out += char;
  }
  return out;
}

function braceBody(source, openIndex) {
  if (openIndex < 0 || source[openIndex] !== '{') return '';
  let depth = 0;
  for (let i = openIndex; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}' && --depth === 0) return source.slice(openIndex + 1, i);
  }
  return '';
}

function inspectTask(taskIndex, source) {
  const code = withoutComments(source);
  const mainPattern = /\b(?:int|void)\s+main\s*\([^)]*\)\s*\{/;
  if (taskIndex === 0) {
    const declaration = /\bvoid\s+blowSerunai\s*\(\s*(?:void\s*)?\)\s*;/g.exec(code);
    const mainAt = code.search(/\b(?:int|void)\s+main\s*\(/);
    const definition = /\bvoid\s+blowSerunai\s*\(\s*(?:void\s*)?\)\s*\{/g.exec(code);
    return { declaration: !!declaration && (mainAt < 0 || declaration.index < mainAt), definition: !!definition && (mainAt < 0 || definition.index > mainAt), code };
  }
  if (taskIndex === 1) {
    const mainMatch = mainPattern.exec(code);
    const mainBody = mainMatch ? braceBody(code, mainMatch.index + mainMatch[0].lastIndexOf('{')) : '';
    const declared = new Set([...mainBody.matchAll(/\bint\s+([A-Za-z_]\w*)\b/g)].map(match => match[1]));
    const assignment = /\b([A-Za-z_]\w*)\s*=\s*noteNumber\s*\(\s*\)\s*;/.exec(mainBody);
    const redeclared = !!assignment && new RegExp(`\\bint\\s+${assignment[1]}\\s*=`).test(mainBody);
    return { assignment: !!assignment && declared.has(assignment[1]) && !redeclared, called: /\bnoteNumber\s*\(/.test(mainBody), declared: declared.size > 0, code, mainBody };
  }
  const mainMatch = mainPattern.exec(code);
  const mainBody = mainMatch ? braceBody(code, mainMatch.index + mainMatch[0].lastIndexOf('{')) : '';
  const declared = new Set([...mainBody.matchAll(/\bint\s+([A-Za-z_]\w*)\b/g)].map(match => match[1]));
  const callMatch = /\b([A-Za-z_]\w*)\s*=\s*calWages\s*\(\s*8\s*,\s*5\s*\)\s*;/.exec(mainBody);
  const redeclaredCallTarget = !!callMatch && new RegExp(`\\bint\\s+${callMatch[1]}\\s*=`).test(mainBody);
  const call = !!callMatch && declared.has(callMatch[1]) && !redeclaredCallTarget;
  const definitionPattern = /\bint\s+calWages\s*\(\s*int\s+([A-Za-z_]\w*)\s*,\s*int\s+([A-Za-z_]\w*)\s*\)\s*\{/g;
  const definition = definitionPattern.exec(code);
  const body = definition ? braceBody(code, definition.index + definition[0].lastIndexOf('{')) : '';
  const [first, second] = definition ? [definition[1], definition[2]] : ['', ''];
  const multiplication = definition && new RegExp(`\\breturn\\s+(?:${first}\\s*\\*\\s*${second}|${second}\\s*\\*\\s*${first})\\s*;`).test(body);
  const declaration = /\bint\s+calWages\s*\(\s*int\s+[A-Za-z_]\w*\s*,\s*int\s+[A-Za-z_]\w*\s*\)\s*;/;
  const signatureMatches = !!definition && declaration.test(code);
  return { call, definition: !!definition, multiplication: !!multiplication, signatureMatches, code, mainBody, body, target: callMatch?.[1], parameters: [first, second] };
}

function taskDefinitions() {
  return [
    { id:'function-declaration', title: '1 of 3 · Declare a function', instruction: 'Add the function declaration at the marked TODO. The call and definition are already provided.', answer: 'void blowSerunai();', why: EXPLANATIONS[0],
      check: code => { const state=inspectTask(0,code); return state.declaration && state.definition; },
      checklist: state => [['declaration','Declaration found',state.declaration],['signature','Return type is void, no parameter',state.declaration],['position','Written before main()',state.declaration]] },
    { id:'returned-value', title: '2 of 3 · Use a returned value', instruction: 'At the marked TODO, call noteNumber() and store the value it returns in the existing variable note.', answer: 'note = noteNumber();', why: EXPLANATIONS[1],
      check: code => inspectTask(1,code).assignment,
      checklist: state => [['call','noteNumber() is called',state.called],['store','Returned value is stored in a variable',state.assignment],['variable','The existing variable is used',state.assignment]] },
    { id:'cal-wages', title: '3 of 3 · Build a function for a daily-life problem', instruction: 'At the first TODO, call calWages() with 8 hours and a rate of 5, then store the result in total. At the second TODO, define calWages() with two int parameters and return their product.', answer: 'total = calWages(8, 5);\n\nint calWages(int hours, int rate) {\n    return hours * rate;\n}', why: EXPLANATIONS[2],
      check: code => { const state=inspectTask(2,code); return state.call && state.definition && state.multiplication && state.signatureMatches; },
      checklist: state => [['call','Call passes 8 and 5; result is stored in total',state.call],['parameters','Definition has two int parameters matching its declaration',state.definition&&state.signatureMatches],['return','Function returns the product of both parameters',state.multiplication]] }
  ];
}

// Compatibility wrapper for the legacy tile-map scene, which still imports this challenge.
export function startCodingChallenge() {
  if (this.progress.completed.includes(3)) return this.message('The Serunai has sounded', 'The Cucuk Sanggul is in your inventory. Go to Puteri Saadong.');
  this.busy = true;
  this.dialogTitle = 'C++ Function Challenge';
  this.dialogText = 'Add the declaration of blowSerunai() before main(). The function call and its definition are already provided.';
  this.dialogButtons = [];
  this.dialog = this.add.container(0, 0).setDepth(1000);
  this.dialog.add(this.add.image(this.scale.width/2,this.scale.height/2,'ayutthaya_castle_inside').setDisplaySize(this.scale.width,this.scale.height));
  this.dialog.add(this.add.rectangle(this.scale.width/2,this.scale.height/2,this.scale.width,this.scale.height,0x10140f,.35).setInteractive());
  this.domOverlay=document.createElement('div');
  this.domOverlay.style.cssText='box-sizing:border-box;width:min(700px,calc(var(--ui-w,1280px) - 40px));max-height:calc(var(--ui-h,720px) - 40px);overflow:auto;padding:22px;background:#f2dfb8;border:5px solid #4a3020;border-radius:14px;color:#38271d;font-family:Nunito,Arial,Helvetica,sans-serif;box-shadow:0 8px 30px #0009';
  this.domOverlay.innerHTML=`<h2 style="margin:0 0 10px;text-align:center;font-size:28px">${this.dialogTitle}</h2><p style="margin:0 0 14px;text-align:center;line-height:1.4">${this.dialogText}</p><textarea aria-label="C++ code" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" style="box-sizing:border-box;width:100%;height:240px;padding:14px;background:#201f22;color:#f6e8ca;font:16px Consolas,monospace;border-radius:8px;resize:vertical">#include <iostream>
using namespace std;

// TODO: Declare blowSerunai() here.

int main() {
    blowSerunai();
    return 0;
}

void blowSerunai() {
    cout << "The serunai sounds!" << endl;
}</textarea><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:12px"><button data-action="submit" style="padding:10px 24px;background:#873d32;color:white;border:0;border-radius:7px;font:bold 18px Arial,sans-serif;cursor:pointer">Check Code</button><button data-action="close" style="padding:10px 24px;background:#6c5947;color:white;border:0;border-radius:7px;font:bold 18px Arial,sans-serif;cursor:pointer">Back</button></div><div data-result style="margin-top:10px;text-align:center;font-weight:bold"></div>`;
  const editor=this.domOverlay.querySelector('textarea');
  ['keydown','keyup','keypress'].forEach(type=>editor.addEventListener(type,event=>event.stopPropagation()));
  this.challengeElement=this.add.dom(this.scale.width/2,this.scale.height/2,this.domOverlay).setDepth(1001);
  this.domOverlay.querySelector('[data-action="submit"]').onclick=()=>this.checkCode(editor.value);
  this.domOverlay.querySelector('[data-action="close"]').onclick=()=>{this.challengeElement.destroy();this.challengeElement=null;this.domOverlay=null;this.busy=false;this.clearDialog();};
}

export function challenge() {
  const tasks = taskDefinitions();
  const run = this.progress.codingRun || { index:0, score:0 };
  const screenToken=this.currentScreenToken;
  this.progress.codingRun = run;
  const taskIndex = Math.min(run.index,tasks.length-1), task = tasks[taskIndex];
  let secondsLeft=120, taskSettled=false, wrongTries=0, correctPending=false, resultDialog=null;
  const make=(tag,className,text='')=>{const node=document.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;};
  const root=make('main','cm-code-challenge'); root.setAttribute('aria-label','C++ function coding challenge');
  const panel=make('section','cm-code-panel'), header=make('header','cm-code-header');
  header.append(make('p','cm-code-eyebrow','FUNCTION CODING CHALLENGE'),make('span','cm-code-kings-chip',"King Narai's challenge"),make('h1','cm-code-title',task.title),make('p','cm-code-instruction',task.instruction));
  const editorWrap=make('div','cm-code-editor-wrap'), lines=make('pre','cm-code-lines'), codeInput=make('textarea','cm-code-input');
  codeInput.setAttribute('aria-label','C++ code editor');
  ['spellcheck','autocomplete','autocapitalize','autocorrect','data-gramm','data-gramm_editor','data-enable-grammarly'].forEach((name,i)=>codeInput.setAttribute(name,['false','off','off','off','false','false','false'][i]));
  codeInput.value=starterFor(taskIndex); editorWrap.append(lines,codeInput);
  const checklist=make('div','cm-code-checklist');
  const footer=make('footer','cm-code-footer'),clockText=make('p','cm-code-timer','Optional XP bonus window: 2:00'),footerActions=make('div','cm-code-footer-actions');
  const hintArea=make('div','cm-code-hint-area'),hintButton=make('button','cm-button cm-button--secondary','Hint · 10 coins');hintButton.type='button';hintArea.append(hintButton);
  const checkButton=make('button','cm-button cm-button--primary','Check Code');checkButton.type='button';footerActions.append(hintArea,checkButton);footer.append(clockText,footerActions);
  panel.append(header,editorWrap,checklist,footer);root.append(panel);getOverlayRoot().append(root);
  const updateLines=()=>{const count=Math.max(10,codeInput.value.split('\n').length);lines.textContent=Array.from({length:count},(_,i)=>i+1).join('\n');lines.scrollTop=codeInput.scrollTop;};
  const updateChecklist=()=>{
    const state=inspectTask(taskIndex,codeInput.value),items=task.checklist(state);
    checklist.replaceChildren(...items.map(([key,label,done])=>{const item=make('span','cm-code-check-item',`${done?'✔':'○'} ${label}`);item.dataset.check=key;item.classList.toggle('is-complete',done);return item;}));
  };
  updateLines();updateChecklist();
  codeInput.addEventListener('input',()=>{updateLines();updateChecklist();});
  codeInput.addEventListener('scroll',()=>{lines.scrollTop=codeInput.scrollTop;});
  ['keydown','keyup','keypress'].forEach(type=>codeInput.addEventListener(type,event=>event.stopPropagation()));
  codeInput.addEventListener('keydown',event=>{if(event.key==='Tab'){event.preventDefault();const a=codeInput.selectionStart,b=codeInput.selectionEnd;codeInput.setRangeText('  ',a,b,'end');updateLines();updateChecklist();}});

  const hintKey=level=>`code:${task.id}:${level}`;
  const hintCopy=level=>level===1?HINTS[taskIndex][0]:level===2?[
    'void __________();',
    '__________ = __________();',
    '__________ = calWages(____, ____);\n\nint calWages(int __________, int __________) {\n    return __________ * __________;\n}'
  ][taskIndex]:task.answer;
  const showBoughtHint=level=>openModal(this,{title:`Hint ${level} of 3`,message:hintCopy(level),detail:`Coins left: ${this.progress.coins||0}`,icon:'lightbulb',confirmLabel:'Got it',maxWidth:620});
  const redrawHintControls=()=>{
    hintArea.replaceChildren();
    const bought=[1,2,3].filter(level=>this.progress.hintsBought?.[hintKey(level)]);
    if(bought.length){const levels=make('div','cm-code-hint-levels');for(const level of bought){const chip=panelButton(`View ${level}`,()=>showBoughtHint(level),'secondary');chip.classList.add('cm-code-hint-level');levels.append(chip);}hintArea.append(levels);}
    const nextLevel=[1,2,3].find(level=>!this.progress.hintsBought?.[hintKey(level)]);
    if(!nextLevel){hintArea.append(make('span','cm-code-hint-complete','All hints unlocked'));return;}
    const buy=panelButton(`Hint · ${CODING_HINT_COST} coins`,()=>{},'secondary');buy.classList.add('cm-code-hint-buy');
    const earn=panelButton('Earn coins',()=>openClickTheCoin(this),'secondary');
    const affordability=canBuyHint(this.progress,CODING_HINT_COST),enough=affordability.allowed;buy.disabled=!enough;
    if(!enough){buy.textContent='Not enough coins';buy.title=affordability.reason;hintArea.append(buy,earn);}
    else {buy.onclick=()=>openModal(this,{title:`Buy hint ${nextLevel} of 3?`,message:`This costs ${CODING_HINT_COST} coins. You have ${this.progress.coins||0} coins.`,icon:'coin',confirmLabel:`Buy hint (${CODING_HINT_COST} coins)`,cancelLabel:'Cancel',onConfirm:({close})=>{if(!canBuyHint(this.progress,CODING_HINT_COST).allowed)return {keepOpen:true,confirmLabel:'Not enough coins'};this.progress.hintsBought||={};if(!applyReward(this.progress,{key:`hint:${hintKey(nextLevel)}`,coins:-CODING_HINT_COST}))return {keepOpen:true,confirmLabel:'Already purchased'};this.progress.hintsBought[hintKey(nextLevel)]=true;this.progress.hintsUsed=(Number(this.progress.hintsUsed)||0)+1;this.save();playSfx(this,'sfx_coin');this.animateCoinChange?.(-CODING_HINT_COST);close();redrawHintControls();showBoughtHint(nextLevel);}});hintArea.append(buy);}
  };
  redrawHintControls();

  const diagnosis=()=>{
    const state=inspectTask(taskIndex,codeInput.value);
    if(taskIndex===0){
      if(/\bint\s+blowSerunai\s*\(/.test(state.code))return 'blowSerunai does not return a value, so its return type must be void.';
      if(/\bvoid\s+blowSerunai\s*\([^)]*\)\s*\{/.test(state.code)&&!/\bvoid\s+blowSerunai\s*\([^)]*\)\s*;/.test(state.code))return 'This line needs to be a declaration ending with ;. The function body is already provided below main().';
      if(!state.declaration)return 'Add void blowSerunai(); before main() so the compiler knows the function before it is called.';
      return 'Keep the declaration above main() and the definition below main().';
    }
    if(taskIndex===1){
    if(/\bint\s+note\s*=/.test(state.mainBody))return 'note is already declared above. Assign to note without writing int again.';
    if(/\bnoteNumber\s*\(\s*\)\s*;/.test(state.mainBody)&&!state.assignment)return 'The function call is present, but its returned value is being thrown away. Store it in the existing note variable.';
      if(/\bnote\s*=\s*noteNumber\s*;/.test(state.mainBody))return 'Add parentheses after noteNumber to call the function.';
      if(!state.assignment)return 'Use an assignment to store the value returned by noteNumber() in the existing note variable.';
      return 'Check the assignment and its ending semicolon.';
    }
    if(/\bint\s+\w+\s*=\s*calWages\s*\(/.test(state.mainBody))return 'total is already declared above. Assign the returned wage to total without declaring it again.';
    if(/\bcalWages\s*\(\s*8\s*,\s*5\s*\)\s*;/.test(state.mainBody)&&!state.call)return 'Store the returned wage in the already declared total variable.';
    if(!state.call)return 'Inside main(), assign the result of calWages(8, 5) to total.';
    if(/\bvoid\s+calWages\s*\(/.test(state.code)||/\bcalWages\s*\([^)]*\)\s*\{[^}]*\breturn\b/.test(state.code))return 'calWages must return an int value, not void.';
    if(!state.definition)return 'Below main(), define calWages with two int parameters.';
    if(!state.signatureMatches)return 'The definition must match the declaration: an int return type and two int parameters.';
    if(/\breturn\s+[A-Za-z_]\w*\s*\+\s*[A-Za-z_]\w*\s*;/.test(state.body))return 'The wage is hours multiplied by rate, not added.';
    if(!state.multiplication)return 'Return the product of the two parameters from calWages().';
    return 'Check the call, matching function signature, and returned product.';
  };
  const focusables=dialog=>[...dialog.querySelectorAll('button:not([disabled]),a[href],input,textarea,[tabindex]:not([tabindex="-1"])')];
  const closeResult=(keepCode=true)=>{if(!resultDialog)return;const {backdrop,onKeydown}=resultDialog;document.removeEventListener('keydown',onKeydown,true);backdrop.remove();resultDialog=null;checkButton.disabled=correctPending||taskSettled;if(keepCode&&!taskSettled)codeInput.focus({preventScroll:true});};
  const showResult=passed=>{
    checkButton.disabled=true;
    const backdrop=make('div',`cm-code-result-backdrop ${passed?'is-correct':'is-wrong'}`),dialog=make('section',`cm-code-result-dialog ${passed?'is-correct':'is-wrong'}`);
    dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','cm-code-result-title');dialog.tabIndex=-1;
    const icon=make('span',`cm-code-result-icon ${passed?'is-correct':'is-wrong'}`,passed?'✓':'!');icon.setAttribute('aria-hidden','true');
    const title=make('h2','cm-code-result-title',passed?'Correct!':'Not quite');title.id='cm-code-result-title';
    dialog.append(icon,title,make('p','cm-code-result-subtitle',passed?`Task ${taskIndex+1} of 3 complete`:`Task ${taskIndex+1} of 3 · Attempt ${wrongTries}`));
    if(passed){dialog.append(make('h3','cm-code-result-label','Why this works'),make('p','cm-code-result-copy',task.why));}
    else{
      dialog.append(make('h3','cm-code-result-label','What to fix'),make('p','cm-code-result-copy',diagnosis()));
      if(wrongTries>=REVEAL_ANSWER_AFTER_WRONG){dialog.append(make('h3','cm-code-result-label','One correct solution'),make('pre','cm-code-result-code',task.answer),make('h3','cm-code-result-label','Why this works'),make('p','cm-code-result-copy',task.why));}
      else dialog.append(make('p','cm-code-result-copy cm-code-result-hint',`${HINTS[taskIndex][Math.min(wrongTries-1,HINTS[taskIndex].length-1)]} The answer appears after ${REVEAL_ANSWER_AFTER_WRONG} incorrect attempts.`));
    }
    const actions=make('div','cm-code-result-actions'),primary=make('button','cm-button cm-button--primary',passed?'Continue':'Try again');primary.type='button';actions.append(primary);
    if(!passed&&wrongTries>=REVEAL_ANSWER_AFTER_WRONG){const skip=make('button','cm-button cm-button--secondary','Continue');skip.type='button';actions.append(skip);skip.addEventListener('click',()=>{closeResult(true);finishTask(false);});}
    dialog.append(actions);backdrop.append(dialog);root.append(backdrop);
    const onKeydown=event=>{if(!resultDialog)return;if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(!passed)closeResult(true);return;}if(event.key==='Enter'&&!(event.target instanceof HTMLButtonElement)){event.preventDefault();primary.click();return;}if(event.key==='Tab'){const items=focusables(dialog);if(!items.length){event.preventDefault();dialog.focus();return;}const first=items[0],last=items.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialog)){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}};
    document.addEventListener('keydown',onKeydown,true);resultDialog={backdrop,dialog,onKeydown,passed};
    primary.addEventListener('click',()=>{closeResult(true);if(passed)finishTask(true);else checkButton.disabled=false;});requestAnimationFrame(()=>primary.focus({preventScroll:true}));
  };
  root.addEventListener('keydown',event=>event.stopPropagation());root.addEventListener('keyup',event=>event.stopPropagation());root.addEventListener('keypress',event=>event.stopPropagation());
  const finishTask=passed=>{if(taskSettled||!this.progress.codingRun||this.screen===18||this.progress.hearts<=0)return;taskSettled=true;this.challengeTimer?.remove();this.challengeTimer=null;if(passed){playSfx(this,'sfx_correct',{token:screenToken});run.score+=1;if(secondsLeft>0)run.bonusTasks=(run.bonusTasks||0)+1;this.playSerunai?.();}run.index+=1;this.progress.codingStep=run.index;this.save();if(run.index<tasks.length)this.time.delayedCall(350,()=>{if(this.screen===27&&this.currentScreenToken===screenToken&&this.progress.hearts>0)this.show(27,false);});else this.time.delayedCall(350,()=>{if(this.screen===27&&this.currentScreenToken===screenToken&&this.progress.hearts>0)showCodingResult(this,run.score);});};
  checkButton.addEventListener('click',()=>{if(correctPending||taskSettled||resultDialog)return;if(task.check(codeInput.value)){correctPending=true;showResult(true);return;}wrongTries+=1;playSfx(this,'sfx_wrong');showResult(false);});
  this.domForm={node:root,destroy:()=>{if(resultDialog)closeResult(false);root.remove();if(this.domForm?.node===root)this.domForm=null;}};
  this.challengeTimer=this.time.addEvent({delay:1000,loop:true,callback:()=>{secondsLeft-=1;if(taskSettled)return;clockText.textContent=secondsLeft>0?`Optional XP bonus window: ${Math.floor(secondsLeft/60)}:${String(secondsLeft%60).padStart(2,'0')}`:'No timer pressure · finish when ready';if(secondsLeft<=0){this.challengeTimer?.remove();this.challengeTimer=null;}}});
  requestAnimationFrame(()=>codeInput.focus({preventScroll:true}));
}

export async function checkGameCode(source) {
  const code=withoutComments(source);
  const valid=/\bvoid\s+blowSerunai\s*\(\s*(?:void\s*)?\)\s*;/.test(code)&&/\bblowSerunai\s*\(\s*\)\s*;/.test(code)&&/\bvoid\s+blowSerunai\s*\([^)]*\)\s*\{/.test(code);
  const result=this.domOverlay?.querySelector('[data-result]');
  if(!valid){if(result){result.textContent='Add the declaration for blowSerunai() before main(), then try again.';result.style.color='#a22f28';}return;}
  this.challengeElement?.destroy();this.challengeElement=null;this.domOverlay=null;this.playSerunai();
  if(!this.progress.completed.includes(3))this.progress.completed.push(3);
  this.progress.coins+=50;this.progress.xp+=200;this.progress.codingSubmissions.push({source,passed:true,date:new Date().toISOString()});
  if(!this.progress.inventory.includes('Cucuk Sanggul'))this.progress.inventory.push('Cucuk Sanggul');
  await this.persist();
  this.choiceDialog('The Serunai sounds!','Code accepted! +50 coins and +200 XP. The Cucuk Sanggul is in your inventory.',[{label:'Go to the princess',onClick:()=>{this.busy=false;this.clearDialog();this.player.setPosition(400,500);}}]);
}

function showCodingResult(scene, score) {
  scene.domForm?.destroy();scene.domForm=null;scene.hud();scene.rounded(640,360,680,350,0xf2dfb8,0x8d6034);
  const passed=score>=2;
  scene.text(640,250,passed?'Challenge complete!':'Try again',30,'#43291f',{fontStyle:'bold',align:'center'}).setOrigin(.5);
  scene.text(640,315,`Your combined score: ${score}/3`,21,'#4b2d22',{align:'center'}).setOrigin(.5);
  if(passed){playSfx(scene,'sfx_coin');if(!scene.progress.completed.includes('serunai')){scene.progress.xp+=30;scene.progress.xp+=Math.min(30,(scene.progress.codingRun?.bonusTasks||0)*10);scene.complete('serunai');}if(!scene.progress.inventory.includes('Serunai'))scene.progress.inventory.push('Serunai');scene.progress.codingRun=null;scene.save();scene.text(640,365,'You passed with at least 2 correct answers.',17,'#765334',{align:'center'}).setOrigin(.5);const continueChallenge=()=>scene.show(28);scene.button(640,435,270,50,'Continue',continueChallenge);scene.confirmAction=continueChallenge;return;}
  scene.text(640,365,`Lives remaining: ${scene.progress.hearts}. Retrying costs one life.`,17,'#765334',{align:'center'}).setOrigin(.5);
  const retry=()=>{scene.progress.hearts=Math.max(0,(scene.progress.hearts||0)-1);scene.progress.codingRun=null;if(scene.progress.hearts===0){scene.save();scene.show(18,false);return;}scene.save();scene.show(27,false);};
  scene.button(640,435,270,50,'Try Again (-1 life)',retry);scene.confirmAction=retry;
}
