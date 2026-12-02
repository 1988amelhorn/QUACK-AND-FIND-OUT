import Phaser from 'phaser';
import { GameBridge, MenuSceneryAction } from '../GameBridge';
import { SaveManager } from '../save/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { CHARACTERS_BY_ID } from '../data/characters';
import { regenerateCharacterTextures } from '../art/CartoonArtist';

interface SceneHotspot {
  action: MenuSceneryAction;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color: number;
}

export class MenuCabinScene extends Phaser.Scene {
  private quackSprite!: Phaser.GameObjects.Sprite;
  private gooseSprite!: Phaser.GameObjects.Container;
  private swimmingDucks: Phaser.GameObjects.Sprite[] = [];
  private peekingRaccoons: { sprite: Phaser.GameObjects.Sprite; baseY: number; phase: number }[] = [];
  private fireflies: { gfx: Phaser.GameObjects.Arc; bx: number; by: number; phase: number }[] = [];
  private ripples: Phaser.GameObjects.Ellipse[] = [];
  private wantedPoster!: Phaser.GameObjects.Container;
  private radioNotesTimer = 0;
  private radioPos = { x: 470, y: 318 };
  private hotspots: SceneHotspot[] = [];
  private camTargetX = 640;
  private camTargetY = 360;
  private baseW = 1280;
  private baseH = 720;
  private desktopUiItems: Phaser.GameObjects.GameObject[] = [];
  private isCompactLayout = false;

  constructor() {
    super('MenuCabinScene');
  }

  create(): void {
    SoundEngine.setMusicMood('hq');
    this.hotspots = [];
    this.swimmingDucks = [];
    this.peekingRaccoons = [];
    this.fireflies = [];
    this.ripples = [];
    this.desktopUiItems = [];

    const cam = this.cameras.main;
    const save = SaveManager.get();
    regenerateCharacterTextures(this, save.selectedCharacter, save.equippedCosmetics);
    GameBridge.refreshCosmeticsInPhaser = () => {
      const s = SaveManager.get();
      regenerateCharacterTextures(this, s.selectedCharacter, s.equippedCosmetics);
      if (this.quackSprite && this.quackSprite.active) {
        this.quackSprite.setTexture(`char_${s.selectedCharacter}_0`);
      }
    };

    this.drawSunsetBackdrop();
    this.drawPondAndRipples();
    this.drawCabinAndYard();
    this.createAnimatedActors();
    this.createSceneryButtons();

    this.updateCameraScale();
    this.scale.on('resize', this.updateCameraScale, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.updateCameraScale, this);
    });

    GameBridge.panMenuCameraTo = (action) => {
      if (this.isCompactLayout) return;
      if (action === 'center') {
        this.camTargetX = 640;
        this.camTargetY = 360;
        return;
      }
      const spot = this.hotspots.find((h) => h.action === action);
      if (spot) {
        this.camTargetX = Phaser.Math.Clamp(spot.x, 540, 740);
        this.camTargetY = Phaser.Math.Clamp(spot.y, 310, 410);
      }
    };

    cam.centerOn(this.camTargetX, this.camTargetY);
  }

  private updateCameraScale(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.isCompactLayout = w < 960 || h < 620;

    // On mobile / compact screens, hide wide-spread Phaser world buttons and let MobileMainMenu handle navigation cleanly without cutoff.
    this.desktopUiItems.forEach((item) => {
      if ('setVisible' in item && typeof item.setVisible === 'function') {
        item.setVisible(!this.isCompactLayout);
      }
    });

    if (this.isCompactLayout) {
      const isPortrait = h > w;
      if (isPortrait) {
        // Dedicated portrait framing: cleanly shows cabin, Pete, interactive wooden map board, and pond shoreline without cropping
        const fitZoom = Math.max(0.42, Math.min(w / 620, h / 800));
        this.cameras.main.setZoom(fitZoom);
        this.camTargetX = 430;
        this.camTargetY = 395;
      } else {
        const coverZoom = Math.max(w / 920, h / 650);
        this.cameras.main.setZoom(Math.min(1.05, coverZoom));
        this.camTargetX = 500;
        this.camTargetY = 385;
      }
    } else {
      // Fit entire 1280x720 desktop cabin scene so zero signs or title ever clip
      const fitZoom = Math.min(w / this.baseW, h / this.baseH);
      this.cameras.main.setZoom(Math.max(0.6, fitZoom));
      this.camTargetX = 640;
      this.camTargetY = 360;
    }
  }

  private drawSunsetBackdrop(): void {
    const g = this.add.graphics();
    // Warm golden-orange sunset sky extended generously for tall portrait & wide desktop aspect ratios
    g.fillGradientStyle(0x2a183b, 0x2a183b, 0xf97316, 0xfbbf24, 1);
    g.fillRect(-800, -900, 3000, 1280);

    // Big cartoon sun
    g.fillStyle(0xfef08a, 0.95);
    g.fillCircle(860, 215, 76);
    g.lineStyle(4, 0x1a1109, 1);
    g.strokeCircle(860, 215, 76);

    // Distant pine hills silhouette
    g.fillStyle(0x2d4a2b, 1);
    g.beginPath();
    g.moveTo(-800, 340);
    g.lineTo(140, 255);
    g.lineTo(310, 310);
    g.lineTo(520, 235);
    g.lineTo(740, 305);
    g.lineTo(980, 240);
    g.lineTo(1280, 290);
    g.lineTo(2200, 340);
    g.closePath();
    g.fillPath();
    g.lineStyle(3.5, 0x1a1109, 1);
    g.strokePath();

    // Yard grass shore extended generously for portrait screens
    g.fillStyle(0x5a9e33, 1);
    g.fillRect(-800, 320, 3000, 1400);
    g.lineStyle(4, 0x1a1109, 1);
    g.lineBetween(-800, 320, 2200, 320);
  }

  private drawPondAndRipples(): void {
    const g = this.add.graphics();
    // Pond water curving across right & lower-center
    g.fillStyle(0x279ec2, 1);
    g.fillEllipse(980, 505, 740, 310);
    g.lineStyle(4, 0x1a1109, 1);
    g.strokeEllipse(980, 505, 740, 310);

    // Sun reflection on pond
    g.fillStyle(0xfef08a, 0.35);
    g.fillEllipse(890, 460, 180, 46);
    g.fillEllipse(910, 500, 120, 28);

    // Lily pads
    const pads = [
      { x: 760, y: 495 },
      { x: 1090, y: 550 },
      { x: 960, y: 420 },
    ];
    pads.forEach((p) => {
      g.fillStyle(0x3f8f29, 1);
      g.fillEllipse(p.x, p.y, 44, 24);
      g.lineStyle(2.5, 0x1a1109, 1);
      g.strokeEllipse(p.x, p.y, 44, 24);
    });

    for (let i = 0; i < 4; i++) {
      const r = this.add.ellipse(820 + i * 95, 470 + (i % 2) * 55, 34, 14);
      r.setStrokeStyle(2, 0xe0f2fe, 0.7);
      this.ripples.push(r);
    }
  }

  private drawCabinAndYard(): void {
    const g = this.add.graphics();

    // Wooden pond cabin (left-center)
    g.fillStyle(0x7c4a21, 1);
    g.fillRect(150, 195, 290, 190);
    g.lineStyle(4, 0x1a1109, 1);
    g.strokeRect(150, 195, 290, 190);

    // Horizontal log lines
    g.lineStyle(2.5, 0x452710, 1);
    for (let y = 225; y < 380; y += 26) {
      g.lineBetween(152, y, 438, y);
    }

    // Cabin roof
    g.fillStyle(0x522e12, 1);
    g.fillTriangle(125, 205, 295, 110, 465, 205);
    g.lineStyle(4, 0x1a1109, 1);
    g.strokeTriangle(125, 205, 295, 110, 465, 205);

    // Warm lit window
    g.fillStyle(0xfef08a, 1);
    g.fillRect(205, 245, 58, 52);
    g.strokeRect(205, 245, 58, 52);
    g.lineBetween(234, 245, 234, 297);
    g.lineBetween(205, 271, 263, 271);

    // Cabin door & porch
    g.fillStyle(0x452710, 1);
    g.fillRect(310, 250, 72, 132);
    g.strokeRect(310, 250, 72, 132);

    // Porch deck
    g.fillStyle(0x9a5f2d, 1);
    g.fillRect(130, 380, 355, 26);
    g.strokeRect(130, 380, 355, 26);

    // Radio on porch playing music
    g.fillStyle(0xdc2626, 1);
    g.fillRect(448, 344, 42, 32);
    g.strokeRect(448, 344, 42, 32);
    g.fillStyle(0x1f2937, 1);
    g.fillCircle(460, 360, 8);
    g.fillCircle(478, 360, 8);
    this.radioPos = { x: 468, y: 336 };

    // Weapons Shed (far left)
    g.fillStyle(0x64748b, 1);
    g.fillRect(24, 385, 135, 140);
    g.strokeRect(24, 385, 135, 140);
    g.fillStyle(0x334155, 1);
    g.fillTriangle(14, 390, 92, 338, 170, 390);
    g.strokeTriangle(14, 390, 92, 338, 170, 390);

    // Wardrobe / Outfit locker
    g.fillStyle(0x854d0e, 1);
    g.fillRect(40, 548, 118, 132);
    g.strokeRect(40, 548, 118, 132);
    g.lineBetween(99, 548, 99, 680);

    // Detailed Interactive World Map Board (NO red X! Illustrated 4-stage trail + compass rose)
    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(496, 444, 174, 102, 8);
    g.lineStyle(4, 0x1a1109, 1);
    g.strokeRoundedRect(496, 444, 174, 102, 8);
    // Legs
    g.fillStyle(0x522e12, 1);
    g.fillRect(512, 544, 12, 16);
    g.fillRect(642, 544, 12, 16);
    // Illustrated Parchment Map inside board
    g.fillStyle(0xf5e6c4, 1);
    g.fillRect(508, 454, 150, 80);
    g.lineStyle(2.5, 0x1a1109, 1);
    g.strokeRect(508, 454, 150, 80);
    // Mini terrain: green backyard, cyan lake, pink smoothie zone, golden bread kingdom
    g.fillStyle(0x86efac, 0.75);
    g.fillEllipse(534, 512, 42, 26);
    g.fillStyle(0x7dd3fc, 0.85);
    g.fillEllipse(565, 480, 36, 22);
    g.fillStyle(0xf9a8d4, 0.8);
    g.fillEllipse(602, 506, 38, 24);
    g.fillStyle(0xfde047, 0.85);
    g.fillEllipse(636, 476, 36, 24);
    // Winding trail path connecting the 4 boss arenas
    g.lineStyle(2.5, 0x78350f, 1);
    g.beginPath();
    g.moveTo(532, 512);
    g.lineTo(564, 480);
    g.lineTo(602, 506);
    g.lineTo(635, 476);
    g.strokePath();
    // 4 colored campaign node pins
    const mapPins = [
      { x: 532, y: 512, c: 0xef4444 },
      { x: 564, y: 480, c: 0x06b6d4 },
      { x: 602, y: 506, c: 0xec4899 },
      { x: 635, y: 476, c: 0xf59e0b },
    ];
    mapPins.forEach((p) => {
      g.fillStyle(p.c, 1);
      g.fillCircle(p.x, p.y, 5.5);
      g.lineStyle(2, 0x1a1109, 1);
      g.strokeCircle(p.x, p.y, 5.5);
    });
    // Miniature compass rose in top-left corner of map
    g.fillStyle(0x1a1109, 1);
    g.fillCircle(522, 466, 4);
    g.lineStyle(1.8, 0xdc2626, 1);
    g.lineBetween(522, 458, 522, 474);
    g.lineBetween(514, 466, 530, 466);

    // Trophy Cabinet (Achievements)
    g.fillStyle(0x522e12, 1);
    g.fillRect(1085, 225, 145, 140);
    g.strokeRect(1085, 225, 145, 140);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(1130, 278, 14);
    g.fillCircle(1182, 278, 14);
    g.strokeCircle(1130, 278, 14);
    g.strokeCircle(1182, 278, 14);

    // Mechanical Control Panel (Settings)
    g.fillStyle(0x475569, 1);
    g.fillRect(1095, 555, 140, 118);
    g.strokeRect(1095, 555, 140, 118);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(1132, 600, 11);
    g.fillStyle(0x22c55e, 1);
    g.fillCircle(1170, 600, 11);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(1206, 600, 11);

    // Bushes for peeking raccoons
    const bushes = [
      { x: 545, y: 315 },
      { x: 1015, y: 315 },
      { x: 255, y: 650 },
    ];
    bushes.forEach((b) => {
      g.fillStyle(0x166534, 1);
      g.fillCircle(b.x - 20, b.y, 26);
      g.fillCircle(b.x + 20, b.y, 26);
      g.fillCircle(b.x, b.y - 14, 30);
      g.lineStyle(3, 0x1a1109, 1);
      g.strokeCircle(b.x, b.y - 10, 32);
    });

    // Fluttering Wanted Poster on Fence Post (opens Boss Gallery on tap!)
    const postX = 485;
    const postY = 230;
    g.fillStyle(0x522e12, 1);
    g.fillRect(postX - 5, postY, 10, 95);
    g.strokeRect(postX - 5, postY, 10, 95);

    this.wantedPoster = this.add.container(postX, postY + 18);
    const pg = this.add.graphics();
    pg.fillStyle(0xf5e6c4, 1);
    pg.fillRect(-26, 0, 52, 64);
    pg.lineStyle(2.5, 0x1a1109, 1);
    pg.strokeRect(-26, 0, 52, 64);
    pg.fillStyle(0xdc2626, 1);
    pg.fillRect(-20, 6, 40, 10);
    pg.fillStyle(0xff7e1a, 1);
    pg.fillEllipse(0, 38, 18, 10);
    this.wantedPoster.add(pg);
  }

  private createAnimatedActors(): void {
    const charId = SaveManager.get().selectedCharacter;
    const isPete = charId === 'quack_norris';
    const baseScale = (isPete ? 0.44 : 1.35) * (CHARACTERS_BY_ID[charId]?.scale || 1);
    const startKey = isPete
      ? 'art_pete_idle_0'
      : this.textures.exists(`ss_char_${charId}_idle_0`)
        ? `ss_char_${charId}_idle_0`
        : `char_${charId}_0`;
    this.quackSprite = this.add.sprite(335, 445, startKey).setScale(baseScale).setDepth(20);
    this.quackSprite.setInteractive({ useHandCursor: true });
    this.quackSprite.on('pointerdown', () => {
      SoundEngine.unlock();
      SoundEngine.playQuack(1);
      const curChar = SaveManager.get().selectedCharacter;
      const curScale = (curChar === 'quack_norris' ? 0.44 : 1.35) * (CHARACTERS_BY_ID[curChar]?.scale || 1);
      this.tweens.add({
        targets: this.quackSprite,
        scaleY: curScale * 1.14,
        scaleX: curScale * 0.86,
        yoyo: true,
        duration: 120,
      });
    });

    // Swimming background ducks
    for (let i = 0; i < 3; i++) {
      const d = this.add.sprite(840 + i * 110, 465 + i * 38, 'prop_duckling').setScale(1.15).setDepth(5);
      this.swimmingDucks.push(d);
    }

    // Peeking raccoons behind bushes (illustrated sprites!)
    const bushPos = [
      { x: 545, y: 315 },
      { x: 1015, y: 315 },
      { x: 255, y: 650 },
    ];
    bushPos.forEach((bp, i) => {
      const r = this.add
        .sprite(bp.x, bp.y, 'art_raccoon_run_0')
        .setScale(0.42)
        .setFlipX(i === 0)
        .setDepth(3);
      this.peekingRaccoons.push({ sprite: r, baseY: bp.y, phase: i * 2.1 });
    });

    // Suspicious Goose strolling across yard
    this.gooseSprite = this.add.container(-80, 605).setDepth(25);
    const gs = this.add.sprite(0, 0, 'char_canadian_goose_0').setScale(1.05);
    const shades = this.add.graphics();
    shades.fillStyle(0x111827, 1);
    shades.fillRect(-10, -24, 22, 6);
    this.gooseSprite.add([gs, shades]);

    // Fireflies
    for (let i = 0; i < 18; i++) {
      const fx = Phaser.Math.Between(120, 1200);
      const fy = Phaser.Math.Between(260, 640);
      const orb = this.add.circle(fx, fy, Phaser.Math.Between(2, 4), 0xfef08a, 0.85).setDepth(30);
      this.fireflies.push({ gfx: orb, bx: fx, by: fy, phase: Math.random() * Math.PI * 2 });
    }
  }

  private createSceneryButtons(): void {
    // Physical prop tap hitboxes ALWAYS active (even on mobile portrait!) so tapping the wooden map board, cabin, or shed opens them!
    const propHitZones: { action: MenuSceneryAction; x: number; y: number; w: number; h: number }[] = [
      { action: 'world_map', x: 583, y: 495, w: 185, h: 112 },
      { action: 'boss_gallery', x: 485, y: 268, w: 68, h: 86 },
      { action: 'hq_main', x: 295, y: 280, w: 270, h: 190 },
      { action: 'hq_weapons', x: 92, y: 450, w: 140, h: 140 },
      { action: 'hq_characters', x: 98, y: 615, w: 120, h: 132 },
      { action: 'hq_achievements', x: 1158, y: 295, w: 145, h: 140 },
      { action: 'settings', x: 1165, y: 615, w: 140, h: 118 },
    ];
    propHitZones.forEach((pz) => {
      const zone = this.add.zone(pz.x, pz.y, pz.w, pz.h).setDepth(18).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        SoundEngine.unlock();
        SoundEngine.playUiClick();
        GameBridge.onMenuAction(pz.action);
      });
    });

    // Small always-visible wooden plaque label under the map board so mobile players recognize it opens the map
    this.add
      .text(583, 558, 'WORLD MAP', {
        fontFamily: '"Luckiest Guy", cursive',
        fontSize: '15px',
        color: '#fef3c7',
        stroke: '#1a1109',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(22);

    const spots: SceneHotspot[] = [
      { action: 'play', x: 640, y: 365, w: 215, h: 68, label: 'PLAY!', color: 0xf97316 },
      { action: 'world_map', x: 583, y: 495, w: 170, h: 52, label: 'WORLD MAP', color: 0xebb33a },
      { action: 'boss_gallery', x: 865, y: 365, w: 175, h: 54, label: 'BOSS GALLERY', color: 0xec4899 },
      { action: 'modes', x: 775, y: 610, w: 175, h: 54, label: 'GAME MODES', color: 0x38bdf8 },
      { action: 'hq_main', x: 295, y: 210, w: 185, h: 52, label: 'HEADQUARTERS', color: 0x22c55e },
      { action: 'hq_weapons', x: 92, y: 455, w: 146, h: 52, label: 'WEAPONS', color: 0xef4444 },
      { action: 'hq_characters', x: 100, y: 610, w: 152, h: 52, label: 'CHARACTERS', color: 0xa855f7 },
      { action: 'hq_achievements', x: 1158, y: 300, w: 168, h: 52, label: 'ACHIEVEMENTS', color: 0xfacc15 },
      { action: 'settings', x: 1164, y: 615, w: 152, h: 52, label: 'SETTINGS', color: 0x94a3b8 },
    ];
    this.hotspots = spots;

    spots.forEach((spot) => {
      const container = this.add.container(spot.x, spot.y).setDepth(40);
      const bg = this.add.graphics();
      const drawSign = (hover: boolean) => {
        bg.clear();
        // Drop ink shadow
        bg.fillStyle(0x1a1109, 1);
        bg.fillRoundedRect(-spot.w / 2 + 4, -spot.h / 2 + 4, spot.w, spot.h, 10);
        // Wood / painted sign
        bg.fillStyle(hover ? 0xfef08a : spot.color, 1);
        bg.fillRoundedRect(-spot.w / 2, -spot.h / 2, spot.w, spot.h, 10);
        bg.lineStyle(3.5, 0x1a1109, 1);
        bg.strokeRoundedRect(-spot.w / 2, -spot.h / 2, spot.w, spot.h, 10);
      };
      drawSign(false);

      const txt = this.add
        .text(0, 1, spot.label, {
          fontFamily: '"Luckiest Guy", cursive',
          fontSize: spot.action === 'play' ? '32px' : '21px',
          color: '#1a1109',
          stroke: '#fff7ed',
          strokeThickness: 4,
        })
        .setOrigin(0.5);

      container.add([bg, txt]);
      container.setSize(spot.w, spot.h);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerover', () => {
        drawSign(true);
        container.setScale(1.06);
        GameBridge.panMenuCameraTo(spot.action);
      });
      container.on('pointerout', () => {
        drawSign(false);
        container.setScale(1);
        GameBridge.panMenuCameraTo('center');
      });
      container.on('pointerdown', () => {
        SoundEngine.unlock();
        SoundEngine.playUiClick();
        if (spot.action === 'play') SoundEngine.playQuack(1.1);
        GameBridge.onMenuAction(spot.action);
      });
      this.desktopUiItems.push(container);
    });

    // Comic Book Logo Banner at top-center
    const titleBox = this.add.container(640, 88).setDepth(45);
    this.desktopUiItems.push(titleBox);
    const titleBg = this.add.graphics();
    titleBg.fillStyle(0x1a1109, 1);
    titleBg.fillRoundedRect(-310, -48, 628, 96, 14);
    titleBg.fillStyle(0xfef3c7, 1);
    titleBg.fillRoundedRect(-316, -54, 628, 96, 14);
    titleBg.lineStyle(5, 0x1a1109, 1);
    titleBg.strokeRoundedRect(-316, -54, 628, 96, 14);

    const mainTitle = this.add
      .text(0, -14, 'DUCK AROUND & FIND OUT', {
        fontFamily: '"Luckiest Guy", cursive',
        fontSize: '46px',
        color: '#ff7e1a',
        stroke: '#1a1109',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, 24, 'BACKWOODS CARTOON MAYHEM  •  PETE THE WHITE PEKIN DUCK VS. THE TRASH SYNDICATE', {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#452710',
      })
      .setOrigin(0.5);

    titleBox.add([titleBg, mainTitle, sub]);
  }

  update(time: number, delta: number): void {
    const cam = this.cameras.main;
    cam.scrollX = Phaser.Math.Linear(cam.scrollX, this.camTargetX - cam.width / 2, 0.08);
    cam.scrollY = Phaser.Math.Linear(cam.scrollY, this.camTargetY - cam.height / 2, 0.08);

    // Animate selected duck idle waddle
    const charId = SaveManager.get().selectedCharacter;
    const isPete = charId === 'quack_norris';
    const desiredScale = (isPete ? 0.44 : 1.35) * (CHARACTERS_BY_ID[charId]?.scale || 1);
    const f4 = Math.floor(time / 220) % 4;
    const f2 = Math.floor(time / 280) % 2;
    const key = isPete
      ? `art_pete_idle_${f4}`
      : this.textures.exists(`ss_char_${charId}_idle_${f2}`)
        ? `ss_char_${charId}_idle_${f2}`
        : `char_${charId}_${f4}`;
    if (this.textures.exists(key) && this.quackSprite.texture.key !== key) {
      this.quackSprite.setTexture(key);
    }
    if (!this.tweens.isTweening(this.quackSprite) && Math.abs(this.quackSprite.scaleX - desiredScale) > 0.02) {
      this.quackSprite.setScale(desiredScale);
    }

    // Swimming ducks
    this.swimmingDucks.forEach((d, idx) => {
      d.x += Math.sin(time * 0.001 + idx * 2) * 0.35;
      d.y += Math.cos(time * 0.002 + idx) * 0.15;
      d.flipX = Math.sin(time * 0.001 + idx * 2) < 0;
    });

    // Peeking raccoons
    this.peekingRaccoons.forEach((pr) => {
      const peek = Math.max(0, Math.sin(time * 0.0014 + pr.phase));
      pr.sprite.y = pr.baseY - peek * 26;
    });

    // Wanted poster flutter
    this.wantedPoster.rotation = Math.sin(time * 0.004) * 0.08;

    // Suspicious Goose walking slowly across screen
    this.gooseSprite.x += (delta / 1000) * 58;
    this.gooseSprite.y = 605 + Math.sin(time * 0.009) * 3;
    if (this.gooseSprite.x > 1380) this.gooseSprite.x = -90;

    // Pond ripples
    this.ripples.forEach((r, idx) => {
      const s = 0.8 + ((time * 0.0005 + idx * 0.25) % 1) * 1.4;
      r.setScale(s);
      r.setAlpha(Math.max(0, 1 - (s - 0.8) / 1.4));
    });

    // Fireflies
    this.fireflies.forEach((fObj) => {
      fObj.gfx.x = fObj.bx + Math.sin(time * 0.0018 + fObj.phase) * 24;
      fObj.gfx.y = fObj.by + Math.cos(time * 0.0015 + fObj.phase) * 16;
      fObj.gfx.setAlpha(0.35 + 0.6 * Math.abs(Math.sin(time * 0.003 + fObj.phase)));
    });

    // Floating musical notes from porch radio
    this.radioNotesTimer += delta;
    if (this.radioNotesTimer > 950) {
      this.radioNotesTimer = 0;
      const note = this.add
        .text(this.radioPos.x, this.radioPos.y, Math.random() > 0.5 ? '♪' : '♫', {
          fontSize: '20px',
          color: '#fef08a',
          stroke: '#1a1109',
          strokeThickness: 3,
        })
        .setDepth(32);
      this.tweens.add({
        targets: note,
        y: note.y - 46,
        x: note.x + Phaser.Math.Between(-18, 18),
        alpha: 0,
        duration: 1100,
        onComplete: () => note.destroy(),
      });
    }
  }
}
