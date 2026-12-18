import { fetchLeaderboardTop, getMyRank } from './leaderboard.js';
import { element, iconSvg, openPanel, panelButton } from './ui/overlay.js';

function formatTime(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}
function relativeDate(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Date unavailable';
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
  if (days === 0) return 'Finished today';
  if (days === 1) return 'Finished 1 day ago';
  if (days < 30) return `Finished ${days} days ago`;
  const months = Math.floor(days / 30);
  return `Finished ${months} ${months === 1 ? 'month' : 'months'} ago`;
}
function initials(name) {
  const parts = String(name || 'Player').trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts.at(-1)[0] : parts[0]?.slice(0, 2) || 'P').toUpperCase();
}
function colorFor(name) {
  let hash = 0;
  for (const character of String(name || 'Player')) hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0;
  const palette = ['#446b58', '#5b6388', '#865640', '#557783', '#765982', '#7d6a3e'];
  return palette[Math.abs(hash) % palette.length];
}
function avatar(name, large = false) {
  const node = element('span', `cm-lb-avatar${large ? ' cm-lb-avatar--large' : ''}`, initials(name));
  node.style.backgroundColor = colorFor(name);
  node.setAttribute('aria-hidden', 'true');
  return node;
}
function crownSvg() {
  const crown = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  crown.setAttribute('viewBox', '0 0 48 36'); crown.setAttribute('aria-label', 'Champion');
  crown.classList.add('cm-lb-crown');
  crown.innerHTML = '<path d="M5 27 2 9l12 8 10-14 10 14 12-8-3 18H5Z" fill="#e0a82e" stroke="#72501d" stroke-width="2" stroke-linejoin="round"/><path d="M7 30h34v4H7z" fill="#bc8320" stroke="#72501d" stroke-width="1.5"/><circle cx="3" cy="7" r="2" fill="#fff0ba"/><circle cx="24" cy="2" r="2" fill="#fff0ba"/><circle cx="45" cy="7" r="2" fill="#fff0ba"/>';
  return crown;
}
function medal(rank) {
  const tones = { 1: 'gold', 2: 'silver', 3: 'bronze' };
  return element('span', `cm-lb-medal cm-lb-medal--${tones[rank] || 'neutral'}`, String(rank));
}
function hearts(row, compactRow = false) {
  const node = element('span', `cm-lb-hearts${compactRow ? ' cm-lb-row-hearts' : ''}`);
  node.append(iconSvg('heart'), document.createTextNode(String(Math.max(0, Number(row.out_hearts) || 0))));
  return node;
}
function podiumCard(row, rank) {
  const card = element('article', `cm-lb-podium-card cm-lb-podium-card--${rank}${row?.out_is_me ? ' is-me' : ''}${row ? '' : ' is-placeholder'}`);
  if (!row) {
    card.append(medal(rank), avatar('Champion', rank === 1), element('strong', 'cm-lb-podium-name', '?'), element('span', 'cm-lb-placeholder-copy', 'Be the next champion'));
    return card;
  }
  if (rank === 1) card.append(crownSvg());
  card.append(medal(rank), avatar(row.out_name, rank === 1), element('strong', 'cm-lb-podium-name', String(row.out_name || 'Player')), element('span', 'cm-lb-podium-time', formatTime(row.out_seconds)), hearts(row));
  if (row.out_is_me) card.append(element('span', 'cm-lb-you-chip', 'YOU'));
  return card;
}
function rankingRow(row, rank) {
  const item = element('article', `cm-lb-row${row.out_is_me ? ' is-me' : ''}`);
  item.append(element('span', 'cm-lb-rank', `#${rank}`), avatar(row.out_name), element('strong', 'cm-lb-name', String(row.out_name || 'Player')), element('span', 'cm-lb-time', formatTime(row.out_seconds)), hearts(row, true), element('span', 'cm-lb-xp', `${Math.max(0, Number(row.out_xp) || 0)} XP`), element('time', 'cm-lb-date', relativeDate(row.out_finished_at)));
  if (row.out_is_me) item.append(element('span', 'cm-lb-you-chip', 'YOU'));
  item.title = `${row.out_name || 'Player'} · ${formatTime(row.out_seconds)}`;
  return item;
}
function skeletonRows() {
  const rows = element('div', 'cm-lb-skeleton-list');
  for (let i = 0; i < 5; i++) rows.append(element('div', 'cm-lb-skeleton-row'));
  return rows;
}
function errorMessage(error) {
  if (error?.status === 401 || error?.status === 403) return 'Please log in again to view the leaderboard.';
  if (error?.status === 404 || error?.code === 'PGRST202') return 'The leaderboard is not available yet.';
  return 'We could not load the leaderboard. Please check your connection.';
}

export function openLeaderboard(scene, { onClose } = {}) {
  if (scene.progress?.runSubmissionPending && !scene.progress.runSubmitted) scene.submitRunResult?.();
  const returnScreen = scene.screen;
  const panel = openPanel(scene, {
    title: 'Fastest Finishers', subtitle: 'Who rescued Princess Saadong the quickest?',
    closeLabel: returnScreen === 3 ? '← Main card' : '← Back',
    onClose: onClose || (() => scene.show(returnScreen, false))
  });
  panel.root.classList.add('cm-leaderboard-overlay');
  panel.root.setAttribute('aria-label', 'Fastest Finishers leaderboard');
  const controls = element('div', 'cm-lb-controls');
  const tabs = element('div', 'cm-lb-tabs');
  const allTab = panelButton('All time', () => load('all', true), 'secondary');
  const weekTab = panelButton('This week', () => load('week', true), 'secondary');
  allTab.classList.add('is-selected'); allTab.setAttribute('aria-pressed', 'true'); weekTab.setAttribute('aria-pressed', 'false');
  tabs.append(allTab, weekTab);
  const refresh = panelButton('↻', () => load(period, true), 'secondary');
  refresh.classList.add('cm-lb-refresh'); refresh.setAttribute('aria-label', 'Refresh leaderboard'); refresh.title = 'Refresh leaderboard';
  controls.append(tabs, refresh);
  const status = element('p', 'cm-lb-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const body = element('div', 'cm-lb-content');
  const bestBar = element('div', 'cm-lb-bestbar');
  const bestText = element('p', '', 'You have not finished yet. Finish the adventure to join the board.');
  const play = panelButton('Play now', () => { panel.close(); scene.startAdventure?.(); }, 'primary');
  bestBar.append(bestText, play);
  const privacy = element('p', 'cm-lb-privacy', 'Usernames are shown to other players. Emails are never shown.');
  panel.body.append(controls, status, body);
  panel.footer.append(bestBar, privacy);
  let period = 'all', requestId = 0;
  const alive = id => id === requestId && panel.root.isConnected;

  function showError(error) {
    body.replaceChildren();
    const box = element('div', 'cm-lb-error');
    box.append(element('p', '', errorMessage(error)));
    box.append(panelButton('Retry', () => load(period, true), 'primary'));
    body.append(box);
  }
  function updateBest(result) {
    const row = Array.isArray(result?.data) ? result.data[0] : result?.data;
    if (!result?.error && row && Number(row.out_rank) > 0) {
      bestText.textContent = `Your best: ${formatTime(row.out_seconds)} · Rank #${row.out_rank} of ${row.out_total}`;
      play.hidden = true;
    } else {
      bestText.textContent = 'You have not finished yet. Finish the adventure to join the board.';
      play.hidden = false;
    }
  }
  function render(rows) {
    body.replaceChildren();
    const podium = element('div', 'cm-lb-podium');
    podium.append(podiumCard(rows[1] || null, 2), podiumCard(rows[0] || null, 1), podiumCard(rows[2] || null, 3));
    body.append(podium);
    if (!rows.length) {
      const empty = element('div', 'cm-lb-empty');
      const emblem = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      emblem.setAttribute('viewBox', '0 0 100 78'); emblem.setAttribute('aria-hidden', 'true');
      emblem.innerHTML = '<path d="M18 59h64v10H18zM25 48h50v9H25zM33 29h34v18H33zM21 25l15 9 14-25 14 25 15-9-5 23H27z" fill="#d3a648" stroke="#79572e" stroke-width="3"/><path d="M42 78h16" stroke="#79572e" stroke-width="4" stroke-linecap="round"/>';
      empty.append(emblem, element('p', '', 'No finishers yet. Be the first!'));
      body.append(empty); return;
    }
    const rankedRows = rows.slice(3);
    if (rankedRows.length) {
      const list = element('div', 'cm-lb-list');
      rankedRows.forEach((row, index) => { const item = rankingRow(row, index + 4); item.style.animationDelay = `${Math.min(index * 35, 700)}ms`; list.append(item); });
      body.append(list);
    }
  }
  async function load(nextPeriod = period, force = false) {
    period = nextPeriod;
    const id = ++requestId;
    allTab.classList.toggle('is-selected', period === 'all'); allTab.setAttribute('aria-pressed', String(period === 'all'));
    weekTab.classList.toggle('is-selected', period === 'week'); weekTab.setAttribute('aria-pressed', String(period === 'week'));
    status.textContent = '';
    body.replaceChildren(skeletonRows());
    refresh.disabled = true;
    // Request the viewer's rank separately. A rank failure or empty result must
    // never prevent the public list from rendering.
    getMyRank(period, force).then(result => { if (alive(id)) updateBest(result); }).catch(() => { if (alive(id)) updateBest(null); });
    const boardResult = await fetchLeaderboardTop(100, period, { refresh: force });
    if (!alive(id)) return;
    refresh.disabled = false;
    if (boardResult.error) { showError(boardResult.error); return; }
    const rows = Array.isArray(boardResult.data) ? boardResult.data.slice().sort((a, b) => Number(a.out_seconds) - Number(b.out_seconds) || String(a.out_finished_at || '').localeCompare(String(b.out_finished_at || ''))) : [];
    render(rows);
  }
  load('all');
  return panel;
}
