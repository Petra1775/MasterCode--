export const BADGES = [
    { id: 'First Steps', key: 'room', icon: 'assets/firststep.png', howToEarn: 'Leave home to begin.' },
    { id: 'Function Adept', key: 'pakYong', icon: 'assets/pointeradept.png', howToEarn: 'Answer all ten questions about C++ functions in Pak Yong’s quiz.' },
    { id: 'Explorer', key: 'bunga', icon: 'assets/explorer.png', howToEarn: 'Pass Tok Wak’s quiz to obtain Bunga Melur.' },
    { id: 'Rescuer', key: 'rescue', icon: 'assets/rescuer.png', howToEarn: 'Rescue Princess Saadong from King Narai.' }
];

export function isEarned(progress, badge) {
    if (!progress || !badge) return false;
    const completed = [...(progress.completed || []), ...(progress.lifetimeCompleted || [])];
    return (progress.badges || []).includes(badge.id) || completed.includes(badge.key);
}
