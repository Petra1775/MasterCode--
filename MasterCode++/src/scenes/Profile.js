import { element, iconSvg, openPanel, panelButton } from '../ui/overlay.js';
import { openClickTheCoin } from '../minigame.js';
import { BADGES, isEarned } from '../badges.js';
import { ITEMS, hasItem, normalizeItemName } from '../items.js';
import { getRotationMode, isPhone, setRotationMode } from '../rotate.js';

const FALLBACK_ICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#d5ae58" stroke="#78562e" stroke-width="4"/><path d="M32 10 48 32 32 54 16 32Z" fill="#fff1c9" stroke="#78562e" stroke-width="3"/><path d="M16 32h32M32 10v44" fill="none" stroke="#ad833d" stroke-width="2"/></svg>')}`;

function itemImage(item, collected) {
    const picture = element('img');
    picture.src = item.icon;
    picture.alt = collected ? item.id : `${item.id}, not found yet`;
    picture.width = 66;
    picture.height = 66;
    picture.loading = 'eager';
    picture.onerror = () => { picture.onerror = null; picture.src = FALLBACK_ICON; };
    if (!collected) picture.classList.add('is-locked');
    return picture;
}

function logItemDiagnostics(progress) {
    if (!window.CODEMASTER_DEBUG) return;
    const inventory = Array.isArray(progress.inventory) ? progress.inventory : [];
    console.table(ITEMS.map(item => {
        const aliases = new Set(item.names.map(normalizeItemName));
        const inInventory = inventory.some(name => aliases.has(normalizeItemName(name)));
        const flag = (item.flags || []).find(name => !!progress[name]) || '';
        const completedKey = (item.completedKeys || []).find(key =>
            (progress.completed || []).includes(key) || (progress.lifetimeCompleted || []).includes(key)
        ) || '';
        return { id: item.id, inInventory, flag, completedKey, finalCollected: hasItem(progress, item) };
    }));
}

function card(title, className) {
    const node = element('article', className);
    const heading = element('h2', '', title);
    node.append(heading);
    return node;
}

export function drawProgress(scene) {
    const panel = openPanel(scene, {
        title: 'Your progress',
        subtitle: 'Modular programming and functions · Coins, experience, quest steps and story items.',
        closeLabel: '← Back',
        onClose: () => scene.returnFromProgress()
    });
    const progress = scene.progress;
    logItemDiagnostics(progress);
    const completedKeys = [...new Set([...(progress.lifetimeCompleted || []), ...(progress.completed || [])])];
    const completed = ['pakYong', 'bunga', 'kijang', 'ayutthaya', 'tribute', 'rescue', 'melurGiven'].filter(key => completedKeys.includes(key)).length;
    const stats = element('div', 'cm-grid cm-grid--six');
    const addStat = (label, value, icon = null) => {
        const stat = element('article', 'cm-stat');
        stat.append(element('span', 'cm-stat__label', label));
        const amount = element('strong', 'cm-stat__value', value);
        if (icon) { const row = element('div', 'cm-stat__amount'); row.append(iconSvg(icon), amount); stat.append(row); }
        else stat.append(amount);
        return stat;
    };
    const coinsStat=addStat('Coins', String(progress.coins ?? 0), 'coin');coinsStat.dataset.progressStat='coins';stats.append(coinsStat);
    stats.append(addStat('Experience', `${progress.xp ?? 0} XP`));
    stats.append(addStat('Hints used', String(progress.hintsUsed ?? 0)));
    const hearts = addStat('Hearts', `${progress.hearts ?? 0} / 3`);
    const heartIcons = element('div', 'cm-stat__icons');
    for (let i = 0; i < 3; i++) {
        const heart = iconSvg('heart'); heart.classList.toggle('is-empty', i >= (progress.hearts ?? 0)); heartIcons.append(heart);
    }
    hearts.append(heartIcons); stats.append(hearts);
    stats.append(addStat('Mission steps', `${completed} / 7`));
    const miniBestStat=addStat('Click the Coin best', String(progress.miniBest || 0));miniBestStat.dataset.progressStat='mini-best';stats.append(miniBestStat);
    panel.body.append(stats);
    panel.body.append(panelButton('Play Click the Coin', () => openClickTheCoin(scene), 'primary'));

    const progressBar = element('div', 'cm-progress');
    const segments = element('div', 'cm-progress__segments');
    segments.setAttribute('role', 'progressbar'); segments.setAttribute('aria-label', 'Mission steps complete');
    segments.setAttribute('aria-valuemin', '0'); segments.setAttribute('aria-valuemax', '7'); segments.setAttribute('aria-valuenow', String(completed));
    for (let i = 0; i < 7; i++) { const segment = element('span', `cm-progress__segment${i < completed ? ' is-filled' : ''}`); segments.append(segment); }
    progressBar.append(segments, element('span', 'cm-muted', `${Math.round(completed / 7 * 100)}% complete`));
    panel.body.append(progressBar);

    const inventorySection = element('section', 'cm-panel-section');
    inventorySection.append(element('h2', '', 'Inventory'));
    const inventoryGrid = element('div', 'cm-grid cm-grid--four');
    ITEMS.forEach(itemData => {
        const owned = hasItem(progress, itemData);
        const item = element('article', 'cm-item');
        item.append(itemImage(itemData, owned), element('strong', 'cm-item__name', itemData.id), element('span', 'cm-item__caption', itemData.desc));
        const given = itemData.id === 'Kijang' ? !!(progress.kijangGifted || progress.kijangGiven)
            : itemData.id === 'Bunga Melur' ? !!(progress.melurGiven || progress.bungaGiven) : false;
        const status = element('span', `cm-chip${owned ? '' : ' cm-chip--locked'}`);
        if (!owned) status.append(iconSvg('lock'));
        const label = given ? (itemData.id === 'Kijang' ? 'Given to King Narai' : 'Given to Princess Saadong') : owned ? 'Collected' : 'Not found yet';
        status.append(document.createTextNode(label));
        item.append(status);
        inventoryGrid.append(item);
    });
    inventorySection.append(inventoryGrid); panel.body.append(inventorySection);

    const badgeSection = element('section', 'cm-panel-section');
    badgeSection.append(element('h2', '', 'Milestone badges'));
    const badgeGrid = element('div', 'cm-grid cm-grid--four');
    BADGES.forEach(badgeData => {
        const earned = isEarned(progress, badgeData);
        const badge = element('article', `cm-badge ${earned ? 'is-earned' : 'is-locked'}`);
        const picture = element('img'); picture.src = badgeData.icon; picture.alt = `${badgeData.id} badge`; picture.width = 76; picture.height = 76; picture.loading = 'eager';
        picture.onerror = () => { picture.onerror = null; picture.src = FALLBACK_ICON; };
        badge.append(picture, element('strong', 'cm-badge__name', badgeData.id), element('span', 'cm-badge__hint', badgeData.howToEarn));
        const status = element('span', `cm-chip${earned ? '' : ' cm-chip--locked'}`);
        if (!earned) status.append(iconSvg('lock'));
        status.append(document.createTextNode(earned ? 'Earned' : 'Locked'));
        badge.append(status);
        badgeGrid.append(badge);
    });
    badgeSection.append(badgeGrid); panel.body.append(badgeSection);

    const leaderboardSection = element('section', 'cm-panel-section');
    leaderboardSection.append(element('h2', '', 'Fastest Finishers'));
    leaderboardSection.append(element('p', 'cm-muted', 'Compare your best rescue time with other players.'));
    leaderboardSection.append(panelButton('View leaderboard', () => {
        panel.close();
        scene.openLeaderboard();
    }, 'primary'));
    panel.body.append(leaderboardSection);
}

export function drawGuide(scene) {
    const panel = openPanel(scene, { title: 'How to play', subtitle: 'Learn modular programming and functions as you move through the story.', closeLabel: '← Home', onClose: () => scene.show(3) });
    const instructions = [
        ['quiz', 'Learning topic', 'Study modular programming, function types, library and user-defined functions, by-value parameters, and variable scope.'],
        ['move', 'Move', 'Use the arrow keys or WASD. On a touch screen, use the on-screen D-pad.'],
        ['interact', 'Interact', 'Walk near a door, character or object and press E (or the E button on touch) when the prompt appears.'],
        ['quiz', 'Quizzes', 'Choose an answer. A correct answer earns coins or story items; a wrong answer costs a heart.'],
        ['lightbulb', 'Quiz and coding hints', 'Quiz hints cost 5 coins and coding hints cost 10 coins. Each hint can be bought once and viewed again for free.'],
        ['coin', 'Click the Coin', 'Click the Coin: play unlimited rounds to earn coins for hints.'],
        ['code', 'Function challenge', 'Write C++ functions to complete each task. Use the hints if you get stuck.'],
        ['progress', 'Progress', 'Press P to see your coins, XP, items and badges.'],
        ['leaderboard', 'Leaderboard', 'Press L to compare the fastest rescue times.'],
        ['mission', 'Main Mission', 'Press C to follow the quest: Pak Yong, Tok Wak, the village shop, Ayutthaya, King Narai, then Princess Saadong. Give her the Bunga Melur to finish.']
    ];
    const grid = element('div', 'cm-grid cm-grid--three');
    instructions.forEach(([icon, title, description]) => {
        const guide = element('article', 'cm-guide-card');
        guide.append(iconSvg(icon), element('h2', '', title), element('p', '', description));
        grid.append(guide);
    });
    panel.body.append(grid);
    const shortcuts = element('div', 'cm-shortcuts');
    shortcuts.append(element('strong', '', 'Keyboard shortcuts'));
    [['Arrow keys / WASD', 'move'], ['E', 'interact'], ['C', 'mission'], ['P', 'progress'], ['L', 'leaderboard'], ['Esc', 'menu']].forEach(([key, action]) => {
        shortcuts.append(element('span', 'cm-key', `${key}: ${action}`));
    });
    panel.body.append(shortcuts);
    panel.body.append(element('p', 'cm-shortcut-hint', 'Esc leaves fullscreen first; press Esc again to return to the menu.'));
}

export function drawProfile(scene) {
    const panel = openPanel(scene, { title: 'Your profile', subtitle: 'Your account for the modular programming and functions adventure.', closeLabel: '← Home', onClose: () => scene.show(3) });
    const layout = element('div', 'cm-profile');
    const photo = element('div', 'cm-profile-photo');
    const image = element('img'); image.src = 'assets/photocard-optimized.png'; image.alt = 'CodeMaster++ player photocard'; image.width = 427; image.height = 640; image.loading = 'eager';
    photo.append(image, element('strong', '', scene.progress.username || 'Adventurer'));
    const fields = element('div', 'cm-profile-fields');
    const rows = [
        ['Username', scene.progress.username || 'Adventurer', 'username'],
        ['Email', scene.progress.email || 'Not connected', 'email'],
        ['Password', 'Saved securely by your account provider', 'password']
    ];
    rows.forEach(([label, value, field]) => {
        const row = element('div', 'cm-profile-row');
        const copy = element('div'); copy.append(element('strong', '', label), element('p', '', value));
        row.append(copy, panelButton('Edit', () => scene.changeProfileField(field)));
        fields.append(row);
    });
    fields.append(panelButton('Delete Account', () => scene.deleteAccount(), 'danger'));
    layout.append(photo, fields); panel.body.append(layout);
    if (isPhone()) {
        const display = element('section', 'cm-panel-section cm-display-settings');
        display.append(element('h2', '', 'Display'));
        display.append(element('p', 'cm-muted', 'Rotate the game stage when your phone is upright.'));
        const row = element('div', 'cm-profile-row');
        const copy = element('div'); copy.append(element('strong', '', 'Rotate screen when the phone is upright'));
        const status = element('p', '', 'Auto');
        copy.append(status);
        const select = element('select', 'cm-rotate-setting');
        for (const value of ['Auto', 'Off']) { const option = element('option', '', value); option.value = value; select.append(option); }
        const saved = scene.progress.displaySettings?.rotateMode || getRotationMode();
        select.value = saved === 'Off' ? 'Off' : 'Auto';
        status.textContent = `Current setting: ${select.value}`;
        select.setAttribute('aria-label', 'Rotate screen when the phone is upright');
        select.addEventListener('change', () => {
            const value = setRotationMode(select.value);
            scene.progress.displaySettings ||= {};
            scene.progress.displaySettings.rotateMode = value;
            status.textContent = `Current setting: ${value}`;
            scene.save();
        });
        row.append(copy, select); display.append(row); panel.body.append(display);
        const controllerRow = element('div', 'cm-profile-row');
        const controllerCopy = element('div');
        controllerCopy.append(element('strong', '', 'Controller position'), element('p', '', 'Choose which side holds the D-pad.'));
        const controllerSelect = element('select', 'cm-rotate-setting');
        for (const value of ['Right-handed', 'Left-handed']) { const option = element('option', '', value); option.value = value; controllerSelect.append(option); }
        let controllerPosition = scene.progress.displaySettings?.controllerPosition;
        try { controllerPosition = controllerPosition || localStorage.getItem('codemaster-controller-position'); } catch {}
        controllerSelect.value = controllerPosition === 'Left-handed' ? 'Left-handed' : 'Right-handed';
        controllerSelect.setAttribute('aria-label', 'Controller position');
        controllerSelect.addEventListener('change', () => {
            scene.progress.displaySettings ||= {};
            scene.progress.displaySettings.controllerPosition = controllerSelect.value;
            try { localStorage.setItem('codemaster-controller-position', controllerSelect.value); } catch {}
            scene.save();
        });
        controllerRow.append(controllerCopy, controllerSelect); display.append(controllerRow);
    }
}
