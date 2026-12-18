import { freshProgress, loadProgress, saveProgress } from '../progress.js';
import { ITEMS, hasItem, normalizeInventory } from '../items.js';
import { createTileWorld } from '../worlds/TileWorld.js';
import { QUIZZES, startQuiz, finishQuiz } from './quiz1.js';
import { startCodingChallenge, checkGameCode } from './coding_challenge.js';



export class Game extends Phaser.Scene {
    constructor() { super('Game'); }

    init(data) { this.initialProgress = data?.progress || null; }

    async create() {
        const savedProgress = this.initialProgress || await loadProgress();
        this.progress = { ...freshProgress(), ...(savedProgress || {}) };
        normalizeInventory(this.progress);
        this.busy = false;
        this.makeWorld();
        this.makePlayer();
        this.makeHud();
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('E,P,ESC');
        this.refreshHud();
        this.events.once('shutdown', () => this.domOverlay?.remove());
    }

    makeWorld() {
        const w = this.scale.width, h = this.scale.height;
        createTileWorld(this, this.progress.level);
        this.add.rectangle(w / 2, 31, w, 62, 0x16251d, 0.78).setDepth(-5);
        this.add.text(34, 21, this.progress.level === 1 ? 'KOTA JELASIN' : this.progress.level === 2 ? 'HAUNTED GARDEN' : 'SERUNAI FOREST', {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '25px', fontStyle: 'bold', color: '#fff0cc', stroke: '#37251a', strokeThickness: 4
        }).setDepth(-4);
        this.add.text(34, h - 42, 'Arrow keys: move     E: interact     P: progress', {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '17px', color: '#fff5dc', stroke: '#302319', strokeThickness: 3
        }).setDepth(8);
        this.add.text(w - 30, h - 42, 'ESC: menu', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '17px', color: '#fff5dc' }).setOrigin(1, 0).setDepth(8)
            .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('Start', { screen: 3 }));

        this.landmarks = [];
        if (this.progress.level === 1) {
            this.addLandmark(280, 365, '🏪', 'Village Shop', 'shop');
            this.addLandmark(930, 230, '🦌', this.progress.kijang ? 'Kijang' : 'Kijang Trader', 'deer');
            this.addLandmark(1030, 525, '🌿', 'Road to Haunted Garden', 'road');
            this.add.text(775, 126, 'Riverside village', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '22px', color: '#fff4d5', stroke: '#273321', strokeThickness: 4 }).setDepth(-2);
        } else if (this.progress.level === 2) {
            this.addLandmark(910, 255, '🧙', 'Tok Wak', 'witch');
            this.addLandmark(300, 500, '🌼', 'Bunga Melur', 'flower');
            this.addLandmark(1080, 515, '🎶', 'Road to the forest', 'road');
            this.addLandmark(150, 540, '🏡', 'Road back to Kota Jelasin', 'home');
            this.add.text(700, 120, 'Find Tok Wak in the quiet garden', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '23px', color: '#fff4d5', stroke: '#263121', strokeThickness: 4 }).setDepth(-2);
        } else {
            this.addLandmark(960, 290, '🎵', 'Serunai', 'flute');
            this.addLandmark(310, 500, '👑', 'Puteri Saadong', 'princess');
            this.addLandmark(150, 540, '🏡', 'Road back to Kota Jelasin', 'home');
            this.add.text(695, 126, 'Sound the flute to break the curse', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '22px', color: '#fff4d5', stroke: '#201c36', strokeThickness: 4 }).setDepth(-2);
        }
    }

    addLandmark(x, y, icon, label, kind) {
        const g = this.add.container(x, y).setDepth(1);
        const glow = this.add.circle(0, 0, 42, 0x17160f, 0.67).setStrokeStyle(3, 0xffd97b, 0.75);
        const badge = this.add.text(0, 0, icon, { fontFamily: 'Segoe UI Emoji', fontSize: '43px' }).setOrigin(0.5);
        const caption = this.add.text(0, 49, label, { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#fff4d5', stroke: '#2c2116', strokeThickness: 4, align: 'center', wordWrap: { width: 260, useAdvancedWrap: true } }).setOrigin(0.5);
        g.add([glow, badge, caption]);
        this.landmarks.push({ x, y, kind, label, glow });
    }

    makePlayer() {
        this.player = this.add.container(600, 475).setDepth(5);
        this.player.add(this.add.ellipse(0, 41, 40, 13, 0x16130f, 0.58));
        if (!this.anims.exists('player-walk')) {
            this.anims.create({ key: 'player-walk', frames: this.anims.generateFrameNumbers('mc_walk', { start: 0, end: 6 }), frameRate: 9, repeat: -1 });
        }
        const sprite = this.add.sprite(0, 0, 'mc_idle').setDisplaySize(78, 93);
        this.player.add(sprite);
        this.playerSprite = sprite;
    }

    makeHud() {
        this.hud = this.add.container(1245, 44).setDepth(15);
        this.hudBg = this.add.rectangle(0, 0, 390, 49, 0x291e17, 0.86).setStrokeStyle(2, 0xe5c486).setOrigin(1, 0.5);
        this.hudText = this.add.text(-18, 0, '', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '19px', color: '#fff0ce', fontStyle: 'bold' }).setOrigin(1, 0.5);
        this.hud.add([this.hudBg, this.hudText]);
        this.prompt = this.add.text(640, 620, '', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '25px', fontStyle: 'bold', color: '#fff1c8', backgroundColor: '#33251dcc', padding: { x: 18, y: 11 } }).setOrigin(0.5).setDepth(12);
    }

    refreshHud() { this.hudText.setText(`🪙 ${this.progress.coins}     ✨ ${this.progress.xp} XP     🎒 ${this.progress.inventory.length}`); }

    async persist() { await saveProgress(this.progress); this.refreshHud(); }

    update() {
        if (!this.player || this.busy) return;
        const speed = 3.3;
        let dx = 0, dy = 0;
        if (this.cursors.left.isDown) dx--;
        if (this.cursors.right.isDown) dx++;
        if (this.cursors.up.isDown) dy--;
        if (this.cursors.down.isDown) dy++;
        const length = Math.hypot(dx, dy) || 1;
        this.player.x = Phaser.Math.Clamp(this.player.x + dx / length * speed, 70, 1210);
        this.player.y = Phaser.Math.Clamp(this.player.y + dy / length * speed, 120, 650);
        this.playerSprite.setFlipX(dx < 0);
        this.playerSprite.setY(dy < 0 ? -3 : 0);
        if (dx || dy) this.playerSprite.play('player-walk', true);
        else {
            this.playerSprite.anims.stop();
            this.playerSprite.setTexture('mc_idle');
        }
        const nearby = this.landmarks.find((m) => Phaser.Math.Distance.Between(this.player.x, this.player.y, m.x, m.y) < 100);
        this.landmarks.forEach((m) => m.glow.setStrokeStyle(nearby === m ? 5 : 3, nearby === m ? 0xffe27f : 0xffd97b, 0.9));
        this.prompt.setText(nearby ? `E  ·  ${nearby.label}` : '');
        if (Phaser.Input.Keyboard.JustDown(this.keys.E) && nearby) this.interact(nearby.kind);
        if (Phaser.Input.Keyboard.JustDown(this.keys.P)) this.showProgress();
        if (Phaser.Input.Keyboard.JustDown(this.keys.ESC)) this.scene.start('Start', { screen: 3 });
    }

    interact(kind) {
        if (kind === 'home') return this.enterLevel(1);
        if (kind === 'shop') return this.openShop();
        if (kind === 'deer') return this.buyKijang();
        if (kind === 'road' && this.progress.level === 1) {
            if (!this.progress.kijang) return this.message('You need a ride first', 'Earn 50 coins from the quiz and buy a kijang in the village.');
            return this.enterLevel(2);
        }
        if (kind === 'witch') return this.progress.completed.includes(2) ? this.message('Tok Wak', 'You have the Bunga Melur. Follow the road to Serunai Forest.') : this.startQuiz(2);
        if (kind === 'flower') return this.progress.completed.includes(2) ? this.message('Bunga Melur', 'The flower is already in your inventory.') : this.message('The flower is protected', 'Complete Tok Wak’s medium quiz first.');
        if (kind === 'road' && this.progress.level === 2) return this.enterLevel(3);
        if (kind === 'flute') return this.startCodingChallenge();
        if (kind === 'princess') return this.progress.gameComplete ? this.message('The End', 'The curse is broken. Well done, adventurer!') : this.finishMission();
    }

    buyKijang() {
        if (this.progress.kijang) return this.message('Your kijang is ready', 'Your ride can take you to the Haunted Garden.');
        if (!this.progress.completed.includes(1)) return this.message('Kijang Trader', 'Complete the function quiz at the shop to earn coins first.');
        if (this.progress.coins < 50) return this.message('Not enough coins', 'The kijang costs 50 coins.');
        this.progress.coins -= 50;
        this.progress.kijang = true;
        this.progress.inventory.push('Kijang');
        this.persist();
        this.message('Kijang purchased!', 'The kijang is in your inventory. Head to the road to the Haunted Garden.');
    }

    enterLevel(level) {
        this.progress.level = level;
        this.persist();
        this.scene.restart({ progress: this.progress });
    }

    startQuiz(level) { return startQuiz.call(this, level); }

    openShop() {
        this.choiceDialog('The Village Shop', 'Welcome, adventurer. Take the function quiz to earn coins, or ask the trader about a Kijang.', [
            { label: 'Take the function quiz', onClick: () => this.startQuiz(1) },
            { label: 'Browse the Kijang', onClick: () => this.buyKijang() },
            { label: 'Leave shop', onClick: () => { this.busy = false; this.clearDialog(); } }
        ], 'shop');
    }

    async finishQuiz(level, score, total) { return finishQuiz.call(this, level, score, total); }

    startCodingChallenge() { return startCodingChallenge.call(this); }

    async checkCode(source) { return checkGameCode.call(this, source); }

    async finishMission() {
        const required = ['Kijang', 'Bunga Melur', 'Cucuk Sanggul'];
        const missing = required.filter((item) => !hasItem(this.progress, item));
        if (missing.length) return this.message('Mission incomplete', `Puteri Saadong still needs: ${missing.join(', ')}.`);
        this.progress.gameComplete = true;
        this.progress.xp += 100;
        await this.persist();
        this.scene.start('Start', { screen: 30 });
    }

    playSerunai() {
        try {
            const audio = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(523.25, audio.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(784, audio.currentTime + 0.65);
            gain.gain.setValueAtTime(0.0001, audio.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.15, audio.currentTime + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.85);
            oscillator.connect(gain); gain.connect(audio.destination);
            oscillator.start(); oscillator.stop(audio.currentTime + 0.9);
            oscillator.onended = () => audio.close();
        } catch (error) { console.warn('Audio playback is unavailable.', error); }
    }

    showProgress() {
        const items = ITEMS.filter((item) => hasItem(this.progress, item)).map((item) => item.id).join('  ·  ') || 'No items yet';
        const done = [1, 2, 3].map((n) => `Level ${n}: ${this.progress.completed.includes(n) ? 'Complete' : 'Not complete'}`).join('\n');
        this.message('Progress and inventory', `Coins: ${this.progress.coins}     XP: ${this.progress.xp}\n${done}\n\nInventory: ${items}`);
    }

    message(title, body) { this.choiceDialog(title, body, [{ label: 'Close', onClick: () => { this.busy = false; this.clearDialog(); } }]); }

    choiceDialog(title, body, buttons, style = null) {
        this.busy = true;
        this.dialogTitle = title; this.dialogText = body; this.dialogButtons = buttons;
        this.dialogStyle = style;
        this.drawDialog();
    }

    drawDialog() {
        this.clearDialog();
        if (this.dialogStyle === 'shop') return this.drawDesignShop();
        if (this.activeQuizLevel) return this.drawDesignQuiz();
        const w = this.scale.width, h = this.scale.height;
        const panelWidth = Math.min(850, w - 40);
        const title = this.add.text(w / 2, 0, this.dialogTitle, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '31px', fontStyle: 'bold', color: '#38271d', align: 'center',
            wordWrap: { width: panelWidth - 64 }
        }).setOrigin(0.5, 0);
        const body = this.add.text(w / 2, 0, this.dialogText, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '22px', color: '#38271d', align: 'center', lineSpacing: 7,
            wordWrap: { width: panelWidth - 72 }
        }).setOrigin(0.5, 0);
        const titleHeight = Math.max(38, title.getBounds().height);
        const bodyHeight = Math.max(32, body.getBounds().height);
        const count = this.dialogButtons?.length || 0;
        const gap = 12;
        const buttonWidth = count ? Math.min(280, (panelWidth - 48 - gap * (count - 1)) / count) : 0;
        const buttonLabels = (this.dialogButtons || []).map((item) => this.add.text(0, 0, item.label, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#fff1d2', align: 'center',
            wordWrap: { width: buttonWidth - 18 }
        }).setOrigin(0.5));
        const buttonHeight = count ? Math.max(58, ...buttonLabels.map((label) => label.getBounds().height + 20)) : 0;
        const panelHeight = Math.min(h - 32, 28 + titleHeight + 16 + bodyHeight + 22 + buttonHeight + 24);
        const top = (h - panelHeight) / 2;

        this.dialog = this.add.container(0, 0).setDepth(1000);
        this.dialog.add(this.add.rectangle(w / 2, h / 2, w, h, 0x10140f, 0.72).setInteractive());
        this.dialog.add(this.add.rectangle(w / 2, h / 2, panelWidth, panelHeight, 0xf2dfb8).setStrokeStyle(6, 0x4a3020));
        title.setPosition(w / 2, top + 22);
        body.setPosition(w / 2, top + 22 + titleHeight + 14);
        this.dialog.add([title, body]);

        if (count) {
            const buttonY = top + panelHeight - buttonHeight / 2 - 18;
            this.dialogButtons.forEach((item, i) => {
                const x = w / 2 + (i - (count - 1) / 2) * (buttonWidth + gap);
                const button = this.add.rectangle(x, buttonY, buttonWidth, buttonHeight, 0x873d32).setInteractive({ useHandCursor: true });
                const label = buttonLabels[i].setPosition(x, buttonY);
                button.on('pointerover', () => button.setFillStyle(0xa34b3c));
                button.on('pointerout', () => button.setFillStyle(0x873d32));
                button.on('pointerdown', item.onClick);
                this.dialog.add([button, label]);
            });
        }
    }

    drawDesignShop() {
        const w = this.scale.width, h = this.scale.height;
        this.dialog = this.add.container(0, 0).setDepth(1000);
        this.dialog.add(this.add.image(w / 2, h / 2, 'inside_shop').setDisplaySize(w, h));
        const panelX = 950, panelY = 405, panelWidth = 600, panelHeight = 500;
        this.dialog.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x17120f, 0.96)
            .setStrokeStyle(5, 0xd7b36f));
        const title = this.add.text(panelX, panelY - 200, this.dialogTitle, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '28px', fontStyle: 'bold', color: '#ffe4aa', align: 'center',
            wordWrap: { width: panelWidth - 42 }
        }).setOrigin(0.5);
        const body = this.add.text(panelX, panelY - 135, this.dialogText, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '20px', color: '#fff3d8', align: 'center', lineSpacing: 6,
            wordWrap: { width: panelWidth - 54 }
        }).setOrigin(0.5, 0);
        this.dialog.add([title, body]);
        const buttonWidth = panelWidth - 64, buttonHeight = 56;
        const startY = panelY + 5;
        this.dialogButtons.forEach((item, index) => {
            const y = startY + index * 70;
            const button = this.add.rectangle(panelX, y, buttonWidth, buttonHeight, 0xe8d7b2)
                .setStrokeStyle(3, 0x64452f).setInteractive({ useHandCursor: true });
            const label = this.add.text(panelX, y, item.label, {
                fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#38271d', align: 'center',
                wordWrap: { width: buttonWidth - 18 }
            }).setOrigin(0.5);
            button.on('pointerover', () => button.setFillStyle(0xffedc8));
            button.on('pointerout', () => button.setFillStyle(0xe8d7b2));
            button.on('pointerdown', item.onClick);
            this.dialog.add([button, label]);
        });
    }

    drawDesignQuiz() {
        const w = this.scale.width, h = this.scale.height;
        const page = this.designBackgroundPage || (this.activeQuizLevel === 1 ? 17 : 21);
        this.dialog = this.add.container(0, 0).setDepth(1000);
        this.dialog.add(this.add.image(w / 2, h / 2, (page === 20 ? 'inside_shop' : page === 17 ? 'outside_house' : page === 21 ? 'garden' : 'ayutthaya_castle_inside')).setDisplaySize(w, h));

        const isGameOver = page === 18;
        const panelX = isGameOver ? w / 2 : 1018;
        const panelY = isGameOver ? h / 2 : 394;
        const panelWidth = isGameOver ? 610 : 488;
        const panelHeight = isGameOver ? 390 : 540;
        this.dialog.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, isGameOver ? 0x1b1515 : 0x10263c, 0.97)
            .setStrokeStyle(5, isGameOver ? 0xd39b4e : 0xd8bc7b));
        const title = this.add.text(panelX, panelY - panelHeight / 2 + 30, this.dialogTitle, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: isGameOver ? '32px' : '25px', fontStyle: 'bold',
            color: '#ffe8ae', align: 'center', wordWrap: { width: panelWidth - 36 }
        }).setOrigin(0.5, 0);
        const body = this.add.text(panelX, panelY - panelHeight / 2 + 86, this.dialogText, {
            fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '19px', color: '#fff4da', align: 'center',
            lineSpacing: 5, wordWrap: { width: panelWidth - 44 }
        }).setOrigin(0.5, 0);
        this.dialog.add([title, body]);

        const buttons = this.dialogButtons || [];
        const buttonWidth = panelWidth - 52;
        const buttonHeight = isGameOver ? 56 : Math.min(56, Math.max(44, (panelHeight - 190) / Math.max(buttons.length, 1) - 10));
        const startY = isGameOver ? panelY + 42 : panelY + 98;
        buttons.forEach((item, index) => {
            const y = startY + index * (buttonHeight + 10);
            const button = this.add.rectangle(panelX, y, buttonWidth, buttonHeight, 0xe8d7b2)
                .setStrokeStyle(3, 0x64452f).setInteractive({ useHandCursor: true });
            const label = this.add.text(panelX, y, item.label, {
                fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#38271d',
                align: 'center', wordWrap: { width: buttonWidth - 18 }
            }).setOrigin(0.5);
            button.on('pointerover', () => button.setFillStyle(0xffedc8));
            button.on('pointerout', () => button.setFillStyle(0xe8d7b2));
            button.on('pointerdown', item.onClick);
            this.dialog.add([button, label]);
        });
    }

    clearDialog() { this.dialog?.destroy(); this.dialog = null; }
}
