import { Start } from './scenes/Start.js';
import { Game } from './scenes/Game.js';
import { installStageRotator } from './rotate.js';
import { installTypographyTokens, loadTypographyFonts } from './typography.js';

console.info('CodeMaster++ build', window.CODEMASTER_BUILD_ID || 'unstamped');

const lowPowerDevice='ontouchstart' in window||Number(navigator.deviceMemory||8)<=4;
const config = {
    type: Phaser.AUTO,
    title: 'CodeMaster++',
    parent: 'game-container',
    width: 1280,
    height: 720,
    backgroundColor: '#18212f',
    // Smooth painted backgrounds when the canvas is downscaled to fit phones and tablets.
    pixelArt: false,
    resolution: Math.min(window.devicePixelRatio||1,1.5),
    render: { antialias: !lowPowerDevice, powerPreference: 'low-power', roundPixels: true },
    input: { activePointers: 4 },
    fps: { target: lowPowerDevice ? 30 : 60 },
    dom: { createContainer: true },
    scene: [Start, Game],
    scale: {
        mode: Phaser.Scale.NONE,
        autoCenter: Phaser.Scale.NO_CENTER,
        fullscreenTarget: document.getElementById('stage-rotator')
    }
};

installTypographyTokens();
(async()=>{
  try { await loadTypographyFonts(); }
  catch (error) { console.warn('Local display fonts could not be loaded; using the page fallback.', error); }
  if (window.CodeMasterBoot?.ready && window.CodeMasterBoot.user?.id) {
    window.CodeMasterGame=new Phaser.Game(config);
    installStageRotator(window.CodeMasterGame);
  } else window.codeMasterRequireLogin?.();
})();
