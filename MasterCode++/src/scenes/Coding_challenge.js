export function startCodingChallenge() {
    if (this.progress.completed.includes(3)) return this.message('The Serunai has sounded', 'The Susuk Sanggul is in your inventory. Go to Puteri Saadong.');
    this.busy = true;
    this.dialogTitle = 'C++ Pointer Challenge';
    this.dialogText = 'Complete the code so p points to the integer and the flute prints its value. Example: number = 7, p = &number, cout << *p;';
    this.dialogButtons = [];
    this.dialog = this.add.container(0, 0).setDepth(1000);
    this.dialog.add(this.add.image(this.scale.width / 2, this.scale.height / 2, 'ayutthaya_castle_inside').setDisplaySize(this.scale.width, this.scale.height));
    this.dialog.add(this.add.rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, 0x10140f, 0.35).setInteractive());
    this.domOverlay = document.createElement('div');
    this.domOverlay.style.cssText = 'box-sizing:border-box;width:min(700px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow:auto;padding:22px;background:#f2dfb8;border:5px solid #4a3020;border-radius:14px;color:#38271d;font-family:Arial,Helvetica,sans-serif;box-shadow:0 8px 30px #0009';
    this.domOverlay.innerHTML = `<h2 style="margin:0 0 10px;text-align:center;font-size:28px">${this.dialogTitle}</h2><p style="margin:0 0 14px;text-align:center;line-height:1.4">${this.dialogText}</p><textarea aria-label="C++ code" style="box-sizing:border-box;width:100%;height:180px;padding:14px;background:#201f22;color:#f6e8ca;font:18px Consolas,monospace;border-radius:8px;resize:vertical">int number = 7;\nint* p = &number;\ncout << *p;</textarea><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:12px"><button data-action="submit" style="padding:10px 24px;background:#873d32;color:white;border:0;border-radius:7px;font:bold 18px Arial,sans-serif;cursor:pointer">Run code</button><button data-action="close" style="padding:10px 24px;background:#6c5947;color:white;border:0;border-radius:7px;font:bold 18px Arial,sans-serif;cursor:pointer">Back</button></div><div data-result style="margin-top:10px;text-align:center;font-weight:bold"></div>`;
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
    if (!this.progress.inventory.includes('Susuk Sanggul')) this.progress.inventory.push('Susuk Sanggul');
    await this.persist();
    this.choiceDialog('The Serunai sounds!', 'Code accepted! +50 coins and +200 XP. The Susuk Sanggul is in your inventory.', [{ label: 'Go to the princess', onClick: () => { this.busy = false; this.clearDialog(); this.player.setPosition(400, 500); } }]);

}

export function challenge() {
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
