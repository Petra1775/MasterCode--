function addImage(scene, key, x, y, width, height) {
    if (!scene.textures.exists(key)) return null;
    const image = scene.add.image(x, y, key).setDisplaySize(width, height);
    scene.ui.add(image);
    return image;
}

export function drawProgress(scene) {
    scene.overlay('Progress', 'Your adventure at a glance');
    scene.homeButton();

    const progress = scene.progress;
    const completed = ['pakYong', 'kijang', 'bunga', 'king', 'rescue']
        .filter((key) => progress.completed.includes(key)).length;
    const metrics = [
        { x: 420, icon: '🪙', label: 'Coins', value: String(progress.coins), color: '#a66d17' },
        { x: 640, icon: '✨', label: 'Experience', value: `${progress.xp} XP`, color: '#426d53' },
        { x: 860, icon: '🏁', label: 'Levels complete', value: `${completed} / 5`, color: '#426d53' }
    ];

    metrics.forEach(({ x, icon, label, value, color }) => {
        scene.rounded(x, 230, 205, 104, 0xf8e7c7, 0xc39a61);
        scene.text(x, 198, `${icon}  ${label}`, 17, '#765334', { fontStyle: 'bold', align: 'center', wordWrap: { width: 185 } }).setOrigin(0.5);
        scene.text(x, 238, value, 30, color, { fontStyle: 'bold', align: 'center', wordWrap: { width: 180 } }).setOrigin(0.5);
        if (label === 'Levels complete') {
            const barWidth = 145;
            scene.add.rectangle(x, 272, barWidth, 8, 0xe4d1ad).setOrigin(0.5).setStrokeStyle(1, 0xc39a61);
            const fillWidth = Math.max(0, barWidth * completed / 5);
            if (fillWidth) scene.add.rectangle(x - barWidth / 2 + fillWidth / 2, 272, fillWidth, 8, 0x5f8b62).setOrigin(0.5);
        }
    });

    scene.rounded(640, 405, 840, 174, 0xf5e5c8, 0xc39a61);
    scene.text(265, 333, 'Inventory', 21, '#43291f', { fontStyle: 'bold' });
    const inventory = Array.isArray(progress.inventory) ? progress.inventory : [];
    if (!inventory.length) {
        scene.text(640, 408, 'No items collected yet. Your items will appear here.', 17, '#765334', {
            align: 'center', wordWrap: { width: 690 }
        }).setOrigin(0.5);
    } else {
        const shownItems = inventory.slice(0, 4);
        shownItems.forEach((item, i) => {
            const x = 365 + i * 183;
            const key = item === 'Bunga Melur' ? 'bunga_melur' : item === 'Cucuk Sanggul' ? 'cucuk_sanggul' : item === 'Kijang' ? 'kijang' : item === 'Serunai' ? 'serunai' : null;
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
    scene.text(265, 518, 'Achievement badges', 21, '#43291f', { fontStyle: 'bold' });
    const badges = [
        ['First Steps', progress.completed.includes('room') || progress.completed.includes('pakYong')],
        ['Pointer Adept', progress.completed.includes('pakYong')],
        ['Explorer', progress.completed.includes('bunga')],
        ['Rescuer', progress.completed.includes('rescue')]
    ];
    badges.forEach(([label, earned], i) => {
        const x = 390 + i * 167;
        scene.drawBadge(x, 574, label, earned);
        scene.text(x, 638, earned ? 'Earned' : 'Locked', 12, earned ? '#4b7b4e' : '#85755e', { align: 'center' }).setOrigin(0.5);
    });
}

export function drawGuide(scene) {
    scene.overlay('How to play', 'Use the keyboard and the on-screen prompts to explore the story.');
    scene.homeButton();
    const instructions = [
        ['Move', 'Use the arrow keys or WASD to move your character.'],
        ['Interact', 'Walk near a door, character, or object. Press E when the prompt appears.'],
        ['Quizzes', 'Choose an answer. A correct answer earns coins or story items; a wrong answer costs a heart.'],
        ['Pointer challenge', 'Type C++ code and check your answer. Read the instructions carefully before submitting.'],
        ['Progress', 'Open Progress from the home screen or press P to see coins, XP, items, and badges.']
    ];
    instructions.forEach(([heading, body], i) => {
        const y = 220 + i * 74;
        scene.text(350, y, heading, 19, '#43291f', { fontStyle: 'bold' });
        scene.text(500, y, body, 17, '#4b2d22', { wordWrap: { width: 560 } });
    });
}

export function drawProfile(scene) {
    scene.overlay('Adventurer Profile', 'Update the account details linked to your adventure.');
    scene.homeButton();
    addImage(scene, 'photocard', 350, 390, 175, 263);

    const rows = [
        ['Username', scene.progress.username || 'Adventurer', 'username'],
        ['Email', scene.progress.email || 'Not connected', 'email'],
        ['Password', '••••••••', 'password']
    ];
    rows.forEach(([label, value, field], i) => {
        const y = 270 + i * 105;
        scene.text(530, y, label, 20, '#43291f', { fontStyle: 'bold' });
        scene.rounded(800, y + 27, 410, 58, 0xf8e7c7);
        scene.text(625, y + 18, value, 18, '#4b2d22', { wordWrap: { width: 270, useAdvancedWrap: true } });
        scene.button(995, y + 27, 115, 42, 'Change', () => scene.changeProfileField(field));
    });
    scene.button(800, 590, 240, 48, 'Delete Account', () => scene.deleteAccount(), false, 0x873d32);
}