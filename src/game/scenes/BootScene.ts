import Phaser from 'phaser';
import { generateAllPhaserTextures } from '../art/CartoonArtist';
import { GameBridge } from '../GameBridge';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    this.load.on('progress', (val: number) => {
      GameBridge.onBootProgress(val * 0.35);
    });
    this.load.image('boss_face_the_legend', '/assets/bosses/face_the_legend.png');
    this.load.image('boss_face_diane', '/assets/bosses/face_diane.png');
    this.load.image('boss_face_throat_goat_josh', '/assets/bosses/face_throat_goat_josh.png');
    this.load.image('boss_face_sandwich_supreme', '/assets/bosses/face_sandwich_supreme.png');
    this.load.image('boss_part_sandwich_bread_top', '/assets/bosses/part_sandwich_bread_top.png');
  }

  create(): void {
    generateAllPhaserTextures(this, (pct) => {
      GameBridge.onBootProgress(0.35 + pct * 0.65);
    });
    GameBridge.onBootComplete();
    this.scene.start('MenuCabinScene');
  }
}
