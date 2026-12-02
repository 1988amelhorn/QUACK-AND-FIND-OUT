import Phaser from 'phaser';

export type FeaturedBossStyle = 'the_legend' | 'diane' | 'throat_goat_josh' | 'sandwich_supreme';

export function isFeaturedBossStyle(style?: string): style is FeaturedBossStyle {
  return (
    style === 'the_legend' ||
    style === 'diane' ||
    style === 'throat_goat_josh' ||
    style === 'sandwich_supreme'
  );
}

export interface FeaturedBossRig {
  style: FeaturedBossStyle;
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  sprite: Phaser.GameObjects.Sprite;
  stunStars: Phaser.GameObjects.Container;
  gulpGfx?: Phaser.GameObjects.Graphics;
  flashTimer: number;
  jumpArc: number;
  baseScale: number;
}

const BOSS_TEX_MAP: Record<
  FeaturedBossStyle,
  { idle: string; walk: string; attack: string; stun: string; targetHeight: number }
> = {
  the_legend: {
    idle: 'art_boss_legend_idle',
    walk: 'art_boss_legend_walk',
    attack: 'art_boss_legend_attack',
    stun: 'art_boss_legend_stun',
    targetHeight: 190,
  },
  diane: {
    idle: 'art_boss_diane_idle',
    walk: 'art_boss_diane_walk',
    attack: 'art_boss_diane_attack',
    stun: 'art_boss_diane_stun',
    targetHeight: 185,
  },
  throat_goat_josh: {
    idle: 'art_boss_josh_idle',
    walk: 'art_boss_josh_walk',
    attack: 'art_boss_josh_gulp',
    stun: 'art_boss_josh_stun',
    targetHeight: 195,
  },
  sandwich_supreme: {
    idle: 'art_boss_sandwich_idle',
    walk: 'art_boss_sandwich_walk',
    attack: 'art_boss_sandwich_attack',
    stun: 'art_boss_sandwich_stun',
    targetHeight: 215,
  },
};

export function createFeaturedBossRig(
  scene: Phaser.Scene,
  style: FeaturedBossStyle,
  x: number,
  y: number
): FeaturedBossRig {
  const cfg = BOSS_TEX_MAP[style];
  const container = scene.add.container(x, y).setDepth(52);
  const shadow = scene.add.ellipse(0, 44, 128, 30, 0x140d07, 0.38);
  container.add(shadow);

  const sprite = scene.add.sprite(0, 44, cfg.idle).setOrigin(0.5, 1);
  const rawH = Math.max(100, sprite.height || 300);
  const baseScale = cfg.targetHeight / rawH;
  sprite.setScale(baseScale);
  container.add(sprite);

  let gulpGfx: Phaser.GameObjects.Graphics | undefined;
  if (style === 'throat_goat_josh') {
    gulpGfx = scene.add.graphics();
    container.add(gulpGfx);
  }

  const stunStars = scene.add.container(0, -cfg.targetHeight + 36).setVisible(false);
  for (let i = 0; i < 3; i++) {
    const star = scene.add
      .star(Math.cos((i / 3) * Math.PI * 2) * 32, 0, 5, 5, 11, 0xfacc15)
      .setStrokeStyle(2.5, 0x140d07);
    stunStars.add(star);
  }
  container.add(stunStars);

  return {
    style,
    container,
    shadow,
    sprite,
    stunStars,
    gulpGfx,
    flashTimer: 0,
    jumpArc: 0,
    baseScale,
  };
}

export function triggerBossRigFlash(rig: FeaturedBossRig): void {
  rig.flashTimer = 90;
  if (rig.sprite.active) {
    rig.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  }
}

export interface BossRigAnimInput {
  x: number;
  y: number;
  vx: number;
  vy: number;
  playerX: number;
  playerY: number;
  pose: 'walk' | 'attack' | 'stunned' | 'special' | 'defeat';
  actionState: string;
  phase: number;
  isSwallowing: boolean;
  jumpHeight: number;
  timeSec: number;
  dt: number;
  fixedDepth?: number;
}

export function updateFeaturedBossRig(rig: FeaturedBossRig, input: BossRigAnimInput): void {
  rig.container.setPosition(input.x, input.y);
  rig.container.setDepth(input.fixedDepth ?? 52);

  if (rig.flashTimer > 0) {
    rig.flashTimer -= input.dt * 1000;
    if (rig.flashTimer <= 0 && rig.sprite.active) {
      rig.sprite.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    }
  }

  const cfg = BOSS_TEX_MAP[rig.style];
  const facingRight = input.playerX >= input.x;
  rig.sprite.setFlipX(!facingRight);

  const moving = Math.hypot(input.vx, input.vy) > 18;
  let tex = cfg.idle;
  if (input.pose === 'stunned' || input.pose === 'defeat') {
    tex = cfg.stun;
  } else if (input.pose === 'attack' || input.pose === 'special') {
    tex = cfg.attack;
  } else if (moving) {
    tex = Math.floor(input.timeSec * 6) % 2 === 0 ? cfg.walk : cfg.idle;
  }

  if (rig.sprite.texture.key !== tex) {
    rig.sprite.setTexture(tex);
  }

  // Dynamic arcade squash/stretch & bounce
  const bob = moving ? Math.abs(Math.sin(input.timeSec * 10)) * 6 : Math.sin(input.timeSec * 3.5) * 2.5;
  const stretchY = input.jumpHeight > 6 ? 1.07 : input.pose === 'attack' ? 0.96 : 1 + Math.sin(input.timeSec * 6) * 0.02;
  const stretchX = 2 - stretchY;
  rig.sprite.setPosition(0, 44 - input.jumpHeight - bob);
  rig.sprite.setScale(rig.baseScale * stretchX, rig.baseScale * stretchY);
  rig.shadow.setScale(Math.max(0.55, 1 - input.jumpHeight / 220), 1);

  if (input.pose === 'stunned') {
    rig.stunStars.setVisible(true).setRotation(input.timeSec * 5);
  } else {
    rig.stunStars.setVisible(false);
  }

  // Josh's Mega Gulp Suction Vortex Ring!
  if (rig.gulpGfx) {
    rig.gulpGfx.clear();
    if (input.actionState === 'gulp_suck' || input.pose === 'special' || input.isSwallowing) {
      const mouthX = facingRight ? 42 : -42;
      const mouthY = -88;
      const pulse = (input.timeSec * 5) % 1;
      for (let i = 0; i < 3; i++) {
        const t = (pulse + i / 3) % 1;
        const rad = 110 * (1 - t) + 12;
        rig.gulpGfx.lineStyle(3.5, i % 2 === 0 ? 0xf472b6 : 0xfef08a, (1 - t) * 0.75);
        rig.gulpGfx.strokeCircle(mouthX, mouthY, rad);
      }
    }
  }
}

export function destroyFeaturedBossRig(rig: FeaturedBossRig): void {
  rig.container.destroy(true);
}
