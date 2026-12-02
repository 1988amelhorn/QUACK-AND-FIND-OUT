import Phaser from 'phaser';
import { CHARACTERS, CHARACTERS_BY_ID, RACCOON_REVENGE_CHAR } from '../data/characters';
import { BOSSES, ENEMIES } from '../data/enemies';
import { BossDef, DuckCharacterDef, EnemySpecies } from '../types';
import { generateSideScrollTextures, regenerateSideScrollCharacter } from './SideScrollArtist';

const INK = '#1a1109';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [c, ctx];
}

function toCss(c: string | number): string {
  return typeof c === 'number' ? `#${(c & 0xffffff).toString(16).padStart(6, '0')}` : c;
}

function inkCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | number, lineWidth = 3.2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = toCss(fill);
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function inkEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | number,
  rot = 0,
  lineWidth = 3.2
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = toCss(fill);
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

export function drawDuckToContext(
  ctx: CanvasRenderingContext2D,
  char: DuckCharacterDef,
  frame: number,
  state: 'normal' | 'hurt' | 'rage' = 'normal',
  equippedCosmetics?: { hat: string | null; glasses: string | null; outfit: string | null; skin?: string | null }
): void {
  const cx = 48;
  const cy = 50;
  const waddleY = frame % 2 === 1 ? -2.5 : 1.5;
  const footSwing = frame === 1 ? 5 : frame === 3 ? -5 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(26,17,9,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 28, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (char.isRaccoon) {
    // Bandit Rocco for Raccoon Revenge
    inkEllipse(ctx, cx - 14, cy + 16, 12, 6, '#52525b', -0.4);
    inkEllipse(ctx, cx - 7, cy + 22 + footSwing * 0.4, 7, 5, '#27272a');
    inkEllipse(ctx, cx + 8, cy + 22 - footSwing * 0.4, 7, 5, '#27272a');
    inkEllipse(ctx, cx, cy + 7 + waddleY, 17, 16, '#6b7280');
    inkCircle(ctx, cx, cy - 11 + waddleY, 16, '#71717a');
    // Bandit mask
    inkEllipse(ctx, cx, cy - 11 + waddleY, 13, 6, '#18181b', 0, 2.4);
    // Angry eyes
    inkCircle(ctx, cx - 5, cy - 12 + waddleY, 3, '#fef08a', 2);
    inkCircle(ctx, cx + 5, cy - 12 + waddleY, 3, '#fef08a', 2);
    inkEllipse(ctx, cx, cy - 4 + waddleY, 6, 4, '#d1d5db', 0, 2);
    inkCircle(ctx, cx, cy - 5 + waddleY, 2.4, '#18181b', 1.5);
    return;
  }

  const skin = equippedCosmetics?.skin ?? null;
  let featherColor = char.primaryColor;
  if (skin === 'skin_golden_pete') featherColor = '#fef08a';
  else if (skin === 'skin_ninja_pete') featherColor = '#1e1b4b';
  else if (skin === 'skin_robotic_pete') featherColor = '#cbd5e1';

  // Oversized webbed feet
  inkEllipse(ctx, cx - 10, cy + 24 + footSwing, 9, 5.5, '#ff7e1a', -0.2);
  inkEllipse(ctx, cx + 10, cy + 24 - footSwing, 9, 5.5, '#ff7e1a', 0.2);

  // Messy tail feathers
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 6 + waddleY);
  ctx.lineTo(cx - 29, cy - 3 + waddleY);
  ctx.lineTo(cx - 24, cy + 8 + waddleY);
  ctx.lineTo(cx - 31, cy + 14 + waddleY);
  ctx.closePath();
  ctx.fillStyle = featherColor;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Body (rounded cartoon torso)
  let bodyColor = featherColor;
  if (skin === 'skin_king_duck') bodyColor = '#7e22ce';
  if (skin === 'skin_cowboy_pete') bodyColor = '#92400e';
  if (skin === 'skin_rambo_pete') bodyColor = '#365314';
  if (equippedCosmetics?.outfit === 'outfit_camo') bodyColor = '#4d7c0f';
  if (equippedCosmetics?.outfit === 'outfit_tux' || equippedCosmetics?.outfit === 'outfit_sandwich_king') bodyColor = '#1f2937';
  if (equippedCosmetics?.outfit === 'outfit_employee') bodyColor = '#18181b';
  if (equippedCosmetics?.outfit === 'outfit_gold') bodyColor = '#f59e0b';

  const bodyRy = char.id === 'canadian_goose' ? 19 : 16;
  inkEllipse(ctx, cx, cy + 8 + waddleY, 18, bodyRy, bodyColor);

  if (equippedCosmetics?.outfit === 'outfit_sandwich_king') {
    // Red executive tie
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 2 + waddleY);
    ctx.lineTo(cx + 3, cy - 2 + waddleY);
    ctx.lineTo(cx + 4, cy + 16 + waddleY);
    ctx.lineTo(cx, cy + 21 + waddleY);
    ctx.lineTo(cx - 4, cy + 16 + waddleY);
    ctx.closePath();
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (equippedCosmetics?.outfit === 'outfit_employee') {
    // Store name tag
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx + 3, cy + 2 + waddleY, 10, 6);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.strokeRect(cx + 3, cy + 2 + waddleY, 10, 6);
  }

  // Mini ammunition belt across chest
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy + 2 + waddleY);
  ctx.lineTo(cx + 14, cy + 15 + waddleY);
  ctx.stroke();
  for (let b = -1; b <= 2; b++) {
    inkEllipse(ctx, cx + b * 6 - 2, cy + 6 + b * 2.5 + waddleY, 2.3, 4, '#facc15', 0.35, 1.6);
  }

  if (equippedCosmetics?.outfit === 'outfit_legend_necklace') {
    // Giant chunky gold LEGEND medallion
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + 1, cy - 1 + waddleY, 11, 0.25, Math.PI - 0.25);
    ctx.stroke();
    inkCircle(ctx, cx + 1, cy + 11 + waddleY, 7.5, '#facc15', 2.4);
  }

  // Wing
  inkEllipse(ctx, cx - 12, cy + 9 + waddleY, 7, 11, featherColor, 0.35, 2.8);

  // Oversized head
  const headY = char.id === 'canadian_goose' ? cy - 18 + waddleY : cy - 12 + waddleY;
  const headColor = char.id === 'canadian_goose' ? '#1c1917' : featherColor;
  inkCircle(ctx, cx, headY, 17, headColor, 3.4);

  // Messy tuft feathers on head
  if (state === 'rage') {
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath();
      ctx.moveTo(cx + t * 5, headY - 14);
      ctx.lineTo(cx + t * 8, headY - 27);
      ctx.lineTo(cx + t * 5 + 4, headY - 14);
      ctx.fillStyle = headColor;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 4, headY - 16);
    ctx.lineTo(cx - 9, headY - 24);
    ctx.lineTo(cx, headY - 17);
    ctx.lineTo(cx + 4, headY - 25);
    ctx.lineTo(cx + 6, headY - 16);
    ctx.fillStyle = headColor;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // Headband / hat
  const hat =
    equippedCosmetics?.hat ??
    (skin === 'skin_king_duck'
      ? 'hat_crown'
      : skin === 'skin_cowboy_pete'
        ? 'hat_cowboy'
        : skin === 'skin_rambo_pete' || skin === 'skin_ninja_pete'
          ? 'hat_red_bandana'
          : char.hatStyle);
  if (equippedCosmetics?.outfit === 'outfit_sandwich_king' && !equippedCosmetics?.hat) {
    // Toasted bread slice balanced on head
    ctx.fillStyle = '#b45309';
    ctx.fillRect(cx - 15, headY - 26, 30, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(cx - 15, headY - 26, 30, 14);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx - 12, headY - 23, 24, 9);
  }
  if (hat === 'bandana' || hat === 'rambo_bandana' || hat === 'hat_red_bandana') {
    ctx.fillStyle = toCss(char.accentColor);
    ctx.fillRect(cx - 17, headY - 11, 34, 7);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.strokeRect(cx - 17, headY - 11, 34, 7);
    // Flowing bandana tails
    ctx.beginPath();
    ctx.moveTo(cx - 17, headY - 8);
    ctx.lineTo(cx - 29, headY - 14 + (frame % 2) * 3);
    ctx.lineTo(cx - 26, headY - 4 + (frame % 2) * 2);
    ctx.closePath();
    ctx.fillStyle = toCss(char.accentColor);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'hat_pink_visor') {
    inkEllipse(ctx, cx + 4, headY - 11, 20, 5.5, '#ec4899', 0, 2.6);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(cx - 15, headY - 16, 30, 6);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.strokeRect(cx - 15, headY - 16, 30, 6);
  } else if (hat === 'hat_cowboy' || hat === 'cowboy') {
    inkEllipse(ctx, cx, headY - 14, 23, 5, '#92400e', 0, 2.8);
    inkEllipse(ctx, cx, headY - 21, 13, 8, '#b45309', 0, 2.8);
  } else if (hat === 'hat_crown') {
    ctx.beginPath();
    ctx.moveTo(cx - 13, headY - 13);
    ctx.lineTo(cx - 15, headY - 27);
    ctx.lineTo(cx - 5, headY - 19);
    ctx.lineTo(cx, headY - 29);
    ctx.lineTo(cx + 5, headY - 19);
    ctx.lineTo(cx + 15, headY - 27);
    ctx.lineTo(cx + 13, headY - 13);
    ctx.closePath();
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (hat === 'hat_propeller') {
    inkEllipse(ctx, cx, headY - 15, 14, 7, '#3b82f6', 0, 2.6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 12, headY - 24, 24, 3);
  } else if (hat === 'hat_trash_helmet') {
    inkEllipse(ctx, cx, headY - 13, 19, 8, '#9ca3af', 0, 2.8);
  } else if (hat === 'vader') {
    inkCircle(ctx, cx, headY - 4, 19, '#18181b', 3);
  } else if (hat === 'afro') {
    inkCircle(ctx, cx, headY - 13, 19, '#312e81', 3);
  }

  // Expressive Eyes
  const eyeRadius = state === 'rage' ? 5.2 : 4.2;
  inkCircle(ctx, cx - 5.5, headY - 2, eyeRadius, state === 'rage' ? '#fef08a' : '#ffffff', 2.2);
  inkCircle(ctx, cx + 6.5, headY - 2, eyeRadius, state === 'rage' ? '#fef08a' : '#ffffff', 2.2);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx - 4.5, headY - 2, 1.9, 0, Math.PI * 2);
  ctx.arc(cx + 7.5, headY - 2, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Angry eyebrows
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(cx - 11, headY - 8);
  ctx.lineTo(cx - 1, headY - 5);
  ctx.moveTo(cx + 12, headY - 8);
  ctx.lineTo(cx + 2, headY - 5);
  ctx.stroke();

  // Glasses cosmetic
  const glasses = equippedCosmetics?.glasses;
  if (glasses === 'glasses_aviator' || char.id === 'duck_wick') {
    inkEllipse(ctx, cx - 5, headY - 2, 6, 4.5, '#111827', 0, 2);
    inkEllipse(ctx, cx + 7, headY - 2, 6, 4.5, '#111827', 0, 2);
  } else if (glasses === 'glasses_star') {
    inkCircle(ctx, cx - 5, headY - 2, 5.5, '#ec4899', 2);
    inkCircle(ctx, cx + 7, headY - 2, 5.5, '#ec4899', 2);
  } else if (glasses === 'glasses_monocle') {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx + 7, headY - 2, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Exaggerated cartoon orange bill
  inkEllipse(ctx, cx + 6, headY + 7, 13, 6.5, '#ff7e1a', 0.08, 3);
  ctx.beginPath();
  ctx.moveTo(cx - 4, headY + 7);
  ctx.quadraticCurveTo(cx + 8, headY + 10, cx + 17, headY + 6);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Disheveled band-aid / swirl when injured
  if (state === 'hurt') {
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(cx - 9, headY + 4);
    ctx.rotate(-0.4);
    ctx.fillRect(-5, -2.5, 10, 5);
    ctx.strokeRect(-5, -2.5, 10, 5);
    ctx.restore();
  }
}

function drawEnemyToContext(ctx: CanvasRenderingContext2D, species: EnemySpecies, frame: number): void {
  const cx = 40;
  const cy = 42;
  const bob = frame === 1 ? -2.5 : 1.5;

  // Shadow
  ctx.fillStyle = 'rgba(26,17,9,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 23, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const def = ENEMIES[species];

  switch (species) {
    case 'raccoon':
    case 'raccoon_armored': {
      // Striped tail
      inkEllipse(ctx, cx - 15, cy + 12, 13, 6, '#6b7280', -0.45);
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + 9);
      ctx.lineTo(cx - 14, cy + 16);
      ctx.stroke();

      // Body
      inkEllipse(ctx, cx, cy + 8 + bob, 16, 15, def.color);
      // Head + pointy ears
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy - 16 + bob);
      ctx.lineTo(cx - 16, cy - 27 + bob);
      ctx.lineTo(cx - 5, cy - 20 + bob);
      ctx.lineTo(cx + 5, cy - 20 + bob);
      ctx.lineTo(cx + 16, cy - 27 + bob);
      ctx.lineTo(cx + 13, cy - 16 + bob);
      ctx.fillStyle = toCss(def.color);
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      inkCircle(ctx, cx, cy - 10 + bob, 14, def.color);
      // Bandit eye mask
      inkEllipse(ctx, cx, cy - 11 + bob, 12, 5.5, '#18181b', 0, 2);
      inkCircle(ctx, cx - 4.5, cy - 11 + bob, 2.8, '#fde047', 1.5);
      inkCircle(ctx, cx + 4.5, cy - 11 + bob, 2.8, '#fde047', 1.5);
      // Snout
      inkEllipse(ctx, cx, cy - 4 + bob, 6, 4, '#e5e7eb', 0, 2);
      inkCircle(ctx, cx, cy - 5 + bob, 2, INK, 1);

      if (species === 'raccoon_armored') {
        // Trash can lid shield + helmet
        inkEllipse(ctx, cx, cy - 20 + bob, 13, 6, '#d1d5db', 0, 2.6);
        inkCircle(ctx, cx + 13, cy + 7 + bob, 11, '#9ca3af', 3);
        inkCircle(ctx, cx + 13, cy + 7 + bob, 3, '#4b5563', 2);
      }
      break;
    }
    case 'fox': {
      inkEllipse(ctx, cx - 16, cy + 10, 14, 6, '#ea580c', -0.35);
      inkCircle(ctx, cx - 24, cy + 7, 5, '#fff7ed', 2.4);
      inkEllipse(ctx, cx, cy + 8 + bob, 15, 13, '#ea580c');
      // Pointy fox ears
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 14 + bob);
      ctx.lineTo(cx - 16, cy - 29 + bob);
      ctx.lineTo(cx - 3, cy - 20 + bob);
      ctx.lineTo(cx + 3, cy - 20 + bob);
      ctx.lineTo(cx + 16, cy - 29 + bob);
      ctx.lineTo(cx + 12, cy - 14 + bob);
      ctx.fillStyle = '#ea580c';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      inkCircle(ctx, cx, cy - 10 + bob, 14, '#ea580c');
      inkEllipse(ctx, cx + 3, cy - 5 + bob, 9, 5, '#fff7ed', 0, 2.2);
      inkCircle(ctx, cx + 10, cy - 5 + bob, 2.5, INK, 1);
      inkCircle(ctx, cx - 4, cy - 12 + bob, 3, '#fef08a', 2);
      inkCircle(ctx, cx + 5, cy - 12 + bob, 3, '#fef08a', 2);
      break;
    }
    case 'coyote': {
      inkEllipse(ctx, cx - 14, cy + 11, 13, 5, '#a8a29e', -0.4);
      inkEllipse(ctx, cx, cy + 8 + bob, 15, 14, '#c29b61');
      inkCircle(ctx, cx, cy - 10 + bob, 14, '#c29b61');
      // Tall scruffy ears
      inkEllipse(ctx, cx - 8, cy - 23 + bob, 4, 9, '#a16207', -0.2);
      inkEllipse(ctx, cx + 8, cy - 23 + bob, 4, 9, '#a16207', 0.2);
      inkEllipse(ctx, cx + 5, cy - 6 + bob, 9, 4.5, '#e7e5e4', 0, 2);
      inkCircle(ctx, cx - 4, cy - 12 + bob, 3, '#fca5a5', 2);
      inkCircle(ctx, cx + 5, cy - 12 + bob, 3, '#fca5a5', 2);
      break;
    }
    case 'owl':
    case 'hawk': {
      const wingSpread = frame === 1 ? 24 : 18;
      inkEllipse(ctx, cx - wingSpread * 0.65, cy + bob, 14, 7, def.color, -0.35);
      inkEllipse(ctx, cx + wingSpread * 0.65, cy + bob, 14, 7, def.color, 0.35);
      inkEllipse(ctx, cx, cy + 3 + bob, 14, 16, def.color);
      inkCircle(ctx, cx, cy - 11 + bob, 14, def.color);
      if (species === 'owl') {
        inkCircle(ctx, cx - 5.5, cy - 11 + bob, 5.5, '#fef3c7', 2.4);
        inkCircle(ctx, cx + 5.5, cy - 11 + bob, 5.5, '#fef3c7', 2.4);
        inkCircle(ctx, cx - 5.5, cy - 11 + bob, 2.2, INK, 1);
        inkCircle(ctx, cx + 5.5, cy - 11 + bob, 2.2, INK, 1);
      } else {
        inkCircle(ctx, cx - 4, cy - 12 + bob, 3, '#fde047', 2);
        inkCircle(ctx, cx + 5, cy - 12 + bob, 3, '#fde047', 2);
      }
      // Sharp beak
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 7 + bob);
      ctx.lineTo(cx + 4, cy - 7 + bob);
      ctx.lineTo(cx, cy + 1 + bob);
      ctx.closePath();
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }
    case 'turtle': {
      // Spiked moss shell
      inkCircle(ctx, cx, cy + 4 + bob, 19, '#3f6212', 3.4);
      inkCircle(ctx, cx, cy + 4 + bob, 12, '#65a30d', 2.4);
      inkCircle(ctx, cx + 16, cy - 4 + bob, 8, '#84cc16', 2.8);
      inkCircle(ctx, cx + 19, cy - 6 + bob, 2.5, '#fef08a', 1.6);
      break;
    }
    case 'alligator': {
      inkEllipse(ctx, cx - 18, cy + 6 + bob, 16, 7, '#15803d', -0.2);
      inkEllipse(ctx, cx, cy + 4 + bob, 20, 14, '#166534');
      inkEllipse(ctx, cx + 17, cy - 2 + bob, 14, 8, '#15803d', 0, 3);
      // Ridged teeth
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 12, cy + 3 + bob, 4, 4);
      ctx.fillRect(cx + 20, cy + 3 + bob, 4, 4);
      inkCircle(ctx, cx + 10, cy - 8 + bob, 4, '#bef264', 2.2);
      inkCircle(ctx, cx + 10, cy - 8 + bob, 1.5, INK, 1);
      break;
    }
    case 'snake': {
      ctx.lineWidth = 11;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + 12);
      ctx.bezierCurveTo(cx - 6, cy + 20, cx + 10, cy - 2, cx + 4, cy - 12 + bob);
      ctx.stroke();
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#22c55e';
      ctx.stroke();
      inkCircle(ctx, cx + 6, cy - 14 + bob, 9, '#16a34a', 2.8);
      // Forked tongue
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + 14, cy - 13 + bob);
      ctx.lineTo(cx + 22, cy - 13 + bob);
      ctx.stroke();
      inkCircle(ctx, cx + 8, cy - 17 + bob, 2.5, '#fde047', 1.5);
      break;
    }
    case 'mink':
    case 'weasel': {
      inkEllipse(ctx, cx - 13, cy + 10 + bob, 12, 4.5, def.color, -0.3);
      inkEllipse(ctx, cx, cy + 6 + bob, 11, 15, def.color);
      inkCircle(ctx, cx + 2, cy - 11 + bob, 11, def.color);
      inkEllipse(ctx, cx + 3, cy + 2 + bob, 6, 9, def.accent, 0, 1.8);
      inkCircle(ctx, cx - 2, cy - 13 + bob, 2.4, '#ffffff', 1.5);
      inkCircle(ctx, cx + 6, cy - 13 + bob, 2.4, '#ffffff', 1.5);
      break;
    }
    case 'bobcat': {
      inkEllipse(ctx, cx, cy + 8 + bob, 17, 14, '#d97706');
      inkCircle(ctx, cx, cy - 10 + bob, 15, '#d97706');
      // Tufted lynx ears
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy - 18 + bob);
      ctx.lineTo(cx - 15, cy - 30 + bob);
      ctx.lineTo(cx - 4, cy - 22 + bob);
      ctx.moveTo(cx + 11, cy - 18 + bob);
      ctx.lineTo(cx + 15, cy - 30 + bob);
      ctx.lineTo(cx + 4, cy - 22 + bob);
      ctx.fillStyle = '#292524';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      inkCircle(ctx, cx - 5, cy - 11 + bob, 3, '#fde047', 2);
      inkCircle(ctx, cx + 5, cy - 11 + bob, 3, '#fde047', 2);
      break;
    }
    case 'fish': {
      // Toothed predatory bass
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + bob);
      ctx.lineTo(cx - 28, cy - 11 + bob);
      ctx.lineTo(cx - 28, cy + 11 + bob);
      ctx.closePath();
      ctx.fillStyle = '#0369a1';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      inkEllipse(ctx, cx, cy + bob, 18, 12, '#0284c7');
      inkCircle(ctx, cx + 10, cy - 3 + bob, 3.5, '#fef08a', 2);
      inkCircle(ctx, cx + 11, cy - 3 + bob, 1.4, INK, 1);
      break;
    }
    case 'duck_trooper': {
      inkEllipse(ctx, cx, cy + 8 + bob, 14, 13, '#ffffff');
      inkCircle(ctx, cx, cy - 10 + bob, 13, '#ffffff');
      inkEllipse(ctx, cx + 5, cy - 6 + bob, 9, 4.5, '#f97316', 0, 2.4);
      inkCircle(ctx, cx - 3, cy - 13 + bob, 2.8, '#ffffff', 1.8);
      inkCircle(ctx, cx + 5, cy - 13 + bob, 2.8, '#ffffff', 1.8);
      break;
    }
  }
}

type BossAnimPose = 'walk0' | 'walk1' | 'attack' | 'stunned' | 'special' | 'defeat';

function drawBossToContext(
  ctx: CanvasRenderingContext2D,
  boss: BossDef,
  frame: number,
  pose: BossAnimPose = frame === 1 ? 'walk1' : 'walk0'
): void {
  const cx = 72;
  const cy = 74;
  const bob = pose === 'walk1' ? -3.5 : pose === 'attack' ? -5 : pose === 'stunned' ? 3 : 1.5;

  ctx.fillStyle = 'rgba(26,17,9,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 44, 38, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (boss.style === 'the_legend') {
    // Red boxing shorts
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 22, cy + 16 + bob, 44, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(cx - 22, cy + 16 + bob, 44, 22);
    // White boxing belt
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 22, cy + 12 + bob, 44, 8);
    ctx.strokeRect(cx - 22, cy + 12 + bob, 44, 8);
    // Muscular chest & shoulders
    inkEllipse(ctx, cx, cy - 2 + bob, 30, 22, '#c68b59', 0, 4);
    // Chunky gold LEGEND chain & medallion
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy - 12 + bob, 16, 0.25, Math.PI - 0.25);
    ctx.stroke();
    inkCircle(ctx, cx, cy + 5 + bob, 11, '#facc15', 3);
    ctx.fillStyle = '#1a1109';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEG', cx, cy + 8 + bob);
    // Bald head with highlight sheen
    inkCircle(ctx, cx, cy - 32 + bob, 20, '#c68b59', 4);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy - 42 + bob, 7, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Beard stubble & smirk
    inkEllipse(ctx, cx, cy - 23 + bob, 13, 7, '#292524', 0, 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 6, cy - 24 + bob, 12, 3);
    // Glasses
    ctx.fillStyle = '#111827';
    ctx.fillRect(cx - 15, cy - 37 + bob, 12, 7);
    ctx.fillRect(cx + 3, cy - 37 + bob, 12, 7);
    ctx.fillRect(cx - 3, cy - 35 + bob, 6, 3);
    if (pose === 'stunned' || pose === 'defeat') {
      inkCircle(ctx, cx - 12, cy - 55 + bob, 4, '#facc15', 2);
      inkCircle(ctx, cx + 12, cy - 55 + bob, 4, '#facc15', 2);
    }
    // Red boxing gloves
    const punchOffset = pose === 'attack' ? 14 : pose === 'special' ? -8 : 0;
    inkCircle(ctx, cx - 32, cy - 4 + bob - punchOffset * 0.4, 14, '#ef4444', 3.6);
    inkCircle(ctx, cx + 32 + punchOffset, cy - 6 + bob, 15, '#ef4444', 3.6);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 38, cy + 4 + bob, 12, 5);
    ctx.fillRect(cx + 26 + punchOffset, cy + 3 + bob, 12, 5);
    return;
  }

  if (boss.style === 'diane') {
    // Long flowing dark dreadlocks behind head
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 6.5;
    for (let d = -3; d <= 3; d++) {
      ctx.beginPath();
      ctx.moveTo(cx + d * 6, cy - 36 + bob);
      ctx.quadraticCurveTo(cx + d * 10 + (pose === 'special' ? -8 : 0), cy - 10 + bob, cx + d * 11, cy + 8 + bob);
      ctx.stroke();
    }
    // Black employee polo shirt
    inkEllipse(ctx, cx, cy + 12 + bob, 27, 26, '#18181b', 0, 4);
    // Yellow employee name tag
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 18, cy - 2 + bob, 14, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 18, cy - 2 + bob, 14, 8);
    // Head
    inkCircle(ctx, cx, cy - 24 + bob, 20, '#8d5524', 4);
    // Top dreadlocks crown
    for (let d = -2; d <= 2; d++) {
      inkEllipse(ctx, cx + d * 7, cy - 42 + bob, 5, 8, '#27272a', d * 0.25, 2.5);
    }
    // Sharp Glasses
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.fillRect(cx - 15, cy - 30 + bob, 12, 8);
    ctx.strokeRect(cx - 15, cy - 30 + bob, 12, 8);
    ctx.fillRect(cx + 3, cy - 30 + bob, 12, 8);
    ctx.strokeRect(cx + 3, cy - 30 + bob, 12, 8);
    ctx.fillStyle = INK;
    ctx.fillRect(cx - 10, cy - 27 + bob, 4, 4);
    ctx.fillRect(cx + 7, cy - 27 + bob, 4, 4);
    // Determined mouth
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 13 + bob);
    ctx.lineTo(cx + 6, cy - 13 + bob);
    ctx.stroke();
    // Barcode scanner & coupon stack in hands
    ctx.fillStyle = pose === 'attack' || pose === 'special' ? '#06b6d4' : '#f97316';
    ctx.fillRect(cx + 22, cy - 6 + bob, 18, 12);
    ctx.strokeRect(cx + 22, cy - 6 + bob, 18, 12);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(cx - 38, cy - 2 + bob, 16, 12);
    ctx.strokeRect(cx - 38, cy - 2 + bob, 16, 12);
    if (pose === 'stunned' || pose === 'defeat') {
      inkCircle(ctx, cx - 10, cy - 54 + bob, 4, '#06b6d4', 2);
      inkCircle(ctx, cx + 10, cy - 54 + bob, 4, '#facc15', 2);
    }
    return;
  }

  if (boss.style === 'throat_goat_josh') {
    // Long flowing brown wavy hair behind horns & head
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 26 + bob);
    ctx.quadraticCurveTo(cx - 42, cy - 2 + bob, cx - 32, cy + 20 + bob);
    ctx.lineTo(cx + 32, cy + 20 + bob);
    ctx.quadraticCurveTo(cx + 42, cy - 2 + bob, cx + 26, cy - 26 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Goat torso + colorful Smoothie Shop Apron
    inkEllipse(ctx, cx, cy + 16 + bob, 32, 27, '#d6d3d1', 0, 4);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(cx - 20, cy + 2 + bob, 40, 34);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 20, cy + 2 + bob, 40, 34);
    // Fruit badge on apron
    inkCircle(ctx, cx, cy + 18 + bob, 8, '#facc15', 2.4);

    // Curved goat horns
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx - 18, cy - 36 + bob, 14, Math.PI * 0.65, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 18, cy - 36 + bob, 14, -Math.PI * 0.65, Math.PI * 0.35);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 18, cy - 36 + bob, 14, Math.PI * 0.65, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 18, cy - 36 + bob, 14, -Math.PI * 0.65, Math.PI * 0.35);
    ctx.stroke();

    // Goat ears + shiny gold hoop earrings
    inkEllipse(ctx, cx - 24, cy - 20 + bob, 10, 5, '#e2e8f0', -0.35, 3);
    inkEllipse(ctx, cx + 24, cy - 20 + bob, 10, 5, '#e2e8f0', 0.35, 3);
    inkCircle(ctx, cx - 29, cy - 14 + bob, 4, '#facc15', 2);
    inkCircle(ctx, cx + 29, cy - 14 + bob, 4, '#facc15', 2);

    // Goat head
    inkCircle(ctx, cx, cy - 18 + bob, 22, '#e2e8f0', 4);

    // Iconic Bright Pink Visor
    inkEllipse(ctx, cx, cy - 33 + bob, 26, 7, '#ec4899', 0, 3);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(cx - 18, cy - 39 + bob, 36, 8);
    ctx.strokeRect(cx - 18, cy - 39 + bob, 36, 8);

    // Goat eyes & rectangular pupils
    inkCircle(ctx, cx - 8, cy - 22 + bob, 5, '#fef08a', 2.2);
    inkCircle(ctx, cx + 8, cy - 22 + bob, 5, '#fef08a', 2.2);
    ctx.fillStyle = INK;
    ctx.fillRect(cx - 11, cy - 23.5 + bob, 6, 3);
    ctx.fillRect(cx + 5, cy - 23.5 + bob, 6, 3);

    // Mega Gulp wide open sucking mouth during 'special' pose!
    if (pose === 'special') {
      inkEllipse(ctx, cx, cy - 3 + bob, 19, 17, '#4c0519', 0, 3.6);
      inkEllipse(ctx, cx, cy - 2 + bob, 12, 11, '#1a1109', 0, 2);
      // Swirling suction ring
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy - 2 + bob, 24, 0, Math.PI * 1.4);
      ctx.stroke();
    } else {
      inkEllipse(ctx, cx, cy - 6 + bob, 14, 9, '#f8fafc', 0, 3);
    }

    // Goatee
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 4 + bob);
    ctx.lineTo(cx, cy + 17 + bob);
    ctx.lineTo(cx + 6, cy + 4 + bob);
    ctx.closePath();
    ctx.fillStyle = '#78350f';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Giant Berry Smoothie Cup held in hoof/hand
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(cx + 24, cy + 2 + bob, 16, 22);
    ctx.strokeRect(cx + 24, cy + 2 + bob, 16, 22);
    inkCircle(ctx, cx + 32, cy + 2 + bob, 9, '#f472b6', 2.4);
    if (pose === 'stunned' || pose === 'defeat') {
      inkCircle(ctx, cx - 12, cy - 52 + bob, 4.5, '#facc15', 2);
      inkCircle(ctx, cx + 12, cy - 52 + bob, 4.5, '#ec4899', 2);
    }
    return;
  }

  if (boss.style === 'sandwich_supreme') {
    // Orbiting Sandwich Ingredients around suit!
    if (pose !== 'defeat') {
      inkCircle(ctx, cx - 42, cy - 8 + bob, 10, '#22c55e', 2.8); // Lettuce
      inkCircle(ctx, cx + 42, cy - 10 + bob, 9, '#ef4444', 2.8); // Tomato
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 46, cy + 16 + bob, 14, 12); // Cheese
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(cx - 46, cy + 16 + bob, 14, 12);
      inkEllipse(ctx, cx + 40, cy + 16 + bob, 11, 7, '#78350f', 0, 2.8); // Patty
    }
    // Sharp Dark Business Suit & Red Tie
    inkEllipse(ctx, cx, cy + 12 + bob, 29, 28, '#1f2937', 0, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 12 + bob);
    ctx.lineTo(cx + 10, cy - 12 + bob);
    ctx.lineTo(cx, cy + 14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 10 + bob);
    ctx.lineTo(cx + 4, cy - 10 + bob);
    ctx.lineTo(cx + 5, cy + 20 + bob);
    ctx.lineTo(cx, cy + 27 + bob);
    ctx.lineTo(cx - 5, cy + 20 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Formal Villain Head
    inkCircle(ctx, cx, cy - 22 + bob, 20, '#f1c27d', 4);
    // Giant Toasted Bread Slice balanced on top of head!
    ctx.fillStyle = '#b45309';
    ctx.fillRect(cx - 24, cy - 58 + bob, 48, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(cx - 24, cy - 58 + bob, 48, 22);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx - 20, cy - 54 + bob, 40, 14);
    // Expressive brows & smug grin
    inkCircle(ctx, cx - 7, cy - 24 + bob, 4, '#ffffff', 2);
    inkCircle(ctx, cx + 7, cy - 24 + bob, 4, '#ffffff', 2);
    inkCircle(ctx, cx - 6, cy - 24 + bob, 1.8, INK, 1);
    inkCircle(ctx, cx + 8, cy - 24 + bob, 1.8, INK, 1);
    ctx.beginPath();
    ctx.arc(cx, cy - 15 + bob, 8, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    return;
  }

  if (boss.style === 'mecha_raccoon') {
    // Giant robot suit
    inkEllipse(ctx, cx - 32, cy + 10 + bob, 14, 18, '#475569', -0.2, 4);
    inkEllipse(ctx, cx + 32, cy + 10 + bob, 14, 18, '#475569', 0.2, 4);
    inkEllipse(ctx, cx, cy + 10 + bob, 32, 30, '#64748b', 0, 4);
    inkCircle(ctx, cx, cy + 10 + bob, 10, '#22c55e', 3);
    inkCircle(ctx, cx, cy - 22 + bob, 22, '#94a3b8', 4);
    inkEllipse(ctx, cx, cy - 22 + bob, 18, 7, '#18181b', 0, 2.8);
    inkCircle(ctx, cx - 7, cy - 22 + bob, 4, '#ef4444', 2);
    inkCircle(ctx, cx + 7, cy - 22 + bob, 4, '#ef4444', 2);
    return;
  }

  if (boss.style === 'tractor_terror') {
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillRect(cx - 34, cy - 16 + bob, 68, 44);
    ctx.strokeRect(cx - 34, cy - 16 + bob, 68, 44);
    inkCircle(ctx, cx - 28, cy + 28 + bob, 15, '#18181b', 4);
    inkCircle(ctx, cx + 28, cy + 28 + bob, 15, '#18181b', 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 42, cy + 16 + bob, 84, 12);
    ctx.strokeRect(cx - 42, cy + 16 + bob, 84, 12);
    inkCircle(ctx, cx, cy - 24 + bob, 15, '#6b7280', 3.5);
    return;
  }

  if (boss.style === 'mega_goose') {
    inkEllipse(ctx, cx - 28, cy + 4 + bob, 20, 12, '#e5e5e5', -0.4, 4);
    inkEllipse(ctx, cx + 28, cy + 4 + bob, 20, 12, '#e5e5e5', 0.4, 4);
    inkEllipse(ctx, cx, cy + 14 + bob, 28, 24, '#f5f5f4', 0, 4);
    inkCircle(ctx, cx, cy - 28 + bob, 20, '#1c1917', 4);
    inkCircle(ctx, cx - 6, cy - 30 + bob, 4.5, '#ef4444', 2.4);
    inkCircle(ctx, cx + 6, cy - 30 + bob, 4.5, '#ef4444', 2.4);
    inkEllipse(ctx, cx + 10, cy - 20 + bob, 15, 7, '#ff7e1a', 0, 3.4);
    return;
  }

  // Generic exaggerated cartoon boss silhouette customized per boss
  inkEllipse(ctx, cx, cy + 12 + bob, 32, 28, boss.color, 0, 4);
  inkCircle(ctx, cx, cy - 20 + bob, 24, boss.color, 4);

  // Boss crown / hat / accent
  if (boss.style === 'don_raccoone' || boss.style === 'owl_capone') {
    inkEllipse(ctx, cx, cy - 41 + bob, 26, 6, '#18181b', 0, 3);
    inkEllipse(ctx, cx, cy - 49 + bob, 16, 9, '#27272a', 0, 3);
  } else if (boss.style === 'trash_king' || boss.style === 'godgator') {
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 38 + bob);
    ctx.lineTo(cx - 22, cy - 58 + bob);
    ctx.lineTo(cx - 7, cy - 46 + bob);
    ctx.lineTo(cx, cy - 62 + bob);
    ctx.lineTo(cx + 7, cy - 46 + bob);
    ctx.lineTo(cx + 22, cy - 58 + bob);
    ctx.lineTo(cx + 18, cy - 38 + bob);
    ctx.closePath();
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // Glowing angry boss eyes
  inkCircle(ctx, cx - 8, cy - 22 + bob, 5.5, '#fef08a', 2.6);
  inkCircle(ctx, cx + 8, cy - 22 + bob, 5.5, '#fef08a', 2.6);
  inkCircle(ctx, cx - 7, cy - 22 + bob, 2.2, '#dc2626', 1);
  inkCircle(ctx, cx + 9, cy - 22 + bob, 2.2, '#dc2626', 1);

  // Big menacing snout / bill / jaw
  inkEllipse(ctx, cx + 4, cy - 8 + bob, 14, 8, boss.accent, 0, 3.2);
}

export function regenerateCharacterTextures(
  scene: Phaser.Scene,
  charId: string,
  equippedCosmetics?: { hat: string | null; glasses: string | null; outfit: string | null; skin?: string | null }
): void {
  const char = CHARACTERS_BY_ID[charId] ?? CHARACTERS.find((c) => c.id === charId);
  if (!char) return;
  const states: Array<{ keySuffix: string; frame: number; state: 'normal' | 'hurt' | 'rage' }> = [
    { keySuffix: '0', frame: 0, state: 'normal' },
    { keySuffix: '1', frame: 1, state: 'normal' },
    { keySuffix: '2', frame: 2, state: 'normal' },
    { keySuffix: '3', frame: 3, state: 'normal' },
    { keySuffix: 'hurt', frame: 0, state: 'hurt' },
    { keySuffix: 'rage', frame: 1, state: 'rage' },
  ];
  states.forEach(({ keySuffix, frame, state }) => {
    const key = `char_${char.id}_${keySuffix}`;
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const [c, ctx] = makeCanvas(96, 96);
    drawDuckToContext(ctx, char, frame, state, equippedCosmetics);
    scene.textures.addCanvas(key, c);
  });
  regenerateSideScrollCharacter(scene, char.id, equippedCosmetics);
}

export function generateAllPhaserTextures(scene: Phaser.Scene, onProgress?: (pct: number) => void): void {
  const addTex = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) return;
    const [c, ctx] = makeCanvas(w, h);
    draw(ctx);
    scene.textures.addCanvas(key, c);
  };

  // Characters
  const allChars = [...CHARACTERS, RACCOON_REVENGE_CHAR];
  allChars.forEach((char, idx) => {
    for (let f = 0; f < 4; f++) {
      addTex(`char_${char.id}_${f}`, 96, 96, (ctx) => drawDuckToContext(ctx, char, f, 'normal'));
    }
    addTex(`char_${char.id}_hurt`, 96, 96, (ctx) => drawDuckToContext(ctx, char, 0, 'hurt'));
    addTex(`char_${char.id}_rage`, 96, 96, (ctx) => drawDuckToContext(ctx, char, 1, 'rage'));
    if (onProgress) onProgress(0.1 + (idx / allChars.length) * 0.25);
  });

  // Enemies
  const enemyKeys = Object.keys(ENEMIES) as EnemySpecies[];
  enemyKeys.forEach((sp, idx) => {
    for (let f = 0; f < 2; f++) {
      addTex(`enemy_${sp}_${f}`, 80, 80, (ctx) => drawEnemyToContext(ctx, sp, f));
    }
    if (onProgress) onProgress(0.35 + (idx / enemyKeys.length) * 0.25);
  });

  // Bosses (idle/walk + animated poses for featured bosses)
  const bossList = Object.values(BOSSES);
  bossList.forEach((boss, idx) => {
    for (let f = 0; f < 2; f++) {
      addTex(`boss_${boss.style}_${f}`, 144, 144, (ctx) => drawBossToContext(ctx, boss, f));
    }
    if (boss.featuredLevel) {
      (['attack', 'stunned', 'special', 'defeat'] as BossAnimPose[]).forEach((pose) => {
        addTex(`boss_${boss.style}_${pose}`, 144, 144, (ctx) => drawBossToContext(ctx, boss, 0, pose));
      });
    }
    if (onProgress) onProgress(0.6 + (idx / bossList.length) * 0.2);
  });

  // Duckling
  addTex('prop_duckling', 44, 44, (ctx) => {
    inkEllipse(ctx, 22, 26, 10, 9, '#fde047', 0, 2.5);
    inkCircle(ctx, 22, 15, 9, '#fef08a', 2.5);
    inkEllipse(ctx, 28, 16, 5, 3, '#ff7e1a', 0, 2);
    inkCircle(ctx, 24, 13, 2, INK, 1);
  });

  // Caged Duckling
  addTex('prop_cage', 56, 56, (ctx) => {
    inkEllipse(ctx, 28, 32, 11, 10, '#fde047', 0, 2.4);
    inkCircle(ctx, 28, 21, 9, '#fef08a', 2.4);
    inkEllipse(ctx, 33, 22, 5, 3, '#ff7e1a', 0, 2);
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 40, 42);
    for (let x = 16; x <= 40; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, 50);
      ctx.stroke();
    }
  });

  // Props & Destructibles
  addTex('prop_crate', 52, 52, (ctx) => {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(6, 6, 40, 40);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.strokeRect(6, 6, 40, 40);
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(46, 46);
    ctx.moveTo(46, 6);
    ctx.lineTo(6, 46);
    ctx.stroke();
  });

  addTex('prop_trashcan', 52, 52, (ctx) => {
    inkEllipse(ctx, 26, 36, 16, 10, '#71717a');
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(10, 14, 32, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 14, 32, 22);
    inkEllipse(ctx, 26, 14, 18, 7, '#d4d4d8');
    inkEllipse(ctx, 26, 10, 5, 2.5, '#52525b');
  });

  addTex('prop_tree', 88, 96, (ctx) => {
    ctx.fillStyle = 'rgba(26,17,9,0.22)';
    ctx.beginPath();
    ctx.ellipse(44, 82, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(36, 48, 16, 34);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.strokeRect(36, 48, 16, 34);
    inkCircle(ctx, 32, 36, 22, '#15803d', 3.4);
    inkCircle(ctx, 56, 36, 22, '#16a34a', 3.4);
    inkCircle(ctx, 44, 24, 24, '#22c55e', 3.4);
  });

  addTex('prop_pine', 88, 96, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(38, 64, 12, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 64, 12, 22);
    ctx.beginPath();
    ctx.moveTo(44, 8);
    ctx.lineTo(74, 68);
    ctx.lineTo(14, 68);
    ctx.closePath();
    ctx.fillStyle = '#166534';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(44, 8);
    ctx.lineTo(58, 34);
    ctx.lineTo(30, 34);
    ctx.closePath();
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.stroke();
  });

  addTex('prop_gravestone', 52, 60, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(10, 52);
    ctx.lineTo(10, 22);
    ctx.arc(26, 22, 16, Math.PI, 0);
    ctx.lineTo(42, 52);
    ctx.closePath();
    ctx.fillStyle = '#9ca3af';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(26, 16);
    ctx.lineTo(26, 36);
    ctx.moveTo(19, 23);
    ctx.lineTo(33, 23);
    ctx.stroke();
  });

  addTex('prop_hay', 56, 52, (ctx) => {
    inkEllipse(ctx, 28, 28, 22, 16, '#eab308', 0, 3.2);
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(16, 40);
    ctx.moveTo(40, 16);
    ctx.lineTo(40, 40);
    ctx.stroke();
  });

  addTex('prop_barrel', 48, 56, (ctx) => {
    inkEllipse(ctx, 24, 42, 14, 7, '#15803d');
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(10, 16, 28, 26);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 16, 28, 26);
    inkEllipse(ctx, 24, 16, 14, 7, '#4ade80');
  });

  // New Arena Props for Levels 1-4 + Farmageddon Tractor
  addTex('prop_punching_bag', 54, 74, (ctx) => {
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(27, 4);
    ctx.lineTo(27, 16);
    ctx.stroke();
    inkEllipse(ctx, 27, 42, 16, 24, '#dc2626', 0, 3.2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(15, 24, 24, 6);
  });

  addTex('prop_shelf', 64, 58, (ctx) => {
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(6, 10, 52, 42);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 10, 52, 42);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(12, 16, 12, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(28, 16, 12, 12);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(14, 34, 28, 10);
  });

  addTex('prop_blender', 56, 68, (ctx) => {
    ctx.fillStyle = '#db2777';
    ctx.fillRect(14, 42, 28, 18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 42, 28, 18);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(16, 14, 24, 28);
    ctx.strokeRect(16, 14, 24, 28);
    inkEllipse(ctx, 28, 13, 14, 5, '#1e293b', 0, 2.5);
  });

  addTex('prop_bread_tower', 64, 72, (ctx) => {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(10, 16, 44, 48);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.strokeRect(10, 16, 44, 48);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(15, 22, 34, 36);
    inkCircle(ctx, 32, 14, 14, '#f59e0b', 3);
  });

  addTex('prop_shopping_cart', 68, 52, (ctx) => {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(10, 12, 44, 24);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 12, 44, 24);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(50, 10, 8, 18);
    inkCircle(ctx, 18, 40, 5.5, '#18181b', 2);
    inkCircle(ctx, 46, 40, 5.5, '#18181b', 2);
  });

  addTex('prop_tractor', 84, 54, (ctx) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(12, 10, 56, 30);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.strokeRect(12, 10, 56, 30);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(20, 14, 18, 14);
    inkCircle(ctx, 24, 42, 10, '#18181b', 2.8);
    inkCircle(ctx, 60, 44, 7.5, '#18181b', 2.4);
  });

  addTex('prop_cracked_wall', 64, 64, (ctx) => {
    ctx.fillStyle = '#78716c';
    ctx.fillRect(2, 2, 60, 60);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(2, 2, 60, 60);
    ctx.beginPath();
    ctx.moveTo(24, 2);
    ctx.lineTo(34, 24);
    ctx.lineTo(22, 42);
    ctx.lineTo(40, 62);
    ctx.stroke();
  });

  addTex('prop_golden_duck', 40, 40, (ctx) => {
    inkEllipse(ctx, 20, 25, 11, 8, '#facc15', 0, 2.6);
    inkCircle(ctx, 20, 14, 8, '#fde047', 2.6);
    inkEllipse(ctx, 26, 15, 5, 3, '#fb923c', 0, 2);
  });

  addTex('prop_nest', 84, 84, (ctx) => {
    inkEllipse(ctx, 42, 46, 34, 24, '#a16207', 0, 3.6);
    inkEllipse(ctx, 42, 46, 22, 14, '#713f12', 0, 2.4);
    inkEllipse(ctx, 35, 43, 8, 10, '#fef9c3', -0.2, 2.4);
    inkEllipse(ctx, 48, 44, 8, 10, '#fef08a', 0.2, 2.4);
  });

  // Pickups
  addTex('pickup_bread', 30, 30, (ctx) => {
    inkEllipse(ctx, 15, 16, 11, 7, '#d97706', -0.2, 2.4);
    inkEllipse(ctx, 15, 14, 9, 5, '#fbbf24', -0.2, 1.8);
  });
  addTex('pickup_coin', 26, 26, (ctx) => {
    inkCircle(ctx, 13, 13, 9, '#facc15', 2.4);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(11.5, 8, 3, 10);
  });
  addTex('pickup_xp', 22, 22, (ctx) => {
    inkCircle(ctx, 11, 11, 6.5, '#fde68a', 2);
  });
  addTex('pickup_ammo', 28, 28, (ctx) => {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(5, 7, 18, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(5, 7, 18, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(8, 10, 4, 8);
    ctx.fillRect(16, 10, 4, 8);
  });
  addTex('pickup_health', 28, 28, (ctx) => {
    inkCircle(ctx, 14, 14, 11, '#ffffff', 2.4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(11, 7, 6, 14);
    ctx.fillRect(7, 11, 14, 6);
  });

  // Projectiles
  addTex('proj_bullet', 18, 12, (ctx) => {
    inkEllipse(ctx, 9, 6, 7, 4, '#fde047', 0, 2);
  });
  addTex('proj_bread', 26, 20, (ctx) => {
    inkEllipse(ctx, 13, 10, 10, 7, '#d97706', 0, 2.4);
  });
  addTex('proj_egg', 22, 26, (ctx) => {
    inkEllipse(ctx, 11, 13, 8, 10, '#fef9c3', 0, 2.4);
  });
  addTex('proj_feather', 26, 12, (ctx) => {
    inkEllipse(ctx, 13, 6, 11, 4, '#f8fafc', 0, 2);
  });
  addTex('proj_fish', 30, 18, (ctx) => {
    inkEllipse(ctx, 15, 9, 11, 6, '#38bdf8', 0, 2.2);
  });
  addTex('proj_rubber_duck', 26, 26, (ctx) => {
    inkEllipse(ctx, 13, 16, 8, 6, '#facc15', 0, 2);
    inkCircle(ctx, 14, 9, 5, '#fde047', 2);
  });
  addTex('proj_enemy', 18, 18, (ctx) => {
    inkCircle(ctx, 9, 9, 6.5, '#ef4444', 2.2);
  });
  addTex('proj_poison', 20, 20, (ctx) => {
    inkCircle(ctx, 10, 10, 7, '#4ade80', 2.2);
  });
  addTex('proj_glove', 28, 22, (ctx) => {
    inkEllipse(ctx, 15, 11, 11, 8, '#ef4444', 0, 2.4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(3, 6, 5, 10);
  });
  addTex('proj_coupon', 26, 18, (ctx) => {
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(3, 3, 20, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, 20, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 6, 14, 6);
  });
  addTex('proj_smoothie', 22, 22, (ctx) => {
    inkCircle(ctx, 11, 11, 8, '#ec4899', 2.2);
    inkCircle(ctx, 13, 9, 3, '#fde047', 1.2);
  });
  addTex('proj_tomato', 22, 22, (ctx) => {
    inkCircle(ctx, 11, 11, 8, '#dc2626', 2.2);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(9, 2, 4, 4);
  });
  addTex('proj_cheese', 24, 22, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(3, 4, 18, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 4, 18, 14);
  });

  // Modular Cartoon Body Parts for Layered Photographic Boss Rigs
  // 1) THE LEGEND
  addTex('rig_legend_leg', 28, 34, (ctx) => {
    ctx.fillStyle = '#c68b59';
    ctx.fillRect(6, 2, 16, 18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 2, 16, 18);
    inkEllipse(ctx, 14, 24, 11, 7, '#dc2626', 0, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(5, 20, 18, 4);
  });

  addTex('rig_legend_torso', 102, 92, (ctx) => {
    // Broad tan muscular shoulders & barrel belly
    inkEllipse(ctx, 51, 36, 44, 30, '#c68b59', 0, 4);
    // Chest contours
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(33, 33, 14, 0.2, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(69, 33, 14, 0.1, Math.PI - 0.2);
    ctx.stroke();
    // Tattoos: Teddy bear (left chest), Center Cross, Crown (right chest)
    inkCircle(ctx, 29, 25, 5.5, '#78350f', 1.8); // bear torso
    inkCircle(ctx, 29, 18, 4, '#78350f', 1.8); // bear head
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(48, 22, 6, 19); // sternum cross vertical
    ctx.fillRect(42, 27, 18, 5); // sternum cross bar
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(66, 26);
    ctx.lineTo(64, 16);
    ctx.lineTo(70, 21);
    ctx.lineTo(74, 15);
    ctx.lineTo(78, 21);
    ctx.lineTo(83, 16);
    ctx.lineTo(81, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red boxing shorts + white belt
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(20, 56, 62, 28);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(20, 56, 62, 28);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(20, 52, 62, 9);
    ctx.strokeRect(20, 52, 62, 9);
  });

  addTex('rig_legend_necklace', 64, 58, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(32, 8, 20, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(32, 8, 20, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Giant gold LEGEND plaque
    ctx.fillStyle = '#facc15';
    ctx.fillRect(7, 26, 50, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 26, 50, 22);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(10, 29, 44, 5);
    ctx.fillStyle = '#1a1109';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEGEND', 32, 42);
  });

  addTex('rig_legend_glove', 40, 40, (ctx) => {
    inkCircle(ctx, 21, 19, 15, '#ef4444', 3.4);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(11, 22);
    ctx.quadraticCurveTo(21, 14, 31, 20);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(12, 30, 18, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(12, 30, 18, 6);
  });

  // 2) DIANE: THE DISCOUNT DESTROYER
  addTex('rig_diane_dreads_back', 96, 94, (ctx) => {
    for (let d = -4; d <= 4; d++) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(48 + d * 7, 10);
      ctx.quadraticCurveTo(48 + d * 11, 46, 48 + d * 10, 86);
      ctx.stroke();
      ctx.strokeStyle = d % 2 === 0 ? '#27272a' : '#3f3f46';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(48 + d * 7, 10);
      ctx.quadraticCurveTo(48 + d * 11, 46, 48 + d * 10, 86);
      ctx.stroke();
    }
  });

  addTex('rig_diane_dread_bundle', 24, 64, (ctx) => {
    for (let d = -1; d <= 1; d++) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(12 + d * 4, 4);
      ctx.quadraticCurveTo(12 + d * 6, 32, 12 + d * 5, 58);
      ctx.stroke();
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(12 + d * 4, 4);
      ctx.quadraticCurveTo(12 + d * 6, 32, 12 + d * 5, 58);
      ctx.stroke();
    }
  });

  addTex('rig_diane_leg', 22, 32, (ctx) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(5, 2, 12, 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(5, 2, 12, 20);
    inkEllipse(ctx, 11, 24, 9, 5.5, '#18181b', 0, 2.6);
  });

  addTex('rig_diane_torso', 86, 74, (ctx) => {
    // Black employee polo shirt
    inkEllipse(ctx, 43, 38, 34, 30, '#18181b', 0, 4);
    // Polo collar & buttons
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.moveTo(30, 12);
    ctx.lineTo(43, 25);
    ctx.lineTo(56, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Yellow DIANE Name Tag + Store Badge
    ctx.fillStyle = '#facc15';
    ctx.fillRect(17, 29, 19, 10);
    ctx.strokeRect(17, 29, 19, 10);
    ctx.fillStyle = '#1a1109';
    ctx.font = 'bold 6.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DIANE', 26.5, 36.5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(50, 29, 19, 10);
    ctx.strokeRect(50, 29, 19, 10);
  });

  addTex('rig_diane_arm_scanner', 48, 30, (ctx) => {
    inkEllipse(ctx, 14, 16, 11, 7, '#d4a373', 0.1, 2.8);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(22, 6, 20, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(22, 6, 20, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(39, 9, 5, 8);
  });

  addTex('rig_diane_arm_coupons', 46, 32, (ctx) => {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(4, 6, 18, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(4, 6, 18, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 10, 16, 12);
    ctx.strokeRect(10, 10, 16, 12);
    inkEllipse(ctx, 32, 18, 10, 7, '#d4a373', -0.1, 2.8);
  });

  // 3) JOSH, THE THROAT GOAT
  addTex('rig_josh_hair_back', 84, 80, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(18, 14);
    ctx.quadraticCurveTo(2, 42, 12, 74);
    ctx.lineTo(72, 74);
    ctx.quadraticCurveTo(82, 42, 66, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  addTex('rig_josh_tail', 34, 34, (ctx) => {
    inkEllipse(ctx, 16, 16, 12, 9, '#f8fafc', -0.45, 3);
    inkEllipse(ctx, 10, 12, 6, 5, '#9a5b32', -0.45, 2);
  });

  addTex('rig_josh_leg', 22, 40, (ctx) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(5, 2, 12, 26);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(5, 2, 12, 26);
    ctx.fillStyle = '#9a5b32';
    ctx.fillRect(6, 14, 10, 12);
    // Cloven dark hoof
    inkEllipse(ctx, 11, 32, 8, 5.5, '#292524', 0, 2.8);
  });

  addTex('rig_josh_goat_body', 108, 68, (ctx) => {
    // Quadruped spotted goat torso (cream + brown saddle)
    inkEllipse(ctx, 54, 36, 44, 24, '#f8fafc', 0, 4);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(54, 36, 42, 22, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#9a5b32';
    ctx.beginPath();
    ctx.ellipse(36, 26, 20, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(78, 30, 18, 15, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Re-ink outline cleanly
    ctx.beginPath();
    ctx.ellipse(54, 36, 44, 24, 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Pink apron straps across shoulders
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(56, 14);
    ctx.lineTo(66, 54);
    ctx.stroke();
  });

  addTex('rig_josh_apron', 60, 52, (ctx) => {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(10, 6, 40, 40);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 6, 40, 40);
    // Pink side trim
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(6, 10, 5, 34);
    // Smoothie Vibes emblem
    inkCircle(ctx, 30, 30, 10, '#ec4899', 2);
    inkCircle(ctx, 30, 30, 5.5, '#facc15', 1.4);
    // JOSH ♥ name tag
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(28, 10, 20, 9);
    ctx.strokeRect(28, 10, 20, 9);
    ctx.fillStyle = '#1a1109';
    ctx.font = 'bold 6px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JOSH', 38, 17);
  });

  addTex('rig_josh_smoothie', 34, 44, (ctx) => {
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(6, 14, 22, 26);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(6, 14, 22, 26);
    inkCircle(ctx, 17, 13, 12, '#f472b6', 2.4);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 12);
    ctx.lineTo(26, 2);
    ctx.stroke();
  });

  // 4) THE SANDWICH SUPREME
  addTex('rig_sandwich_legs', 56, 40, (ctx) => {
    ctx.fillStyle = '#374151';
    ctx.fillRect(8, 2, 16, 24);
    ctx.fillRect(32, 2, 16, 24);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 2, 16, 24);
    ctx.strokeRect(32, 2, 16, 24);
    inkEllipse(ctx, 16, 30, 10, 6, '#18181b', 0, 2.6);
    inkEllipse(ctx, 40, 30, 10, 6, '#18181b', 0, 2.6);
  });

  addTex('rig_sandwich_arm', 26, 54, (ctx) => {
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(5, 4, 16, 34);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 4, 16, 34);
    ctx.fillStyle = '#881337';
    ctx.fillRect(5, 34, 16, 5);
    inkCircle(ctx, 13, 44, 7.5, '#f1c27d', 2.6);
  });

  addTex('rig_sandwich_bottom_bread', 96, 42, (ctx) => {
    // Suit jacket hips + tie tip
    ctx.fillStyle = '#374151';
    ctx.fillRect(14, 20, 68, 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 20, 68, 20);
    // Golden toasted bottom bread slice
    ctx.fillStyle = '#b45309';
    ctx.fillRect(6, 4, 84, 22);
    ctx.strokeRect(6, 4, 84, 22);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(10, 7, 76, 15);
  });

  addTex('rig_sandwich_cheese', 92, 26, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(44, 10);
    ctx.lineTo(24, 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(86, 6);
    ctx.lineTo(48, 10);
    ctx.lineTo(68, 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    inkCircle(ctx, 24, 12, 2.5, '#eab308', 1.2);
    inkCircle(ctx, 68, 12, 2.5, '#eab308', 1.2);
  });

  addTex('rig_sandwich_meat', 96, 26, (ctx) => {
    for (let m = 0; m < 4; m++) {
      inkEllipse(ctx, 18 + m * 20, 13 + (m % 2) * 3, 18, 8, m % 2 === 0 ? '#fda4af' : '#fb7185', 0, 2.6);
    }
  });

  addTex('rig_sandwich_tomato', 92, 22, (ctx) => {
    inkEllipse(ctx, 26, 11, 20, 8, '#ef4444', 0, 2.8);
    inkEllipse(ctx, 66, 11, 20, 8, '#ef4444', 0, 2.8);
    inkCircle(ctx, 22, 11, 3, '#fecaca', 1);
    inkCircle(ctx, 62, 11, 3, '#fecaca', 1);
  });

  addTex('rig_sandwich_lettuce', 102, 38, (ctx) => {
    for (let l = 0; l < 6; l++) {
      inkCircle(ctx, 14 + l * 15, 19 + (l % 2 === 0 ? -3 : 3), 12, l % 2 === 0 ? '#4ade80' : '#22c55e', 2.6);
    }
    // Burgundy dress shirt collar & patterned tie in center!
    ctx.fillStyle = '#881337';
    ctx.fillRect(40, 6, 22, 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(40, 6, 22, 20);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(47, 12);
    ctx.lineTo(55, 12);
    ctx.lineTo(57, 35);
    ctx.lineTo(51, 37);
    ctx.lineTo(45, 35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  generateSideScrollTextures(scene, (pct) => {
    if (onProgress) onProgress(0.75 + pct * 0.25);
  });

  if (onProgress) onProgress(1);
}
