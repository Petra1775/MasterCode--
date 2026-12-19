export const HINT_COST = 5;
export const CODING_HINT_COST = 10;
export const RAJA_GIFT = 50;
export const KIJANG_PRICE = 135;
export const TICKET_PRICE = 15;
export const PAK_YONG_REWARD = 100;
// Increased from 50 to 75 coins so the 15 hints are affordable after mandatory purchases.
export const TOK_WAK_REWARD = 75;
export const HINT_BUDGET_TARGET = 75;
export const MINI_ROUND_SECONDS = 20;
export const MINI_CLICKS_PER_COIN = 4;
export const MINI_MAX_COINS_PER_ROUND = 10;
export const MINI_MAX_ACTIVE = 4;

export function remainingIncome(progress) {
  const completed = progress?.completed || [];
  return (progress?.rajaGift ? 0 : RAJA_GIFT)
    + (completed.includes('pakYong') || Number(progress?.q17) >= 10 ? 0 : PAK_YONG_REWARD)
    + (completed.includes('bunga') || Number(progress?.q21) >= 5 ? 0 : TOK_WAK_REWARD);
}

export function remainingCosts(progress) {
  return (progress?.kijang ? 0 : KIJANG_PRICE)
    + (progress?.ticketPurchased ? 0 : TICKET_PRICE);
}

export function canBuyHint(progress) {
  return Number(progress?.coins || 0) - HINT_COST + remainingIncome(progress) >= remainingCosts(progress);
}
