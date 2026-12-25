import assert from 'node:assert/strict';
import {
  MISSION_STEPS, applyReward, canBuy, canBuyHint, canEnter,
  fullReset, getMissionState, migrateProgress
} from '../src/gamelogic.js';
import { CODING_HINT_COST, HINT_COST, KIJANG_PRICE, RAJA_GIFT, TICKET_PRICE } from '../src/economy.js';
import { normalizeBadges } from '../src/badges.js';
import { QUIZ } from '../src/quizData.js';
import { buildAttempt } from '../src/quizShuffle.js';

const earn=(progress,key,reward={})=>assert.equal(applyReward(progress,{key,...reward}),true,`expected reward ${key}`);
const complete=(progress,key)=>earn(progress,`step:${key}`,{completed:[key]});

assert.equal(HINT_COST,5);
assert.equal(CODING_HINT_COST,10);
assert.equal(KIJANG_PRICE,135);
assert.equal(TICKET_PRICE,15);
assert.equal(RAJA_GIFT,50);

const progress=fullReset({username:'Indra',email:'indra@example.com',muted:true});
assert.equal(progress.username,'Indra');
assert.equal(progress.email,'indra@example.com');
assert.equal(progress.muted,true);
assert.equal(canEnter(17,progress).allowed,false,'Pak Yong must stay locked before the palace route');
assert.equal(canEnter(20,progress).allowed,false,'shop must stay locked before Bunga Melur');
assert.equal(canEnter(22,progress).allowed,false,'harbor must stay locked before buying a Kijang');
assert.equal(canBuy('kijang',progress).allowed,false,'Kijang purchase must stay locked before Tok Wak');

complete(progress,'room');
assert.equal(canEnter(13,progress).allowed,true);
complete(progress,'village');
complete(progress,'metRajaAbdullah');
progress.metRajaAbdullah=true;
earn(progress,'gift:raja-abdullah',{coins:RAJA_GIFT,flags:{rajaGift:true}});
assert.equal(canEnter(17,progress).allowed,true);
earn(progress,'quiz:pakYong:perfect',{coins:100,xp:100});
complete(progress,'pakYong');
progress.q17=10;
earn(progress,'quiz:tokWak:perfect',{coins:75,xp:50,item:'Bunga Melur'});
complete(progress,'bunga');
progress.q21=5;
assert.equal(progress.coins,225,'starting gift and quiz rewards should total 225 coins');
assert.equal(canBuy('kijang',progress).allowed,true);
earn(progress,'purchase:kijang',{coins:-KIJANG_PRICE,item:'Kijang',flags:{kijang:true},completed:['kijang']});
assert.equal(applyReward(progress,{key:'purchase:kijang',coins:-KIJANG_PRICE,item:'Kijang'}),false,'purchase reward must not duplicate');
assert.equal(progress.coins,90);
earn(progress,'purchase:boat-ticket',{coins:-TICKET_PRICE,item:'Boat Ticket',flags:{ticketPurchased:true},completed:['ticket']});
assert.equal(progress.coins,75);
complete(progress,'ayutthaya');
assert.equal(canEnter(26,progress).allowed,true,'King Narai should be reachable after sailing with the Kijang and Serunai');
assert.equal(canEnter(27,progress).allowed,false,'the challenge stays locked until the tribute conversation is completed');
progress.kijangGifted=true;progress.kijangGiven=true;progress.inventory=progress.inventory.filter(item=>item!=='Kijang');
complete(progress,'tribute');
complete(progress,'king');
assert.equal(canEnter(27,progress).allowed,true);
complete(progress,'serunai');
complete(progress,'cucuk');
progress.princessRoomUnlocked=true;
assert.equal(canEnter(30,progress).allowed,true);
complete(progress,'rescue');
progress.melurGiven=true;
progress.inventory=progress.inventory.filter(item=>item!=='Bunga Melur');
complete(progress,'melurGiven');
assert.equal(getMissionState(progress).current,null);
assert.equal(getMissionState(progress).completedCount,MISSION_STEPS.length);

const hintBudget={coins:75,kijang:true,ticketPurchased:true,completed:['pakYong','bunga']};
assert.equal(canBuyHint(hintBudget,HINT_COST).allowed,true);
for(let i=0;i<15;i++)earn(hintBudget,`quiz-hint:${i}`,{coins:-HINT_COST});
assert.equal(hintBudget.coins,0,'15 quiz hints should use the 75-coin budget');
assert.equal(canBuyHint(hintBudget,HINT_COST).allowed,false);
const codingBudget={coins:CODING_HINT_COST,kijang:true,ticketPurchased:true,completed:['pakYong','bunga']};
assert.equal(canBuyHint(codingBudget,CODING_HINT_COST).allowed,true,'exactly 10 coins should buy one coding hint');
earn(codingBudget,'hint:code:test:1',{coins:-CODING_HINT_COST});
assert.equal(applyReward(codingBudget,{key:'hint:code:test:1',coins:-CODING_HINT_COST}),false);
assert.equal(codingBudget.coins,0);
assert.equal(applyReward({coins:2}, {key:'invalid-charge',coins:-3}),false,'a charge cannot take coins below zero');

const old=migrateProgress({username:'Old player',q17:10,q21:5,completed:['rescue'],badges:['Pointer Adept','Functions High Skill','Explorer']});
assert.equal(old.metRajaAbdullah,true);
assert.equal(old.completed.includes('pakYong'),true);
assert.equal(old.completed.includes('bunga'),true);
assert.equal(old.kijangGifted,true);
assert.deepEqual(old.badges,['Functions High Skill','Explorer']);
const migratedAgain=migrateProgress(old);
assert.deepEqual(migratedAgain.completed,old.completed,'migration should be idempotent');
assert.deepEqual(migratedAgain.badges,old.badges,'badge migration should not duplicate names');
assert.deepEqual(normalizeBadges(migratedAgain),['Functions High Skill','Explorer']);

function seededRng(seed) {
  let state = seed >>> 0;
  return max => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) % max;
  };
}

const measuredDistributions = {};
for (const [stage, source] of Object.entries(QUIZ)) {
  const original = structuredClone(source);
  const aggregate = [0, 0, 0, 0];
  const signatures = new Set();
  for (let run = 0; run < 200; run++) {
    const attempt = buildAttempt(source, seededRng((Number(stage) * 1009 + run + 1) >>> 0));
    assert.deepEqual(source, original, `quiz ${stage} source data must not be mutated`);
    assert.equal(attempt.length, source.length);
    assert.deepEqual([...attempt.map(question => question.id)].sort(), [...source.map(question => question[5])].sort(), `quiz ${stage} keeps every stable question id`);
    const sourceById = new Map(source.map(tuple => [tuple[5], tuple]));
    const correctLetters = [];
    for (const question of attempt) {
      const tuple = sourceById.get(question.id);
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options.map(option => option.id)).size, 4);
      assert.deepEqual(question.options.map(option => option.text).sort(), [...tuple[1]].sort(), 'the four source options remain unchanged');
      assert.equal(question.options.filter(option => option.id === question.correctOptionId).length, 1, 'exactly one correct option remains');
      assert.equal(question.why, tuple[3], 'explanation stays attached to its question id');
      assert.equal(question.hint, tuple[6], 'paid hint stays attached to its question id');
      correctLetters.push(question.options.findIndex(option => option.id === question.correctOptionId));
      aggregate[correctLetters.at(-1)]++;
    }
    assert.ok(Math.max(...[0, 1, 2, 3].map(letter => correctLetters.filter(value => value === letter).length)) <= Math.floor(attempt.length / 2), 'a letter is never correct more than half the attempt');
    assert.ok(new Set(correctLetters).size >= Math.min(4, attempt.length), 'correct answers use enough different letters');
    for (let i = 2; i < correctLetters.length; i++) assert.ok(!(correctLetters[i] === correctLetters[i - 1] && correctLetters[i] === correctLetters[i - 2]), 'no correct letter repeats more than twice consecutively');
    signatures.add(`${attempt.map(q => q.id).join('|')}::${attempt.map(q => q.options.map(o => o.id).join(',')).join('|')}`);
  }
  assert.ok(signatures.size > 190, `quiz ${stage} attempts should vary in question and option order`);
  assert.ok(aggregate.filter(count => count > 0).length >= (Number(stage) === 17 ? 4 : 3));
  measuredDistributions[stage] = aggregate;
}

const reset=fullReset(progress);
assert.equal(reset.username,progress.username);
assert.equal(reset.email,progress.email);
assert.equal(reset.coins,0);
assert.equal(reset.xp,0);
assert.equal(reset.hearts,3);
assert.deepEqual(reset.completed,[]);
assert.deepEqual(reset.lifetimeCompleted,[]);
assert.deepEqual(reset.inventory,['Serunai']);
assert.deepEqual(reset.badges,[]);
assert.deepEqual(reset.rewardKeys,[]);

console.log('Logic checks passed: route gates, reward idempotency, coin budgets, reset, legacy migration, and 400 shuffled quiz attempts.');
console.log(`Correct-letter totals across 200 attempts: Pak Yong ${measuredDistributions[17].map((n,i)=>`${String.fromCharCode(65+i)}=${n}`).join(', ')}; Tok Wak ${measuredDistributions[21].map((n,i)=>`${String.fromCharCode(65+i)}=${n}`).join(', ')}.`);
