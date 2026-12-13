import { playSfx } from '../audio.js';
import { BADGES, isEarned } from '../badges.js';
// Paparkan ringkasan tamat misi dalam susun atur yang jelas dan konsisten.
export function finishAchievement() {
    const justEarned = BADGES.filter(badge => isEarned(this.progress, badge) && !(this.progress.badges || []).includes(badge.id));
    this.progress.badges ||= [];
    justEarned.forEach(badge => this.progress.badges.push(badge.id));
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
    const milestones = BADGES.map((badge, index) => ({ x: 340 + index * 200, badge, earned: isEarned(this.progress, badge) }));
    milestones.forEach(({ x, badge, earned }) => {
        this.rounded(x, 465, 180, 170, 0xffffff, earned ? 0xe0a82e : 0xd8c9aa);
        this.drawBadge(x, 410, badge.id, earned);
        this.text(x, 478, earned ? 'Earned' : '🔒 Locked', 15, earned ? '#3f7651' : '#77736a', {
            fontStyle: 'bold', align: 'center'
        }).setOrigin(0.5);
        this.text(x, 504, badge.howToEarn, 13, '#5a5144', { align: 'center', wordWrap: { width: 160 } }).setOrigin(0.5);
    });

    this.homeButton();
    const returnHome=()=>this.show(3);
    this.button(525, 605, 205, 46, 'Return home', returnHome);
    this.confirmAction=returnHome;
    // Begin another adventure without clearing accumulated coins, XP, items, or badges.
    this.button(755, 605, 205, 46, 'Play again', () => this.startAdventure());
}

export function drawBadge(x, y, label, earned) {
    const badgeKey = ({ 'First Steps': 'badge_firststep', 'Pointer Adept': 'badge_pointeradept', Explorer: 'badge_explorer', Rescuer: 'badge_rescuer' })[label];
    if (badgeKey && this.textures.exists(badgeKey)) {
        const icon = this.add.image(x, y, badgeKey).setDisplaySize(58, 58);
        if (!earned) icon.setTint(0x777777).setAlpha(.72);
        this.ui.add(icon);
        this.text(x, y + 43, label, 16, '#4b2d22', { align: 'center' }).setOrigin(0.5);
        return;
    }
    this.ui.add(this.add.circle(x, y, 30, earned ? 0xd7a446 : 0x99958a)
        .setStrokeStyle(3, 0x60462b));
    this.text(x, y - 10, earned ? '★' : '·', 24, '#fff5dc').setOrigin(0.5);
    this.text(x, y + 43, label, 16, '#4b2d22', { align: 'center' }).setOrigin(0.5);
}
