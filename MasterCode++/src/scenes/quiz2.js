import { duck, playSfx, unduck } from '../audio.js';
// Quiz 1 ialah ujian Pak Yong (10 soalan); Quiz 2 ialah ujian Tok Wak (5 soalan).
// Kedua-dua ujian berkongsi jumlah nyawa yang sama dalam progress pemain.
export const QUIZ = {
  17:[
    ['What does &number give you?',['The value','The address','A new number','nullptr'],1,'The & operator gives the memory address of number.'],
    ['What does int* p declare?',['Pointer to int','Array','Function','Decimal'],0,'int* declares p as a pointer that can store the address of an integer.'],
    ['What does *p read?',['p address','Value at its address','Variable name','A new pointer'],1,'The * operator dereferences p to read the value stored at its target.'],
    ['Which value means a pointer points nowhere?',['0.5','false','nullptr','empty'],2,'nullptr is the safe value for a pointer with no target.'],
    ['What must be true before dereferencing?',['Pointer refers to valid memory','It is positive','It is a string','It is long'],0,'Dereference a pointer only when it points to a live, valid object.'],
    ['Which stores number address in p?',['int p=number;','int* p=&number;','int& p=*number;','int p=nullptr;'],1,'&number gets the address, and int* p stores that address.'],
    ['If value is 8 and p=&value, what is *p?',['Address','8','nullptr','Always error'],1,'p points to value, so *p reads value, which is 8.'],
    ['Which operator reads through a pointer?',['&','*','->>','%'],1,'The unary * operator dereferences a pointer.'],
    ['How should an unused pointer be initialized?',['nullptr','true','10','empty'],0,'nullptr clearly marks that the pointer currently has no target.'],
    ['If p points to 10, what does cout << *p print?',['Address','10','p','nullptr'],1,'*p reads the pointed-to value, so cout prints 10.']
  ],
  21:[
    ['Which operator gets a variable address?',['*','&','->','%'],1,'& returns a variable’s address.'],
    ['What does a pointer store?',['Memory address','Sentence','Loop count','File'],0,'A pointer stores the memory address of an object.'],
    ['What is the safe value for an unused pointer?',['nullptr','"null"','1','true'],0,'nullptr represents a pointer that does not point to an object.'],
    ['What should be true before using *p?',['It points to a valid object','It is positive','It is a string','It is unassigned'],0,'The pointer must refer to a valid object before dereferencing.'],
    ['Which expression reads the value stored at p?',['&p','*p','p&','nullptr'],1,'*p dereferences p and reads the value at its target.']
  ]
};

// Paparkan soalan semasa dan jumlah jawapan betul untuk cubaan ini.
export function quiz(stage) {
    this.quizAnswered=false;
    const questions = QUIZ[stage] || [];
    if (!questions.length) return;

    let attempt = this.progress.quizAttempt;
    if (!attempt || attempt.stage !== stage || attempt.index >= questions.length) {
        attempt = { stage, index: 0, score: 0 };
        this.progress.quizAttempt = attempt;
        this.save();
    }

    const question = questions[attempt.index];
    const title = stage === 17 ? 'Quiz 1 · Pak Yong' : 'Quiz 2 · Tok Wak';
    // Put Tok Wak's quiz on the left so the characters in her garden remain visible.
    const panelX = stage === 21 ? 285 : 995;
    this.quizPanelX=panelX;
    const questionX = stage === 21 ? 70 : 780;
    this.hud();
    this.rounded(panelX, 370, 510, 570, 0xfff4dc, 0x986b3f);
    // Put the return button in the open space above Tok Wak's left-side quiz card.
    this.button(stage === 21 ? 1100 : 150, 82, 190, 36, '← Back to Kota Jelasin', () => this.show(16, false));
    this.text(panelX, 120, `${title}  ${attempt.index + 1}/${questions.length}`, 21, '#43291f', {
        fontStyle: 'bold', align: 'center', wordWrap: { width: 450 }
    }).setOrigin(.5);
    this.text(questionX, 185, question[0], 20, '#43291f', { wordWrap: { width: 430 } });
    const choiceButtons=[];
    question[1].forEach((choice, index) => choiceButtons.push(this.button(panelX, 290 + index * 62, 445, 52,
        `${String.fromCharCode(65 + index)}. ${choice}`, () => answer.call(this, stage, index, question[2], question, choiceButtons),false,0xf2e3c5)));
    this.quizScore=this.text(panelX, 620, `Score ${attempt.score}/${questions.length}  ·  Lives ${this.progress.hearts}`, 15, '#765334', { align: 'center' }).setOrigin(.5);
    // Both custom house and garden backgrounds already include the player and their host.
}

// Kira satu markah bagi setiap jawapan betul dan semak keputusan selepas semua soalan.
export function answer(stage, choice, correct, question, choiceButtons) {
    if(this.quizAnswered)return;
    this.quizAnswered=true;
    this.quizScore?.setVisible(false);
    const right = Number(choice) === Number(correct);
    playSfx(this,right?'sfx_correct':'sfx_wrong');
    choiceButtons.forEach((button,index)=>{const rect=button.getAt(0);rect.disableInteractive();if(index===correct)rect.setFillStyle(0x6b9b70);else if(index===choice&&!right)rect.setFillStyle(0xc85c50);});
    const correctText=question[1][correct];
    const panelX=this.quizPanelX??640;
    this.text(panelX,530,right?'Correct!':'Not quite',19,right?'#367746':'#9b382f',{fontStyle:'bold',align:'center'}).setOrigin(.5);
    this.text(panelX,566,`Answer: ${correctText}. ${question[3]}`,14,'#4b2d22',{align:'center',wordWrap:{width:445},lineSpacing:2}).setOrigin(.5);
    this.button(panelX,628,170,40,'Next →',()=>{this.quizAnswered=false;recordQuizAnswer(this,stage,choice,correct);});
}

function recordQuizAnswer(scene, stage, choice, correct) {
    const questions = QUIZ[stage] || [];
    let attempt = scene.progress.quizAttempt;
    if (!attempt || attempt.stage !== stage) attempt = { stage, index: 0, score: 0 };
    // Treat saved numeric strings and button indexes as numbers before comparing them.
    attempt.index = Number(attempt.index) || 0;
    attempt.score = Number(attempt.score) || 0;

    if (Number(choice) === Number(correct)) attempt.score += 1;
    attempt.index += 1;
    scene.progress.quizAttempt = attempt;

    if (attempt.index < questions.length) {
        scene.save();
        scene.show(stage, false);
        return;
    }

    const score = attempt.score;
    const total = questions.length;
    scene.progress.quizAttempt = null;

    if (score < total) {
        scene.save();
        scene.showQuizRetryPopup(stage, score, total);
        return;
    }

    if (stage === 17) {
        // Ganjaran 100 mata hanya sekali; jawapan tepat kesemua 10 diperlukan.
        if (!scene.progress.completed.includes('pakYong')) {
            scene.progress.coins += 100;
            scene.progress.xp += 100;
            scene.complete('pakYong');
            if (!scene.progress.badges.includes('Pointer Adept')) { scene.progress.badges.push('Pointer Adept'); playSfx(scene,'sfx_coin'); }
        }
        scene.progress.q17 = total;
        scene.save();
        // Beritahu pemain ganjaran telah diterima sebelum kembali ke peta.
        showQuizRewardPopup(scene, 'Quiz 1 complete!', 'You earned 100 coins from Pak Yong.', 16);
        return;
    }

    if (stage === 21) {
        // Tok Wak memberi 50 mata dan Bunga Melur terus masuk ke inventori.
        if (!scene.progress.completed.includes('bunga')) {
            scene.progress.coins += 50;
            scene.progress.xp += 50;
        }
        scene.progress.q21 = total;
        if (!scene.progress.inventory.includes('Bunga Melur')) scene.progress.inventory.push('Bunga Melur');
        scene.complete('bunga');
        scene.save();
        // Beritahu pemain ganjaran Tok Wak dan bunga yang masuk inventori.
        showQuizRewardPopup(scene, 'Quiz 2 complete!', 'You earned 50 coins and received Bunga Melur from Tok Wak.', 16, 'bunga_melur');
    }
}

// Paparkan ganjaran kuiz dengan butang untuk menyambung ke peta Jembal.
export function showQuizRewardPopup(scene, title, reward, nextScreen, itemTexture = null) {
    playSfx(scene,'sfx_coin');
    const tokWakReward=scene.screen===21&&itemTexture==='bunga_melur';
    if(tokWakReward)duck(scene,.4);
    scene.ui.add(scene.add.rectangle(640, 360, 1280, 720, 0x111820, 0.5).setInteractive());
    scene.rounded(640, 360, 700, 360, 0xfff4dc, 0x986b3f);
    scene.text(640, 255, title, 30, '#43291f', { fontStyle: 'bold', align: 'center' }).setOrigin(.5);
    if (itemTexture && scene.textures.exists(itemTexture)) {
        scene.ui.add(scene.add.image(640, 325, itemTexture).setDisplaySize(66, 66));
        scene.text(640, 385, reward, 19, '#4b2d22', { align: 'center', wordWrap: { width: 590 } }).setOrigin(.5);
    } else {
        scene.text(640, 340, reward, 21, '#4b2d22', { align: 'center', wordWrap: { width: 590 } }).setOrigin(.5);
    }
    const continueAfterReward=()=>{scene.show(nextScreen, false);if(tokWakReward)unduck(scene);};
    scene.button(640, 455, 220, 50, 'Continue', continueAfterReward);
    scene.confirmAction=continueAfterReward;
}

// Paparkan satu popup; nyawa berkurang hanya apabila pemain memilih Try Again.
export function showQuizRetryPopup(scene, stage, score, total) {
    scene.rounded(640, 360, 680, 330, 0xf2dfb8, 0x8d6034);
    scene.text(640, 250, 'Try again', 30, '#43291f', { fontStyle: 'bold', align: 'center' }).setOrigin(.5);
    scene.text(640, 310, `Score: ${score}/${total}. You need all ${total} correct answers to pass.`, 19, '#4b2d22', {
        align: 'center', wordWrap: { width: 560 }
    }).setOrigin(.5);
    scene.text(640, 365, `Lives remaining: ${scene.progress.hearts}. Retrying costs one life.`, 17, '#765334', { align: 'center' }).setOrigin(.5);
    const retry=()=>{
        scene.progress.hearts = Math.max(0, (scene.progress.hearts || 0) - 1);
        if (scene.progress.hearts === 0) {
            scene.progress.quizAttempt = null;
            scene.save();
            scene.show(18, false);
            return;
        }
        scene.progress.quizAttempt = { stage, index: 0, score: 0 };
        scene.save();
        scene.show(stage, false);
    };
    scene.button(640, 440, 270, 50, 'Try Again (-1 life)', retry);
    scene.confirmAction=retry;
}
