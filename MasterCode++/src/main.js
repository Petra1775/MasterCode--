import { Start } from './scenes/Start.js';
import { Game } from './scenes/Game.js';

const config = {
    type: Phaser.AUTO,
    title: 'CodeMaster++',
    parent: 'game-container',
    width: 1280,
    height: 720,
    backgroundColor: '#18212f',
    // Smooth painted backgrounds when the canvas is downscaled to fit phones and tablets.
    pixelArt: false,
    dom: { createContainer: true },
    scene: [Start, Game],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        fullscreenTarget: document.getElementById('game-container')
    }
};

new Phaser.Game(config);
