import { element, iconSvg, openPanel, panelButton } from '../ui/overlay.js';

const BADGES = [
    ['First Steps', 'Earned by starting your adventure and leaving home.', 'firststep.png', p => p.completedKeys.includes('room') || p.completedKeys.includes('pakYong') || (p.progress.badges || []).includes('First Steps')],
    ['Pointer Adept', 'Earned by completing Pak Yong’s pointer quiz.', 'pointeradept.png', p => p.completedKeys.includes('pakYong') || (p.progress.badges || []).includes('Pointer Adept')],
    ['Explorer', 'Earned by visiting Tok Wak and completing her quiz.', 'explorer.png', p => p.completedKeys.includes('bunga') || (p.progress.badges || []).includes('Explorer')],
    ['Rescuer', 'Earned by rescuing Princess Saadong.', 'rescuer.png', p => p.completedKeys.includes('rescue') || (p.progress.badges || []).includes('Rescuer')]
];

const ITEMS = [
    ['Serunai', 'A flute used in the pointer challenge.', 'assets/serunai.png', p => p.has('Serunai')],
    ['Kijang', 'A story item for Raja Narai.', 'assets/kijang/kijang.png', p => p.has('Kijang')],
    ['Bunga Melur', 'A jasmine flower for Princess Saadong.', 'assets/bunga_melur.png', p => p.has('Bunga Melur')],
    ['Cucuk Sanggul', 'Collected after the palace challenge.', 'assets/cucuk_sanggul.png', p => p.has('Cucuk Sanggul') || p.has('Susuk Sanggul')],
    ['Boat Ticket', 'Used to travel between harbors.', 'assets/boatticket.jpg', p => p.has('Boat Ticket')]
];

function card(title, className) {
    const node = element('article', className);
    const heading = element('h2', '', title);
    node.append(heading);
    return node;
}

export function drawProgress(scene) {
    const panel = openPanel(scene, {
        title: 'Your progress',
        subtitle: 'Coins, experience, story items and learning milestones.',
        closeLabel: '← Back',
        onClose: () => scene.returnFromProgress()
    });
    const progress = scene.progress;
    const completedKeys = [...new Set([...(progress.lifetimeCompleted || []), ...(progress.completed || [])])];
    const completed = ['pakYong', 'kijang', 'bunga', 'king', 'rescue'].filter(key => completedKeys.includes(key)).length;
    const stats = element('div', 'cm-grid cm-grid--four');
    const addStat = (label, value, icon = null) => {
        const stat = element('article', 'cm-stat');
        stat.append(element('span', 'cm-stat__label', label));
        const amount = element('strong', 'cm-stat__value', value);
        if (icon) { const row = element('div', 'cm-stat__amount'); row.append(iconSvg(icon), amount); stat.append(row); }
        else stat.append(amount);
        return stat;
    };
    stats.append(addStat('Coins', String(progress.coins ?? 0), 'coin'));
    stats.append(addStat('Experience', `${progress.xp ?? 0} XP`));
    const hearts = addStat('Hearts', `${progress.hearts ?? 0} / 3`);
    const heartIcons = element('div', 'cm-stat__icons');
    for (let i = 0; i < 3; i++) {
        const heart = iconSvg('heart'); heart.classList.toggle('is-empty', i >= (progress.hearts ?? 0)); heartIcons.append(heart);
    }
    hearts.append(heartIcons); stats.append(hearts);
    stats.append(addStat('Levels complete', `${completed} / 5`));
    panel.body.append(stats);

    const progressBar = element('div', 'cm-progress');
    const segments = element('div', 'cm-progress__segments');
    segments.setAttribute('role', 'progressbar'); segments.setAttribute('aria-label', 'Levels complete');
    segments.setAttribute('aria-valuemin', '0'); segments.setAttribute('aria-valuemax', '5'); segments.setAttribute('aria-valuenow', String(completed));
    for (let i = 0; i < 5; i++) { const segment = element('span', `cm-progress__segment${i < completed ? ' is-filled' : ''}`); segments.append(segment); }
    progressBar.append(segments, element('span', 'cm-muted', `${Math.round(completed / 5 * 100)}% complete`));
    panel.body.append(progressBar);

    const inventorySection = element('section', 'cm-panel-section');
    inventorySection.append(element('h2', '', 'Inventory'));
    const inventoryGrid = element('div', 'cm-grid cm-grid--four');
    const ownedItems = new Set(Array.isArray(progress.inventory) ? progress.inventory : []);
    const itemState = { has: name => ownedItems.has(name) };
    ITEMS.forEach(([name, caption, image, isOwned]) => {
        const owned = isOwned(itemState);
        const item = element('article', 'cm-item');
        const picture = element('img'); picture.src = image; picture.alt = owned ? name : `${name}, not found yet`;
        if (!owned) picture.classList.add('is-locked');
        item.append(picture, element('strong', 'cm-item__name', name), element('span', 'cm-item__caption', caption));
        const status = element('span', `cm-chip${owned ? '' : ' cm-chip--locked'}`);
        if (!owned) status.append(iconSvg('lock'));
        status.append(document.createTextNode(owned ? 'Collected' : 'Not found yet'));
        item.append(status);
        inventoryGrid.append(item);
    });
    inventorySection.append(inventoryGrid); panel.body.append(inventorySection);

    const badgeSection = element('section', 'cm-panel-section');
    badgeSection.append(element('h2', '', 'Milestone badges'));
    const badgeGrid = element('div', 'cm-grid cm-grid--four');
    const badgeContext = { progress, completedKeys };
    BADGES.forEach(([name, hint, image, isEarned]) => {
        const earned = isEarned(badgeContext);
        const badge = element('article', `cm-badge ${earned ? 'is-earned' : 'is-locked'}`);
        const picture = element('img'); picture.src = `assets/${image}`; picture.alt = `${name} badge`;
        badge.append(picture, element('strong', 'cm-badge__name', name), element('span', 'cm-badge__hint', hint));
        const status = element('span', `cm-chip${earned ? '' : ' cm-chip--locked'}`);
        if (!earned) status.append(iconSvg('lock'));
        status.append(document.createTextNode(earned ? 'Earned' : 'Locked'));
        badge.append(status);
        badgeGrid.append(badge);
    });
    badgeSection.append(badgeGrid); panel.body.append(badgeSection);
}

export function drawGuide(scene) {
    const panel = openPanel(scene, { title: 'How to play', subtitle: 'A quick guide to moving through the story and its challenges.', closeLabel: '← Home', onClose: () => scene.show(3) });
    const instructions = [
        ['move', 'Move', 'Use the arrow keys or WASD. On a touch screen, use the on-screen D-pad.'],
        ['interact', 'Interact', 'Walk near a door, character or object and press E (or the E button on touch) when the prompt appears.'],
        ['quiz', 'Quizzes', 'Choose an answer. A correct answer earns coins or story items; a wrong answer costs a heart.'],
        ['code', 'Pointer challenge', 'Type C++ code to complete each task. Use the hints if you get stuck.'],
        ['progress', 'Progress', 'Press P to see your coins, XP, items and badges.'],
        ['mission', 'Main Mission', 'Press C to see your mission checklist.']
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
    [['Arrow keys / WASD', 'move'], ['E', 'interact'], ['C', 'mission'], ['P', 'progress'], ['Esc', 'menu']].forEach(([key, action]) => {
        shortcuts.append(element('span', 'cm-key', `${key}: ${action}`));
    });
    panel.body.append(shortcuts);
    panel.body.append(element('p', 'cm-shortcut-hint', 'Esc leaves fullscreen first; press Esc again to return to the menu.'));
}

export function drawProfile(scene) {
    const panel = openPanel(scene, { title: 'Your profile', subtitle: 'Account details linked to your adventure.', closeLabel: '← Home', onClose: () => scene.show(3) });
    const layout = element('div', 'cm-profile');
    const photo = element('div', 'cm-profile-photo');
    const image = element('img'); image.src = 'assets/main_character/photocard.png'; image.alt = 'CodeMaster++ player photocard';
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
}
