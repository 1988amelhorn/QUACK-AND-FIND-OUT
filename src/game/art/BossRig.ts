import Phaser from 'phaser';

export type FeaturedBossStyle =
  | 'the_legend'
  | 'diane'
  | 'throat_goat_josh'
  | 'sandwich_supreme'
  | 'the_pink_menace'
  | 'captain_carrot'
  | 'neon_overlord'
  | 'canyon_outlaw'
  | 'lavender_lunatic'
  | 'drift_queen'
  | 'pond_guardian'
  | 'professor_four'
  | 'the_final_boss';

const FEATURED_SET = new Set<string>([
  'the_legend',
  'diane',
  'throat_goat_josh',
  'sandwich_supreme',
  'the_pink_menace',
  'captain_carrot',
  'neon_overlord',
  'canyon_outlaw',
  'lavender_lunatic',
  'drift_queen',
  'pond_guardian',
  'professor_four',
  'the_final_boss',
]);

export function isFeaturedBossStyle(style?: string): style is FeaturedBossStyle {
  return Boolean(style && FEATURED_SET.has(style));
}

export interface FeaturedBossRig {
  style: FeaturedBossStyle;
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  sprite: Phaser.GameObjects.Sprite;
  auraGfx: Phaser.GameObjects.Graphics;
  stunStars: Phaser.GameObjects.Container;
  gulpGfx?: Phaser.GameObjects.Graphics;
  goslingSprites: Phaser.GameObjects.Sprite[];
  flashTimer: number;
  jumpArc: number;
  baseScale: number;
}

interface BossTexEntry {
  idle: string;
  walk: string;
  attack: string;
  rage?: string;
  stun: string;
  targetHeight: number;
  floatAmp?: number;
  auraColor?: number;
}

const BOSS_TEX_MAP: Record<FeaturedBossStyle, BossTexEntry> = {
  the_legend: {
    idle: 'art_boss_legend_idle',
    walk: 'art_boss_legend_walk',
    attack: 'art_boss_legend_attack',
    stun: 'art_boss_legend_stun',
    targetHeight: 192,
    auraColor: 0xfacc15,
  },
  diane: {
    idle: 'art_boss_diane_idle',
    walk: 'art_boss_diane_walk',
    attack: 'art_boss_diane_attack',
    stun: 'art_boss_diane_stun',
    targetHeight: 185,
    auraColor: 0xf43f5e,
  },
  throat_goat_josh: {
    idle: 'art_boss_josh_idle',
    walk: 'art_boss_josh_walk',
    attack: 'art_boss_josh_gulp',
    stun: 'art_boss_josh_stun',
    targetHeight: 196,
    auraColor: 0xf472b6,
  },
  sandwich_supreme: {
    idle: 'art_boss_sandwich_idle',
    walk: 'art_boss_sandwich_walk',
    attack: 'art_boss_sandwich_attack',
    stun: 'art_boss_sandwich_stun',
    targetHeight: 215,
    auraColor: 0x84cc16,
  },
  the_pink_menace: {
    idle: 'art_boss_pink_menace',
    walk: 'art_boss_pink_menace',
    attack: 'art_boss_pink_menace',
    stun: 'art_boss_pink_menace',
    targetHeight: 196,
    auraColor: 0xf472b6,
  },
  captain_carrot: {
    idle: 'art_boss_captain_carrot',
    walk: 'art_boss_captain_carrot',
    attack: 'art_boss_captain_carrot',
    stun: 'art_boss_captain_carrot',
    targetHeight: 205,
    auraColor: 0xf97316,
  },
  neon_overlord: {
    idle: 'art_boss_neon_overlord',
    walk: 'art_boss_neon_overlord',
    attack: 'art_boss_neon_overlord',
    stun: 'art_boss_neon_overlord',
    targetHeight: 185,
    floatAmp: 12,
    auraColor: 0x22d3ee,
  },
  canyon_outlaw: {
    idle: 'art_boss_canyon_outlaw',
    walk: 'art_boss_canyon_outlaw',
    attack: 'art_boss_canyon_outlaw',
    stun: 'art_boss_canyon_outlaw',
    targetHeight: 195,
    auraColor: 0xfacc15,
  },
  lavender_lunatic: {
    idle: 'art_boss_lavender_lunatic',
    walk: 'art_boss_lavender_lunatic',
    attack: 'art_boss_lavender_lunatic',
    stun: 'art_boss_lavender_lunatic',
    targetHeight: 195,
    floatAmp: 14,
    auraColor: 0xa855f7,
  },
  drift_queen: {
    idle: 'art_boss_drift_queen',
    walk: 'art_boss_drift_queen',
    attack: 'art_boss_drift_queen',
    stun: 'art_boss_drift_queen',
    targetHeight: 175,
    auraColor: 0xe11d48,
  },
  pond_guardian: {
    idle: 'art_boss_pond_guardian',
    walk: 'art_boss_pond_guardian',
    attack: 'art_boss_pond_guardian',
    stun: 'art_boss_pond_guardian',
    targetHeight: 195,
    auraColor: 0x22c55e,
  },
  professor_four: {
    idle: 'art_boss_professor_four',
    walk: 'art_boss_professor_four',
    attack: 'art_boss_professor_four',
    stun: 'art_boss_professor_four',
    targetHeight: 210,
    auraColor: 0x34d399,
  },
  the_final_boss: {
    idle: 'art_boss_final_idle',
    walk: 'art_boss_final_idle',
    attack: 'art_boss_final_attack',
    rage: 'art_boss_final_rage',
    stun: 'art_boss_final_stun',
    targetHeight: 212,
    auraColor: 0x38bdf8,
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
  const shadow = scene.add.ellipse(0, 44, 134, 32, 0x140d07, 0.38);
  container.add(shadow);

  const auraGfx = scene.add.graphics();
  container.add(auraGfx);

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

  const goslingSprites: Phaser.GameObjects.Sprite[] = [];
  if (style === 'pond_guardian' && scene.textures.exists('art_boss_pond_gosling')) {
    for (let i = 0; i < 3; i++) {
      const gs = scene.add.sprite(0, 0, 'art_boss_pond_gosling').setScale(0.45);
      container.add(gs);
      goslingSprites.push(gs);
    }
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
    auraGfx,
    stunStars,
    gulpGfx,
    goslingSprites,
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
  } else if (input.phase >= 3 && cfg.rage) {
    tex = cfg.rage;
  } else if (input.pose === 'attack' || input.pose === 'special') {
    tex = cfg.attack;
  } else if (moving) {
    tex = Math.floor(input.timeSec * 6) % 2 === 0 ? cfg.walk : cfg.idle;
  }

  if (rig.sprite.texture.key !== tex && rig.sprite.scene.textures.exists(tex)) {
    rig.sprite.setTexture(tex);
  }

  // Hover + squash/stretch + attack lean
  const floatOff = cfg.floatAmp ? 14 + Math.sin(input.timeSec * 4.2) * cfg.floatAmp : 0;
  const bob = cfg.floatAmp
    ? 0
    : moving
    ? Math.abs(Math.sin(input.timeSec * 10)) * 7
    : Math.sin(input.timeSec * 3.5) * 2.8;

  const stretchY =
    input.jumpHeight > 6
      ? 1.07
      : input.pose === 'attack'
      ? 0.94
      : input.pose === 'special'
      ? 1.06
      : 1 + Math.sin(input.timeSec * 6) * 0.025;
  const stretchX = 2 - stretchY;

  const lean =
    input.pose === 'attack'
      ? facingRight
        ? 0.09
        : -0.09
      : moving
      ? Math.sin(input.timeSec * 9) * 0.045
      : 0;

  rig.sprite.setPosition(0, 44 - input.jumpHeight - bob - floatOff);
  rig.sprite.setScale(rig.baseScale * stretchX, rig.baseScale * stretchY);
  rig.sprite.setRotation(lean);
  rig.shadow.setScale(Math.max(0.5, 1 - (input.jumpHeight + floatOff) / 220), 1);

  // Phase aura & telegraph pulse
  rig.auraGfx.clear();
  if (input.phase >= 2 || input.pose === 'special') {
    const pulse = (Math.sin(input.timeSec * 8) + 1) * 0.5;
    const auraCol = input.phase >= 3 ? 0xef4444 : cfg.auraColor || 0xfacc15;
    rig.auraGfx.lineStyle(3 + input.phase, auraCol, 0.28 + pulse * 0.35);
    rig.auraGfx.strokeEllipse(0, -45 - floatOff, 145 + pulse * 18, 175 + pulse * 20);
  }

  if (input.pose === 'stunned') {
    rig.stunStars.setVisible(true).setRotation(input.timeSec * 5);
  } else {
    rig.stunStars.setVisible(false);
  }

  // Orbiting pink-visor goslings for World 8 Pond Guardian
  if (rig.goslingSprites.length > 0) {
    for (let i = 0; i < rig.goslingSprites.length; i++) {
      const gs = rig.goslingSprites[i];
      const ang = input.timeSec * 2.4 + (i * Math.PI * 2) / rig.goslingSprites.length;
      const gx = Math.cos(ang) * 86;
      const gy = 34 + Math.sin(ang * 2) * 10;
      gs.setPosition(gx, gy);
      gs.setFlipX(Math.sin(ang) < 0);
    }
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
