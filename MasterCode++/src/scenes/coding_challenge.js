import { playSfx } from '../audio.js';
export function startCodingChallenge() {
    if (this.progress.completed.includes(3)) return this.message('The Serunai has sounded', 'The Cucuk Sanggul is in your inventory. Go to Puteri Saadong.');
    this.busy = true;
    this.dialogTitle = 'C++ Pointer Challenge';
    this.dialogText = 'Complete the code so p points to the integer and the flute prints its value. Example: number = 7, p = &number, cout << *p;';
    this.dialogButtons = [];
    this.dialog = this.add.container(0, 0).setDepth(1000);
    this.dialog.add(this.add.image(this.scale.width / 2, this.scale.height / 2, 'ayutthaya_castle_inside').setDisplaySize(this.scale.width, this.scale.height));
    this.dialog.add(this.add.rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, 0x10140f, 0.35).setInteractive());
    this.domOverlay = document.createElement('div');
    this.domOverlay.style.cssText = 'box-sizing:border-box;width:min(700px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow:auto;padding:22px;background:#f2dfb8;border:5px solid #4a3020;border-radius:14px;color:#38271d;font-family:Nunito,Arial,Helvetica,sans-serif;box-shadow:0 8px 30px #0009';
    this.domOverlay.innerHTML = `<h2 style="margin:0 0 10px;text-align:center;font-size:28px">${this.dialogTitle}</h2><p style="margin:0 0 14px;text-align:center;line-height:1.4">${this.dialogText}</p><textarea aria-label="C++ code" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" style="box-sizing:border-box;width:100%;height:180px;padding:14px;background:#201f22;color:#f6e8ca;font:18px Consolas,monospace;border-radius:8px;resize:vertical">int number = 7;\nint* p = &number;\ncout << *p;</textarea><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:12px"><button data-action="submit" style="padding:10px 24px;background:#873d32;color:white;border:0;border-radius:7px;font:bold 18px Arial,sans-serif;cursor:pointer">Run code</button><button data-action="close" style="padding:10px 24px;background:#6c5947;color:white;border:0;border-radius:7px;font:bold 18px Arial,sans-serif;cursor:pointer">Back</button></div><div data-result style="margin-top:10px;text-align:center;font-weight:bold"></div>`;
    const legacyEditor=this.domOverlay.querySelector('textarea');
    ['keydown','keyup','keypress'].forEach(type=>legacyEditor.addEventListener(type,event=>event.stopPropagation()));
    this.challengeElement = this.add.dom(this.scale.width / 2, this.scale.height / 2, this.domOverlay).setDepth(1001);
    this.domOverlay.querySelector('[data-action="submit"]').onclick = () => this.checkCode(this.domOverlay.querySelector('textarea').value);
    this.domOverlay.querySelector('[data-action="close"]').onclick = () => { this.challengeElement.destroy(); this.challengeElement = null; this.domOverlay = null; this.busy = false; this.clearDialog(); };

}

export async function checkGameCode(source) {
    const code = source.replace(/\s+/g, '').toLowerCase();
    const variable = code.match(/int([a-z_]\w*)=7;?/);
    const pointer = code.match(/int\*([a-z_]\w*)=&([a-z_]\w*);?/);
    const output = code.match(/cout<<\*([a-z_]\w*);?/);
    const valid = Boolean(variable && pointer && output && pointer[2] === variable[1] && output[1] === pointer[1]);
    const result = this.domOverlay.querySelector('[data-result]');
    if (!valid) { result.textContent = 'Not quite. Check &, *, and cout, then try again.'; result.style.color = '#a22f28'; return; }
    this.challengeElement.destroy(); this.challengeElement = null; this.domOverlay = null;
    this.playSerunai();
    this.progress.completed.push(3);
    this.progress.coins += 50;
    this.progress.xp += 200;
    this.progress.codingSubmissions.push({ source, passed: true, date: new Date().toISOString() });
    if (!this.progress.inventory.includes('Cucuk Sanggul')) this.progress.inventory.push('Cucuk Sanggul');
    await this.persist();
    this.choiceDialog('The Serunai sounds!', 'Code accepted! +50 coins and +200 XP. The Cucuk Sanggul is in your inventory.', [{ label: 'Go to the princess', onClick: () => { this.busy = false; this.clearDialog(); this.player.setPosition(400, 500); } }]);

}

// Tiga tugasan diberi 30 saat setiap satu; keputusan hanya dipaparkan selepas tugasan ketiga.
function starterFor(taskIndex) {
  const programs = [
`#include <iostream>
using namespace std;

int main() {
    int a = 10;
    // TODO: Write the pointer declaration here.
    cout << *p;
    return 0;
}`,
`#include <iostream>
using namespace std;

int main() {
    int a = 10;
    int* p = &a;
    // TODO: Write the output statement here.
    return 0;
}`,
`#include <iostream>
using namespace std;

int main() {
    int a = 10;
    // TODO: Write a pointer declaration here.
    // TODO: Write an output statement here.
    return 0;
}`
  ];
  return programs[taskIndex] || programs[0];
}

export function challenge() {
  const tasks = [
    { title: '1 of 3 · Make a pointer', instruction: 'At the marked line, declare an integer pointer named p that points to a. The next line already uses p.', check: code => {const p=readPointerCode(code);return !!(p.number==='a'&&p.pointer==='p'&&p.target==='a');}, answer: 'int* p = &a;', why: 'The & operator gets a’s memory address. Assigning that address to int* p makes p point to the integer a.' },
    { title: '2 of 3 · Print the pointed-to value', instruction: 'At the marked line, use cout to display the value stored at the address held by p. The pointer is already set up.', check: code => {const p=readPointerCode(code);return !!(p.number==='a'&&p.pointer==='p'&&p.target==='a'&&p.output==='p');}, answer: 'cout << *p;', why: 'The * operator dereferences p, so cout prints the integer value at the address p stores, rather than printing the address itself.' },
    { title: '3 of 3 · Complete the pointer program', instruction: 'Fill both marked lines: make p point to integer a, then print the value that p points to.', check: code => {const p=readPointerCode(code);return !!(/#\s*include\s*<iostream>/.test(code)&&/\bint\s+main\s*\(/.test(code)&&p.number==='a'&&p.pointer==='p'&&p.target==='a'&&p.output==='p'&&/\breturn\s+0\s*;/.test(code));}, answer: 'int* p = &a;\ncout << *p;', why: 'The first line stores a’s address in p. The second dereferences p, so cout displays the value held by a.' }
  ];

  // Simpan skor dan nombor soalan supaya kemajuan kekal semasa scene dibina semula.
  const run = this.progress.codingRun || { index: 0, score: 0 };
  this.progress.codingRun = run;
  const taskIndex = Math.min(run.index, tasks.length - 1);
  const task = tasks[taskIndex];
  let secondsLeft = 120;
  let taskSettled = false;
  let wrongTries = 0;
  let correctPending = false;

  this.hud();
  this.rounded(640, 370, 900, 585, 0xfff4dc, 0x986b3f);
  this.text(640, 100, 'POINTER CODING CHALLENGE', 29, '#43291f', { fontStyle: 'bold', align: 'center' }).setOrigin(.5);
  this.text(640, 150, `${task.title}\n${task.instruction}`, 17, '#4b2d22', { wordWrap: { width: 850 }, align: 'center', lineSpacing: 4 }).setOrigin(.5);

  const form = document.createElement('div');
  form.style.cssText = 'box-sizing:border-box;width:min(790px,calc(100vw - 40px));padding:10px;background:transparent;color:#43291f;font:16px Arial,sans-serif';
  const starterCode=starterFor(taskIndex);
  form.innerHTML = '<div style="display:flex;gap:14px;align-items:stretch"><div data-lines style="box-sizing:border-box;width:38px;height:228px;padding:12px 6px;background:#eee1c9;color:#89755e;text-align:right;font:15px/22px Consolas,monospace;white-space:pre">1\n2\n3\n4\n5\n6\n7\n8\n9\n10</div><textarea data-code spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" style="box-sizing:border-box;flex:1;height:228px;padding:12px;background:#fffdf8;color:#29231e;border:2px solid #b58b4e;border-radius:10px;font:15px/22px Consolas,monospace;resize:vertical"></textarea></div><div data-checklist style="display:flex;gap:18px;flex-wrap:wrap;margin:7px 0;color:#765334"><span data-number>○ Check int a = 10;</span><span data-pointer>○ Check int* p = &a;</span><span data-output>○ Check cout << *p;</span></div><div data-status role="status" aria-live="polite" style="min-height:0;margin:3px 0;padding:0 10px;color:#43291f;font-weight:bold;line-height:1.35;white-space:pre-wrap"></div><div style="display:flex;align-items:center;gap:12px;margin-top:2px"><span style="flex:1"></span><button data-check style="padding:11px 24px;background:#80543d;color:#fff8e9;border:2px solid #583624;border-radius:10px;font:bold 16px Arial,sans-serif;cursor:pointer;box-shadow:0 3px 0 #583624">Check Code</button></div>';
  form.querySelector('[data-code]').value=starterCode;
  const status = form.querySelector('[data-status]');
  const checkButton = form.querySelector('[data-check]');
  const clockText = this.text(640, 590, 'Optional XP bonus window: 2:00', 16, '#765334', { align: 'center' }).setOrigin(.5);
  const formScale=this.scale.displaySize.width/1280;
  this.domForm = this.add.dom(640, 390, form).setDepth(10).setScale(formScale<.7?1/formScale:1);

  // Hentikan pemasa dahulu supaya tamat masa dan klik jawapan tidak direkod dua kali.
  const finishTask = passed => {
    if (taskSettled || !this.progress.codingRun) return;
    taskSettled = true;
    this.challengeTimer?.remove();
    this.challengeTimer = null;
    if (passed) {
      playSfx(this,'sfx_correct');
      run.score += 1;
      if(secondsLeft>0)run.bonusTasks=(run.bonusTasks||0)+1;
      // Setiap tugasan coding yang betul memainkan fail serunai.
      this.playSerunai?.();
    }
    run.index += 1;
    this.progress.codingStep = run.index;
    this.save();
    if (run.index < tasks.length) {
      this.time.delayedCall(350, () => this.show(27, false));
    } else {
      // Gabungkan markah dahulu; satu-satunya keputusan keluar selepas ketiga-tiga tugasan.
      this.time.delayedCall(350, () => showCodingResult(this, run.score));
    }
  };

  checkButton.onclick = () => {
    if (correctPending || taskSettled) return;
    const code = form.querySelector('[data-code]').value;
    if (task.check(code)) {
      correctPending = true;
      checkButton.disabled = true;
      status.style.color = '#276b3b';
      status.textContent = `Correct!\nWhy: ${task.why}`;
      const next = document.createElement('button');
      next.dataset.continue = 'true'; next.textContent = 'Continue';
      next.style.cssText = 'padding:10px 22px;margin:8px;background:#80543d;color:#fff8e9;border:2px solid #583624;border-radius:8px;font:bold 16px Nunito,Arial,sans-serif;cursor:pointer';
      next.onclick = () => finishTask(true);
      form.append(next);
      next.focus();
      return;
    }
    wrongTries += 1;
    playSfx(this,'sfx_wrong');
    status.style.color = '#a22f28';
    status.textContent = `Not quite. Compare your code with the correct line${taskIndex===2?'s':''}:\n${task.answer}${wrongTries >= 3 ? '\nYou can retry this task or continue.' : '\nEdit your code and check again.'}`;
    if (wrongTries >= 3 && !form.querySelector('[data-retry]')) {
      const retry = document.createElement('button');
      retry.dataset.retry = 'true'; retry.textContent = 'Retry this task'; retry.style.cssText = 'padding:10px 20px;margin:8px;background:#80543d;color:#fff8e9;border:2px solid #583624;border-radius:8px;font:bold 16px Nunito,Arial,sans-serif;cursor:pointer';
      retry.onclick = () => { wrongTries = 0; status.textContent = ''; status.style.color = '#43291f'; form.querySelector('[data-code]').value = starterFor(taskIndex); form.querySelector('[data-code]').focus(); form.querySelector('[data-retry]')?.remove(); form.querySelector('[data-skip]')?.remove(); };
      const next = document.createElement('button');
      next.dataset.skip = 'true'; next.textContent = 'Continue'; next.style.cssText = 'padding:10px 20px;margin:8px;background:#e7d2a6;color:#38271d;border:1px solid #9b7547;border-radius:8px;font:bold 16px Nunito,Arial,sans-serif;cursor:pointer';
      next.onclick = () => finishTask(false);
      form.append(retry, next);
    }
  };
  const codeInput=form.querySelector('[data-code]');
  const stopEditorKeys=event=>event.stopPropagation();
  ['keydown','keyup','keypress'].forEach(type=>codeInput.addEventListener(type,stopEditorKeys));
  const updateChecklist=()=>{
    const code=codeInput.value,p=readPointerCode(code);
    const marks=[/\bint\s+[A-Za-z_]\w*\s*=\s*10\s*;/.test(code),!!(p.number&&p.pointer&&p.target===p.number),!!(p.output&&p.output===p.pointer)];
    ['number','pointer','output'].forEach((key,i)=>{const node=form.querySelector(`[data-${key}]`);node.textContent=`${marks[i]?'✔':'○'} ${['Integer declared','Pointer targets integer','cout reads *pointer'][i]}`;node.style.color=marks[i]?'#367746':'#765334';});
  };
  codeInput.addEventListener('input',updateChecklist);
  codeInput.addEventListener('keydown',event=>{if(event.key==='Tab'){event.preventDefault();const a=codeInput.selectionStart,b=codeInput.selectionEnd;codeInput.setRangeText('  ',a,b,'end');updateChecklist();}});
  updateChecklist();
  this.challengeTimer = this.time.addEvent({
    delay: 1000,
    loop: true,
    callback: () => {
      secondsLeft -= 1;
      if(taskSettled)return;
      clockText.setText(secondsLeft>0?`Optional XP bonus window: ${Math.floor(secondsLeft/60)}:${String(secondsLeft%60).padStart(2,'0')}`:'No timer pressure · finish when ready');
      if (secondsLeft <= 0){this.challengeTimer?.remove();this.challengeTimer=null;return;}
    }
  });
}

function readPointerCode(code){
  const number=code.match(/\bint\s+([A-Za-z_]\w*)\s*=\s*10\s*;/);
  const pointer=code.match(/\bint\s*\*\s*([A-Za-z_]\w*)\s*=\s*&\s*([A-Za-z_]\w*)\s*;/);
  const output=code.match(/(?:std\s*::\s*)?cout\s*<<\s*\*\s*([A-Za-z_]\w*)\b/);
  return {number:number?.[1],pointer:pointer?.[1],target:pointer?.[2],output:output?.[1]};
}

// Lulus dengan sekurang-kurangnya dua jawapan betul; gagal menolak satu nyawa hanya apabila cuba lagi.
function showCodingResult(scene, score) {
  scene.domForm?.destroy();
  scene.domForm = null;
  scene.hud();
  scene.rounded(640, 360, 680, 350, 0xf2dfb8, 0x8d6034);
  const passed = score >= 2;
  scene.text(640, 250, passed ? 'Challenge complete!' : 'Try again', 30, '#43291f', { fontStyle: 'bold', align: 'center' }).setOrigin(.5);
  scene.text(640, 315, `Your combined score: ${score}/3`, 21, '#4b2d22', { align: 'center' }).setOrigin(.5);

  if (passed) {
    playSfx(scene,'sfx_coin');
    // Ganjaran diberi sekali sahaja selepas markah gabungan mencapai dua.
    if (!scene.progress.completed.includes('serunai')) {
      scene.progress.xp += 30;
      scene.progress.xp += Math.min(30,(scene.progress.codingRun?.bonusTasks||0)*10);
      scene.complete('serunai');
    }
    // Serunai sentiasa dipulihkan ke inventory jika rekod lama hanya menyimpan completion.
    if (!scene.progress.inventory.includes('Serunai')) scene.progress.inventory.push('Serunai');
    scene.progress.codingRun = null;
    scene.save();
    scene.text(640, 365, 'You passed with at least 2 correct answers.', 17, '#765334', { align: 'center' }).setOrigin(.5);
    const continueChallenge=()=>scene.show(28);
    scene.button(640, 435, 270, 50, 'Continue', continueChallenge);
    scene.confirmAction=continueChallenge;
    return;
  }

  scene.text(640, 365, `Lives remaining: ${scene.progress.hearts}. Retrying costs one life.`, 17, '#765334', { align: 'center' }).setOrigin(.5);
  const retry=()=>{
    scene.progress.hearts = Math.max(0, (scene.progress.hearts || 0) - 1);
    scene.progress.codingRun = null;
    if (scene.progress.hearts === 0) {
      scene.save();
      scene.show(18, false);
      return;
    }
    scene.save();
    scene.show(27, false);
  };
  scene.button(640, 435, 270, 50, 'Try Again (-1 life)', retry);
  scene.confirmAction=retry;
}
