function addImage(scene, key, x, y, width, height) {
    if (!scene.textures.exists(key)) return null;
    const image = scene.add.image(x, y, key).setDisplaySize(width, height);
    scene.ui.add(image);
    return image;
}

export function drawProgress(scene) {
    scene.overlay('Progress', 'Your coins, experience, items, and achievements.');
    scene.homeButton();
    const progress = scene.progress;
    const completed = ['pakYong', 'kijang', 'bunga', 'king', 'rescue'].filter((key) => progress.completed.includes(key)).length;

    scene.rounded(430, 235, 240, 112, 0xf8e7c7);
    scene.text(430, 210, 'Coins', 18, '#765334').setOrigin(0.5);
    scene.text(430, 250, String(progress.coins), 32, '#a66d17', { fontStyle: 'bold' }).setOrigin(0.5);
    scene.rounded(700, 235, 240, 112, 0xf8e7c7);
    scene.text(700, 210, 'Experience', 18, '#765334').setOrigin(0.5);
    scene.text(700, 250, String(progress.xp) + ' XP', 32, '#426d53', { fontStyle: 'bold' }).setOrigin(0.5);
    scene.rounded(970, 235, 240, 112, 0xf8e7c7);
    scene.text(970, 210, 'Levels complete', 18, '#765334').setOrigin(0.5);
    scene.text(970, 250, `${completed} / 5`, 32, '#426d53', { fontStyle: 'bold' }).setOrigin(0.5);

    scene.text(390, 330, 'Inventory', 23, '#43291f', { fontStyle: 'bold' });
    if (!progress.inventory.length) scene.text(420, 372, 'No items collected yet.', 18, '#765334');
    progress.inventory.forEach((item, i) => {
        const x = 470 + i * 220;
        const key = item === 'Bunga Melur' ? 'bunga_melur' : item === 'Cucuk Sanggul' ? 'cucuk_sanggul' : item === 'Kijang' ? 'kijang' : item === 'Serunai' ? 'serunai' : null;
        if (key) addImage(scene, key, x, 390, 74, 74);
        else scene.drawItemIcon(x, 390, item);
        scene.text(x, 440, item, 16, '#4b2d22', { align: 'center' }).setOrigin(0.5);
    });

    scene.text(390, 480, 'Achievement badges', 23, '#43291f', { fontStyle: 'bold' });
    const badges = [
        ['First Steps', progress.completed.includes('room') || progress.completed.includes('pakYong')],
        ['Pointer Adept', progress.completed.includes('pakYong')],
        ['Explorer', progress.completed.includes('bunga')],
        ['Rescuer', progress.completed.includes('rescue')]
    ];
    badges.forEach(([label, earned], i) => scene.drawBadge(470 + i * 175, 555, label, earned));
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
        scene.text(625, y + 18, value, 18, '#4b2d22', { wordWrap: { width: 270 } });
        scene.button(995, y + 27, 115, 42, 'Change', () => scene.changeProfileField(field));
    });
    scene.button(800, 590, 240, 48, 'Delete Account', () => scene.deleteAccount(), false, 0x873d32);
}