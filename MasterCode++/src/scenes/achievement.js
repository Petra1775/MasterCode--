import { playSfx } from '../audio.js';
// Paparkan ringkasan tamat misi dalam susun atur yang jelas dan konsisten.
export function finishAchievement() {
    const badgeDetails = [
        ['First Steps', this.progress.completed.includes('room'), 'Earned by starting your adventure and leaving home.'],
        ['Pointer Adept', this.progress.completed.includes('pakYong'), 'Earned by completing Pak Yong’s pointer quiz.'],
        ['Explorer', this.progress.completed.includes('bunga'), 'Earned by visiting Tok Wak and completing her quiz.'],
        ['Rescuer', this.progress.completed.includes('rescue'), 'Earned by rescuing Princess Saadong.']
    ];
    const justEarned = badgeDetails.filter(([name, earned]) => earned && !(this.progress.badges || []).includes(name));
    this.progress.badges ||= [];
    justEarned.forEach(([name]) => this.progress.badges.push(name));
    // Celebrate the ending and any newly granted milestone with a small coin sound.
    playSfx(this,'sfx_coin');
    this.progress.completedAt = this.progress.completedAt || new Date().toISOString();
    this.progress.gameComplete = true;
    this.save();

    const startTime = Date.parse(this.progress.startedAt || this.progress.completedAt);
    const endTime = Date.parse(this.progress.completedAt);
    const minutes = Number.isFinite(startTime) && Number.isFinite(endTime)
        ? Math.max(0, Math.floor((endTime - startTime) / 60000))
        : 0;
    const duration = `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

    // Navy, cream and gold distinguish the celebration while keeping text readable.
    this.ui.add(this.add.rectangle(640, 360, 1280, 720, 0x101d2d, 0.45));
    this.rounded(640, 360, 1040, 630, 0xf8f3e8, 0xc59a52);
    this.rounded(640, 125, 1040, 150, 0x18324a, 0xc59a52);
    this.text(640, 78, 'MISSION COMPLETE', 18, '#f1d28f', {
        fontStyle: 'bold', align: 'center', letterSpacing: 2
    }).setOrigin(0.5);
    this.text(640, 120, 'Congratulations!', 36, '#fff8e9', {
        fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5);
    this.text(640, 163, 'You rescued Princess Saadong. Your learning journey is complete.', 20, '#e5edf2', {
        align: 'center', wordWrap: { width: 840 }
    }).setOrigin(0.5);

    // Keep the celebration focused on elapsed time and learning experience.
    const stats = [
        { x: 515, label: 'Journey time', value: duration, color: '#35536b' },
        { x: 765, label: 'Experience', value: `${this.progress.xp ?? 0} XP`, color: '#416e55' }
    ];
    stats.forEach(({ x, label, value, color }) => {
        this.rounded(x, 280, 220, 112, 0xffffff, 0xd8c9aa);
        this.text(x, 250, label, 16, '#5a5144', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5);
        this.text(x, 288, value, 27, color, { fontStyle: 'bold', align: 'center' }).setOrigin(0.5);
        if (label === 'Experience') this.text(x, 320, 'Earned through quizzes and coding challenges.', 13, '#5a5144', { align: 'center', wordWrap: { width: 195 } }).setOrigin(0.5);
    });

    this.text(640, 365, 'Milestones earned', 20, '#263d50', {
        fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5);
    const milestones = [
        { x: 340, label: 'First Steps', earned: this.progress.completed.includes('room'), reason: 'Started the adventure and left home.' },
        { x: 540, label: 'Pointer Adept', earned: this.progress.completed.includes('pakYong'), reason: 'Answered all ten Pak Yong quiz questions.' },
        { x: 740, label: 'Explorer', earned: this.progress.completed.includes('bunga'), reason: 'Completed Tok Wak’s garden quiz.' },
        { x: 940, label: 'Rescuer', earned: this.progress.completed.includes('rescue'), reason: 'Rescued Princess Saadong.' }
    ];
    milestones.forEach(({ x, label, earned }) => {
        this.rounded(x, 462, 180, 164, 0xffffff, 0xd8c9aa);
        this.drawBadge(x, 425, label, earned);
        this.text(x, 480, earned ? 'Earned' : 'Locked', 15, earned ? '#3f7651' : '#77736a', {
            fontStyle: 'bold', align: 'center'
        }).setOrigin(0.5);
        this.text(x, 510, reason, 13, '#5a5144', { align: 'center', wordWrap: { width: 160 } }).setOrigin(0.5);
    });

    this.homeButton();
    this.button(525, 605, 205, 46, 'Return home', () => this.show(3));
    // Begin another adventure without clearing accumulated coins, XP, items, or badges.
    this.button(755, 605, 205, 46, 'Play again', () => this.startAdventure());
}

export function drawBadge(x, y, label, earned) {
    const badgeKey = ({ 'First Steps': 'badge_firststep', 'Pointer Adept': 'badge_pointeradept', Explorer: 'badge_explorer', Rescuer: 'badge_rescuer' })[label];
    if (badgeKey && this.textures.exists(badgeKey)) {
        this.ui.add(this.add.image(x, y, badgeKey).setDisplaySize(64, 64).setAlpha(earned ? 1 : 0.38));
        this.text(x, y + 43, label, 16, '#4b2d22', { align: 'center' }).setOrigin(0.5);
        return;
    }
    this.ui.add(this.add.circle(x, y, 30, earned ? 0xd7a446 : 0x99958a)
        .setStrokeStyle(3, 0x60462b));
    this.text(x, y - 10, earned ? '★' : '·', 24, '#fff5dc').setOrigin(0.5);
    this.text(x, y + 43, label, 16, '#4b2d22', { align: 'center' }).setOrigin(0.5);
}
