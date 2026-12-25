const ROTATE_KEY = 'codemaster-rotate-mode';
const TIP_KEY = 'codemaster-rotated-tip-dismissed';
const isTypingField = field => field instanceof HTMLElement && (field.matches('textarea,[contenteditable="true"]') || (field instanceof HTMLInputElement && ['text','email','password','search','url','tel','number'].includes(field.type)));

export function isPhone() {
  const coarse = window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
  const ipad = navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent);
  const foldable = /(?:pixel\s+(?:9\s+pro\s+)?fold|sm-f9\d{2,}|oneplus\s+open|magic\s+v\d|find\s+n\d)/i.test(navigator.userAgent);
  return !!coarse && Math.min(Number(screen.width) || Infinity, Number(screen.height) || Infinity) < 600 && !ipad && !foldable;
}

export function getRotationMode() {
  const override = new URLSearchParams(location.search).get('rotate');
  if (override === 'on') return 'On';
  if (override === 'off') return 'Off';
  try {
    const local = localStorage.getItem(ROTATE_KEY);
    if (local === 'Off' || local === 'Auto') return local;
  } catch {}
  return window.CodeMasterBoot?.progress?.displaySettings?.rotateMode === 'Off' ? 'Off' : 'Auto';
}

export function setRotationMode(mode) {
  const value = mode === 'Off' ? 'Off' : 'Auto';
  try { localStorage.setItem(ROTATE_KEY, value); } catch {}
  window.CodeMasterStage?.refresh?.();
  return value;
}

export function shouldRotate(stageActive = true) {
  if (!stageActive) return false;
  const override = new URLSearchParams(location.search).get('rotate');
  if (override === 'off') return false;
  const viewport = window.visualViewport;
  const portrait = (viewport?.height || document.documentElement.clientHeight) > (viewport?.width || document.documentElement.clientWidth);
  if (!portrait) return false;
  if (override === 'on') return true;
  return isPhone() && getRotationMode() !== 'Off';
}

function readSafeInsets(stage) {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-right:env(safe-area-inset-right);padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left)';
  stage.append(probe);
  const style = getComputedStyle(probe);
  const values = { top: parseFloat(style.paddingTop) || 0, right: parseFloat(style.paddingRight) || 0, bottom: parseFloat(style.paddingBottom) || 0, left: parseFloat(style.paddingLeft) || 0 };
  probe.remove();
  return values;
}

function dispatchInput(field) {
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

export function installStageRotator(game) {
  const stage = document.querySelector('#stage-rotator');
  const container = document.querySelector('#game-container');
  const hint = document.querySelector('#game-view-hint');
  if (!stage || !container) return null;
  stage.addEventListener('contextmenu', event => event.preventDefault());
  let active = false, rotated = false, layoutFrame = 0, transitionTimer = 0, fullscreenSequence = 0, skipField = null, sheet = null;
  const viewport = () => ({ width: Math.max(1, window.visualViewport?.width || document.documentElement.clientWidth), height: Math.max(1, window.visualViewport?.height || document.documentElement.clientHeight) });
  const tip = (enabled, displayHeight = Infinity) => {
    if (!hint) return;
    const phone = isPhone();
    if (phone) {
      let dismissed = false;
      try { dismissed = localStorage.getItem(TIP_KEY) === '1'; } catch {}
      hint.querySelector('span').textContent = 'Tip: turn your phone sideways for a bigger view.';
      hint.hidden = !enabled || dismissed;
      hint.classList.toggle('is-rotated-tip', !!enabled);
      return;
    }
    hint.classList.remove('is-rotated-tip');
    let dismissed = false;
    try { dismissed = localStorage.getItem('codemaster-view-hint-dismissed') === '1'; } catch {}
    const touch = matchMedia('(pointer: coarse)').matches || Number(navigator.maxTouchPoints) > 0;
    const short = active && touch && displayHeight < 430;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    hint.querySelector('span').textContent = ios && !document.fullscreenEnabled ? 'Tap Share, then Add to Home Screen, for a full-screen game.' : 'Tap the fullscreen button for more space.';
    hint.hidden = !short || dismissed;
  };
  const layoutStage = () => {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => {
      if (sheet && document.activeElement === sheet.editor) return;
      const view = viewport();
      const nextRotated = stage.dataset.nativeLandscape === 'true' ? false : shouldRotate(active);
      const changed = rotated !== nextRotated;
      clearTimeout(transitionTimer);
      const animateRelayout = changed && (active || rotated) && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (animateRelayout) stage.classList.add('is-relayout');
      const apply = () => {
        rotated = nextRotated;
        stage.style.setProperty('--vw', `${view.width}px`);
        stage.style.setProperty('--vh', `${view.height}px`);
        stage.classList.toggle('rotated', rotated);
        document.documentElement.classList.toggle('cm-game-stage-active', active);
        document.body.classList.toggle('cm-game-stage-active', active);
        const safe = readSafeInsets(stage);
        const mapped = rotated ? { top: safe.right, right: safe.bottom, bottom: safe.left, left: safe.top } : safe;
        for (const edge of ['top', 'right', 'bottom', 'left']) stage.style.setProperty(`--safe-${edge}`, `${mapped[edge]}px`);
        const localWidth = rotated ? view.height : view.width;
        const localHeight = rotated ? view.width : view.height;
        const usableWidth = Math.max(1, localWidth - mapped.left - mapped.right);
        const usableHeight = Math.max(1, localHeight - mapped.top - mapped.bottom);
        const scale = Math.min(usableWidth / 1280, usableHeight / 720);
        const width = Math.max(2,Math.round(1280 * scale / 2) * 2), height = Math.max(2,Math.round(720 * scale / 2) * 2);
        const stageLeft=Math.round(mapped.left+(usableWidth-width)/2),stageTop=Math.round(mapped.top+(usableHeight-height)/2);
        container.style.width = `${width}px`; container.style.height = `${height}px`;
        container.style.left = `${stageLeft}px`; container.style.top = `${stageTop}px`;
        container.style.setProperty('--ui-w', `${width}px`); container.style.setProperty('--ui-h', `${height}px`);
        const ui = document.querySelector('#ui-root');
        if (ui) {
          ui.style.setProperty('--ui-w', `${width}px`); ui.style.setProperty('--ui-h', `${height}px`);
          ui.style.setProperty('--ui-u', `${width / 100}px`);
          ui.dataset.density = height < 380 || width < 600 ? 'tiny' : height < 560 || width < 900 ? 'compact' : 'regular';
        }
        if (game?.canvas) {
          game.canvas.style.width = `${width}px`; game.canvas.style.height = `${height}px`;
          game.canvas.style.position = 'absolute'; game.canvas.style.left = '0'; game.canvas.style.top = '0';
          game.canvas.style.outline = new URLSearchParams(location.search).get('debug') === '1' && new URLSearchParams(location.search).get('rotate') === 'on' ? '2px solid #ff3b30' : '';
        }
        tip(rotated && isPhone(), height);
        if (game?.scale) {
          game.scale.displaySize?.setSize?.(width, height);
          game.scale.canvasBounds?.setTo?.(0, 0, width, height);
          game.scale.displayScale?.set?.(1280 / width, 720 / height);
          for(const scene of game.scene.getScenes(true))scene.redrawTexts?.();
        }
        if (animateRelayout) {
          requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('is-relayout')));
        } else stage.classList.remove('is-relayout');
      };
      if (animateRelayout) transitionTimer = setTimeout(apply, 150);
      else apply();
    });
  };
  const mapPoint = (pageX, pageY) => {
    const style = getComputedStyle(stage), left = parseFloat(style.left) || 0, top = parseFloat(style.top) || 0;
    let localX = pageX - left, localY = pageY - top;
    if (rotated && style.transform && style.transform !== 'none') {
      try { const inverse = new DOMMatrix(style.transform).inverse(); const point = new DOMPoint(localX, localY).matrixTransform(inverse); localX = point.x; localY = point.y; } catch {}
    }
    const canvasLeft = (container.offsetLeft || 0) + (game?.canvas?.offsetLeft || 0);
    const canvasTop = (container.offsetTop || 0) + (game?.canvas?.offsetTop || 0);
    const canvasWidth = Math.max(1, parseFloat(game?.canvas?.style?.width) || game?.canvas?.clientWidth || container.clientWidth);
    const canvasHeight = Math.max(1, parseFloat(game?.canvas?.style?.height) || game?.canvas?.clientHeight || container.clientHeight);
    return {
      x: Math.max(0, Math.min(1280, (localX - canvasLeft) * 1280 / canvasWidth)),
      y: Math.max(0, Math.min(720, (localY - canvasTop) * 720 / canvasHeight))
    };
  };
  function showCrosshair(point) {
    let cross = stage.querySelector('[data-rotate-crosshair]');
    if (!cross) {
      cross = document.createElement('output'); cross.dataset.rotateCrosshair = '';
      cross.style.cssText = 'position:absolute;z-index:99999;display:grid;justify-items:center;gap:4px;pointer-events:none;color:#fff;font:12px monospace;transform:translate(-50%,-50%)';
      const mark = document.createElement('span'); mark.style.cssText = 'display:block;width:14px;height:14px;background:linear-gradient(transparent 46%,#ff3b30 46%,#ff3b30 54%,transparent 54%),linear-gradient(90deg,transparent 46%,#ff3b30 46%,#ff3b30 54%,transparent 54%)';
      const label = document.createElement('span'); label.dataset.rotateCoordinateLabel = ''; label.style.cssText = 'padding:3px 6px;border:1px solid #e0a82e;background:#15222c';
      cross.append(mark, label); stage.append(cross);
    }
    const canvasWidth = Math.max(1, parseFloat(game?.canvas?.style?.width) || game?.canvas?.clientWidth || container.clientWidth);
    const canvasHeight = Math.max(1, parseFloat(game?.canvas?.style?.height) || game?.canvas?.clientHeight || container.clientHeight);
    cross.style.left = `${container.offsetLeft + (game?.canvas?.offsetLeft || 0) + point.x * canvasWidth / 1280}px`;
    cross.style.top = `${container.offsetTop + (game?.canvas?.offsetTop || 0) + point.y * canvasHeight / 720}px`;
    cross.querySelector('[data-rotate-coordinate-label]').textContent = `${Math.round(point.x)}, ${Math.round(point.y)}`;
  }
  if (game?.input) {
    const input = game.input;
    let lastPage = { x: 0, y: 0 };
    input.transformPointer = (pointer, pageX, pageY, wasMove) => {
      lastPage = { x: pageX, y: pageY };
      const point = mapPoint(pageX, pageY), current = pointer.position, previous = pointer.prevPosition;
      previous.x = current.x; previous.y = current.y;
      const smooth = pointer.smoothFactor;
      current.x = wasMove && smooth !== 0 ? point.x * smooth + previous.x * (1 - smooth) : point.x;
      current.y = wasMove && smooth !== 0 ? point.y * smooth + previous.y * (1 - smooth) : point.y;
      if (window.CODEMASTER_DEBUG && new URLSearchParams(location.search).get('rotate') === 'on') showCrosshair(point);
    };
    game.scale.transformX = (pageX, pageY = lastPage.y) => mapPoint(pageX, pageY).x;
    game.scale.transformY = (pageY, pageX = lastPage.x) => mapPoint(pageX, pageY).y;
  }
  game?.events?.once?.(Phaser.Core.Events.READY, layoutStage);
  const showTypingSheet = field => {
    if (sheet || !rotated || !isTypingField(field) || field.closest('#auth-screen')) return;
    const code = field.matches('textarea') && (field.classList.contains('cm-code-input') || /code/i.test(field.getAttribute('aria-label') || ''));
    const label = field.getAttribute('aria-label') || field.labels?.[0]?.textContent?.trim() || field.closest('.cm-profile-row')?.querySelector('strong')?.textContent || 'Text';
    const root = document.createElement('section'); root.className = 'cm-typing-sheet'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', `Type ${label}`);
    const title = document.createElement('h2'); title.textContent = `Type here · ${label}`;
    const readField = () => field.isContentEditable ? field.textContent : field.value;
    const writeField = value => { if (field.isContentEditable) field.textContent = value; else field.value = value; };
    const initialValue = readField() ?? '';
    const selectionStart = Number.isInteger(field.selectionStart) ? field.selectionStart : initialValue.length;
    const selectionEnd = Number.isInteger(field.selectionEnd) ? field.selectionEnd : selectionStart;
    const scrollTarget = field.closest('.cm-panel__body,.cm-code-challenge,.cm-code-panel') || field.parentElement;
    const savedScrollTop = scrollTarget?.scrollTop || 0;
    const editor = document.createElement(code ? 'textarea' : 'input'); editor.className = 'cm-typing-sheet__input'; editor.value = initialValue; editor.autocomplete = 'off'; editor.autocapitalize = 'off'; editor.spellcheck = false;
    if (code) { editor.setAttribute('aria-label', `${label} typing area`); editor.style.fontFamily = 'Consolas,monospace'; }
    else if (editor instanceof HTMLInputElement) { editor.type = field.type === 'email' ? 'email' : 'text'; editor.setAttribute('aria-label', label); }
    try { editor.setSelectionRange(selectionStart, selectionEnd); } catch {}
    const actions = document.createElement('div'); actions.className = 'cm-typing-sheet__actions';
    const done = document.createElement('button'); done.type = 'button'; done.className = 'cm-button cm-button--primary'; done.textContent = 'Done';
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'cm-button'; cancel.textContent = 'Cancel';
    actions.append(done, cancel); root.append(title, editor, actions); document.body.append(root); sheet = { root, field, editor };
    document.documentElement.style.touchAction = 'auto'; document.body.style.touchAction = 'auto';
    const sync = () => { if (field.isConnected) { writeField(editor.value); dispatchInput(field); } };
    editor.addEventListener('input', sync);
    editor.addEventListener('keydown', event => { if (code && event.key === 'Tab') { event.preventDefault(); editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end'); sync(); } });
    const adjust = () => { root.style.setProperty('--vvh', `${window.visualViewport?.height || document.documentElement.clientHeight}px`); root.style.setProperty('--vvo', `${window.visualViewport?.offsetTop || 0}px`); editor.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    window.visualViewport?.addEventListener('resize', adjust); adjust(); requestAnimationFrame(() => editor.focus({ preventScroll: true }));
    const close = keep => { if (!sheet) return; if (keep) sync(); else if (field.isConnected) { writeField(initialValue); dispatchInput(field); } window.visualViewport?.removeEventListener('resize', adjust); root.remove(); sheet = null; document.documentElement.style.touchAction = ''; document.body.style.touchAction = ''; skipField = field; if (field.isConnected) { field.focus({ preventScroll: true }); if (scrollTarget) scrollTarget.scrollTop = savedScrollTop; try { field.setSelectionRange?.(editor.selectionStart, editor.selectionEnd); } catch {} } };
    done.addEventListener('click', () => close(true)); cancel.addEventListener('click', () => close(false));
    root.addEventListener('keydown', event => { event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); close(false); } });
  };
  document.addEventListener('focusin', event => {
    const field = event.target;
    if (skipField === field) { skipField = null; return; }
    if (active && rotated && isTypingField(field) && stage.contains(field)) showTypingSheet(field);
  }, true);
  hint?.querySelector('button')?.addEventListener('click', () => { if (rotated && isPhone()) { try { localStorage.setItem(TIP_KEY, '1'); } catch {} tip(false); } });
  const update = () => { layoutStage(); };
  addEventListener('resize', update, { passive: true }); addEventListener('orientationchange', update, { passive: true });
  document.addEventListener('fullscreenchange', async () => {
    const sequence = ++fullscreenSequence;
    const orientation = screen.orientation;
    if (document.fullscreenElement && isPhone() && orientation?.lock) {
      try {
        await orientation.lock('landscape');
        if (sequence === fullscreenSequence && document.fullscreenElement) stage.dataset.nativeLandscape = 'true';
      }
      catch { delete stage.dataset.nativeLandscape; }
    } else if (!document.fullscreenElement) { try { orientation?.unlock?.(); } catch {} delete stage.dataset.nativeLandscape; }
    update();
  });
  window.visualViewport?.addEventListener('resize', update, { passive: true }); window.visualViewport?.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(stage);
  const api = { activate() { active = true; update(); }, deactivate() { active = false; update(); }, refresh: update, isPhone, shouldRotate: () => shouldRotate(active), setRotationMode, mapPoint };
  window.CodeMasterStage = api;
  update();
  return api;
}
