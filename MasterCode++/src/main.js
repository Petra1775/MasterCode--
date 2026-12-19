import { Start } from './scenes/Start.js';
import { Game } from './scenes/Game.js';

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
    fps: { target: lowPowerDevice ? 30 : 60 },
    dom: { createContainer: true },
    scene: [Start, Game],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        fullscreenTarget: document.getElementById('game-container')
    }
};

if (window.CodeMasterBoot?.ready && window.CodeMasterBoot.user?.id) window.CodeMasterGame=new Phaser.Game(config);
else window.codeMasterRequireLogin?.();
