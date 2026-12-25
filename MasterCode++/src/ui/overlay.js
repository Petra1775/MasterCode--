const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Resolve the shared overlay mount so panels remain inside the fullscreen element.
export function getOverlayRoot() {
  const root = document.getElementById('ui-root');
  if (!root) throw new Error('Missing #ui-root overlay mount inside #game-container.');
  ensureOverlayStyles(root);
  return root;
}

function ensureOverlayStyles(root) {
  if (getComputedStyle(document.documentElement).getPropertyValue('--cm-css-loaded').trim() === '1') return;
  if (root.querySelector('[data-cm-css-warning]')) return;
  const warning = document.createElement('div');
  warning.dataset.cmCssWarning = '';
  warning.setAttribute('role', 'status');
  Object.assign(warning.style, { position:'absolute', inset:'12px 12px auto', zIndex:'99999', boxSizing:'border-box', padding:'12px 16px', border:'2px solid #e0a82e', borderRadius:'10px', background:'#2a1d14', color:'#fff4dc', font:'700 16px Nunito,Arial,sans-serif', textAlign:'center' });
  warning.textContent = 'Loading the latest version...';
  root.append(warning);
  const params = new URLSearchParams(location.search);
  if (params.get('cm_css_reload') !== '1') {
    params.set('cm_css_reload', '1'); params.set('cm_css_cache', String(Date.now()));
    document.querySelectorAll('link[rel="stylesheet"][href]').forEach(link => {
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin) { url.searchParams.set('v', params.get('cm_css_cache')); link.href = url.href; }
    });
    setTimeout(() => location.replace(`${location.pathname}?${params}${location.hash}`), 100);
  } else {
    const reload = document.createElement('button'); reload.type = 'button'; reload.textContent = 'Reload';
    Object.assign(reload.style, { marginLeft:'12px', minHeight:'40px', padding:'6px 14px', border:'1px solid #e0a82e', borderRadius:'8px', background:'#e0a82e', color:'#2a1d14', font:'800 14px Nunito,Arial,sans-serif' });
    reload.addEventListener('click', () => location.reload()); warning.append(reload);
  }
}

export function panelButton(label, action, variant = 'secondary') {
  const button = element('button', `cm-button cm-button--${variant}`, label);
  button.type = 'button';
  button.addEventListener('click', event => { button.blur(); action(event); });
  return button;
}

export function iconSvg(name) {
  const paths = {
    coin: '<circle cx="12" cy="12" r="9" fill="#e0a82e" stroke="#79551e" stroke-width="1.5"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff4dc" stroke-width="1.4"/>',
    heart: '<path d="M12 21s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.2-8 11-8 11Z" fill="currentColor"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 1 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/>',
    move: '<path d="M12 2 8.5 5.5M12 2l3.5 3.5M12 2v20m0 0-3.5-3.5M12 22l3.5-3.5M2 12h20m0 0-3.5-3.5M22 12l-3.5 3.5M2 12l3.5-3.5M2 12l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    interact: '<path d="M8 12V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v9c0 5-3 8-8 8h-1c-3 0-5-2-7-5l-2-3a2 2 0 0 1 3-2l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    quiz: '<path d="M5 4h14v17H5zM8 8h8M8 12h5M8 16h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-2-13-4 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    progress: '<path d="M4 19V5m0 14h17M8 15l4-4 3 2 5-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    mission: '<path d="M6 3h12v18H6zM9 8h6m-6 4h6m-6 4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    guide: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9a2.6 2.6 0 1 1 4.3 2c-1.1 1-1.8 1.2-1.8 3m0 3h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    lightbulb: '<path d="M9 18h6m-5 3h4m-2-20a7 7 0 0 0-4 12.7c.8.5 1.2 1.3 1.3 2.3h5.4c.1-1 .5-1.8 1.3-2.3A7 7 0 0 0 12 1Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    warning: '<path d="M12 3 2.7 20h18.6L12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5m0 3h.01" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
    exit: '<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M14 16l4-4-4-4m4 4H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('cm-icon'); svg.innerHTML = paths[name] || paths.guide;
  return svg;
}

export function openPanel(scene, { title, subtitle = '', onClose, closeLabel = '← Back' }) {
  scene.domForm?.destroy?.();
  const root = element('div', 'cm-overlay');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.tabIndex = -1;
  const panel = element('section', 'cm-panel');
  const header = element('header', 'cm-panel__header');
  const heading = element('h1', 'cm-panel__title', title);
  const closeButton = panelButton(closeLabel, () => {}, 'back');
  closeButton.setAttribute('aria-label', closeLabel.replace(/^←\s*/, ''));
  header.append(heading, closeButton);
  if (subtitle) header.append(element('p', 'cm-panel__subtitle', subtitle));
  const body = element('div', 'cm-panel__body');
  const footer = element('footer', 'cm-panel__footer');
  panel.append(header, body, footer); root.append(panel); getOverlayRoot().append(root);

  let closed = false;
  let notifyClose = false;
  const stopGameKeys = event => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      // Let the browser leave fullscreen first; a later Escape closes this panel.
      const fullscreenExitGuard = !!document.fullscreenElement;
      if (fullscreenExitGuard) return;
      event.preventDefault(); notifyClose = true; close();
    }
  };
  const stopGameKeyup = event => event.stopPropagation();
  root.addEventListener('keydown', stopGameKeys, true);
  root.addEventListener('keyup', stopGameKeyup, true);
  if (reduceMotion()) root.classList.add('cm-overlay--reduced-motion');
  requestAnimationFrame(() => root.focus({ preventScroll: true }));
  if (window.CODEMASTER_DEBUG && !window.CodeMasterStage?.shouldRotate?.()) requestAnimationFrame(() => {
    if (!root.isConnected) return;
    const localRect = node => ({left:node.offsetLeft,top:node.offsetTop,right:node.offsetLeft+node.offsetWidth,bottom:node.offsetTop+node.offsetHeight});
    const boxes = [header, body, footer].filter(node => node.children.length).map(node => ({name:node===header?'header':node===body?'body':'footer',rect:localRect(node)}));
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
      const a=boxes[i],b=boxes[j];
      if(a.rect.left<b.rect.right&&a.rect.right>b.rect.left&&a.rect.top<b.rect.bottom&&a.rect.bottom>b.rect.top)console.warn(`[overlay layout] ${title}: ${a.name} overlaps ${b.name}`,a.rect,b.rect);
    }
  });

  function close() {
    if (closed) return;
    closed = true;
    root.removeEventListener('keydown', stopGameKeys, true);
    root.removeEventListener('keyup', stopGameKeyup, true);
    root.remove();
    if (scene.domForm?.node === root) scene.domForm = null;
    if (notifyClose) onClose?.();
  }

  scene.domForm = { node: root, destroy: () => { notifyClose = false; close(); } };
  const requestClose = () => { notifyClose = true; close(); };
  closeButton.addEventListener('click', requestClose);
  return { root, panel, body, footer, close: requestClose, closeButton };
}

// Small accessible modal shared by destructive confirmations and quiz hints.
export function openModal(scene, { title, message = '', detail = '', icon = 'warning', confirmLabel = 'Got it', cancelLabel = '', destructive = false, onConfirm, onCancel, extraActions = [], inputLabel = '', requireText = '', busyLabel = 'Working...', errorText = 'Something went wrong. Please try again.', maxWidth = 520 }) {
  const previousForm = scene.domForm;
  const root = element('div', 'cm-modal-backdrop');
  root.setAttribute('role', cancelLabel ? 'alertdialog' : 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'cm-modal-title');
  root.tabIndex = -1;
  const dialog = element('section', 'cm-modal');
  dialog.style.width = `min(${Math.max(320, Number(maxWidth) || 520)}px, 100%)`;
  const iconWrap = element('div', `cm-modal__icon cm-modal__icon--${icon}`);
  iconWrap.append(iconSvg(icon));
  const heading = element('h2', 'cm-modal__title', title); heading.id = 'cm-modal-title';
  dialog.append(iconWrap, heading);
  if (message) { const copy = element('p', 'cm-modal__message', message); copy.dataset.modalMessage = ''; dialog.append(copy); }
  if (detail) { const note=element('p', `cm-modal__detail${detail.startsWith('Coins left:')?' cm-modal__detail--chip':''}`, detail);dialog.append(note); }
  if (inputLabel) {
    const label = element('label', 'cm-modal__input-label', inputLabel);
    const input = element('input', 'cm-modal__input'); input.type = 'text'; input.autocomplete = 'off'; input.setAttribute('aria-label', inputLabel);
    dialog.append(label, input);
    input.addEventListener('input', () => { if (confirm) confirm.disabled = input.value !== requireText; });
  }
  const actions = element('div', 'cm-modal__actions');
  let busy = false, closed = false;
  const close = () => {
    if (closed) return; closed = true; root.remove();
    if (scene.domForm?.node === root) scene.domForm = previousForm || null;
  };
  const cancel = () => { if (busy) return; close(); onCancel?.(); };
  let confirm = null;
  if (cancelLabel) { const cancelButton=panelButton(cancelLabel, cancel, 'primary');cancelButton.classList.add('cm-modal__cancel');actions.append(cancelButton); }
  confirm = panelButton(confirmLabel, async () => {
    if (busy || confirm.disabled) return;
    if (!onConfirm) { close(); return; }
    const submittedLabel=confirm.textContent;
    busy = true;
    actions.querySelectorAll('button').forEach(button => { button.disabled = true; });
    confirm.textContent = busyLabel;
    try {
      const result=await onConfirm({ close, submittedLabel, setMessage: text => { const target = dialog.querySelector('[data-modal-message]'); if (target) target.textContent = text; } });
      if(result?.keepOpen){busy=false;actions.querySelectorAll('button').forEach(button=>{button.disabled=false;});confirm.textContent=result.confirmLabel||confirmLabel;return;}
    }
    catch (error) {
      busy = false;
      actions.querySelectorAll('button').forEach(button => { button.disabled = false; });
      confirm.textContent = confirmLabel;
      const target = dialog.querySelector('[data-modal-message]');
      if (target) target.textContent = errorText;
      console.error('Modal action failed:', error);
    }
  }, destructive ? 'danger' : 'primary');
  if (requireText) confirm.disabled = true;
  extraActions.forEach(item=>{
    const button=panelButton(item.label,async()=>{if(item.closeFirst)close();await item.onClick?.({close,root,dialog});},item.variant||'secondary');
    button.classList.add('cm-modal__extra-action');
    if(item.hidden)button.hidden=true;
    if(item.id)button.dataset.modalAction=item.id;
    actions.append(button);
  });
  actions.append(confirm); dialog.append(actions); root.append(dialog); getOverlayRoot().append(root);
  const focusable = () => [...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled)')];
  root.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); if (cancelLabel) cancel(); else close(); }
    if (event.key === 'Enter' && cancelLabel && document.activeElement === root) { event.preventDefault(); cancel(); }
    if (event.key === 'Tab') {
      const list = focusable(); if (!list.length) return;
      if (event.shiftKey && document.activeElement === list[0]) { event.preventDefault(); list.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === list.at(-1)) { event.preventDefault(); list[0].focus(); }
    }
  }, true);
  root.addEventListener('keyup', event => event.stopPropagation(), true);
  root.addEventListener('keypress', event => event.stopPropagation(), true);
  root.addEventListener('click', event => { if (event.target === root && cancelLabel) cancel(); });
  scene.domForm = { node: root, destroy: () => { close(); previousForm?.destroy?.(); if(scene.domForm?.node===previousForm?.node)scene.domForm=null; } };
  requestAnimationFrame(() => (cancelLabel ? focusable()[0] : confirm).focus({ preventScroll: true }));
  if(window.CODEMASTER_DEBUG && !window.CodeMasterStage?.shouldRotate?.())requestAnimationFrame(()=>{
    if(!root.isConnected)return;
    const rect={left:dialog.offsetLeft,top:dialog.offsetTop,right:dialog.offsetLeft+dialog.offsetWidth,bottom:dialog.offsetTop+dialog.offsetHeight};
    if(rect.left<0||rect.top<0||rect.right>root.clientWidth||rect.bottom>root.clientHeight)console.warn(`[modal layout] ${title}: dialog exceeds overlay bounds`,rect);
    const localRect=node=>({left:node.offsetLeft,top:node.offsetTop,right:node.offsetLeft+node.offsetWidth,bottom:node.offsetTop+node.offsetHeight});
    const nodes=[...dialog.children].filter(node=>node.offsetWidth&&node.offsetHeight);
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=localRect(nodes[i]),b=localRect(nodes[j]);
      if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)console.warn(`[modal layout] ${title}: content blocks overlap`,nodes[i],nodes[j]);
    }
  });
  return { root, dialog, close, cancel, confirm, get input() { return dialog.querySelector('.cm-modal__input'); } };
}
