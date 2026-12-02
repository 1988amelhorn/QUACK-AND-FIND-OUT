import { EnemySpecies, MapDef, PowerUpId } from '../types';

export interface GroundSegment {
  x: number;
  w: number;
  topY: number;
  kind: 'grass' | 'wood_bridge' | 'metal' | 'stone' | 'ice';
}

export interface PlatformBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  moving?: boolean;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  origX: number;
  origY: number;
}

export interface WaterZone {
  x: number;
  w: number;
  surfaceY: number;
  bottomY: number;
  toxic?: boolean;
}

export interface SecretRoom {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  discovered: boolean;
  rewardText: string;
}

export interface PropCrate {
  id: string;
  x: number;
  y: number;
  kind: 'crate' | 'barrel_tnt' | 'hay_bale' | 'sign';
  hp: number;
  broken: boolean;
  signText?: string;
}

export interface DucklingCage {
  id: string;
  x: number;
  y: number;
  hp: number;
  freed: boolean;
}

export interface GoldenEggPickup {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  value: number;
}

export type RaccoonBehavior = 'patrol' | 'charge' | 'jump' | 'throw';

export interface EnemySpawnPoint {
  x: number;
  y: number;
  species: EnemySpecies;
  patrolMinX: number;
  patrolMaxX: number;
  inWater?: boolean;
  behavior?: RaccoonBehavior;
}

export interface CheckpointFlag {
  id: string;
  x: number;
  y: number;
  sectionIndex: number;
  label: string;
  activated: boolean;
}

export interface BouncePad {
  x: number;
  y: number;
  boostVy: number;
}

export interface CollapsingBridge {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  origY: number;
  stepped: boolean;
  stepTimer: number;
  collapsed: boolean;
  respawnTimer: number;
}

export interface ZiplineTrack {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface MineCartObj {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
}

export interface SecretWall {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  broken: boolean;
}

export interface FallingHazard {
  id: string;
  triggerX: number;
  x: number;
  y: number;
  vy: number;
  kind: 'rock' | 'tree' | 'stalactite';
  triggered: boolean;
  fallen: boolean;
}

export interface PowerUpSpawn {
  x: number;
  y: number;
  kind: PowerUpId;
}

export interface MinibossTrigger {
  id: string;
  triggerX: number;
  arenaX: number;
  bossX: number;
}

export type SceneryKind =
  | 'barn'
  | 'windmill'
  | 'cypress'
  | 'bush'
  | 'sign'
  | 'neon_sign'
  | 'snow_pine'
  | 'gear_pipe'
  | 'mushroom'
  | 'hollow_log'
  | 'waterfall'
  | 'cactus'
  | 'mine_shaft'
  | 'marquee'
  | 'fountain'
  | 'tombstone'
  | 'lantern'
  | 'race_gantry'
  | 'cryo_tube'
  | 'trailer'
  | 'junk_pile'
  | 'dog_house'
  | 'lava_crack'
  | 'ruined_building'
  | 'broken_fence'
  | 'graffiti_wall';

export interface SceneryProp {
  x: number;
  y: number;
  kind: SceneryKind;
  scale?: number;
}

export interface SideScrollLevelData {
  worldWidth: number;
  worldHeight: number;
  baseGroundY: number;
  spawnX: number;
  spawnY: number;
  bossArenaX: number;
  bossSpawnX: number;
  bossSpawnY: number;
  miniboss?: MinibossTrigger;
  sections: [number, number, number]; // Start X of sections 1, 2, 3
  grounds: GroundSegment[];
  platforms: PlatformBox[];
  waterZones: WaterZone[];
  secrets: SecretRoom[];
  crates: PropCrate[];
  cages: DucklingCage[];
  goldenEggs: GoldenEggPickup[];
  enemySpawns: EnemySpawnPoint[];
  checkpoints: CheckpointFlag[];
  bouncePads: BouncePad[];
  collapsingBridges: CollapsingBridge[];
  ziplines: ZiplineTrack[];
  mineCarts: MineCartObj[];
  secretWalls: SecretWall[];
  fallingHazards: FallingHazard[];
  powerUps: PowerUpSpawn[];
  scenery: SceneryProp[];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const POWERUP_POOL: PowerUpId[] = [
  'golden_duck',
  'rapid_quack',
  'super_duck',
  'bread_magnet',
  'double_damage',
  'speed_duck',
  'extra_life',
];

export function buildSideScrollLevel(mapDef: MapDef, _seedSalt = 1): SideScrollLevelData {
  const isCampaignWorld = typeof mapDef.worldNumber === 'number';
  const lvlNum = mapDef.worldNumber || mapDef.levelNumber || 1;
  const rng = seededRand(lvlNum * 7919 + 421);

  const worldWidth = isCampaignWorld ? 14200 : 7800;
  const worldHeight = 1040;
  const baseGroundY = 690;

  const bossArenaX = worldWidth - 1520;
  const minibossArenaX = isCampaignWorld ? 4700 : 3200;

  const grounds: GroundSegment[] = [];
  const platforms: PlatformBox[] = [];
  const waterZones: WaterZone[] = [];
  const secrets: SecretRoom[] = [];
  const crates: PropCrate[] = [];
  const cages: DucklingCage[] = [];
  const goldenEggs: GoldenEggPickup[] = [];
  const enemySpawns: EnemySpawnPoint[] = [];
  const checkpoints: CheckpointFlag[] = [];
  const bouncePads: BouncePad[] = [];
  const collapsingBridges: CollapsingBridge[] = [];
  const ziplines: ZiplineTrack[] = [];
  const mineCarts: MineCartObj[] = [];
  const secretWalls: SecretWall[] = [];
  const fallingHazards: FallingHazard[] = [];
  const powerUps: PowerUpSpawn[] = [];
  const scenery: SceneryProp[] = [];

  const groundKindForMap: GroundSegment['kind'] =
    mapDef.id === 'world_3_neon_city' ||
    mapDef.id === 'world_1_industrial' ||
    mapDef.id === 'world_7_turbo_speedway' ||
    mapDef.id === 'world_9_secret_lab' ||
    mapDef.id === 'trash_panda_territory'
      ? 'metal'
      : mapDef.id === 'the_final_quackdown'
      ? 'ice'
      : mapDef.id === 'world_4_desert_canyon' || mapDef.id === 'world_6_purple_mountain'
      ? 'stone'
      : 'grass';

  const SIGN_QUIPS = [
    'NO DUCKS',
    'FREE BREAD?',
    'TRASH ONLY',
    'KEEP OUT!',
    'BEWARE DAWG',
    'QUACK ZONE',
    'BOSS AHEAD',
    'DANGER!',
  ];

  const worldSceneryKinds = (): SceneryKind[] => {
    switch (mapDef.id) {
      case 'world_1_industrial':
        return ['gear_pipe', 'broken_fence', 'gear_pipe', 'ruined_building'];
      case 'world_2_mutant_farm':
        return ['cypress', 'mushroom', 'hollow_log', 'waterfall', 'broken_fence'];
      case 'world_3_neon_city':
        return ['neon_sign', 'graffiti_wall', 'ruined_building', 'neon_sign'];
      case 'world_4_desert_canyon':
        return ['cactus', 'mine_shaft', 'broken_fence', 'waterfall'];
      case 'world_5_golden_casino':
        return ['marquee', 'fountain', 'neon_sign', 'lantern'];
      case 'world_6_purple_mountain':
        return ['tombstone', 'lantern', 'waterfall', 'snow_pine'];
      case 'world_7_turbo_speedway':
        return ['race_gantry', 'broken_fence', 'neon_sign', 'gear_pipe'];
      case 'world_8_duck_sanctuary':
        return ['cypress', 'mushroom', 'hollow_log', 'waterfall'];
      case 'world_9_secret_lab':
        return ['snow_pine', 'cryo_tube', 'waterfall', 'gear_pipe'];
      case 'world_10_trailer_park':
        return ['trailer', 'junk_pile', 'dog_house', 'lava_crack', 'ruined_building', 'broken_fence'];
      case 'swamp_of_no_return':
        return ['cypress', 'hollow_log', 'mushroom', 'waterfall'];
      case 'trash_panda_territory':
        return ['neon_sign', 'graffiti_wall', 'junk_pile'];
      case 'the_final_quackdown':
        return ['snow_pine', 'cryo_tube', 'broken_fence'];
      default:
        return ['cypress', 'broken_fence', 'mushroom'];
    }
  };
  const biomeProps = worldSceneryKinds();
  const verticalWorld = [4, 6, 8].includes(lvlNum);
  const machineryWorld = [1, 7, 9].includes(lvlNum);
  const wetWorld = [2, 8].includes(lvlNum);

  // Scenery props across the whole level (varied starting landmarks per biome)
  if (mapDef.id === 'world_1_industrial') {
    scenery.push({ x: 250, y: baseGroundY, kind: 'gear_pipe', scale: 1.0 });
    scenery.push({ x: 760, y: baseGroundY, kind: 'ruined_building', scale: 0.95 });
  } else if (mapDef.id === 'world_10_trailer_park') {
    scenery.push({ x: 260, y: baseGroundY, kind: 'trailer', scale: 1.0 });
    scenery.push({ x: 780, y: baseGroundY, kind: 'dog_house', scale: 0.95 });
  } else {
    scenery.push({ x: 260, y: baseGroundY, kind: 'barn', scale: 1.0 });
    if (lvlNum % 2 === 1) {
      scenery.push({ x: 860, y: baseGroundY - 12, kind: 'windmill', scale: 0.95 });
    }
  }

  // Strictly separate land/platform enemies from aquatic-only enemies (alligator!)
  const landSpecies = mapDef.enemies.filter((sp) => {
    return sp !== 'alligator' && sp !== 'hawk' && sp !== 'owl' && sp !== 'bat';
  });
  const raccoonFamily: EnemySpecies[] = (['raccoon', 'trash_raccoon', 'grenade_raccoon', 'ninja_raccoon', 'armored_raccoon'] as EnemySpecies[]).filter(
    (r) => mapDef.enemies.includes(r)
  );
  const flyingSpecies = mapDef.enemies.filter(
    (sp) => sp === 'hawk' || sp === 'owl' || sp === 'bat'
  );
  const hasAlligators = mapDef.enemies.includes('alligator');

  const pickLand = (preferRaccoon = false): EnemySpecies => {
    if (preferRaccoon) {
      if (raccoonFamily.length > 0) return raccoonFamily[Math.floor(rng() * raccoonFamily.length)];
      return rng() < 0.72 ? 'raccoon' : 'grenade_raccoon';
    }
    return landSpecies.length > 0
      ? landSpecies[Math.floor(rng() * landSpecies.length)]
      : 'raccoon';
  };

  const behaviors: RaccoonBehavior[] = ['patrol', 'charge', 'jump', 'throw'];

  // Build progressive terrain chunks up to bossArenaX
  let cursorX = 0;
  let chunkIdx = 0;

  while (cursorX < bossArenaX - 240) {
    chunkIdx++;
    const nearMiniboss = Math.abs(cursorX - minibossArenaX) < 1100;
    const isWaterGap =
      !nearMiniboss &&
      chunkIdx > 1 &&
      chunkIdx % 3 === 0 &&
      cursorX + 680 < bossArenaX - 200;

    if (isWaterGap) {
      const gapW = 350 + Math.min(90, (lvlNum - 1) * 10) + Math.floor(rng() * 70);
      const waterY = baseGroundY + 34;
      // Alternate safe water crossings with real platforming pits.
      const dryPit = (!wetWorld && chunkIdx % 6 === 3) || (lvlNum >= 6 && chunkIdx % 9 === 0);

      if (!dryPit) waterZones.push({
        x: cursorX,
        w: gapW,
        surfaceY: waterY,
        bottomY: baseGroundY + 170,
        toxic: mapDef.id === 'world_9_secret_lab' || mapDef.id === 'swamp_of_no_return',
      });

      // Every odd water gap uses a collapsing bridge or a wooden bridge + upper moving/zipline path
      if (!dryPit && chunkIdx % 6 === 0) {
        collapsingBridges.push({
          id: `col_${chunkIdx}`,
          x: cursorX + 18,
          y: baseGroundY + 2,
          w: gapW - 36,
          h: 22,
          origY: baseGroundY + 2,
          stepped: false,
          stepTimer: 0,
          collapsed: false,
          respawnTimer: 0,
        });
        ziplines.push({
          x1: cursorX + 10,
          y1: baseGroundY - 175,
          x2: cursorX + gapW - 10,
          y2: baseGroundY - 140,
        });
      } else if (!dryPit) {
        grounds.push({
          x: cursorX + 10,
          w: gapW - 20,
          topY: baseGroundY + 2,
          kind: 'wood_bridge',
        });
        // Raccoon bridge sentry on solid wooden bridges!
        if (chunkIdx % 2 === 1) {
          enemySpawns.push({
            x: cursorX + gapW * 0.55,
            y: baseGroundY - 26,
            species: pickLand(true),
            patrolMinX: cursorX + 36,
            patrolMaxX: cursorX + gapW - 36,
            inWater: false,
            behavior: chunkIdx % 4 === 1 ? 'throw' : 'jump',
          });
        }
      }

      // Elevated wooden platform above gap with Golden Eggs
      platforms.push({
        id: `gap_plat_${chunkIdx}`,
        x: cursorX + gapW * 0.24,
        y: baseGroundY - (dryPit ? 75 : 140),
        w: Math.max(150, gapW * 0.52),
        h: 22,
        oneWay: true,
        moving: !dryPit && chunkIdx % 9 === 0,
        moveAxis: 'x',
        moveRange: 85,
        moveSpeed: 1.5,
        origX: cursorX + gapW * 0.24,
        origY: baseGroundY - (dryPit ? 75 : 140),
      });

      goldenEggs.push(
        { id: `egg_w_${chunkIdx}_1`, x: cursorX + gapW * 0.4, y: baseGroundY - (dryPit ? 119 : 184), collected: false, value: 1 },
        { id: `egg_w_${chunkIdx}_2`, x: cursorX + gapW * 0.6, y: baseGroundY - (dryPit ? 119 : 184), collected: false, value: 1 }
      );

      // ALLIGATORS ONLY IN WATER ZONES (strictly clamped to water surface & bounds!)
      if (!dryPit && (hasAlligators || chunkIdx % 2 === 0)) {
        enemySpawns.push({
          x: cursorX + gapW * 0.5,
          y: waterY + 24,
          species: 'alligator',
          patrolMinX: cursorX + 42,
          patrolMaxX: cursorX + gapW - 42,
          inWater: true,
        });
      }

      cursorX += gapW;
    } else {
      const segW = nearMiniboss ? 1100 : 720 + Math.floor(rng() * 340);
      const stepOffset =
        chunkIdx === 1 || nearMiniboss
          ? 0
          : chunkIdx % 4 === 1
          ? -44
          : chunkIdx % 4 === 2
          ? -18
          : 0;
      const segTopY = baseGroundY + stepOffset;

      grounds.push({
        x: cursorX,
        w: segW,
        topY: segTopY,
        kind: groundKindForMap,
      });

      // Rich varied world-specific scenery props across every chunk
      if (chunkIdx > 1 || cursorX > 500) {
        const pKind = biomeProps[(chunkIdx + lvlNum) % biomeProps.length];
        scenery.push({
          x: cursorX + 115 + Math.floor(rng() * 140),
          y: segTopY,
          kind: pKind,
          scale: 0.88 + rng() * 0.28,
        });
        if (segW > 820) {
          const pKind2 = biomeProps[(chunkIdx + lvlNum + 2) % biomeProps.length];
          scenery.push({
            x: cursorX + segW - 180 - Math.floor(rng() * 80),
            y: segTopY,
            kind: pKind2,
            scale: 0.84 + rng() * 0.25,
          });
        }
      }

      // Extra biome landmarks between existing props, without affecting collision or RNG.
      if (chunkIdx > 1 && !nearMiniboss && segW >= 720) {
        scenery.push({
          x: cursorX + segW * 0.48,
          y: segTopY,
          kind: biomeProps[(chunkIdx * 3 + lvlNum + 1) % biomeProps.length],
          scale: 0.72 + (chunkIdx % 3) * 0.12,
        });
      }

      // Optional elevated collectible routes reward exploration rather than rushing.
      if (!nearMiniboss && chunkIdx > 1 && chunkIdx % 4 === 0) {
        const shelfX = cursorX + segW * 0.62;
        const shelfY = segTopY - 95;
        platforms.push({ id: `bonus_shelf_${chunkIdx}`, x: shelfX, y: shelfY, w: 150, h: 22, oneWay: true, origX: shelfX, origY: shelfY });
        for (let j = 0; j < 3; j++) {
          goldenEggs.push({ id: `bonus_egg_${chunkIdx}_${j}`, x: shelfX + 30 + j * 45, y: shelfY - 40, collected: false, value: 1 });
        }
      }
      // Destructible Wooden Sign in select chunks!
      if (!nearMiniboss && chunkIdx % 3 === 1) {
        crates.push({
          id: `sign_${chunkIdx}`,
          x: cursorX + 105,
          y: segTopY,
          kind: 'sign',
          hp: 18,
          broken: false,
          signText: SIGN_QUIPS[(chunkIdx + lvlNum) % SIGN_QUIPS.length],
        });
      }

      // Platforms & verticality (avoid cluttering inside miniboss arena center)
      if (!nearMiniboss && chunkIdx > 1) {
        const pW = 210 + Math.floor(rng() * 90);
        const pX = cursorX + 130 + rng() * Math.max(40, segW - pW - 220);
        const pY = segTopY - (125 + Math.floor(rng() * 35));
        const isMovingY = chunkIdx % (machineryWorld ? 2 : lvlNum >= 5 ? 3 : 5) === 0;

        platforms.push({
          id: `plat_${chunkIdx}_a`,
          x: pX,
          y: pY,
          w: pW,
          h: 24,
          oneWay: true,
          moving: isMovingY,
          moveAxis: 'y',
          moveRange: 64,
          moveSpeed: 1.7,
          origX: pX,
          origY: pY,
        });

        // Bounce pad leading to high shelf every ~3 chunks
        if (chunkIdx % (verticalWorld ? 2 : 3) === 1) {
          bouncePads.push({
            x: pX - 55,
            y: segTopY,
            boostVy: -940,
          });
          platforms.push({
            id: `plat_${chunkIdx}_high`,
            x: pX + 40,
            y: segTopY - 255,
            w: 175,
            h: 22,
            oneWay: true,
            origX: pX + 40,
            origY: segTopY - 255,
          });
          goldenEggs.push({
            id: `egg_hi_${chunkIdx}`,
            x: pX + 125,
            y: segTopY - 295,
            collected: false,
            value: 2,
          });
        }

        // Mine cart rail on rocky / industrial chunks
        if (chunkIdx % (machineryWorld ? 3 : 7) === (machineryWorld ? 1 : 4) && segW > 780) {
          mineCarts.push({
            id: `cart_${chunkIdx}`,
            x: cursorX + 200,
            y: segTopY,
            minX: cursorX + 90,
            maxX: cursorX + segW - 110,
            speed: 145,
            dir: 1,
          });
        }

        // Falling hazard (tree / boulder / stalactite)
        if (chunkIdx % (lvlNum >= 7 ? 4 : 6) === 2) {
          fallingHazards.push({
            id: `fall_${chunkIdx}`,
            triggerX: cursorX + segW * 0.42,
            x: cursorX + segW * 0.56,
            y: segTopY - 360,
            vy: 0,
            kind:
              mapDef.id === 'world_6_purple_mountain'
                ? 'stalactite'
                : mapDef.id === 'world_4_desert_canyon'
                ? 'rock'
                : 'tree',
            triggered: false,
            fallen: false,
          });
        }

        // Crates & TNT Barrels (near raccoon patrols so raccoons panic!)
        crates.push({
          id: `tnt_${chunkIdx}`,
          x: cursorX + segW - 155,
          y: segTopY,
          kind: chunkIdx % 2 === 0 ? 'barrel_tnt' : 'crate',
          hp: 36,
          broken: false,
        });
        if (chunkIdx % 3 === 0) {
          crates.push({
            id: `hay_${chunkIdx}`,
            x: cursorX + 90,
            y: segTopY,
            kind: 'hay_bale',
            hp: 40,
            broken: false,
          });
        }

        // Power-up pickups periodically along the route
        if (chunkIdx % 4 === 2) {
          const pKind = POWERUP_POOL[(chunkIdx + lvlNum) % POWERUP_POOL.length];
          powerUps.push({
            x: pX + pW * 0.5,
            y: pY - 36,
            kind: pKind,
          });
        }

        // Land & Platform Enemies (+35–40% raccoons! 2-4 normal, occasional 5-raccoon pack!)
        const isBigPack = chunkIdx % 5 === 3;
        const count = isBigPack && lvlNum >= 4 ? 5 : Math.min(4, 2 + Math.floor((lvlNum - 1) / 4) + (chunkIdx % 2 === 0 ? 1 : 0));
        for (let e = 0; e < count; e++) {
          const onPlat = e === 1 || (isBigPack && e === 3);
          const ex = onPlat
            ? pX + pW * (e === 3 ? 0.72 : 0.35)
            : cursorX + 185 + (e / Math.max(1, count)) * Math.max(210, segW - 320);
          // Favor raccoon encounters (~70% raccoons, rest biome wildlife)
          const species = pickLand(e % 3 !== 2);
          const behavior = behaviors[(chunkIdx + e + lvlNum) % behaviors.length];
          enemySpawns.push({
            x: ex,
            y: onPlat ? pY - 28 : segTopY - 28,
            species,
            patrolMinX: onPlat ? pX + 24 : cursorX + 55,
            patrolMaxX: onPlat ? pX + pW - 24 : cursorX + segW - 55,
            inWater: false,
            behavior,
          });
        }

        // Flying predators ONLY hawk / owl / bat
        if (flyingSpecies.length > 0 && chunkIdx % 2 === 1) {
          const fSp = flyingSpecies[chunkIdx % flyingSpecies.length];
          enemySpawns.push({
            x: cursorX + segW * 0.55,
            y: segTopY - 235,
            species: fSp,
            patrolMinX: cursorX + 70,
            patrolMaxX: cursorX + segW - 70,
          });
        }

        // Rescuable Duckling Cages (4-5 cages across campaign worlds!)
        if (chunkIdx === 4 || chunkIdx === 7 || (isCampaignWorld && (chunkIdx === 11 || chunkIdx === 14))) {
          cages.push({
            id: `cage_${chunkIdx}`,
            x: pX + pW * 0.5,
            y: pY,
            hp: 50,
            freed: false,
          });
        }
      } else if (chunkIdx === 1) {
        // Chunk 1 opening encounter: 2-3 friendly spaced raccoons past the starting barn!
        enemySpawns.push(
          {
            x: 520,
            y: segTopY - 28,
            species: pickLand(true),
            patrolMinX: 400,
            patrolMaxX: 680,
            inWater: false,
            behavior: 'patrol',
          },
          {
            x: 720,
            y: segTopY - 28,
            species: pickLand(true),
            patrolMinX: 590,
            patrolMaxX: segW - 55,
            inWater: false,
            behavior: 'jump',
          }
        );
      }

      cursorX += segW;
    }
  }

  // Breakable Secret Walls & Hidden Rooms / Waterfall Caves / Underground Tunnels!
  const tunnelX = Math.floor(worldWidth * 0.24);
  const waterfallRoomX = Math.floor(worldWidth * 0.62);
  secretWalls.push(
    {
      id: 'secret_wall_1',
      x: tunnelX - 45,
      y: baseGroundY - 120,
      w: 44,
      h: 120,
      hp: 85,
      broken: false,
    },
    {
      id: 'secret_wall_2',
      x: waterfallRoomX - 45,
      y: baseGroundY - 120,
      w: 44,
      h: 120,
      hp: 100,
      broken: false,
    }
  );

  secrets.push(
    {
      id: 'secret_tunnel_1',
      x: tunnelX,
      y: baseGroundY - 135,
      w: 320,
      h: 135,
      discovered: false,
      rewardText: 'SECRET UNDERGROUND TUNNEL! +3 Golden Eggs & Bonus Cache!',
    },
    {
      id: 'secret_waterfall_2',
      x: waterfallRoomX,
      y: baseGroundY - 150,
      w: 340,
      h: 150,
      discovered: false,
      rewardText: 'HIDDEN WATERFALL SANCTUARY! Golden Duck Power-Up + Eggs!',
    }
  );

  goldenEggs.push(
    { id: 'sec_egg_1', x: tunnelX + 90, y: baseGroundY - 46, collected: false, value: 2 },
    { id: 'sec_egg_2', x: tunnelX + 180, y: baseGroundY - 46, collected: false, value: 2 },
    { id: 'sec_egg_3', x: waterfallRoomX + 110, y: baseGroundY - 50, collected: false, value: 2 },
    { id: 'sec_egg_4', x: waterfallRoomX + 210, y: baseGroundY - 50, collected: false, value: 2 }
  );
  powerUps.push({
    x: waterfallRoomX + 160,
    y: baseGroundY - 100,
    kind: 'golden_duck',
  });

  // Checkpoints (Section 2, Section 3, AND Pre-Boss Checkpoint!)
  const sec2X = isCampaignWorld ? 4400 : 2600;
  const sec3X = isCampaignWorld ? 8900 : 4800;
  const preBossCheckpointX = bossArenaX - 180;

  checkpoints.push(
    {
      id: 'cp_sec2',
      x: sec2X,
      y: baseGroundY,
      sectionIndex: 2,
      label: mapDef.sectionNames?.[1] || 'Section 2 Checkpoint',
      activated: false,
    },
    {
      id: 'cp_sec3',
      x: sec3X,
      y: baseGroundY,
      sectionIndex: 3,
      label: mapDef.sectionNames?.[2] || 'Section 3 Checkpoint',
      activated: false,
    },
    {
      id: 'cp_preboss',
      x: preBossCheckpointX,
      y: baseGroundY,
      sectionIndex: 4,
      label: 'Boss Gate Checkpoint',
      activated: false,
    }
  );

  // Snap checkpoints to solid land, never a pit, bridge, or raised platform.
  // Prefer a safe approach before the nominal checkpoint position.
  for (const cp of checkpoints) {
    const candidates = grounds.filter(g => g.kind !== 'wood_bridge' && g.w >= 180 && g.x < bossArenaX);
    const safe = candidates.map(g => ({
      x: Math.max(g.x + 80, Math.min(cp.x, g.x + g.w - 80)),
      y: g.topY,
    })).filter(p => p.x < bossArenaX - 80);
    safe.sort((a, b) => Math.abs(a.x - cp.x) - Math.abs(b.x - cp.x));
    if (safe.length) {
      cp.x = safe[0].x;
      cp.y = safe[0].y;
    }
  }

  // Final Boss Arena Ground & Arena Platforms
  grounds.push({
    x: cursorX,
    w: worldWidth - cursorX + 260,
    topY: baseGroundY,
    kind: groundKindForMap,
  });

  platforms.push(
    {
      id: 'boss_plat_left',
      x: bossArenaX + 160,
      y: baseGroundY - 145,
      w: 220,
      h: 24,
      oneWay: true,
      origX: bossArenaX + 160,
      origY: baseGroundY - 145,
    },
    {
      id: 'boss_plat_right',
      x: bossArenaX + 740,
      y: baseGroundY - 145,
      w: 220,
      h: 24,
      oneWay: true,
      origX: bossArenaX + 740,
      origY: baseGroundY - 145,
    },
    {
      id: 'boss_plat_top',
      x: bossArenaX + 460,
      y: baseGroundY - 265,
      w: 200,
      h: 22,
      oneWay: true,
      origX: bossArenaX + 460,
      origY: baseGroundY - 265,
    }
  );

  bouncePads.push(
    { x: bossArenaX + 95, y: baseGroundY, boostVy: -940 },
    { x: bossArenaX + 1040, y: baseGroundY, boostVy: -940 }
  );

  crates.push(
    { id: 'boss_tnt_1', x: bossArenaX + 260, y: baseGroundY, kind: 'barrel_tnt', hp: 36, broken: false },
    { id: 'boss_tnt_2', x: bossArenaX + 860, y: baseGroundY, kind: 'barrel_tnt', hp: 36, broken: false }
  );

  return {
    worldWidth,
    worldHeight,
    baseGroundY,
    spawnX: 210,
    spawnY: baseGroundY - 40,
    bossArenaX,
    bossSpawnX: bossArenaX + 840,
    bossSpawnY: baseGroundY - 60,
    miniboss: mapDef.minibossId
      ? {
          id: mapDef.minibossId,
          triggerX: minibossArenaX,
          arenaX: minibossArenaX - 240,
          bossX: minibossArenaX + 460,
        }
      : undefined,
    sections: [0, sec2X, sec3X],
    grounds,
    platforms,
    waterZones,
    secrets,
    crates,
    cages,
    goldenEggs,
    enemySpawns,
    checkpoints,
    bouncePads,
    collapsingBridges,
    ziplines,
    mineCarts,
    secretWalls,
    fallingHazards,
    powerUps,
    scenery,
  };
}
