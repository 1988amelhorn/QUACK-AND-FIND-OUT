import Phaser from 'phaser';
import { MapDef } from '../types';

const INK = '#140d07';

function mk(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx);
  tex.refresh();
}

function hex(num: number): string {
  return `#${(num & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function getGroundTextureKey(mapId: string): string {
  return `env_ground_${mapId}`;
}

export function getPlatformTextureKey(mapId: string): string {
  return `env_plat_${mapId}`;
}

export function ensureWorldEnvironmentTextures(scene: Phaser.Scene, map: MapDef): void {
  const groundKey = getGroundTextureKey(map.id);
  const platKey = getPlatformTextureKey(map.id);

  // 1. World-Specific Seamless Textured Terrain (256x192)
  mk(scene, groundKey, 256, 192, (ctx) => {
    const isMetal =
      map.id === 'world_1_industrial' ||
      map.id === 'world_3_neon_city' ||
      map.id === 'world_7_turbo_speedway' ||
      map.id === 'world_9_secret_lab' ||
      map.id === 'trash_panda_territory';
    const isIce = map.id === 'the_final_quackdown' || map.id === 'world_9_secret_lab';
    const isCanyon = map.id === 'world_4_desert_canyon';
    const isCasino = map.id === 'world_5_golden_casino';
    const isPurple = map.id === 'world_6_purple_mountain';
    const isApocalypse = map.id === 'world_10_trailer_park';

    // Base soil/stone/metal gradient
    const baseGrad = ctx.createLinearGradient(0, 18, 0, 192);
    if (isApocalypse) {
      baseGrad.addColorStop(0, '#44352d');
      baseGrad.addColorStop(0.5, '#2c221d');
      baseGrad.addColorStop(1, '#1a120f');
    } else if (isCanyon) {
      baseGrad.addColorStop(0, '#9a3412');
      baseGrad.addColorStop(0.5, '#7c2d12');
      baseGrad.addColorStop(1, '#431407');
    } else if (isPurple) {
      baseGrad.addColorStop(0, '#3b2459');
      baseGrad.addColorStop(0.55, '#27173d');
      baseGrad.addColorStop(1, '#160d26');
    } else if (isCasino) {
      baseGrad.addColorStop(0, '#581c1c');
      baseGrad.addColorStop(0.5, '#3b1010');
      baseGrad.addColorStop(1, '#210909');
    } else if (isIce && map.id === 'the_final_quackdown') {
      baseGrad.addColorStop(0, '#475569');
      baseGrad.addColorStop(0.5, '#334155');
      baseGrad.addColorStop(1, '#1e293b');
    } else if (isMetal) {
      baseGrad.addColorStop(0, '#334155');
      baseGrad.addColorStop(0.55, '#1e293b');
      baseGrad.addColorStop(1, '#0f172a');
    } else {
      baseGrad.addColorStop(0, '#5c3a21');
      baseGrad.addColorStop(0.5, '#3e2615');
      baseGrad.addColorStop(1, '#26160b');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 18, 256, 174);

    // Sub-surface details: strata, stone blocks, metal plates, or volcanic cracks
    if (isMetal && !isIce) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.lineWidth = 2.5;
      for (let x = 0; x < 256; x += 64) {
        ctx.strokeRect(x + 2, 26, 60, 74);
        ctx.strokeRect(x + 2, 104, 60, 78);
        // Rivets
        ctx.fillStyle = '#94a3b8';
        [x + 9, x + 55].forEach((rx) => {
          ctx.beginPath();
          ctx.arc(rx, 34, 2.5, 0, Math.PI * 2);
          ctx.arc(rx, 92, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (map.id === 'world_7_turbo_speedway') {
        // Dashed road markings
        ctx.fillStyle = '#facc15';
        ctx.fillRect(14, 48, 42, 6);
        ctx.fillRect(142, 48, 42, 6);
      } else if (map.id === 'world_3_neon_city') {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.fillRect(0, 26, 256, 4);
      }
    } else {
      // Natural cobble/earth pebbles & roots / rock seams
      const stoneShade = isCanyon ? 'rgba(251, 146, 60, 0.18)' : isPurple ? 'rgba(192, 132, 252, 0.16)' : 'rgba(255, 235, 200, 0.08)';
      const darkShade = 'rgba(12, 8, 5, 0.34)';
      const rocks = [
        [26, 52, 24, 14],
        [88, 70, 32, 18],
        [156, 46, 28, 15],
        [218, 66, 26, 16],
        [44, 118, 34, 18],
        [124, 134, 30, 16],
        [198, 122, 34, 18],
        [16, 162, 28, 15],
        [96, 170, 32, 14],
        [176, 165, 28, 15],
      ];
      rocks.forEach(([rx, ry, rw, rh]) => {
        ctx.fillStyle = darkShade;
        ctx.beginPath();
        ctx.ellipse(rx + 2, ry + 3, rw * 0.5, rh * 0.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = stoneShade;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rw * 0.48, rh * 0.46, -0.1, 0, Math.PI * 2);
        ctx.fill();
      });

      if (isApocalypse) {
        // Subtle glowing ember cracks (not a bright red strip!)
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(32, 34);
        ctx.lineTo(54, 62);
        ctx.lineTo(44, 92);
        ctx.moveTo(164, 42);
        ctx.lineTo(186, 78);
        ctx.lineTo(172, 114);
        ctx.stroke();
      }
    }

    // Organic Top Cap (0..26px) — lush grass, desert sandstone, casino velvet, cryo snow, or steel grating
    if (map.id === 'world_1_industrial') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 2, 256, 20);
      // Hazard stripes subtle
      ctx.fillStyle = '#f59e0b';
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 16);
        ctx.lineTo(x + 12, 16);
        ctx.lineTo(x + 18, 22);
        ctx.lineTo(x + 6, 22);
        ctx.closePath();
        ctx.fill();
      }
    } else if (map.id === 'world_3_neon_city' || map.id === 'trash_panda_territory') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 2, 256, 20);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(0, 3, 256, 4);
    } else if (map.id === 'world_7_turbo_speedway') {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(0, 2, 256, 22);
      // Alternating subtle track curb
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#e4e4e7' : '#52525b';
        ctx.fillRect(x, 2, 32, 7);
      }
    } else if (map.id === 'world_5_golden_casino') {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 2, 256, 20);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 18, 256, 4);
    } else if (isIce) {
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(0, 2, 256, 18);
      ctx.fillStyle = '#bae6fd';
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.arc(x + 16, 20, 16, 0, Math.PI);
        ctx.fill();
      }
    } else if (isCanyon) {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 2, 256, 18);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 2, 256, 6);
    } else if (isApocalypse) {
      // Gravel & dusty dry turf (matches trailer park earth, NOT plain red line!)
      ctx.fillStyle = '#6b5b45';
      ctx.fillRect(0, 2, 256, 18);
      ctx.fillStyle = '#8a795d';
      for (let x = 0; x < 256; x += 24) {
        ctx.beginPath();
        ctx.ellipse(x + 12, 10, 13, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isPurple) {
      ctx.fillStyle = '#6d28d9';
      ctx.fillRect(0, 2, 256, 18);
      ctx.fillStyle = '#a855f7';
      for (let x = 0; x < 256; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x + 11, 2);
        ctx.lineTo(x + 22, 12);
        ctx.fill();
      }
    } else {
      // Lush layered grass tufts matching reference art
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(0, 4, 256, 18);
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(0, 2, 256, 12);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = '#84cc16';
        ctx.beginPath();
        ctx.moveTo(x, 14);
        ctx.lineTo(x + 6, 1);
        ctx.lineTo(x + 11, 12);
        ctx.lineTo(x + 16, 2);
        ctx.lineTo(x + 20, 15);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crisp cartoon top edge ink line
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(256, 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 13, 7, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(256, 22);
    ctx.stroke();
  });

  // 2. World-Matching Platform Tile (128x28)
  mk(scene, platKey, 128, 28, (ctx) => {
    const colTop =
      map.id === 'world_1_industrial' || map.id === 'world_9_secret_lab'
        ? '#64748b'
        : map.id === 'world_3_neon_city'
          ? '#1e293b'
          : map.id === 'world_5_golden_casino'
            ? '#991b1b'
            : map.id === 'world_6_purple_mountain'
              ? '#581c87'
              : map.id === 'world_4_desert_canyon'
                ? '#b45309'
                : map.id === 'world_7_turbo_speedway'
                  ? '#3f3f46'
                  : '#92400e';
    const colEdge = hex(map.groundAccent || 0xd97706);
    ctx.fillStyle = colTop;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(1, 2, 126, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colEdge;
    ctx.fillRect(4, 4, 120, 5);
    // Plank/plate joints
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (let x = 32; x < 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 3);
      ctx.lineTo(x, 25);
      ctx.stroke();
    }
  });

  // 3. Destructible Wooden Sign (74x84)
  mk(scene, 'env_destructible_sign', 74, 84, (ctx) => {
    // Post
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(32, 34, 10, 48);
    ctx.strokeRect(32, 34, 10, 48);
    // Signboard slightly tilted
    ctx.save();
    ctx.translate(37, 25);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(-30, -18, 60, 34, 4);
    ctx.fill();
    ctx.stroke();
    // Wood grain & nails
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, -6);
    ctx.lineTo(24, -6);
    ctx.moveTo(-22, 6);
    ctx.lineTo(22, 6);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(-22, -10, 2.5, 0, Math.PI * 2);
    ctx.arc(22, -10, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 4. Shared Atmospheric & Animated Assets
  mk(scene, 'env_cloud_puff', 180, 74, (ctx) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(54, 44, 24, 0, Math.PI * 2);
    ctx.arc(88, 32, 30, 0, Math.PI * 2);
    ctx.arc(124, 44, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  mk(scene, 'env_bird_silhouette', 36, 18, (ctx) => {
    ctx.strokeStyle = 'rgba(20, 13, 7, 0.58)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2, 12);
    ctx.quadraticCurveTo(10, 2, 18, 10);
    ctx.quadraticCurveTo(26, 2, 34, 12);
    ctx.stroke();
  });

  mk(scene, 'env_butterfly', 24, 22, (ctx) => {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(7, 10, 6, 8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(17, 10, 6, 8, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  mk(scene, 'env_cogwheel', 84, 84, (ctx) => {
    ctx.translate(42, 42);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillRect(-7, -39, 14, 12);
      ctx.strokeRect(-7, -39, 14, 12);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  mk(scene, 'env_tumbleweed', 44, 44, (ctx) => {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(22, 22, 16 - (i % 3) * 3, 12, (i * Math.PI) / 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  mk(scene, 'env_car_silhouette', 92, 34, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(6, 12, 80, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(22, 4, 44, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(79, 16, 6, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(7, 16, 5, 5);
  });

  // 5. Biome Landmark Props (thick cartoon outlines + rich detail)
  mk(scene, 'env_prop_gear_pipe', 120, 170, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.fillRect(18, 22, 28, 146);
    ctx.strokeRect(18, 22, 28, 146);
    ctx.fillRect(12, 18, 40, 12);
    ctx.strokeRect(12, 18, 40, 12);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(46, 86, 56, 22);
    ctx.strokeRect(46, 86, 56, 22);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(72, 112, 18, 56);
    ctx.strokeRect(72, 112, 18, 56);
  });

  mk(scene, 'env_prop_mushroom', 78, 86, (ctx) => {
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(29, 38, 20, 46, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(39, 40, 32, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    [
      [25, 26, 5],
      [42, 18, 6],
      [54, 29, 4],
    ].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  mk(scene, 'env_prop_hollow_log', 128, 66, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(8, 18, 110, 44, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c120b';
    ctx.beginPath();
    ctx.ellipse(24, 40, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Moss cap
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.ellipse(68, 20, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  mk(scene, 'env_prop_waterfall', 130, 260, (ctx) => {
    // Cliff backing
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(10, 8, 110, 250, 16);
    ctx.fill();
    ctx.stroke();
    // Cascading water ribbons
    const wg = ctx.createLinearGradient(0, 14, 0, 255);
    wg.addColorStop(0, '#7dd3fc');
    wg.addColorStop(0.5, '#0ea5e9');
    wg.addColorStop(1, '#bae6fd');
    ctx.fillStyle = wg;
    ctx.fillRect(32, 16, 66, 238);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let y = 26; y < 240; y += 28) {
      ctx.fillRect(42, y, 10, 18);
      ctx.fillRect(72, y + 10, 8, 16);
    }
    // Splash foam base
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(65, 248, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  mk(scene, 'env_prop_cactus', 86, 146, (ctx) => {
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(32, 12, 22, 130, 11);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(8, 42, 28, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(50, 56, 28, 16, 8);
    ctx.fill();
    ctx.stroke();
  });

  mk(scene, 'env_prop_mine_shaft', 160, 150, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(24, 24, 18, 124);
    ctx.strokeRect(24, 24, 18, 124);
    ctx.fillRect(118, 24, 18, 124);
    ctx.strokeRect(118, 24, 18, 124);
    ctx.fillRect(14, 12, 132, 22);
    ctx.strokeRect(14, 12, 132, 22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(42, 34, 76, 114);
  });

  mk(scene, 'env_prop_marquee', 150, 140, (ctx) => {
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(14, 16, 122, 74, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    for (let x = 24; x < 130; x += 18) {
      ctx.beginPath();
      ctx.arc(x, 26, 4, 0, Math.PI * 2);
      ctx.arc(x, 80, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#92400e';
    ctx.fillRect(62, 90, 26, 48);
    ctx.strokeRect(62, 90, 26, 48);
  });

  mk(scene, 'env_prop_fountain', 136, 108, (ctx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(14, 72, 108, 32, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(54, 34, 28, 42);
    ctx.strokeRect(54, 34, 28, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(68, 22, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  mk(scene, 'env_prop_tombstone', 76, 94, (ctx) => {
    ctx.save();
    ctx.translate(38, 90);
    ctx.rotate(-0.07);
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-24, -56);
    ctx.arc(0, -56, 24, Math.PI, 0);
    ctx.lineTo(24, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, -50, 20, 5);
    ctx.fillRect(-2.5, -58, 5, 22);
    ctx.restore();
  });

  mk(scene, 'env_prop_lantern', 56, 120, (ctx) => {
    ctx.fillStyle = '#27272a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(24, 18, 8, 100);
    ctx.strokeRect(24, 18, 8, 100);
    ctx.fillRect(14, 12, 28, 8);
    ctx.strokeRect(14, 12, 28, 8);
    const glow = ctx.createRadialGradient(28, 36, 3, 28, 36, 22);
    glow.addColorStop(0, '#fef08a');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(6, 14, 44, 44);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(18, 22, 20, 22);
    ctx.strokeRect(18, 22, 20, 22);
  });

  mk(scene, 'env_prop_race_gantry', 170, 150, (ctx) => {
    ctx.fillStyle = '#3f3f46';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(14, 20, 14, 128);
    ctx.strokeRect(14, 20, 14, 128);
    ctx.fillRect(142, 20, 14, 128);
    ctx.strokeRect(142, 20, 14, 128);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(10, 14, 150, 32);
    ctx.strokeRect(10, 14, 150, 32);
    for (let x = 22; x < 146; x += 20) {
      ctx.fillStyle = (x / 20) % 2 === 0 ? '#ffffff' : '#18181b';
      ctx.fillRect(x, 22, 16, 16);
    }
  });

  mk(scene, 'env_prop_cryo_tube', 86, 154, (ctx) => {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(14, 10, 58, 22);
    ctx.strokeRect(14, 10, 58, 22);
    ctx.fillRect(14, 126, 58, 26);
    ctx.strokeRect(14, 126, 58, 26);
    const cg = ctx.createLinearGradient(18, 32, 68, 32);
    cg.addColorStop(0, 'rgba(52, 211, 153, 0.35)');
    cg.addColorStop(0.5, 'rgba(167, 243, 208, 0.78)');
    cg.addColorStop(1, 'rgba(16, 185, 129, 0.35)');
    ctx.fillStyle = cg;
    ctx.fillRect(18, 32, 50, 94);
    ctx.strokeRect(18, 32, 50, 94);
  });

  mk(scene, 'env_prop_trailer', 230, 134, (ctx) => {
    // Abandoned camper trailer
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(14, 26, 200, 88, 18);
    ctx.fill();
    ctx.stroke();
    // Rusty stripe
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(16, 68, 196, 16);
    // Cracked window & door
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, 40, 44, 24);
    ctx.strokeRect(36, 40, 44, 24);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(126, 40, 36, 72);
    ctx.strokeRect(126, 40, 36, 72);
    // Flat tire
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(92, 114, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  mk(scene, 'env_prop_junk_pile', 120, 74, (ctx) => {
    ctx.fillStyle = '#52525b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(36, 52, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(46, 30, 48, 38);
    ctx.strokeRect(46, 30, 48, 38);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(18, 18, 42, 22);
    ctx.strokeRect(18, 18, 42, 22);
  });

  mk(scene, 'env_prop_dog_house', 98, 92, (ctx) => {
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(18, 36, 62, 54);
    ctx.strokeRect(18, 36, 62, 54);
    ctx.beginPath();
    ctx.moveTo(8, 40);
    ctx.lineTo(49, 10);
    ctx.lineTo(90, 40);
    ctx.closePath();
    ctx.fillStyle = '#78350f';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#140d07';
    ctx.beginPath();
    ctx.arc(49, 68, 15, Math.PI, 0);
    ctx.lineTo(64, 90);
    ctx.lineTo(34, 90);
    ctx.closePath();
    ctx.fill();
  });

  mk(scene, 'env_prop_lava_crack', 110, 42, (ctx) => {
    const g = ctx.createRadialGradient(55, 24, 4, 55, 24, 52);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.85)');
    g.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 110, 42);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 32);
    ctx.lineTo(38, 18);
    ctx.lineTo(58, 28);
    ctx.lineTo(96, 16);
    ctx.stroke();
  });

  mk(scene, 'env_prop_ruined_building', 190, 180, (ctx) => {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(16, 178);
    ctx.lineTo(16, 36);
    ctx.lineTo(56, 68);
    ctx.lineTo(94, 24);
    ctx.lineTo(132, 56);
    ctx.lineTo(174, 42);
    ctx.lineTo(174, 178);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(42, 86, 34, 42);
    ctx.fillRect(108, 86, 34, 42);
  });

  mk(scene, 'env_prop_broken_fence', 116, 56, (ctx) => {
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    [16, 54, 92].forEach((x, idx) => {
      ctx.save();
      ctx.translate(x, 54);
      ctx.rotate(idx === 1 ? 0.14 : -0.05);
      ctx.fillRect(-6, -48, 12, 48);
      ctx.strokeRect(-6, -48, 12, 48);
      ctx.restore();
    });
    ctx.fillRect(8, 22, 98, 8);
    ctx.strokeRect(8, 22, 98, 8);
  });

  mk(scene, 'env_prop_graffiti_wall', 164, 124, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(10, 14, 144, 108);
    ctx.strokeRect(10, 14, 144, 108);
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(54, 62, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(72, 42, 56, 20);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(34, 82, 88, 12);
  });
}
