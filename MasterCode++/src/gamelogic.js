import { hasItem, normalizeInventory } from './items.js';
import { normalizeBadges } from './badges.js';
import { HINT_COST, CODING_HINT_COST, KIJANG_PRICE, TICKET_PRICE, RAJA_GIFT } from './economy.js';

export const MISSION_STEPS = [
  { key: 'pakYong', title: 'Find Pak Yong', description: 'Visit Pak Yong at his house and pass his quiz to earn coins.' },
  { key: 'bunga', title: "Go to Tok Wak's Garden", description: "Answer Tok Wak's questions to obtain the Bunga Melur." },
  { key: 'kijang', title: 'Buy a Kijang', description: 'Spend your coins at the village shop to buy a Kijang.' },
  { key: 'ayutthaya', title: 'Travel to Ayutthaya', description: 'Buy a boat ticket and sail from the harbor.' },
  { key: 'tribute', title: 'Meet King Narai', description: 'Speak with King Narai and offer the Kijang as tribute.' },
  { key: 'rescue', title: 'Rescue Princess Saadong', description: 'Defeat King Narai by sounding the Serunai.' },
  { key: 'melurGiven', title: 'Give Princess Saadong the Bunga Melur', description: 'Present the Bunga Melur to the princess to complete your journey.' }
];
const done = (p, key) => (p?.completed || []).includes(key) || (p?.lifetimeCompleted || []).includes(key);
const has = (p, item) => hasItem(p, item);
export function getMissionState(progress = {}) {
  const steps = MISSION_STEPS.map(step => ({ ...step, complete: done(progress, step.key) || (step.key === 'kijang' && !!progress.kijang) || (step.key === 'tribute' && !!progress.kijangGifted) || (step.key === 'melurGiven' && !!progress.melurGiven) }));
  const currentIndex = steps.findIndex(step => !step.complete);
  return { steps, currentIndex, current: steps[currentIndex] || null, completedCount: steps.filter(step => step.complete).length };
}
export function objectiveFor(progress = {}, screen = 3) {
  if (screen <= 12) return 'Objective: Leave home through the hallway';
  if (!progress.metRajaAbdullah) return screen === 13 || screen === 14 ? 'Objective: Meet Raja Abdullah at the palace' : 'Objective: Follow the Hulubalang to the palace';
  const mission = getMissionState(progress).current;
  if (!mission) return 'Objective: Return home';
  const labels = { pakYong: 'Visit Pak Yong and complete his quiz', bunga: "Visit Tok Wak's Garden and obtain Bunga Melur", kijang: 'Buy a Kijang at the village shop', ayutthaya: 'Buy a boat ticket and sail to Ayutthaya', tribute: 'Offer the Kijang to King Narai', rescue: 'Play the Serunai and rescue Princess Saadong', melurGiven: 'Give Bunga Melur to Princess Saadong' };
  return `Objective: ${labels[mission.key] || mission.title}`;
}
function gate(ok, reason = '', redirect = 16) { return { allowed: !!ok, reason: ok ? '' : reason, redirect }; }
export function canEnter(place, progress = {}) {
  const screen = typeof place === 'number' ? place : ({ home: 3, room: 12, village: 13, palace: 14, mission: 15, map: 16, pakYong: 17, shop: 19, shopKijang: 20, tokWak: 21, harbor: 22, ayutthayaRoute: 23, ayutthayaHarbor: 24, siamPalace: 25, kingNarai: 26, coding: 27, faintedKing: 28, cucuk: 29, princess: 30, completion: 31 }[place]);
  if (!Number.isInteger(screen)) return gate(false, 'Unknown destination.');
  if (screen <= 12 || [3,4,5,6,7,8,9,10,11,12,18].includes(screen)) return gate(true);
  if (screen === 13) return gate(!!progress.completed?.includes('room'), 'Leave home through the hallway first.', 12);
  if (screen === 14) return gate(!!progress.completed?.includes('village'), 'Follow the Hulubalang from the village first.', 13);
  if ([15,16].includes(screen)) return gate(!!progress.metRajaAbdullah, 'Meet Raja Abdullah at the palace first.', 14);
  if (screen === 17) return gate(!!progress.metRajaAbdullah, 'Meet Raja Abdullah first.', 12);
  if (screen === 19) return gate(!!progress.completed?.includes('pakYong'), "Complete Pak Yong's quiz first.", 16);
  if (screen === 20) return gate(!!progress.completed?.includes('bunga') || !!progress.kijang, 'Obtain Bunga Melur from Tok Wak before buying a Kijang.', 16);
  if (screen === 21) return gate(!!progress.completed?.includes('pakYong'), "Complete Pak Yong's quiz first.", 16);
  if (screen === 22) return gate(has(progress, 'Kijang'), 'Buy a Kijang before travelling to the harbor.', 16);
  if (screen === 23) return gate(!!progress.ticketPurchased, 'Buy a boat ticket before boarding.', 22);
  if ([24,25].includes(screen)) return gate(!!progress.ticketPurchased && !!progress.completed?.includes('ayutthaya'), 'Sail to Ayutthaya first.', 22);
  if (screen === 26) return gate(!!progress.ticketPurchased && (!!progress.kijangGifted || has(progress, 'Kijang')) && has(progress, 'Serunai'), progress.kijangGifted ? 'Bring the Serunai to King Narai.' : 'Bring the Kijang and Serunai to King Narai.', 25);
  if (screen === 27) return gate(!!progress.ticketPurchased && !!progress.kijangGifted && !!progress.completed?.includes('tribute') && has(progress, 'Serunai'), 'Offer the Kijang to King Narai first.', 25);
  if (screen === 28) return gate(!!progress.completed?.includes('serunai'), 'Complete the Serunai challenge first.', 27);
  if (screen === 29) return gate(!!progress.completed?.includes('cucuk'), 'King Narai must faint before you can collect Cucuk Sanggul.', 28);
  if (screen === 30) return gate(!!progress.princessRoomUnlocked && !!progress.completed?.includes('cucuk') && has(progress, 'Bunga Melur'), 'Collect Cucuk Sanggul and obtain Bunga Melur first.', progress.completed?.includes('cucuk') ? 21 : 29);
  if (screen === 31) return gate(!!progress.melurGiven && !!progress.completed?.includes('melurGiven'), 'Give Bunga Melur to Princess Saadong first.', 30);
  return gate(false, 'This part of the journey is not available yet.', 16);
}
export function canBuy(item, progress = {}) {
  const name = String(item || '').toLowerCase();
  if (name.includes('hint')) return canBuyHint(progress, name.includes('coding') ? CODING_HINT_COST : HINT_COST);
  const cost = name.includes('ticket') ? TICKET_PRICE : name.includes('kijang') ? KIJANG_PRICE : 0;
  const prereq = name.includes('ticket') ? has(progress, 'Kijang') : name.includes('kijang') ? !!progress.completed?.includes('bunga') : true;
  const already = name.includes('ticket') ? !!progress.ticketPurchased : name.includes('kijang') ? has(progress, 'Kijang') : false;
  return { allowed: prereq && !already && Number(progress.coins || 0) >= cost, cost, reason: already ? 'Already purchased.' : !prereq ? (name.includes('ticket') ? 'A Kijang is required.' : 'Bunga Melur is required first.') : Number(progress.coins || 0) < cost ? `You need ${cost} coins.` : '' };
}
export function canBuyHint(progress = {}, cost = HINT_COST) {
  const coins = Math.max(0, Number(progress.coins) || 0);
  const mandatory = (progress.kijang ? 0 : KIJANG_PRICE) + (progress.ticketPurchased ? 0 : TICKET_PRICE);
  const remaining = (progress.rajaGift ? 0 : RAJA_GIFT) + (progress.completed?.includes('pakYong') ? 0 : 100) + (progress.completed?.includes('bunga') ? 0 : 75);
  return { allowed: coins >= cost && coins - cost + remaining >= mandatory, cost, reason: coins < cost ? `You need ${cost} coins.` : 'Keep enough coins for the Kijang and boat ticket.' };
}
export function applyReward(progress, reward = {}) {
  if (!progress || !reward?.key) return false;
  const coinChange=Number(reward.coins)||0;
  if(coinChange<0&&Number(progress.coins||0)+coinChange<0)return false;
  const hasDone=key=>(progress.completed||[]).includes(key)||(progress.lifetimeCompleted||[]).includes(key);
  const requirements={village:['room'],metRajaAbdullah:['village'],pakYong:['metRajaAbdullah'],bunga:['pakYong'],kijang:['bunga'],ticket:['kijang'],ayutthaya:['ticket'],tribute:['ayutthaya','kijang'],king:['tribute'],serunai:['tribute'],cucuk:['serunai'],rescue:['cucuk'],melurGiven:['rescue','bunga']};
  if((reward.completed||[]).some(key=>(requirements[key]||[]).some(required=>!hasDone(required)&&!(required==='kijang'&&progress.kijang)&&!(required==='ticket'&&progress.ticketPurchased))))return false;
  progress.rewardKeys ||= [];
  if (progress.rewardKeys.includes(reward.key)) return false;
  progress.rewardKeys.push(reward.key);
  progress.coins = Math.max(0, Number(progress.coins || 0) + coinChange);
  progress.xp = Math.max(0, Number(progress.xp || 0) + (Number(reward.xp) || 0));
  if (reward.item) { progress.inventory ||= []; progress.inventory.push(reward.item); normalizeInventory(progress); }
  if (reward.flags) Object.assign(progress, reward.flags);
  if (reward.completed) { progress.completed ||= []; progress.lifetimeCompleted ||= []; for (const key of reward.completed) { if (!progress.completed.includes(key)) progress.completed.push(key); if (!progress.lifetimeCompleted.includes(key)) progress.lifetimeCompleted.push(key); } }
  return true;
}
export function fullReset(previous = {}) {
  return { username: previous.username || 'Adventurer', email: previous.email || '', coins: 0, xp: 0, hearts: 3, level: 1, inventory: ['Serunai'], completed: [], lifetimeCompleted: [], badges: [], rewardKeys: [], metRajaAbdullah: false, rajaGift: false, hintsBought: {}, hintsUsed: 0, miniBest: 0, miniRounds: 0, kijang: false, kijangGifted: false, kijangGiven: false, melurGiven: false, bungaGiven: false, ticketPurchased: false, princessRoomUnlocked: false, q17: 0, q21: 0, qf: 0, quizAttempt: null, codingRun: null, codingStep: 0, gameComplete: false, startedAt: new Date().toISOString(), completedAt: null, muted: !!previous.muted };
}
export const startNewRun = fullReset;
export function migrateProgress(progress = {}) {
  const p = { ...progress };
  p.completed = [...new Set(Array.isArray(p.completed) ? p.completed : [])];
  p.lifetimeCompleted = [...new Set(Array.isArray(p.lifetimeCompleted) ? p.lifetimeCompleted : [])];
  if(p.lifetimeCompleted.length)p.lifetimeCompleted=[...new Set([...p.lifetimeCompleted,...p.completed])];
  else p.lifetimeCompleted=[...p.completed];
  if(Number(p.q17)>=10&&!p.completed.includes('pakYong'))p.completed.push('pakYong');
  if(Number(p.q21)>=5&&!p.completed.includes('bunga'))p.completed.push('bunga');
  if(p.metRajaAbdullah&&!p.completed.includes('village'))p.completed.push('village');
  if((p.metRajaAbdullah||p.completed.includes('metRajaAbdullah'))&&!p.completed.includes('room'))p.completed.push('room');
  const legacy = new Set([...p.completed,...p.lifetimeCompleted]);
  p.metRajaAbdullah=!!(p.metRajaAbdullah||legacy.has('metRajaAbdullah')||legacy.has('pakYong')||legacy.has('bunga')||legacy.has('kijang')||legacy.has('tribute')||legacy.has('serunai')||legacy.has('rescue'));
  if(p.metRajaAbdullah&&!p.completed.includes('village'))p.completed.push('village');
  if(p.metRajaAbdullah&&!p.completed.includes('room'))p.completed.push('room');
  p.kijang=!!(p.kijang||legacy.has('kijang')||legacy.has('tribute')||legacy.has('king')||legacy.has('serunai')||legacy.has('cucuk')||legacy.has('rescue'));
  p.kijangGifted=!!(p.kijangGifted||p.kijangGiven||legacy.has('tribute')||legacy.has('king')||legacy.has('serunai')||legacy.has('cucuk')||legacy.has('rescue'));
  p.kijangGiven=!!(p.kijangGiven||p.kijangGifted);
  p.ticketPurchased=!!(p.ticketPurchased||legacy.has('ticket')||legacy.has('ayutthaya')||legacy.has('tribute')||legacy.has('king')||legacy.has('serunai')||legacy.has('cucuk')||legacy.has('rescue'));
  p.melurGiven=!!(p.melurGiven||p.bungaGiven||legacy.has('melurGiven')||legacy.has('bungaGiven'));
  p.bungaGiven=!!(p.bungaGiven||p.melurGiven);
  p.rewardKeys = [...new Set(Array.isArray(p.rewardKeys) ? p.rewardKeys : [])];
  const legacyRewards=[];
  if(p.rajaGift)legacyRewards.push('gift:raja-abdullah');
  if(p.completed.includes('pakYong')||Number(p.q17)>=10)legacyRewards.push('quiz:pakYong:perfect');
  if(p.completed.includes('bunga')||Number(p.q21)>=5)legacyRewards.push('quiz:tokWak:perfect');
  if(p.kijang)legacyRewards.push('purchase:kijang');
  if(p.ticketPurchased)legacyRewards.push('purchase:boat-ticket');
  p.rewardKeys=[...new Set([...p.rewardKeys,...legacyRewards])];
  p.coins = Math.max(0, Number(p.coins) || 0); p.xp = Math.max(0, Number(p.xp) || 0); p.hearts = Math.min(3, Math.max(0, Number(p.hearts ?? 3) || 0));
  p.inventory = Array.isArray(p.inventory) ? p.inventory : ['Serunai'];
  normalizeInventory(p);
  if(p.kijang&&!p.inventory.includes('Kijang'))p.inventory.push('Kijang');
  if(p.ticketPurchased&&!p.inventory.includes('Boat Ticket'))p.inventory.push('Boat Ticket');
  if(p.completed.includes('bunga')&&!p.melurGiven&&!p.inventory.includes('Bunga Melur'))p.inventory.push('Bunga Melur');
  if(p.melurGiven)p.inventory=p.inventory.filter(item=>item!=='Bunga Melur');
  if(p.kijangGifted)p.inventory=p.inventory.filter(item=>item!=='Kijang');
  normalizeInventory(p);
  normalizeBadges(p);
  p.hintsBought = p.hintsBought && typeof p.hintsBought === 'object' ? p.hintsBought : {};
  p.princessRoomUnlocked = !!(p.princessRoomUnlocked || Number(p.resumeScreen) === 30 || p.completed.includes('rescue') || p.completed.includes('melurGiven'));
  if (p.ticketPurchased&&!p.completed.includes('ticket')) p.completed.push('ticket');
  if (p.kijangGifted) p.kijangGiven = true;
  if (p.melurGiven) p.bungaGiven = true;
  p.lifetimeCompleted=[...new Set([...p.lifetimeCompleted,...p.completed])];
  const sequence=['room','village','metRajaAbdullah','pakYong','bunga','kijang','ticket','ayutthaya','tribute','king','serunai','cucuk','rescue','melurGiven','bungaGiven'];
  const sortKnown=list=>{const present=new Set(list);return [...sequence.filter(key=>present.has(key)),...list.filter(key=>!sequence.includes(key))];};
  p.completed=sortKnown(p.completed);p.lifetimeCompleted=sortKnown(p.lifetimeCompleted);
  return p;
}
