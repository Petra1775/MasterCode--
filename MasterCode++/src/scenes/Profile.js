function addImage(scene, key, x, y, width, height) {
    if (!scene.textures.exists(key)) return null;
    const image = scene.add.image(x, y, key).setDisplaySize(width, height);
    scene.ui.add(image);
    return image;
}

export function drawProgress(scene) {
    scene.overlay('Your progress', 'Coins, learning milestones and collected items');
    // Return to the exact scene that opened Progress, including keyboard shortcut P.
    scene.button(1190, 42, 125, 42, '← Back', () => scene.returnFromProgress());

    const progress = scene.progress;
    const completedKeys = [...new Set([...(progress.lifetimeCompleted || []), ...(progress.completed || [])])];
    const completed = ['pakYong', 'kijang', 'bunga', 'king', 'rescue']
        .filter((key) => completedKeys.includes(key)).length;
    const metrics = [
        { x: 420, label: 'COINS', value: String(progress.coins ?? 0), color: '#a66d17' },
        { x: 640, label: 'EXPERIENCE', value: `${progress.xp ?? 0} XP`, color: '#426d53' },
        { x: 860, label: 'LEVELS COMPLETE', value: `${completed} / 5`, color: '#426d53' }
    ];

    metrics.forEach(({ x, label, value, color }) => {
        scene.rounded(x, 238, 220, 116, 0xfffbf3, 0xd2bd95);
        scene.text(x, 205, label, 16, '#765334', { fontStyle: 'bold', align: 'center', letterSpacing: 1.1, wordWrap: { width: 195 } }).setOrigin(0.5);
        scene.text(x, 248, value, 30, color, { fontStyle: 'bold', align: 'center', wordWrap: { width: 190 } }).setOrigin(0.5);
        if (label === 'LEVELS COMPLETE') {
            const barWidth = 145;
            const backgroundBar = scene.add.rectangle(x, 286, barWidth, 10, 0xe4d1ad).setOrigin(0.5).setStrokeStyle(1, 0xc39a61);
            scene.ui.add(backgroundBar);
            const fillWidth = Math.max(0, barWidth * completed / 5);
            if (fillWidth) scene.ui.add(scene.add.rectangle(x - barWidth / 2 + fillWidth / 2, 286, fillWidth, 10, 0x5f8b62).setOrigin(0.5));
        }
    });

    scene.rounded(640, 405, 840, 174, 0xf5e5c8, 0xc39a61);
    scene.text(265, 333, 'Your inventory', 22, '#43291f', { fontStyle: 'bold' });
    const inventory = Array.isArray(progress.inventory) ? progress.inventory : [];
    if (!inventory.length) {
        scene.text(640, 408, 'No items collected yet. Your items will appear here.', 17, '#765334', {
            align: 'center', wordWrap: { width: 690 }
        }).setOrigin(0.5);
    } else {
        const shownItems = inventory.slice(0, 4);
        shownItems.forEach((item, i) => {
            const x = 365 + i * 183;
            const key = item === 'Bunga Melur' ? 'bunga_melur' : item === 'Cucuk Sanggul' ? 'cucuk_sanggul' : item === 'Kijang' ? 'kijang' : item === 'Serunai' ? 'serunai' : item === 'Boat Ticket' ? 'boat_ticket' : null;
            if (key) addImage(scene, key, x, 400, 60, 60);
            else scene.drawItemIcon(x, 400, item);
            scene.text(x, 446, item, 15, '#4b2d22', {
                align: 'center', wordWrap: { width: 165, useAdvancedWrap: true }
            }).setOrigin(0.5);
        });
        if (inventory.length > shownItems.length) {
            scene.text(640, 478, `+ ${inventory.length - shownItems.length} more item${inventory.length - shownItems.length === 1 ? '' : 's'}`,
                14, '#765334', { align: 'center' }).setOrigin(0.5);
        }
    }

    scene.rounded(640, 580, 840, 140, 0xf5e5c8, 0xc39a61);
    scene.text(265, 514, 'Milestone badges', 21, '#43291f', { fontStyle: 'bold' });
    const badges = [
        ['First Steps', completedKeys.includes('room') || completedKeys.includes('pakYong') || (progress.badges || []).includes('First Steps')],
        ['Pointer Adept', completedKeys.includes('pakYong') || (progress.badges || []).includes('Pointer Adept')],
        ['Explorer', completedKeys.includes('bunga') || (progress.badges || []).includes('Explorer')],
        ['Rescuer', completedKeys.includes('rescue') || (progress.badges || []).includes('Rescuer')]
    ];
    badges.forEach(([label, earned], i) => {
        const x = 390 + i * 167;
        const badgeKey = ({ 'First Steps': 'badge_firststep', 'Pointer Adept': 'badge_pointeradept', Explorer: 'badge_explorer', Rescuer: 'badge_rescuer' })[label];
        if (scene.textures.exists(badgeKey)) {
            scene.ui.add(scene.add.image(x, 574, badgeKey).setDisplaySize(58, 58).setAlpha(earned ? 1 : 0.38));
            scene.text(x, 616, label, 13, '#4b2d22', { align: 'center' }).setOrigin(0.5);
        } else scene.drawBadge(x, 574, label, earned);
        scene.text(x, 638, earned ? 'Earned' : 'Locked', 12, earned ? '#4b7b4e' : '#85755e', { align: 'center' }).setOrigin(0.5);
    });
}

export function drawGuide(scene) {
    scene.overlay('How to play', 'A quick guide to moving through the story and its challenges');
    scene.homeButton();
    const instructions = [
        ['Move', 'Use the arrow keys to move. Press Esc to return to the main menu.'],
        ['Interact', 'Walk near a door, character, or object. Press E when the prompt appears.'],
        ['Quizzes', 'Choose an answer. A correct answer earns coins or story items; a wrong answer costs a heart.'],
        ['Pointer challenge', 'Type C++ code and check your answer. Read the instructions carefully before submitting.'],
        ['Progress', 'Open Progress or press P to see coins, XP, items, and badges.'],
        ['Main Mission', 'Press C or choose C · Mission to view Raja Abdullah’s mission checklist.']
    ];
    instructions.forEach(([heading, body], i) => {
        // Lay the five instructions out as balanced cards with readable line lengths.
        const column = i % 2;
        const row = Math.floor(i / 2);
        const x = column === 0 ? 420 : 860;
        const y = 238 + row * 132;
        scene.rounded(x, y, 400, 108, 0xfffbf3, 0xd2bd95);
        scene.text(x, y - 25, heading, 19, '#43291f', { fontStyle: 'bold', align: 'center' }).setOrigin(.5);
        scene.text(x, y + 12, body, 16, '#4b2d22', { align: 'center', wordWrap: { width: 350 } }).setOrigin(.5);
    });
}

export function drawProfile(scene) {
    scene.overlay('Your profile', 'Manage the account details linked to your adventure');
    scene.homeButton();
    // Show the user's photocard beside the account information.
    scene.rounded(350, 400, 230, 350, 0xfffbf3, 0xd2bd95);
    addImage(scene, 'photocard', 350, 390, 160, 240);
    scene.text(350, 545, 'Adventurer', 18, '#43291f', { fontStyle: 'bold', align: 'center' }).setOrigin(.5);

    const rows = [
        ['Username', scene.progress.username || 'Adventurer', 'username'],
        ['Email', scene.progress.email || 'Not connected', 'email'],
        ['Password', '••••••••', 'password']
    ];
    rows.forEach(([label, value, field], i) => {
        const y = 250 + i * 108;
        scene.rounded(770, y + 24, 500, 88, 0xfffbf3, 0xd2bd95);
        scene.text(540, y + 2, label, 16, '#765334', { fontStyle: 'bold' });
        scene.text(540, y + 29, value, 18, '#4b2d22', { wordWrap: { width: 300, useAdvancedWrap: true } });
        scene.button(950, y + 24, 125, 46, 'Edit', () => scene.changeProfileField(field));
    });
    scene.button(770, 600, 230, 50, 'Delete Account', () => scene.deleteAccount(), false, 0x873d32);
}
