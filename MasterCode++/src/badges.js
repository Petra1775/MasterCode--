export const BADGES = [
    { id: 'First Steps', key: 'room', icon: 'assets/firststep.png', howToEarn: 'Leave home to begin.' },
    { id: 'Functions High Skill', key: 'pakYong', icon: 'assets/pointeradept.png', howToEarn: 'Answer all ten questions about C++ functions in Pak Yong’s quiz.' },
    { id: 'Explorer', key: 'bunga', icon: 'assets/explorer.png', howToEarn: 'Pass Tok Wak’s quiz to obtain Bunga Melur.' },
    { id: 'Rescuer', key: 'rescue', icon: 'assets/rescuer.png', howToEarn: 'Rescue Princess Saadong from King Narai.' }
];

export function isEarned(progress, badge) {
    if (!progress || !badge) return false;
    const completed = [...(progress.completed || []), ...(progress.lifetimeCompleted || [])];
    const earned=(progress.badges||[]).some(entry=>String(typeof entry==='string'?entry:entry?.id||entry?.name||entry?.title||'').trim().toLowerCase()===String(badge.id).toLowerCase());
    return earned || completed.includes(badge.key);
}

const LEGACY_FUNCTION_BADGES = new Set(['function adept', 'pointer adept', 'functions adept']);
export function normalizeBadges(progress) {
    if (!progress) return [];
    const source = Array.isArray(progress.badges) ? progress.badges : [];
    let hasFunctionsBadge = false;
    const result = [];
    const seen = new Set();
    for (const entry of source) {
        const isObject = entry && typeof entry === 'object';
        const name = isObject ? (entry.id || entry.name || entry.title || '') : entry;
        const canonical = LEGACY_FUNCTION_BADGES.has(String(name).trim().toLowerCase()) ? 'Functions High Skill' : name;
        if (canonical === 'Functions High Skill') hasFunctionsBadge = true;
        const key = String(canonical || '').trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        result.push(isObject ? { ...entry, ...(entry.id ? { id: canonical } : {}), ...(entry.name ? { name: canonical } : {}), ...(entry.title ? { title: canonical } : {}) } : canonical);
    }
    if (hasFunctionsBadge && !result.some(entry => (typeof entry === 'string' ? entry : entry.id || entry.name || entry.title) === 'Functions High Skill')) result.push('Functions High Skill');
    progress.badges = result;
    return result;
}
