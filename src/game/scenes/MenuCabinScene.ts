import Phaser from 'phaser';
import { GameBridge, MenuSceneryAction } from '../GameBridge';
import { SaveManager } from '../save/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { CHARACTERS_BY_ID } from '../data/characters';
import { MENU_PETE_QUIPS } from '../data/storyAndQuips';
import { regenerateCharacterTextures } from '../art/CartoonArtist';

interface RippleObj {
  gfx: Phaser.GameObjects.Ellipse;
  rxNorm: number;
  ryNorm: number;
  phase: number;
}

interface FireflyObj {
  gfx: Phaser.GameObjects.Arc;
  glow: Phaser.GameObjects.Arc;
  nx: number;
  ny: number;
  phase: number;
  speed: number;
}

interface LeafObj {
  gfx: Phaser.GameObjects.Ellipse;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

interface DesktopBtn {
  container: Phaser.GameObjects.Container;
  action: MenuSceneryAction;
  rx: number;
  ry: number;
}

export class MenuCabinScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private waterGlint!: Phaser.GameObjects.Ellipse;
  private ripples: RippleObj[] = [];
  private reedSprites: { sprite: Phaser.GameObjects.Image; nx: number; ny: number; phase: number; baseScale: number }[] = [];
  private fireflies: FireflyObj[] = [];
  private leaves: LeafObj[] = [];
  private ducklings: { sprite: Phaser.GameObjects.Sprite; nx: number; ny: number; phase: number; dir: number }[] = [];

  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private quipContainer: Phaser.GameObjects.Container | null = null;
  private peteHopOffset = 0;
  private peteHopTween: Phaser.Tweens.Tween | null = null;
  private animTimer = 0;
  private animFrame = 0;

  private desktopBtns: DesktopBtn[] = [];
  private isCompactLayout = false;
  private useIllustratedPete = true;
  private resolvedCharId = 'quack_norris';

  constructor() {
    super('MenuCabinScene');
  }

  create(): void {
    SoundEngine.setMusicMood('hq');
    this.ripples = [];
    this.reedSprites = [];
    this.fireflies = [];
    this.leaves = [];
    this.ducklings = [];
    this.desktopBtns = [];
    this.quipContainer = null;
    this.peteHopOffset = 0;

    const save = SaveManager.get();
    this.syncCharacterAppearance(save.selectedCharacter, save.equippedCosmetics);

    GameBridge.refreshCosmeticsInPhaser = () => {
      const s = SaveManager.get();
      this.syncCharacterAppearance(s.selectedCharacter, s.equippedCosmetics);
      this.updatePlayerTexture();
    };

    // 1. Illustrated Woodland Pond Backdrop
    if (this.textures.exists('art_home_woodland_hero')) {
      this.bgImage = this.add.image(0, 0, 'art_home_woodland_hero').setOrigin(0.5, 0.5).setDepth(0);
    } else {
      // Emergency procedural fallback (never expected since BootScene preloads art_home_woodland_hero)
      const g = this.add.graphics().setDepth(0);
      g.fillGradientStyle(0x1f2937, 0x1f2937, 0xf97316, 0xfbbf24, 1);
      g.fillRect(-1000, -1000, 4000, 4000);
    }

    // 2. Animated Sunset Shimmer & Pond Ripples
    this.waterGlint = this.add.ellipse(0, 0, 220, 44, 0xfef08a, 0.24).setDepth(2);
    for (let i = 0; i < 6; i++) {
      const ell = this.add.ellipse(0, 0, 36, 12);
      ell.setStrokeStyle(2.2, 0xe0f2fe, 0.55).setDepth(3);
      this.ripples.push({
        gfx: ell,
        rxNorm: 0.22 + (i % 3) * 0.26,
        ryNorm: 0.71 + Math.floor(i / 3) * 0.11,
        phase: i * 1.1,
      });
    }

    // 3. Companion Ducklings Swimming on the Pond
    for (let i = 0; i < 2; i++) {
      const dl = this.add.sprite(0, 0, 'prop_duckling').setDepth(5).setScale(0.9 - i * 0.12);
      this.ducklings.push({
        sprite: dl,
        nx: 0.24 + i * 0.48,
        ny: 0.74 + i * 0.05,
        phase: i * 2.1,
        dir: i === 0 ? 1 : -1,
      });
    }

    // 4. Swaying Shoreline Cattails & Lilypads
    const reedTex = this.textures.exists('art_cattails_lilypad') ? 'art_cattails_lilypad' : 'ss_cattails';
    const reedSpots = [
      { nx: 0.11, ny: 0.79, scale: 0.42 },
      { nx: 0.89, ny: 0.78, scale: 0.44 },
      { nx: 0.2, ny: 0.86, scale: 0.34 },
      { nx: 0.81, ny: 0.86, scale: 0.36 },
    ];
    reedSpots.forEach((spot, idx) => {
      if (!this.textures.exists(reedTex)) return;
      const spr = this.add
        .image(0, 0, reedTex)
        .setOrigin(0.5, 0.96)
        .setDepth(8);
      if (idx % 2 === 1) spr.setFlipX(true);
      this.reedSprites.push({
        sprite: spr,
        nx: spot.nx,
        ny: spot.ny,
        phase: idx * 1.3,
        baseScale: spot.scale,
      });
    });

    // 5. Player Duck Hero (Pete or selected character + cosmetics/skins)
    this.playerShadow = this.add.ellipse(0, 0, 82, 22, 0x140d07, 0.34).setDepth(10);
    const initialTex = this.getIdleTexture(0);
    this.playerSprite = this.add
      .sprite(0, 0, initialTex)
      .setOrigin(0.5, 0.88)
      .setDepth(11)
      .setInteractive({ useHandCursor: true });

    this.playerSprite.on('pointerdown', () => {
      this.onPeteTapped();
    });

    // 6. Drifting Sunset Fireflies & Leaves
    for (let i = 0; i < 16; i++) {
      const glow = this.add.circle(0, 0, 10, 0xfef08a, 0.18).setDepth(14);
      const core = this.add.circle(0, 0, 3.2, 0xfde047, 0.92).setDepth(15);
      this.fireflies.push({
        gfx: core,
        glow,
        nx: 0.08 + ((i * 19) % 84) / 100,
        ny: 0.22 + ((i * 23) % 58) / 100,
        phase: i * 0.85,
        speed: 0.8 + (i % 4) * 0.35,
      });
    }

    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    for (let i = 0; i < 8; i++) {
      const leafCol = i % 2 === 0 ? 0xf59e0b : 0x84cc16;
      const leaf = this.add.ellipse((i / 8) * w, (i * 80) % h, 10, 5, leafCol, 0.78).setDepth(14);
      leaf.setStrokeStyle(1.4, 0x140d07, 0.7);
      this.leaves.push({
        gfx: leaf,
        x: leaf.x,
        y: leaf.y,
        vx: 18 + (i % 3) * 10,
        vy: 14 + (i % 4) * 6,
        phase: i * 1.2,
      });
    }

    // 7. Desktop Wooden Navigation Signposts (hidden automatically on compact/mobile viewports)
    this.createDesktopSigns();

    GameBridge.panMenuCameraTo = () => {
      // Woodland vista remains centered cleanly across desktop & mobile
    };

    this.layoutScene();
    this.scale.on('resize', this.layoutScene, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layoutScene, this);
    });
  }

  private syncCharacterAppearance(
    selectedCharId: string,
    equipped: { hat: string | null; glasses: string | null; outfit: string | null; skin?: string | null }
  ): void {
    const char = CHARACTERS_BY_ID[selectedCharId] ?? CHARACTERS_BY_ID['quack_norris'];
    this.resolvedCharId = char?.id ?? 'quack_norris';
    regenerateCharacterTextures(this, this.resolvedCharId, equipped);
    const hasCustomLook = Boolean(
      equipped?.skin || equipped?.hat || equipped?.outfit || (equipped?.glasses && equipped.glasses !== 'glasses_aviator')
    );
    this.useIllustratedPete =
      this.resolvedCharId === 'quack_norris' && !hasCustomLook && this.textures.exists('art_pete_idle_0');
  }

  private getIdleTexture(frameIdx: number): string {
    const heroKey = `pink_hero_idle_${frameIdx % 2}`;
    if (this.textures.exists(heroKey)) return heroKey;
    if (this.useIllustratedPete) {
      const idx = frameIdx % 4;
      const key = `art_pete_idle_${idx}`;
      if (this.textures.exists(key)) return key;
    }
    const poseKey = `ss_char_${this.resolvedCharId}_idle_${frameIdx % 2}`;
    if (this.textures.exists(poseKey)) return poseKey;
    return `char_${this.resolvedCharId}_0`;
  }

  private updatePlayerTexture(): void {
    if (!this.playerSprite || !this.playerSprite.active) return;
    this.playerSprite.setTexture(this.getIdleTexture(this.animFrame));
  }

  private createDesktopSigns(): void {
    const specs: Array<{ action: MenuSceneryAction; label: string; color: number; rx: number; ry: number; primary?: boolean }> = [
      { action: 'play', label: 'PLAY NOW!', color: 0xff7e1a, rx: 0.5, ry: 0.85, primary: true },
      { action: 'world_map', label: 'WORLD MAP', color: 0xfef08a, rx: 0.18, ry: 0.85 },
      { action: 'modes', label: 'GAME MODES', color: 0x7dd3fc, rx: 0.33, ry: 0.85 },
      { action: 'hq_main', label: 'DUCK HQ', color: 0x86efac, rx: 0.67, ry: 0.85 },
      { action: 'boss_gallery', label: 'BOSSES', color: 0xf9a8d4, rx: 0.81, ry: 0.85 },
      { action: 'settings', label: 'SETTINGS', color: 0xcbd5e1, rx: 0.92, ry: 0.1 },
    ];

    specs.forEach((sp) => {
      const w = sp.primary ? 228 : sp.action === 'settings' ? 124 : 152;
      const h = sp.primary ? 64 : 50;
      const bg = this.add.rectangle(0, 0, w, h, sp.color, 1).setStrokeStyle(4, 0x140d07, 1);
      const inner = this.add.rectangle(0, -3, w - 10, h - 12, 0xffffff, 0.18);
      const txt = this.add
        .text(0, 0, sp.label, {
          fontFamily: '"Bangers", Impact, sans-serif',
          fontSize: sp.primary ? '30px' : '19px',
          color: '#140d07',
          letterSpacing: 1.5,
        })
        .setOrigin(0.5);

      const container = this.add.container(0, 0, [bg, inner, txt]).setDepth(25);
      if (sp.primary) {
        txt.setY(-9);
        const credit = this.add.text(0, 17, 'Created By A.M', {
          fontFamily: 'Arial, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#140d07',
        }).setOrigin(0.5);
        container.add(credit);
      }
      container.setSize(w, h);
      container.setInteractive({ useHandCursor: true });
      container.on('pointerover', () => {
        this.tweens.add({ targets: container, scaleX: 1.06, scaleY: 1.06, duration: 100 });
      });
      container.on('pointerout', () => {
        this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 });
      });
      container.on('pointerdown', () => {
        SoundEngine.unlock();
        SoundEngine.playUiClick();
        if (sp.action === 'play') SoundEngine.playQuack(1.1);
        GameBridge.onMenuAction(sp.action);
      });

      this.desktopBtns.push({ container, action: sp.action, rx: sp.rx, ry: sp.ry });
    });
  }

  private onPeteTapped(): void {
    SoundEngine.unlock();
    SoundEngine.playQuack(0.95 + Math.random() * 0.28);

    if (this.peteHopTween) {
      this.peteHopTween.stop();
    }
    const hopState = { y: 0 };
    this.peteHopTween = this.tweens.add({
      targets: hopState,
      y: -34,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        this.peteHopOffset = hopState.y;
      },
      onComplete: () => {
        this.peteHopOffset = 0;
      },
    });

    // Little splash/feather pop
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const dot = this.add
        .circle(this.playerSprite.x, this.playerSprite.y - 36, 4.5, i % 2 === 0 ? 0xffffff : 0xfef08a, 0.95)
        .setDepth(16);
      this.tweens.add({
        targets: dot,
        x: dot.x + Math.cos(ang) * 42,
        y: dot.y + Math.sin(ang) * 30 - 12,
        alpha: 0,
        duration: 420,
        onComplete: () => dot.destroy(),
      });
    }

    // Comic Quip Speech Bubble
    if (this.quipContainer) {
      this.quipContainer.destroy();
      this.quipContainer = null;
    }
    const line = MENU_PETE_QUIPS[Math.floor(Math.random() * MENU_PETE_QUIPS.length)] || 'QUACK!';
    const w = this.scale.width;
    const maxW = Math.min(270, w * 0.72);
    const label = this.add
      .text(0, 0, line, {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#140d07',
        align: 'center',
        wordWrap: { width: maxW - 24 },
      })
      .setOrigin(0.5);

    const bw = Math.max(120, Math.min(maxW, label.width + 26));
    const bh = Math.max(36, label.height + 18);
    const bubbleBg = this.add.rectangle(0, 0, bw, bh, 0xfef9c3, 0.98).setStrokeStyle(3, 0x140d07, 1);
    const tail = this.add.triangle(0, bh * 0.5 + 6, -8, 0, 8, 0, 0, 11, 0xfef9c3, 1);
    tail.setStrokeStyle(2.5, 0x140d07, 1);

    const bx = Phaser.Math.Clamp(this.playerSprite.x, bw * 0.5 + 12, w - bw * 0.5 - 12);
    const by = Math.max(76, this.playerSprite.y - 128);
    this.quipContainer = this.add.container(bx, by, [tail, bubbleBg, label]).setDepth(30).setScale(0.7);
    this.tweens.add({
      targets: this.quipContainer,
      scaleX: 1,
      scaleY: 1,
      duration: 140,
      ease: 'Back.easeOut',
    });
    this.time.delayedCall(2300, () => {
      if (this.quipContainer && this.quipContainer.active) {
        const target = this.quipContainer;
        this.quipContainer = null;
        this.tweens.add({
          targets: target,
          alpha: 0,
          duration: 240,
          onComplete: () => target.destroy(),
        });
      }
    });
  }

  private layoutScene(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    const isPortrait = h > w;
    this.isCompactLayout = w < 960 || h < 620;

    // 1. Scale Woodland Illustration cleanly across Portrait & Landscape
    if (this.bgImage && this.bgImage.active) {
      const tex = this.textures.get('art_home_woodland_hero').getSourceImage() as HTMLImageElement;
      const texW = tex?.width || 1376;
      const texH = tex?.height || 768;
      const coverScale = Math.max(w / texW, h / texH);
      this.bgImage.setScale(coverScale);
      this.bgImage.setPosition(w * 0.5, h * 0.5);
    }

    // 2. Water Glint & Pond Ripples
    if (this.waterGlint) {
      this.waterGlint.setPosition(w * 0.5, h * (isPortrait ? 0.72 : 0.76));
      this.waterGlint.setSize(Math.min(280, w * 0.42), isPortrait ? 34 : 44);
    }

    // 3. Cattails & Reeds
    this.reedSprites.forEach((r) => {
      const scaleFactor = Math.min(w, h) / 720;
      r.sprite.setPosition(w * r.nx, h * r.ny);
      r.sprite.setScale(r.baseScale * Math.max(0.68, Math.min(1.25, scaleFactor)));
    });

    // 4. Pete / Selected Character (placed right above bottom menu zone so portrait & landscape frame him cleanly!)
    const peteY = h * (isPortrait ? 0.70 : this.isCompactLayout ? 0.70 : 0.74);
    const peteX = w * 0.5;
    if (this.playerShadow) {
      this.playerShadow.setPosition(peteX, peteY);
    }
    if (this.playerSprite) {
      const targetH = Math.max(104, Math.min(168, h * (isPortrait ? 0.19 : 0.23)));
      const texH = this.playerSprite.height || 128;
      this.playerSprite.setScale(targetH / texH);
      this.playerSprite.setPosition(peteX, peteY + this.peteHopOffset);
    }

    // 5. Desktop Signposts visibility & placement
    this.desktopBtns.forEach((btn) => {
      btn.container.setVisible(!this.isCompactLayout);
      btn.container.setPosition(w * btn.rx, h * btn.ry);
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    const t = _time * 0.001;
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    const isPortrait = h > w;

    // Animate Pete idle frames & subtle breathing
    this.animTimer += dt;
    if (this.animTimer >= 0.17) {
      this.animTimer = 0;
      this.animFrame = (this.animFrame + 1) % 4;
      this.updatePlayerTexture();
    }
    if (this.playerSprite && this.playerSprite.active) {
      const basePeteY = h * (isPortrait ? 0.70 : this.isCompactLayout ? 0.70 : 0.74);
      this.playerSprite.setY(basePeteY + this.peteHopOffset);
    }

    // Shimmering pond glint
    if (this.waterGlint) {
      this.waterGlint.setAlpha(0.18 + Math.sin(t * 2.2) * 0.08);
      this.waterGlint.setScale(1 + Math.sin(t * 1.5) * 0.08, 1);
    }

    // Expanding water ripples
    this.ripples.forEach((r) => {
      const p = (t * 0.45 + r.phase) % 1;
      r.gfx.setPosition(w * r.rxNorm, h * r.ryNorm);
      r.gfx.setScale(0.65 + p * 1.45, 0.65 + p * 1.15);
      r.gfx.setAlpha((1 - p) * 0.55);
    });

    // Companion ducklings paddling gently
    this.ducklings.forEach((d) => {
      const patrol = Math.sin(t * 0.35 + d.phase);
      const x = w * d.nx + patrol * Math.min(60, w * 0.08);
      const y = h * d.ny + Math.sin(t * 2.4 + d.phase) * 3.5;
      d.sprite.setPosition(x, y);
      d.sprite.setFlipX(Math.cos(t * 0.35 + d.phase) < 0);
    });

    // Gentle wind sway on shoreline reeds & cattails
    this.reedSprites.forEach((r) => {
      r.sprite.setRotation(Math.sin(t * 1.5 + r.phase) * 0.055);
    });

    // Floating golden fireflies
    this.fireflies.forEach((f) => {
      const fx = w * f.nx + Math.sin(t * f.speed + f.phase) * 22;
      const fy = h * f.ny + Math.cos(t * f.speed * 0.8 + f.phase) * 14;
      const pulse = 0.45 + Math.sin(t * 3.4 + f.phase) * 0.4;
      f.gfx.setPosition(fx, fy).setAlpha(pulse);
      f.glow.setPosition(fx, fy).setAlpha(pulse * 0.35);
    });

    // Drifting woodland leaves
    this.leaves.forEach((lf) => {
      lf.x += (lf.vx + Math.sin(t * 1.6 + lf.phase) * 14) * dt;
      lf.y += lf.vy * dt;
      if (lf.x > w + 24) lf.x = -24;
      if (lf.y > h + 24) {
        lf.y = -20;
        lf.x = Math.random() * w;
      }
      lf.gfx.setPosition(lf.x, lf.y).setRotation(Math.sin(t * 2 + lf.phase) * 0.7);
    });
  }
}
