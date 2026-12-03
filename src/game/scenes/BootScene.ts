import Phaser from 'phaser';
import { generateAllPhaserTextures } from '../art/CartoonArtist';
import { GameBridge } from '../GameBridge';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    this.load.on('progress', (val: number) => {
      GameBridge.onBootProgress(val * 0.55);
    });

    // 1. Pete the Military Duck (16-frame illustrated sprite sheet)
    for (let i = 0; i < 4; i++) {
      this.load.image(`art_pete_idle_${i}`, `/assets/characters/pete_idle_${i}.png`);
      this.load.image(`art_pete_run_${i}`, `/assets/characters/pete_run_${i}.png`);
    }
    ['jump', 'fall', 'crouch', 'swim', 'shoot', 'hurt', 'ko', 'victory'].forEach((pose) => {
      this.load.image(`art_pete_${pose}`, `/assets/characters/pete_${pose}.png`);
    });

    // 2. Enemies
    for (let i = 0; i < 8; i++) {
      this.load.image(`art_raccoon_run_${i}`, `/assets/enemies/raccoon_run_${i}.png`);
    }
    for (let i = 0; i < 4; i++) {
      this.load.image(`art_raccoon_attack_${i}`, `/assets/enemies/raccoon_attack_${i}.png`);
    }
    this.load.image('art_raccoon_hit', '/assets/enemies/raccoon_hit.png');
    this.load.image('art_raccoon_stun', '/assets/enemies/raccoon_stun.png');
    this.load.image('art_raccoon_dead', '/assets/enemies/raccoon_dead.png');
    this.load.image('art_alligator_lurk', '/assets/enemies/alligator_lurk.png');
    this.load.image('art_snake_coiled', '/assets/enemies/snake_coiled.png');
    this.load.image('art_boar_charge', '/assets/enemies/boar_charge.png');
    this.load.image('art_hawk_dive', '/assets/enemies/hawk_dive.png');

    // 3. Featured & Campaign Custom Boss Characters
    ['idle', 'walk', 'attack', 'stun'].forEach((p) => {
      this.load.image(`art_boss_legend_${p}`, `/assets/bosses/boss_legend_${p}.png`);
      this.load.image(`art_boss_diane_${p}`, `/assets/bosses/boss_diane_${p}.png`);
      this.load.image(`art_boss_sandwich_${p}`, `/assets/bosses/boss_sandwich_${p}.png`);
    });
    ['idle', 'walk', 'gulp', 'stun'].forEach((p) => {
      this.load.image(`art_boss_josh_${p}`, `/assets/bosses/boss_josh_${p}.png`);
    });
    ['idle', 'attack', 'rage', 'stun'].forEach((p) => {
      this.load.image(`art_boss_final_${p}`, `/assets/bosses/boss_final_${p}.png`);
    });

    // World 1..9 Bosses & Pink-Visor Gosling
    this.load.image('art_boss_pink_menace', '/assets/bosses/boss_pink_menace.png');
    this.load.image('art_boss_captain_carrot', '/assets/bosses/boss_captain_carrot.png');
    this.load.image('art_boss_neon_overlord', '/assets/bosses/boss_neon_overlord.png');
    this.load.image('art_boss_canyon_outlaw', '/assets/bosses/boss_canyon_outlaw.png');
    this.load.image('art_boss_lavender_lunatic', '/assets/bosses/boss_lavender_lunatic.png');
    this.load.image('art_boss_drift_queen', '/assets/bosses/boss_drift_queen.png');
    this.load.image('art_boss_pond_guardian', '/assets/bosses/boss_pond_guardian.png');
    this.load.image('art_boss_pond_gosling', '/assets/bosses/boss_pond_gosling.png');
    this.load.image('art_boss_professor_four', '/assets/bosses/boss_professor_four.png');

    // Portraits
    this.load.image('boss_face_the_legend', '/assets/bosses/portrait_the_legend.png');
    this.load.image('boss_face_diane', '/assets/bosses/portrait_diane.png');
    this.load.image('boss_face_throat_goat_josh', '/assets/bosses/portrait_throat_goat_josh.png');
    this.load.image('boss_face_sandwich_supreme', '/assets/bosses/portrait_sandwich_supreme.png');
    this.load.image('boss_face_the_pink_menace', '/assets/bosses/portrait_pink_menace.png');
    this.load.image('boss_face_captain_carrot', '/assets/bosses/portrait_captain_carrot.png');
    this.load.image('boss_face_neon_overlord', '/assets/bosses/portrait_neon_overlord.png');
    this.load.image('boss_face_canyon_outlaw', '/assets/bosses/portrait_canyon_outlaw.png');
    this.load.image('boss_face_lavender_lunatic', '/assets/bosses/portrait_lavender_lunatic.png');
    this.load.image('boss_face_drift_queen', '/assets/bosses/portrait_drift_queen.png');
    this.load.image('boss_face_pond_guardian', '/assets/bosses/portrait_pond_guardian.png');
    this.load.image('boss_face_professor_four', '/assets/bosses/portrait_professor_four.png');
    this.load.image('boss_face_the_final_boss', '/assets/bosses/portrait_the_final_boss.png');

    // 4. Home Woodland Hero & All 10 Seamless Biome Backdrops
    this.load.image('art_home_woodland_hero', '/assets/backgrounds/home_woodland_hero.png');
    this.load.image('art_bg_level1_sunset_farm', '/assets/backgrounds/level1_sunset_farm.png');
    this.load.image('art_bg_level1_far_forest', '/assets/backgrounds/level1_far_forest.png');
    this.load.image('art_bg_level2_swamp', '/assets/backgrounds/level2_swamp.png');
    this.load.image('art_bg_level3_neon_town', '/assets/backgrounds/level3_neon_town.png');
    this.load.image('art_bg_level4_snow_bunker', '/assets/backgrounds/level4_snow_bunker.png');
    this.load.image('art_bg_world_1_industrial', '/assets/backgrounds/world_1_industrial.png');
    this.load.image('art_bg_world_2_mutant_farm', '/assets/backgrounds/world_2_mutant_farm.png');
    this.load.image('art_bg_world_3_neon_city', '/assets/backgrounds/world_3_neon_city.png');
    this.load.image('art_bg_world_4_desert_canyon', '/assets/backgrounds/world_4_desert_canyon.png');
    this.load.image('art_bg_world_5_golden_casino', '/assets/backgrounds/world_5_golden_casino.png');
    this.load.image('art_bg_world_6_purple_mountain', '/assets/backgrounds/world_6_purple_mountain.png');
    this.load.image('art_bg_world_7_turbo_speedway', '/assets/backgrounds/world_7_turbo_speedway.png');
    this.load.image('art_bg_world_8_sanctuary', '/assets/backgrounds/world_8_sanctuary.png');
    this.load.image('art_bg_world_9_secret_lab', '/assets/backgrounds/world_9_secret_lab.png');
    this.load.image('art_bg_world_10_trailer_park', '/assets/backgrounds/world_10_trailer_park.png');

    // 5. Terrain, Bridges, Props & Collectibles
    this.load.image('art_wood_bridge', '/assets/terrain/wood_bridge.png');
    this.load.image('art_wood_platform', '/assets/terrain/wood_platform.png');
    this.load.image('art_ground_grass_block', '/assets/terrain/ground_grass_block.png');
    this.load.image('art_cypress_tree', '/assets/terrain/cypress_tree.png');
    this.load.image('art_cattails_lilypad', '/assets/terrain/cattails_lilypad.png');
    this.load.image('art_crate', '/assets/terrain/crate.png');
    this.load.image('art_hay_bale', '/assets/terrain/hay_bale.png');
    this.load.image('art_explosive_barrel', '/assets/terrain/explosive_barrel.png');
    this.load.image('art_golden_egg', '/assets/terrain/golden_egg.png');
    this.load.image('art_duck_cage', '/assets/terrain/duck_cage.png');

    // 6. Weapons & VFX
    this.load.image('art_wep_shotgun', '/assets/weapons/shotgun.png');
    this.load.image('art_wep_pistol', '/assets/weapons/pistol.png');
    this.load.image('art_wep_blaster', '/assets/weapons/blaster.png');
    this.load.image('art_wep_grenade', '/assets/weapons/grenade.png');
    this.load.image('art_muzzle_flash_0', '/assets/effects/muzzle_flash_0.png');
    this.load.image('art_muzzle_flash_1', '/assets/effects/muzzle_flash_1.png');
    this.load.image('art_explosion', '/assets/effects/explosion.png');
    this.load.image('art_smoke_puff', '/assets/effects/smoke_puff.png');
    this.load.image('art_shell_casing_0', '/assets/effects/shell_casing_0.png');

    // 7. UI Assets
    this.load.image('art_pete_portrait', '/assets/ui/pete_portrait.png');
  }

  create(): void {
    generateAllPhaserTextures(this, (pct) => {
      GameBridge.onBootProgress(0.55 + pct * 0.45);
    });

    // Pink bikini hero: animated transparent canvas sprites, independent of gameplay.
    for (const pose of ['idle_0','idle_1','idle_2','idle_3','run_0','run_1','run_2','run_3','jump','fall','swim','hurt']) {
      const tex = this.textures.createCanvas('pink_hero_'+pose, 120, 150);
      if (!tex) continue;
      const c = tex.context;
      const run = pose.startsWith('run');
      const phase = run ? Number(pose.slice(-1))*Math.PI/2 : 0;
      const swing = run ? Math.sin(phase)*19 : 0;
      const jump = pose === 'jump' || pose === 'fall' || pose === 'swim';
      const skin = '#d89b79', edge = '#613e32', pink = '#ff078e';
      const line = (pts:number[][], w:number, color:string) => {
        c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); pts.slice(1).forEach(p=>c.lineTo(p[0],p[1]));
        c.lineCap='round'; c.lineJoin='round'; c.strokeStyle=edge;c.lineWidth=w+3;c.stroke();c.strokeStyle=color;c.lineWidth=w;c.stroke();
      };
      const oval = (x:number,y:number,rx:number,ry:number,color:string) => {
        c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1.5;c.stroke();
      };
      const poly = (pts:number[][],color:string) => {c.beginPath();c.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>c.lineTo(p[0],p[1]));c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1.5;c.stroke();};
      const bob = run ? Math.abs(Math.sin(phase))*3 : Number(pose.slice(-1))%2 || 0;
      c.translate(0,-bob);
      line([[49,83],[45+swing*.5,106],[42+swing, jump?117:137]],14,skin);
      line([[69,83],[72-swing*.5,106],[75-swing,jump?119:137]],15,skin);
      oval(46+swing,jump?118:139,10,4,skin);oval(79-swing,jump?120:139,10,4,skin);
      line([[43,43],[29,62],[45+swing*.3,77]],12,skin);
      oval(59,65,26,32,skin);
      poly([[37,77],[59,86],[81,77],[67,96],[52,96]],pink);
      line([[43,44],[52,28]],3,pink);line([[75,44],[66,28]],3,pink);
      poly([[47,42],[35,61],[59,61]],pink);poly([[70,42],[59,61],[83,61]],pink);
      oval(59,62,3,2,'#f6c4a5');oval(60,76,2,2,'#925c46');
      line([[77,44],[89,58],[99,49+swing*.3]],12,skin);
      oval(100,49+swing*.3,6,6,skin);
      oval(60,25,17,20,skin);
      oval(60,12,19,10,'#e9e6df');
      c.strokeStyle='#b7b2ab';c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(44+i*7,8);c.lineTo(48+i*6,17);c.stroke();}
      oval(54,24,2,1.6,'#45352e');oval(66,24,2,1.6,'#45352e');
      line([[60,25],[58,30],[62,30]],1.3,'#b67a61');
      oval(60,35,5,pose==='hurt'?4:2,'#8e514a');
      tex.refresh();
    }

    GameBridge.onBootComplete();
    this.scene.start('MenuCabinScene');
  }
}
