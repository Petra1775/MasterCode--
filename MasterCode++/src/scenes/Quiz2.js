export const QUIZ = {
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

export function quiz(stage) {
this.hud();let arr=QUIZ[stage],idx=stage===17?this.progress.q17:stage===21?this.progress.q21:this.progress.qf;idx=Math.max(0,idx);
let q=arr[idx],title=stage===17?'Pak Yong’s Pointer Quiz':stage===21?'Tok Wak’s Quiz':'Final Pointer Quiz';
this.rounded(995,370,510,570,0x10283a,0xb58b4e);this.text(995,120,title+'  '+(idx+1)+'/'+arr.length,21,'#f2d89f',{fontStyle:'bold',align:'center',wordWrap:{width:450}}).setOrigin(.5);this.text(780,185,q[0],20,'#fff5dc',{wordWrap:{width:430}});
q[1].forEach((a,i)=>this.button(995,300+i*76,445,58,String.fromCharCode(65+i)+'. '+a,()=>this.answer(stage,i,q[2])));
this.text(995,595,stage===17?'Each correct answer earns 10 coins.':'A wrong answer costs one heart.',14,'#f2d89f',{align:'center'}).setOrigin(.5);
this.npc(280,480,stage===17?'Pak Yong':'Tok Wak',0x70502f);
  
}

export function answer(stage,choice,correct) {
if(choice!==correct){this.progress.hearts--;this.save();if(this.progress.hearts<=0){this.retry=stage;this.retryCoins=this.progress.coins;this.progress.retryScreen=stage;this.progress.retryCoins=this.progress.coins;this.show(18);}else this.message('Try again','You have '+this.progress.hearts+' hearts left.');return;}
if(stage===17){this.progress.q17++;this.progress.coins+=10;this.progress.xp+=5;if(this.progress.q17>=QUIZ[17].length){this.complete('pakYong');if(!this.progress.badges.includes('Pointer Adept'))this.progress.badges.push('Pointer Adept');this.show(19);}else this.show(17);}
else if(stage===21){this.progress.q21++;this.progress.xp+=8;if(this.progress.q21>=QUIZ[21].length){if(!this.progress.inventory.includes('Bunga Melur'))this.progress.inventory.push('Bunga Melur');if(!this.progress.inventory.includes('Serunai'))this.progress.inventory.push('Serunai');this.complete('bunga');this.show(22);}else this.show(21);}
else{this.progress.qf++;this.progress.xp+=10;if(this.progress.qf>=2){this.complete('rescue');this.progress.badges.push('Explorer');this.show(30);}else this.show(29);}
this.save();
  
}
