import { createSeededRng } from '../save/SaveManager';
import { EnemySpecies, EnemyVariant, MapDef } from '../types';

export interface GroundSegment {
  x: number;
  w: number;
  y: number;
}

export interface WaterZone {
  x: number;
  w: number;
  y: number;
  h: number;
  isToxic?: boolean;
  isMustard?: boolean;
  isLava?: boolean;
}

export type PlatformKind = 'wood' | 'bridge' | 'breakable' | 'sinking' | 'moving' | 'conveyor';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveDx?: number;
  moveDy?: number;
  speed?: number;
  conveyorSpeed?: number;
}

export interface LadderDef {
  x: number;
  topY: number;
  bottomY: number;
}

export interface UndergroundRoomDef {
  x: number;
  y: number;
  w: number;
  h: number;
  entranceX: number;
  exitX: number;
  isSecret?: boolean;
}

export interface PropPlacement {
  key: string;
  x: number;
  y: number;
  scale?: number;
  destructible?: boolean;
  explosive?: boolean;
  hp?: number;
  secretWall?: boolean;
}

export interface EnemySpawnDef {
  x: number;
  y: number;
  species: EnemySpecies;
  variant?: EnemyVariant;
  patrolMinX?: number;
  patrolMaxX?: number;
  inWater?: boolean;
}

export interface EggPlacement {
  x: number;
  y: number;
}

export interface CheckpointDef {
  index: number;
  x: number;
  y: number;
}

export interface CageDef {
  x: number;
  y: number;
}

export interface LandmarkDef {
  key: string;
  x: number;
  y: number;
  scale?: number;
  isWindmill?: boolean;
}

export interface SkyPalette {
  skyTop: number;
  skyMid: number;
  skyBot: number;
  sunColor: number;
  sunGlow: number;
  sunXRatio: number;
  sunY: number;
  hasMoon: boolean;
  hillFar: number;
  hillNear: number;
  grassTop: number;
  dirtFill: number;
  waterColor: number;
  waterHighlight: number;
}

export interface SideScrollLevelData {
  worldWidth: number;
  worldHeight: number;
  surfaceY: number;
  bossArenaX: number;
  bossArenaRightX: number;
  bossSpawnX: number;
  bossFloorY: number;
  palette: SkyPalette;
  groundSegments: GroundSegment[];
  waterZones: WaterZone[];
  platforms: PlatformDef[];
  ladders: LadderDef[];
  undergroundRooms: UndergroundRoomDef[];
  props: PropPlacement[];
  enemies: EnemySpawnDef[];
  eggs: EggPlacement[];
  checkpoints: CheckpointDef[];
  cages: CageDef[];
  landmarks: LandmarkDef[];
  hasCattails: boolean;
}

function getPaletteForMap(mapDef: MapDef): SkyPalette {
  switch (mapDef.propType) {
    case 'sunset_farm':
    case 'farm':
    case 'pond':
      return {
        skyTop: 0x2a1438,
        skyMid: 0xb93829,
        skyBot: 0xfb923c,
        sunColor: 0xfef08a,
        sunGlow: 0xf97316,
        sunXRatio: 0.72,
        sunY: 215,
        hasMoon: false,
        hillFar: 0x3b2d44,
        hillNear: 0x263f24,
        grassTop: 0x65a30d,
        dirtFill: 0x6b3e21,
        waterColor: 0x1e5c4e,
        waterHighlight: 0xfdba74,
      };
    case 'dark_swamp':
    case 'swamp':
    case 'forest':
      return {
        skyTop: 0x0b1f1c,
        skyMid: 0x1a3b34,
        skyBot: 0x3f6b58,
        sunColor: 0xd9f99d,
        sunGlow: 0x4ade80,
        sunXRatio: 0.68,
        sunY: 190,
        hasMoon: true,
        hillFar: 0x142a22,
        hillNear: 0x1d3b29,
        grassTop: 0x4d7c0f,
        dirtFill: 0x45311c,
        waterColor: 0x134e4a,
        waterHighlight: 0x86efac,
      };
    case 'neon_city':
    case 'town':
    case 'sewer':
      return {
        skyTop: 0x0f0c29,
        skyMid: 0x302b63,
        skyBot: 0x701a75,
        sunColor: 0xf9a8d4,
        sunGlow: 0xec4899,
        sunXRatio: 0.76,
        sunY: 185,
        hasMoon: true,
        hillFar: 0x1e1b4b,
        hillNear: 0x0f172a,
        grassTop: 0x475569,
        dirtFill: 0x1e293b,
        waterColor: 0x3b0764,
        waterHighlight: 0xf472b6,
      };
    case 'mountain_bunker':
    case 'snow':
      return {
        skyTop: 0x0f2537,
        skyMid: 0x1e4e6e,
        skyBot: 0x7dd3fc,
        sunColor: 0xf8fafc,
        sunGlow: 0xbae6fd,
        sunXRatio: 0.66,
        sunY: 190,
        hasMoon: false,
        hillFar: 0x475569,
        hillNear: 0x334155,
        grassTop: 0xe2e8f0,
        dirtFill: 0x475569,
        waterColor: 0x0369a1,
        waterHighlight: 0xe0f2fe,
      };
    case 'cemetery':
    case 'area51':
      return {
        skyTop: 0x090b1a,
        skyMid: 0x1e1b4b,
        skyBot: 0x4338ca,
        sunColor: 0xe0e7ff,
        sunGlow: 0x818cf8,
        sunXRatio: 0.74,
        sunY: 175,
        hasMoon: true,
        hillFar: 0x1e293b,
        hillNear: 0x111827,
        grassTop: 0x4b5563,
        dirtFill: 0x1f2937,
        waterColor: 0x312e81,
        waterHighlight: 0xa5b4fc,
      };
    default:
      return {
        skyTop: 0x290c14,
        skyMid: 0x7f1d1d,
        skyBot: 0xea580c,
        sunColor: 0xfef08a,
        sunGlow: 0xf59e0b,
        sunXRatio: 0.7,
        sunY: 195,
        hasMoon: false,
        hillFar: 0x3f231f,
        hillNear: 0x291815,
        grassTop: 0x65a30d,
        dirtFill: 0x451a03,
        waterColor: 0x1e3a5f,
        waterHighlight: 0xfbbf24,
      };
  }
}

export function buildSideScrollLevel(mapDef: MapDef, bossOnly?: boolean): SideScrollLevelData {
  const worldHeight = 1180;
  const surfaceY = 760;
  const palette = getPaletteForMap(mapDef);

  if (bossOnly) {
    const w = 1600;
    return {
      worldWidth: w,
      worldHeight,
      surfaceY,
      bossArenaX: 60,
      bossArenaRightX: w - 60,
      bossSpawnX: 1120,
      bossFloorY: surfaceY,
      palette,
      groundSegments: [{ x: 0, w, y: surfaceY }],
      waterZones: [],
      platforms: [
        { id: 'ba_l', x: 260, y: surfaceY - 145, w: 220, h: 24, kind: 'wood' },
        { id: 'ba_c', x: 670, y: surfaceY - 220, w: 260, h: 24, kind: 'wood' },
        { id: 'ba_r', x: 1120, y: surfaceY - 145, w: 220, h: 24, kind: 'wood' },
      ],
      ladders: [],
      undergroundRooms: [],
      props: [
        { key: 'art_explosive_barrel', x: 430, y: surfaceY, destructible: true, explosive: true, hp: 30 },
        { key: 'art_explosive_barrel', x: 1180, y: surfaceY, destructible: true, explosive: true, hp: 30 },
        { key: 'art_crate', x: 560, y: surfaceY, destructible: true, hp: 40 },
      ],
      enemies: [],
      eggs: [
        { x: 330, y: surfaceY - 185 },
        { x: 760, y: surfaceY - 260 },
        { x: 820, y: surfaceY - 260 },
        { x: 1200, y: surfaceY - 185 },
      ],
      checkpoints: [],
      cages: [],
      landmarks: [
        ...(mapDef.propType === 'sunset_farm' || mapDef.propType === 'farm' || mapDef.propType === 'pond'
          ? []
          : [
              {
                key:
                  mapDef.propType === 'dark_swamp'
                    ? 'ss_swamp_cabin'
                    : mapDef.propType === 'neon_city'
                      ? 'ss_factory_neon'
                      : 'ss_military_bunker',
                x: 240,
                y: surfaceY,
                scale: 0.95,
              },
            ]),
      ],
      hasCattails: mapDef.propType === 'sunset_farm' || mapDef.propType === 'dark_swamp',
    };
  }

  // Full 6200px Side-Scrolling Multi-Section Campaign / Classic Level!
  const worldWidth = 6200;
  const bossArenaX = 5080;
  const bossArenaRightX = 6120;
  const bossSpawnX = 5760;

  if (mapDef.id === 'backyard_boxing') {
    // LEVEL 1: THE RACCOON RUN — faithfully matches the reference screenshot right from spawn!
    return {
      worldWidth,
      worldHeight,
      surfaceY,
      bossArenaX,
      bossArenaRightX,
      bossSpawnX,
      bossFloorY: surfaceY,
      palette,
      groundSegments: [
        { x: 0, w: 660, y: surfaceY }, // Barn & Pete spawn bank
        { x: 1090, w: 690, y: surfaceY }, // Haystack & crate ridge
        { x: 2040, w: 720, y: surfaceY }, // Windmill meadow + tunnel entry
        { x: 3060, w: 660, y: surfaceY }, // Broken bridges over gator creek
        { x: 4010, w: 540, y: surfaceY }, // Second farm outpost
        { x: 4820, w: 1380, y: surfaceY }, // Lead-in + Backyard Boxing Arena
      ],
      waterZones: [
        { x: 640, w: 470, y: surfaceY + 38, h: 180 }, // Bridge creek #1 with lurking alligator!
        { x: 1760, w: 300, y: surfaceY + 42, h: 180 }, // Creek #2
        { x: 2740, w: 340, y: surfaceY + 40, h: 180 }, // Creek #3
        { x: 3700, w: 330, y: surfaceY + 40, h: 180 }, // Creek #4
        { x: 4530, w: 310, y: surfaceY + 42, h: 180 }, // Final moat before Boxing Ring
      ],
      platforms: [
        // Reference screenshot's wooden bridge + 3-egg elevated timber platform + right high tower!
        { id: 'l1_br1', x: 650, y: surfaceY - 4, w: 450, h: 26, kind: 'bridge' },
        { id: 'l1_plat1', x: 750, y: surfaceY - 155, w: 250, h: 24, kind: 'wood' },
        { id: 'l1_tower1', x: 1085, y: surfaceY - 185, w: 345, h: 26, kind: 'wood' },
        { id: 'l1_high1', x: 1470, y: surfaceY - 265, w: 210, h: 22, kind: 'wood' },
        { id: 'l1_br2', x: 1775, y: surfaceY - 4, w: 270, h: 26, kind: 'breakable' },
        { id: 'l1_mv1', x: 2280, y: surfaceY - 165, w: 190, h: 22, kind: 'moving', moveDx: 210, speed: 95 },
        { id: 'l1_sink1', x: 2770, y: surfaceY + 8, w: 140, h: 22, kind: 'sinking' },
        { id: 'l1_sink2', x: 2925, y: surfaceY + 6, w: 140, h: 22, kind: 'sinking' },
        { id: 'l1_high2', x: 3240, y: surfaceY - 175, w: 260, h: 24, kind: 'wood' },
        { id: 'l1_high3', x: 3540, y: surfaceY - 280, w: 210, h: 22, kind: 'wood' },
        { id: 'l1_br3', x: 3715, y: surfaceY - 4, w: 300, h: 26, kind: 'bridge' },
        { id: 'l1_mv2', x: 4220, y: surfaceY - 150, w: 180, h: 22, kind: 'moving', moveDy: -115, speed: 85 },
        { id: 'l1_br4', x: 4545, y: surfaceY - 4, w: 280, h: 26, kind: 'breakable' },
        // Boss arena tactical boxing corner platforms
        { id: 'l1_ba_l', x: 5220, y: surfaceY - 155, w: 220, h: 24, kind: 'wood' },
        { id: 'l1_ba_c', x: 5560, y: surfaceY - 245, w: 240, h: 24, kind: 'wood' },
        { id: 'l1_ba_r', x: 5890, y: surfaceY - 155, w: 210, h: 24, kind: 'wood' },
      ],
      ladders: [
        { x: 1180, topY: surfaceY - 185, bottomY: surfaceY },
        { x: 2440, topY: surfaceY, bottomY: surfaceY + 250 }, // Underground Bunker Tunnel!
        { x: 2660, topY: surfaceY, bottomY: surfaceY + 250 },
        { x: 3290, topY: surfaceY - 175, bottomY: surfaceY },
      ],
      undergroundRooms: [
        { x: 2180, y: surfaceY + 130, w: 620, h: 150, entranceX: 2440, exitX: 2660, isSecret: true },
      ],
      props: [
        // Reference image foreground props near barn & platforms!
        { key: 'art_hay_bale', x: 96, y: surfaceY, scale: 0.62, destructible: true, hp: 40 },
        { key: 'art_crate', x: 196, y: surfaceY, scale: 0.45, destructible: true, hp: 35 },
        { key: 'art_hay_bale', x: 1118, y: surfaceY, scale: 0.52, destructible: true, hp: 45 },
        { key: 'art_explosive_barrel', x: 1325, y: surfaceY - 185, scale: 0.46, destructible: true, explosive: true, hp: 25 },
        { key: 'art_explosive_barrel', x: 1380, y: surfaceY - 185, scale: 0.46, destructible: true, explosive: true, hp: 25 },
        { key: 'art_crate', x: 1580, y: surfaceY, scale: 0.45, destructible: true, hp: 40 },
        { key: 'prop_cracked_wall', x: 2310, y: surfaceY + 250, destructible: true, hp: 60, secretWall: true },
        { key: 'art_explosive_barrel', x: 3180, y: surfaceY, scale: 0.46, destructible: true, explosive: true, hp: 25 },
        { key: 'art_hay_bale', x: 3420, y: surfaceY, scale: 0.56, destructible: true, hp: 40 },
        { key: 'art_crate', x: 4160, y: surfaceY, scale: 0.45, destructible: true, hp: 40 },
        { key: 'art_explosive_barrel', x: 4380, y: surfaceY, scale: 0.46, destructible: true, explosive: true, hp: 25 },
        { key: 'art_explosive_barrel', x: 5400, y: surfaceY, scale: 0.48, destructible: true, explosive: true, hp: 30 },
        { key: 'art_explosive_barrel', x: 5840, y: surfaceY, scale: 0.48, destructible: true, explosive: true, hp: 30 },
      ],
      enemies: [
        // Visible right away across the first wooden bridge & upper tower (reference screenshot!)
        { x: 870, y: surfaceY - 10, species: 'raccoon', patrolMinX: 670, patrolMaxX: 1080 },
        { x: 1200, y: surfaceY - 190, species: 'raccoon', patrolMinX: 1100, patrolMaxX: 1400 },
        { x: 1330, y: surfaceY - 10, species: 'raccoon', patrolMinX: 1120, patrolMaxX: 1700 },
        { x: 875, y: surfaceY + 46, species: 'alligator', patrolMinX: 700, patrolMaxX: 1040, inWater: true },
        { x: 1560, y: surfaceY - 275, species: 'hawk', patrolMinX: 1380, patrolMaxX: 1780 },
        { x: 2180, y: surfaceY - 10, species: 'raccoon_armored', patrolMinX: 2060, patrolMaxX: 2660 },
        { x: 2580, y: surfaceY - 10, species: 'snake', patrolMinX: 2420, patrolMaxX: 2740 },
        { x: 2290, y: surfaceY + 245, species: 'raccoon', patrolMinX: 2200, patrolMaxX: 2760 }, // Tunnel guard
        { x: 1900, y: surfaceY + 48, species: 'alligator', patrolMinX: 1780, patrolMaxX: 2040, inWater: true },
        { x: 3250, y: surfaceY - 10, species: 'turtle', patrolMinX: 3080, patrolMaxX: 3650 },
        { x: 3360, y: surfaceY - 180, species: 'raccoon', patrolMinX: 3250, patrolMaxX: 3490 },
        { x: 3620, y: surfaceY - 340, species: 'hawk', patrolMinX: 3350, patrolMaxX: 3900 },
        { x: 4160, y: surfaceY - 10, species: 'raccoon_armored', patrolMinX: 4040, patrolMaxX: 4500 },
        { x: 4440, y: surfaceY - 10, species: 'boar', patrolMinX: 4180, patrolMaxX: 4520 },
        { x: 4920, y: surfaceY - 10, species: 'raccoon', patrolMinX: 4840, patrolMaxX: 5060 },
      ],
      eggs: [
        // 3 Golden Eggs floating right over the wooden bridge platform like the reference image!
        { x: 805, y: surfaceY - 205 },
        { x: 875, y: surfaceY - 205 },
        { x: 945, y: surfaceY - 205 },
        { x: 1525, y: surfaceY - 315 },
        { x: 1605, y: surfaceY - 315 },
        // Hidden underground secret stash!
        { x: 2250, y: surfaceY + 205 },
        { x: 2320, y: surfaceY + 205 },
        { x: 2390, y: surfaceY + 205 },
        { x: 3610, y: surfaceY - 330 },
        { x: 3675, y: surfaceY - 330 },
        { x: 4290, y: surfaceY - 280 },
      ],
      checkpoints: [
        { index: 1, x: 2090, y: surfaceY },
        { index: 2, x: 4060, y: surfaceY },
      ],
      cages: [
        { x: 1575, y: surfaceY - 265 },
        { x: 3650, y: surfaceY - 280 },
      ],
      landmarks: [
        // Opening farmstead uses the hand-painted parallax sunset_farm illustration; further sections feature outposts!
        { key: 'ss_windmill_tower', x: 2240, y: surfaceY - 40, scale: 1.0, isWindmill: true },
        { key: 'ss_barn_red', x: 2560, y: surfaceY, scale: 0.95 },
        { key: 'ss_windmill_tower', x: 4320, y: surfaceY - 40, scale: 1.1, isWindmill: true },
      ],
      hasCattails: true,
    };
  }

  // Deterministic, rich handcrafted-feel multi-section generator for Levels 2-4 and all Classic Pond regions!
  const rng = createSeededRng(`sidescroll_${mapDef.id}_v2`);
  const groundSegments: GroundSegment[] = [];
  const waterZones: WaterZone[] = [];
  const platforms: PlatformDef[] = [];
  const ladders: LadderDef[] = [];
  const undergroundRooms: UndergroundRoomDef[] = [];
  const props: PropPlacement[] = [];
  const enemies: EnemySpawnDef[] = [];
  const eggs: EggPlacement[] = [];
  const checkpoints: CheckpointDef[] = [
    { index: 1, x: 2150, y: surfaceY },
    { index: 2, x: 4050, y: surfaceY },
  ];
  const cages: CageDef[] = [];
  const landmarks: LandmarkDef[] = [];

  const mainLandmark =
    mapDef.propType === 'dark_swamp' || mapDef.propType === 'swamp'
      ? 'ss_swamp_cabin'
      : mapDef.propType === 'neon_city' || mapDef.propType === 'town' || mapDef.propType === 'sewer'
        ? 'ss_factory_neon'
        : mapDef.propType === 'mountain_bunker' || mapDef.propType === 'snow' || mapDef.propType === 'area51'
          ? 'ss_military_bunker'
          : 'ss_barn_red';

  landmarks.push({ key: mainLandmark, x: 2520, y: surfaceY, scale: 0.95 });
  if (mapDef.propType === 'sunset_farm' || mapDef.propType === 'farm') {
    landmarks.push({ key: 'ss_windmill_tower', x: 1420, y: surfaceY - 50, scale: 1.0, isWindmill: true });
  }

  // Build 6 ground sections separated by water/hazard chasms bridged by themed platforms
  const sectionBounds = [
    { x: 0, w: 680 },
    { x: 1050, w: 690 },
    { x: 2040, w: 720 },
    { x: 3060, w: 690 },
    { x: 4000, w: 580 },
    { x: 4820, w: 1380 },
  ];

  const isToxic = mapDef.propType === 'sewer' || mapDef.propType === 'neon_city';
  const isMustard = mapDef.propType === 'mountain_bunker' || mapDef.propType === 'bread_kingdom';
  const isLava = mapDef.propType === 'jurassic' || mapDef.propType === 'kingdom';

  sectionBounds.forEach((seg, sIdx) => {
    groundSegments.push({ x: seg.x, w: seg.w, y: surfaceY });

    if (sIdx < sectionBounds.length - 1) {
      const next = sectionBounds[sIdx + 1];
      const gapX = seg.x + seg.w - 20;
      const gapW = next.x - gapX + 20;
      waterZones.push({
        x: gapX,
        w: gapW,
        y: surfaceY + 42,
        h: 170,
        isToxic,
        isMustard,
        isLava,
      });

      // Span gap with themed bridge / sinking logs / moving platform
      if (sIdx === 0 || sIdx === 3) {
        platforms.push({
          id: `${mapDef.id}_br_${sIdx}`,
          x: gapX + 10,
          y: surfaceY - 4,
          w: gapW - 20,
          h: 26,
          kind: sIdx === 3 ? 'breakable' : 'bridge',
        });
        platforms.push({
          id: `${mapDef.id}_hi_${sIdx}`,
          x: gapX + gapW * 0.22,
          y: surfaceY - 155,
          w: 220,
          h: 24,
          kind: 'wood',
        });
        for (let e = 0; e < 3; e++) {
          eggs.push({ x: gapX + gapW * 0.22 + 45 + e * 62, y: surfaceY - 202 });
        }
      } else if (sIdx === 1) {
        platforms.push({
          id: `${mapDef.id}_sink_${sIdx}a`,
          x: gapX + 24,
          y: surfaceY + 8,
          w: 135,
          h: 22,
          kind: mapDef.propType === 'dark_swamp' || mapDef.propType === 'swamp' ? 'sinking' : 'breakable',
        });
        platforms.push({
          id: `${mapDef.id}_sink_${sIdx}b`,
          x: gapX + 175,
          y: surfaceY + 6,
          w: 135,
          h: 22,
          kind: mapDef.propType === 'dark_swamp' || mapDef.propType === 'swamp' ? 'sinking' : 'wood',
        });
      } else {
        platforms.push({
          id: `${mapDef.id}_mv_${sIdx}`,
          x: gapX + 25,
          y: surfaceY - 12,
          w: 160,
          h: 22,
          kind: 'moving',
          moveDx: Math.max(120, gapW - 200),
          speed: 95,
        });
      }

      // Water predator lurking beneath bridge!
      if (mapDef.enemies.includes('alligator') || mapDef.enemies.includes('fish')) {
        const wSpec = mapDef.enemies.includes('alligator') ? 'alligator' : 'fish';
        enemies.push({
          x: gapX + gapW * 0.5,
          y: surfaceY + 46,
          species: wSpec,
          patrolMinX: gapX + 40,
          patrolMaxX: gapX + gapW - 40,
          inWater: true,
        });
      }
    }

    // Elevated platforms & crates per land segment
    if (sIdx < 5 && sIdx > 0) {
      const midX = seg.x + seg.w * 0.35;
      platforms.push({
        id: `${mapDef.id}_tier_${sIdx}`,
        x: midX,
        y: surfaceY - 165,
        w: 250,
        h: 24,
        kind: mapDef.propType === 'neon_city' && sIdx % 2 === 0 ? 'conveyor' : 'wood',
        conveyorSpeed: 95,
      });
      if (sIdx === 1 || sIdx === 3) {
        ladders.push({ x: midX + 60, topY: surfaceY - 165, bottomY: surfaceY });
      }
      if (sIdx === 2) {
        // Underground Secret Tunnel!
        ladders.push({ x: seg.x + 260, topY: surfaceY, bottomY: surfaceY + 245 });
        ladders.push({ x: seg.x + 510, topY: surfaceY, bottomY: surfaceY + 245 });
        undergroundRooms.push({
          x: seg.x + 110,
          y: surfaceY + 128,
          w: 560,
          h: 150,
          entranceX: seg.x + 260,
          exitX: seg.x + 510,
          isSecret: true,
        });
        props.push({
          key: 'prop_cracked_wall',
          x: seg.x + 165,
          y: surfaceY + 245,
          destructible: true,
          hp: 65,
          secretWall: true,
        });
        eggs.push({ x: seg.x + 135, y: surfaceY + 205 });
        eggs.push({ x: seg.x + 200, y: surfaceY + 205 });
        eggs.push({ x: seg.x + 360, y: surfaceY + 205 });
      }

      // Props & Explosive Barrels
      props.push({
        key: sIdx % 2 === 0 ? 'art_crate' : 'art_hay_bale',
        x: seg.x + 115,
        y: surfaceY,
        scale: sIdx % 2 === 0 ? 0.45 : 0.56,
        destructible: true,
        hp: 40,
      });
      props.push({
        key: 'art_explosive_barrel',
        x: midX + 185,
        y: surfaceY - 165,
        scale: 0.46,
        destructible: true,
        explosive: true,
        hp: 25,
      });

      // Spawn 2-3 varied enemies along this segment
      const count = 2 + (sIdx % 2);
      for (let e = 0; e < count; e++) {
        const sp = mapDef.enemies[Math.floor(rng() * mapDef.enemies.length)] || 'raccoon';
        const isFlyer = sp === 'hawk' || sp === 'owl';
        enemies.push({
          x: seg.x + 130 + e * 180,
          y: isFlyer ? surfaceY - 260 : e === 1 ? surfaceY - 175 : surfaceY - 10,
          species: sp,
          variant: sIdx >= 3 && rng() < 0.25 ? 'elite' : 'normal',
          patrolMinX: seg.x + 40,
          patrolMaxX: seg.x + seg.w - 40,
        });
      }
    }
  });

  // Duckling rescue cages on elevated tiers
  for (let c = 0; c < Math.min(3, mapDef.ducklingsToRescue); c++) {
    const plat = platforms[c * 2 + 1] || platforms[0];
    if (plat) {
      cages.push({ x: plat.x + plat.w * 0.5, y: plat.y });
    }
  }

  // Boss Arena elevated catwalks
  platforms.push({ id: `${mapDef.id}_ba_l`, x: 5220, y: surfaceY - 155, w: 220, h: 24, kind: 'wood' });
  platforms.push({ id: `${mapDef.id}_ba_c`, x: 5560, y: surfaceY - 245, w: 240, h: 24, kind: 'wood' });
  platforms.push({ id: `${mapDef.id}_ba_r`, x: 5890, y: surfaceY - 155, w: 210, h: 24, kind: 'wood' });
  props.push({ key: 'art_explosive_barrel', x: 5400, y: surfaceY, scale: 0.48, destructible: true, explosive: true, hp: 30 });
  props.push({ key: 'art_explosive_barrel', x: 5840, y: surfaceY, scale: 0.48, destructible: true, explosive: true, hp: 30 });

  return {
    worldWidth,
    worldHeight,
    surfaceY,
    bossArenaX,
    bossArenaRightX,
    bossSpawnX,
    bossFloorY: surfaceY,
    palette,
    groundSegments,
    waterZones,
    platforms,
    ladders,
    undergroundRooms,
    props,
    enemies,
    eggs,
    checkpoints,
    cages,
    landmarks,
    hasCattails:
      mapDef.propType === 'sunset_farm' ||
      mapDef.propType === 'dark_swamp' ||
      mapDef.propType === 'pond' ||
      mapDef.propType === 'swamp',
  };
}
