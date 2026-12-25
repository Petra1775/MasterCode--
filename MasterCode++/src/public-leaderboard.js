import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const CACHE_KEY = 'codemaster-public-top3-v1';
const CACHE_MS = 60_000;
export const WELCOME_SHOW_TOP3 = true;
function formatTime(value) { const seconds = Math.max(0, Math.floor(Number(value) || 0)); return `${Math.floor(seconds / 60)} min ${seconds % 60} s`; }
function readCache() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    return saved && Date.now() - saved.at < CACHE_MS && Array.isArray(saved.rows) ? saved.rows : null;
  } catch { return null; }
}
function writeCache(rows) {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rows })); } catch { /* Storage can be disabled. */ }
}
async function fetchTop3() {
  const cached = readCache();
  if (cached) return cached;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/get_top3', {
      method: 'POST', signal: controller.signal,
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: '{}'
    });
    if (!response.ok) throw new Error('Leaderboard request failed.');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Invalid leaderboard response.');
    writeCache(rows);
    return rows;
  } finally { clearTimeout(timeout); }
}

function makeEntry(row, rank) {
  const entry = document.createElement('article');
  entry.className = 'public-podium__entry public-podium__entry--' + rank;
  if (!row) {
    entry.classList.add('is-placeholder');
    const numeral = document.createElement('span'); numeral.className = 'public-podium__rank'; numeral.textContent = String(rank);
    const name = document.createElement('strong'); name.className = 'public-podium__name'; name.textContent = 'No finisher yet';
    entry.append(numeral, name);
    return entry;
  }
  const numeral = document.createElement('span'); numeral.className = 'public-podium__rank'; numeral.textContent = String(rank);
  const name = document.createElement('strong'); name.className = 'public-podium__name'; name.textContent = String(row.out_name || 'Player'); name.title = name.textContent;
  const time = document.createElement('span'); time.className = 'public-podium__time'; time.textContent = formatTime(row.out_seconds);
  entry.append(numeral, name, time);
  return entry;
}
function render(rows) {
  const region = document.querySelector('#public-podium');
  const empty = document.querySelector('#public-leaderboard-empty');
  if (!region || !empty) return;
  if (!rows.length) { region.hidden = true; empty.hidden = false; return; }
  const sorted = rows.slice().sort((a, b) => Number(a.out_seconds) - Number(b.out_seconds) || String(a.out_finished_at || '').localeCompare(String(b.out_finished_at || '')));
  region.replaceChildren(...sorted.slice(0, 3).map((row, index) => makeEntry(row, index + 1)));
  region.hidden = false; empty.hidden = true;
}
function scheduleLoad() {
  if (!WELCOME_SHOW_TOP3) {
    const podium=document.querySelector('#public-podium'); if(podium)podium.hidden=true;
    const empty=document.querySelector('#public-leaderboard-empty'); if(empty)empty.hidden=true;
    return;
  }
  const idle = window.requestIdleCallback || (callback => setTimeout(callback, 450));
  idle(async () => {
    try { render(await fetchTop3()); }
    catch { const podium = document.querySelector('#public-podium'); if (podium) podium.hidden = true; }
  }, { timeout: 2000 });
}

const hero = document.querySelector('.hero');
if (hero && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); scheduleLoad(); }
  }, { threshold: 0.1 });
  observer.observe(hero);
} else scheduleLoad();

for (const button of document.querySelectorAll('[data-start-playing]')) {
  button.addEventListener('click', () => document.querySelector('#start-game')?.click());
}
