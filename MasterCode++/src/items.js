// Canonical item metadata and the legacy names retained by older progress saves.
export const ITEMS = [
    { id: 'Serunai', names: ['Serunai', 'serunai'], icon: 'assets/serunai.png', desc: 'A flute used in the function challenge.', flags: [] },
    { id: 'Kijang', names: ['Kijang', 'kijang', 'Kijang (deer)'], icon: 'assets/kijang/kijang.png', desc: 'A tribute for King Narai.', flags: ['kijang', 'kijangGifted', 'kijangGiven'], completedKeys: ['kijang', 'tribute'] },
    { id: 'Bunga Melur', names: ['Bunga Melur', 'bunga_melur', 'Bunga melur'], icon: 'assets/bunga_melur.png', desc: 'A gift for Princess Saadong.', flags: ['melurGiven', 'bungaGiven'], completedKeys: ['bunga'] },
    { id: 'Cucuk Sanggul', names: ['Cucuk Sanggul', 'Susuk Sanggul', 'cucuk_sanggul'], icon: 'assets/cucuk_sanggul.png', desc: 'Collected after the palace challenge.', flags: [], completedKeys: ['cucuk'] },
    { id: 'Boat Ticket', names: ['Boat Ticket', 'boat_ticket'], icon: 'assets/boatticket.jpg', desc: 'Used to travel between harbors.', flags: ['ticketPurchased'] }
];

export function normalizeItemName(name) {
    return typeof name === 'string' ? name.trim().toLowerCase().replace(/[\s_]/g, '') : '';
}

const ITEM_BY_ALIAS = new Map(ITEMS.flatMap(item => item.names.map(name => [normalizeItemName(name), item.id])));
const ITEM_BY_ID = new Map(ITEMS.map(item => [normalizeItemName(item.id), item]));

export function hasItem(progress, itemOrId) {
    const requestedId = typeof itemOrId === 'string'
        ? ITEM_BY_ALIAS.get(normalizeItemName(itemOrId)) || itemOrId
        : '';
    const item = typeof itemOrId === 'string' ? ITEM_BY_ID.get(normalizeItemName(requestedId)) : itemOrId;
    if (!item || !progress) return false;
    const aliases = new Set(item.names.map(normalizeItemName));
    const inventory = Array.isArray(progress.inventory) ? progress.inventory : [];
    const inInventory = inventory.some(name => aliases.has(normalizeItemName(name)));
    const hasFlag = (item.flags || []).some(flag => !!progress[flag]);
    const completed = [...(progress.completed || []), ...(progress.lifetimeCompleted || [])];
    const hasCompletion = (item.completedKeys || []).some(key => completed.includes(key));
    return inInventory || hasFlag || hasCompletion;
}

// Convert recognized aliases to canonical ids and remove duplicate entries.
export function normalizeInventory(progress) {
    if (!progress) return [];
    const source = Array.isArray(progress.inventory) ? progress.inventory : [];
    const normalized = [];
    const seen = new Set();
    source.forEach(value => {
        if (typeof value !== 'string' || !value.trim()) return;
        const trimmed = value.trim();
        const key = normalizeItemName(trimmed);
        const canonical = ITEM_BY_ALIAS.get(key) || trimmed;
        const canonicalKey = normalizeItemName(canonical);
        if (seen.has(canonicalKey)) return;
        seen.add(canonicalKey);
        normalized.push(canonical);
    });
    progress.inventory = normalized;
    return normalized;
}
