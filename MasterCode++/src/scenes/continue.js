const FIRST_STORY_SCREEN = 12;
const LAST_STORY_SCREEN = 31;

export function getContinueScreen(progress) {
    const screen = Number(progress?.resumeScreen);
    return Number.isInteger(screen) && screen >= FIRST_STORY_SCREEN && screen <= LAST_STORY_SCREEN
        ? screen
        : null;
}

export function hasSavedGame(progress) {
    return getContinueScreen(progress) !== null;
}

export function rememberScreen(progress, screen) {
    if (!Number.isInteger(screen) || screen < FIRST_STORY_SCREEN || screen > LAST_STORY_SCREEN) return false;
    if (progress.resumeScreen !== screen) delete progress.resumePosition;
    progress.resumeScreen = screen;
    progress.resumeUpdatedAt = new Date().toISOString();
    return true;
}

export function continueGame(scene) {
    const screen = getContinueScreen(scene.progress);
    if (screen === null) {
        scene.message('No saved adventure', 'Start the adventure first. Your progress will be saved as you play.');
        return false;
    }
    scene.resumeCheckpoint = true;
    scene.show(screen, false);
    return true;
}
