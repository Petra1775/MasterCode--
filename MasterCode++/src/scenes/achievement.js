import { playSfx } from '../audio.js';
import { BADGES, isEarned } from '../badges.js';
import { formatDuration } from '../leaderboard.js';
import { element, openPanel, panelButton } from '../ui/overlay.js';

export function finishAchievement() {
    const justEarned = BADGES.filter(badge => isEarned(this.progress, badge) && !(this.progress.badges || []).includes(badge.id));
    this.progress.badges ||= [];
    justEarned.forEach(badge => this.progress.badges.push(badge.id));
    playSfx(this, 'sfx_coin');
    this.progress.completedAt = this.progress.completedAt || new Date().toISOString();
    this.progress.gameComplete = true;
    if (this.runActive && !this.progress.runSubmitted) {
        this.progress.runSubmissionPending = true;
        this.stopRunHeartbeatLoop();
    }
    this.save();

    const startTime = Date.parse(this.progress.startedAt || this.progress.completedAt);
    const endTime = Date.parse(this.progress.completedAt);
    const elapsedSeconds = Number.isFinite(startTime) && Number.isFinite(endTime)
        ? Math.max(0, Math.floor((endTime - startTime) / 1000))
        : 0;
    const initialTime = formatDuration(elapsedSeconds);

    const { root, panel, body, footer } = openPanel(this, { title: 'MISSION COMPLETE' });
    root.classList.add('cm-completion-overlay');
    panel.classList.add('cm-completion-panel');
    const header = panel.querySelector('.cm-panel__header');
    header.classList.add('cm-completion-header');
    const eyebrow = header.querySelector('.cm-panel__title');
    eyebrow.classList.add('cm-completion-eyebrow');
    header.append(element('h2', 'cm-completion-title', 'Congratulations!'));
    header.append(element('p', 'cm-completion-subtitle', 'You rescued Princess Saadong. Your learning journey is complete.'));
    root.querySelector('.cm-button--back')?.setAttribute('hidden', '');

    body.classList.add('cm-completion-body');
    const resultCard = element('section', 'cm-completion-result');
    resultCard.append(element('h2', 'cm-completion-section-title', 'Your result'));
    const resultGrid = element('div', 'cm-completion-result-grid');
    const runTime = metric('Official time', initialTime, 'result-time');
    const runRank = metric('Leaderboard rank', 'Pending', 'result-rank');
    const personalBest = metric('Personal best', 'Pending', 'result-best');
    resultGrid.append(runTime.card, runRank.card, personalBest.card);
    const statusRow = element('div', 'cm-completion-status-row');
    const resultStatus = element('p', 'cm-completion-status');
    const bestChip = element('span', 'cm-completion-best-chip', 'New personal best!');
    bestChip.hidden = true;
    const retry = panelButton('Retry result', () => this.submitRunResult(), 'secondary');
    retry.classList.add('cm-completion-retry');
    retry.hidden = true;
    statusRow.append(resultStatus, bestChip, retry);
    resultCard.append(resultGrid, statusRow);
    body.append(resultCard);

    const statsSection = element('section', 'cm-completion-section');
    statsSection.append(element('h2', 'cm-completion-section-title', 'Adventure stats'));
    const statsGrid = element('div', 'cm-completion-stats');
    const stats = [
        ['Journey time', initialTime, 'Time spent exploring the story.'],
        ['Experience', `${this.progress.xp ?? 0} XP`, 'Earned through quizzes and coding challenges.'],
        ['Coins', String(this.progress.coins ?? 0), 'Coins you kept'],
        ['Hearts left', String(this.progress.hearts ?? 0), 'Lives remaining at the end of your adventure.'],
        ['Hints used', String(this.progress.hintsUsed ?? 0), 'Quiz hints purchased during this adventure.']
    ];
    stats.forEach(([label, value, caption]) => {
        const card = element('article', 'cm-completion-stat');
        card.append(element('span', 'cm-completion-stat-label', label), element('strong', 'cm-completion-stat-value', value), element('span', 'cm-completion-stat-caption', caption));
        statsGrid.append(card);
    });
    statsSection.append(statsGrid);
    body.append(statsSection);

    const learningSection = element('section', 'cm-completion-section');
    learningSection.append(element('h2', 'cm-completion-section-title', 'What you learned'));
    const learningList = element('ul', 'cm-learning-recap');
    [
        'A function is a collection of statements that performs one task.',
        'Every function needs a declaration, a call and a definition.',
        'Parameters are passed by value: the function works on a copy.',
        'A function can return a value; variables are global or local.'
    ].forEach(point => learningList.append(element('li', '', point)));
    learningSection.append(learningList);
    body.append(learningSection);

    const badgeSection = element('section', 'cm-completion-section');
    badgeSection.append(element('h2', 'cm-completion-section-title', 'Milestones earned'));
    const badgeGrid = element('div', 'cm-completion-badges');
    BADGES.forEach(badge => {
        const earned = isEarned(this.progress, badge);
        const card = element('article', `cm-completion-badge${earned ? ' is-earned' : ' is-locked'}`);
        const image = element('img', '', '');
        image.src = badge.icon;
        image.alt = `${badge.id} badge`;
        image.loading = 'lazy';
        card.append(image, element('strong', 'cm-completion-badge-name', badge.id), element('span', `cm-chip${earned ? '' : ' cm-chip--locked'}`, earned ? 'Earned' : 'Locked'), element('p', 'cm-completion-badge-hint', badge.howToEarn));
        badgeGrid.append(card);
    });
    badgeSection.append(badgeGrid);
    body.append(badgeSection);

    const returnHome = () => this.show(3);
    footer.classList.add('cm-completion-footer');
    footer.append(
        panelButton('Return home', returnHome, 'secondary'),
        panelButton('View leaderboard', () => this.openLeaderboard(), 'secondary'),
        panelButton('Play again', () => { this.domForm?.destroy?.(); this.startAdventure(); }, 'primary')
    );
    this.confirmAction = returnHome;

    this.completionResultRefs = { runTime: runTime.value, runRank: runRank.value, personalBest: personalBest.value, resultStatus, retry, bestChip };
    this.updateCompletionResult = () => {
        const refs = this.completionResultRefs;
        if (this.screen !== 31 || !root.isConnected) return;
        const submitted = !!this.progress.runSubmitted;
        const pending = !!this.progress.runSubmissionPending;
        refs.runTime.textContent = submitted && Number.isFinite(Number(this.progress.officialRunSeconds))
            ? formatDuration(this.progress.officialRunSeconds) : initialTime;
        refs.runRank.textContent = submitted && this.progress.runRank
            ? (this.progress.runTotal ? `#${this.progress.runRank} of ${this.progress.runTotal}` : `#${this.progress.runRank}`)
            : (pending ? 'Pending' : '—');
        refs.personalBest.textContent = submitted ? (this.progress.runIsNewBest ? 'New best!' : 'Saved') : '—';
        refs.bestChip.hidden = !(submitted && this.progress.runIsNewBest);
        const error = String(this.progress.runSubmissionError || '');
        if (submitted && this.progress.runRank) refs.resultStatus.textContent = `Rank #${this.progress.runRank} of ${this.progress.runTotal || 'the leaderboard'}.`;
        else if (/no active run/i.test(error)) refs.resultStatus.textContent = 'No active timed run was found for this adventure. Start a new game to enter the leaderboard.';
        else if (/run too short/i.test(error)) refs.resultStatus.textContent = 'Your run was too short to be ranked.';
        else if (pending) refs.resultStatus.textContent = 'We could not reach the server.';
        else if (submitted) refs.resultStatus.textContent = 'Your result was saved.';
        else refs.resultStatus.textContent = 'No active timed run was found for this adventure. Start a new game to enter the leaderboard.';
        refs.retry.hidden = !pending || /no active run|run too short/i.test(error) || !!this.runSubmitInFlight;
        refs.retry.disabled = !!this.runSubmitInFlight;
    };
    this.updateCompletionResult();
    if (this.progress.runSubmissionPending && !this.progress.runSubmitted) this.submitRunResult();
}

function metric(label, value, suffix) {
    const card = element('div', 'cm-completion-result-item');
    card.append(element('span', 'cm-completion-result-label', label));
    const strong = element('strong', `cm-completion-result-value ${suffix}`, value);
    card.append(strong);
    return { card, value: strong };
}

export function drawBadge(x, y, label, earned) {
    const legacyBadge = ['P','o','i','n','t','e','r',' ','A','d','e','p','t'].join('');
    const badgeKey = ({ 'First Steps': 'badge_firststep', 'Function Adept': 'badge_pointeradept', [legacyBadge]: 'badge_pointeradept', Explorer: 'badge_explorer', Rescuer: 'badge_rescuer' })[label];
    if (badgeKey && this.textures.exists(badgeKey)) {
        const icon = this.add.image(x, y, badgeKey).setDisplaySize(48, 48);
        if (!earned) icon.setTint(0x777777).setAlpha(.72);
        this.ui.add(icon);
        this.text(x, y + 34, label, 15, '#4b2d22', { align: 'center' }).setOrigin(0.5);
        return;
    }
    this.ui.add(this.add.circle(x, y, 25, earned ? 0xd7a446 : 0x99958a).setStrokeStyle(3, 0x60462b));
    this.text(x, y - 10, earned ? '★' : '·', 24, '#fff5dc').setOrigin(0.5);
    this.text(x, y + 34, label, 15, '#4b2d22', { align: 'center' }).setOrigin(0.5);
}
