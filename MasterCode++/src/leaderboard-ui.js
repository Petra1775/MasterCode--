import { fetchLeaderboardTop, getMyRank } from './leaderboard.js';
import { element, openPanel, panelButton } from './ui/overlay.js';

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
function medal(rank) {
  return element('span', `cm-lb-rank-chip cm-lb-rank-chip--${rank}`, String(rank));
}
function hearts(row, compactRow = false) {
  return element('span', `cm-lb-hearts${compactRow ? ' cm-lb-row-hearts' : ''}`, `♥ ${Math.max(0, Number(row.out_hearts) || 0)}`);
}
function podiumCard(row, rank) {
  const card = element('article', `cm-lb-podium-card cm-lb-podium-card--${rank}${row?.out_is_me ? ' is-me' : ''}${row ? '' : ' is-placeholder'}`);
  if (!row) {
    card.append(medal(rank), element('strong', 'cm-lb-podium-name', '?'), element('span', 'cm-lb-placeholder-copy', 'Be the next champion'));
    return card;
  }
  card.append(medal(rank), element('strong', 'cm-lb-podium-name', String(row.out_name || 'Player')), element('span', 'cm-lb-podium-time', formatTime(row.out_seconds)), hearts(row));
  if (row.out_is_me) card.append(element('span', 'cm-lb-you-chip', 'YOU'));
  return card;
}
function rankingRow(row, rank) {
  const item = element('article', `cm-lb-row${row.out_is_me ? ' is-me' : ''}`);
  item.append(element('span', `cm-lb-rank-chip cm-lb-rank-chip--${rank}`, String(rank)), element('strong', 'cm-lb-name', String(row.out_name || 'Player')), element('span', 'cm-lb-time', formatTime(row.out_seconds)), hearts(row, true), element('span', 'cm-lb-xp', `${Math.max(0, Number(row.out_xp) || 0)} XP`), element('time', 'cm-lb-date', relativeDate(row.out_finished_at)));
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
  const weekCountdown=element('p','cm-lb-week-countdown','');weekCountdown.hidden=true;
  controls.append(tabs, weekCountdown, refresh);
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
      empty.append(element('p', '', period==='week'?'No finishers this week yet. Be the first!':'No finishers yet. Be the first!'));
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
    weekCountdown.hidden=period!=='week';
    updateWeekCountdown();
    status.textContent = '';
    body.replaceChildren(skeletonRows());
    refresh.disabled = true;
    // Request the viewer's rank separately. A rank failure or empty result must
    // never prevent the public list from rendering.
    getMyRank(period, force).then(result => { if (alive(id)) updateBest(result); }).catch(() => { if (alive(id)) updateBest(null); });
    const boardResult = await fetchLeaderboardTop(20, period, { refresh: force });
    if (!alive(id)) return;
    refresh.disabled = false;
    if (boardResult.error) { showError(boardResult.error); return; }
    const rows = Array.isArray(boardResult.data) ? boardResult.data.slice().sort((a, b) => Number(a.out_seconds) - Number(b.out_seconds) || String(a.out_finished_at || '').localeCompare(String(b.out_finished_at || ''))) : [];
    render(rows);
  }
  function updateWeekCountdown(){
    if(weekCountdown.hidden)return;
    const now=new Date();
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now);
    const value=Object.fromEntries(parts.map(part=>[part.type,part.value]));
    const dayIndex={Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6,Sun:7}[value.weekday]||1;
    const daysUntilMonday=8-dayIndex;
    const targetLocal=Date.UTC(Number(value.year),Number(value.month)-1,Number(value.day)+daysUntilMonday,0,0,0)-8*60*60*1000;
    const seconds=Math.max(0,Math.floor((targetLocal-now.getTime())/1000));
    const days=Math.floor(seconds/86400),hours=Math.floor((seconds%86400)/3600),minutes=Math.floor((seconds%3600)/60);
    weekCountdown.textContent=`Resets in ${days} d ${hours} h ${minutes} min (Malaysia time)`;
  }
  const countdownTimer=setInterval(()=>{
    if(!panel.root.isConnected){clearInterval(countdownTimer);countdownObserver.disconnect();return;}
    updateWeekCountdown();
  },60_000);
  const countdownObserver=new MutationObserver(()=>{
    if(!panel.root.isConnected){clearInterval(countdownTimer);countdownObserver.disconnect();}
  });
  countdownObserver.observe(panel.root.parentNode,{childList:true});
  load('all');
  return panel;
}
