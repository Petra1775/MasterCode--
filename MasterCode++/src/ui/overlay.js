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
  return root;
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
    guide: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9a2.6 2.6 0 1 1 4.3 2c-1.1 1-1.8 1.2-1.8 3m0 3h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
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
