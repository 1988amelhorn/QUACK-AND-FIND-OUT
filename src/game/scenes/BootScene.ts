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
    GameBridge.onBootComplete();
    this.scene.start('MenuCabinScene');
  }
}
