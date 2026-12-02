import Phaser from 'phaser';
import { CHARACTERS, CHARACTERS_BY_ID, RACCOON_REVENGE_CHAR } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { WEAPONS } from '../data/weapons';
import { DuckCharacterDef, EnemySpecies, WeaponDef } from '../types';

const INK = '#140d07';

function mkCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [c, ctx];
}

function toCss(c: string | number | CanvasGradient): string | CanvasGradient {
  return typeof c === 'number' ? `#${(c & 0xffffff).toString(16).padStart(6, '0')}` : c;
}

function strokeAndFill(
  ctx: CanvasRenderingContext2D,
  fill: string | number | CanvasGradient,
  lw = 3.2,
  stroke = INK
) {
  ctx.fillStyle = toCss(fill);
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawOval(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | number | CanvasGradient,
  rot = 0,
  lw = 3.2
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  strokeAndFill(ctx, fill, lw);
}

function drawCirc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string | number | CanvasGradient,
  lw = 3.2
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  strokeAndFill(ctx, fill, lw);
}

export type DuckPose =
  | 'idle_0'
  | 'idle_1'
  | 'run_0'
  | 'run_1'
  | 'run_2'
  | 'run_3'
  | 'jump'
  | 'fall'
  | 'crouch'
  | 'swim_0'
  | 'swim_1'
  | 'hurt'
  | 'victory';

export function drawSideScrollDuck(
  ctx: CanvasRenderingContext2D,
  char: DuckCharacterDef,
  pose: DuckPose,
  equippedCosmetics?: { hat: string | null; glasses: string | null; outfit: string | null; skin?: string | null }
): void {
  const cx = 56;
  const baseFootY = 98;
  const isCrouch = pose === 'crouch';
  const isSwim = pose === 'swim_0' || pose === 'swim_1';
  const isJump = pose === 'jump';
  const isFall = pose === 'fall';
  const isHurt = pose === 'hurt';
  const isVictory = pose === 'victory';

  const runIdx = pose.startsWith('run_') ? parseInt(pose.split('_')[1], 10) : -1;
  const bob =
    pose === 'idle_1'
      ? 2
      : runIdx === 1 || runIdx === 3
        ? -4
        : isCrouch
          ? 14
          : isSwim
            ? 10 + (pose === 'swim_1' ? 2 : -1)
            : isVictory
              ? -5
              : 0;

  if (char.isRaccoon) {
    // Bandit Rocco facing right
    drawOval(ctx, cx - 22, 68 + bob, 16, 7, '#52525b', -0.4);
    drawOval(ctx, cx - 6, baseFootY - 6, 9, 5, '#1f2937');
    drawOval(ctx, cx + 10, baseFootY - 6, 9, 5, '#1f2937');
    drawOval(ctx, cx, 66 + bob, 18, 17, '#6b7280');
    drawCirc(ctx, cx + 3, 44 + bob, 16, '#71717a');
    drawOval(ctx, cx + 9, 43 + bob, 10, 5.5, '#18181b');
    drawCirc(ctx, cx + 9, 42 + bob, 3, '#ef4444', 1.8);
    return;
  }

  const skin = equippedCosmetics?.skin ?? null;
  let primary = char.primaryColor || '#ffffff';
  let shade = char.id === 'alexander' ? '#eab308' : char.id === 'duck_vader' ? '#3f3f46' : '#dce3eb';
  let vestCol =
    equippedCosmetics?.outfit === 'outfit_gold'
      ? '#f59e0b'
      : equippedCosmetics?.outfit === 'outfit_tux' || equippedCosmetics?.outfit === 'outfit_sandwich_king'
        ? '#1f2937'
        : equippedCosmetics?.outfit === 'outfit_employee'
          ? '#18181b'
          : '#4a5d23';

  if (skin === 'skin_golden_pete') {
    primary = '#fef08a';
    shade = '#eab308';
    vestCol = '#ca8a04';
  } else if (skin === 'skin_ninja_pete') {
    primary = '#1e1b4b';
    shade = '#0f172a';
    vestCol = '#09090b';
  } else if (skin === 'skin_cowboy_pete') {
    vestCol = '#78350f';
  } else if (skin === 'skin_robotic_pete') {
    primary = '#cbd5e1';
    shade = '#64748b';
    vestCol = '#334155';
  } else if (skin === 'skin_rambo_pete') {
    vestCol = '#365314';
  } else if (skin === 'skin_king_duck') {
    vestCol = '#7e22ce';
  }

  // Ground shadow (skipped when jumping/swimming)
  if (!isJump && !isFall && !isSwim) {
    ctx.fillStyle = 'rgba(20, 13, 7, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, baseFootY + 2, isCrouch ? 24 : 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs / Orange Webbed Feet (reference style!)
  if (!isSwim) {
    const legAngles =
      runIdx === 0
        ? [0.45, -0.45]
        : runIdx === 1
          ? [0.15, -0.15]
          : runIdx === 2
            ? [-0.45, 0.45]
            : runIdx === 3
              ? [-0.15, 0.15]
              : isJump
                ? [-0.45, -0.2]
                : isFall
                  ? [0.3, 0.5]
                  : [0, 0];

    [-1, 1].forEach((side, idx) => {
      const ang = legAngles[idx];
      const hipX = cx + side * 6;
      const hipY = (isCrouch ? 82 : 76) + bob;
      const footX = hipX + Math.sin(ang) * 14 + side * 3;
      const footY = isJump ? hipY + 12 : isFall ? hipY + 17 : baseFootY - (isCrouch ? 1 : 2);
      // Orange leg shin
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = '#ff7e1a';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Big webbed orange foot
      ctx.save();
      ctx.translate(footX + 3, footY);
      ctx.rotate(isJump ? 0.3 : isFall ? -0.25 : 0);
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(13, -3);
      ctx.lineTo(15, 4);
      ctx.lineTo(-6, 4);
      ctx.closePath();
      strokeAndFill(ctx, '#ff7e1a', 2.8);
      ctx.restore();
    });
  }

  // Military Backpack on back (left side since Pete faces right!)
  const packX = cx - 18;
  const packY = 58 + bob;
  ctx.save();
  ctx.translate(packX, packY);
  ctx.rotate(runIdx >= 0 ? 0.12 : isCrouch ? 0.25 : 0);
  // Rolled sleeping pad on top
  drawOval(ctx, 0, -14, 11, 5, '#6b7038', -0.1, 2.8);
  // Main pack
  ctx.fillStyle = '#556b2f';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-10, -10, 19, 25, 5);
  ctx.fill();
  ctx.stroke();
  // Pack pouch & brass buckle
  ctx.fillStyle = '#3f5222';
  ctx.beginPath();
  ctx.roundRect(-9, 1, 15, 11, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-3, -2, 5, 4);
  ctx.restore();

  // White fluffy tail feathers sticking out behind pack
  ctx.beginPath();
  ctx.moveTo(cx - 14, 67 + bob);
  ctx.lineTo(cx - 31, 61 + bob);
  ctx.lineTo(cx - 25, 70 + bob);
  ctx.lineTo(cx - 33, 74 + bob);
  ctx.lineTo(cx - 15, 76 + bob);
  ctx.closePath();
  strokeAndFill(ctx, primary, 3);

  // Body (White Pekin duck torso with cel shading)
  const bodyGrad = ctx.createRadialGradient(cx + 4, 58 + bob, 4, cx, 64 + bob, 26);
  bodyGrad.addColorStop(0, primary);
  bodyGrad.addColorStop(0.75, primary);
  bodyGrad.addColorStop(1, shade);
  drawOval(ctx, cx, 64 + bob, isCrouch ? 21 : 19, isCrouch ? 16 : 18, bodyGrad, runIdx >= 0 ? 0.1 : 0, 3.4);

  // Olive Tactical Vest with Ammo Pouches (exact reference look!)
  ctx.save();
  ctx.translate(cx + 1, 64 + bob);
  ctx.rotate(runIdx >= 0 ? 0.08 : 0);
  ctx.beginPath();
  ctx.roundRect(-14, -12, 28, isCrouch ? 20 : 23, 6);
  strokeAndFill(ctx, vestCol, 3);
  // Chest pockets & bullet loops
  ctx.fillStyle = '#2d3b16';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(-10, -4, 9, 11);
  ctx.strokeRect(-10, -4, 9, 11);
  ctx.fillRect(2, -4, 10, 11);
  ctx.strokeRect(2, -4, 10, 11);
  // Brass shells in pouch
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-8, -7, 3, 5);
  ctx.fillRect(-3, -7, 3, 5);
  ctx.fillRect(4, -7, 3, 5);
  ctx.restore();

  if (equippedCosmetics?.outfit === 'outfit_legend_necklace') {
    drawCirc(ctx, cx + 5, 62 + bob, 7.5, '#facc15', 2.4);
  }
  if (skin === 'skin_robotic_pete') {
    // Glowing cyan chest core
    drawCirc(ctx, cx + 3, 62 + bob, 5.5, '#22d3ee', 2);
  } else if (skin === 'skin_cowboy_pete') {
    // Gold sheriff star badge
    drawCirc(ctx, cx + 6, 58 + bob, 4.5, '#facc15', 1.8);
  } else if (skin === 'skin_rambo_pete') {
    // Diagonal bandolier
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, 50 + bob);
    ctx.lineTo(cx + 12, 74 + bob);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    for (let i = -1; i <= 1; i++) ctx.fillRect(cx + i * 7 - 2, 60 + i * 6 + bob, 3, 5);
  } else if (skin === 'skin_ninja_pete') {
    // Crimson sash
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 72 + bob);
    ctx.lineTo(cx + 14, 72 + bob);
    ctx.stroke();
  }

  // Head (Big expressive Pekin duck head with warm rim highlight)
  const headX = cx + (isCrouch ? 6 : 3);
  const headY = (isCrouch ? 44 : 38) + bob;
  const headGrad = ctx.createRadialGradient(headX + 5, headY - 5, 3, headX, headY, 20);
  headGrad.addColorStop(0, char.id === 'canadian_goose' ? '#292524' : primary);
  headGrad.addColorStop(1, char.id === 'canadian_goose' ? '#1c1917' : shade);
  drawCirc(ctx, headX, headY, 17.5, headGrad, 3.4);

  if (skin === 'skin_robotic_pete') {
    // Robotic antenna on top of head
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(headX - 2, headY - 17);
    ctx.lineTo(headX - 4, headY - 30);
    ctx.stroke();
    drawCirc(ctx, headX - 4, headY - 32, 3.8, '#22d3ee', 2);
  }

  // Big Orange Beak (opens wide when hurt/celebrating, confident smirk otherwise!)
  ctx.save();
  ctx.translate(headX + 14, headY + 3);
  if (isHurt) {
    // Open squawking beak
    ctx.beginPath();
    ctx.ellipse(7, -3, 12, 4.5, -0.2, 0, Math.PI * 2);
    strokeAndFill(ctx, skin === 'skin_robotic_pete' ? '#f59e0b' : '#ff7e1a', 2.8);
    ctx.beginPath();
    ctx.ellipse(6, 5, 10, 4, 0.25, 0, Math.PI * 2);
    strokeAndFill(ctx, '#ea580c', 2.8);
  } else {
    const beakGrad = ctx.createLinearGradient(0, -6, 16, 6);
    beakGrad.addColorStop(0, skin === 'skin_golden_pete' ? '#fde047' : '#fb923c');
    beakGrad.addColorStop(1, skin === 'skin_golden_pete' ? '#d97706' : '#ea580c');
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.quadraticCurveTo(18, -6, 20, 1);
    ctx.quadraticCurveTo(19, 7, 10, 7);
    ctx.quadraticCurveTo(0, 7, -3, 3);
    ctx.closePath();
    strokeAndFill(ctx, beakGrad, 3);
    // Confident smirk line
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(10, 4, 17, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Black Wraparound Sunglasses (reference image signature, or skin visor)
  const glasses = equippedCosmetics?.glasses ?? 'glasses_aviator';
  if (skin === 'skin_robotic_pete' && !equippedCosmetics?.glasses) {
    drawOval(ctx, headX + 7, headY - 3, 10, 4.2, '#06b6d4', 0, 2.4);
  } else if (glasses === 'glasses_star') {
    drawCirc(ctx, headX + 7, headY - 3, 6.5, '#ec4899', 2.4);
  } else if (glasses === 'glasses_monocle') {
    drawCirc(ctx, headX + 8, headY - 3, 6, 'rgba(254, 240, 138, 0.5)', 2.4);
  } else {
    // Sleek black tactical wraparound shades with glossy white glare
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 5);
    ctx.lineTo(headX + 16, headY - 6);
    ctx.quadraticCurveTo(headX + 19, headY - 1, headX + 14, headY + 2);
    ctx.lineTo(headX + 1, headY + 2);
    ctx.lineTo(headX - 8, headY - 2);
    ctx.closePath();
    strokeAndFill(ctx, skin === 'skin_ninja_pete' ? '#dc2626' : '#111827', 2.6);
    // Gloss highlight
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX + 5, headY - 4);
    ctx.lineTo(headX + 12, headY - 4);
    ctx.stroke();
  }

  // Backward Camouflage Baseball Cap (or equipped cosmetic hat / skin headgear!)
  const hat =
    equippedCosmetics?.hat ||
    (skin === 'skin_king_duck'
      ? 'hat_crown'
      : skin === 'skin_cowboy_pete'
        ? 'hat_cowboy'
        : skin === 'skin_rambo_pete' || skin === 'skin_ninja_pete'
          ? 'hat_red_bandana'
          : null);
  if (hat === 'hat_crown') {
    ctx.beginPath();
    ctx.moveTo(headX - 13, headY - 13);
    ctx.lineTo(headX - 16, headY - 29);
    ctx.lineTo(headX - 5, headY - 20);
    ctx.lineTo(headX, headY - 32);
    ctx.lineTo(headX + 6, headY - 20);
    ctx.lineTo(headX + 16, headY - 29);
    ctx.lineTo(headX + 13, headY - 13);
    ctx.closePath();
    strokeAndFill(ctx, '#facc15', 3);
    drawCirc(ctx, headX, headY - 19, 2.5, '#ef4444', 1.4);
  } else if (hat === 'hat_pink_visor') {
    drawOval(ctx, headX + 6, headY - 12, 20, 5.5, '#ec4899', 0, 2.8);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(headX - 14, headY - 18, 28, 7);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(headX - 14, headY - 18, 28, 7);
  } else if (hat === 'hat_cowboy' || char.hatStyle === 'cowboy') {
    drawOval(ctx, headX, headY - 15, 24, 5, '#92400e', -0.05, 2.8);
    drawOval(ctx, headX, headY - 22, 13, 8, '#b45309', 0, 2.8);
  } else if (hat === 'hat_red_bandana' || hat === 'rambo_bandana') {
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(headX - 17, headY - 14, 34, 7);
    ctx.strokeRect(headX - 17, headY - 14, 34, 7);
    // Flowing headband tails
    ctx.beginPath();
    ctx.moveTo(headX - 16, headY - 11);
    ctx.lineTo(headX - 31, headY - 17);
    ctx.lineTo(headX - 27, headY - 7);
    ctx.closePath();
    strokeAndFill(ctx, '#dc2626', 2.4);
  } else {
    // Signature Backward Camo Baseball Cap (matches reference duck!)
    ctx.save();
    ctx.translate(headX, headY - 11);
    // Backward brim pointing LEFT
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.quadraticCurveTo(-28, -2, -29, 4);
    ctx.quadraticCurveTo(-22, 7, -10, 4);
    ctx.closePath();
    strokeAndFill(ctx, skin === 'skin_golden_pete' ? '#ca8a04' : '#3f5222', 2.8);
    // Domed camo crown
    ctx.beginPath();
    ctx.arc(0, 2, 17, Math.PI, 0);
    ctx.closePath();
    strokeAndFill(ctx, skin === 'skin_golden_pete' ? '#facc15' : '#5e7434', 3);
    // Camo blotches
    ctx.fillStyle = skin === 'skin_golden_pete' ? '#eab308' : '#2d3b16';
    ctx.beginPath();
    ctx.ellipse(-6, -6, 6, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a38b5d';
    ctx.beginPath();
    ctx.ellipse(6, -5, 5, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Little cap button on top
    drawCirc(ctx, 0, -15, 3, '#3f5222', 2);
    ctx.restore();
  }

  // Swim water ripple rings at waist
  if (isSwim) {
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx + 2, 75 + bob, 24, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Victory salute wing / hurt bandage
  if (isVictory) {
    ctx.save();
    ctx.translate(cx - 4, 52 + bob);
    ctx.rotate(-0.7);
    drawOval(ctx, 0, -8, 6, 13, primary, 0, 3);
    ctx.restore();
  } else if (isHurt) {
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(headX - 8, headY + 5, 11, 5);
    ctx.strokeRect(headX - 8, headY + 5, 11, 5);
  }
}

export function drawSideWeapon(ctx: CanvasRenderingContext2D, weapon: WeaponDef): void {
  const cy = 16;
  ctx.save();

  if (weapon.fireType === 'shotgun') {
    // Classic wood-stock pump-action shotgun (matches reference duck!)
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(4, 15);
    ctx.lineTo(22, 13);
    ctx.lineTo(24, 21);
    ctx.lineTo(6, 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Steel receiver & barrel
    ctx.fillStyle = '#475569';
    ctx.fillRect(22, 11, 38, 6);
    ctx.strokeRect(22, 11, 38, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(24, 17, 28, 4);
    ctx.strokeRect(24, 17, 28, 4);
    // Wooden pump grip
    ctx.fillStyle = '#b45309';
    ctx.fillRect(36, 16, 14, 6);
    ctx.strokeRect(36, 16, 14, 6);
  } else if (weapon.id === 'pond_pistol') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(16, 14, 10, 13);
    ctx.strokeRect(16, 14, 10, 13);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(16, 8, 28, 9);
    ctx.strokeRect(16, 8, 28, 9);
  } else if (weapon.fireType === 'melee') {
    // Fresh Pond Trout Slapper!
    drawOval(ctx, 36, cy, 24, 9, '#38bdf8', 0, 2.8);
    drawCirc(ctx, 50, cy - 2, 2.5, '#fef08a', 1.5);
  } else if (weapon.fireType === 'gatling') {
    // Corn Cob Rotary Gatling
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(14, 10, 22, 14);
    ctx.strokeRect(14, 10, 22, 14);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(36, 9, 26, 4);
    ctx.strokeRect(36, 9, 26, 4);
    ctx.fillRect(36, 15, 26, 4);
    ctx.strokeRect(36, 15, 26, 4);
  } else if (weapon.fireType === 'grenade' || weapon.fireType === 'bouncing' || weapon.fireType === 'explosive') {
    // Wide-bore launcher tube
    ctx.fillStyle = '#3f6212';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(10, 10, 42, 14);
    ctx.strokeRect(10, 10, 42, 14);
    ctx.fillStyle = toCss(weapon.color);
    ctx.fillRect(46, 8, 12, 18);
    ctx.strokeRect(46, 8, 12, 18);
  } else {
    // Heavy Blaster / Plasma / Quack Cannon
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(10, 12, 46, 10);
    ctx.strokeRect(10, 12, 46, 10);
    ctx.fillStyle = toCss(weapon.color);
    ctx.fillRect(24, 9, 24, 6);
    ctx.strokeRect(24, 9, 24, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(54, 11, 8, 12);
    ctx.strokeRect(54, 11, 8, 12);
  }

  ctx.restore();
}

function drawSideScrollEnemy(ctx: CanvasRenderingContext2D, species: EnemySpecies, frame: number): void {
  const cx = 52;
  const cy = 58;
  const stride = frame === 1 ? -6 : frame === 2 ? 6 : 0;
  const bob = frame === 1 ? -3 : 1;
  const def = ENEMIES[species];

  // Subtle shadow
  ctx.fillStyle = 'rgba(20, 13, 7, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, 92, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (species === 'raccoon' || species === 'raccoon_armored') {
    // Snarling aggressive raccoon (reference image style — detailed fur, striped tail, glowing red eyes, sharp teeth!)
    // Bushy striped tail arching left
    ctx.save();
    ctx.translate(cx - 22, cy + 4 + bob);
    ctx.rotate(-0.45 + stride * 0.03);
    drawOval(ctx, -10, 0, 18, 8, '#6b7280', 0, 3);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-20, -6, 5, 12);
    ctx.fillRect(-10, -7, 5, 14);
    ctx.fillRect(0, -6, 5, 12);
    ctx.restore();

    // Scrappy hind/front legs
    drawOval(ctx, cx - 12 + stride * 0.6, 82, 8, 6, '#3f3f46');
    drawOval(ctx, cx + 10 - stride * 0.6, 82, 8, 6, '#3f3f46');

    // Hunched furry torso with jagged back spikes
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 12 + bob);
    ctx.lineTo(cx - 18, cy - 8 + bob);
    ctx.lineTo(cx - 8, cy - 15 + bob);
    ctx.lineTo(cx, cy - 11 + bob);
    ctx.lineTo(cx + 12, cy - 13 + bob);
    ctx.quadraticCurveTo(cx + 24, cy + 6 + bob, cx + 14, cy + 20 + bob);
    ctx.closePath();
    strokeAndFill(ctx, '#71717a', 3.2);

    // Aggressive head facing RIGHT
    drawCirc(ctx, cx + 14, cy - 8 + bob, 16, '#71717a', 3.2);
    // Pointy ears
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 20 + bob);
    ctx.lineTo(cx + 2, cy - 32 + bob);
    ctx.lineTo(cx + 12, cy - 23 + bob);
    strokeAndFill(ctx, '#52525b', 2.8);
    // Bandit black mask
    drawOval(ctx, cx + 19, cy - 10 + bob, 11, 6, '#18181b', 0, 2.2);
    // Glowing RED angry eyes (reference image!)
    drawCirc(ctx, cx + 21, cy - 10 + bob, 3.3, '#ef4444', 1.6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx + 20, cy - 11 + bob, 2, 2);

    // Wide snarling open jaw with sharp white teeth!
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 3 + bob);
    ctx.lineTo(cx + 35, cy - 5 + bob);
    ctx.lineTo(cx + 31, cy + 6 + bob);
    ctx.lineTo(cx + 16, cy + 4 + bob);
    ctx.closePath();
    strokeAndFill(ctx, '#7f1d1d', 2.6);
    // Sharp white teeth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy - 4 + bob);
    ctx.lineTo(cx + 25, cy + 1 + bob);
    ctx.lineTo(cx + 28, cy - 4 + bob);
    ctx.lineTo(cx + 31, cy + 1 + bob);
    ctx.lineTo(cx + 34, cy - 4 + bob);
    ctx.fill();

    // Clawed front arm reaching forward
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy + 4 + bob);
    ctx.lineTo(cx + 28, cy + 8 + stride * 0.4);
    ctx.stroke();

    if (species === 'raccoon_armored') {
      // Tin helmet + Trash-can lid shield!
      drawOval(ctx, cx + 14, cy - 22 + bob, 15, 7, '#d4d4d8', 0, 2.8);
      drawOval(ctx, cx + 29, cy + 6 + bob, 9, 17, '#9ca3af', 0, 3.2);
      drawCirc(ctx, cx + 29, cy + 6 + bob, 4, '#52525b', 2);
    }
    return;
  }

  if (species === 'alligator') {
    // Detailed scaly swamp gator lurking/lunging!
    drawOval(ctx, cx - 24, cy + 10 + bob, 20, 7, '#15803d', -0.15, 3);
    drawOval(ctx, cx, cy + 8 + bob, 26, 15, '#166534', 0, 3.2);
    // Bumpy back scales
    for (let s = -14; s <= 12; s += 9) {
      drawCirc(ctx, cx + s, cy - 6 + bob, 4, '#22c55e', 2);
    }
    // Snapping jagged snout
    drawOval(ctx, cx + 24, cy + 4 + bob, 19, 9, '#15803d', frame === 1 ? -0.15 : 0, 3);
    ctx.fillStyle = '#ffffff';
    for (let t = 14; t <= 36; t += 6) {
      ctx.beginPath();
      ctx.moveTo(cx + t, cy + 8 + bob);
      ctx.lineTo(cx + t + 3, cy + 14 + bob);
      ctx.lineTo(cx + t + 5, cy + 8 + bob);
      ctx.fill();
    }
    // Glowing yellow predator eye
    drawCirc(ctx, cx + 15, cy - 6 + bob, 4.5, '#facc15', 2.2);
    drawCirc(ctx, cx + 16, cy - 6 + bob, 1.8, INK, 1);
    return;
  }

  if (species === 'boar') {
    // Heavy tusked wild boar!
    drawOval(ctx, cx - 14 + stride, 82, 9, 7, '#292524');
    drawOval(ctx, cx + 14 - stride, 82, 9, 7, '#292524');
    drawOval(ctx, cx, cy + 4 + bob, 28, 22, '#5c3317', 0, 3.6);
    // Bristle ridge
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 12 + bob);
    ctx.lineTo(cx - 8, cy - 24 + bob);
    ctx.lineTo(cx + 8, cy - 22 + bob);
    ctx.lineTo(cx + 22, cy - 10 + bob);
    ctx.closePath();
    strokeAndFill(ctx, '#292524', 2.8);
    // Snout & curved white tusks
    drawOval(ctx, cx + 26, cy + 4 + bob, 9, 10, '#f4a261', 0, 3);
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy + 8 + bob);
    ctx.quadraticCurveTo(cx + 36, cy + 8 + bob, cx + 34, cy - 8 + bob);
    ctx.lineTo(cx + 28, cy + 2 + bob);
    ctx.closePath();
    strokeAndFill(ctx, '#fef3c7', 2.5);
    drawCirc(ctx, cx + 16, cy - 6 + bob, 3.5, '#ef4444', 2);
    return;
  }

  if (species === 'skunk') {
    // Striped puffy skunk!
    drawOval(ctx, cx - 18, cy - 8 + bob, 12, 22, '#18181b', -0.4, 3.2);
    drawOval(ctx, cx - 17, cy - 10 + bob, 5, 18, '#f8fafc', -0.4, 2);
    drawOval(ctx, cx + 2, cy + 12 + bob, 20, 14, '#18181b', 0, 3.2);
    drawOval(ctx, cx + 2, cy + 4 + bob, 16, 4, '#f8fafc', 0, 2);
    drawCirc(ctx, cx + 20, cy + 2 + bob, 12, '#18181b', 3);
    drawCirc(ctx, cx + 24, cy, 3, '#ef4444', 1.5);
    return;
  }

  if (species === 'goose_enemy') {
    // Long-necked furious goose!
    drawOval(ctx, cx - 8, cy + 14 + bob, 20, 13, '#f8fafc', 0, 3.2);
    drawOval(ctx, cx - 4, cy + 6 + bob - (frame === 1 ? 8 : 0), 14, 8, '#e2e8f0', -0.4, 2.8);
    // Neck + dark/white head
    ctx.strokeStyle = INK;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy + 8 + bob);
    ctx.quadraticCurveTo(cx + 16, cy - 8 + bob, cx + 12, cy - 22 + bob);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 8;
    ctx.stroke();
    drawCirc(ctx, cx + 14, cy - 24 + bob, 11, '#f8fafc', 3);
    drawOval(ctx, cx + 26, cy - 22 + bob, 10, 4.5, '#ff7e1a', 0, 2.6);
    drawCirc(ctx, cx + 17, cy - 26 + bob, 2.8, '#dc2626', 1.6);
    return;
  }

  if (species === 'hawk' || species === 'owl') {
    const wingY = frame === 1 ? -16 : 12;
    drawOval(ctx, cx - 14, cy - 8 + wingY * 0.5, 22, 9, def.color, frame === 1 ? -0.55 : 0.45, 3);
    drawOval(ctx, cx + 6, cy + bob, 18, 15, def.color, 0, 3.2);
    drawCirc(ctx, cx + 14, cy - 14 + bob, 13, def.color, 3);
    if (species === 'owl') {
      drawCirc(ctx, cx + 18, cy - 15 + bob, 5, '#fef08a', 2.2);
      drawCirc(ctx, cx + 19, cy - 15 + bob, 2, INK, 1);
    } else {
      drawCirc(ctx, cx + 18, cy - 16 + bob, 3.5, '#fde047', 2);
    }
    ctx.beginPath();
    ctx.moveTo(cx + 24, cy - 16 + bob);
    ctx.lineTo(cx + 34, cy - 12 + bob);
    ctx.lineTo(cx + 24, cy - 8 + bob);
    ctx.closePath();
    strokeAndFill(ctx, '#f59e0b', 2.4);
    return;
  }

  if (species === 'turtle') {
    drawOval(ctx, cx - 8 + stride * 0.5, 80, 7, 5, '#65a30d');
    drawOval(ctx, cx + 10 - stride * 0.5, 80, 7, 5, '#65a30d');
    drawOval(ctx, cx, cy + 8 + bob, 23, 18, '#3f6212', 0, 3.4);
    drawOval(ctx, cx, cy + 5 + bob, 14, 10, '#65a30d', 0, 2.4);
    drawCirc(ctx, cx + 24, cy + 4 + bob, 10, '#84cc16', 3);
    drawCirc(ctx, cx + 27, cy + 1 + bob, 2.8, '#ef4444', 1.6);
    return;
  }

  if (species === 'snake') {
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(cx - 22, 82);
    ctx.bezierCurveTo(cx - 6, 86, cx + 6, 46, cx + 16, 42 + bob);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#22c55e';
    ctx.stroke();
    drawCirc(ctx, cx + 20, 40 + bob, 10, '#16a34a', 2.8);
    drawCirc(ctx, cx + 23, 38 + bob, 2.6, '#fde047', 1.5);
    return;
  }

  // Fox, Coyote, Mink, Bobcat, Weasel, Fish, Duck Trooper
  drawOval(ctx, cx - 18, cy + 4 + bob, 15, 6, def.color, -0.35, 2.8);
  drawOval(ctx, cx - 10 + stride * 0.5, 82, 7, 5, def.accent);
  drawOval(ctx, cx + 10 - stride * 0.5, 82, 7, 5, def.accent);
  drawOval(ctx, cx, cy + 8 + bob, 19, 15, def.color, 0, 3.2);
  drawCirc(ctx, cx + 14, cy - 8 + bob, 14, def.color, 3.2);
  drawOval(ctx, cx + 24, cy - 4 + bob, 9, 5, def.accent, 0, 2.4);
  drawCirc(ctx, cx + 18, cy - 11 + bob, 3, '#fde047', 1.8);
}

export function regenerateSideScrollCharacter(
  scene: Phaser.Scene,
  charId: string,
  equippedCosmetics?: { hat: string | null; glasses: string | null; outfit: string | null; skin?: string | null }
): void {
  const char = CHARACTERS_BY_ID[charId] ?? [...CHARACTERS, RACCOON_REVENGE_CHAR].find((c) => c.id === charId);
  if (!char) return;
  const poses: DuckPose[] = [
    'idle_0',
    'idle_1',
    'run_0',
    'run_1',
    'run_2',
    'run_3',
    'jump',
    'fall',
    'crouch',
    'swim_0',
    'swim_1',
    'hurt',
    'victory',
  ];
  poses.forEach((pose) => {
    const key = `ss_char_${char.id}_${pose}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const [c, ctx] = mkCanvas(112, 112);
    drawSideScrollDuck(ctx, char, pose, equippedCosmetics);
    scene.textures.addCanvas(key, c);
  });
}

export function generateSideScrollTextures(scene: Phaser.Scene, onProgress?: (pct: number) => void): void {
  const addTex = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) return;
    const [c, ctx] = mkCanvas(w, h);
    draw(ctx);
    scene.textures.addCanvas(key, c);
  };

  // Characters (side-scroll multi-frame animations)
  const chars = [...CHARACTERS, RACCOON_REVENGE_CHAR];
  chars.forEach((char, idx) => {
    regenerateSideScrollCharacter(scene, char.id);
    if (onProgress) onProgress((idx / chars.length) * 0.3);
  });

  // Weapons
  WEAPONS.forEach((w) => {
    addTex(`ss_wep_${w.id}`, 72, 32, (ctx) => drawSideWeapon(ctx, w));
  });

  // Side-scroll Enemies (3 animation frames each)
  const enemyKeys = Object.keys(ENEMIES) as EnemySpecies[];
  enemyKeys.forEach((sp, idx) => {
    for (let f = 0; f < 3; f++) {
      addTex(`ss_enemy_${sp}_${f}`, 104, 104, (ctx) => drawSideScrollEnemy(ctx, sp, f));
    }
    if (onProgress) onProgress(0.3 + (idx / enemyKeys.length) * 0.35);
  });

  // Environmental Landmarks & Props (Reference Style!)
  addTex('ss_barn_red', 360, 290, (ctx) => {
    // Weathered Red Barn with White Duck Emblem & Open Doors with American Flag!
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, 280);
    ctx.lineTo(28, 125);
    ctx.lineTo(95, 52);
    ctx.lineTo(180, 18);
    ctx.lineTo(265, 52);
    ctx.lineTo(332, 125);
    ctx.lineTo(332, 280);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical weathered wood planks
    ctx.strokeStyle = 'rgba(20,13,7,0.38)';
    ctx.lineWidth = 2;
    for (let x = 44; x < 320; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 82);
      ctx.lineTo(x, 280);
      ctx.stroke();
    }

    // Barn Roof Trim
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(16, 130);
    ctx.lineTo(95, 50);
    ctx.lineTo(180, 14);
    ctx.lineTo(265, 50);
    ctx.lineTo(344, 130);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Painted White Duck Silhouette on Upper Barn Gable (reference image detail!)
    ctx.save();
    ctx.translate(180, 82);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.beginPath();
    ctx.ellipse(-2, 10, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(13, -6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -8);
    ctx.lineTo(30, -5);
    ctx.lineTo(20, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dark Interior Barn Opening + Warm Lantern Glow + American Flag!
    ctx.fillStyle = '#1c120b';
    ctx.fillRect(102, 140, 156, 140);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(102, 140, 156, 140);

    // Warm interior lantern halo
    const glow = ctx.createRadialGradient(132, 198, 4, 132, 198, 56);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(102, 142, 120, 120);

    // Hanging US Flag inside barn (reference detail!)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(156, 158, 76, 44);
    ctx.fillStyle = '#f8fafc';
    for (let s = 1; s < 7; s += 2) {
      ctx.fillRect(156, 158 + s * 6, 76, 5);
    }
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(156, 158, 32, 24);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(156, 158, 76, 44);

    // Left & right swung-open red barn doors
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(64, 142, 38, 138);
    ctx.strokeRect(64, 142, 38, 138);
    ctx.fillRect(258, 142, 38, 138);
    ctx.strokeRect(258, 142, 38, 138);
  });

  addTex('ss_silo', 110, 270, (ctx) => {
    const grad = ctx.createLinearGradient(18, 0, 92, 0);
    grad.addColorStop(0, '#64748b');
    grad.addColorStop(0.45, '#cbd5e1');
    grad.addColorStop(1, '#475569');
    ctx.fillStyle = grad;
    ctx.fillRect(18, 56, 74, 212);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(18, 56, 74, 212);
    // Dome cap
    ctx.beginPath();
    ctx.arc(55, 58, 37, Math.PI, 0);
    strokeAndFill(ctx, grad, 3.5);
    // Rings
    for (let y = 84; y < 260; y += 26) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(92, y);
      ctx.stroke();
    }
  });

  addTex('ss_windmill_tower', 120, 240, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(22, 236);
    ctx.lineTo(54, 18);
    ctx.lineTo(66, 18);
    ctx.lineTo(98, 236);
    ctx.moveTo(32, 180);
    ctx.lineTo(88, 180);
    ctx.moveTo(40, 120);
    ctx.lineTo(80, 120);
    ctx.moveTo(47, 68);
    ctx.lineTo(73, 68);
    ctx.stroke();
  });

  addTex('ss_windmill_blades', 130, 130, (ctx) => {
    const cx = 65;
    const cy = 65;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(-4, -56, 10, 44);
      ctx.strokeRect(-4, -56, 10, 44);
      ctx.restore();
    }
    drawCirc(ctx, cx, cy, 8, '#475569', 2.8);
  });

  addTex('ss_swamp_cabin', 280, 220, (ctx) => {
    // Stilted misty swamp shack
    ctx.fillStyle = '#4a321f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(46, 174, 16, 44);
    ctx.strokeRect(46, 174, 16, 44);
    ctx.fillRect(218, 174, 16, 44);
    ctx.strokeRect(218, 174, 16, 44);
    ctx.fillStyle = '#5c3f26';
    ctx.fillRect(36, 76, 208, 102);
    ctx.strokeRect(36, 76, 208, 102);
    ctx.beginPath();
    ctx.moveTo(16, 82);
    ctx.lineTo(140, 18);
    ctx.lineTo(264, 82);
    ctx.closePath();
    strokeAndFill(ctx, '#334155', 3.5);
    // Glowing window
    ctx.fillStyle = '#facc15';
    ctx.fillRect(156, 104, 38, 36);
    ctx.strokeRect(156, 104, 38, 36);
  });

  addTex('ss_factory_neon', 320, 280, (ctx) => {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillRect(24, 62, 272, 214);
    ctx.strokeRect(24, 62, 272, 214);
    // Smokestacks
    ctx.fillStyle = '#334155';
    ctx.fillRect(58, 14, 34, 52);
    ctx.strokeRect(58, 14, 34, 52);
    ctx.fillRect(220, 22, 34, 44);
    ctx.strokeRect(220, 22, 34, 44);
    // Neon Pink/Cyan Sign
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(66, 88, 188, 34);
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 3;
    ctx.strokeRect(66, 88, 188, 34);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(66, 152, 48, 36);
    ctx.fillRect(204, 152, 48, 36);
  });

  addTex('ss_military_bunker', 330, 220, (ctx) => {
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, 216);
    ctx.lineTo(44, 72);
    ctx.lineTo(286, 72);
    ctx.lineTo(308, 216);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Slit bunker visor
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(72, 104, 186, 28);
    ctx.strokeRect(72, 104, 186, 28);
    // Caution stripes
    ctx.fillStyle = '#facc15';
    ctx.fillRect(72, 148, 186, 14);
    ctx.strokeRect(72, 148, 186, 14);
  });

  // Destructibles & Collectibles (Reference Style!)
  addTex('ss_hay_bale', 88, 66, (ctx) => {
    const grad = ctx.createLinearGradient(0, 6, 0, 60);
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(4, 6, 80, 54, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(26, 6);
    ctx.lineTo(26, 60);
    ctx.moveTo(62, 6);
    ctx.lineTo(62, 60);
    ctx.stroke();
  });

  addTex('ss_crate_wood', 64, 64, (ctx) => {
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.fillRect(4, 4, 56, 56);
    ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(11, 11, 42, 42);
    ctx.strokeRect(11, 11, 42, 42);
    ctx.beginPath();
    ctx.moveTo(11, 11);
    ctx.lineTo(53, 53);
    ctx.moveTo(53, 11);
    ctx.lineTo(11, 53);
    ctx.stroke();
  });

  addTex('ss_barrel_explosive', 56, 70, (ctx) => {
    const grad = ctx.createLinearGradient(8, 0, 48, 0);
    grad.addColorStop(0, '#991b1b');
    grad.addColorStop(0.45, '#ef4444');
    grad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(8, 6, 40, 58, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(6, 20, 44, 5);
    ctx.strokeRect(6, 20, 44, 5);
    ctx.fillRect(6, 46, 44, 5);
    ctx.strokeRect(6, 46, 44, 5);
    // White Skull & Crossbones!
    drawCirc(ctx, 28, 33, 7, '#f8fafc', 1.8);
    ctx.fillStyle = '#140d07';
    ctx.fillRect(24, 31, 2.5, 2.5);
    ctx.fillRect(29.5, 31, 2.5, 2.5);
  });

  addTex('ss_golden_egg', 44, 54, (ctx) => {
    const glow = ctx.createRadialGradient(22, 27, 4, 22, 27, 24);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 44, 54);

    const eggGrad = ctx.createRadialGradient(17, 20, 2, 22, 28, 16);
    eggGrad.addColorStop(0, '#fef9c3');
    eggGrad.addColorStop(0.55, '#facc15');
    eggGrad.addColorStop(1, '#b45309');
    ctx.beginPath();
    ctx.ellipse(22, 29, 13, 17, 0, 0, Math.PI * 2);
    strokeAndFill(ctx, eggGrad, 3);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(17, 21, 3, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  });

  addTex('ss_checkpoint_off', 56, 108, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(24, 16, 8, 88);
    ctx.strokeRect(24, 16, 8, 88);
    drawCirc(ctx, 28, 14, 7, '#94a3b8', 2.8);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(28, 66, 22, 16);
    ctx.strokeRect(28, 66, 22, 16);
  });

  addTex('ss_checkpoint_on', 56, 108, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(24, 16, 8, 88);
    ctx.strokeRect(24, 16, 8, 88);
    drawCirc(ctx, 28, 14, 7, '#facc15', 2.8);
    ctx.beginPath();
    ctx.moveTo(30, 20);
    ctx.lineTo(54, 29);
    ctx.lineTo(30, 38);
    ctx.closePath();
    strokeAndFill(ctx, '#22c55e', 2.6);
  });

  addTex('ss_cattails', 60, 100, (ctx) => {
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, 98);
    ctx.quadraticCurveTo(16, 56, 18, 22);
    ctx.moveTo(40, 98);
    ctx.quadraticCurveTo(44, 58, 42, 26);
    ctx.stroke();
    drawOval(ctx, 18, 24, 5, 13, '#78350f', 0, 2.4);
    drawOval(ctx, 42, 28, 5, 12, '#78350f', 0, 2.4);
  });

  addTex('ss_lilypad', 76, 24, (ctx) => {
    drawOval(ctx, 38, 12, 34, 8, '#4d7c0f', 0, 2.8);
  });

  // Combat VFX: Muzzle Flash, Brass Casings, Explosions, Power-ups
  addTex('ss_muzzle_flash', 68, 42, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(2, 21);
    ctx.lineTo(26, 7);
    ctx.lineTo(20, 16);
    ctx.lineTo(66, 21);
    ctx.lineTo(20, 26);
    ctx.lineTo(26, 35);
    ctx.closePath();
    strokeAndFill(ctx, '#f97316', 2);
    ctx.beginPath();
    ctx.moveTo(4, 21);
    ctx.lineTo(44, 21);
    ctx.lineTo(18, 15);
    ctx.closePath();
    ctx.fillStyle = '#fef08a';
    ctx.fill();
  });

  addTex('ss_casing', 14, 7, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(1, 1, 12, 5);
    ctx.strokeRect(1, 1, 12, 5);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(1, 1, 3, 5);
  });

  addTex('ss_explosion_0', 120, 120, (ctx) => {
    drawCirc(ctx, 60, 60, 48, '#ef4444', 3.5);
    drawCirc(ctx, 60, 60, 32, '#f97316', 0);
    drawCirc(ctx, 60, 60, 18, '#fef08a', 0);
  });

  addTex('pickup_invincible', 34, 34, (ctx) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 14 : 6;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(17 + Math.cos(a) * r, 17 + Math.sin(a) * r);
      else ctx.lineTo(17 + Math.cos(a) * r, 17 + Math.sin(a) * r);
    }
    ctx.closePath();
    strokeAndFill(ctx, '#facc15', 2.6);
  });

  addTex('pickup_speed', 34, 34, (ctx) => {
    drawCirc(ctx, 17, 17, 13, '#38bdf8', 2.6);
    ctx.beginPath();
    ctx.moveTo(19, 6);
    ctx.lineTo(10, 18);
    ctx.lineTo(16, 18);
    ctx.lineTo(14, 28);
    ctx.lineTo(24, 15);
    ctx.lineTo(18, 15);
    ctx.closePath();
    strokeAndFill(ctx, '#fde047', 2);
  });

  addTex('pickup_upgrade', 34, 34, (ctx) => {
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(5, 5, 24, 24);
    ctx.strokeRect(5, 5, 24, 24);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(14, 9, 6, 16);
    ctx.fillRect(9, 14, 16, 6);
  });

  if (onProgress) onProgress(1);
}
