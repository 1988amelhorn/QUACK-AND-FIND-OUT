import Phaser from 'phaser';
import {
  createFeaturedBossRig,
  destroyFeaturedBossRig,
  FeaturedBossRig,
  isFeaturedBossStyle,
  triggerBossRigFlash,
  updateFeaturedBossRig,
} from '../art/BossRig';
import { regenerateCharacterTextures } from '../art/CartoonArtist';
import { ABILITIES_BY_ID } from '../data/abilities';
import { CHARACTERS_BY_ID, COSMETICS, RACCOON_REVENGE_CHAR } from '../data/characters';
import { BOSSES, ENEMIES } from '../data/enemies';
import { MAPS, MAPS_BY_ID } from '../data/maps';
import { COMBAT_QUIPS, RANDOM_EVENTS } from '../data/storyAndQuips';
import { UPGRADES } from '../data/upgrades';
import { WEAPONS, WEAPONS_BY_ID } from '../data/weapons';
import { SoundEngine } from '../audio/SoundEngine';
import { GameBridge, RunResult, RunStartConfig } from '../GameBridge';
import { createSeededRng, getTodayDateString, SaveManager } from '../save/SaveManager';
import {
  BossDef,
  DuckCharacterDef,
  EnemySpecies,
  EnemyVariant,
  HudSnapshot,
  MapDef,
  UpgradeDef,
  WeaponDef,
} from '../types';

const WORLD_SIZE = 2200;
const CELL_SIZE = 220;

interface BulletObj {
  active: boolean;
  sprite: Phaser.GameObjects.Sprite;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  knockback: number;
  rangeLeft: number;
  bouncesLeft: number;
  pierceLeft: number;
  explosiveRadius: number;
  isCrit: boolean;
  isConfuse: boolean;
  isPoison: boolean;
  isFire: boolean;
  isLightning: boolean;
  isHoming: boolean;
  weaponId: string;
}

interface EnemyObj {
  id: number;
  active: boolean;
  species: EnemySpecies;
  variant: EnemyVariant;
  isBoss: boolean;
  bossDef?: BossDef;
  sprite: Phaser.GameObjects.Sprite;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  xpValue: number;
  stateTimer: number;
  attackTimer: number;
  confusedTimer: number;
  fearTimer: number;
  poisonTimer: number;
  burnTimer: number;
  targetX: number;
  targetY: number;
  warningCircle?: Phaser.GameObjects.Arc;
  diving: boolean;
  phase: number;
  isDummy?: boolean;
  pose?: 'walk' | 'attack' | 'stunned' | 'special' | 'defeat';
  poseTimer?: number;
  stunTimer?: number;
  actionState?: string;
  actionTimer?: number;
  vortexGfx?: Phaser.GameObjects.Graphics;
  swirlAngle?: number;
  bossRig?: FeaturedBossRig;
  jumpHeight?: number;
  jumpTimer?: number;
  jumpDuration?: number;
  jumpMaxHeight?: number;
  jumpStartX?: number;
  jumpStartY?: number;
  jumpEndX?: number;
  jumpEndY?: number;
}

interface PropObj {
  id: number;
  kind:
    | 'crate'
    | 'trashcan'
    | 'tree'
    | 'pine'
    | 'gravestone'
    | 'hay'
    | 'barrel'
    | 'cracked_wall'
    | 'tall_grass'
    | 'punching_bag'
    | 'shelf'
    | 'blender'
    | 'bread_tower'
    | 'shopping_cart';
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  solid: boolean;
  destroyed: boolean;
}

interface PickupObj {
  active: boolean;
  kind: 'xp' | 'bread' | 'coin' | 'ammo' | 'health' | 'golden_duck' | 'weapon';
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  value: number;
  weaponId?: string;
}

interface InteractableObj {
  kind: 'cage' | 'casino' | 'merchant' | 'bunker_exit';
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  used: boolean;
  label: string;
}

interface CompanionDuckling {
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  lifeMs: number;
  fireTimer: number;
  orbitAngle: number;
}

export class GameScene extends Phaser.Scene {
  private cfg!: RunStartConfig;
  private mapDef!: MapDef;
  private charDef!: DuckCharacterDef;
  private rng: () => number = Math.random;

  // Player state
  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerX = WORLD_SIZE / 2;
  private playerY = WORLD_SIZE / 2;
  private playerVx = 0;
  private playerVy = 0;
  private hp = 100;
  private maxHp = 100;
  private armor = 1;
  private maxArmor = 1;
  private xp = 0;
  private xpToNext = 50;
  private level = 1;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDirX = 1;
  private dodgeDirY = 0;
  private invulnTimer = 0;
  private charScale = 1;
  private fpsSampleAccum = 0;
  private fpsSampleFrames = 0;
  private lastVibeTime = 0;
  private inWater = false;
  private waterSwimTime = 0;
  private fishSpawnCooldown = 0;

  // Weapons & Combat
  private weaponsOwned: { def: WeaponDef; ammo: number; maxAmmo: number; evolved: boolean }[] = [];
  private activeWeaponIdx = 0;
  private fireCooldown = 0;
  private secondaryCooldown = 0;
  private reloading = false;
  private reloadTimer = 0;
  private abilityId = 'quack_attack';
  private abilityCooldown = 0;
  private abilityActiveTimer = 0;

  // Run stats & upgrade modifiers
  private mods = {
    damageMult: 1,
    fireRateMult: 1,
    moveSpeedMult: 1,
    extraProjectiles: 0,
    ricochet: 0,
    explosiveBonus: 0,
    critChance: 0.1,
    regenPerSec: 0,
    poison: 0,
    fire: 0,
    lightning: 0,
    companions: 0,
    cooldownMult: 1,
    pickupRadius: 85,
  };
  private synergyCounts: Record<string, number> = {};

  // Match progression
  private wave = 1;
  private waveTimer = 0;
  private spawnTimer = 0;
  private elapsedSec = 0;
  private kills = 0;
  private raccoonsKilled = 0;
  private bossesKilled = 0;
  private streak = 0;
  private streakTimer = 0;
  private biggestStreak = 0;
  private maxDamage = 0;
  private coinsEarned = 0;
  private breadEarned = 0;
  private ducklingsRescued = 0;
  private bossSpawnedForWave = false;
  private bossRushIndex = 0;
  private runOver = false;
  private paused = false;
  private trackTimer = 0;
  private quipTimer = 0;
  private currentQuip: string | null = null;
  private hudEmitTimer = 0;
  private eventCheckTimer = 18000;
  private activeEventId: string | null = null;
  private activeEventTimer = 0;
  private fishAmmoTimer = 0;
  private blackoutAlpha = 0;

  // World features
  private waterZones: { x: number; y: number; rx: number; ry: number; isIce?: boolean; isSludge?: boolean }[] = [];
  private props: PropObj[] = [];
  private interactables: InteractableObj[] = [];
  private bullets: BulletObj[] = [];
  private enemies: EnemyObj[] = [];
  private pickups: PickupObj[] = [];
  private companions: CompanionDuckling[] = [];
  private visitedCells = new Set<string>();
  private nestPos: { x: number; y: number } | null = null;
  private nestHp = 400;
  private nestMaxHp = 400;
  private nestSprite?: Phaser.GameObjects.Sprite;
  private weatherParticles: { gfx: Phaser.GameObjects.Arc; vx: number; vy: number }[] = [];
  private darknessOverlay!: Phaser.GameObjects.Rectangle;
  private laserGraphics!: Phaser.GameObjects.Graphics;
  private hazardTractors: { sprite: Phaser.GameObjects.Sprite; x: number; y: number; vx: number }[] = [];
  private tornadoPos: { x: number; y: number; gfx: Phaser.GameObjects.Arc } | null = null;
  private spectatorSprites: { sprite: Phaser.GameObjects.Sprite; baseY: number; phase: number }[] = [];
  private conveyorBands: { y: number; h: number; speedX: number; stripesGfx: Phaser.GameObjects.Graphics }[] = [];
  private soapPuddles: { x: number; y: number; r: number; gfx: Phaser.GameObjects.Ellipse; life?: number }[] = [];
  private mustardRiverY: { y1: number; y2: number; safeX: number[] } | null = null;
  private bossShieldGfx?: Phaser.GameObjects.Graphics;
  private swallowedByBossId: number | null = null;
  private swallowedTimer = 0;
  private swallowImmuneTimer = 0;
  private chillSlowTimer = 0;
  private slipTimer = 0;
  private bossDying = false;

  // Input
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    Q: Phaser.Input.Keyboard.Key;
    TAB: Phaser.Input.Keyboard.Key;
    ESC: Phaser.Input.Keyboard.Key;
    ONE: Phaser.Input.Keyboard.Key;
    TWO: Phaser.Input.Keyboard.Key;
    THREE: Phaser.Input.Keyboard.Key;
    FOUR: Phaser.Input.Keyboard.Key;
  };
  private nextEntityId = 1;
  private aimAngle = 0;

  constructor() {
    super('GameScene');
  }

  init(data: RunStartConfig): void {
    this.cfg = data;
  }

  create(): void {
    const save = SaveManager.get();
    this.mapDef = MAPS_BY_ID[this.cfg.mapId] || MAPS[0];

    if (this.cfg.mode === 'daily_challenge') {
      this.rng = createSeededRng(getTodayDateString());
      const randMap = MAPS[Math.floor(this.rng() * MAPS.length)];
      this.mapDef = randMap;
    } else {
      this.rng = Math.random;
    }

    this.charDef =
      this.cfg.mode === 'raccoon_revenge'
        ? RACCOON_REVENGE_CHAR
        : CHARACTERS_BY_ID[save.selectedCharacter] || CHARACTERS_BY_ID['quack_norris'];

    this.resetAllState();
    this.buildArena();
    this.setupPlayer();
    this.setupInputs();
    this.createWeatherAndLighting();
    this.registerBridgeHandlers();

    SoundEngine.setMusicMood(this.mapDef.musicMood);

    if (this.cfg.mode === 'chaos') {
      this.eventCheckTimer = 4000;
    }

    // Spawn initial wave or launch Boss-Only Duel immediately
    if (this.cfg.practiceMode) {
      this.spawnPracticeDummies();
    } else if (this.cfg.bossOnly) {
      this.bossSpawnedForWave = true;
      this.spawnBossWithIntro(this.cfg.replayBossId || this.mapDef.bossId);
    } else {
      this.spawnWaveBurst(7);
      if (this.cfg.mode === 'boss_rush') {
        this.spawnBossForRush();
      }
    }

    this.emitHud();
  }

  private resetAllState(): void {
    const save = SaveManager.get();
    this.bullets = [];
    this.enemies = [];
    this.props = [];
    this.pickups = [];
    this.interactables = [];
    this.companions = [];
    this.waterZones = [];
    this.visitedCells = new Set<string>();
    this.weatherParticles = [];
    this.hazardTractors = [];
    this.spectatorSprites = [];
    this.conveyorBands = [];
    this.soapPuddles = [];
    this.mustardRiverY = null;
    this.bossShieldGfx?.destroy();
    this.bossShieldGfx = undefined;
    this.swallowedByBossId = null;
    this.swallowedTimer = 0;
    this.swallowImmuneTimer = 0;
    this.chillSlowTimer = 0;
    this.slipTimer = 0;
    this.bossDying = false;
    this.tornadoPos = null;
    this.synergyCounts = {};

    this.playerX = WORLD_SIZE / 2;
    this.playerY = WORLD_SIZE / 2;
    this.playerVx = 0;
    this.playerVy = 0;

    this.charScale = this.charDef.scale || 1;
    const permHp = (save.permUpgrades['perm_hp'] || 0) * 15;
    const permDmg = (save.permUpgrades['perm_dmg'] || 0) * 0.08;
    const permSpd = (save.permUpgrades['perm_spd'] || 0) * 0.06;
    const permArmor = save.permUpgrades['perm_armor'] || 0;
    const permCd = (save.permUpgrades['perm_cd'] || 0) * 0.07;

    this.maxHp = this.charDef.maxHp + permHp;
    this.hp = this.maxHp;
    this.maxArmor = this.charDef.armor + permArmor;
    this.armor = this.maxArmor;
    this.xp = 0;
    this.xpToNext = 45;
    this.level = 1;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.invulnTimer = 0;
    this.waterSwimTime = 0;
    this.fishSpawnCooldown = 0;

    this.mods = {
      damageMult: this.charDef.damageMult + permDmg,
      fireRateMult: 1,
      moveSpeedMult: 1 + permSpd,
      extraProjectiles: 0,
      ricochet: 0,
      explosiveBonus: 0,
      critChance: this.charDef.critChance,
      regenPerSec: 0,
      poison: 0,
      fire: 0,
      lightning: 0,
      companions: 0,
      cooldownMult: Math.max(0.45, 1 - permCd),
      pickupRadius: 92,
    };

    const startWepId =
      this.cfg.mode === 'daily_challenge'
        ? WEAPONS[Math.floor(this.rng() * WEAPONS.length)].id
        : this.cfg.mode === 'raccoon_revenge'
          ? 'trash_compactor'
          : save.selectedWeapon;

    const wep = WEAPONS_BY_ID[startWepId] || WEAPONS[0];
    this.weaponsOwned = [{ def: wep, ammo: wep.magSize, maxAmmo: wep.magSize, evolved: false }];
    this.activeWeaponIdx = 0;
    this.fireCooldown = 0;
    this.secondaryCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;

    this.abilityId = this.cfg.mode === 'raccoon_revenge' ? 'emergency_egg' : save.selectedAbility || this.charDef.startingAbility;
    this.abilityCooldown = 0;
    this.abilityActiveTimer = 0;

    this.wave = 1;
    this.waveTimer = 0;
    this.spawnTimer = 0;
    this.elapsedSec = 0;
    this.kills = 0;
    this.raccoonsKilled = 0;
    this.bossesKilled = 0;
    this.streak = 0;
    this.streakTimer = 0;
    this.biggestStreak = 0;
    this.maxDamage = 0;
    this.coinsEarned = 0;
    this.breadEarned = 0;
    this.ducklingsRescued = 0;
    this.bossSpawnedForWave = false;
    this.bossRushIndex = 0;
    this.runOver = false;
    this.paused = false;
    this.activeEventId = null;
    this.activeEventTimer = 0;
    this.fishAmmoTimer = 0;
    this.blackoutAlpha = 0;
    this.currentQuip = null;
    this.quipTimer = 0;
  }

  private buildArena(): void {
    this.physics.world.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);
    this.cameras.main.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);

    const g = this.add.graphics().setDepth(0);
    const groundCol = Phaser.Display.Color.HexStringToColor(this.mapDef.groundColor).color;
    const accentCol = Phaser.Display.Color.HexStringToColor(this.mapDef.groundAccent).color;
    const waterCol = Phaser.Display.Color.HexStringToColor(this.mapDef.waterColor).color;

    g.fillStyle(groundCol, 1);
    g.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

    // Hand-painted ground patches & ink details
    for (let i = 0; i < 85; i++) {
      const px = this.rng() * WORLD_SIZE;
      const py = this.rng() * WORLD_SIZE;
      const rx = 45 + this.rng() * 110;
      const ry = 30 + this.rng() * 80;
      g.fillStyle(accentCol, 0.35);
      g.fillEllipse(px, py, rx, ry);
    }

    // Themed Arena Visuals for Levels 1-4 (Backyard Boxing, Dollar Disaster, Smoothie Apocalypse, Bread Kingdom)
    if (this.mapDef.propType === 'boxing') {
      // Backyard Boxing Ring in center
      g.fillStyle(0xfef3c7, 0.92);
      g.fillRect(670, 670, 860, 860);
      g.lineStyle(6, 0x1a1109, 1);
      g.strokeRect(670, 670, 860, 860);
      // Center ring star & champion circle
      g.fillStyle(0xdc2626, 0.22);
      g.fillCircle(WORLD_SIZE / 2, WORLD_SIZE / 2, 130);
      g.lineStyle(5, 0xfacc15, 0.9);
      g.strokeCircle(WORLD_SIZE / 2, WORLD_SIZE / 2, 130);
      // 3-strand boxing ropes
      [0xdc2626, 0xffffff, 0x2563eb].forEach((col, idx) => {
        const pad = 12 + idx * 11;
        g.lineStyle(5, col, 0.9);
        g.strokeRect(670 + pad, 670 + pad, 860 - pad * 2, 860 - pad * 2);
      });
      // Corner turnbuckles
      [
        { x: 670, y: 670, c: 0xdc2626 },
        { x: 1530, y: 670, c: 0x2563eb },
        { x: 670, y: 1530, c: 0x2563eb },
        { x: 1530, y: 1530, c: 0xdc2626 },
      ].forEach((tb) => {
        g.fillStyle(tb.c, 1);
        g.fillCircle(tb.x, tb.y, 22);
        g.lineStyle(4, 0x1a1109, 1);
        g.strokeCircle(tb.x, tb.y, 22);
      });
      // Cheering raccoons outside the ring perimeter
      const cheerSpots = [
        { x: 760, y: 615 },
        { x: 1100, y: 615 },
        { x: 1440, y: 615 },
        { x: 760, y: 1585 },
        { x: 1440, y: 1585 },
      ];
      cheerSpots.forEach((cs, idx) => {
        const r = this.add.sprite(cs.x, cs.y, 'enemy_raccoon_0').setScale(0.95).setDepth(cs.y);
        this.spectatorSprites.push({ sprite: r, baseY: cs.y, phase: idx * 1.4 });
      });
    } else if (this.mapDef.propType === 'store') {
      // Discount Store tiled checkout floor + clearance lanes
      g.lineStyle(2, 0xcbd5e1, 0.7);
      for (let gx = 120; gx < WORLD_SIZE; gx += 110) g.lineBetween(gx, 20, gx, WORLD_SIZE - 20);
      for (let gy = 120; gy < WORLD_SIZE; gy += 110) g.lineBetween(20, gy, WORLD_SIZE - 20, gy);
      g.fillStyle(0xdc2626, 0.16);
      g.fillRect(220, 220, WORLD_SIZE - 440, 68);
      g.fillRect(220, WORLD_SIZE - 288, WORLD_SIZE - 440, 68);
      // Pre-placed slippery soap puddles
      [
        { x: 820, y: 820, r: 58 },
        { x: 1380, y: 820, r: 62 },
        { x: 820, y: 1380, r: 58 },
        { x: 1380, y: 1380, r: 62 },
      ].forEach((sp) => {
        const puddle = this.add.ellipse(sp.x, sp.y, sp.r * 2, sp.r * 1.35, 0x67e8f9, 0.65).setStrokeStyle(3, 0x0891b2).setDepth(3);
        this.soapPuddles.push({ x: sp.x, y: sp.y, r: sp.r, gfx: puddle });
      });
    } else if (this.mapDef.propType === 'smoothie') {
      // Neon checkered Smoothie Apocalypse floor + twin conveyor belts
      for (let gx = 100; gx < WORLD_SIZE - 100; gx += 160) {
        for (let gy = 100; gy < WORLD_SIZE - 100; gy += 160) {
          if (((gx + gy) / 160) % 2 === 0) {
            g.fillStyle(0xf5d0fe, 0.4);
            g.fillRect(gx, gy, 160, 160);
          }
        }
      }
      const belts = [
        { y: 760, h: 88, speedX: 135 },
        { y: 1440, h: 88, speedX: -135 },
      ];
      belts.forEach((b) => {
        g.fillStyle(0x334155, 1);
        g.fillRect(240, b.y - b.h / 2, WORLD_SIZE - 480, b.h);
        g.lineStyle(4, 0x1a1109, 1);
        g.strokeRect(240, b.y - b.h / 2, WORLD_SIZE - 480, b.h);
        const stripesGfx = this.add.graphics().setDepth(4);
        this.conveyorBands.push({ y: b.y, h: b.h, speedX: b.speedX, stripesGfx });
      });
    } else if (this.mapDef.propType === 'bread_kingdom') {
      // Golden Mustard River crossing center with melted cheese bridges & tomato stepping platforms
      const y1 = 1015;
      const y2 = 1185;
      const safeX = [600, 1100, 1600];
      this.mustardRiverY = { y1, y2, safeX };
      g.fillStyle(0xeab308, 0.92);
      g.fillRect(24, y1, WORLD_SIZE - 48, y2 - y1);
      g.lineStyle(5, 0x1a1109, 1);
      g.lineBetween(24, y1, WORLD_SIZE - 24, y1);
      g.lineBetween(24, y2, WORLD_SIZE - 24, y2);
      // Melted cheddar cheese bridges
      safeX.forEach((bx) => {
        g.fillStyle(0xfacc15, 1);
        g.fillRoundedRect(bx - 75, y1 - 14, 150, y2 - y1 + 28, 14);
        g.lineStyle(4, 0x1a1109, 1);
        g.strokeRoundedRect(bx - 75, y1 - 14, 150, y2 - y1 + 28, 14);
        // Tomato slice stepping garnish
        g.fillStyle(0xef4444, 1);
        g.fillCircle(bx, (y1 + y2) / 2, 32);
        g.lineStyle(3, 0x1a1109, 1);
        g.strokeCircle(bx, (y1 + y2) / 2, 32);
      });
    }

    // Water / Ice / Toxic Sludge ponds around the map (skipped on indoor/themed boss arenas)
    const pondCoords =
      this.mapDef.propType === 'boxing'
        ? [{ x: 1720, y: 480, rx: 145, ry: 105 }] // Corner inflatable kiddie pool!
        : this.mapDef.propType === 'store' || this.mapDef.propType === 'smoothie' || this.mapDef.propType === 'bread_kingdom'
          ? []
          : [
              { x: 520, y: 550, rx: 220, ry: 150 },
              { x: 1680, y: 600, rx: 240, ry: 160 },
              { x: 580, y: 1640, rx: 230, ry: 170 },
              { x: 1640, y: 1620, rx: 210, ry: 150 },
            ];
    pondCoords.forEach((pz) => {
      const isIce = this.mapDef.hazardType === 'slippery_ice';
      const isSludge = this.mapDef.hazardType === 'toxic_sludge' || this.mapDef.hazardType === 'lava_vents';
      this.waterZones.push({ ...pz, isIce, isSludge });

      g.fillStyle(waterCol, 0.92);
      g.fillEllipse(pz.x, pz.y, pz.rx * 2, pz.ry * 2);
      g.lineStyle(5, 0x1a1109, 1);
      g.strokeEllipse(pz.x, pz.y, pz.rx * 2, pz.ry * 2);

      // Wooden bridge over peaceful pond / swamp water
      if (this.mapDef.propType === 'pond' || this.mapDef.propType === 'swamp') {
        g.fillStyle(0x9a5f2d, 1);
        g.fillRect(pz.x - 45, pz.y - pz.ry - 16, 90, pz.ry * 2 + 32);
        g.lineStyle(3.5, 0x1a1109, 1);
        g.strokeRect(pz.x - 45, pz.y - pz.ry - 16, 90, pz.ry * 2 + 32);
      }
    });

    // Outer ink border fence/wall
    g.lineStyle(18, 0x1a1109, 1);
    g.strokeRect(10, 10, WORLD_SIZE - 20, WORLD_SIZE - 20);

    // Tall grass patches
    for (let i = 0; i < 34; i++) {
      const gx = Phaser.Math.Between(140, WORLD_SIZE - 140);
      const gy = Phaser.Math.Between(140, WORLD_SIZE - 140);
      if (Phaser.Math.Distance.Between(gx, gy, WORLD_SIZE / 2, WORLD_SIZE / 2) < 200) continue;
      g.fillStyle(this.mapDef.propType === 'bread_kingdom' ? 0x4ade80 : 0x22c55e, 0.4);
      g.fillEllipse(gx, gy, 72, 46);
    }

    // Destructible & solid props
    const propChoices: PropObj['kind'][] =
      this.mapDef.propType === 'boxing'
        ? ['punching_bag', 'crate', 'barrel']
        : this.mapDef.propType === 'store'
          ? ['shelf', 'shopping_cart', 'crate', 'trashcan']
          : this.mapDef.propType === 'smoothie'
            ? ['blender', 'crate', 'barrel']
            : this.mapDef.propType === 'bread_kingdom'
              ? ['bread_tower', 'crate', 'barrel']
              : this.mapDef.propType === 'town' || this.mapDef.propType === 'sewer' || this.mapDef.propType === 'kingdom'
                ? ['trashcan', 'crate', 'barrel']
                : this.mapDef.propType === 'cemetery'
                  ? ['gravestone', 'tree', 'crate']
                  : this.mapDef.propType === 'snow'
                    ? ['pine', 'crate', 'barrel']
                    : this.mapDef.propType === 'farm'
                      ? ['hay', 'crate', 'barrel']
                      : ['tree', 'crate', 'trashcan', 'barrel'];

    for (let i = 0; i < 58; i++) {
      const x = Phaser.Math.Between(140, WORLD_SIZE - 140);
      const y = Phaser.Math.Between(140, WORLD_SIZE - 140);
      if (Phaser.Math.Distance.Between(x, y, WORLD_SIZE / 2, WORLD_SIZE / 2) < 260) continue;
      const kind = propChoices[i % propChoices.length];
      const tex =
        kind === 'tree'
          ? 'prop_tree'
          : kind === 'pine'
            ? 'prop_pine'
            : kind === 'gravestone'
              ? 'prop_gravestone'
              : kind === 'hay'
                ? 'prop_hay'
                : kind === 'barrel'
                  ? 'prop_barrel'
                  : kind === 'trashcan'
                    ? 'prop_trashcan'
                    : kind === 'punching_bag'
                      ? 'prop_punching_bag'
                      : kind === 'shelf'
                        ? 'prop_shelf'
                        : kind === 'blender'
                          ? 'prop_blender'
                          : kind === 'bread_tower'
                            ? 'prop_bread_tower'
                            : kind === 'shopping_cart'
                              ? 'prop_shopping_cart'
                              : 'prop_crate';
      const spr = this.add.sprite(x, y, tex).setDepth(y);
      this.props.push({
        id: this.nextEntityId++,
        kind,
        sprite: spr,
        x,
        y,
        hp: kind === 'tree' || kind === 'pine' || kind === 'bread_tower' ? 120 : 50,
        maxHp: kind === 'tree' || kind === 'pine' || kind === 'bread_tower' ? 120 : 50,
        radius: kind === 'tree' || kind === 'pine' || kind === 'shelf' ? 30 : 22,
        solid: true,
        destroyed: false,
      });
    }

    // Secret room behind cracked wall!
    const secX = 270;
    const secY = 270;
    g.fillStyle(0xfef3c7, 0.25);
    g.fillRect(secX - 110, secY - 110, 220, 220);
    g.lineStyle(5, 0x1a1109, 1);
    g.strokeRect(secX - 110, secY - 110, 220, 220);

    const wallSpr = this.add.sprite(secX + 110, secY, 'prop_cracked_wall').setDepth(secY);
    this.props.push({
      id: this.nextEntityId++,
      kind: 'cracked_wall',
      sprite: wallSpr,
      x: secX + 110,
      y: secY,
      hp: 80,
      maxHp: 80,
      radius: 30,
      solid: true,
      destroyed: false,
    });

    // Secret Golden Duck & Underground Casino inside secret room
    this.spawnPickup('golden_duck', secX - 45, secY - 35, 1);
    const casinoSpr = this.add.sprite(secX + 25, secY - 35, 'prop_crate').setTint(0xfacc15).setDepth(secY);
    this.interactables.push({
      kind: 'casino',
      sprite: casinoSpr,
      x: secX + 25,
      y: secY - 35,
      used: false,
      label: '[E] Underground Casino',
    });

    // Raccoon wearing a duck costume easter egg in corner
    const decoyDuck = this.add.sprite(WORLD_SIZE - 200, 210, 'enemy_raccoon_0').setTint(0xfef08a).setDepth(210);
    this.add
      .text(WORLD_SIZE - 200, 168, '"Totally a duck. Quack."', {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '13px',
        color: '#1a1109',
        backgroundColor: '#fef3c7',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(211);
    decoyDuck.setInteractive();

    // Duckling Cages for Story Mode
    if (this.cfg.mode === 'story' && !this.cfg.practiceMode) {
      for (let d = 0; d < this.mapDef.ducklingsToRescue; d++) {
        const angle = (d / this.mapDef.ducklingsToRescue) * Math.PI * 2 + 0.6;
        const cx = WORLD_SIZE / 2 + Math.cos(angle) * 680;
        const cy = WORLD_SIZE / 2 + Math.sin(angle) * 680;
        const cage = this.add.sprite(cx, cy, 'prop_cage').setDepth(cy);
        this.interactables.push({
          kind: 'cage',
          sprite: cage,
          x: cx,
          y: cy,
          used: false,
          label: '[E] Rescue Duckling',
        });
      }
    }

    // Protect the Nest central nest
    if (this.cfg.mode === 'protect_nest') {
      this.nestPos = { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 - 90 };
      this.nestHp = 450;
      this.nestMaxHp = 450;
      this.nestSprite = this.add.sprite(this.nestPos.x, this.nestPos.y, 'prop_nest').setDepth(this.nestPos.y);
    } else {
      this.nestPos = null;
    }

    // Farmageddon runaway tractors (custom cartoon tractor sprite instead of plain rectangle)
    if (this.mapDef.hazardType === 'tractors') {
      for (let t = 0; t < 2; t++) {
        const ty = 480 + t * 900;
        const tr = this.add.sprite(200, ty, 'prop_tractor').setDepth(ty);
        this.hazardTractors.push({ sprite: tr, x: 200 + t * 800, y: ty, vx: 210 });
      }
    }

    this.laserGraphics = this.add.graphics().setDepth(1800);
  }

  private setupPlayer(): void {
    const save = SaveManager.get();
    if (!this.charDef.isRaccoon) {
      regenerateCharacterTextures(this, this.charDef.id, save.equippedCosmetics);
    }
    this.playerSprite = this.add
      .sprite(this.playerX, this.playerY, `char_${this.charDef.id}_0`)
      .setScale(this.charScale)
      .setDepth(this.playerY);
    this.cameras.main.startFollow(this.playerSprite, true, 0.16, 0.16);
    this.applyResponsiveCameraZoom();
    this.scale.on('resize', this.applyResponsiveCameraZoom, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyResponsiveCameraZoom, this);
      GameBridge.resetMobileInput();
    });
  }

  private applyResponsiveCameraZoom(): void {
    if (!this.cameras?.main) return;
    const w = this.scale.width || window.innerWidth || 1280;
    const h = this.scale.height || window.innerHeight || 720;
    const minDim = Math.min(w, h);
    const isPortrait = h > w;
    const rawZoom = isPortrait ? w / 520 : minDim / 640;
    const zoom = Phaser.Math.Clamp(rawZoom, 0.56, 1.12);
    this.cameras.main.setZoom(zoom);
    this.cameras.main.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard!;
    this.keys = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      R: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      Q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      TAB: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB),
      ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      ONE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      TWO: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      THREE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      FOUR: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
    };

    this.input.mouse?.disableContextMenu();

    this.keys.SPACE.on('down', () => this.triggerDodge());
    this.keys.R.on('down', () => this.startReload());
    this.keys.Q.on('down', () => this.triggerAbility());
    this.keys.E.on('down', () => this.triggerInteract());
    this.keys.TAB.on('down', (e: KeyboardEvent) => {
      e.preventDefault?.();
      if (!this.runOver && !this.paused) GameBridge.onOpenMapOverlay();
    });
    this.keys.ESC.on('down', () => {
      if (!this.runOver) {
        this.setPaused(!this.paused);
        GameBridge.onPauseRequested();
      }
    });
    this.keys.ONE.on('down', () => this.switchWeapon(0));
    this.keys.TWO.on('down', () => this.switchWeapon(1));
    this.keys.THREE.on('down', () => this.switchWeapon(2));
    this.keys.FOUR.on('down', () => this.switchWeapon(3));

    this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
      if (this.weaponsOwned.length <= 1) return;
      const dir = dy > 0 ? 1 : -1;
      const next = (this.activeWeaponIdx + dir + this.weaponsOwned.length) % this.weaponsOwned.length;
      this.switchWeapon(next);
    });
  }

  private createWeatherAndLighting(): void {
    const quality = SaveManager.get().settings.graphicsQuality;
    const count = quality === 'low' ? 10 : quality === 'medium' ? 24 : 42;
    const wColor =
      this.mapDef.weather === 'blizzard'
        ? 0xffffff
        : this.mapDef.weather === 'fireflies'
          ? 0xfef08a
          : this.mapDef.weather === 'embers' || this.mapDef.weather === 'ash'
            ? 0xf97316
            : this.mapDef.weather === 'spores'
              ? 0xa3e635
              : 0xe2e8f0;

    for (let i = 0; i < count; i++) {
      const arc = this.add
        .circle(Phaser.Math.Between(0, 1400), Phaser.Math.Between(0, 900), this.mapDef.weather === 'blizzard' ? 3 : 2.5, wColor, 0.55)
        .setScrollFactor(0)
        .setDepth(2100);
      this.weatherParticles.push({
        gfx: arc,
        vx: this.mapDef.weather === 'blizzard' ? -180 : Phaser.Math.Between(-30, 30),
        vy: this.mapDef.weather === 'blizzard' ? 210 : this.mapDef.weather === 'fireflies' ? -15 : 60,
      });
    }

    const baseDark = this.mapDef.id === 'midnight_cemetery' ? 0.36 : this.mapDef.id === 'sewer_syndicate' ? 0.22 : 0;
    this.darknessOverlay = this.add
      .rectangle(0, 0, 4000, 4000, 0x090b16, baseDark)
      .setScrollFactor(0)
      .setOrigin(0)
      .setDepth(2050);
  }

  private registerBridgeHandlers(): void {
    GameBridge.setPausedInPhaser = (p) => this.setPaused(p);
    GameBridge.applyUpgradeInPhaser = (upg) => this.applyUpgrade(upg);
    GameBridge.triggerAbilityInPhaser = () => this.triggerAbility();
    GameBridge.triggerDodgeInPhaser = () => this.triggerDodge();
    GameBridge.triggerReloadInPhaser = () => this.startReload();
    GameBridge.triggerInteractInPhaser = () => this.triggerInteract();
    GameBridge.triggerSecondaryInPhaser = () => this.tryFireSecondary();
    GameBridge.switchWeaponInPhaser = (idx) => this.switchWeapon(idx);
    GameBridge.grantMerchantHealOrBuff = (kind) => {
      if (kind === 'heal') {
        this.hp = this.maxHp;
        this.armor = this.maxArmor;
      } else if (kind === 'ammo') {
        const w = this.weaponsOwned[this.activeWeaponIdx];
        if (w) w.ammo = w.maxAmmo;
      } else {
        this.mods.damageMult += 0.25;
      }
      this.setPaused(false);
    };
  }

  private setPaused(p: boolean): void {
    this.paused = p;
    if (p) GameBridge.resetMobileInput();
  }

  private vibrate(pattern: number | number[], throttleMs = 0): void {
    const s = SaveManager.get().settings;
    if (!s.vibration || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const now = performance.now();
    if (throttleMs > 0 && now - this.lastVibeTime < throttleMs) return;
    this.lastVibeTime = now;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser permission restrictions
    }
  }

  private switchWeapon(idx: number): void {
    if (idx < 0 || idx >= this.weaponsOwned.length || idx === this.activeWeaponIdx) return;
    this.activeWeaponIdx = idx;
    this.reloading = false;
    SoundEngine.playUiClick();
  }

  private startReload(): void {
    const w = this.weaponsOwned[this.activeWeaponIdx];
    if (!w || this.reloading || w.ammo === w.maxAmmo) return;
    this.reloading = true;
    this.reloadTimer = w.def.reloadMs / this.mods.fireRateMult;
    SoundEngine.playUiClick();
  }

  private triggerDodge(): void {
    if (this.paused || this.runOver || this.dodgeTimer > 0 || this.dodgeCooldown > 0) return;
    this.dodgeTimer = 260;
    this.dodgeCooldown = 780;
    this.invulnTimer = Math.max(this.invulnTimer, 340);

    const len = Math.hypot(this.playerVx, this.playerVy);
    if (len > 10) {
      this.dodgeDirX = this.playerVx / len;
      this.dodgeDirY = this.playerVy / len;
    } else {
      this.dodgeDirX = Math.cos(this.aimAngle);
      this.dodgeDirY = Math.sin(this.aimAngle);
    }

    SoundEngine.playQuack(1.25);
    this.vibrate(18);
    this.spawnComicWord(this.playerX, this.playerY - 35, 'WHOOSH!', '#38bdf8');
    this.tweens.add({
      targets: this.playerSprite,
      angle: 360,
      scaleX: this.charScale * 1.25,
      scaleY: this.charScale * 0.78,
      duration: 240,
      onComplete: () => {
        if (this.playerSprite.active) {
          this.playerSprite.setAngle(0).setScale(this.charScale);
        }
      },
    });
  }

  private triggerAbility(): void {
    if (this.paused || this.runOver || this.abilityCooldown > 0) return;
    const ab = ABILITIES_BY_ID[this.abilityId];
    if (!ab) return;

    const abLvl = SaveManager.get().abilityLevels[this.abilityId] || 1;
    const powerScale = 1 + (abLvl - 1) * 0.22;

    this.abilityCooldown = ab.cooldownMs * this.mods.cooldownMult;
    this.abilityActiveTimer = ab.durationMs;
    SoundEngine.playQuack(0.9);

    switch (this.abilityId) {
      case 'quack_attack': {
        this.spawnComicWord(this.playerX, this.playerY - 48, 'QUACK!!', '#facc15');
        this.createExplosion(this.playerX, this.playerY, 210 * powerScale, 75 * this.mods.damageMult * powerScale, true);
        // Destroy nearby enemy bullets
        this.bullets.forEach((b) => {
          if (b.active && !b.fromPlayer && Phaser.Math.Distance.Between(b.x, b.y, this.playerX, this.playerY) < 220) {
            b.active = false;
            b.sprite.setVisible(false);
          }
        });
        break;
      }
      case 'feather_storm': {
        this.spawnComicWord(this.playerX, this.playerY - 48, 'FEATHER STORM!', '#ffffff');
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2;
          this.spawnPlayerBullet(this.playerX, this.playerY, ang, 700, 26 * this.mods.damageMult * powerScale, 'proj_feather', 520, 'feather_fury', false);
        }
        break;
      }
      case 'duck_and_cover': {
        this.invulnTimer = ab.durationMs * powerScale;
        this.spawnComicWord(this.playerX, this.playerY - 48, 'BATHTUB SHIELD!', '#60a5fa');
        break;
      }
      case 'angry_bird_mode': {
        this.spawnComicWord(this.playerX, this.playerY - 48, 'ANGRY DUCK!', '#ef4444');
        break;
      }
      case 'bread_magnet': {
        this.spawnComicWord(this.playerX, this.playerY - 48, 'BREAD VORTEX!', '#eab308');
        this.pickups.forEach((p) => {
          if (p.active) {
            p.x = Phaser.Math.Linear(p.x, this.playerX, 0.85);
            p.y = Phaser.Math.Linear(p.y, this.playerY, 0.85);
          }
        });
        break;
      }
      case 'pond_dive': {
        this.invulnTimer = ab.durationMs;
        this.spawnComicWord(this.playerX, this.playerY - 48, 'SPLASH DIVE!', '#06b6d4');
        break;
      }
      case 'duck_army': {
        this.spawnComicWord(this.playerX, this.playerY - 48, 'DUCK ARMY!', '#fde047');
        for (let i = 0; i < 3 + abLvl; i++) {
          this.spawnCompanion((i / (3 + abLvl)) * Math.PI * 2, ab.durationMs);
        }
        break;
      }
      case 'mighty_honk': {
        SoundEngine.playHonk();
        this.spawnComicWord(this.playerX, this.playerY - 48, 'HONK!!', '#fb7185');
        this.enemies.forEach((e) => {
          if (e.active && Phaser.Math.Distance.Between(e.x, e.y, this.playerX, this.playerY) < 340) {
            e.fearTimer = 3800;
          }
        });
        break;
      }
      case 'emergency_egg': {
        this.createExplosion(this.playerX, this.playerY, 170 * powerScale, 125 * this.mods.damageMult * powerScale, true);
        this.playerX = Phaser.Math.Clamp(this.playerX - Math.cos(this.aimAngle) * 120, 60, WORLD_SIZE - 60);
        this.playerY = Phaser.Math.Clamp(this.playerY - Math.sin(this.aimAngle) * 120, 60, WORLD_SIZE - 60);
        this.invulnTimer = 500;
        this.spawnComicWord(this.playerX, this.playerY - 48, 'EGG DROP!', '#fef08a');
        break;
      }
      case 'flight_of_fury': {
        this.spawnComicWord(this.playerX, this.playerY - 48, 'AIR SUPPORT!', '#34d399');
        break;
      }
    }
  }

  private triggerInteract(): void {
    if (this.paused || this.runOver) return;
    for (const inter of this.interactables) {
      if (inter.used) continue;
      if (Phaser.Math.Distance.Between(this.playerX, this.playerY, inter.x, inter.y) < 88) {
        if (inter.kind === 'cage') {
          inter.used = true;
          inter.sprite.setTexture('prop_duckling');
          this.ducklingsRescued++;
          this.breadEarned += 10;
          this.gainXp(35);
          SoundEngine.playRareLoot();
          this.spawnComicWord(inter.x, inter.y - 36, 'RESCUED!!', '#fde047');
          this.spawnCompanion(Math.random() * Math.PI * 2, 25000);
        } else if (inter.kind === 'casino') {
          this.setPaused(true);
          GameBridge.onOpenCasino();
        } else if (inter.kind === 'merchant') {
          inter.used = true;
          this.setPaused(true);
          GameBridge.onOpenMerchant();
        }
        return;
      }
    }
  }

  public update(time: number, rawDelta: number): void {
    if (this.paused || this.runOver) return;
    const delta = Math.min(rawDelta, 48);
    const dt = delta / 1000;

    this.elapsedSec += dt;
    this.waveTimer += delta;
    this.spawnTimer -= delta;
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    this.secondaryCooldown = Math.max(0, this.secondaryCooldown - delta);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - delta);
    this.invulnTimer = Math.max(0, this.invulnTimer - delta);
    this.abilityCooldown = Math.max(0, this.abilityCooldown - delta);
    this.abilityActiveTimer = Math.max(0, this.abilityActiveTimer - delta);
    this.fishAmmoTimer = Math.max(0, this.fishAmmoTimer - delta);
    this.swallowImmuneTimer = Math.max(0, this.swallowImmuneTimer - delta);
    this.chillSlowTimer = Math.max(0, this.chillSlowTimer - delta);
    this.slipTimer = Math.max(0, this.slipTimer - delta);

    if (this.streakTimer > 0) {
      this.streakTimer -= delta;
      if (this.streakTimer <= 0) this.streak = 0;
    }

    if (this.quipTimer > 0) {
      this.quipTimer -= delta;
      if (this.quipTimer <= 0) this.currentQuip = null;
    }

    // Regen
    if (this.mods.regenPerSec > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.mods.regenPerSec * dt);
    }

    // Reload
    if (this.reloading) {
      this.reloadTimer -= delta;
      if (this.reloadTimer <= 0) {
        const w = this.weaponsOwned[this.activeWeaponIdx];
        if (w) w.ammo = w.maxAmmo;
        this.reloading = false;
      }
    }

    this.updatePlayerMovement(time, dt, delta);
    if (this.swallowedByBossId === null) {
      this.updateAimAndShooting();
    }
    this.updateBullets(dt);
    this.updateEnemies(time, dt, delta);
    this.updateCompanions(dt, delta);
    this.updatePickups(dt);
    this.updateWaveAndEvents(delta);
    this.updateHazardsAndWeather(dt);

    this.hudEmitTimer += delta;
    if (this.hudEmitTimer >= 55) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    // Dynamic FPS auto quality scaler for mobile smoothness
    if (SaveManager.get().settings.autoQuality && rawDelta > 0) {
      this.fpsSampleAccum += rawDelta;
      this.fpsSampleFrames++;
      if (this.fpsSampleAccum >= 2200) {
        const avgFps = (this.fpsSampleFrames * 1000) / this.fpsSampleAccum;
        if (avgFps < 38 && this.weatherParticles.length > 10) {
          const drop = Math.ceil(this.weatherParticles.length * 0.45);
          for (let i = 0; i < drop; i++) {
            const p = this.weatherParticles.pop();
            p?.gfx.destroy();
          }
        }
        this.fpsSampleAccum = 0;
        this.fpsSampleFrames = 0;
      }
    }
  }

  private updatePlayerMovement(time: number, dt: number, delta: number): void {
    // Handle being swallowed inside Josh, the Throat GOAT's mouth!
    if (this.swallowedByBossId !== null) {
      const captor = this.enemies.find((en) => en.active && en.id === this.swallowedByBossId);
      if (!captor || captor.stunTimer && captor.stunTimer > 0) {
        this.swallowedByBossId = null;
        this.swallowImmuneTimer = 2000;
        this.playerSprite.setVisible(true);
      } else {
        this.playerX = captor.x;
        this.playerY = captor.y - 10;
        this.playerSprite.setPosition(this.playerX, this.playerY).setVisible(false);
        this.swallowedTimer -= delta;
        if (this.swallowedTimer <= 0) {
          // Spits Pete out violently!
          this.swallowedByBossId = null;
          this.swallowImmuneTimer = 2500;
          this.playerSprite.setVisible(true);
          const spitAng = this.aimAngle + Math.PI + (Math.random() - 0.5) * 0.6;
          this.playerVx = Math.cos(spitAng) * 760;
          this.playerVy = Math.sin(spitAng) * 760;
          this.playerX = Phaser.Math.Clamp(captor.x + Math.cos(spitAng) * (captor.radius + 42), 50, WORLD_SIZE - 50);
          this.playerY = Phaser.Math.Clamp(captor.y + Math.sin(spitAng) * (captor.radius + 42), 50, WORLD_SIZE - 50);
          this.invulnTimer = 0;
          this.damagePlayer(Math.round(captor.damage * 1.15));
          this.invulnTimer = 780;
          SoundEngine.playExplosion(false);
          this.spawnComicWord(this.playerX, this.playerY - 46, '*PTOOEY!!*', '#f472b6');
          for (let s = 0; s < 6; s++) {
            this.spawnEnemyBullet(captor.x, captor.y, spitAng + (s - 2.5) * 0.25, 340, captor.damage * 0.5, false, 'proj_smoothie');
          }
        }
        return;
      }
    }

    const rageBonus = this.abilityActiveTimer > 0 && this.abilityId === 'angry_bird_mode' ? 1.45 : 1;
    const flyBonus = this.abilityActiveTimer > 0 && this.abilityId === 'flight_of_fury' ? 1.35 : 1;
    const isFlying = this.abilityActiveTimer > 0 && (this.abilityId === 'flight_of_fury' || this.abilityId === 'pond_dive');

    // Check water/ice/sludge + soap puddles + mustard river
    this.inWater = false;
    let onIce = this.slipTimer > 0;
    let inSludge = false;
    for (const wz of this.waterZones) {
      const nx = (this.playerX - wz.x) / wz.rx;
      const ny = (this.playerY - wz.y) / wz.ry;
      if (nx * nx + ny * ny <= 1) {
        if (wz.isIce) onIce = true;
        else if (wz.isSludge) inSludge = true;
        else this.inWater = true;
      }
    }
    for (const sp of this.soapPuddles) {
      if (Phaser.Math.Distance.Between(this.playerX, this.playerY, sp.x, sp.y) < sp.r) {
        onIce = true;
        if (this.slipTimer <= 0) {
          this.slipTimer = 450;
        }
      }
    }
    if (this.mustardRiverY && !isFlying) {
      if (this.playerY >= this.mustardRiverY.y1 && this.playerY <= this.mustardRiverY.y2) {
        const onBridge = this.mustardRiverY.safeX.some((bx) => Math.abs(this.playerX - bx) <= 75);
        if (!onBridge) {
          inSludge = true;
        }
      }
    }

    if (this.inWater && !isFlying) {
      this.waterSwimTime += delta;
      if (this.waterSwimTime > 4500 && this.fishSpawnCooldown <= 0 && !this.cfg.practiceMode && !this.cfg.bossOnly) {
        this.fishSpawnCooldown = 5500;
        this.spawnEnemy('fish', this.playerX + Phaser.Math.Between(-150, 150), this.playerY + Phaser.Math.Between(-150, 150));
        this.spawnComicWord(this.playerX, this.playerY - 40, 'CHOMPER FISH!', '#38bdf8');
      }
    } else {
      this.waterSwimTime = Math.max(0, this.waterSwimTime - delta * 2);
      this.fishSpawnCooldown = Math.max(0, this.fishSpawnCooldown - delta);
    }

    if (inSludge && !isFlying && this.invulnTimer <= 0) {
      this.damagePlayer(6 * dt);
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= delta;
      const spd = 620;
      this.playerVx = this.dodgeDirX * spd;
      this.playerVy = this.dodgeDirY * spd;
    } else {
      let ix = 0;
      let iy = 0;
      if (this.keys.A.isDown || this.keys.LEFT.isDown) ix -= 1;
      if (this.keys.D.isDown || this.keys.RIGHT.isDown) ix += 1;
      if (this.keys.W.isDown || this.keys.UP.isDown) iy -= 1;
      if (this.keys.S.isDown || this.keys.DOWN.isDown) iy += 1;

      if (Math.abs(GameBridge.mobileInput.moveX) > 0.1 || Math.abs(GameBridge.mobileInput.moveY) > 0.1) {
        ix = GameBridge.mobileInput.moveX;
        iy = GameBridge.mobileInput.moveY;
      }

      const len = Math.hypot(ix, iy);
      if (len > 1) {
        ix /= len;
        iy /= len;
      }

      const waterMult = this.inWater && !isFlying ? 0.78 : 1;
      const chillMult = this.chillSlowTimer > 0 ? 0.56 : 1;
      const targetSpeed = this.charDef.moveSpeed * this.mods.moveSpeedMult * rageBonus * flyBonus * waterMult * chillMult;
      const accel = onIce ? 0.06 : 0.28;
      this.playerVx = Phaser.Math.Linear(this.playerVx, ix * targetSpeed, accel);
      this.playerVy = Phaser.Math.Linear(this.playerVy, iy * targetSpeed, accel);

      // Conveyor belts push Pete smoothly
      if (!isFlying) {
        for (const cb of this.conveyorBands) {
          if (Math.abs(this.playerY - cb.y) < cb.h / 2 && this.playerX > 240 && this.playerX < WORLD_SIZE - 240) {
            this.playerVx += cb.speedX * 0.35;
          }
        }
      }

      // Throat GOAT Mega Gulp suction pulls Pete toward Josh's open mouth!
      const suckingGoat = this.enemies.find((en) => en.active && en.isBoss && en.actionState === 'gulp_suck');
      if (suckingGoat) {
        const gDist = Phaser.Math.Distance.Between(this.playerX, this.playerY, suckingGoat.x, suckingGoat.y);
        if (gDist < 510 && gDist > 4) {
          const pullAng = Math.atan2(suckingGoat.y - this.playerY, suckingGoat.x - this.playerX);
          const pullStrength = 290 + (1 - gDist / 510) * 260;
          this.playerVx += Math.cos(pullAng) * pullStrength * 0.32;
          this.playerVy += Math.sin(pullAng) * pullStrength * 0.32;
          if (gDist < suckingGoat.radius + 30 && this.swallowImmuneTimer <= 0 && this.invulnTimer <= 0) {
            this.swallowedByBossId = suckingGoat.id;
            this.swallowedTimer = 850;
            this.invulnTimer = 950;
            this.playerSprite.setVisible(false);
            SoundEngine.playQuack(0.65);
            this.spawnComicWord(suckingGoat.x, suckingGoat.y - 72, '*GULP!!* MMPH!!', '#ec4899');
            const shakeAmt = SaveManager.get().settings.screenShake * 0.014;
            if (shakeAmt > 0) this.cameras.main.shake(180, shakeAmt);
          }
        }
      }
    }

    let nextX = Phaser.Math.Clamp(this.playerX + this.playerVx * dt, 38, WORLD_SIZE - 38);
    let nextY = Phaser.Math.Clamp(this.playerY + this.playerVy * dt, 38, WORLD_SIZE - 38);

    // Obstacle collision (bypassed when flying or Ghost Duck phasing)
    if (!isFlying) {
      for (const p of this.props) {
        if (p.destroyed || !p.solid) continue;
        const dx = nextX - p.x;
        const dy = nextY - p.y;
        const minDist = p.radius + 18;
        const d = Math.hypot(dx, dy);
        if (d < minDist && d > 0.01) {
          nextX = p.x + (dx / d) * minDist;
          nextY = p.y + (dy / d) * minDist;
        }
      }
    }

    this.playerX = nextX;
    this.playerY = nextY;

    // Track minimap visited cells
    const cx = Math.floor(this.playerX / CELL_SIZE);
    const cy = Math.floor(this.playerY / CELL_SIZE);
    this.visitedCells.add(`${cx},${cy}`);

    // Footprints / Water ripples
    this.trackTimer += delta;
    if (this.trackTimer > 160 && Math.hypot(this.playerVx, this.playerVy) > 40) {
      this.trackTimer = 0;
      if (this.inWater) {
        const rip = this.add.ellipse(this.playerX, this.playerY + 14, 24, 10).setStrokeStyle(2, 0xe0f2fe, 0.7).setDepth(2);
        this.tweens.add({ targets: rip, scale: 2.1, alpha: 0, duration: 520, onComplete: () => rip.destroy() });
      } else if (this.mapDef.propType === 'snow' || this.mapDef.propType === 'swamp') {
        const print = this.add.circle(this.playerX, this.playerY + 20, 4, 0x1a1109, 0.18).setDepth(2);
        this.tweens.add({ targets: print, alpha: 0, duration: 1800, onComplete: () => print.destroy() });
      }
    }

    // Update sprite appearance based on health & special ability
    const moving = Math.hypot(this.playerVx, this.playerVy) > 25;
    const frame = moving ? Math.floor(time / 120) % 4 : 0;
    let texKey = `char_${this.charDef.id}_${frame}`;
    if (this.abilityActiveTimer > 0) texKey = `char_${this.charDef.id}_rage`;
    else if (this.hp < this.maxHp * 0.38) texKey = `char_${this.charDef.id}_hurt`;

    if (this.textures.exists(texKey) && this.playerSprite.texture.key !== texKey) {
      this.playerSprite.setTexture(texKey);
    }

    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerSprite.setDepth(this.playerY + (isFlying ? 400 : 0));
    this.playerSprite.setAlpha(this.invulnTimer > 0 && Math.floor(time / 60) % 2 === 0 ? 0.55 : 1);
    this.playerSprite.setTint(this.chillSlowTimer > 0 ? 0x93c5fd : 0xffffff);
    this.playerSprite.flipX = Math.cos(this.aimAngle) < 0;
  }

  private isTouchControlsActive(): boolean {
    const mode = SaveManager.get().settings.mobileControls;
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return mode === 'on' || (mode === 'auto' && hasTouch);
  }

  private findAimAssistedTarget(manualAngle: number, maxRange: number, coneRad: number): EnemyObj | null {
    let best: EnemyObj | null = null;
    let bestScore = Infinity;
    for (const e of this.enemies) {
      if (!e.active) continue;
      const dist = Phaser.Math.Distance.Between(this.playerX, this.playerY, e.x, e.y);
      if (dist > maxRange) continue;
      const ang = Math.atan2(e.y - this.playerY, e.x - this.playerX);
      const diff = Math.abs(Phaser.Math.Angle.Wrap(ang - manualAngle));
      if (diff <= coneRad) {
        const score = diff * 280 + dist * 0.35;
        if (score < bestScore) {
          bestScore = score;
          best = e;
        }
      }
    }
    return best;
  }

  private updateAimAndShooting(): void {
    const pointer = this.input.activePointer;
    const settings = SaveManager.get().settings;
    const touchActive = this.isTouchControlsActive();
    const m = GameBridge.mobileInput;

    let wantPrimary = false;

    if (touchActive) {
      const mode = settings.controlMode;
      const assistCone = Phaser.Math.DegToRad(26 * settings.aimAssist);

      if (mode === 'advanced') {
        if (m.aimActive) {
          let ang = Math.atan2(m.aimY, m.aimX);
          if (settings.aimAssist > 0.05) {
            const assisted = this.findAimAssistedTarget(ang, 620, assistCone);
            if (assisted) {
              ang = Phaser.Math.Angle.RotateTo(
                ang,
                Math.atan2(assisted.y - this.playerY, assisted.x - this.playerX),
                0.35 * settings.aimAssist
              );
            }
          }
          this.aimAngle = ang;
          wantPrimary = m.firing;
        } else if (Math.hypot(this.playerVx, this.playerVy) > 25) {
          this.aimAngle = Math.atan2(this.playerVy, this.playerVx);
        }
      } else if (mode === 'hybrid') {
        if (m.aimActive) {
          let ang = Math.atan2(m.aimY, m.aimX);
          if (settings.aimAssist > 0.05) {
            const assisted = this.findAimAssistedTarget(ang, 620, assistCone);
            if (assisted) {
              ang = Phaser.Math.Angle.RotateTo(
                ang,
                Math.atan2(assisted.y - this.playerY, assisted.x - this.playerX),
                0.38 * settings.aimAssist
              );
            }
          }
          this.aimAngle = ang;
        } else {
          const nearest = this.findNearestEnemy(this.playerX, this.playerY, 640);
          if (nearest) {
            this.aimAngle = Math.atan2(nearest.y - this.playerY, nearest.x - this.playerX);
          } else if (Math.hypot(this.playerVx, this.playerVy) > 25) {
            this.aimAngle = Math.atan2(this.playerVy, this.playerVx);
          }
        }
        wantPrimary = m.firing || m.manualFire;
      } else {
        // Casual mode (Default mobile): auto-aim & auto-fire nearest eligible predator
        const nearest = this.findNearestEnemy(this.playerX, this.playerY, 650);
        if (nearest) {
          this.aimAngle = Math.atan2(nearest.y - this.playerY, nearest.x - this.playerX);
          wantPrimary = Phaser.Math.Distance.Between(this.playerX, this.playerY, nearest.x, nearest.y) <= 580;
        } else if (Math.hypot(this.playerVx, this.playerVy) > 25) {
          this.aimAngle = Math.atan2(this.playerVy, this.playerVx);
        }
        if (m.firing) wantPrimary = true;
      }
    } else {
      // Desktop mouse + optional auto-aim
      if (settings.autoAim) {
        const nearest = this.findNearestEnemy(this.playerX, this.playerY, 650);
        if (nearest) {
          this.aimAngle = Math.atan2(nearest.y - this.playerY, nearest.x - this.playerX);
        }
      } else {
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.aimAngle = Math.atan2(worldPt.y - this.playerY, worldPt.x - this.playerX);
      }
      wantPrimary =
        pointer.leftButtonDown() ||
        m.firing ||
        (settings.autoAim && this.findNearestEnemy(this.playerX, this.playerY, 550) !== null);
    }

    const wantSecondary = (!touchActive && pointer.rightButtonDown()) || m.secondaryFiring;

    if (wantPrimary) this.tryFirePrimary();
    if (wantSecondary) this.tryFireSecondary();
  }

  private tryFirePrimary(): void {
    const wSlot = this.weaponsOwned[this.activeWeaponIdx];
    if (!wSlot || this.reloading || this.fireCooldown > 0) return;

    if (wSlot.ammo <= 0) {
      this.startReload();
      return;
    }

    const w = wSlot.def;
    const rageBonus = this.abilityActiveTimer > 0 && this.abilityId === 'angry_bird_mode' ? 1.5 : 1;
    const fireRate = (w.fireRateMs / (this.mods.fireRateMult * rageBonus)) * (wSlot.evolved ? 0.78 : 1);
    this.fireCooldown = fireRate;
    wSlot.ammo = Math.max(0, wSlot.ammo - 1);

    SoundEngine.playShoot(this.fishAmmoTimer > 0 ? 'melee' : w.fireType);
    this.vibrate(w.fireType === 'explosive' || w.fireType === 'shotgun' || w.fireType === 'nuke' ? 16 : 8, 65);

    // Subtle visual weapon recoil punch
    if (!this.tweens.isTweening(this.playerSprite)) {
      this.playerSprite.setScale(this.charScale * 1.07, this.charScale * 0.93);
      this.time.delayedCall(55, () => {
        if (this.playerSprite.active && this.dodgeTimer <= 0) {
          this.playerSprite.setScale(this.charScale);
        }
      });
    }

    // Continuous Breadcrumb Laser beam visual
    if (w.fireType === 'laser') {
      this.fireLaserBeam(w, wSlot.evolved);
      if (wSlot.ammo <= 0) this.startReload();
      return;
    }

    // Fish Slapper Melee arc
    if (w.fireType === 'melee') {
      this.performMeleeSlap(w, wSlot.evolved);
      return;
    }

    const totalPellets = w.pellets + this.mods.extraProjectiles + (wSlot.evolved ? 1 : 0);
    const baseDmg = w.damage * this.mods.damageMult * (wSlot.evolved ? 1.45 : 1) * (this.abilityActiveTimer > 0 && this.abilityId === 'angry_bird_mode' ? 1.5 : 1);

    // Muzzle flash comic puff
    const mx = this.playerX + Math.cos(this.aimAngle) * (28 * this.charScale);
    const my = this.playerY + Math.sin(this.aimAngle) * (28 * this.charScale);
    const flash = this.add.circle(mx, my, 10, 0xfef08a, 0.95).setDepth(1700);
    this.tweens.add({ targets: flash, scale: 1.8, alpha: 0, duration: 75, onComplete: () => flash.destroy() });

    for (let i = 0; i < totalPellets; i++) {
      const spreadRad = Phaser.Math.DegToRad((Math.random() - 0.5) * w.spreadDeg * 2);
      const ang = this.aimAngle + spreadRad;
      const isCrit = Math.random() < this.mods.critChance + w.critBonus;
      const dmg = baseDmg * (isCrit ? 2.1 : 1);

      const tex =
        this.fishAmmoTimer > 0
          ? 'proj_fish'
          : w.id === 'golden_boxing_glove'
            ? 'proj_glove'
            : w.id === 'coupon_cannon'
              ? 'proj_coupon'
              : w.id === 'smoothie_blaster'
                ? 'proj_smoothie'
                : w.fireType === 'explosive' || w.fireType === 'nuke'
                  ? 'proj_bread'
                  : w.fireType === 'bouncing'
                    ? 'proj_egg'
                    : w.fireType === 'feather'
                      ? 'proj_feather'
                      : w.fireType === 'grenade'
                        ? 'proj_rubber_duck'
                        : 'proj_bullet';

      this.spawnPlayerBullet(
        mx,
        my,
        ang,
        w.projectileSpeed,
        dmg,
        tex,
        w.range,
        w.id,
        isCrit,
        w.fireType === 'explosive' || w.fireType === 'nuke' || w.fireType === 'grenade' || this.mods.explosiveBonus > 0
          ? (w.fireType === 'nuke' ? 165 : 75) + this.mods.explosiveBonus * 35
          : 0,
        (w.fireType === 'bouncing' || w.fireType === 'trash' ? 2 : 0) + this.mods.ricochet,
        w.fireType === 'confuse',
        w.fireType === 'omega' || wSlot.evolved,
        w.knockback
      );
    }

    if (wSlot.ammo <= 0) this.startReload();
  }

  private tryFireSecondary(): void {
    const wSlot = this.weaponsOwned[this.activeWeaponIdx];
    if (!wSlot || this.secondaryCooldown > 0) return;
    this.secondaryCooldown = 1900 * this.mods.cooldownMult;
    const w = wSlot.def;
    SoundEngine.playShoot(w.fireType);
    this.spawnComicWord(this.playerX, this.playerY - 40, w.secondaryName.toUpperCase() + '!', w.color);

    const dmg = w.damage * this.mods.damageMult * 1.6;
    if (w.fireType === 'melee' || w.fireType === 'nuke' || w.fireType === 'water') {
      this.createExplosion(this.playerX, this.playerY, 175, dmg, true);
    } else {
      const count = w.fireType === 'feather' ? 12 : 5;
      for (let i = 0; i < count; i++) {
        const ang = w.fireType === 'feather' ? (i / count) * Math.PI * 2 : this.aimAngle + (i - 2) * 0.18;
        this.spawnPlayerBullet(this.playerX, this.playerY, ang, w.projectileSpeed, dmg, 'proj_egg', w.range, w.id, true, 55, 1);
      }
    }
  }

  private fireLaserBeam(w: WeaponDef, evolved: boolean): void {
    const range = w.range;
    const endX = this.playerX + Math.cos(this.aimAngle) * range;
    const endY = this.playerY + Math.sin(this.aimAngle) * range;

    this.laserGraphics.clear();
    this.laserGraphics.lineStyle(evolved ? 14 : 9, 0xf97316, 0.85);
    this.laserGraphics.lineBetween(this.playerX, this.playerY, endX, endY);
    this.laserGraphics.lineStyle(4, 0xfef08a, 1);
    this.laserGraphics.lineBetween(this.playerX, this.playerY, endX, endY);
    this.time.delayedCall(60, () => this.laserGraphics.clear());

    const line = new Phaser.Geom.Line(this.playerX, this.playerY, endX, endY);
    const dmg = w.damage * this.mods.damageMult * (evolved ? 1.55 : 1);

    this.enemies.forEach((e) => {
      if (!e.active) return;
      const circle = new Phaser.Geom.Circle(e.x, e.y, e.radius + 10);
      if (Phaser.Geom.Intersects.LineToCircle(line, circle)) {
        this.damageEnemy(e, dmg, Math.random() < this.mods.critChance, w.id, Math.cos(this.aimAngle) * 20, Math.sin(this.aimAngle) * 20);
      }
    });
  }

  private performMeleeSlap(w: WeaponDef, evolved: boolean): void {
    const arc = this.add.circle(this.playerX + Math.cos(this.aimAngle) * 55, this.playerY + Math.sin(this.aimAngle) * 55, evolved ? 95 : 72, 0x2dd4bf, 0.4).setDepth(1700);
    this.tweens.add({ targets: arc, scale: 1.25, alpha: 0, duration: 150, onComplete: () => arc.destroy() });

    const reach = evolved ? 150 : 120;
    const dmg = w.damage * this.mods.damageMult * (evolved ? 1.45 : 1);

    // Deflect enemy bullets!
    this.bullets.forEach((b) => {
      if (b.active && !b.fromPlayer && Phaser.Math.Distance.Between(b.x, b.y, this.playerX, this.playerY) < reach) {
        b.fromPlayer = true;
        b.vx = -b.vx * 1.4;
        b.vy = -b.vy * 1.4;
        b.damage *= 2;
      }
    });

    this.enemies.forEach((e) => {
      if (!e.active) return;
      if (Phaser.Math.Distance.Between(e.x, e.y, this.playerX, this.playerY) < reach + e.radius) {
        const isCrit = Math.random() < this.mods.critChance + w.critBonus;
        this.damageEnemy(e, dmg * (isCrit ? 2 : 1), isCrit, w.id, Math.cos(this.aimAngle) * w.knockback, Math.sin(this.aimAngle) * w.knockback);
        if (evolved && isCrit) this.hp = Math.min(this.maxHp, this.hp + 4);
      }
    });
  }

  private spawnPlayerBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    texture: string,
    range: number,
    weaponId: string,
    isCrit: boolean,
    explosiveRadius = 0,
    bouncesLeft = 0,
    isConfuse = false,
    isHoming = false,
    knockback = 90
  ): void {
    let slot = this.bullets.find((b) => !b.active);
    if (!slot) {
      const spr = this.add.sprite(x, y, texture).setDepth(1600);
      slot = {
        active: false,
        sprite: spr,
        fromPlayer: true,
        x,
        y,
        vx: 0,
        vy: 0,
        damage: 0,
        knockback: 90,
        rangeLeft: 0,
        bouncesLeft: 0,
        pierceLeft: 0,
        explosiveRadius: 0,
        isCrit: false,
        isConfuse: false,
        isPoison: false,
        isFire: false,
        isLightning: false,
        isHoming: false,
        weaponId,
      };
      this.bullets.push(slot);
    }

    slot.active = true;
    slot.fromPlayer = true;
    slot.x = x;
    slot.y = y;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed;
    slot.damage = damage;
    slot.knockback = knockback;
    slot.rangeLeft = range;
    slot.bouncesLeft = bouncesLeft;
    slot.pierceLeft = isCrit ? 1 : 0;
    slot.explosiveRadius = explosiveRadius;
    slot.isCrit = isCrit;
    slot.isConfuse = isConfuse;
    slot.isPoison = this.mods.poison > 0;
    slot.isFire = this.mods.fire > 0;
    slot.isLightning = this.mods.lightning > 0;
    slot.isHoming = isHoming;
    slot.weaponId = weaponId;

    slot.sprite.setTexture(texture).setPosition(x, y).setRotation(angle).setVisible(true).setTint(isCrit ? 0xfef08a : 0xffffff).setScale(isCrit ? 1.25 : 1);
  }

  private spawnEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    isPoison = false,
    textureKey?: string,
    bouncesLeft = 0,
    weaponId = 'enemy'
  ): void {
    let slot = this.bullets.find((b) => !b.active);
    if (!slot) {
      const spr = this.add.sprite(x, y, 'proj_enemy').setDepth(1600);
      slot = {
        active: false,
        sprite: spr,
        fromPlayer: false,
        x,
        y,
        vx: 0,
        vy: 0,
        damage: 0,
        knockback: 40,
        rangeLeft: 0,
        bouncesLeft: 0,
        pierceLeft: 0,
        explosiveRadius: 0,
        isCrit: false,
        isConfuse: false,
        isPoison: false,
        isFire: false,
        isLightning: false,
        isHoming: false,
        weaponId,
      };
      this.bullets.push(slot);
    }
    slot.active = true;
    slot.fromPlayer = false;
    slot.x = x;
    slot.y = y;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed;
    slot.damage = damage;
    slot.rangeLeft = bouncesLeft > 0 ? 950 : 720;
    slot.bouncesLeft = bouncesLeft;
    slot.pierceLeft = 0;
    slot.explosiveRadius = 0;
    slot.isCrit = false;
    slot.isConfuse = false;
    slot.isPoison = isPoison;
    slot.isFire = false;
    slot.isLightning = false;
    slot.isHoming = false;
    slot.weaponId = weaponId;
    const tex = textureKey || (isPoison ? 'proj_poison' : 'proj_enemy');
    slot.sprite.setTexture(tex).setPosition(x, y).setRotation(angle).setVisible(true).setTint(0xffffff).setScale(1);
  }

  private updateBullets(dt: number): void {
    const suckingBoss = this.enemies.find((en) => en.active && en.isBoss && en.actionState === 'gulp_suck');

    for (const b of this.bullets) {
      if (!b.active) continue;

      if (b.fromPlayer && suckingBoss) {
        const dBoss = Phaser.Math.Distance.Between(b.x, b.y, suckingBoss.x, suckingBoss.y);
        if (dBoss < 440) {
          const pullAng = Math.atan2(suckingBoss.y - b.y, suckingBoss.x - b.x);
          b.vx = Phaser.Math.Linear(b.vx, Math.cos(pullAng) * 760, 7.5 * dt);
          b.vy = Phaser.Math.Linear(b.vy, Math.sin(pullAng) * 760, 7.5 * dt);
          if (dBoss < suckingBoss.radius + 14) {
            b.active = false;
            b.sprite.setVisible(false);
            continue;
          }
        }
      }

      if (!b.fromPlayer && b.weaponId === 'boss_boomerang') {
        const curAng = Math.atan2(b.vy, b.vx);
        const tgtAng = Math.atan2(this.playerY - b.y, this.playerX - b.x);
        const newAng = Phaser.Math.Angle.RotateTo(curAng, tgtAng, 1.35 * dt);
        const spd = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(newAng) * spd;
        b.vy = Math.sin(newAng) * spd;
      }

      if (b.fromPlayer && b.isHoming) {
        const target = this.findNearestEnemy(b.x, b.y, 260);
        if (target) {
          const spd = Math.hypot(b.vx, b.vy);
          const curAng = Math.atan2(b.vy, b.vx);
          const tgtAng = Math.atan2(target.y - b.y, target.x - b.x);
          const newAng = Phaser.Math.Angle.RotateTo(curAng, tgtAng, 3.2 * dt);
          b.vx = Math.cos(newAng) * spd;
          b.vy = Math.sin(newAng) * spd;
        }
      }

      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.rangeLeft -= Math.hypot(stepX, stepY);
      b.sprite.setPosition(b.x, b.y);
      if (b.weaponId === 'boss_spin' || b.weaponId === 'boss_boomerang') {
        b.sprite.rotation += 9 * dt;
      }

      // Arena walls bounce or expire
      if (b.x < 25 || b.x > WORLD_SIZE - 25) {
        if (b.bouncesLeft > 0) {
          b.vx = -b.vx;
          b.bouncesLeft--;
        } else {
          b.active = false;
          b.sprite.setVisible(false);
          continue;
        }
      }
      if (b.y < 25 || b.y > WORLD_SIZE - 25) {
        if (b.bouncesLeft > 0) {
          b.vy = -b.vy;
          b.bouncesLeft--;
        } else {
          b.active = false;
          b.sprite.setVisible(false);
          continue;
        }
      }

      if (b.rangeLeft <= 0) {
        if (b.explosiveRadius > 0) this.createExplosion(b.x, b.y, b.explosiveRadius, b.damage * 0.85, true);
        b.active = false;
        b.sprite.setVisible(false);
        continue;
      }

      // Hit props
      let hitProp = false;
      for (const p of this.props) {
        if (p.destroyed || !p.solid) continue;
        if (Phaser.Math.Distance.Between(b.x, b.y, p.x, p.y) < p.radius + 6) {
          if (b.fromPlayer) this.damageProp(p, b.damage);
          if (b.bouncesLeft > 0) {
            b.vx = -b.vx;
            b.vy = -b.vy;
            b.bouncesLeft--;
          } else {
            if (b.explosiveRadius > 0) this.createExplosion(b.x, b.y, b.explosiveRadius, b.damage, true);
            b.active = false;
            b.sprite.setVisible(false);
          }
          hitProp = true;
          break;
        }
      }
      if (hitProp) continue;

      if (b.fromPlayer) {
        for (const e of this.enemies) {
          if (!e.active) continue;
          if (Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < e.radius + 10) {
            const kbLen = Math.max(1, Math.hypot(b.vx, b.vy));
            this.damageEnemy(e, b.damage, b.isCrit, b.weaponId, (b.vx / kbLen) * b.knockback, (b.vy / kbLen) * b.knockback);
            if (b.isConfuse) e.confusedTimer = 5000;
            if (b.isPoison) e.poisonTimer = 4000;
            if (b.isFire) e.burnTimer = 3500;
            if (b.isLightning) this.chainLightning(e.x, e.y, b.damage * 0.55);
            if (b.explosiveRadius > 0) this.createExplosion(b.x, b.y, b.explosiveRadius, b.damage * 0.85, true);

            if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              b.active = false;
              b.sprite.setVisible(false);
            }
            break;
          }
        }
      } else {
        if (this.invulnTimer <= 0 && Phaser.Math.Distance.Between(b.x, b.y, this.playerX, this.playerY) < 22) {
          this.damagePlayer(b.damage);
          b.active = false;
          b.sprite.setVisible(false);
        }
      }
    }
  }

  private chainLightning(sx: number, sy: number, dmg: number): void {
    const near = this.enemies.find((e) => e.active && Phaser.Math.Distance.Between(sx, sy, e.x, e.y) > 15 && Phaser.Math.Distance.Between(sx, sy, e.x, e.y) < 190);
    if (!near) return;
    const g = this.add.graphics().setDepth(1800);
    g.lineStyle(3.5, 0x38bdf8, 1);
    g.lineBetween(sx, sy, near.x, near.y);
    this.time.delayedCall(90, () => g.destroy());
    this.damageEnemy(near, dmg, false, 'lightning', 0, 0);
  }

  private createExplosion(x: number, y: number, radius: number, damage: number, hurtsEnemies: boolean): void {
    SoundEngine.playExplosion(radius > 130);
    const shakeAmt = SaveManager.get().settings.screenShake * (radius > 130 ? 0.015 : 0.007);
    if (shakeAmt > 0) this.cameras.main.shake(180, shakeAmt);

    const ring = this.add.circle(x, y, 16, 0xf97316, 0.7).setStrokeStyle(4, 0x1a1109).setDepth(1750);
    this.tweens.add({
      targets: ring,
      radius: radius,
      alpha: 0,
      duration: 240,
      onComplete: () => ring.destroy(),
    });

    if (radius > 110) {
      this.spawnComicWord(x, y - 28, Math.random() > 0.5 ? 'KABOOM!' : 'WHAM!', '#facc15');
    }

    if (hurtsEnemies) {
      this.enemies.forEach((e) => {
        if (!e.active) return;
        const d = Phaser.Math.Distance.Between(x, y, e.x, e.y);
        if (d <= radius + e.radius) {
          const ang = Math.atan2(e.y - y, e.x - x);
          this.damageEnemy(e, damage, false, 'explosion', Math.cos(ang) * 240, Math.sin(ang) * 240);
        }
      });
    }

    this.props.forEach((p) => {
      if (!p.destroyed && Phaser.Math.Distance.Between(x, y, p.x, p.y) <= radius + p.radius) {
        this.damageProp(p, damage);
      }
    });
  }

  private damageProp(p: PropObj, dmg: number): void {
    p.hp -= dmg;
    if (p.kind === 'tree' || p.kind === 'pine') {
      // Shooting trees knocks leaves loose!
      for (let i = 0; i < 3; i++) {
        const leaf = this.add.circle(p.x + Phaser.Math.Between(-20, 20), p.y - 20, 4, 0x4ade80, 0.9).setDepth(1800);
        this.tweens.add({ targets: leaf, y: leaf.y + 38, x: leaf.x + Phaser.Math.Between(-22, 22), alpha: 0, duration: 500, onComplete: () => leaf.destroy() });
      }
    }
    if (p.hp <= 0 && !p.destroyed) {
      p.destroyed = true;
      p.solid = false;
      p.sprite.setAlpha(0.28).setScale(0.8);
      if (p.kind === 'barrel') {
        this.createExplosion(p.x, p.y, 145, 95, true);
      } else if (p.kind === 'trashcan') {
        if (Math.random() < 0.35) {
          this.spawnEnemy('raccoon', p.x, p.y);
          SoundEngine.playRaccoonChatter();
        } else {
          this.spawnPickup(Math.random() < 0.5 ? 'bread' : 'ammo', p.x, p.y, 6);
        }
      } else if (p.kind === 'cracked_wall') {
        SoundEngine.playRareLoot();
        this.spawnComicWord(p.x, p.y - 30, 'SECRET ROOM!', '#fbbf24');
        const save = SaveManager.get();
        if (!save.discoveredSecrets.includes(this.mapDef.id)) {
          save.discoveredSecrets.push(this.mapDef.id);
          save.stats.secretsFound++;
          SaveManager.save();
        }
      } else if (p.kind === 'crate') {
        this.spawnPickup(Math.random() < 0.45 ? 'health' : 'coin', p.x, p.y, 8);
      }
    }
  }

  private spawnEnemy(species: EnemySpecies, x: number, y: number, forcedVariant?: EnemyVariant): EnemyObj {
    const def = ENEMIES[species];
    const diffMult = this.cfg.difficulty === 'pond_chill' ? 0.8 : this.cfg.difficulty === 'trash_nightmare' ? 1.4 : 1;
    const ngMult = 1 + SaveManager.get().newGamePlusLevel * 0.45;
    const waveMult = 1 + (this.wave - 1) * 0.16;

    let variant: EnemyVariant = forcedVariant || 'normal';
    if (!forcedVariant && this.wave >= 2) {
      const r = Math.random();
      if (r < 0.08) variant = 'mutated';
      else if (r < 0.16) variant = 'explosive';
      else if (r < 0.25) variant = 'elite';
      else if (r < 0.36) variant = 'armored';
    }

    const varHpMult = variant === 'armored' ? 1.7 : variant === 'elite' ? 2.1 : variant === 'mutated' ? 1.5 : 1;
    const hp = Math.round(def.hp * waveMult * diffMult * ngMult * varHpMult);

    const spr = this.add.sprite(x, y, `enemy_${species}_0`).setDepth(y);
    if (variant === 'mutated') spr.setTint(0xc084fc).setScale(1.15);
    else if (variant === 'explosive') spr.setTint(0xf97316);
    else if (variant === 'elite') spr.setTint(0xfacc15).setScale(1.22);
    else if (variant === 'armored') spr.setTint(0x94a3b8);

    const hpBg = this.add.rectangle(x, y - 34, 34, 5, 0x1a1109).setDepth(1900);
    const hpFill = this.add.rectangle(x, y - 34, 32, 3, 0xef4444).setDepth(1901);

    const obj: EnemyObj = {
      id: this.nextEntityId++,
      active: true,
      species,
      variant,
      isBoss: false,
      sprite: spr,
      hpBarBg: hpBg,
      hpBarFill: hpFill,
      x,
      y,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      speed: def.speed * (variant === 'mutated' ? 1.18 : 1),
      damage: def.damage * diffMult,
      radius: def.radius,
      xpValue: def.xpValue,
      stateTimer: Math.random() * 1500,
      attackTimer: 1200 + Math.random() * 1400,
      confusedTimer: 0,
      fearTimer: 0,
      poisonTimer: 0,
      burnTimer: 0,
      targetX: x,
      targetY: y,
      diving: false,
      phase: 1,
    };
    this.enemies.push(obj);
    return obj;
  }

  private spawnBoss(bossId: string, overrideX?: number, overrideY?: number): void {
    const bDef = BOSSES[bossId] || BOSSES['don_raccoone'];
    const diffMult = this.cfg.difficulty === 'pond_chill' ? 0.8 : this.cfg.difficulty === 'trash_nightmare' ? 1.45 : 1;
    const ngMult = 1 + SaveManager.get().newGamePlusLevel * 0.5;
    const bx = overrideX ?? Phaser.Math.Clamp(this.playerX + 360, 150, WORLD_SIZE - 150);
    const by = overrideY ?? Phaser.Math.Clamp(this.playerY, 150, WORLD_SIZE - 150);

    const hp = Math.round(bDef.hp * diffMult * ngMult);
    const hasRig = isFeaturedBossStyle(bDef.style);
    const spr = this.add.sprite(bx, by, `boss_${bDef.style}_0`).setDepth(by).setVisible(!hasRig);
    const bossRig = hasRig ? createFeaturedBossRig(this, bDef.style as 'the_legend' | 'diane' | 'throat_goat_josh' | 'sandwich_supreme', bx, by) : undefined;
    const hpBg = this.add.rectangle(bx, by - 64, 70, 7, 0x1a1109).setDepth(1900).setVisible(false);
    const hpFill = this.add.rectangle(bx, by - 64, 68, 5, 0xfacc15).setDepth(1901).setVisible(false);

    this.enemies.push({
      id: this.nextEntityId++,
      active: true,
      species: 'raccoon_armored',
      variant: 'elite',
      isBoss: true,
      bossDef: bDef,
      sprite: spr,
      hpBarBg: hpBg,
      hpBarFill: hpFill,
      x: bx,
      y: by,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      speed: bDef.speed,
      damage: bDef.damage * diffMult,
      radius: bDef.radius,
      xpValue: 250,
      stateTimer: 1000,
      attackTimer: 1500,
      confusedTimer: 0,
      fearTimer: 0,
      poisonTimer: 0,
      burnTimer: 0,
      targetX: bx,
      targetY: by,
      diving: false,
      phase: 1,
      pose: 'walk',
      poseTimer: 0,
      stunTimer: 0,
      actionState: 'idle',
      actionTimer: 0,
      swirlAngle: 0,
      bossRig,
      jumpHeight: 0,
      jumpTimer: 0,
      jumpDuration: 0,
    });
  }

  private spawnBossWithIntro(bossId: string): void {
    this.setPaused(true);
    SoundEngine.playBossIntro();
    const bDef = BOSSES[bossId] || BOSSES['don_raccoone'];
    SoundEngine.setMusicMood(bDef.musicMood);

    GameBridge.onBossIntro(bossId, () => {
      if (bossId === 'coyote_brothers') {
        this.spawnBoss(bossId, this.playerX + 300, this.playerY - 120);
        this.spawnBoss(bossId, this.playerX - 300, this.playerY - 120);
        this.spawnBoss(bossId, this.playerX, this.playerY + 300);
      } else {
        this.spawnBoss(bossId);
      }
      this.setPaused(false);
    });
  }

  private spawnBossForRush(): void {
    const bossKeys = Object.keys(BOSSES).filter((id) => id !== 'mega_goose');
    const bId = bossKeys[this.bossRushIndex % bossKeys.length];
    this.spawnBossWithIntro(bId);
  }

  private spawnPracticeDummies(): void {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const e = this.spawnEnemy('raccoon', WORLD_SIZE / 2 + Math.cos(ang) * 260, WORLD_SIZE / 2 + Math.sin(ang) * 260);
      e.isDummy = true;
      e.speed = 0;
      e.damage = 0;
      e.hp = 500;
      e.maxHp = 500;
    }
  }

  private updateEnemies(time: number, dt: number, delta: number): void {
    const miniEvent = this.activeEventId === 'mini_enemies';

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.active) continue;

      if (e.isDummy) {
        e.hpBarFill.width = Math.max(2, (e.hp / e.maxHp) * 32);
        continue;
      }

      if (e.poisonTimer > 0) {
        e.poisonTimer -= delta;
        e.hp -= 12 * dt;
      }
      if (e.burnTimer > 0) {
        e.burnTimer -= delta;
        e.hp -= 16 * dt;
      }
      if (e.hp <= 0) {
        this.killEnemy(e, 'dot');
        continue;
      }

      if (e.confusedTimer > 0) e.confusedTimer -= delta;
      if (e.fearTimer > 0) e.fearTimer -= delta;
      if (e.poseTimer && e.poseTimer > 0) {
        e.poseTimer -= delta;
        if (e.poseTimer <= 0) {
          e.pose = 'walk';
          if (e.actionState === 'necklace_spin' || e.actionState === 'scanner_laser') {
            e.actionState = 'idle';
          }
        }
      }
      if (e.stunTimer && e.stunTimer > 0) {
        e.stunTimer -= delta;
        if (e.stunTimer <= 0) {
          e.pose = 'walk';
          e.actionState = 'idle';
        }
      }
      e.stateTimer -= delta;
      e.attackTimer -= delta;

      // Choose target (confused enemies attack other enemies! Protect the nest targets nest!)
      let tx = this.playerX;
      let ty = this.playerY;
      if (this.cfg.mode === 'protect_nest' && this.nestPos && Math.random() < 0.65 && !e.isBoss) {
        tx = this.nestPos.x;
        ty = this.nestPos.y;
      }
      if (e.confusedTimer > 0) {
        const other = this.enemies.find((o) => o.active && o.id !== e.id);
        if (other) {
          tx = other.x;
          ty = other.y;
          if (Phaser.Math.Distance.Between(e.x, e.y, other.x, other.y) < e.radius + other.radius + 8) {
            this.damageEnemy(other, 14 * dt, false, 'honk_ray', 0, 0);
          }
        }
      }

      const distToTarget = Phaser.Math.Distance.Between(e.x, e.y, tx, ty);
      const angToTarget = Math.atan2(ty - e.y, tx - e.x);

      // Species-specific intelligent behaviors
      if (e.isBoss && e.bossDef) {
        this.updateBossAI(e, angToTarget, distToTarget, delta, dt);
      } else if (e.fearTimer > 0) {
        e.vx = -Math.cos(angToTarget) * e.speed * 1.25;
        e.vy = -Math.sin(angToTarget) * e.speed * 1.25;
      } else if (e.species === 'owl' || e.species === 'hawk') {
        if (!e.diving && e.attackTimer <= 0 && distToTarget < 340) {
          e.diving = true;
          e.targetX = this.playerX;
          e.targetY = this.playerY;
          e.attackTimer = 2600;
          e.stateTimer = 750;
          SoundEngine.playWarning();
          e.warningCircle = this.add.circle(e.targetX, e.targetY, 44, 0xef4444, 0.28).setStrokeStyle(3, 0xef4444).setDepth(5);
        }
        if (e.diving) {
          if (e.stateTimer <= 0) {
            e.x = e.targetX;
            e.y = e.targetY;
            e.diving = false;
            e.warningCircle?.destroy();
            e.warningCircle = undefined;
            if (Phaser.Math.Distance.Between(e.x, e.y, this.playerX, this.playerY) < 48 && this.invulnTimer <= 0) {
              this.damagePlayer(e.damage);
            }
          }
        } else {
          e.vx = Math.cos(angToTarget) * e.speed;
          e.vy = Math.sin(angToTarget) * e.speed;
        }
      } else if (e.species === 'fox' || e.species === 'bobcat') {
        const dash = e.attackTimer < 550 && distToTarget < 280 ? 2.15 : 1;
        if (e.attackTimer <= 0) e.attackTimer = 2200;
        e.vx = Math.cos(angToTarget) * e.speed * dash;
        e.vy = Math.sin(angToTarget) * e.speed * dash;
      } else if (e.species === 'coyote') {
        // Pack flanking strafe
        const flankAng = angToTarget + (e.id % 2 === 0 ? 0.52 : -0.52);
        e.vx = Math.cos(flankAng) * e.speed;
        e.vy = Math.sin(flankAng) * e.speed;
      } else if (e.species === 'weasel') {
        // Erratic bullet dodger!
        const dodgeWave = Math.sin(time * 0.008 + e.id) * 0.9;
        e.vx = Math.cos(angToTarget + dodgeWave) * e.speed;
        e.vy = Math.sin(angToTarget + dodgeWave) * e.speed;
      } else if (e.species === 'snake') {
        // Spit poison at medium range
        if (distToTarget < 340 && e.attackTimer <= 0) {
          e.attackTimer = 2100;
          this.spawnEnemyBullet(e.x, e.y, angToTarget, 310, e.damage, true);
        }
        const moveMult = distToTarget < 170 ? -0.4 : 1;
        e.vx = Math.cos(angToTarget) * e.speed * moveMult;
        e.vy = Math.sin(angToTarget) * e.speed * moveMult;
      } else if (e.species === 'raccoon' || e.species === 'raccoon_armored') {
        // Raccoons steal nearby ammo pickups and throw garbage!
        const ammoDrop = this.pickups.find((p) => p.active && p.kind === 'ammo' && Phaser.Math.Distance.Between(e.x, e.y, p.x, p.y) < 160);
        if (ammoDrop) {
          const a = Math.atan2(ammoDrop.y - e.y, ammoDrop.x - e.x);
          e.vx = Math.cos(a) * e.speed * 1.2;
          e.vy = Math.sin(a) * e.speed * 1.2;
          if (Phaser.Math.Distance.Between(e.x, e.y, ammoDrop.x, ammoDrop.y) < 20) {
            ammoDrop.active = false;
            ammoDrop.sprite.setVisible(false);
            this.spawnComicWord(e.x, e.y - 26, 'STOLEN!', '#fb923c');
          }
        } else {
          e.vx = Math.cos(angToTarget) * e.speed;
          e.vy = Math.sin(angToTarget) * e.speed;
          if (distToTarget < 360 && e.attackTimer <= 0) {
            e.attackTimer = 2500;
            this.spawnEnemyBullet(e.x, e.y, angToTarget, 280, e.damage * 0.85, false);
          }
        }
      } else {
        e.vx = Math.cos(angToTarget) * e.speed;
        e.vy = Math.sin(angToTarget) * e.speed;
      }

      // Parabolic jump arc update for leaping bosses
      if (e.jumpTimer && e.jumpTimer > 0 && e.jumpDuration) {
        e.jumpTimer -= delta;
        const progress = Phaser.Math.Clamp(1 - e.jumpTimer / e.jumpDuration, 0, 1);
        e.jumpHeight = Math.sin(progress * Math.PI) * (e.jumpMaxHeight || 52);
        if (e.jumpEndX !== undefined && e.jumpEndY !== undefined && e.jumpStartX !== undefined && e.jumpStartY !== undefined) {
          e.x = Phaser.Math.Linear(e.jumpStartX, e.jumpEndX, progress);
          e.y = Phaser.Math.Linear(e.jumpStartY, e.jumpEndY, progress);
        }
        if (e.jumpTimer <= 0) {
          e.jumpHeight = 0;
          e.jumpEndX = undefined;
          e.jumpEndY = undefined;
          e.jumpStartX = undefined;
          e.jumpStartY = undefined;
        }
      } else {
        e.jumpHeight = 0;
        e.x = Phaser.Math.Clamp(e.x + e.vx * dt, 40, WORLD_SIZE - 40);
        e.y = Phaser.Math.Clamp(e.y + e.vy * dt, 40, WORLD_SIZE - 40);
      }

      // Visual update
      if (e.bossRig) {
        e.sprite.setVisible(false);
        updateFeaturedBossRig(e.bossRig, {
          x: e.x,
          y: e.y,
          vx: e.vx,
          vy: e.vy,
          playerX: this.playerX,
          playerY: this.playerY,
          pose: e.pose || 'walk',
          actionState: e.actionState || 'idle',
          phase: e.phase,
          isSwallowing: this.swallowedByBossId === e.id,
          jumpHeight: e.jumpHeight || 0,
          timeSec: this.elapsedSec,
          dt,
        });
      } else {
        const frame = Math.floor(time / 200) % 2;
        let key = e.isBoss && e.bossDef ? `boss_${e.bossDef.style}_${frame}` : `enemy_${e.species}_${frame}`;
        if (e.isBoss && e.bossDef && e.pose && e.pose !== 'walk') {
          const poseKey = `boss_${e.bossDef.style}_${e.pose}`;
          if (this.textures.exists(poseKey)) key = poseKey;
        }
        if (this.textures.exists(key) && e.sprite.texture.key !== key) e.sprite.setTexture(key);

        e.sprite.setPosition(e.x, e.y).setDepth(e.y);
        if (miniEvent && !e.isBoss) e.sprite.setScale(0.55);
        else if (!e.isBoss && e.variant === 'normal') e.sprite.setScale(1);
        else if (e.isBoss && this.swallowedByBossId === e.id) {
          const chewScale = 1.08 + Math.sin(time * 0.03) * 0.08;
          e.sprite.setScale(chewScale);
        } else if (e.isBoss) {
          e.sprite.setScale(1);
        }
        e.sprite.flipX = e.vx < -8;
      }

      e.hpBarBg.setPosition(e.x, e.y - (e.isBoss ? 68 : 34));
      e.hpBarFill.setPosition(e.x, e.y - (e.isBoss ? 68 : 34));
      e.hpBarFill.width = Math.max(2, (e.hp / e.maxHp) * (e.isBoss ? 68 : 32));

      // Contact damage (disabled while boss is stunned or holding Pete inside mouth)
      if (distToTarget < e.radius + 18 && !(e.stunTimer && e.stunTimer > 0) && this.swallowedByBossId !== e.id) {
        if (this.cfg.mode === 'protect_nest' && this.nestPos && Phaser.Math.Distance.Between(e.x, e.y, this.nestPos.x, this.nestPos.y) < e.radius + 34) {
          this.nestHp -= e.damage * dt * 1.4;
          if (this.nestHp <= 0) this.finishRun(false);
        } else if (this.invulnTimer <= 0 && Phaser.Math.Distance.Between(e.x, e.y, this.playerX, this.playerY) < e.radius + 18) {
          this.damagePlayer(e.damage);
          this.invulnTimer = 520;
        }
      }
    }
  }

  private updateBossAI(e: EnemyObj, angToPlayer: number, dist: number, delta: number, dt: number): void {
    const b = e.bossDef!;
    const hpRatio = e.hp / e.maxHp;

    if (e.stunTimer && e.stunTimer > 0) {
      e.vx = 0;
      e.vy = 0;
      e.pose = 'stunned';
      e.vortexGfx?.clear();
      return;
    }

    // Check custom boss styles first!
    if (b.style === 'the_legend') {
      const wasPhase = e.phase;
      e.phase = hpRatio < 0.45 ? 2 : 1;
      if (e.phase === 2 && wasPhase === 1) {
        this.spawnComicWord(e.x, e.y - 72, 'RAGE MODE!! QUACKED!!', '#ef4444');
        SoundEngine.playBossIntro();
      }
      const spdMult = e.phase === 2 ? 1.42 : 1;

      if (e.actionState === 'uppercut_windup') {
        e.vx = 0;
        e.vy = 0;
        e.actionTimer = (e.actionTimer || 0) - delta;
        if ((e.actionTimer || 0) <= 0) {
          e.actionState = 'uppercut_charge';
          e.actionTimer = 460;
          e.pose = 'attack';
          e.poseTimer = 500;
          SoundEngine.playWarning();
          this.spawnComicWord(e.x, e.y - 62, 'UPPERCUT!!', '#facc15');
        }
        return;
      }

      if (e.actionState === 'uppercut_charge') {
        const dashSpd = e.speed * 3.4 * spdMult;
        e.vx = Math.cos(e.targetX) * dashSpd;
        e.vy = Math.sin(e.targetX) * dashSpd;
        e.actionTimer = (e.actionTimer || 0) - delta;
        if (e.x < 75 || e.x > WORLD_SIZE - 75 || e.y < 75 || e.y > WORLD_SIZE - 75) {
          e.actionState = 'idle';
          e.stunTimer = 1100;
          e.pose = 'stunned';
          this.spawnComicWord(e.x, e.y - 64, 'BONK! DIZZY!', '#facc15');
          return;
        }
        if ((e.actionTimer || 0) <= 0) {
          e.actionState = 'idle';
        }
        return;
      }

      e.vx = Math.cos(angToPlayer) * e.speed * spdMult;
      e.vy = Math.sin(angToPlayer) * e.speed * spdMult;

      if (e.attackTimer <= 0) {
        e.attackTimer = e.phase === 2 ? 1250 : 1800;
        const pick = Math.floor(Math.random() * 4);
        if (pick === 0) {
          // Rapid boxing glove combo
          e.pose = 'attack';
          e.poseTimer = 420;
          for (let i = -1; i <= 1; i++) {
            this.spawnEnemyBullet(e.x, e.y, angToPlayer + i * 0.16, 420, e.damage * 0.72, false, 'proj_glove', 0, 'boss_spin');
          }
          this.spawnComicWord(e.x, e.y - 58, 'ONE-TWO JAB!', '#ef4444');
        } else if (pick === 1) {
          // Ground punch leap + expanding shockwave ring
          e.pose = 'special';
          e.poseTimer = 500;
          e.jumpTimer = 360;
          e.jumpDuration = 360;
          e.jumpMaxHeight = 46;
          const ring = this.add.circle(e.x, e.y, 28, 0xef4444, 0.2).setStrokeStyle(6, 0xfacc15).setDepth(8);
          this.tweens.add({
            targets: ring,
            radius: 250,
            alpha: 0,
            duration: 540,
            onUpdate: () => {
              if (this.invulnTimer <= 0) {
                const pd = Phaser.Math.Distance.Between(ring.x, ring.y, this.playerX, this.playerY);
                if (Math.abs(pd - ring.radius) < 26) {
                  this.damagePlayer(e.damage * 0.85);
                }
              }
            },
            onComplete: () => ring.destroy(),
          });
          SoundEngine.playExplosion(false);
          this.spawnComicWord(e.x, e.y - 62, 'RING SLAM!!', '#facc15');
        } else if (pick === 2) {
          // Gold LEGEND necklace spin barrage
          e.pose = 'special';
          e.poseTimer = 580;
          e.actionState = 'necklace_spin';
          const count = e.phase === 2 ? 12 : 8;
          for (let i = 0; i < count; i++) {
            this.spawnEnemyBullet(e.x, e.y, (i / count) * Math.PI * 2 + angToPlayer, 340, e.damage * 0.68, false, 'pickup_coin', 0, 'boss_spin');
          }
          this.spawnComicWord(e.x, e.y - 62, 'LEGEND SPIN!', '#facc15');
        } else if (dist < 520) {
          // Charging Uppercut with warning arrow line
          e.actionState = 'uppercut_windup';
          e.actionTimer = 480;
          e.targetX = angToPlayer;
          const warn = this.add.graphics().setDepth(5);
          warn.lineStyle(18, 0xef4444, 0.36);
          warn.lineBetween(e.x, e.y, e.x + Math.cos(angToPlayer) * 420, e.y + Math.sin(angToPlayer) * 420);
          this.time.delayedCall(480, () => warn.destroy());
        }
      }
      return;
    }

    if (b.style === 'diane') {
      e.phase = hpRatio < 0.45 ? 2 : 1;
      const spdMult = e.phase === 2 ? 1.28 : 1;
      e.vx = Math.cos(angToPlayer) * e.speed * spdMult;
      e.vy = Math.sin(angToPlayer) * e.speed * spdMult;

      if (e.attackTimer <= 0) {
        e.attackTimer = e.phase === 2 ? 1350 : 1850;
        const pick = Math.floor(Math.random() * 5);
        if (pick === 0) {
          // Bouncing 50%-OFF coupon fan
          e.pose = 'attack';
          e.poseTimer = 420;
          const count = e.phase === 2 ? 7 : 5;
          for (let i = 0; i < count; i++) {
            const a = angToPlayer + (i - Math.floor(count / 2)) * 0.22;
            this.spawnEnemyBullet(e.x, e.y, a, 360, e.damage * 0.65, false, 'proj_coupon', 2, 'boss_spin');
          }
          this.spawnComicWord(e.x, e.y - 62, '50% OFF!!', '#06b6d4');
        } else if (pick === 1) {
          // Runaway shopping cart rush down yellow lane
          e.pose = 'attack';
          e.poseTimer = 400;
          e.jumpTimer = 260;
          e.jumpDuration = 260;
          e.jumpMaxHeight = 28;
          const laneAng = angToPlayer;
          const warn = this.add.graphics().setDepth(5);
          warn.lineStyle(26, 0xfacc15, 0.35);
          warn.lineBetween(e.x, e.y, e.x + Math.cos(laneAng) * 560, e.y + Math.sin(laneAng) * 560);
          this.spawnComicWord(e.x, e.y - 62, 'CART INCOMING!', '#facc15');
          this.time.delayedCall(460, () => {
            warn.destroy();
            if (!e.active) return;
            this.spawnEnemyBullet(e.x, e.y, laneAng, 520, e.damage * 0.95, false, 'prop_shopping_cart', 1);
          });
        } else if (pick === 2) {
          // Slippery soap puddle drop
          e.pose = 'special';
          e.poseTimer = 400;
          const gx = Phaser.Math.Clamp(this.playerX + Phaser.Math.Between(-90, 90), 120, WORLD_SIZE - 120);
          const gy = Phaser.Math.Clamp(this.playerY + Phaser.Math.Between(-90, 90), 120, WORLD_SIZE - 120);
          const pud = this.add.ellipse(gx, gy, 110, 74, 0x67e8f9, 0.65).setStrokeStyle(3, 0x0891b2).setDepth(3);
          this.soapPuddles.push({ x: gx, y: gy, r: 55, gfx: pud, life: 9500 });
          this.spawnComicWord(e.x, e.y - 62, 'CLEANUP AISLE 7!', '#67e8f9');
        } else if (pick === 3) {
          // Rotating red barcode scanner beam sweep
          e.pose = 'special';
          e.poseTimer = 950;
          e.actionState = 'scanner_laser';
          let sweepAng = angToPlayer - 0.85;
          const beam = this.add.graphics().setDepth(1790);
          this.spawnComicWord(e.x, e.y - 62, 'PRICE CHECK!!', '#ef4444');
          const ev = this.time.addEvent({
            delay: 35,
            repeat: 24,
            callback: () => {
              if (!e.active) {
                beam.destroy();
                ev.destroy();
                return;
              }
              sweepAng += 0.07;
              const bx2 = e.x + Math.cos(sweepAng) * 460;
              const by2 = e.y + Math.sin(sweepAng) * 460;
              beam.clear();
              beam.lineStyle(10, 0xef4444, 0.85);
              beam.lineBetween(e.x, e.y, bx2, by2);
              const line = new Phaser.Geom.Line(e.x, e.y, bx2, by2);
              if (this.invulnTimer <= 0 && Phaser.Geom.Intersects.LineToCircle(line, new Phaser.Geom.Circle(this.playerX, this.playerY, 20))) {
                this.damagePlayer(e.damage * 0.72);
              }
            },
          });
          this.time.delayedCall(920, () => beam.destroy());
        } else {
          // Receipt barrage + raccoon stocker minion
          for (let i = 0; i < 6; i++) {
            this.spawnEnemyBullet(e.x, e.y, angToPlayer + (i - 2.5) * 0.14, 340, e.damage * 0.6, false, 'proj_enemy');
          }
          if (this.enemies.filter((o) => o.active && !o.isBoss).length < 10) {
            this.spawnEnemy('raccoon', e.x + 50, e.y + 35);
          }
        }
      }
      return;
    }

    if (b.style === 'throat_goat_josh') {
      e.phase = hpRatio < 0.45 ? 2 : 1;
      const spdMult = e.phase === 2 ? 1.28 : 1;

      if (!e.vortexGfx) {
        e.vortexGfx = this.add.graphics().setDepth(12);
      }

      // 1. MEGA GULP WINDUP (telegraphs cone toward Pete)
      if (e.actionState === 'gulp_windup') {
        e.vx = 0;
        e.vy = 0;
        e.pose = 'attack';
        e.actionTimer = (e.actionTimer || 0) - delta;
        e.targetX = Phaser.Math.Angle.RotateTo(e.targetX || angToPlayer, angToPlayer, 1.4 * dt);
        e.vortexGfx.clear();
        e.vortexGfx.fillStyle(0xf472b6, 0.22);
        e.vortexGfx.slice(e.x, e.y, 440, e.targetX - 0.42, e.targetX + 0.42, false);
        e.vortexGfx.fillPath();
        e.vortexGfx.lineStyle(3, 0xec4899, 0.85);
        e.vortexGfx.strokeCircle(e.x, e.y, 70 + Math.sin(this.elapsedSec * 16) * 8);
        if ((e.actionTimer || 0) <= 0) {
          e.actionState = 'gulp_suck';
          e.actionTimer = 2250;
          e.pose = 'special'; // Giant wide-open mouth!
          SoundEngine.playBossIntro();
          this.spawnComicWord(e.x, e.y - 72, 'THE MEGA GULP!!', '#ec4899');
        }
        return;
      }

      // 2. MEGA GULP ACTIVE SUCTION (pulls bullets & Pete straight into his mouth!)
      if (e.actionState === 'gulp_suck') {
        e.vx = Math.cos(angToPlayer) * 45;
        e.vy = Math.sin(angToPlayer) * 45;
        e.pose = 'special';
        e.actionTimer = (e.actionTimer || 0) - delta;
        e.swirlAngle = (e.swirlAngle || 0) + 7 * dt;
        e.targetX = Phaser.Math.Angle.RotateTo(e.targetX || angToPlayer, angToPlayer, 1.2 * dt);

        const vg = e.vortexGfx;
        vg.clear();
        // Pulsing vacuum rings rushing inward into Josh's mouth
        vg.fillStyle(0xec4899, 0.24);
        vg.slice(e.x, e.y, 490, e.targetX - 0.55, e.targetX + 0.55, false);
        vg.fillPath();
        for (let r = 0; r < 4; r++) {
          const prog = ((this.elapsedSec * 1.9 + r * 0.25) % 1);
          const ringR = 440 * (1 - prog) + 25;
          vg.lineStyle(4, r % 2 === 0 ? 0xf472b6 : 0xc084fc, 0.72 * prog);
          vg.beginPath();
          vg.arc(e.x, e.y, ringR, e.targetX - 0.52, e.targetX + 0.52);
          vg.strokePath();
        }
        if ((e.actionTimer || 0) <= 0) {
          e.actionState = 'idle';
          e.pose = 'walk';
          vg.clear();
        }
        return;
      }

      // 3. GOAT RAMPAGE CHARGE (wall slam stuns him!)
      if (e.actionState === 'rampage_windup') {
        e.vx = 0;
        e.vy = 0;
        e.actionTimer = (e.actionTimer || 0) - delta;
        if ((e.actionTimer || 0) <= 0) {
          e.actionState = 'rampage_charge';
          e.actionTimer = 620;
          e.pose = 'attack';
          e.poseTimer = 650;
          SoundEngine.playWarning();
          this.spawnComicWord(e.x, e.y - 68, 'GOAT RAMPAGE!!', '#ef4444');
        }
        return;
      }

      if (e.actionState === 'rampage_charge') {
        const dashSpd = e.speed * 3.15 * spdMult;
        e.vx = Math.cos(e.targetX) * dashSpd;
        e.vy = Math.sin(e.targetX) * dashSpd;
        e.actionTimer = (e.actionTimer || 0) - delta;
        if (e.x < 78 || e.x > WORLD_SIZE - 78 || e.y < 78 || e.y > WORLD_SIZE - 78) {
          e.actionState = 'idle';
          e.stunTimer = 1500;
          e.pose = 'stunned';
          this.spawnComicWord(e.x, e.y - 72, 'BONK!! STUNNED!!', '#facc15');
          SoundEngine.playExplosion(false);
          return;
        }
        if ((e.actionTimer || 0) <= 0) {
          e.actionState = 'idle';
        }
        return;
      }

      e.vortexGfx.clear();
      e.vx = Math.cos(angToPlayer) * e.speed * spdMult;
      e.vy = Math.sin(angToPlayer) * e.speed * spdMult;

      if (e.attackTimer <= 0) {
        e.attackTimer = e.phase === 2 ? 1400 : 1950;
        const pick = Math.floor(Math.random() * 4);
        if (pick === 0) {
          // SIGNATURE SPECIAL: Mega Gulp mouth vacuum!
          e.actionState = 'gulp_windup';
          e.actionTimer = 620;
          e.targetX = angToPlayer;
          SoundEngine.playWarning();
          this.spawnComicWord(e.x, e.y - 68, '*INHALES DEEPLY!*', '#f472b6');
        } else if (pick === 1) {
          // Smoothie Tsunami fan + Springy Goat Jump!
          e.pose = 'attack';
          e.poseTimer = 460;
          e.jumpTimer = 400;
          e.jumpDuration = 400;
          e.jumpMaxHeight = 52;
          const cnt = e.phase === 2 ? 11 : 7;
          for (let i = 0; i < cnt; i++) {
            const a = angToPlayer + (i - Math.floor(cnt / 2)) * 0.16;
            const tex = i % 2 === 0 ? 'proj_smoothie' : 'proj_tomato';
            this.spawnEnemyBullet(e.x, e.y, a, 350, e.damage * 0.7, false, tex, i % 2 === 1 ? 1 : 0, 'boss_spin');
          }
          this.spawnComicWord(e.x, e.y - 66, 'SMOOTHIE TSUNAMI!', '#ec4899');
        } else if (pick === 2) {
          // Ultimate Brain Freeze rings + Goat Bound
          e.pose = 'special';
          e.poseTimer = 520;
          e.jumpTimer = 460;
          e.jumpDuration = 460;
          e.jumpMaxHeight = 64;
          this.spawnComicWord(e.x, e.y - 66, 'BRAIN FREEZE!!', '#38bdf8');
          for (let k = 0; k < 3; k++) {
            const fx = Phaser.Math.Clamp(this.playerX + Phaser.Math.Between(-130, 130), 80, WORLD_SIZE - 80);
            const fy = Phaser.Math.Clamp(this.playerY + Phaser.Math.Between(-130, 130), 80, WORLD_SIZE - 80);
            const warnC = this.add.circle(fx, fy, 74, 0x38bdf8, 0.25).setStrokeStyle(4, 0x0ea5e9).setDepth(6);
            this.time.delayedCall(680, () => {
              warnC.destroy();
              const burst = this.add.circle(fx, fy, 76, 0x7dd3fc, 0.55).setDepth(1700);
              this.tweens.add({ targets: burst, scale: 1.25, alpha: 0, duration: 240, onComplete: () => burst.destroy() });
              if (Phaser.Math.Distance.Between(fx, fy, this.playerX, this.playerY) < 76) {
                this.chillSlowTimer = 2200;
                if (this.invulnTimer <= 0) this.damagePlayer(e.damage * 0.78);
              }
            });
          }
        } else {
          // GOAT Rampage charge
          e.actionState = 'rampage_windup';
          e.actionTimer = 500;
          e.targetX = angToPlayer;
          const warn = this.add.graphics().setDepth(5);
          warn.lineStyle(22, 0xec4899, 0.35);
          warn.lineBetween(e.x, e.y, e.x + Math.cos(angToPlayer) * 520, e.y + Math.sin(angToPlayer) * 520);
          this.time.delayedCall(500, () => warn.destroy());
        }
      }
      return;
    }

    if (b.style === 'sandwich_supreme') {
      const oldPhase = e.phase;
      e.phase = hpRatio < 0.35 ? 3 : hpRatio < 0.68 ? 2 : 1;
      if (e.phase > oldPhase) {
        this.spawnComicWord(e.x, e.y - 74, `PHASE ${e.phase}: EXTRA LAYERS!!`, '#f59e0b');
        SoundEngine.playBossIntro();
      }
      const spdMult = e.phase === 3 ? 1.38 : e.phase === 2 ? 1.18 : 1;
      e.vx = Math.cos(angToPlayer) * e.speed * spdMult;
      e.vy = Math.sin(angToPlayer) * e.speed * spdMult;

      // Phase 3 orbiting ingredient shields!
      if (e.phase === 3) {
        if (!this.bossShieldGfx) {
          this.bossShieldGfx = this.add.graphics().setDepth(1750);
        }
        e.swirlAngle = (e.swirlAngle || 0) + 2.6 * dt;
        const sg = this.bossShieldGfx;
        sg.clear();
        const cols = [0xd97706, 0xfacc15, 0xef4444, 0x22c55e];
        for (let s = 0; s < 4; s++) {
          const sa = e.swirlAngle + (s * Math.PI) / 2;
          const sx = e.x + Math.cos(sa) * 92;
          const sy = e.y + Math.sin(sa) * 92;
          sg.fillStyle(cols[s], 1);
          sg.fillCircle(sx, sy, 15);
          sg.lineStyle(3, 0x1a1109, 1);
          sg.strokeCircle(sx, sy, 15);
        }
      }

      if (e.attackTimer <= 0) {
        e.attackTimer = e.phase === 3 ? 1150 : e.phase === 2 ? 1450 : 1850;
        const pick = Math.floor(Math.random() * 5);
        if (pick === 0) {
          // Boomerang toasted bread
          e.pose = 'attack';
          e.poseTimer = 440;
          for (let i = -1; i <= 1; i++) {
            this.spawnEnemyBullet(e.x, e.y, angToPlayer + i * 0.35, 340, e.damage * 0.72, false, 'proj_bread', 0, 'boss_boomerang');
          }
          this.spawnComicWord(e.x, e.y - 68, 'BOOMERANG BREAD!', '#f59e0b');
        } else if (pick === 1) {
          // Giant falling cheddar cheese shadows
          e.pose = 'special';
          e.poseTimer = 500;
          this.spawnComicWord(e.x, e.y - 68, 'CHEDDAR METEORS!', '#facc15');
          for (let k = 0; k < (e.phase === 3 ? 4 : 3); k++) {
            const tx = Phaser.Math.Clamp(this.playerX + Phaser.Math.Between(-150, 150), 80, WORLD_SIZE - 80);
            const ty = Phaser.Math.Clamp(this.playerY + Phaser.Math.Between(-150, 150), 80, WORLD_SIZE - 80);
            const shadow = this.add.ellipse(tx, ty, 84, 52, 0x1a1109, 0.35).setDepth(5);
            this.time.delayedCall(740, () => {
              shadow.destroy();
              const slam = this.add.sprite(tx, ty, 'proj_cheese').setScale(2.6).setDepth(1720);
              this.tweens.add({ targets: slam, scale: 2.0, alpha: 0, duration: 360, onComplete: () => slam.destroy() });
              SoundEngine.playExplosion(false);
              if (this.invulnTimer <= 0 && Phaser.Math.Distance.Between(tx, ty, this.playerX, this.playerY) < 60) {
                this.damagePlayer(e.damage * 0.9);
              }
            });
          }
        } else if (pick === 2) {
          // Bouncing tomatoes + mustard/ketchup stream
          e.pose = 'attack';
          e.poseTimer = 440;
          for (let i = 0; i < 6; i++) {
            this.spawnEnemyBullet(e.x, e.y, angToPlayer + (i - 2.5) * 0.25, 360, e.damage * 0.68, false, 'proj_tomato', 2, 'boss_spin');
          }
          this.spawnComicWord(e.x, e.y - 68, 'KETCHUP & TOMATOES!', '#ef4444');
        } else if (pick === 3) {
          // Giant Sandwich Slam Leap (true airborne parabolic leap with separating sandwich layers!)
          e.pose = 'special';
          e.poseTimer = 600;
          const lx = Phaser.Math.Clamp(this.playerX, 90, WORLD_SIZE - 90);
          const ly = Phaser.Math.Clamp(this.playerY, 90, WORLD_SIZE - 90);
          e.jumpStartX = e.x;
          e.jumpStartY = e.y;
          e.jumpEndX = lx;
          e.jumpEndY = ly;
          e.jumpTimer = 580;
          e.jumpDuration = 580;
          e.jumpMaxHeight = 128;
          const warn = this.add.circle(lx, ly, 96, 0xf59e0b, 0.26).setStrokeStyle(4, 0xdc2626).setDepth(6);
          this.time.delayedCall(580, () => {
            warn.destroy();
            if (!e.active) return;
            e.x = lx;
            e.y = ly;
            this.createExplosion(lx, ly, 120, 0, false);
            if (this.invulnTimer <= 0 && Phaser.Math.Distance.Between(lx, ly, this.playerX, this.playerY) < 105) {
              this.damagePlayer(e.damage);
            }
          });
        } else {
          // Mini Slider minions + mustard ring
          const count = e.phase === 3 ? 12 : 8;
          for (let i = 0; i < count; i++) {
            this.spawnEnemyBullet(e.x, e.y, (i / count) * Math.PI * 2, 300, e.damage * 0.65, true);
          }
          if (this.enemies.filter((o) => o.active && !o.isBoss).length < 10) {
            const m = this.spawnEnemy('turtle', e.x + 55, e.y);
            m.sprite.setTint(0xf59e0b);
          }
        }
      }
      return;
    }

    // Classic pond bosses
    const hpRatioDefault = e.hp / e.maxHp;
    e.phase = hpRatioDefault < 0.45 ? 2 : 1;
    const speedMult = e.phase === 2 ? 1.32 : 1;

    e.vx = Math.cos(angToPlayer) * e.speed * speedMult;
    e.vy = Math.sin(angToPlayer) * e.speed * speedMult;

    if (e.attackTimer <= 0) {
      e.attackTimer = e.phase === 2 ? 1450 : 2100;
      const pattern = Math.floor(Math.random() * 3);
      if (pattern === 0) {
        const count = e.phase === 2 ? 14 : 9;
        for (let i = 0; i < count; i++) {
          this.spawnEnemyBullet(e.x, e.y, (i / count) * Math.PI * 2 + angToPlayer, 310, e.damage * 0.8);
        }
        this.spawnComicWord(e.x, e.y - 54, 'TAKE THIS!', '#ef4444');
      } else if (pattern === 1 && dist < 480) {
        e.x += Math.cos(angToPlayer) * 95 * dt * 10;
        e.y += Math.sin(angToPlayer) * 95 * dt * 10;
        SoundEngine.playWarning();
      } else {
        this.spawnEnemy(this.mapDef.enemies[0], e.x + 50, e.y + 30);
        this.spawnEnemy(this.mapDef.enemies[0], e.x - 50, e.y - 30);
      }
    }
    void delta;
  }

  private damageEnemy(e: EnemyObj, amount: number, isCrit: boolean, weaponId: string, kx: number, ky: number): void {
    if (!e.active) return;
    if (e.species === 'turtle' && !isCrit && amount < 25) {
      amount *= 0.65;
    }
    e.hp -= amount;
    e.x = Phaser.Math.Clamp(e.x + kx * 0.25, 40, WORLD_SIZE - 40);
    e.y = Phaser.Math.Clamp(e.y + ky * 0.25, 40, WORLD_SIZE - 40);

    if (amount > this.maxDamage) this.maxDamage = Math.round(amount);

    if (e.bossRig) {
      triggerBossRigFlash(e.bossRig);
    } else {
      e.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(65, () => {
        if (!e.active || !e.sprite.active) return;
        e.sprite.setTintMode(Phaser.TintModes.MULTIPLY);
        if (e.variant === 'mutated') e.sprite.setTint(0xc084fc);
        else if (e.variant === 'explosive') e.sprite.setTint(0xf97316);
        else if (e.variant === 'elite') e.sprite.setTint(0xfacc15);
        else if (e.variant === 'armored') e.sprite.setTint(0x94a3b8);
        else e.sprite.clearTint();
      });
    }

    if (isCrit && amount > 45) {
      this.spawnComicWord(e.x, e.y - 30, `${Math.round(amount)}!`, '#facc15');
    }

    if (e.hp <= 0) {
      this.killEnemy(e, weaponId);
    }
  }

  private playFeaturedBossDefeat(e: EnemyObj, onDone: () => void): void {
    const style = e.bossDef?.style;
    this.bossDying = true;
    // Clear hostile bullets during celebration
    this.bullets.forEach((b) => {
      if (!b.fromPlayer) {
        b.active = false;
        b.sprite.setVisible(false);
      }
    });

    // Transfer ownership of the layered photographic rig so killEnemy keeps it alive for the finale!
    const rig = e.bossRig;
    e.bossRig = undefined;
    const targetObj: Phaser.GameObjects.Container | Phaser.GameObjects.Sprite = rig
      ? rig.container.setDepth(e.y + 50)
      : this.add.sprite(e.x, e.y, this.textures.exists(`boss_${style}_defeat`) ? `boss_${style}_defeat` : `boss_${style}_0`).setDepth(e.y + 50);

    if (rig) {
      rig.stunStars.setVisible(true);
      rig.gulpGfx?.clear();
      rig.flashTargets.forEach((img) => img.setTintMode(Phaser.TintModes.MULTIPLY).clearTint());
      rig.face.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    }

    if (style === 'the_legend') {
      // Spins dizzy and splashes into inflatable kiddie pool with his real grinning face!
      const poolX = Phaser.Math.Clamp(e.x + 120, 120, WORLD_SIZE - 120);
      const poolY = Phaser.Math.Clamp(e.y + 40, 120, WORLD_SIZE - 120);
      const pool = this.add.ellipse(poolX, poolY, 156, 104, 0x38bdf8, 0.92).setStrokeStyle(5, 0x1a1109).setDepth(e.y + 20);
      this.spawnComicWord(e.x, e.y - 76, 'DIZZY!! QUACKED!!', '#facc15');
      this.tweens.add({
        targets: targetObj,
        x: poolX,
        y: poolY - 12,
        angle: 720,
        scale: 0.84,
        duration: 950,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.spawnComicWord(poolX, poolY - 48, 'SPLASH!!', '#38bdf8');
          SoundEngine.playPickup();
          this.time.delayedCall(650, () => {
            targetObj.destroy();
            pool.destroy();
            onDone();
          });
        },
      });
      return;
    }

    if (style === 'diane') {
      this.spawnComicWord(e.x, e.y - 84, 'REGISTER CLOSED!!', '#06b6d4');
      for (let i = 0; i < 18; i++) {
        const coup = this.add.sprite(e.x, e.y, 'proj_coupon').setDepth(1900);
        this.tweens.add({
          targets: coup,
          x: e.x + Phaser.Math.Between(-240, 240),
          y: e.y + Phaser.Math.Between(-200, 200),
          angle: Phaser.Math.Between(-360, 360),
          alpha: 0,
          duration: 1100,
          onComplete: () => coup.destroy(),
        });
      }
      this.tweens.add({
        targets: targetObj,
        alpha: 0,
        angle: 360,
        scale: 0.65,
        duration: 1150,
        onComplete: () => {
          targetObj.destroy();
          onDone();
        },
      });
      return;
    }

    if (style === 'throat_goat_josh') {
      this.spawnComicWord(e.x, e.y - 84, 'GOAT DOWN!!', '#ec4899');
      const cup = this.add.rectangle(e.x + 95, e.y + 24, 72, 88, 0xf472b6).setStrokeStyle(4, 0x1a1109).setDepth(e.y + 10);
      this.tweens.add({
        targets: targetObj,
        x: e.x + 95,
        y: e.y + 4,
        angle: -90,
        scale: 0.7,
        duration: 950,
        onComplete: () => {
          this.spawnComicWord(e.x + 95, e.y - 54, '*BLENDED!*', '#facc15');
          this.time.delayedCall(600, () => {
            targetObj.destroy();
            cup.destroy();
            onDone();
          });
        },
      });
      return;
    }

    // Sandwich Supreme's sandwich layers explode outward while his serious suited face tumbles!
    this.spawnComicWord(e.x, e.y - 84, 'ORDER CANCELLED!!', '#f59e0b');
    if (rig) {
      ['breadHat', 'lettuce', 'tomato', 'meat', 'cheese', 'bottomBread'].forEach((key, idx) => {
        const part = rig.parts[key];
        if (!part) return;
        this.tweens.add({
          targets: part,
          x: part.x + Math.cos(idx * 1.1) * 180,
          y: part.y + Math.sin(idx * 1.1) * 140 - 70,
          angle: idx % 2 === 0 ? 320 : -320,
          alpha: 0,
          duration: 1050,
        });
      });
    }
    ['proj_bread', 'proj_cheese', 'proj_tomato', 'prop_duckling'].forEach((tex, idx) => {
      for (let k = 0; k < 3; k++) {
        const piece = this.add.sprite(e.x, e.y, tex).setDepth(1900);
        this.tweens.add({
          targets: piece,
          x: e.x + Math.cos(idx + k) * 200,
          y: e.y + Math.sin(idx + k) * 180 - 60,
          angle: 360,
          alpha: 0,
          duration: 1150,
          onComplete: () => piece.destroy(),
        });
      }
    });
    this.tweens.add({
      targets: this.playerSprite,
      y: this.playerY - 34,
      yoyo: true,
      repeat: 2,
      duration: 210,
    });
    this.tweens.add({
      targets: targetObj,
      scale: 0.35,
      alpha: 0,
      duration: 1150,
      onComplete: () => {
        targetObj.destroy();
        onDone();
      },
    });
  }

  private killEnemy(e: EnemyObj, weaponId: string): void {
    e.active = false;
    e.warningCircle?.destroy();
    e.vortexGfx?.destroy();
    const hasOtherBossOnDeath = e.isBoss && this.enemies.some((o) => o.active && o.isBoss);
    const keepRigForDefeat =
      Boolean(e.isBoss && e.bossRig && e.bossDef?.featuredLevel && !hasOtherBossOnDeath && !this.bossDying) &&
      (this.cfg.mode === 'story' || this.cfg.bossOnly);
    if (e.bossRig && !keepRigForDefeat) {
      destroyFeaturedBossRig(e.bossRig);
      e.bossRig = undefined;
    }
    e.sprite.destroy();
    e.hpBarBg.destroy();
    e.hpBarFill.destroy();

    if (this.swallowedByBossId === e.id) {
      this.swallowedByBossId = null;
      this.playerSprite.setVisible(true);
    }

    if (e.variant === 'explosive') {
      this.createExplosion(e.x, e.y, 110, 45, true);
    }

    // Flying feathers / smoke puff
    const puff = this.add.circle(e.x, e.y, 18, 0xfef3c7, 0.85).setDepth(1700);
    this.tweens.add({ targets: puff, scale: 2, alpha: 0, duration: 220, onComplete: () => puff.destroy() });

    this.kills++;
    if (e.species === 'raccoon' || e.species === 'raccoon_armored') this.raccoonsKilled++;
    this.streak++;
    this.streakTimer = 3500;
    if (this.streak > this.biggestStreak) this.biggestStreak = this.streak;

    const save = SaveManager.get();
    save.stats.weaponKills[weaponId] = (save.stats.weaponKills[weaponId] || 0) + 1;

    if (Math.random() < 0.08) {
      this.currentQuip = COMBAT_QUIPS[Math.floor(Math.random() * COMBAT_QUIPS.length)];
      this.quipTimer = 2600;
      SoundEngine.playQuack(1.05);
    }

    // Drops
    const greedMult = 1 + (save.permUpgrades['perm_greed'] || 0) * 0.12;
    this.spawnPickup('xp', e.x, e.y, e.xpValue);
    if (Math.random() < 0.45) this.spawnPickup('bread', e.x + 12, e.y - 8, Math.round(3 * greedMult));
    if (Math.random() < 0.55) this.spawnPickup('coin', e.x - 12, e.y + 8, Math.round(5 * greedMult));
    if (Math.random() < 0.14) this.spawnPickup('ammo', e.x, e.y + 14, 1);
    if (Math.random() < 0.08) this.spawnPickup('health', e.x - 14, e.y - 10, 22);

    if (e.isBoss) {
      this.bossesKilled++;
      this.bossShieldGfx?.clear();
      this.vibrate([45, 25, 75]);
      SoundEngine.playExplosion(true);
      this.spawnPickup('bread', e.x, e.y, 35);
      this.spawnPickup('coin', e.x + 25, e.y, 80);

      // Check if any other boss remains (e.g. Coyote Brothers)
      const otherBoss = this.enemies.some((o) => o.active && o.isBoss);
      if (!otherBoss) {
        if (this.cfg.mode === 'story' || this.cfg.bossOnly) {
          if (e.bossDef?.featuredLevel && !this.bossDying) {
            this.playFeaturedBossDefeat(e, () => this.finishRun(true));
          } else {
            this.time.delayedCall(900, () => this.finishRun(true));
          }
        } else if (this.cfg.mode === 'boss_rush') {
          this.bossRushIndex++;
          this.hp = Math.min(this.maxHp, this.hp + 40);
          if (this.bossRushIndex >= 5) {
            this.time.delayedCall(900, () => this.finishRun(true));
          } else {
            this.time.delayedCall(1800, () => this.spawnBossForRush());
          }
        } else {
          SoundEngine.setMusicMood(this.mapDef.musicMood);
        }
      }
    }
  }

  private damagePlayer(amount: number): void {
    if (this.invulnTimer > 0 || this.runOver || this.cfg.practiceMode) return;
    let remaining = amount;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, Math.ceil(remaining * 0.35));
      this.armor -= absorbed;
      remaining -= absorbed;
    }
    this.hp -= Math.max(1, remaining);
    this.invulnTimer = 420;
    this.vibrate([32, 18, 32]);
    const shakeAmt = SaveManager.get().settings.screenShake * 0.011;
    if (shakeAmt > 0) this.cameras.main.shake(140, shakeAmt);

    if (this.hp <= 0) {
      this.hp = 0;
      this.finishRun(false);
    }
  }

  private spawnPickup(kind: PickupObj['kind'], x: number, y: number, value: number, weaponId?: string): void {
    const tex =
      kind === 'bread'
        ? 'pickup_bread'
        : kind === 'coin'
          ? 'pickup_coin'
          : kind === 'ammo'
            ? 'pickup_ammo'
            : kind === 'health'
              ? 'pickup_health'
              : kind === 'golden_duck'
                ? 'prop_golden_duck'
                : 'pickup_xp';

    let slot = this.pickups.find((p) => !p.active);
    if (!slot) {
      const spr = this.add.sprite(x, y, tex).setDepth(15);
      slot = { active: false, kind, sprite: spr, x, y, value, weaponId };
      this.pickups.push(slot);
    }
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.value = value;
    slot.weaponId = weaponId;
    slot.sprite.setTexture(tex).setPosition(x, y).setVisible(true);
  }

  private updatePickups(dt: number): void {
    const magMult = this.abilityActiveTimer > 0 && this.abilityId === 'bread_magnet' ? 5.5 : 1;
    const rad = this.mods.pickupRadius * magMult;

    for (const p of this.pickups) {
      if (!p.active) continue;
      const d = Phaser.Math.Distance.Between(p.x, p.y, this.playerX, this.playerY);
      if (d < rad) {
        p.x = Phaser.Math.Linear(p.x, this.playerX, 9 * dt);
        p.y = Phaser.Math.Linear(p.y, this.playerY, 9 * dt);
        p.sprite.setPosition(p.x, p.y);
      }
      if (d < 26) {
        p.active = false;
        p.sprite.setVisible(false);
        SoundEngine.playPickup();
        if (p.kind === 'xp') this.gainXp(p.value);
        else if (p.kind === 'bread') this.breadEarned += p.value;
        else if (p.kind === 'coin') this.coinsEarned += p.value;
        else if (p.kind === 'health') this.hp = Math.min(this.maxHp, this.hp + p.value);
        else if (p.kind === 'ammo') {
          const w = this.weaponsOwned[this.activeWeaponIdx];
          if (w) w.ammo = w.maxAmmo;
          this.reloading = false;
        } else if (p.kind === 'golden_duck') {
          SoundEngine.playRareLoot();
          SaveManager.get().goldenDucks++;
          SaveManager.save();
          this.spawnComicWord(p.x, p.y - 30, 'GOLDEN DUCK!!', '#facc15');
        }
      }
    }
  }

  private gainXp(amt: number): void {
    this.xp += amt;
    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.round(this.xpToNext * 1.32 + 20);
      SoundEngine.playRareLoot();
      this.setPaused(true);

      const pool = Phaser.Utils.Array.Shuffle([...UPGRADES]).slice(0, 3);
      GameBridge.onShowUpgrades(pool);
    }
  }

  private applyUpgrade(upg: UpgradeDef): void {
    switch (upg.statKey) {
      case 'damage':
        this.mods.damageMult += upg.value;
        break;
      case 'fireRate':
        this.mods.fireRateMult += upg.value;
        break;
      case 'moveSpeed':
        this.mods.moveSpeedMult += upg.value;
        break;
      case 'projectiles':
        this.mods.extraProjectiles += upg.value;
        break;
      case 'ricochet':
        this.mods.ricochet += upg.value;
        break;
      case 'explosive':
        this.mods.explosiveBonus += upg.value;
        break;
      case 'crit':
        this.mods.critChance += upg.value;
        break;
      case 'regen':
        this.mods.regenPerSec += upg.value;
        break;
      case 'armor':
        this.maxArmor += upg.value;
        this.armor += upg.value;
        this.maxHp += 15;
        this.hp += 15;
        break;
      case 'poison':
        this.mods.poison += upg.value;
        break;
      case 'fire':
        this.mods.fire += upg.value;
        break;
      case 'lightning':
        this.mods.lightning += upg.value;
        break;
      case 'companion':
        this.mods.companions += upg.value;
        this.spawnCompanion(Math.random() * Math.PI * 2, 999999);
        break;
      case 'cooldown':
        this.mods.cooldownMult = Math.max(0.4, this.mods.cooldownMult - upg.value);
        break;
      case 'pickupRadius':
        this.mods.pickupRadius *= 1 + upg.value;
        break;
      case 'maxHp':
        this.maxHp += upg.value;
        this.hp = Math.min(this.maxHp, this.hp + upg.value + 5);
        break;
    }

    if (upg.synergyTag) {
      this.synergyCounts[upg.synergyTag] = (this.synergyCounts[upg.synergyTag] || 0) + 1;
      const curWep = this.weaponsOwned[this.activeWeaponIdx];
      if (curWep && !curWep.evolved && (curWep.def.evolutionTag === upg.synergyTag || this.level >= 5)) {
        curWep.evolved = true;
        SoundEngine.playRareLoot();
        this.spawnComicWord(this.playerX, this.playerY - 50, `EVOLVED: ${curWep.def.evolvedName}!`, '#fbbf24');
        if (SaveManager.unlockAchievement('evolution_master')) {
          GameBridge.onAchievementToast('evolution_master');
        }
      }
    }

    // Also occasionally grant a bonus unlocked weapon into inventory slots!
    if (this.level % 3 === 0 && this.weaponsOwned.length < 4) {
      const unowned = SaveManager.get().unlockedWeapons.filter((id) => !this.weaponsOwned.some((w) => w.def.id === id));
      if (unowned.length > 0) {
        const wDef = WEAPONS_BY_ID[unowned[0]];
        if (wDef) this.weaponsOwned.push({ def: wDef, ammo: wDef.magSize, maxAmmo: wDef.magSize, evolved: false });
      }
    }

    this.setPaused(false);
  }

  private spawnCompanion(angle: number, lifeMs: number): void {
    const spr = this.add.sprite(this.playerX, this.playerY, 'prop_duckling').setDepth(this.playerY + 5);
    this.companions.push({ sprite: spr, x: this.playerX, y: this.playerY, lifeMs, fireTimer: 400, orbitAngle: angle });
  }

  private updateCompanions(dt: number, delta: number): void {
    for (let i = this.companions.length - 1; i >= 0; i--) {
      const c = this.companions[i];
      c.lifeMs -= delta;
      if (c.lifeMs <= 0) {
        c.sprite.destroy();
        this.companions.splice(i, 1);
        continue;
      }
      c.orbitAngle += 2.2 * dt;
      c.x = Phaser.Math.Linear(c.x, this.playerX + Math.cos(c.orbitAngle) * 58, 7 * dt);
      c.y = Phaser.Math.Linear(c.y, this.playerY + Math.sin(c.orbitAngle) * 58, 7 * dt);
      c.sprite.setPosition(c.x, c.y).setDepth(c.y);

      c.fireTimer -= delta;
      if (c.fireTimer <= 0) {
        c.fireTimer = 650;
        const t = this.findNearestEnemy(c.x, c.y, 400);
        if (t) {
          this.spawnPlayerBullet(c.x, c.y, Math.atan2(t.y - c.y, t.x - c.x), 650, 14 * this.mods.damageMult, 'proj_feather', 420, 'companion', false);
        }
      }
    }
  }

  private updateWaveAndEvents(delta: number): void {
    if (this.cfg.practiceMode) return;

    // Continuous wave spawning (halted in boss-only duel or while story boss is active)
    if (
      this.cfg.mode !== 'boss_rush' &&
      !this.cfg.bossOnly &&
      !this.bossSpawnedForWave &&
      this.spawnTimer <= 0 &&
      this.enemies.filter((e) => e.active).length < 48
    ) {
      this.spawnTimer = Math.max(1200, 3200 - this.wave * 220);
      this.spawnWaveBurst(2 + Math.min(5, Math.floor(this.wave * 0.8)));
    }

    if (!this.cfg.bossOnly && this.waveTimer >= 24000) {
      this.waveTimer = 0;
      this.wave++;
      if (this.cfg.mode === 'story' && this.wave >= this.mapDef.wavesToBoss && !this.bossSpawnedForWave) {
        this.bossSpawnedForWave = true;
        this.spawnBossWithIntro(this.mapDef.bossId);
      }
    }

    // Random events
    if (this.activeEventTimer > 0) {
      this.activeEventTimer -= delta;
      if (this.activeEventTimer <= 0) {
        this.activeEventId = null;
        this.blackoutAlpha = 0;
        this.tornadoPos?.gfx.destroy();
        this.tornadoPos = null;
      }
    }

    this.eventCheckTimer -= delta;
    if (this.eventCheckTimer <= 0) {
      this.eventCheckTimer = this.cfg.mode === 'chaos' ? 16000 : 38000;
      this.triggerRandomEvent();
    }
  }

  private triggerRandomEvent(): void {
    const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    this.activeEventId = ev.id;
    this.activeEventTimer = ev.durationMs;
    GameBridge.onEventBanner(ev.title, ev.announcement);
    SoundEngine.playRareLoot();

    if (SaveManager.unlockAchievement('what_the_duck')) {
      GameBridge.onAchievementToast('what_the_duck');
    }

    switch (ev.id) {
      case 'bread_rain':
        for (let i = 0; i < 16; i++) {
          this.spawnPickup('bread', this.playerX + Phaser.Math.Between(-360, 360), this.playerY + Phaser.Math.Between(-280, 280), 5);
        }
        break;
      case 'ice_cream_truck':
        for (let i = 0; i < 6; i++) {
          this.spawnPickup(i % 2 === 0 ? 'coin' : 'health', this.playerX + Phaser.Math.Between(-180, 180), this.playerY + Phaser.Math.Between(-180, 180), 20);
        }
        break;
      case 'blackout':
        this.blackoutAlpha = 0.72;
        break;
      case 'fish_weapons':
        this.fishAmmoTimer = ev.durationMs;
        break;
      case 'ufo_abduction':
        this.enemies
          .filter((e) => e.active && !e.isBoss)
          .slice(0, 6)
          .forEach((e) => {
            this.spawnComicWord(e.x, e.y - 30, 'ABDUCTED!', '#22d3ee');
            this.killEnemy(e, 'ufo');
          });
        break;
      case 'meteor':
        this.createExplosion(this.playerX + 180, this.playerY - 120, 220, 240, true);
        break;
      case 'tornado':
        this.tornadoPos = {
          x: this.playerX - 250,
          y: this.playerY,
          gfx: this.add.circle(this.playerX - 250, this.playerY, 64, 0x94a3b8, 0.45).setStrokeStyle(4, 0x1a1109).setDepth(1850),
        };
        break;
      case 'rubber_army':
        for (let i = 0; i < 12; i++) {
          this.spawnPlayerBullet(this.playerX, this.playerY, (i / 12) * Math.PI * 2, 520, 48, 'proj_rubber_duck', 700, 'rubber_duck_grenades', true, 75, 3);
        }
        break;
      case 'merchant': {
        const mSpr = this.add.sprite(this.playerX + 140, this.playerY, 'prop_crate').setTint(0x38bdf8).setDepth(this.playerY);
        this.interactables.push({ kind: 'merchant', sprite: mSpr, x: this.playerX + 140, y: this.playerY, used: false, label: '[E] Mysterious Merchant' });
        break;
      }
      case 'raccoon_parade':
        for (let i = 0; i < 6; i++) {
          this.spawnEnemy('raccoon', this.playerX + 420 + i * 38, this.playerY + (i % 2) * 30);
        }
        break;
      case 'giant_goose':
        this.spawnBoss('mega_goose');
        break;
      case 'bank_robbery':
        for (let i = 0; i < 4; i++) {
          const r = this.spawnEnemy('raccoon', this.playerX + Phaser.Math.Between(-300, 300), this.playerY + Phaser.Math.Between(-250, 250));
          this.spawnPickup('coin', r.x, r.y, 15);
        }
        break;
    }
  }

  private updateHazardsAndWeather(dt: number): void {
    // Weather particles
    for (const wp of this.weatherParticles) {
      wp.gfx.x += wp.vx * dt;
      wp.gfx.y += wp.vy * dt;
      if (wp.gfx.x < 0) wp.gfx.x = 1400;
      if (wp.gfx.x > 1400) wp.gfx.x = 0;
      if (wp.gfx.y > 900) wp.gfx.y = 0;
      if (wp.gfx.y < 0) wp.gfx.y = 900;
    }

    // Dynamic darkness
    const baseDark = this.mapDef.id === 'midnight_cemetery' ? 0.36 : this.mapDef.id === 'sewer_syndicate' ? 0.22 : 0;
    this.darknessOverlay.setFillStyle(0x090b16, Math.max(baseDark, this.blackoutAlpha));

    // Farmageddon runaway tractors
    for (const tr of this.hazardTractors) {
      tr.x += tr.vx * dt;
      if (tr.x > WORLD_SIZE - 80 || tr.x < 80) tr.vx = -tr.vx;
      tr.sprite.setPosition(tr.x, tr.y);
      tr.sprite.flipX = tr.vx < 0;
      if (this.invulnTimer <= 0 && Phaser.Math.Distance.Between(tr.x, tr.y, this.playerX, this.playerY) < 48) {
        this.damagePlayer(18);
      }
    }

    // Cheering boxing spectators
    for (const sp of this.spectatorSprites) {
      sp.sprite.y = sp.baseY - Math.abs(Math.sin(this.elapsedSec * 5 + sp.phase)) * 10;
    }

    // Moving conveyor belt chevron stripes
    for (const cb of this.conveyorBands) {
      const sg = cb.stripesGfx;
      sg.clear();
      sg.lineStyle(4, 0xfacc15, 0.75);
      const offset = ((this.elapsedSec * cb.speedX) % 70 + 70) % 70;
      const dir = cb.speedX > 0 ? 12 : -12;
      for (let sx = 250 + offset; sx < WORLD_SIZE - 260; sx += 70) {
        sg.lineBetween(sx, cb.y - 18, sx + dir, cb.y);
        sg.lineBetween(sx + dir, cb.y, sx, cb.y + 18);
      }
    }

    // Timed soap puddles cleanup
    for (let i = this.soapPuddles.length - 1; i >= 0; i--) {
      const p = this.soapPuddles[i];
      if (p.life !== undefined) {
        p.life -= dt * 1000;
        if (p.life <= 0) {
          p.gfx.destroy();
          this.soapPuddles.splice(i, 1);
        }
      }
    }

    // Tornado pull
    if (this.tornadoPos) {
      this.tornadoPos.x += 120 * dt;
      this.tornadoPos.y += Math.sin(this.elapsedSec * 3) * 90 * dt;
      this.tornadoPos.gfx.setPosition(this.tornadoPos.x, this.tornadoPos.y);
      this.enemies.forEach((e) => {
        if (e.active && !e.isBoss && Phaser.Math.Distance.Between(e.x, e.y, this.tornadoPos!.x, this.tornadoPos!.y) < 170) {
          e.x = Phaser.Math.Linear(e.x, this.tornadoPos!.x, 3 * dt);
          e.y = Phaser.Math.Linear(e.y, this.tornadoPos!.y, 3 * dt);
        }
      });
    }
  }

  private spawnWaveBurst(count: number): void {
    const speciesPool: EnemySpecies[] = this.cfg.mode === 'raccoon_revenge' ? ['duck_trooper'] : this.mapDef.enemies;
    const cam = this.cameras.main;
    const halfW = cam.width / (2 * Math.max(0.4, cam.zoom));
    const halfH = cam.height / (2 * Math.max(0.4, cam.zoom));
    const minDist = Math.max(460, Math.hypot(halfW, halfH) + 85);

    for (let i = 0; i < count; i++) {
      let sx = this.playerX;
      let sy = this.playerY;
      for (let attempt = 0; attempt < 5; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = minDist + Math.random() * 170;
        const candX = Phaser.Math.Clamp(this.playerX + Math.cos(ang) * dist, 70, WORLD_SIZE - 70);
        const candY = Phaser.Math.Clamp(this.playerY + Math.sin(ang) * dist, 70, WORLD_SIZE - 70);
        sx = candX;
        sy = candY;
        if (Phaser.Math.Distance.Between(candX, candY, this.playerX, this.playerY) >= minDist * 0.88) {
          break;
        }
      }
      const sp = speciesPool[Math.floor(Math.random() * speciesPool.length)];
      this.spawnEnemy(sp, sx, sy);
    }
  }

  private findNearestEnemy(x: number, y: number, maxRange: number): EnemyObj | null {
    let best: EnemyObj | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (!e.active) continue;
      const d = Phaser.Math.Distance.Between(x, y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private spawnComicWord(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: '"Luckiest Guy", cursive',
        fontSize: '23px',
        color,
        stroke: '#1a1109',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(2200);
    this.tweens.add({
      targets: t,
      y: y - 42,
      scale: 1.18,
      alpha: 0,
      duration: 680,
      onComplete: () => t.destroy(),
    });
  }

  private finishRun(victory: boolean): void {
    if (this.runOver) return;
    this.runOver = true;
    this.paused = true;

    const save = SaveManager.get();
    save.coins += this.coinsEarned + (victory ? 120 : 20);
    save.bread += this.breadEarned + (victory ? 35 : 5);
    save.stats.totalKills += this.kills;
    save.stats.raccoonsDefeated += this.raccoonsKilled;
    save.stats.bossesDefeated += this.bossesKilled;
    save.stats.ducklingsRescued += this.ducklingsRescued;
    save.stats.highestWave = Math.max(save.stats.highestWave, this.wave);
    save.stats.longestSurvivalSec = Math.max(save.stats.longestSurvivalSec, Math.round(this.elapsedSec));
    save.stats.highestDamage = Math.max(save.stats.highestDamage, this.maxDamage);
    save.stats.biggestStreak = Math.max(save.stats.biggestStreak, this.biggestStreak);
    save.stats.totalPlaytimeSec += Math.round(this.elapsedSec);

    const score = this.kills * 15 + this.wave * 100 + Math.round(this.elapsedSec * 4) + (victory ? 500 : 0);
    save.stats.highScores[this.cfg.mode] = Math.max(save.stats.highScores[this.cfg.mode] || 0, score);

    const starsEarned = victory
      ? this.hp >= this.maxHp * 0.65 && this.elapsedSec <= (this.cfg.bossOnly ? 90 : 180)
        ? 3
        : this.hp >= this.maxHp * 0.3
          ? 2
          : 1
      : 0;

    let defeatedBossId: string | undefined;
    const newlyUnlockedRewards: { weaponName?: string; cosmeticName?: string } = {};

    if (victory && (this.cfg.mode === 'story' || this.cfg.bossOnly)) {
      save.mapBestScores[this.mapDef.id] = Math.max(save.mapBestScores[this.mapDef.id] || 0, score);
      save.mapStars[this.mapDef.id] = Math.max(save.mapStars[this.mapDef.id] || 0, starsEarned);

      if (!save.completedMaps.includes(this.mapDef.id)) {
        save.completedMaps.push(this.mapDef.id);
      }
      if (!save.unlockedHardMaps.includes(this.mapDef.id)) {
        save.unlockedHardMaps.push(this.mapDef.id);
      }
      MAPS.forEach((m) => {
        if (m.unlockPrevMap === this.mapDef.id && !save.unlockedMaps.includes(m.id)) {
          save.unlockedMaps.push(m.id);
        }
      });
      if (this.mapDef.id === 'gator_gulch' && !save.unlockedMaps.includes('jurassic_quack')) {
        save.unlockedMaps.push('jurassic_quack');
      }
      if (this.mapDef.id === 'trash_kingdom' && save.stats.ducklingsRescued >= 12) {
        save.newGamePlusLevel++;
      }

      defeatedBossId = this.cfg.bossOnly ? this.cfg.replayBossId || this.mapDef.bossId : this.mapDef.bossId;
      const bDef = BOSSES[defeatedBossId];
      if (bDef) {
        SaveManager.recordBossDefeat(defeatedBossId, Math.round(this.elapsedSec), starsEarned);
        if (bDef.rewardWeaponId && !save.unlockedWeapons.includes(bDef.rewardWeaponId)) {
          save.unlockedWeapons.push(bDef.rewardWeaponId);
          newlyUnlockedRewards.weaponName = WEAPONS_BY_ID[bDef.rewardWeaponId]?.name;
        }
        if (bDef.rewardCosmeticId && !save.unlockedCosmetics.includes(bDef.rewardCosmeticId)) {
          save.unlockedCosmetics.push(bDef.rewardCosmeticId);
          newlyUnlockedRewards.cosmeticName = COSMETICS.find((c) => c.id === bDef.rewardCosmeticId)?.name;
        }
      }
    }

    if (victory && this.cfg.mode === 'daily_challenge') {
      save.dailyCompletedDate = getTodayDateString();
      save.coins += 200;
      save.bread += 50;
    }

    const newlyUnlocked = SaveManager.evaluateAchievements();
    SaveManager.save();

    const result: RunResult = {
      victory,
      mapId: this.mapDef.id,
      mode: this.cfg.mode,
      wave: this.wave,
      kills: this.kills,
      raccoonsKilled: this.raccoonsKilled,
      bossesKilled: this.bossesKilled,
      ducklingsRescued: this.ducklingsRescued,
      elapsedSec: Math.round(this.elapsedSec),
      coinsEarned: this.coinsEarned + (victory ? 120 : 20),
      breadEarned: this.breadEarned + (victory ? 35 : 5),
      maxDamage: this.maxDamage,
      biggestStreak: this.biggestStreak,
      newlyUnlockedAchievements: newlyUnlocked,
      newlyUnlockedRewards:
        newlyUnlockedRewards.weaponName || newlyUnlockedRewards.cosmeticName ? newlyUnlockedRewards : undefined,
      defeatedBossId,
      starsEarned,
      trueEndingTriggered: victory && this.mapDef.id === 'trash_kingdom' && save.stats.ducklingsRescued >= 15,
    };

    GameBridge.onRunEnded(result);
  }

  private emitHud(): void {
    const wSlot = this.weaponsOwned[this.activeWeaponIdx] || this.weaponsOwned[0];
    const abDef = ABILITIES_BY_ID[this.abilityId];
    const activeBoss = this.enemies.find((e) => e.active && e.isBoss);
    const nearInter = this.interactables.find((i) => !i.used && Phaser.Math.Distance.Between(this.playerX, this.playerY, i.x, i.y) < 88);

    const hud: HudSnapshot = {
      hp: Math.ceil(this.hp),
      maxHp: Math.ceil(this.maxHp),
      armor: Math.ceil(this.armor),
      maxArmor: Math.ceil(this.maxArmor),
      ammo: wSlot ? wSlot.ammo : 0,
      maxAmmo: wSlot ? wSlot.maxAmmo : 1,
      reloading: this.reloading,
      reloadProgress: wSlot && this.reloading ? 1 - this.reloadTimer / (wSlot.def.reloadMs / this.mods.fireRateMult) : 0,
      xp: Math.floor(this.xp),
      xpToNext: this.xpToNext,
      level: this.level,
      wave: this.wave,
      kills: this.kills,
      streak: this.streak,
      elapsedSec: Math.floor(this.elapsedSec),
      coinsEarned: this.coinsEarned,
      breadEarned: this.breadEarned,
      ducklingsRescued: this.ducklingsRescued,
      ducklingsTotal: this.cfg.mode === 'story' ? this.mapDef.ducklingsToRescue : 0,
      weaponName: wSlot ? (wSlot.evolved ? wSlot.def.evolvedName : wSlot.def.name) : '',
      weaponEvolved: wSlot ? wSlot.evolved : false,
      weaponsOwned: this.weaponsOwned.map((w) => ({ id: w.def.id, name: w.evolved ? w.def.evolvedName : w.def.name, evolved: w.evolved })),
      activeWeaponIdx: this.activeWeaponIdx,
      abilityName: abDef ? abDef.name : 'Quack Attack',
      abilityCooldownRatio: abDef ? Math.max(0, this.abilityCooldown / (abDef.cooldownMs * this.mods.cooldownMult)) : 0,
      abilityReady: this.abilityCooldown <= 0,
      objectiveText: this.cfg.practiceMode
        ? 'Target Practice Range — Test weapons!'
        : this.cfg.mode === 'protect_nest'
          ? 'Defend the Duck Nest!'
          : this.mapDef.objectiveText,
      activeEventTitle: this.activeEventId ? RANDOM_EVENTS.find((e) => e.id === this.activeEventId)?.title || null : null,
      activeEventTimer: Math.ceil(this.activeEventTimer / 1000),
      boss: activeBoss && activeBoss.bossDef
        ? {
            name: activeBoss.bossDef.name,
            subtitle: activeBoss.bossDef.subtitle,
            style: activeBoss.bossDef.style,
            hp: Math.max(0, Math.ceil(activeBoss.hp)),
            maxHp: activeBoss.maxHp,
            phase: activeBoss.phase,
          }
        : null,
      minimap: {
        playerX: this.playerX,
        playerY: this.playerY,
        worldSize: WORLD_SIZE,
        visitedCells: Array.from(this.visitedCells),
        bossPos: activeBoss ? { x: activeBoss.x, y: activeBoss.y } : null,
        ducklingsPos: this.interactables.filter((i) => !i.used && i.kind === 'cage').map((i) => ({ x: i.x, y: i.y })),
        secretsPos: this.interactables.filter((i) => !i.used && i.kind === 'casino').map((i) => ({ x: i.x, y: i.y })),
        nestPos: this.nestPos,
      },
      nestHp: this.cfg.mode === 'protect_nest' ? Math.max(0, Math.ceil(this.nestHp)) : undefined,
      nestMaxHp: this.cfg.mode === 'protect_nest' ? this.nestMaxHp : undefined,
      quipText: this.currentQuip,
      nearbyPrompt: nearInter ? nearInter.label : null,
      mapName: this.mapDef.name,
      modeName: this.cfg.mode.replace(/_/g, ' ').toUpperCase(),
      inWater: this.inWater,
    };

    GameBridge.onHudUpdate(hud);
  }
}
