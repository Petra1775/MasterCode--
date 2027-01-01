import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const PAGE_SIZE = 20;
const body = document.querySelector('#player-progress-rows');
const status = document.querySelector('#player-progress-status');
const pageLabel = document.querySelector('#player-progress-page');
const previousButton = document.querySelector('#player-progress-prev');
const nextButton = document.querySelector('#player-progress-next');
let page = 1;
let requestId = 0;

function progressLabel(value) {
  const step = Number(value);
  if (step === 0) return 'Not started';
  if (step >= 8) return 'Complete';
  if (Number.isInteger(step) && step > 0) return `Step ${step} of 8`;
  return 'In progress';
}

function cell(row, value, className = '') {
  const td = document.createElement('td');
  if (className) td.className = className;
  td.textContent = value;
  row.append(td);
  return td;
}

function render(rows, id) {
  if (id !== requestId) return;
  if (!Array.isArray(rows) || rows.length === 0) {
    if (page > 1) {
      page -= 1;
      loadPage();
      return;
    }
    body.replaceChildren();
    const tr = document.createElement('tr');
    const td = cell(tr, 'No players to show yet.');
    td.colSpan = 3;
    body.append(tr);
    previousButton.disabled = page <= 1;
    nextButton.disabled = true;
    pageLabel.textContent = `Page ${page}`;
    return;
  }

  body.replaceChildren(...rows.map(player => {
    const tr = document.createElement('tr');
    cell(tr, String(player.username || 'Player'));
    cell(tr, String(player.stopped_at || 'Progress not available'));
    cell(tr, progressLabel(player.step_no));
    return tr;
  }));
  previousButton.disabled = page <= 1;
  nextButton.disabled = rows.length < PAGE_SIZE;
  pageLabel.textContent = `Page ${page}`;
}

async function loadPage() {
  const id = ++requestId;
  body.replaceChildren();
  const loading = document.createElement('tr');
  const loadingCell = cell(loading, 'Loading player progress…');
  loadingCell.colSpan = 3;
  body.append(loading);
  status.textContent = '';
  previousButton.disabled = true;
  nextButton.disabled = true;
  pageLabel.textContent = `Page ${page}`;

  try {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Player progress is not configured.');
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/public_player_progress`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ page_no: page })
    });
    if (!response.ok) throw new Error(`Player progress request failed (${response.status}).`);
    render(await response.json(), id);
  } catch (error) {
    if (id !== requestId) return;
    console.warn('Could not load public player progress:', error);
    body.replaceChildren();
    const tr = document.createElement('tr');
    const td = cell(tr, 'Player progress is temporarily unavailable.');
    td.colSpan = 3;
    body.append(tr);
    status.textContent = 'Please try again later.';
    previousButton.disabled = page <= 1;
    nextButton.disabled = true;
  }
}

previousButton?.addEventListener('click', () => {
  if (page <= 1) return;
  page -= 1;
  loadPage();
});
nextButton?.addEventListener('click', () => {
  if (nextButton.disabled) return;
  page += 1;
  loadPage();
});

if (body && status && pageLabel && previousButton && nextButton) loadPage();
