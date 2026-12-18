import { getSupabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase.js';

const queryCache = new Map();
const CACHE_MS = 60_000;
const PUBLIC_TOP3_CACHE_KEY = 'codemaster-public-top3-v1';
async function rpc(name, args = {}) {
    try {
        const client = await getSupabase();
        if (!client) return { data: null, error: new Error('Leaderboard service is unavailable.') };
        const response = await client.rpc(name, args);
        const error = response.error
            ? { ...response.error, name: response.error.name, message: response.error.message || String(response.error), status: response.status, statusText: response.statusText }
            : null;
        return { data: response.data, error, status: response.status, statusText: response.statusText };
    } catch (error) {
        return { data: null, error };
    }
}
async function cached(key, load, refresh = false) {
    const previous = queryCache.get(key);
    if (!refresh && previous && Date.now() - previous.at < CACHE_MS) return previous.result;
    const result = await load();
    if (!result.error) queryCache.set(key, { at: Date.now(), result });
    return result;
}
export function clearLeaderboardCache() { queryCache.clear(); }
function readPublicTop3SessionCache() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(PUBLIC_TOP3_CACHE_KEY) || 'null');
        return saved && Date.now() - saved.at < CACHE_MS && Array.isArray(saved.rows) ? saved.rows : null;
    } catch { return null; }
}
function writePublicTop3SessionCache(rows) {
    try { sessionStorage.setItem(PUBLIC_TOP3_CACHE_KEY, JSON.stringify({ at: Date.now(), rows })); } catch { /* Session storage may be disabled. */ }
}
async function fetchPublicTop3() {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { data: null, error: Object.assign(new Error('Leaderboard service is not configured.'), { code: 'CONFIG' }) };
    const sessionRows = readPublicTop3SessionCache();
    if (sessionRows) return { data: sessionRows, error: null, fromSessionCache: true };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_top3`, {
            method: 'POST', signal: controller.signal,
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
            body: '{}'
        });
        let payload = null;
        try { payload = await response.json(); } catch { /* The response status still identifies the failure. */ }
        if (!response.ok) {
            const error = Object.assign(new Error(payload?.message || payload?.error || `Leaderboard request failed (${response.status}).`), {
                status: response.status, code: payload?.code || null, details: payload?.details || null
            });
            return { data: null, error, status: response.status, statusText: response.statusText };
        }
        if (!Array.isArray(payload)) return { data: null, error: new Error('Invalid leaderboard response.'), status: response.status };
        writePublicTop3SessionCache(payload);
        return { data: payload, error: null, status: response.status, statusText: response.statusText, usedPublicFallback: true };
    } catch (error) {
        return { data: null, error, status: error?.name === 'AbortError' ? 408 : null };
    } finally { clearTimeout(timeout); }
}
export function startRun(name) {
    return rpc('start_run', { p_name: String(name || 'Player').trim().slice(0, 24) || 'Player' });
}
export async function heartbeat() {
    const result = await rpc('run_heartbeat');
    if (result.error) return result;
    const value = Array.isArray(result.data) ? result.data[0] : result.data;
    return { ...result, data: value ?? null };
}
export function finishRun({ xp = 0, coins = 0, hearts = 0 } = {}) {
    return rpc('finish_run', { p_xp: xp, p_coins: coins, p_hearts: hearts });
}
export function fetchLeaderboardTop(limit = 20, period = 'all', { refresh = false } = {}) {
    const count = Math.max(1, Math.min(100, Number(limit) || 20));
    const selectedPeriod = period === 'week' ? 'week' : 'all';
    const fullKey = `board:${selectedPeriod}:100`;
    const fullBoard = () => cached(fullKey, () => rpc('get_leaderboard', { p_limit: 100, p_period: selectedPeriod }), refresh);
    // Reuse the authenticated full-board cache whenever it is already warm.
    // On the initial home screen, however, request the proven public podium RPC
    // immediately. Do not wait for the asynchronously loaded SDK and then time
    // out before a fallback can run.
    if (count <= 3 && selectedPeriod === 'all') {
        const previous = queryCache.get(fullKey);
        if (!refresh && previous && Date.now() - previous.at < CACHE_MS && !previous.result.error) {
            return Promise.resolve({ ...previous.result, data: Array.isArray(previous.result.data) ? previous.result.data.slice(0, count) : previous.result.data });
        }
        return cached('board:public-top3', fetchPublicTop3, refresh).then(async publicResult => {
            if (!publicResult.error) return { ...publicResult, data: publicResult.data.slice(0, count) };
            const fullResult = await fullBoard();
            if (!fullResult.error) return { ...fullResult, data: Array.isArray(fullResult.data) ? fullResult.data.slice(0, count) : fullResult.data };
            const error = Object.assign(new Error(publicResult.error.message || fullResult.error.message), {
                status: publicResult.status ?? fullResult.status,
                code: publicResult.error.code || fullResult.error.code || null,
                primaryError: publicResult.error,
                fallbackError: fullResult.error
            });
            return { ...publicResult, error };
        });
    }
    return fullBoard().then(result => ({ ...result, data: Array.isArray(result.data) ? result.data.slice(0, count) : result.data }));
}
export function getLeaderboard({ limit = 20, period = 'all', refresh = false } = {}) {
    return fetchLeaderboardTop(limit, period, { refresh });
}
export function getTop3({ refresh = false } = {}) {
    return fetchLeaderboardTop(3, 'all', { refresh });
}
export function getMyRank(period = 'all', refresh = false) {
    return cached('rank:' + period, () => rpc('get_my_rank', { p_period: period }), refresh);
}
export function formatDuration(seconds) {
    const value = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);
    const remainder = value % 60;
    const pad = number => String(number).padStart(2, '0');
    return hours ? hours + ':' + pad(minutes) + ':' + pad(remainder) : minutes + ':' + pad(remainder);
}
