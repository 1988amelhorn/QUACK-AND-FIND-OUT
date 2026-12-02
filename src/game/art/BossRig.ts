import Phaser from 'phaser';

export type FeaturedBossStyle = 'the_legend' | 'diane' | 'throat_goat_josh' | 'sandwich_supreme';

export function isFeaturedBossStyle(style?: string): style is FeaturedBossStyle {
  return style === 'the_legend' || style === 'diane' || style === 'throat_goat_josh' || style === 'sandwich_supreme';
}

export interface FeaturedBossRig {
  style: FeaturedBossStyle;
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  face: Phaser.GameObjects.Image;
  stunStars: Phaser.GameObjects.Container;
  flashTargets: Phaser.GameObjects.Image[];
  parts: Record<string, Phaser.GameObjects.Image>;
  gulpGfx?: Phaser.GameObjects.Graphics;
  flashTimer: number;
  jumpArc: number;
}

function makeImg(
  scene: Phaser.Scene,
  key: string,
  x: number,
  y: number,
  ox = 0.5,
  oy = 0.5
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, key).setOrigin(ox, oy);
}

export function createFeaturedBossRig(
  scene: Phaser.Scene,
  style: FeaturedBossStyle,
  x: number,
  y: number
): FeaturedBossRig {
  const container = scene.add.container(x, y).setDepth(y);
  const shadow = scene.add.ellipse(0, 48, 86, 26, 0x1a1109, 0.34);
  container.add(shadow);

  const parts: Record<string, Phaser.GameObjects.Image> = {};
  const flashTargets: Phaser.GameObjects.Image[] = [];

  // Orbiting Stun Stars
  const stunStars = scene.add.container(0, -68).setVisible(false);
  for (let i = 0; i < 3; i++) {
    const star = scene.add.star(Math.cos((i / 3) * Math.PI * 2) * 26, 0, 5, 4, 9, 0xfacc15).setStrokeStyle(2, 0x1a1109);
    stunStars.add(star);
  }

  let face: Phaser.GameObjects.Image;
  let gulpGfx: Phaser.GameObjects.Graphics | undefined;

  if (style === 'the_legend') {
    const legL = makeImg(scene, 'rig_legend_leg', -17, 30, 0.5, 0.15);
    const legR = makeImg(scene, 'rig_legend_leg', 17, 30, 0.5, 0.15);
    const torso = makeImg(scene, 'rig_legend_torso', 0, 8, 0.5, 0.5);
    const necklace = makeImg(scene, 'rig_legend_necklace', 0, -14, 0.5, 0.15);
    const faceKey = scene.textures.exists('boss_face_the_legend') ? 'boss_face_the_legend' : 'boss_the_legend_0';
    face = makeImg(scene, faceKey, 0, -24, 0.5, 0.85);
    face.setDisplaySize(48, 68);
    const gloveL = makeImg(scene, 'rig_legend_glove', -44, 6);
    const gloveR = makeImg(scene, 'rig_legend_glove', 44, 6);

    parts.legL = legL;
    parts.legR = legR;
    parts.torso = torso;
    parts.necklace = necklace;
    parts.gloveL = gloveL;
    parts.gloveR = gloveR;
    flashTargets.push(legL, legR, torso, necklace, gloveL, gloveR);

    container.add([legL, legR, torso, necklace, face, gloveL, gloveR, stunStars]);
  } else if (style === 'diane') {
    const dreadsBack = makeImg(scene, 'rig_diane_dreads_back', 0, -16, 0.5, 0.35);
    const legL = makeImg(scene, 'rig_diane_leg', -13, 30, 0.5, 0.15);
    const legR = makeImg(scene, 'rig_diane_leg', 13, 30, 0.5, 0.15);
    const torso = makeImg(scene, 'rig_diane_torso', 0, 12, 0.5, 0.5);
    const dreadL = makeImg(scene, 'rig_diane_dread_bundle', -22, -26, 0.5, 0.1);
    const dreadR = makeImg(scene, 'rig_diane_dread_bundle', 22, -26, 0.5, 0.1);
    const faceKey = scene.textures.exists('boss_face_diane') ? 'boss_face_diane' : 'boss_diane_0';
    face = makeImg(scene, faceKey, 0, -18, 0.5, 0.82);
    face.setDisplaySize(54, 66);
    const armCoupons = makeImg(scene, 'rig_diane_arm_coupons', -36, 14, 0.8, 0.5);
    const armScanner = makeImg(scene, 'rig_diane_arm_scanner', 36, 12, 0.2, 0.5);

    parts.dreadsBack = dreadsBack;
    parts.legL = legL;
    parts.legR = legR;
    parts.torso = torso;
    parts.dreadL = dreadL;
    parts.dreadR = dreadR;
    parts.armCoupons = armCoupons;
    parts.armScanner = armScanner;
    flashTargets.push(dreadsBack, legL, legR, torso, dreadL, dreadR, armCoupons, armScanner);

    container.add([dreadsBack, legL, legR, torso, dreadL, dreadR, face, armCoupons, armScanner, stunStars]);
  } else if (style === 'throat_goat_josh') {
    const tail = makeImg(scene, 'rig_josh_tail', -46, 2, 0.85, 0.65);
    const legBL = makeImg(scene, 'rig_josh_leg', -28, 22, 0.5, 0.12);
    const legBR = makeImg(scene, 'rig_josh_leg', -12, 22, 0.5, 0.12);
    const legFL = makeImg(scene, 'rig_josh_leg', 16, 22, 0.5, 0.12);
    const legFR = makeImg(scene, 'rig_josh_leg', 32, 22, 0.5, 0.12);
    const body = makeImg(scene, 'rig_josh_goat_body', 0, 12, 0.5, 0.5);
    const hairBack = makeImg(scene, 'rig_josh_hair_back', 18, -26, 0.5, 0.3);
    const apron = makeImg(scene, 'rig_josh_apron', 20, 14, 0.5, 0.3);
    const smoothie = makeImg(scene, 'rig_josh_smoothie', 48, 12, 0.5, 0.5);
    const faceKey = scene.textures.exists('boss_face_throat_goat_josh')
      ? 'boss_face_throat_goat_josh'
      : 'boss_throat_goat_josh_0';
    face = makeImg(scene, faceKey, 20, -22, 0.5, 0.86);
    face.setDisplaySize(64, 72);
    gulpGfx = scene.add.graphics();

    parts.tail = tail;
    parts.legBL = legBL;
    parts.legBR = legBR;
    parts.legFL = legFL;
    parts.legFR = legFR;
    parts.body = body;
    parts.hairBack = hairBack;
    parts.apron = apron;
    parts.smoothie = smoothie;
    flashTargets.push(tail, legBL, legBR, legFL, legFR, body, hairBack, apron, smoothie);

    container.add([hairBack, tail, legBL, legBR, body, legFL, legFR, apron, smoothie, face, gulpGfx, stunStars]);
  } else {
    // sandwich_supreme
    const legs = makeImg(scene, 'rig_sandwich_legs', 0, 34, 0.5, 0.15);
    const armL = makeImg(scene, 'rig_sandwich_arm', -46, 16, 0.5, 0.18);
    const armR = makeImg(scene, 'rig_sandwich_arm', 46, 16, 0.5, 0.18);
    const bottomBread = makeImg(scene, 'rig_sandwich_bottom_bread', 0, 28, 0.5, 0.5);
    const cheese = makeImg(scene, 'rig_sandwich_cheese', 0, 14, 0.5, 0.5);
    const meat = makeImg(scene, 'rig_sandwich_meat', 0, 4, 0.5, 0.5);
    const tomato = makeImg(scene, 'rig_sandwich_tomato', 0, -5, 0.5, 0.5);
    const lettuce = makeImg(scene, 'rig_sandwich_lettuce', 0, -14, 0.5, 0.5);
    const faceKey = scene.textures.exists('boss_face_sandwich_supreme')
      ? 'boss_face_sandwich_supreme'
      : 'boss_sandwich_supreme_0';
    face = makeImg(scene, faceKey, 0, -24, 0.5, 0.88);
    face.setDisplaySize(48, 60);
    const hatKey = scene.textures.exists('boss_part_sandwich_bread_top')
      ? 'boss_part_sandwich_bread_top'
      : 'proj_bread';
    const breadHat = makeImg(scene, hatKey, 0, -76, 0.5, 0.7);
    breadHat.setDisplaySize(102, 29);

    parts.legs = legs;
    parts.armL = armL;
    parts.armR = armR;
    parts.bottomBread = bottomBread;
    parts.cheese = cheese;
    parts.meat = meat;
    parts.tomato = tomato;
    parts.lettuce = lettuce;
    parts.breadHat = breadHat;
    flashTargets.push(legs, armL, armR, bottomBread, cheese, meat, tomato, lettuce, breadHat);

    container.add([legs, armL, armR, bottomBread, cheese, meat, tomato, lettuce, face, breadHat, stunStars]);
  }

  return {
    style,
    container,
    shadow,
    face,
    stunStars,
    flashTargets,
    parts,
    gulpGfx,
    flashTimer: 0,
    jumpArc: 0,
  };
}

export function triggerBossRigFlash(rig: FeaturedBossRig): void {
  rig.flashTimer = 85;
  rig.flashTargets.forEach((img) => {
    if (img.active) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  });
  rig.face.setTint(0xffb4b4).setTintMode(Phaser.TintModes.MULTIPLY);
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
}

export function updateFeaturedBossRig(rig: FeaturedBossRig, input: BossRigAnimInput): void {
  const {
    x,
    y,
    vx,
    vy,
    playerX,
    playerY,
    pose,
    actionState,
    phase,
    isSwallowing,
    jumpHeight,
    timeSec,
    dt,
  } = input;

  rig.container.setPosition(x, y).setDepth(y + jumpHeight * 0.5);

  if (rig.flashTimer > 0) {
    rig.flashTimer -= dt * 1000;
    if (rig.flashTimer <= 0) {
      rig.flashTargets.forEach((img) => {
        if (img.active) img.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
      });
      rig.face.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    }
  }

  const speed = Math.hypot(vx, vy);
  const moving = speed > 16;
  const dir = playerX < x ? -1 : 1;
  const aimAng = Math.atan2(playerY - y, playerX - x);

  // Squash & stretch on hit or jump
  const jumpScale = Math.max(0.65, 1 - jumpHeight / 170);
  rig.shadow.setScale(jumpScale, jumpScale);

  const hitBounce = rig.flashTimer > 0 ? 1.12 : 1;
  const chewBounce = isSwallowing ? 1.09 + Math.sin(timeSec * 24) * 0.08 : 1;
  rig.container.setScale(hitBounce * chewBounce, (2 - hitBounce) * chewBounce);

  // Stunned orbiting stars
  const isStunned = pose === 'stunned';
  rig.stunStars.setVisible(isStunned);
  if (isStunned) {
    rig.stunStars.list.forEach((child, idx) => {
      const c = child as Phaser.GameObjects.Star;
      const a = timeSec * 7 + (idx * Math.PI * 2) / 3;
      c.setPosition(Math.cos(a) * 28, Math.sin(a) * 8);
    });
  }

  const breath = Math.sin(timeSec * 3.8) * 2.2;
  const stride = moving ? Math.sin(timeSec * 14) : Math.sin(timeSec * 3.5) * 0.25;
  const oppStride = moving ? Math.sin(timeSec * 14 + Math.PI) : -Math.sin(timeSec * 3.5) * 0.25;

  if (rig.style === 'the_legend') {
    const p = rig.parts;
    const hop = moving ? Math.abs(Math.sin(timeSec * 12)) * 5 : 0;
    const yOff = -jumpHeight - hop;

    p.legL.setPosition(-17, 30 + yOff * 0.3 + Math.max(0, stride) * -6).setRotation(stride * 0.24);
    p.legR.setPosition(17, 30 + yOff * 0.3 + Math.max(0, oppStride) * -6).setRotation(oppStride * 0.24);

    p.torso
      .setPosition(0, 8 + yOff + breath * 0.5)
      .setScale(1 + Math.sin(timeSec * 4) * 0.03, 1 - Math.sin(timeSec * 4) * 0.02)
      .setRotation(isStunned ? Math.sin(timeSec * 14) * 0.14 : (vx / 350) * 0.08);

    // Keep LEGEND necklace spinning in special attack, bouncing otherwise!
    const spinMode = actionState === 'necklace_spin' || pose === 'special';
    p.necklace
      .setPosition(0, -14 + yOff + breath * 0.8 - (moving ? Math.abs(stride) * 4 : 0))
      .setRotation(spinMode ? timeSec * 14 : Math.sin(timeSec * 6) * 0.09 + (vx / 400) * 0.15)
      .setScale(spinMode ? 1.18 : 1);

    // Face preserves grin & glasses cleanly, tilting slightly toward Pete
    rig.face
      .setPosition(0, -24 + yOff + breath * 0.7)
      .setRotation(isStunned ? Math.sin(timeSec * 14) * 0.2 : dir * 0.05)
      .setFlipX(dir < 0);

    // Exaggerated Arcade Boxing Gloves!
    if (isStunned) {
      p.gloveL.setPosition(-38, 22 + yOff).setRotation(-0.4);
      p.gloveR.setPosition(38, 22 + yOff).setRotation(0.4);
    } else if (actionState === 'uppercut_windup') {
      p.gloveL.setPosition(-32, -8 + yOff).setRotation(-0.5);
      p.gloveR.setPosition(30 * dir, 18 + yOff).setRotation(dir * 0.9);
    } else if (actionState === 'uppercut_dash') {
      p.gloveL.setPosition(-34 * dir, 10 + yOff);
      p.gloveR.setPosition(44 * dir, -24 + yOff).setRotation(dir * -0.5);
    } else if (pose === 'attack') {
      const punch = Math.sin(timeSec * 28);
      p.gloveL.setPosition(-42 + punch * 18 * dir, -2 + yOff + punch * -6).setRotation(punch * 0.4);
      p.gloveR.setPosition(42 - punch * 18 * dir, -2 + yOff - punch * -6).setRotation(-punch * 0.4);
    } else {
      // Bouncing boxing guard stance toward Pete!
      const guardBob = Math.sin(timeSec * 8) * 5;
      p.gloveL.setPosition(-38 + dir * 6, 4 + yOff + guardBob).setRotation(-0.2);
      p.gloveR.setPosition(38 + dir * 6, 2 + yOff - guardBob).setRotation(0.2);
    }
    if (phase === 2 && !isStunned) {
      p.gloveL.setScale(1.16);
      p.gloveR.setScale(1.16);
    }
    return;
  }

  if (rig.style === 'diane') {
    const p = rig.parts;
    const stepBob = moving ? Math.abs(Math.sin(timeSec * 15)) * 4.5 : 0;
    const yOff = -jumpHeight - stepBob;
    const hairLag = Phaser.Math.Clamp(-vx * 0.0018, -0.42, 0.42);

    p.legL.setPosition(-13, 30 + Math.max(0, stride) * -5 - jumpHeight * 0.3).setRotation(stride * 0.25);
    p.legR.setPosition(13, 30 + Math.max(0, oppStride) * -5 - jumpHeight * 0.3).setRotation(oppStride * 0.25);

    p.torso
      .setPosition(0, 12 + yOff + breath * 0.4)
      .setRotation(isStunned ? Math.sin(timeSec * 14) * 0.14 : (vx / 400) * 0.08);

    // Dreadlocks flow naturally behind/beside head when running & turning!
    const dreadWhip = pose === 'attack' || pose === 'special' ? Math.sin(timeSec * 18) * 0.22 : 0;
    p.dreadsBack
      .setPosition(0, -16 + yOff + breath * 0.5)
      .setRotation(hairLag + dreadWhip * 0.5)
      .setScale(1 + Math.abs(hairLag) * 0.18, 1);
    p.dreadL
      .setPosition(-23, -24 + yOff + breath * 0.6)
      .setRotation(hairLag + 0.12 + dreadWhip);
    p.dreadR
      .setPosition(23, -24 + yOff + breath * 0.6)
      .setRotation(hairLag - 0.12 - dreadWhip);

    // Serious Diane face stays rock solid & unmistakable!
    rig.face
      .setPosition(0, -18 + yOff + breath * 0.6)
      .setRotation(isStunned ? Math.sin(timeSec * 14) * 0.16 : hairLag * 0.15);

    // Scanner aims at Pete, coupon arm tosses coupons!
    const scanSpin = actionState === 'scanner_windup' || actionState === 'scanner_laser';
    p.armScanner
      .setPosition(34 * dir, 12 + yOff)
      .setFlipX(dir < 0)
      .setRotation(scanSpin ? aimAng : dir * 0.1 + (pose === 'attack' ? Math.sin(timeSec * 22) * 0.35 : 0));
    p.armCoupons
      .setPosition(-34 * dir, 14 + yOff)
      .setFlipX(dir < 0)
      .setRotation(pose === 'attack' ? -dir * 0.5 + Math.sin(timeSec * 20) * 0.45 : -dir * 0.15);
    return;
  }

  if (rig.style === 'throat_goat_josh') {
    const p = rig.parts;
    const isGallop = actionState === 'rampage_charge' || speed > 175;
    const gaitFreq = isGallop ? 19 : 12;
    const gallopHop = moving ? Math.abs(Math.sin(timeSec * gaitFreq)) * (isGallop ? 10 : 5) : 0;
    const yOff = -jumpHeight - gallopHop;
    const bodyTilt = isGallop ? dir * 0.12 : moving ? Math.sin(timeSec * gaitFreq) * 0.05 : 0;

    // Flip goat body left/right toward Pete, keeping Josh's real human head crisp!
    const flip = dir < 0;
    const headX = 20 * dir;
    const tailX = -46 * dir;
    const apronX = 20 * dir;
    const smoothieX = 48 * dir;

    p.body.setPosition(0, 12 + yOff + breath * 0.4).setFlipX(flip).setRotation(bodyTilt);
    p.tail
      .setPosition(tailX, 2 + yOff)
      .setFlipX(flip)
      .setRotation(Math.sin(timeSec * 8) * 0.28 + (isGallop ? -0.35 * dir : 0));

    // True 4-legged gallop/trot (or tucked hooves when jumping!)
    const tucked = jumpHeight > 10;
    const gA = tucked ? -0.65 * dir : moving ? Math.sin(timeSec * gaitFreq) * 0.55 : 0;
    const gB = tucked ? 0.65 * dir : moving ? Math.sin(timeSec * gaitFreq + 0.9) * 0.55 : 0;
    const gC = tucked ? 0.55 * dir : moving ? -Math.sin(timeSec * gaitFreq) * 0.55 : 0;
    const gD = tucked ? -0.55 * dir : moving ? -Math.sin(timeSec * gaitFreq + 0.9) * 0.55 : 0;

    p.legBL.setPosition(-28 * dir, 22 + yOff).setFlipX(flip).setRotation(gC);
    p.legBR.setPosition(-12 * dir, 22 + yOff).setFlipX(flip).setRotation(gD);
    p.legFL.setPosition(16 * dir, 22 + yOff).setFlipX(flip).setRotation(gA);
    p.legFR.setPosition(32 * dir, 22 + yOff).setFlipX(flip).setRotation(gB);

    p.apron
      .setPosition(apronX, 14 + yOff + breath * 0.5)
      .setRotation(bodyTilt * 0.8 + (moving ? Math.sin(timeSec * gaitFreq) * 0.12 : 0));

    p.smoothie
      .setPosition(smoothieX, 12 + yOff + (pose === 'attack' ? -10 : 0))
      .setRotation(pose === 'attack' ? dir * 0.55 : Math.sin(timeSec * 5) * 0.1);

    // Curly hair + exact photographic human head with pink visor, earrings, choker!
    p.hairBack
      .setPosition(headX, -26 + yOff + breath * 0.6)
      .setRotation(Phaser.Math.Clamp(-vx * 0.0014, -0.3, 0.3));
    rig.face
      .setPosition(headX, -22 + yOff + breath * 0.7)
      .setRotation(isStunned ? Math.sin(timeSec * 14) * 0.2 : bodyTilt * 0.4)
      .setFlipX(flip);

    // Mega Gulp swirling pink mouth vortex overlay!
    if (rig.gulpGfx) {
      const gg = rig.gulpGfx;
      gg.clear();
      if (actionState === 'gulp_windup' || actionState === 'gulp_suck') {
        const mouthX = headX + dir * 10;
        const mouthY = -30 + yOff;
        const pulse = 1 + Math.sin(timeSec * 22) * 0.22;
        const rBase = actionState === 'gulp_suck' ? 20 * pulse : 11 * pulse;
        gg.fillStyle(0xec4899, actionState === 'gulp_suck' ? 0.42 : 0.24);
        gg.fillCircle(mouthX, mouthY, rBase * 1.45);
        gg.lineStyle(3.5, 0xf472b6, 0.9);
        gg.strokeCircle(mouthX, mouthY, rBase);
        if (actionState === 'gulp_suck') {
          for (let s = 0; s < 3; s++) {
            const ang = aimAng + (s - 1) * 0.24;
            const len = 36 + ((timeSec * 120 + s * 15) % 34);
            gg.lineStyle(3, 0xfde047, 0.75);
            gg.lineBetween(
              mouthX + Math.cos(ang) * len,
              mouthY + Math.sin(ang) * len,
              mouthX + Math.cos(ang) * 10,
              mouthY + Math.sin(ang) * 10
            );
          }
        }
      }
    }
    return;
  }

  // 4) THE SANDWICH SUPREME: Bouncing, separating sandwich ingredients + deadpan serious face!
  const p = rig.parts;
  const marchBob = moving ? Math.abs(Math.sin(timeSec * 12)) * 4 : 0;
  const yOff = -jumpHeight - marchBob;
  const expand =
    jumpHeight > 12
      ? 1.85
      : pose === 'special'
        ? 1.7 + Math.sin(timeSec * 16) * 0.35
        : pose === 'attack'
          ? 1.4
          : 1 + Math.sin(timeSec * 4.5) * 0.14;

  p.legs.setPosition(0, 34 - jumpHeight * 0.35 + (moving ? Math.sin(timeSec * 12) * 2.5 : 0));
  p.armL
    .setPosition(-46, 14 + yOff)
    .setRotation(pose === 'attack' || pose === 'special' ? -0.6 + Math.sin(timeSec * 18) * 0.35 : -0.15 + stride * 0.25);
  p.armR
    .setPosition(46, 14 + yOff)
    .setRotation(pose === 'attack' || pose === 'special' ? 0.6 - Math.sin(timeSec * 18) * 0.35 : 0.15 + oppStride * 0.25);

  const wobble = (mult: number) =>
    pose === 'attack' || pose === 'special' ? Math.sin(timeSec * 14 + mult) * 0.11 : Math.sin(timeSec * 5 + mult) * 0.03;

  p.bottomBread.setPosition(0, 26 + yOff + (expand - 1) * 8).setRotation(wobble(1));
  p.cheese.setPosition(0, 14 + yOff + (expand - 1) * 4).setRotation(wobble(2));
  p.meat.setPosition(0, 4 + yOff).setRotation(wobble(3));
  p.tomato.setPosition(0, -6 + yOff - (expand - 1) * 5).setRotation(wobble(4));
  p.lettuce.setPosition(0, -15 + yOff - (expand - 1) * 9).setRotation(wobble(5));

  // Serious deadpan face NEVER distorts!
  rig.face
    .setPosition(0, -24 + yOff - (expand - 1) * 10)
    .setRotation(isStunned ? Math.sin(timeSec * 14) * 0.18 : 0);

  // Real photo toasted bread hat pops & tilts!
  p.breadHat
    .setPosition(0, -76 + yOff - (expand - 1) * 24)
    .setRotation(isStunned ? 0.26 : pose === 'special' ? Math.sin(timeSec * 12) * 0.16 : wobble(6));
}

export function destroyFeaturedBossRig(rig: FeaturedBossRig): void {
  rig.container.destroy(true);
}
