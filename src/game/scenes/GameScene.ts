import Phaser from 'phaser';
import {
  BossRigAnimInput,
  createFeaturedBossRig,
  destroyFeaturedBossRig,
  FeaturedBossRig,
  isFeaturedBossStyle,
  triggerBossRigFlash,
  updateFeaturedBossRig,
} from '../art/BossRig';
import { regenerateCharacterTextures } from '../art/CartoonArtist';
import { DuckPose } from '../art/SideScrollArtist';
import { SoundEngine } from '../audio/SoundEngine';
import { ABILITIES_BY_ID } from '../data/abilities';
import { CHARACTERS_BY_ID, COSMETICS, RACCOON_REVENGE_CHAR } from '../data/characters';
import { BOSSES, ENEMIES } from '../data/enemies';
import { MAPS_BY_ID } from '../data/maps';
import { COMBAT_QUIPS as QUACK_QUIPS, GAME_MODES, RANDOM_EVENTS } from '../data/storyAndQuips';
import { UPGRADES } from '../data/upgrades';
import { WEAPONS, WEAPONS_BY_ID } from '../data/weapons';
import { GameBridge, RunResult, RunStartConfig } from '../GameBridge';
import {
  buildSideScrollLevel,
  PlatformDef,
  SideScrollLevelData,
  WaterZone,
} from '../levels/SideScrollLevels';
import { createSeededRng, getTodayDateString, SaveManager } from '../save/SaveManager';
import {
  BossDef,
  DuckCharacterDef,
  EnemySpecies,
  EnemyVariant,
  HudSlotWeapon,
  HudSnapshot,
  MapDef,
  UpgradeDef,
  WeaponDef,
} from '../types';

interface RuntimePlatform {
  def: PlatformDef;
  x: number;
  y: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  prevX: number;
  prevY: number;
  dir: number;
  crumbleTimer: number;
  respawnTimer: number;
  sinkOffset: number;
  stoodOn: boolean;
  gfx: Phaser.GameObjects.Graphics;
  sprites: Phaser.GameObjects.Sprite[];
}

interface RuntimeProp {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  destructible: boolean;
  explosive: boolean;
  secretWall: boolean;
  sprite: Phaser.GameObjects.Sprite;
  alive: boolean;
}

interface RuntimeEgg {
  x: number;
  y: number;
  collected: boolean;
  sprite: Phaser.GameObjects.Sprite;
  bobPhase: number;
}

interface RuntimeCheckpoint {
  index: number;
  x: number;
  y: number;
  activated: boolean;
  sprite: Phaser.GameObjects.Sprite;
}

interface RuntimeCage {
  x: number;
  y: number;
  freed: boolean;
  sprite: Phaser.GameObjects.Sprite;
}

interface RuntimePickup {
  kind: 'coin' | 'bread' | 'xp' | 'ammo' | 'health' | 'invincible' | 'speed' | 'upgrade';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  sprite: Phaser.GameObjects.Sprite;
  life: number;
}

interface RuntimeProjectile {
  fromPlayer: boolean;
  weaponId?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  knockback: number;
  radius: number;
  gravity: number;
  bouncesLeft: number;
  pierceLeft: number;
  explosiveRadius: number;
  confuse: boolean;
  critChance: number;
  life: number;
  sprite: Phaser.GameObjects.Sprite;
  hitIds: Set<number>;
}

interface RuntimeCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  life: number;
  sprite: Phaser.GameObjects.Sprite;
}

interface RuntimeEnemy {
  id: number;
  species: EnemySpecies;
  variant: EnemyVariant;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  xpValue: number;
  facing: number;
  grounded: boolean;
  inWater: boolean;
  patrolMinX: number;
  patrolMaxX: number;
  aiTimer: number;
  attackCd: number;
  attackAnimTimer: number;
  confusedTimer: number;
  flashTimer: number;
  animTimer: number;
  frameIdx: number;
  facesRightByDefault: boolean;
  baseScale: number;
  sprite: Phaser.GameObjects.Sprite;
}

interface RuntimeBoss {
  def: BossDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  phase: number;
  facing: number;
  grounded: boolean;
  state: string;
  stateTimer: number;
  attackCd: number;
  jumpHeight: number;
  flashTimer: number;
  swallowTimer: number;
  rig?: FeaturedBossRig;
  sprite?: Phaser.GameObjects.Sprite;
  animTimer: number;
}

interface WeatherDrop {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  phase: number;
}

interface PlayerStatsRuntime {
  damageMult: number;
  fireRateMult: number;
  moveSpeedMult: number;
  bonusProjectiles: number;
  ricochet: number;
  explosiveBonus: number;
  critChance: number;
  regenPerSec: number;
  cooldownMult: number;
  pickupRadius: number;
  poisonLevel: number;
  fireLevel: number;
  lightningLevel: number;
}

const GRAVITY = 1520;
const JUMP_VELOCITY = -635;
const DOUBLE_JUMP_VELOCITY = -575;
const SWIM_GRAVITY = 380;

export class GameScene extends Phaser.Scene {
  private cfg!: RunStartConfig;
  private mapDef!: MapDef;
  private level!: SideScrollLevelData;
  private charDef!: DuckCharacterDef;
  private rng: () => number = Math.random;

  private isPaused = false;
  private runOver = false;
  private elapsedSec = 0;

  // Player Physics & Combat State
  private px = 290;
  private py = 760;
  private pvx = 0;
  private pvy = 0;
  private pFacing = 1;
  private pGrounded = false;
  private pInWater = false;
  private pCrouching = false;
  private pOnLadder = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private airJumpsLeft = 1;
  private dropThroughTimer = 0;
  private wasInWater = false;
  private footstepTimer = 0;

  private hp = 100;
  private maxHp = 100;
  private lives = 3;
  private maxLives = 3;
  private armor = 20;
  private maxArmor = 20;
  private invulnTimer = 0;
  private dodgeTimer = 0;
  private dodgeCd = 0;
  private hurtAnimTimer = 0;
  private speedBoostTimer = 0;
  private starInvincibleTimer = 0;
  private overdriveTimer = 0;
  private swallowedByBoss = false;

  // Checkpoints & Progress
  private respawnX = 290;
  private respawnY = 754;
  private activeCheckpointIdx = 0;
  private kills = 0;
  private raccoonsKilled = 0;
  private bossesKilled = 0;
  private ducklingsRescued = 0;
  private goldenEggsRun = 0;
  private secretsFound = 0;
  private coinsEarned = 0;
  private breadEarned = 0;
  private maxDamage = 0;
  private streak = 0;
  private biggestStreak = 0;
  private streakTimer = 0;
  private damageTakenCount = 0;
  private wave = 1;

  // XP & Upgrades
  private xp = 0;
  private xpToNext = 70;
  private playerLevel = 1;
  private stats!: PlayerStatsRuntime;

  // Weapons & Ability
  private ownedWeapons: WeaponDef[] = [];
  private activeWeaponIdx = 0;
  private weaponMags: Record<string, number> = {};
  private weaponReserve: Record<string, number> = {};
  private evolvedWeapons = new Set<string>();
  private fireCooldownMs = 0;
  private reloading = false;
  private reloadTimer = 0;
  private abilityCd = 0;
  private abilityMaxCd = 6000;
  private abilityActiveTimer = 0;

  // Player Display Objects
  private playerSprite!: Phaser.GameObjects.Sprite;
  private weaponSprite!: Phaser.GameObjects.Sprite;
  private muzzleSprite!: Phaser.GameObjects.Sprite;
  private muzzleTimer = 0;
  private muzzleToggle = 0;
  private shootAnimTimer = 0;
  private aimAngle = 0;
  private playerAnimTimer = 0;
  private playerRunFrame = 0;

  // World Collections
  private platforms: RuntimePlatform[] = [];
  private props: RuntimeProp[] = [];
  private eggs: RuntimeEgg[] = [];
  private checkpoints: RuntimeCheckpoint[] = [];
  private cages: RuntimeCage[] = [];
  private pickups: RuntimePickup[] = [];
  private projectiles: RuntimeProjectile[] = [];
  private casings: RuntimeCasing[] = [];
  private enemies: RuntimeEnemy[] = [];
  private windmillBlades: Phaser.GameObjects.Sprite[] = [];
  private waterOverlays: { rect: Phaser.GameObjects.Graphics; zone: WaterZone }[] = [];
  private weatherDrops: WeatherDrop[] = [];
  private clouds: { obj: Phaser.GameObjects.Ellipse; speed: number }[] = [];
  private bossArenaWallGfx?: Phaser.GameObjects.Graphics;

  // Boss & Modes
  private bossTriggered = false;
  private bossDefeated = false;
  private activeBoss: RuntimeBoss | null = null;
  private bossRushQueue: string[] = [];
  private endlessWaveTimer = 0;
  private nestHp = 500;
  private nestMaxHp = 500;
  private nestPos: { x: number; y: number } | null = null;
  private chaosEventTimer = 18;
  private activeEventId: string | null = null;
  private activeEventTimer = 0;
  private quipText: string | null = null;
  private quipTimer = 0;
  private nearbyPrompt: string | null = null;
  private nearbyCage: RuntimeCage | null = null;
  private hudThrottle = 0;
  private enemyIdCounter = 1;

  // Input
  private keys!: {
    A: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    W: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
    Q: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    ONE: Phaser.Input.Keyboard.Key;
    TWO: Phaser.Input.Keyboard.Key;
    THREE: Phaser.Input.Keyboard.Key;
    FOUR: Phaser.Input.Keyboard.Key;
    FIVE: Phaser.Input.Keyboard.Key;
  };
  private prevJumpKeyDown = false;
  private visitedCells = new Set<string>();

  constructor() {
    super('GameScene');
  }

  init(data?: RunStartConfig): void {
    this.cfg = data || {
      mapId: 'backyard_boxing',
      mode: 'story',
      difficulty: SaveManager.get().selectedDifficulty,
    };
  }

  create(): void {
    this.resetState();
    const save = SaveManager.get();

    this.mapDef = MAPS_BY_ID[this.cfg.mapId] || MAPS_BY_ID['backyard_boxing'];
    this.level = buildSideScrollLevel(this.mapDef, this.cfg.bossOnly || this.cfg.mode === 'boss_rush');
    this.rng =
      this.cfg.mode === 'daily_challenge'
        ? createSeededRng(`daily_${getTodayDateString()}`)
        : Math.random;

    this.charDef =
      this.cfg.mode === 'raccoon_revenge'
        ? RACCOON_REVENGE_CHAR
        : CHARACTERS_BY_ID[save.selectedCharacter] || CHARACTERS_BY_ID['quack_norris'];

    regenerateCharacterTextures(this, this.charDef.id, save.equippedCosmetics);
    SoundEngine.setMusicMood(this.mapDef.musicMood);

    // Initialize Stats with permanent upgrades + character traits
    const perm = save.permUpgrades;
    const hpBonus = (perm['perm_hp'] || 0) * 18;
    const dmgBonus = (perm['perm_damage'] || 0) * 0.08;
    const spdBonus = (perm['perm_speed'] || 0) * 0.05;
    const armBonus = (perm['perm_armor'] || 0) * 8;

    this.maxHp = Math.round(this.charDef.maxHp + hpBonus);
    this.hp = this.maxHp;
    this.maxArmor = this.charDef.armor + armBonus;
    this.armor = this.maxArmor;
    this.maxLives = this.cfg.mode === 'one_duck_army' ? 1 : 3;
    this.lives = this.maxLives;

    this.stats = {
      damageMult: this.charDef.damageMult + dmgBonus + (this.cfg.mode === 'one_duck_army' ? 1.5 : 0),
      fireRateMult: 1,
      moveSpeedMult: 1 + spdBonus,
      bonusProjectiles: 0,
      ricochet: 0,
      explosiveBonus: 0,
      critChance: this.charDef.critChance,
      regenPerSec: 0,
      cooldownMult: 1,
      pickupRadius: 72,
      poisonLevel: 0,
      fireLevel: 0,
      lightningLevel: 0,
    };

    // Load 5-slot arsenal (guarantee Pete's Shotgun + Pistol + Rapid Blaster + selected weapon + unlocked extra!)
    const candidateIds = Array.from(
      new Set([
        save.selectedWeapon,
        'pond_punisher',
        'pond_pistol',
        'quack_47',
        ...save.unlockedWeapons,
      ])
    );
    this.ownedWeapons = candidateIds
      .map((id) => WEAPONS_BY_ID[id])
      .filter((w): w is WeaponDef => Boolean(w))
      .slice(0, 5);
    if (this.ownedWeapons.length === 0) {
      this.ownedWeapons = [WEAPONS_BY_ID['pond_punisher']];
    }
    this.activeWeaponIdx = 0;
    this.ownedWeapons.forEach((w) => {
      this.weaponMags[w.id] = w.magSize;
      this.weaponReserve[w.id] = w.id === 'pond_pistol' ? 999 : w.magSize * 10;
    });

    const abil = ABILITIES_BY_ID[save.selectedAbility] || ABILITIES_BY_ID['quack_attack'];
    this.abilityMaxCd = abil.cooldownMs;

    if (this.cfg.mode === 'boss_rush') {
      this.bossRushQueue = ['the_legend', 'diane', 'throat_goat_josh', 'sandwich_supreme'];
    }

    // Build World Layers
    this.physics.world.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight);
    this.drawParallaxBackdrop();
    this.buildTerrainAndWater();
    this.buildPlatformsAndLadders();
    this.buildPropsAndCollectibles();
    this.spawnLevelEnemies();
    this.createPlayer();
    this.createWeatherEffects();

    // Camera setup (16:9 framing: Pete ~1/3 from left edge, grounded in lower third!)
    this.px = 290;
    this.py = this.level.surfaceY;
    this.respawnX = 290;
    this.respawnY = this.level.surfaceY - 4;
    this.playerSprite.setPosition(this.px, this.py);

    this.updateCameraScale();
    const cam = this.cameras.main;
    cam.setBounds(0, 230, this.level.worldWidth, this.level.worldHeight - 230);
    cam.startFollow(this.playerSprite, true, 0.14, 0.14, -195, 145);

    this.scale.on('resize', this.updateCameraScale, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.updateCameraScale, this);
    });

    this.bindInput();
    this.registerBridgeHooks();

    if (this.cfg.mode === 'protect_nest') {
      this.nestPos = { x: 240, y: this.level.surfaceY - 30 };
      this.add.sprite(this.nestPos.x, this.nestPos.y, 'prop_nest').setDepth(24);
    }

    if (this.cfg.bossOnly || this.cfg.mode === 'boss_rush') {
      this.time.delayedCall(350, () => this.triggerBossEncounter());
    } else {
      this.sayQuip(QUACK_QUIPS[0]);
    }
    this.emitHud();
  }

  private resetState(): void {
    this.isPaused = false;
    this.runOver = false;
    this.elapsedSec = 0;
    this.px = 290;
    this.py = 760;
    this.pvx = 0;
    this.pvy = 0;
    this.pFacing = 1;
    this.pGrounded = false;
    this.pInWater = false;
    this.pCrouching = false;
    this.pOnLadder = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.airJumpsLeft = 1;
    this.dropThroughTimer = 0;
    this.wasInWater = false;
    this.invulnTimer = 0;
    this.dodgeTimer = 0;
    this.dodgeCd = 0;
    this.hurtAnimTimer = 0;
    this.shootAnimTimer = 0;
    this.speedBoostTimer = 0;
    this.starInvincibleTimer = 0;
    this.overdriveTimer = 0;
    this.swallowedByBoss = false;
    this.respawnX = 290;
    this.respawnY = 754;
    this.activeCheckpointIdx = 0;
    this.kills = 0;
    this.raccoonsKilled = 0;
    this.bossesKilled = 0;
    this.ducklingsRescued = 0;
    this.goldenEggsRun = 0;
    this.secretsFound = 0;
    this.coinsEarned = 0;
    this.breadEarned = 0;
    this.maxDamage = 0;
    this.streak = 0;
    this.biggestStreak = 0;
    this.streakTimer = 0;
    this.damageTakenCount = 0;
    this.wave = 1;
    this.xp = 0;
    this.xpToNext = 70;
    this.playerLevel = 1;
    this.evolvedWeapons.clear();
    this.fireCooldownMs = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.abilityCd = 0;
    this.abilityActiveTimer = 0;
    this.platforms = [];
    this.props = [];
    this.eggs = [];
    this.checkpoints = [];
    this.cages = [];
    this.pickups = [];
    this.projectiles = [];
    this.casings = [];
    this.enemies = [];
    this.windmillBlades = [];
    this.waterOverlays = [];
    this.weatherDrops = [];
    this.clouds = [];
    this.bossTriggered = false;
    this.bossDefeated = false;
    this.activeBoss = null;
    this.bossRushQueue = [];
    this.endlessWaveTimer = 0;
    this.nestPos = null;
    this.nestHp = 500;
    this.activeEventId = null;
    this.activeEventTimer = 0;
    this.quipText = null;
    this.quipTimer = 0;
    this.visitedCells.clear();
    this.enemyIdCounter = 1;
  }

  private updateCameraScale(): void {
    const cam = this.cameras.main;
    const w = this.scale.width;
    const h = this.scale.height;
    // Strict 16:9 arcade viewport framing (~1160x650 world view) with zero vertical stretching or underground void!
    const fitZoom = Math.min(w / 1160, h / 650);
    const targetZoom = Math.max(0.55, Math.min(1.24, fitZoom));
    cam.setZoom(targetZoom);
  }

  private drawParallaxBackdrop(): void {
    const p = this.level.palette;
    const vw = 2800;
    const vh = 1400;
    const horizonY = this.level.surfaceY + 26;

    // 1. Atmospheric Sky Backdrop
    const sky = this.add.graphics().setScrollFactor(0).setDepth(0);
    sky.fillGradientStyle(p.skyTop, p.skyTop, p.skyMid, p.skyMid, 1);
    sky.fillRect(-400, -400, vw, vh * 0.55);
    sky.fillGradientStyle(p.skyMid, p.skyMid, p.skyBot, p.skyBot, 1);
    sky.fillRect(-400, vh * 0.22, vw, vh * 0.55);

    const pt = this.mapDef.propType;
    const isSunsetFarm = pt === 'sunset_farm' || pt === 'farm' || pt === 'pond';
    const isSwamp = pt === 'dark_swamp' || pt === 'swamp' || pt === 'forest';
    const isNeonCity = pt === 'neon_city' || pt === 'town' || pt === 'sewer';

    if (isSunsetFarm) {
      // Far misty forest ridge (scrollFactor 0.14)
      const farTex = this.textures.get('art_bg_level1_far_forest').getSourceImage();
      const farW = farTex?.width || 668;
      const farH = farTex?.height || 364;
      const farScale = 490 / farH;
      const farStep = farW * farScale - 2;
      for (let i = -1; i < 5; i++) {
        this.add
          .image(i * farStep, horizonY - 20, 'art_bg_level1_far_forest')
          .setOrigin(0, 1)
          .setScale(farScale)
          .setFlipX(i % 2 !== 0)
          .setScrollFactor(0.14)
          .setDepth(3);
      }

      // Hero Hand-Painted Sunset Farmstead Layer (Red Barn + Duck + US Flag + Silo + Windmill + Sunset)
      const farmTex = this.textures.get('art_bg_level1_sunset_farm').getSourceImage();
      const farmW = farmTex?.width || 1376;
      const farmH = farmTex?.height || 465;
      const farmScale = 520 / farmH;
      const farmStep = farmW * farmScale - 2;
      for (let i = 0; i < 3; i++) {
        this.add
          .image(i * farmStep - 40, horizonY + 18, 'art_bg_level1_sunset_farm')
          .setOrigin(0, 1)
          .setScale(farmScale)
          .setFlipX(i % 2 !== 0)
          .setScrollFactor(0.28)
          .setDepth(6);
      }

      // Midground Cypress Silhouettes framing banks
      for (let i = 0; i < 14; i++) {
        this.add
          .image(520 + i * 440, horizonY + 28, 'art_cypress_tree')
          .setOrigin(0.5, 1)
          .setScale(1.18 + (i % 3) * 0.14)
          .setFlipX(i % 2 === 1)
          .setAlpha(0.88)
          .setScrollFactor(0.52)
          .setDepth(9);
      }

      // Warm Golden Sunset Light Shafts
      const rays = this.add.graphics().setScrollFactor(0.22).setDepth(7);
      rays.fillStyle(0xfef08a, 0.08);
      rays.fillTriangle(860, 220, 480, 790, 740, 790);
      rays.fillTriangle(940, 220, 790, 790, 1080, 790);
    } else {
      const bgKey = isSwamp
        ? 'art_bg_level2_swamp'
        : isNeonCity
          ? 'art_bg_level3_neon_town'
          : 'art_bg_level4_snow_bunker';
      const bgTex = this.textures.get(bgKey).getSourceImage();
      const bgW = bgTex?.width || 668;
      const bgH = bgTex?.height || 364;
      const bgScale = 525 / bgH;
      const bgStep = bgW * bgScale - 2;
      for (let i = -1; i < 6; i++) {
        this.add
          .image(i * bgStep, horizonY + 18, bgKey)
          .setOrigin(0, 1)
          .setScale(bgScale)
          .setFlipX(i % 2 !== 0)
          .setScrollFactor(0.22)
          .setDepth(5);
      }
      if (isSwamp) {
        for (let i = 0; i < 14; i++) {
          this.add
            .image(260 + i * 430, horizonY + 26, 'art_cypress_tree')
            .setOrigin(0.5, 1)
            .setScale(1.25 + (i % 2) * 0.18)
            .setTint(0x6ee7b7)
            .setAlpha(0.75)
            .setScrollFactor(0.48)
            .setDepth(8);
        }
      }
    }

    // Drifting ambient clouds (kept subtle high up)
    for (let i = 0; i < 6; i++) {
      const c = this.add
        .ellipse(i * 420 + 120, 295 + (i % 3) * 32, 155, 32, p.sunColor, 0.14)
        .setScrollFactor(0.12)
        .setDepth(4);
      this.clouds.push({ obj: c, speed: 5 + (i % 3) * 3 });
    }

    // Distant Landmarks anchored further down the level
    this.level.landmarks.forEach((lm) => {
      const s = lm.scale ?? 1;
      this.add.sprite(lm.x, lm.y, lm.key).setOrigin(0.5, 1).setScale(s).setDepth(12);
      if (lm.isWindmill) {
        const blades = this.add
          .sprite(lm.x, lm.y - 205 * s, 'ss_windmill_blades')
          .setScale(s)
          .setDepth(13);
        this.windmillBlades.push(blades);
      }
    });
  }

  private buildTerrainAndWater(): void {
    const p = this.level.palette;
    const g = this.add.graphics().setDepth(19);
    const pt = this.mapDef.propType;
    const grassTint =
      pt === 'mountain_bunker' || pt === 'snow'
        ? 0xbae6fd
        : pt === 'neon_city' || pt === 'town' || pt === 'sewer'
          ? 0x94a3b8
          : pt === 'dark_swamp' || pt === 'swamp'
            ? 0xa3e635
            : 0xffffff;

    // Underground Secret Rooms Backdrop
    this.level.undergroundRooms.forEach((room) => {
      g.fillStyle(0x1c140e, 1);
      g.fillRect(room.x, room.y, room.w, room.h);
      g.lineStyle(4, 0x140d07, 1);
      g.strokeRect(room.x, room.y, room.w, room.h);
      g.lineStyle(3, 0x5c3a1e, 0.7);
      for (let bx = room.x + 60; bx < room.x + room.w - 30; bx += 90) {
        g.lineBetween(bx, room.y, bx, room.y + room.h);
      }
      g.fillStyle(0x45311c, 1);
      g.fillRect(room.x, room.y + room.h - 24, room.w, 24);
      g.lineStyle(3.5, 0x140d07, 1);
      g.strokeRect(room.x, room.y + room.h - 24, room.w, 24);
    });

    // Ground Segments: Illustrated Grass & Rock Edge Blocks + Deep Soil Strata Below
    const blockTex = this.textures.get('art_ground_grass_block').getSourceImage();
    const blockW = blockTex?.width || 203;
    const blockH = blockTex?.height || 177;
    const blockScale = 0.85;
    const stepW = Math.round(blockW * blockScale) - 4; // ~168px tiled cleanly

    this.level.groundSegments.forEach((seg) => {
      const topY = seg.y;
      const bodyH = this.level.worldHeight - topY;
      // Rich earthen rock fill beneath the illustrated grass crust
      g.fillStyle(p.dirtFill, 1);
      g.fillRect(seg.x + 4, topY + 12, seg.w - 8, bodyH - 12);
      g.fillStyle(0x1c1108, 0.45);
      g.fillRect(seg.x + 4, topY + 128, seg.w - 8, bodyH - 128);

      // Tile illustrated grassy cliff blocks cleanly cropped to exact segment width
      for (let bx = seg.x; bx < seg.x + seg.w; bx += stepW) {
        const remainW = seg.x + seg.w - bx;
        const tile = this.add
          .sprite(bx, topY, 'art_ground_grass_block')
          .setOrigin(0, 0.19)
          .setScale(blockScale)
          .setDepth(21);
        if (grassTint !== 0xffffff) tile.setTint(grassTint);
        if (remainW < blockW * blockScale) {
          tile.setCrop(0, 0, Math.max(8, remainW / blockScale), blockH);
        }
      }
    });

    // Animated Swamp / Canal Water Zones + Illustrated Cattails & Lilypads
    this.level.waterZones.forEach((wz) => {
      const bgWater = this.add.graphics().setDepth(16);
      const baseCol = wz.isToxic ? 0x4d7c0f : wz.isMustard ? 0xd97706 : wz.isLava ? 0xb91c1c : p.waterColor;
      bgWater.fillGradientStyle(baseCol, baseCol, 0x0b1f1c, 0x0b1f1c, 0.96);
      bgWater.fillRect(wz.x, wz.y, wz.w, wz.h);
      // Warm sunset reflection streaks across the water surface
      bgWater.fillStyle(p.waterHighlight, 0.18);
      for (let i = 0; i < 6; i++) {
        bgWater.fillEllipse(wz.x + wz.w * (0.15 + i * 0.14), wz.y + 22 + (i % 3) * 18, 76, 8);
      }

      const fgWater = this.add.graphics().setDepth(58);
      fgWater.fillStyle(baseCol, 0.36);
      fgWater.fillRect(wz.x, wz.y, wz.w, wz.h);
      fgWater.lineStyle(3.5, wz.isToxic ? 0xa3e635 : p.waterHighlight, 0.85);
      fgWater.lineBetween(wz.x, wz.y, wz.x + wz.w, wz.y);
      this.waterOverlays.push({ rect: fgWater, zone: wz });

      if (this.level.hasCattails) {
        this.add
          .sprite(wz.x + 36, wz.y + 18, 'art_cattails_lilypad')
          .setOrigin(0.5, 0.78)
          .setScale(0.72)
          .setDepth(59);
        this.add
          .sprite(wz.x + wz.w - 36, wz.y + 18, 'art_cattails_lilypad')
          .setOrigin(0.5, 0.78)
          .setScale(0.72)
          .setFlipX(true)
          .setDepth(59);
      }
    });

    // Boss Arena Boxing Ropes / Decorative Banner Post at Level End
    if (this.mapDef.id === 'backyard_boxing') {
      const rg = this.add.graphics().setDepth(19);
      const ax = this.level.bossArenaX + 20;
      const rx = this.level.bossArenaRightX - 20;
      const fy = this.level.surfaceY;
      [ax, rx].forEach((px) => {
        rg.fillStyle(0x475569, 1);
        rg.fillRect(px - 8, fy - 125, 16, 125);
        rg.lineStyle(3.5, 0x140d07, 1);
        rg.strokeRect(px - 8, fy - 125, 16, 125);
      });
      [0xef4444, 0xf8fafc, 0x2563eb].forEach((col, i) => {
        rg.lineStyle(5, col, 0.85);
        rg.lineBetween(ax, fy - 35 - i * 32, rx, fy - 35 - i * 32);
      });
    }
  }

  private buildPlatformsAndLadders(): void {
    this.level.platforms.forEach((def) => {
      const gfx = this.add.graphics().setDepth(23);
      const isBridge = def.kind === 'bridge';
      const texKey = isBridge ? 'art_wood_bridge' : 'art_wood_platform';
      const rawImg = this.textures.get(texKey).getSourceImage();
      const rawW = rawImg?.width || (isBridge ? 483 : 246);
      const rawH = rawImg?.height || 165;
      const targetH = def.kind === 'moving' || def.kind === 'sinking' ? 68 : isBridge ? 148 : 162;

      const sp = this.add
        .sprite(def.x, def.y, texKey)
        .setOrigin(0, 0.05)
        .setScale(def.w / rawW, targetH / rawH)
        .setDepth(22);

      if (def.kind === 'breakable') sp.setTint(0xfdba74);
      else if (def.kind === 'sinking') sp.setTint(0xa3e635);
      else if (def.kind === 'conveyor') sp.setTint(0x94a3b8);
      else if (def.kind === 'moving') sp.setTint(0xfde047);

      const rt: RuntimePlatform = {
        def,
        x: def.x,
        y: def.y,
        w: def.w,
        h: def.h,
        baseX: def.x,
        baseY: def.y,
        prevX: def.x,
        prevY: def.y,
        dir: 1,
        crumbleTimer: 0,
        respawnTimer: 0,
        sinkOffset: 0,
        stoodOn: false,
        gfx,
        sprites: [sp],
      };
      this.drawPlatformGraphic(rt);
      this.platforms.push(rt);
    });

    // Climbable Ladders
    const lg = this.add.graphics().setDepth(21);
    this.level.ladders.forEach((lad) => {
      lg.fillStyle(0x78350f, 1);
      lg.fillRect(lad.x - 16, lad.topY, 6, lad.bottomY - lad.topY);
      lg.fillRect(lad.x + 10, lad.topY, 6, lad.bottomY - lad.topY);
      lg.lineStyle(2.8, 0x140d07, 1);
      lg.strokeRect(lad.x - 16, lad.topY, 6, lad.bottomY - lad.topY);
      lg.strokeRect(lad.x + 10, lad.topY, 6, lad.bottomY - lad.topY);
      for (let ry = lad.topY + 18; ry < lad.bottomY - 8; ry += 24) {
        lg.fillStyle(0xb45309, 1);
        lg.fillRect(lad.x - 12, ry, 24, 5);
        lg.strokeRect(lad.x - 12, ry, 24, 5);
      }
    });
  }

  private drawPlatformGraphic(p: RuntimePlatform): void {
    const g = p.gfx;
    g.clear();
    const visible = p.respawnTimer <= 0;
    p.sprites.forEach((sp) => {
      sp.setVisible(visible);
      sp.setPosition(p.x, p.y);
    });
    if (!visible) return;

    if (p.def.kind === 'breakable') {
      g.lineStyle(2.6, 0xfef08a, 0.85);
      g.lineBetween(p.x + p.w * 0.3, p.y + 4, p.x + p.w * 0.36, p.y + 20);
      g.lineBetween(p.x + p.w * 0.68, p.y + 4, p.x + p.w * 0.62, p.y + 20);
    } else if (p.def.kind === 'conveyor') {
      g.lineStyle(2.5, 0x38bdf8, 0.85);
      for (let cx = p.x + 28; cx < p.x + p.w - 24; cx += 44) {
        g.lineBetween(cx, p.y + 10, cx + 10, p.y + 14);
        g.lineBetween(cx + 10, p.y + 14, cx, p.y + 18);
      }
    }
  }

  private buildPropsAndCollectibles(): void {
    this.level.props.forEach((pr) => {
      const fallbackScale =
        pr.key === 'art_crate'
          ? 0.45
          : pr.key === 'art_hay_bale'
            ? 0.58
            : pr.key === 'art_explosive_barrel'
              ? 0.46
              : 1;
      const s = pr.scale ?? fallbackScale;
      const sprite = this.add.sprite(pr.x, pr.y, pr.key).setOrigin(0.5, 0.96).setScale(s).setDepth(32);
      this.props.push({
        x: pr.x,
        y: pr.y - 32,
        w: 56,
        h: 62,
        hp: pr.hp ?? 35,
        maxHp: pr.hp ?? 35,
        destructible: pr.destructible ?? true,
        explosive: pr.explosive ?? false,
        secretWall: pr.secretWall ?? false,
        sprite,
        alive: true,
      });
    });

    this.level.eggs.forEach((eg, idx) => {
      const sp = this.add.sprite(eg.x, eg.y, 'art_golden_egg').setScale(0.42).setDepth(35);
      this.eggs.push({ x: eg.x, y: eg.y, collected: false, sprite: sp, bobPhase: idx * 0.9 });
    });

    this.level.checkpoints.forEach((cp) => {
      const sp = this.add.sprite(cp.x, cp.y, 'ss_checkpoint_off').setOrigin(0.5, 1).setDepth(28);
      this.checkpoints.push({ index: cp.index, x: cp.x, y: cp.y, activated: false, sprite: sp });
    });

    this.level.cages.forEach((cg) => {
      const sp = this.add.sprite(cg.x, cg.y, 'art_duck_cage').setOrigin(0.5, 0.96).setScale(0.48).setDepth(33);
      this.cages.push({ x: cg.x, y: cg.y - 26, freed: false, sprite: sp });
    });
  }

  private spawnLevelEnemies(): void {
    this.level.enemies.forEach((spDef) => {
      this.spawnEnemy(
        spDef.species,
        spDef.x,
        spDef.y,
        spDef.variant || 'normal',
        spDef.patrolMinX,
        spDef.patrolMaxX,
        spDef.inWater
      );
    });
  }

  private spawnEnemy(
    species: EnemySpecies,
    x: number,
    y: number,
    variant: EnemyVariant = 'normal',
    patrolMinX?: number,
    patrolMaxX?: number,
    inWater = false
  ): RuntimeEnemy {
    const def = ENEMIES[species];
    const diffMult =
      this.cfg.difficulty === 'pond_chill' ? 0.78 : this.cfg.difficulty === 'trash_nightmare' ? 1.45 : 1.0;
    const varMult = variant === 'elite' ? 1.85 : variant === 'armored' ? 1.4 : 1;
    const hp = Math.round(def.hp * diffMult * varMult);

    let key = `ss_enemy_${species}_0`;
    let baseScale = 1.0;
    let originY = 0.92;
    let facesRightByDefault = true;

    if (species === 'raccoon' || species === 'raccoon_armored') {
      key = 'art_raccoon_run_0';
      baseScale = species === 'raccoon_armored' ? 0.64 : 0.56;
      originY = 0.93;
      facesRightByDefault = false; // Raccoon sprites face LEFT
    } else if (species === 'alligator') {
      key = 'art_alligator_lurk';
      baseScale = 0.58;
      originY = 0.85;
      facesRightByDefault = false; // Alligator faces LEFT
    } else if (species === 'snake') {
      key = 'art_snake_coiled';
      baseScale = 0.48;
      originY = 0.94;
      facesRightByDefault = true;
    } else if (species === 'boar') {
      key = 'art_boar_charge';
      baseScale = 0.56;
      originY = 0.94;
      facesRightByDefault = true;
    } else if (species === 'hawk' || species === 'owl') {
      key = 'art_hawk_dive';
      baseScale = 0.54;
      originY = 0.72;
      facesRightByDefault = true;
    } else if (!this.textures.exists(key)) {
      key = `enemy_${species}_0`;
    }

    if (variant === 'elite') baseScale *= 1.16;
    const sprite = this.add.sprite(x, y, key).setOrigin(0.5, originY).setScale(baseScale).setDepth(42);
    if (species === 'raccoon_armored') sprite.setTint(0xdbeafe);

    const enemy: RuntimeEnemy = {
      id: this.enemyIdCounter++,
      species,
      variant,
      x,
      y,
      vx: -def.speed * 0.45,
      vy: 0,
      w: def.radius * 2,
      h: def.radius * 2,
      hp,
      maxHp: hp,
      damage: Math.round(def.damage * diffMult),
      speed: def.speed,
      xpValue: def.xpValue,
      facing: -1,
      grounded: false,
      inWater,
      patrolMinX: patrolMinX ?? x - 220,
      patrolMaxX: patrolMaxX ?? x + 220,
      aiTimer: Math.random() * 2,
      attackCd: 0.9 + Math.random() * 1.1,
      attackAnimTimer: 0,
      confusedTimer: 0,
      flashTimer: 0,
      animTimer: 0,
      frameIdx: 0,
      facesRightByDefault,
      baseScale,
      sprite,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  private getWeaponTextureKey(weaponId: string): string {
    if (weaponId === 'pond_punisher') return 'art_wep_shotgun';
    if (weaponId === 'pond_pistol') return 'art_wep_pistol';
    if (weaponId === 'quack_47' || weaponId === 'golden_egg_blaster') return 'art_wep_blaster';
    if (weaponId === 'rubber_duck_grenades') return 'art_wep_grenade';
    return `ss_wep_${weaponId}`;
  }

  private createPlayer(): void {
    const useIllustratedPete = this.charDef.id === 'quack_norris';
    const startKey = useIllustratedPete ? 'art_pete_idle_0' : `ss_char_${this.charDef.id}_idle_0`;
    const baseScale = useIllustratedPete ? 0.35 : 1;
    const scale = baseScale * (this.charDef.scale ?? 1);
    this.playerSprite = this.add
      .sprite(this.px, this.py, startKey)
      .setOrigin(0.5, 0.94)
      .setScale(scale)
      .setDepth(46);

    const activeWep = this.getActiveWeapon();
    const wepTex = this.getWeaponTextureKey(activeWep.id);
    this.weaponSprite = this.add
      .sprite(this.px + 14, this.py - 32, wepTex)
      .setOrigin(0.22, 0.5)
      .setScale(wepTex.startsWith('art_wep_') ? 0.42 : 1)
      .setVisible(!(useIllustratedPete && activeWep.id === 'pond_punisher'))
      .setDepth(47);

    this.muzzleSprite = this.add
      .sprite(this.px + 44, this.py - 38, 'art_muzzle_flash_0')
      .setOrigin(0.08, 0.5)
      .setScale(0.45)
      .setVisible(false)
      .setDepth(48);
  }

  private createWeatherEffects(): void {
    const s = SaveManager.get().settings;
    const count = s.reduceEffects || s.graphicsQuality === 'low' ? 12 : s.graphicsQuality === 'medium' ? 24 : 38;
    const color =
      this.mapDef.weather === 'blizzard'
        ? 0xf8fafc
        : this.mapDef.weather === 'fireflies'
          ? 0xd9f99d
          : this.mapDef.weather === 'smog'
            ? 0xf472b6
            : 0xfef08a;

    for (let i = 0; i < count; i++) {
      const arc = this.add
        .circle(
          Math.random() * this.scale.width,
          Math.random() * this.scale.height,
          this.mapDef.weather === 'blizzard' ? 3 : 2.3,
          color,
          this.mapDef.weather === 'blizzard' ? 0.8 : 0.65
        )
        .setScrollFactor(0)
        .setDepth(75);
      this.weatherDrops.push({
        gfx: arc,
        vx: this.mapDef.weather === 'blizzard' ? -65 - Math.random() * 45 : -18 + Math.random() * 36,
        vy: this.mapDef.weather === 'blizzard' ? 95 + Math.random() * 75 : -8 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private bindInput(): void {
    const kb = this.input.keyboard!;
    this.keys = {
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      R: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      Q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      ONE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      TWO: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      THREE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      FOUR: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      FIVE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE),
    };

    kb.on('keydown-ESC', () => {
      if (!this.runOver) {
        this.isPaused = !this.isPaused;
        GameBridge.onPauseRequested();
      }
    });
    kb.on('keydown-TAB', (e: KeyboardEvent) => {
      e.preventDefault();
      GameBridge.onOpenMapOverlay();
    });
    kb.on('keydown-R', () => this.startReload());
    kb.on('keydown-Q', () => this.triggerAbility());
    kb.on('keydown-E', () => this.tryInteract());
    kb.on('keydown-SHIFT', () => this.triggerDodge());
    kb.on('keydown-ONE', () => this.switchWeapon(0));
    kb.on('keydown-TWO', () => this.switchWeapon(1));
    kb.on('keydown-THREE', () => this.switchWeapon(2));
    kb.on('keydown-FOUR', () => this.switchWeapon(3));
    kb.on('keydown-FIVE', () => this.switchWeapon(4));
  }

  private registerBridgeHooks(): void {
    GameBridge.setPausedInPhaser = (paused) => {
      this.isPaused = paused;
    };
    GameBridge.applyUpgradeInPhaser = (upg) => {
      this.applyUpgrade(upg);
      this.isPaused = false;
    };
    GameBridge.triggerAbilityInPhaser = () => this.triggerAbility();
    GameBridge.triggerDodgeInPhaser = () => this.triggerDodge();
    GameBridge.triggerReloadInPhaser = () => this.startReload();
    GameBridge.triggerInteractInPhaser = () => this.tryInteract();
    GameBridge.triggerSecondaryInPhaser = () => this.fireSecondary();
    GameBridge.switchWeaponInPhaser = (idx) => this.switchWeapon(idx);
    GameBridge.grantMerchantHealOrBuff = (kind) => {
      if (kind === 'heal') this.hp = this.maxHp;
      else if (kind === 'ammo') {
        const w = this.getActiveWeapon();
        this.weaponMags[w.id] = w.magSize;
        this.weaponReserve[w.id] = (this.weaponReserve[w.id] || 0) + w.magSize * 4;
      } else {
        this.overdriveTimer = 18;
      }
      this.isPaused = false;
    };
  }

  private getActiveWeapon(): WeaponDef {
    return this.ownedWeapons[this.activeWeaponIdx] || this.ownedWeapons[0];
  }

  private switchWeapon(idx: number): void {
    if (idx < 0 || idx >= this.ownedWeapons.length) return;
    if (idx === this.activeWeaponIdx) return;
    this.activeWeaponIdx = idx;
    this.reloading = false;
    this.reloadTimer = 0;
    const w = this.getActiveWeapon();
    const wepTex = this.getWeaponTextureKey(w.id);
    this.weaponSprite.setTexture(wepTex);
    this.weaponSprite.setScale(wepTex.startsWith('art_wep_') ? 0.42 : 1);
    this.weaponSprite.setVisible(!(this.charDef.id === 'quack_norris' && w.id === 'pond_punisher'));
    SoundEngine.playReloadClick();
  }

  private startReload(): void {
    if (this.reloading) return;
    const w = this.getActiveWeapon();
    const cur = this.weaponMags[w.id] || 0;
    const res = this.weaponReserve[w.id] ?? 999;
    if (cur >= w.magSize || res <= 0) return;
    this.reloading = true;
    this.reloadTimer = w.reloadMs / 1000;
    SoundEngine.playReloadClick();
  }

  private triggerDodge(): void {
    if (this.dodgeCd > 0 || this.swallowedByBoss || this.isPaused || this.runOver) return;
    this.dodgeTimer = 0.24;
    this.invulnTimer = Math.max(this.invulnTimer, 0.28);
    this.dodgeCd = 1.1;
    this.pvx = this.pFacing * 560;
    this.spawnFloatingText(this.px, this.py - 56, 'DASH!', '#bae6fd');
    SoundEngine.playJump(true);
  }

  private triggerAbility(): void {
    if (this.abilityCd > 0 || this.isPaused || this.runOver) return;
    const save = SaveManager.get();
    const abil = ABILITIES_BY_ID[save.selectedAbility] || ABILITIES_BY_ID['quack_attack'];
    this.abilityCd = (this.abilityMaxCd * this.stats.cooldownMult) / 1000;
    SoundEngine.playQuack(0.9);

    if (abil.id === 'quack_attack' || abil.id === 'honk_blast') {
      // Shockwave blasts back nearby enemies and clears nearby bullets!
      this.spawnExplosion(this.px, this.py - 28, 220, 120 * this.stats.damageMult, 0xfacc15);
      this.projectiles = this.projectiles.filter((pr) => {
        if (!pr.fromPlayer && Phaser.Math.Distance.Between(pr.x, pr.y, this.px, this.py - 26) < 230) {
          pr.sprite.destroy();
          return false;
        }
        return true;
      });
    } else if (abil.id === 'feather_dash') {
      this.triggerDodge();
      this.stats.moveSpeedMult += 0.2;
      this.time.delayedCall(2500, () => {
        this.stats.moveSpeedMult = Math.max(1, this.stats.moveSpeedMult - 0.2);
      });
    } else {
      this.overdriveTimer = abil.durationMs / 1000;
      this.invulnTimer = Math.max(this.invulnTimer, 1.5);
    }
    this.spawnFloatingText(this.px, this.py - 70, `${abil.name.toUpperCase()}!`, '#facc15');
  }

  private tryInteract(): void {
    if (!this.nearbyCage) return;
    this.nearbyCage.freed = true;
    this.nearbyCage.sprite.setTexture('prop_duckling');
    this.ducklingsRescued += 1;
    this.coinsEarned += 45;
    this.breadEarned += 15;
    SoundEngine.playRareLoot();
    this.spawnFloatingText(this.nearbyCage.x, this.nearbyCage.y - 36, 'DUCKLING RESCUED! +45C', '#fde047');
    this.nearbyCage = null;
    this.nearbyPrompt = null;
  }

  private applyUpgrade(upg: UpgradeDef): void {
    switch (upg.statKey) {
      case 'damage':
        this.stats.damageMult += upg.value;
        break;
      case 'fireRate':
        this.stats.fireRateMult += upg.value;
        break;
      case 'moveSpeed':
        this.stats.moveSpeedMult += upg.value;
        break;
      case 'projectiles':
        this.stats.bonusProjectiles += upg.value;
        break;
      case 'ricochet':
        this.stats.ricochet += upg.value;
        break;
      case 'explosive':
        this.stats.explosiveBonus += upg.value;
        break;
      case 'crit':
        this.stats.critChance += upg.value;
        break;
      case 'regen':
        this.stats.regenPerSec += upg.value;
        break;
      case 'armor':
        this.maxArmor += upg.value;
        this.armor = this.maxArmor;
        break;
      case 'maxHp':
        this.maxHp += upg.value;
        this.hp = Math.min(this.maxHp, this.hp + upg.value);
        break;
      case 'cooldown':
        this.stats.cooldownMult = Math.max(0.45, this.stats.cooldownMult - upg.value);
        break;
      case 'pickupRadius':
        this.stats.pickupRadius += upg.value;
        break;
      case 'poison':
        this.stats.poisonLevel += upg.value;
        break;
      case 'fire':
        this.stats.fireLevel += upg.value;
        break;
      case 'lightning':
        this.stats.lightningLevel += upg.value;
        break;
      default:
        break;
    }
    const cur = this.getActiveWeapon();
    if (cur.evolutionTag === upg.statKey && !this.evolvedWeapons.has(cur.id)) {
      this.evolvedWeapons.add(cur.id);
      this.spawnFloatingText(this.px, this.py - 84, `EVOLVED: ${cur.evolvedName}!`, '#facc15');
      SoundEngine.playRareLoot();
    }
  }

  update(time: number, delta: number): void {
    const dt = Math.min(0.04, delta / 1000);
    this.animateEnvironment(time, dt);

    if (this.isPaused || this.runOver) return;
    this.elapsedSec += dt;

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
    if (this.dodgeCd > 0) this.dodgeCd -= dt;
    if (this.hurtAnimTimer > 0) this.hurtAnimTimer -= dt;
    if (this.shootAnimTimer > 0) this.shootAnimTimer -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;
    if (this.starInvincibleTimer > 0) this.starInvincibleTimer -= dt;
    if (this.overdriveTimer > 0) this.overdriveTimer -= dt;
    if (this.fireCooldownMs > 0) this.fireCooldownMs -= delta;
    if (this.abilityCd > 0) this.abilityCd = Math.max(0, this.abilityCd - dt);
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) this.muzzleSprite.setVisible(false);
    }
    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.streak = 0;
    }
    if (this.quipTimer > 0) {
      this.quipTimer -= dt;
      if (this.quipTimer <= 0) this.quipText = null;
    }

    if (this.stats.regenPerSec > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.stats.regenPerSec * dt);
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.finishReload();
      }
    }

    this.updatePlatforms(dt, time);
    this.updatePlayer(dt);
    this.updateCombatInput(dt);
    this.updateProjectiles(dt);
    this.updateCasings(dt);
    this.updateEnemies(dt, time);
    this.updateBoss(dt, time);
    this.updatePickupsAndTriggers(dt, time);
    this.updateChaosAndEndless(dt);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private animateEnvironment(time: number, dt: number): void {
    this.windmillBlades.forEach((b) => {
      b.rotation += dt * 0.85;
    });
    this.clouds.forEach((c) => {
      c.obj.x -= c.speed * dt;
      if (c.obj.x < -180) c.obj.x = this.scale.width + 240;
    });
    this.weatherDrops.forEach((w) => {
      w.gfx.x += (w.vx + Math.sin(time * 0.002 + w.phase) * 14) * dt;
      w.gfx.y += w.vy * dt;
      if (w.gfx.y > this.scale.height + 20) w.gfx.y = -15;
      if (w.gfx.x < -20) w.gfx.x = this.scale.width + 15;
      if (w.gfx.x > this.scale.width + 20) w.gfx.x = -15;
    });
    this.eggs.forEach((eg) => {
      if (!eg.collected) {
        eg.sprite.y = eg.y + Math.sin(time * 0.005 + eg.bobPhase) * 6;
      }
    });
  }

  private updatePlatforms(dt: number, time: number): void {
    this.platforms.forEach((p) => {
      p.prevX = p.x;
      p.prevY = p.y;

      if (p.respawnTimer > 0) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.crumbleTimer = 0;
          this.drawPlatformGraphic(p);
        }
        return;
      }

      if (p.def.kind === 'moving') {
        const spd = p.def.speed ?? 85;
        if (p.def.moveDx) {
          p.x += p.dir * spd * dt;
          if (p.x > p.baseX + p.def.moveDx) {
            p.x = p.baseX + p.def.moveDx;
            p.dir = -1;
          } else if (p.x < p.baseX) {
            p.x = p.baseX;
            p.dir = 1;
          }
        }
        if (p.def.moveDy) {
          p.y += p.dir * spd * dt;
          const minY = Math.min(p.baseY, p.baseY + p.def.moveDy);
          const maxY = Math.max(p.baseY, p.baseY + p.def.moveDy);
          if (p.y < minY) {
            p.y = minY;
            p.dir = 1;
          } else if (p.y > maxY) {
            p.y = maxY;
            p.dir = -1;
          }
        }
        this.drawPlatformGraphic(p);
      }

      if (p.def.kind === 'breakable' && p.stoodOn) {
        p.crumbleTimer += dt;
        p.x = p.baseX + Math.sin(time * 0.06) * 3;
        this.drawPlatformGraphic(p);
        if (p.crumbleTimer > 0.68) {
          p.respawnTimer = 4.0;
          p.stoodOn = false;
          this.drawPlatformGraphic(p);
        }
      }

      if (p.def.kind === 'sinking') {
        if (p.stoodOn) {
          p.sinkOffset = Math.min(48, p.sinkOffset + 42 * dt);
        } else {
          p.sinkOffset = Math.max(0, p.sinkOffset - 32 * dt);
        }
        p.y = p.baseY + p.sinkOffset;
        this.drawPlatformGraphic(p);
      }
      p.stoodOn = false;
    });
  }

  private getWaterZoneAt(x: number, y: number): WaterZone | null {
    for (const wz of this.level.waterZones) {
      if (x >= wz.x && x <= wz.x + wz.w && y >= wz.y) {
        return wz;
      }
    }
    return null;
  }

  private isOverSolidGround(x: number): { onGround: boolean; surfaceY: number } {
    for (const seg of this.level.groundSegments) {
      if (x >= seg.x - 10 && x <= seg.x + seg.w + 10) {
        return { onGround: true, surfaceY: seg.y };
      }
    }
    return { onGround: false, surfaceY: 9999 };
  }

  private updatePlayer(dt: number): void {
    if (this.swallowedByBoss) return;

    const mob = GameBridge.mobileInput;
    const goLeft = this.keys.A.isDown || this.keys.LEFT.isDown || mob.left || mob.moveX < -0.25;
    const goRight = this.keys.D.isDown || this.keys.RIGHT.isDown || mob.right || mob.moveX > 0.25;
    const goUp = this.keys.W.isDown || this.keys.UP.isDown || mob.up || mob.moveY < -0.4;
    const goDown = this.keys.S.isDown || this.keys.DOWN.isDown || mob.down || mob.moveY > 0.45;

    const jumpKeyDown = this.keys.W.isDown || this.keys.UP.isDown || this.keys.SPACE.isDown || mob.jumpHeld;
    const jumpJustPressed = (jumpKeyDown && !this.prevJumpKeyDown) || mob.jumpQueued;
    this.prevJumpKeyDown = jumpKeyDown;
    mob.jumpQueued = false;

    if (jumpJustPressed) {
      this.jumpBufferTimer = 0.13;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }

    if (this.dropThroughTimer > 0) this.dropThroughTimer -= dt;

    // Check Ladder overlap
    const nearLadder = this.level.ladders.find(
      (l) => Math.abs(this.px - l.x) < 28 && this.py >= l.topY - 6 && this.py <= l.bottomY + 14
    );
    if (nearLadder && (goUp || goDown)) {
      this.pOnLadder = true;
      this.airJumpsLeft = 1;
    } else if (!nearLadder) {
      this.pOnLadder = false;
    }

    const boostMult = this.speedBoostTimer > 0 ? 1.38 : 1;
    const runMaxSpeed = Math.max(245, this.charDef.moveSpeed * 1.48) * this.stats.moveSpeedMult * boostMult;
    this.pCrouching = goDown && this.pGrounded && !this.pOnLadder;

    if (this.dodgeTimer <= 0) {
      let targetVx = 0;
      if (goLeft) targetVx -= runMaxSpeed * (this.pCrouching ? 0.55 : 1);
      if (goRight) targetVx += runMaxSpeed * (this.pCrouching ? 0.55 : 1);
      if (targetVx !== 0) {
        this.pFacing = targetVx > 0 ? 1 : -1;
      }
      const accel = this.pGrounded ? 18 : 11;
      this.pvx = Phaser.Math.Linear(this.pvx, targetVx, Math.min(1, dt * accel));
    }

    // Water Check
    const wz = this.getWaterZoneAt(this.px, this.py);
    this.pInWater = Boolean(wz);
    if (this.pInWater && !this.wasInWater) {
      SoundEngine.playSplash();
      this.airJumpsLeft = 1;
    }
    this.wasInWater = this.pInWater;
    if (wz && (wz.isToxic || wz.isLava) && this.invulnTimer <= 0) {
      this.damagePlayer(wz.isLava ? 16 : 8, 0);
    }

    // Vertical Physics: Ladder / Swim / Normal Gravity
    if (this.pOnLadder && nearLadder) {
      this.px = Phaser.Math.Linear(this.px, nearLadder.x, 0.25);
      this.pvy = goUp ? -240 : goDown ? 240 : 0;
      if (jumpJustPressed) {
        this.pOnLadder = false;
        this.pvy = JUMP_VELOCITY * 0.9;
        SoundEngine.playJump(false);
      }
    } else if (this.pInWater) {
      this.pvy += SWIM_GRAVITY * dt;
      if (goUp || jumpJustPressed) {
        this.pvy = -310;
      } else if (goDown) {
        this.pvy = 240;
      }
      this.pvy = Phaser.Math.Clamp(this.pvy, -360, 260);
    } else {
      this.pvy += GRAVITY * dt;
      if (this.pvy > 980) this.pvy = 980;
    }

    // Drop through one-way platforms
    if (this.pCrouching && jumpJustPressed) {
      this.dropThroughTimer = 0.24;
      this.pGrounded = false;
      this.jumpBufferTimer = 0;
    } else if (this.jumpBufferTimer > 0 && !this.pOnLadder && !this.pInWater) {
      if (this.pGrounded || this.coyoteTimer > 0) {
        this.pvy = JUMP_VELOCITY;
        this.pGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.airJumpsLeft = 1;
        SoundEngine.playJump(false);
      } else if (this.airJumpsLeft > 0) {
        this.pvy = DOUBLE_JUMP_VELOCITY;
        this.airJumpsLeft -= 1;
        this.jumpBufferTimer = 0;
        SoundEngine.playJump(true);
        this.spawnFeatherPuff(this.px, this.py - 12);
      }
    }

    const prevPy = this.py;
    this.px += this.pvx * dt;
    this.py += this.pvy * dt;

    // Horizontal Clamp (keep inside Boss Arena once triggered!)
    const minX = this.bossTriggered ? this.level.bossArenaX + 28 : 26;
    const maxX = this.bossTriggered ? this.level.bossArenaRightX - 28 : this.level.worldWidth - 26;
    this.px = Phaser.Math.Clamp(this.px, minX, maxX);

    // Collide with Underground Room Floors & Ceilings
    let landed = false;
    const activeRoom = this.level.undergroundRooms.find(
      (r) => this.px >= r.x && this.px <= r.x + r.w && prevPy >= r.y - 8
    );

    if (activeRoom) {
      const floorY = activeRoom.y + activeRoom.h - 24;
      if (this.pvy >= 0 && this.py >= floorY) {
        this.py = floorY;
        this.pvy = 0;
        landed = true;
      }
    } else {
      // Solid Surface Ground Check
      const gCheck = this.isOverSolidGround(this.px);
      if (gCheck.onGround && prevPy <= gCheck.surfaceY + 18 && this.py >= gCheck.surfaceY && this.pvy >= 0 && !this.pOnLadder) {
        this.py = gCheck.surfaceY;
        this.pvy = 0;
        landed = true;
      }
    }

    // One-Way Platform Collisions (including moving, breakable, sinking, conveyor)
    if (!landed && this.pvy >= 0 && this.dropThroughTimer <= 0 && !this.pOnLadder) {
      for (const plat of this.platforms) {
        if (plat.respawnTimer > 0) continue;
        if (this.px >= plat.x - 12 && this.px <= plat.x + plat.w + 12) {
          if (prevPy <= plat.prevY + 14 && this.py >= plat.y) {
            this.py = plat.y;
            this.pvy = 0;
            landed = true;
            plat.stoodOn = true;
            // Carry Pete along moving/conveyor platforms!
            this.px += plat.x - plat.prevX;
            if (plat.def.kind === 'conveyor' && plat.def.conveyorSpeed) {
              this.px += plat.def.conveyorSpeed * dt;
            }
            break;
          }
        }
      }
    }

    // Pitfall safety inside deep water abyss
    if (this.py > this.level.worldHeight - 16) {
      this.damagePlayer(25, 0);
      if (!this.runOver) {
        this.px = this.respawnX;
        this.py = this.respawnY;
        this.pvx = 0;
        this.pvy = 0;
      }
    }

    this.pGrounded = landed;
    if (landed) {
      this.coyoteTimer = 0.11;
      this.airJumpsLeft = 1;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    // Boss Arena Trigger
    if (!this.bossTriggered && !this.cfg.bossOnly && this.px >= this.level.bossArenaX + 60) {
      this.triggerBossEncounter();
    }

    // Footstep sound & Pose Animation
    if (this.pGrounded && Math.abs(this.pvx) > 45) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 0.25;
      }
    }

    // Dynamically frame Underground Secret Rooms vs Surface 16:9 Landscape View!
    const cam = this.cameras.main;
    if (activeRoom) {
      cam.setBounds(0, 230, this.level.worldWidth, this.level.worldHeight - 230);
      cam.setFollowOffset(-140, 20);
    } else {
      cam.setBounds(0, 230, this.level.worldWidth, this.level.worldHeight - 230);
      cam.setFollowOffset(-195, 145);
    }

    this.updatePlayerVisuals(dt);
    this.visitedCells.add(`${Math.floor((this.px / this.level.worldWidth) * 10)},0`);
  }

  private updatePlayerVisuals(dt: number): void {
    this.playerAnimTimer += dt;
    if (this.playerAnimTimer > 0.1) {
      this.playerAnimTimer = 0;
      this.playerRunFrame = (this.playerRunFrame + 1) % 4;
    }

    const useIllustratedPete = this.charDef.id === 'quack_norris';
    if (useIllustratedPete) {
      let artKey = `art_pete_idle_${this.playerRunFrame}`;
      if (this.hurtAnimTimer > 0) artKey = 'art_pete_hurt';
      else if (this.pInWater) artKey = 'art_pete_swim';
      else if (this.pCrouching) artKey = 'art_pete_crouch';
      else if (!this.pGrounded) artKey = this.pvy < 0 ? 'art_pete_jump' : 'art_pete_fall';
      else if (this.shootAnimTimer > 0) artKey = 'art_pete_shoot';
      else if (Math.abs(this.pvx) > 35) artKey = `art_pete_run_${this.playerRunFrame}`;

      if (this.textures.exists(artKey) && this.playerSprite.texture.key !== artKey) {
        this.playerSprite.setTexture(artKey);
      }
    } else {
      let pose: DuckPose = 'idle_0';
      if (this.hurtAnimTimer > 0) pose = 'hurt';
      else if (this.pInWater) pose = this.playerRunFrame % 2 === 0 ? 'swim_0' : 'swim_1';
      else if (this.pCrouching) pose = 'crouch';
      else if (!this.pGrounded) pose = this.pvy < 0 ? 'jump' : 'fall';
      else if (Math.abs(this.pvx) > 35) pose = `run_${this.playerRunFrame}` as DuckPose;
      else pose = this.playerRunFrame % 2 === 0 ? 'idle_0' : 'idle_1';

      const texKey = `ss_char_${this.charDef.id}_${pose}`;
      if (this.textures.exists(texKey) && this.playerSprite.texture.key !== texKey) {
        this.playerSprite.setTexture(texKey);
      }
    }

    this.playerSprite.setPosition(this.px, this.py);
    this.playerSprite.setFlipX(this.pFacing < 0);

    if (this.starInvincibleTimer > 0) {
      const shimmer = [0xfef08a, 0x38bdf8, 0xf472b6][Math.floor(this.elapsedSec * 12) % 3];
      this.playerSprite.setTint(shimmer).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (this.invulnTimer > 0 && Math.floor(this.elapsedSec * 18) % 2 === 0) {
      this.playerSprite.setAlpha(0.55);
    } else {
      this.playerSprite.setAlpha(1).setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    }

    // Position Equipped Weapon Sprite + Muzzle Flash right at the barrel tip!
    const activeWep = this.getActiveWeapon();
    const showOverlayWeapon = !(useIllustratedPete && activeWep.id === 'pond_punisher');
    const shoulderY = this.py - (this.pCrouching ? 24 : 38);
    const cos = Math.cos(this.aimAngle);
    const sin = Math.sin(this.aimAngle);
    this.weaponSprite.setVisible(showOverlayWeapon && !this.swallowedByBoss);
    this.weaponSprite.setPosition(this.px + cos * 14, shoulderY);
    this.weaponSprite.setFlipY(cos < 0);
    this.weaponSprite.setRotation(this.aimAngle);

    if (this.muzzleTimer > 0) {
      const barrelDist = showOverlayWeapon ? 46 : 44;
      this.muzzleSprite.setPosition(this.px + cos * barrelDist, shoulderY + sin * barrelDist);
      this.muzzleSprite.setRotation(this.aimAngle);
    }
  }

  private updateCombatInput(_dt: number): void {
    const mob = GameBridge.mobileInput;
    const pointer = this.input.activePointer;
    const settings = SaveManager.get().settings;

    // Determine Aim Angle (Touch Aim Stick > Mouse Aim on Desktop > Facing Direction)
    if (mob.aimActive && (Math.abs(mob.aimX) > 0.15 || Math.abs(mob.aimY) > 0.15)) {
      this.aimAngle = Math.atan2(mob.aimY, mob.aimX);
      if (Math.abs(mob.aimX) > 0.2) this.pFacing = mob.aimX >= 0 ? 1 : -1;
    } else if (!mob.fireHeld && !mob.left && !mob.right && pointer.position && !this.isTouchPrimary()) {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.aimAngle = Math.atan2(worldPt.y - (this.py - 32), worldPt.x - this.px);
      this.pFacing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
    } else {
      // Optional auto-aim snap to nearby enemy in Casual mode or when setting enabled
      let snapped = false;
      if (settings.autoAim || settings.controlMode === 'casual') {
        const nearest = this.findNearestTarget(480);
        if (nearest) {
          this.aimAngle = Math.atan2(nearest.y - (this.py - 32), nearest.x - this.px);
          snapped = true;
        }
      }
      if (!snapped) {
        this.aimAngle = this.pFacing >= 0 ? 0 : Math.PI;
      }
    }

    const mouseDown = pointer.isDown && !this.isTouchPrimary();
    const wantsFire = mob.fireHeld || mob.firing || mob.manualFire || mouseDown;
    const wantsSecondary = mob.secondaryFiring || (pointer.rightButtonDown() && !this.isTouchPrimary());

    if (wantsSecondary) {
      this.fireSecondary();
    } else if (wantsFire) {
      this.fireWeapon();
    }
  }

  private isTouchPrimary(): boolean {
    const mc = SaveManager.get().settings.mobileControls;
    return mc === 'on' || (mc === 'auto' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
  }

  private findNearestTarget(maxDist: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestDist = maxDist;
    for (const e of this.enemies) {
      const d = Phaser.Math.Distance.Between(this.px, this.py - 28, e.x, e.y - 24);
      if (d < bestDist) {
        bestDist = d;
        best = { x: e.x, y: e.y - 24 };
      }
    }
    if (this.activeBoss) {
      const d = Phaser.Math.Distance.Between(this.px, this.py - 28, this.activeBoss.x, this.activeBoss.y - 36);
      if (d < bestDist + 140) {
        best = { x: this.activeBoss.x, y: this.activeBoss.y - 36 };
      }
    }
    return best;
  }

  private fireWeapon(): void {
    if (this.reloading || this.fireCooldownMs > 0 || this.swallowedByBoss) return;
    const w = this.getActiveWeapon();
    const mag = this.weaponMags[w.id] ?? 0;
    if (mag <= 0) {
      this.startReload();
      return;
    }

    this.weaponMags[w.id] = mag - 1;
    const rateBoost = this.overdriveTimer > 0 ? 1.55 : 1;
    this.fireCooldownMs = w.fireRateMs / (this.stats.fireRateMult * rateBoost);

    const shoulderY = this.py - (this.pCrouching ? 24 : 34);
    const totalPellets = w.pellets + this.stats.bonusProjectiles;
    const evolved = this.evolvedWeapons.has(w.id);

    for (let i = 0; i < totalPellets; i++) {
      const spread = Phaser.Math.DegToRad((Math.random() - 0.5) * w.spreadDeg);
      const ang = this.aimAngle + spread;
      this.spawnPlayerProjectile(w, ang, this.px + Math.cos(ang) * 34, shoulderY + Math.sin(ang) * 34, evolved);
    }

    // Visual Muzzle Flash & Flying Brass Casing!
    this.shootAnimTimer = 0.14;
    this.muzzleToggle = (this.muzzleToggle + 1) % 2;
    this.muzzleSprite
      .setTexture(`art_muzzle_flash_${this.muzzleToggle}`)
      .setVisible(true)
      .setScale(w.fireType === 'shotgun' ? 0.48 : 0.34);
    this.muzzleTimer = 0.065;
    this.spawnBrassCasing(this.px + Math.cos(this.aimAngle) * 16, shoulderY - 4);
    SoundEngine.playShoot(w.fireType);

    if (w.fireType === 'shotgun' || w.fireType === 'nuke') {
      this.triggerScreenShake(w.fireType === 'nuke' ? 0.012 : 0.004, 80);
    }
    if (this.weaponMags[w.id] === 0) {
      this.startReload();
    }
  }

  private fireSecondary(): void {
    if (this.reloading || this.fireCooldownMs > 0 || this.swallowedByBoss) return;
    const w = this.getActiveWeapon();
    const mag = this.weaponMags[w.id] ?? 0;
    const cost = Math.min(mag, 3);
    if (cost <= 0) {
      this.startReload();
      return;
    }
    this.weaponMags[w.id] = mag - cost;
    this.fireCooldownMs = (w.fireRateMs * 1.45) / this.stats.fireRateMult;
    const shoulderY = this.py - (this.pCrouching ? 24 : 38);
    const count = Math.max(3, w.pellets + 2);
    for (let i = 0; i < count; i++) {
      const spread = Phaser.Math.DegToRad((i - (count - 1) / 2) * 8);
      this.spawnPlayerProjectile(w, this.aimAngle + spread, this.px + 20 * this.pFacing, shoulderY, true);
    }
    this.shootAnimTimer = 0.16;
    this.muzzleToggle = (this.muzzleToggle + 1) % 2;
    this.muzzleSprite.setTexture(`art_muzzle_flash_${this.muzzleToggle}`).setVisible(true).setScale(0.54);
    this.muzzleTimer = 0.085;
    SoundEngine.playShoot(w.fireType);
    this.triggerScreenShake(0.006, 95);
  }

  private spawnPlayerProjectile(
    w: WeaponDef,
    ang: number,
    x: number,
    y: number,
    evolved: boolean
  ): void {
    const tex =
      w.fireType === 'bouncing'
        ? 'proj_egg'
        : w.fireType === 'grenade'
          ? 'proj_rubber_duck'
          : w.fireType === 'feather'
            ? 'proj_feather'
            : w.fireType === 'explosive' || w.fireType === 'nuke'
              ? 'proj_bread'
              : w.fireType === 'melee'
                ? 'proj_fish'
                : 'proj_bullet';

    const sp = this.add.sprite(x, y, tex).setRotation(ang).setDepth(49);
    if (w.id === 'golden_egg_blaster') sp.setTint(0xfacc15);
    if (w.id === 'quack_cannon') sp.setTint(0xc084fc).setScale(1.35);

    const hasGravity = w.fireType === 'bouncing' || w.fireType === 'grenade' || w.fireType === 'explosive';
    const spd = w.projectileSpeed;
    const dmg = w.damage * this.stats.damageMult * (evolved ? 1.35 : 1);

    this.projectiles.push({
      fromPlayer: true,
      weaponId: w.id,
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (hasGravity ? 110 : 0),
      damage: dmg,
      knockback: w.knockback,
      radius: w.fireType === 'nuke' ? 18 : w.fireType === 'melee' ? 42 : 10,
      gravity: hasGravity ? 760 : 0,
      bouncesLeft: w.fireType === 'bouncing' || w.fireType === 'grenade' ? 3 + this.stats.ricochet : this.stats.ricochet,
      pierceLeft: w.fireType === 'laser' || w.fireType === 'omega' || w.id === 'golden_egg_blaster' ? 4 : 0,
      explosiveRadius:
        w.fireType === 'nuke'
          ? 160 + this.stats.explosiveBonus
          : w.fireType === 'grenade' || w.fireType === 'explosive'
            ? 95 + this.stats.explosiveBonus
            : this.stats.explosiveBonus,
      confuse: w.fireType === 'confuse',
      critChance: this.stats.critChance + w.critBonus,
      life: w.fireType === 'melee' ? 0.18 : w.range / Math.max(200, spd) + 0.15,
      sprite: sp,
      hitIds: new Set(),
    });
  }

  private spawnEnemyProjectile(x: number, y: number, vx: number, vy: number, damage: number, tex = 'proj_enemy', gravity = 0): void {
    const sp = this.add.sprite(x, y, tex).setDepth(49);
    this.projectiles.push({
      fromPlayer: false,
      x,
      y,
      vx,
      vy,
      damage,
      knockback: 180,
      radius: 10,
      gravity,
      bouncesLeft: tex === 'proj_tomato' ? 1 : 0,
      pierceLeft: 0,
      explosiveRadius: 0,
      confuse: false,
      critChance: 0,
      life: 3.2,
      sprite: sp,
      hitIds: new Set(),
    });
  }

  private spawnBrassCasing(x: number, y: number): void {
    if (SaveManager.get().settings.reduceEffects) return;
    const sp = this.add.sprite(x, y, 'art_shell_casing_0').setScale(0.22).setDepth(45);
    this.casings.push({
      x,
      y,
      vx: -this.pFacing * (95 + Math.random() * 85),
      vy: -195 - Math.random() * 90,
      rotSpeed: (Math.random() > 0.5 ? 1 : -1) * 14,
      life: 1.1,
      sprite: sp,
    });
  }

  private updateCasings(dt: number): void {
    this.casings = this.casings.filter((c) => {
      c.life -= dt;
      c.vy += 900 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y >= this.level.surfaceY - 2 && c.vy > 0) {
        c.y = this.level.surfaceY - 2;
        c.vy *= -0.45;
        c.vx *= 0.65;
      }
      c.sprite.setPosition(c.x, c.y);
      c.sprite.rotation += c.rotSpeed * dt;
      c.sprite.setAlpha(Math.min(1, c.life * 2));
      if (c.life <= 0) {
        c.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  private finishReload(): void {
    this.reloading = false;
    const w = this.getActiveWeapon();
    const cur = this.weaponMags[w.id] ?? 0;
    const need = w.magSize - cur;
    const res = this.weaponReserve[w.id] ?? 999;
    const take = w.id === 'pond_pistol' ? need : Math.min(need, res);
    this.weaponMags[w.id] = cur + take;
    if (w.id !== 'pond_pistol') {
      this.weaponReserve[w.id] = Math.max(0, res - take);
    }
    SoundEngine.playReloadClick();
  }

  private updateProjectiles(dt: number): void {
    const alive: RuntimeProjectile[] = [];
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.life <= 0) {
        if (pr.explosiveRadius > 0 && pr.fromPlayer) {
          this.spawnExplosion(pr.x, pr.y, pr.explosiveRadius, pr.damage, 0xf97316);
        }
        pr.sprite.destroy();
        continue;
      }

      // Josh Mega Gulp swallows player bullets!
      if (
        pr.fromPlayer &&
        this.activeBoss &&
        this.activeBoss.def.style === 'throat_goat_josh' &&
        (this.activeBoss.state === 'gulp_suck' || this.activeBoss.state === 'gulp_windup')
      ) {
        const d = Phaser.Math.Distance.Between(pr.x, pr.y, this.activeBoss.x, this.activeBoss.y - 40);
        if (d < 220) {
          const ang = Math.atan2(this.activeBoss.y - 40 - pr.y, this.activeBoss.x - pr.x);
          pr.vx += Math.cos(ang) * 1400 * dt;
          pr.vy += Math.sin(ang) * 1400 * dt;
          if (d < 46) {
            pr.sprite.destroy();
            continue;
          }
        }
      }

      pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      // Ground bounce
      const gCheck = this.isOverSolidGround(pr.x);
      if (gCheck.onGround && pr.y >= gCheck.surfaceY - 4 && pr.vy > 0) {
        if (pr.bouncesLeft > 0) {
          pr.bouncesLeft -= 1;
          pr.y = gCheck.surfaceY - 6;
          pr.vy = -Math.abs(pr.vy) * 0.65;
          if (pr.weaponId === 'rubber_duck_grenades') SoundEngine.playSqueak();
        } else {
          if (pr.explosiveRadius > 0 && pr.fromPlayer) {
            this.spawnExplosion(pr.x, pr.y, pr.explosiveRadius, pr.damage, 0xf97316);
          }
          pr.sprite.destroy();
          continue;
        }
      }

      pr.sprite.setPosition(pr.x, pr.y);
      pr.sprite.setRotation(Math.atan2(pr.vy, pr.vx));

      let consumed = false;

      if (pr.fromPlayer) {
        // Destructible Crates, Secret Walls & Explosive Barrels
        for (const prop of this.props) {
          if (!prop.alive) continue;
          if (Math.abs(pr.x - prop.x) < 28 && Math.abs(pr.y - prop.y) < 34) {
            prop.hp -= pr.damage;
            if (prop.hp <= 0) {
              this.destroyProp(prop);
            }
            if (pr.pierceLeft > 0) pr.pierceLeft -= 1;
            else {
              consumed = true;
              break;
            }
          }
        }

        // Hit Enemies
        if (!consumed) {
          for (const e of this.enemies) {
            if (pr.hitIds.has(e.id)) continue;
            if (Math.abs(pr.x - e.x) < e.w * 0.65 && Math.abs(pr.y - (e.y - e.h * 0.45)) < e.h * 0.68) {
              pr.hitIds.add(e.id);
              const isCrit = Math.random() < pr.critChance;
              let dmg = pr.damage * (isCrit ? 1.85 : 1);
              // Armored enemies reduce weak horizontal hits from the front
              if ((e.species === 'raccoon_armored' || e.species === 'turtle') && Math.sign(pr.vx) !== e.facing && pr.explosiveRadius <= 0) {
                dmg *= 0.55;
              }
              this.damageEnemy(e, dmg, Math.sign(pr.vx) * pr.knockback, isCrit, pr.weaponId);
              if (pr.confuse) e.confusedTimer = 4.0;
              if (pr.explosiveRadius > 0) {
                this.spawnExplosion(pr.x, pr.y, pr.explosiveRadius, pr.damage * 0.85, 0xf97316);
              }
              if (pr.pierceLeft > 0) pr.pierceLeft -= 1;
              else {
                consumed = true;
                break;
              }
            }
          }
        }

        // Hit Boss
        if (!consumed && this.activeBoss && !this.bossDefeated) {
          const b = this.activeBoss;
          if (Math.abs(pr.x - b.x) < b.def.radius + 16 && Math.abs(pr.y - (b.y - 46)) < b.def.radius + 36) {
            const isCrit = Math.random() < pr.critChance;
            const dmg = pr.damage * (isCrit ? 1.8 : 1);
            this.damageBoss(dmg, isCrit, pr.weaponId);
            if (pr.explosiveRadius > 0) {
              this.spawnExplosion(pr.x, pr.y, pr.explosiveRadius, pr.damage * 0.7, 0xf97316);
            }
            consumed = true;
          }
        }
      } else {
        // Enemy projectile vs Pete!
        const pCenterY = this.py - (this.pCrouching ? 18 : 30);
        const hitH = this.pCrouching ? 20 : 32;
        if (Math.abs(pr.x - this.px) < 20 && Math.abs(pr.y - pCenterY) < hitH) {
          this.damagePlayer(pr.damage, Math.sign(pr.vx) * 200);
          consumed = true;
        }
      }

      if (consumed) {
        pr.sprite.destroy();
      } else {
        alive.push(pr);
      }
    }
    this.projectiles = alive;
  }

  private destroyProp(prop: RuntimeProp): void {
    prop.alive = false;
    prop.sprite.destroy();
    if (prop.explosive) {
      this.spawnExplosion(prop.x, prop.y, 175, 130, 0xef4444);
      SoundEngine.playExplosion(true);
      this.triggerScreenShake(0.015, 220);
    } else if (prop.secretWall) {
      this.secretsFound += 1;
      SoundEngine.playRareLoot();
      this.spawnFloatingText(prop.x, prop.y - 26, 'SECRET STASH FOUND!', '#facc15');
      this.spawnPickup('invincible', prop.x, prop.y - 10, 1);
      this.spawnPickup('health', prop.x + 25, prop.y - 10, 40);
    } else {
      SoundEngine.playExplosion(false);
      // Random crate loot
      const r = this.rng();
      if (r < 0.32) this.spawnPickup('ammo', prop.x, prop.y - 10, 16);
      else if (r < 0.56) this.spawnPickup('health', prop.x, prop.y - 10, 28);
      else if (r < 0.72) this.spawnPickup('speed', prop.x, prop.y - 10, 1);
      else if (r < 0.85) this.spawnPickup('upgrade', prop.x, prop.y - 10, 1);
      else this.spawnPickup('coin', prop.x, prop.y - 10, 15);
    }
  }

  private spawnExplosion(x: number, y: number, radius: number, damage: number, tintColor: number): void {
    const exp = this.add.sprite(x, y, 'art_explosion').setDepth(60).setScale(0.32);
    if (tintColor !== 0xef4444 && tintColor !== 0xf97316) exp.setTint(tintColor).setTintMode(Phaser.TintModes.MULTIPLY);
    this.tweens.add({
      targets: exp,
      scale: radius / 58,
      alpha: 0,
      duration: 280,
      onComplete: () => exp.destroy(),
    });
    // Billowing smoke puffs
    if (!SaveManager.get().settings.reduceEffects) {
      for (let i = 0; i < 4; i++) {
        const sm = this.add
          .sprite(x + (Math.random() - 0.5) * 38, y + (Math.random() - 0.5) * 24, 'art_smoke_puff')
          .setScale(0.32)
          .setDepth(59);
        this.tweens.add({
          targets: sm,
          y: sm.y - 34 - Math.random() * 24,
          x: sm.x + (Math.random() - 0.5) * 32,
          scale: 0.58,
          alpha: 0,
          duration: 460,
          onComplete: () => sm.destroy(),
        });
      }
    }
    SoundEngine.playExplosion(radius > 130);

    // Damage all enemies in radius
    this.enemies.forEach((e) => {
      const d = Phaser.Math.Distance.Between(x, y, e.x, e.y - 24);
      if (d <= radius) {
        const kb = (e.x >= x ? 1 : -1) * 320;
        this.damageEnemy(e, damage, kb, false);
      }
    });
    if (this.activeBoss && Phaser.Math.Distance.Between(x, y, this.activeBoss.x, this.activeBoss.y - 40) <= radius + 40) {
      this.damageBoss(damage * 0.85, false);
    }
  }

  private damageEnemy(e: RuntimeEnemy, dmg: number, kbX: number, isCrit: boolean, weaponId?: string): void {
    const roundDmg = Math.round(dmg);
    this.maxDamage = Math.max(this.maxDamage, roundDmg);
    e.hp -= roundDmg;
    e.flashTimer = 0.11;
    e.vx += kbX * 0.55;
    if (e.species === 'raccoon' || e.species === 'raccoon_armored') {
      e.sprite.setTexture('art_raccoon_hit');
    } else {
      e.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    }
    this.spawnFloatingText(
      e.x + (Math.random() - 0.5) * 16,
      e.y - e.h - 6,
      isCrit ? `${roundDmg}!` : `${roundDmg}`,
      isCrit ? '#facc15' : '#ffffff'
    );

    if (e.hp <= 0) {
      this.kills += 1;
      if (e.species.includes('raccoon')) this.raccoonsKilled += 1;
      this.streak += 1;
      this.streakTimer = 3.2;
      this.biggestStreak = Math.max(this.biggestStreak, this.streak);
      this.gainXp(e.xpValue);
      this.spawnPickup(Math.random() < 0.45 ? 'coin' : 'bread', e.x, e.y - 24, Math.random() < 0.45 ? 10 : 4);
      if (Math.random() < 0.14) this.spawnPickup('ammo', e.x + 12, e.y - 24, 12);
      if (weaponId) {
        const s = SaveManager.get();
        s.stats.weaponKills[weaponId] = (s.stats.weaponKills[weaponId] || 0) + 1;
      }
    }
  }

  private updateEnemies(dt: number, _time: number): void {
    const remaining: RuntimeEnemy[] = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        if (e.species === 'raccoon' || e.species === 'raccoon_armored') {
          const ko = this.add
            .sprite(e.x, e.y, 'art_raccoon_dead')
            .setOrigin(0.5, 0.93)
            .setScale(e.baseScale)
            .setFlipX(e.facing > 0)
            .setDepth(39);
          this.tweens.add({
            targets: ko,
            alpha: 0,
            duration: 950,
            onComplete: () => ko.destroy(),
          });
        }
        this.spawnFeatherPuff(e.x, e.y - 20);
        e.sprite.destroy();
        continue;
      }

      if (e.attackAnimTimer > 0) e.attackAnimTimer -= dt;
      if (e.confusedTimer > 0) e.confusedTimer -= dt;
      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        if (e.flashTimer <= 0) {
          if (e.species === 'raccoon_armored') e.sprite.setTint(0xdbeafe).setTintMode(Phaser.TintModes.MULTIPLY);
          else e.sprite.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
        }
      }

      const distToPlayer = Math.abs(e.x - this.px);
      const dyToPlayer = Math.abs(e.y - this.py);

      // AI by Species
      if (e.species === 'hawk' || e.species === 'owl') {
        // Aerial patrol & swoop dive
        if (distToPlayer < 440) {
          const ang = Math.atan2(this.py - 32 - e.y, this.px - e.x);
          e.vx = Phaser.Math.Linear(e.vx, Math.cos(ang) * e.speed, dt * 3.5);
          e.vy = Phaser.Math.Linear(e.vy, Math.sin(ang) * e.speed, dt * 3.5);
        } else {
          e.vx = e.facing * e.speed * 0.65;
          e.vy = Math.sin(this.elapsedSec * 3 + e.id) * 45;
          if (e.x < e.patrolMinX) e.facing = 1;
          if (e.x > e.patrolMaxX) e.facing = -1;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else if (e.inWater) {
        // Swamp Gator / Fish lunges upward out of water when Pete approaches!
        e.facing = this.px >= e.x ? 1 : -1;
        if (distToPlayer < 220 && e.attackCd <= 0) {
          e.vy = -440;
          e.vx = e.facing * e.speed * 1.4;
          e.attackCd = 2.4;
        } else {
          e.vx = Phaser.Math.Linear(e.vx, (this.px >= e.x ? 1 : -1) * e.speed * 0.5, dt * 2);
          e.vy += SWIM_GRAVITY * dt;
          if (e.y > this.level.surfaceY + 62) {
            e.y = this.level.surfaceY + 62;
            e.vy = 0;
          }
        }
        e.x = Phaser.Math.Clamp(e.x + e.vx * dt, e.patrolMinX, e.patrolMaxX);
        e.y += e.vy * dt;
      } else {
        // Ground Platform Patrol + Aggressive Chase & Ranged Attacks
        if (distToPlayer < 560 && dyToPlayer < 280) {
          e.facing = this.px >= e.x ? 1 : -1;
          const moveSpd = e.species === 'boar' && distToPlayer < 280 ? e.speed * 1.65 : e.speed;
          e.vx = Phaser.Math.Linear(e.vx, e.facing * moveSpd, dt * 6);
          if (e.grounded && (e.species === 'fox' || e.species === 'coyote' || e.species === 'goose_enemy') && e.attackCd <= 0 && distToPlayer < 240) {
            e.vy = -420;
            e.attackCd = 2.2;
          }
        } else {
          if (e.x <= e.patrolMinX) e.facing = 1;
          if (e.x >= e.patrolMaxX) e.facing = -1;
          e.vx = e.facing * e.speed * 0.6;
        }

        // Ranged Enemies (Vipers spit poison, Skunks lob stink, Raccoons toss trash)
        e.attackCd -= dt;
        if (distToPlayer < 460 && dyToPlayer < 200 && e.attackCd <= 0) {
          if (e.species === 'snake' || e.species === 'skunk' || e.species === 'raccoon' || e.species === 'raccoon_armored') {
            e.attackAnimTimer = 0.36;
            const ang = Math.atan2(this.py - 28 - (e.y - 24), this.px - e.x);
            this.spawnEnemyProjectile(
              e.x + e.facing * 18,
              e.y - 26,
              Math.cos(ang) * 330,
              Math.sin(ang) * 330 - (e.species === 'snake' ? 120 : 0),
              e.damage,
              e.species === 'snake' || e.species === 'skunk' ? 'proj_poison' : 'proj_enemy',
              e.species === 'snake' ? 420 : 0
            );
            e.attackCd = e.species === 'raccoon' || e.species === 'raccoon_armored' ? 2.5 : 2.1;
          }
        }

        e.vy += GRAVITY * dt;
        const prevY = e.y;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        e.grounded = false;
        const gCheck = this.isOverSolidGround(e.x);
        if (gCheck.onGround && prevY <= gCheck.surfaceY + 18 && e.y >= gCheck.surfaceY && e.vy >= 0) {
          e.y = gCheck.surfaceY;
          e.vy = 0;
          e.grounded = true;
        }
        if (!e.grounded && e.vy >= 0) {
          for (const plat of this.platforms) {
            if (plat.respawnTimer > 0) continue;
            if (e.x >= plat.x && e.x <= plat.x + plat.w && prevY <= plat.prevY + 12 && e.y >= plat.y) {
              e.y = plat.y;
              e.vy = 0;
              e.grounded = true;
              break;
            }
          }
        }
        if (e.y > this.level.worldHeight) {
          e.sprite.destroy();
          continue;
        }
      }

      if (e.attackCd > 0) e.attackCd -= dt;

      // Contact Damage vs Pete
      if (
        !this.swallowedByBoss &&
        Math.abs(e.x - this.px) < e.w * 0.45 + 16 &&
        Math.abs(e.y - 26 - (this.py - 28)) < e.h * 0.45 + 22
      ) {
        this.damagePlayer(e.damage, (this.px >= e.x ? 1 : -1) * 260);
      }

      // Protect the Nest: enemies near the nest peck at nestHp
      if (
        this.nestPos &&
        Math.abs(e.x - this.nestPos.x) < 42 &&
        Math.abs(e.y - this.nestPos.y) < 70
      ) {
        this.nestHp = Math.max(0, this.nestHp - e.damage * dt * 0.65);
        if (this.nestHp <= 0 && !this.runOver) {
          this.endRun(false);
        }
      }

      // Sprite Animation & Correct Facing Orientation
      e.animTimer += dt;
      if (e.species === 'raccoon' || e.species === 'raccoon_armored') {
        if (e.flashTimer > 0) {
          e.sprite.setTexture('art_raccoon_hit');
        } else if (e.confusedTimer > 0) {
          e.sprite.setTexture('art_raccoon_stun');
        } else if (e.attackAnimTimer > 0) {
          if (e.animTimer > 0.09) {
            e.animTimer = 0;
            e.frameIdx = (e.frameIdx + 1) % 4;
          }
          e.sprite.setTexture(`art_raccoon_attack_${e.frameIdx % 4}`);
        } else {
          if (e.animTimer > 0.085) {
            e.animTimer = 0;
            e.frameIdx = (e.frameIdx + 1) % 8;
          }
          e.sprite.setTexture(`art_raccoon_run_${e.frameIdx % 8}`);
        }
      } else if (
        e.species !== 'alligator' &&
        e.species !== 'snake' &&
        e.species !== 'boar' &&
        e.species !== 'hawk' &&
        e.species !== 'owl'
      ) {
        if (e.animTimer > 0.14) {
          e.animTimer = 0;
          e.frameIdx = (e.frameIdx + 1) % 3;
          const k = `ss_enemy_${e.species}_${e.frameIdx}`;
          if (this.textures.exists(k)) e.sprite.setTexture(k);
        }
      }

      const movingRight = e.vx > 8 ? true : e.vx < -8 ? false : e.facing > 0;
      const shouldFlip = e.facesRightByDefault ? !movingRight : movingRight;
      e.sprite.setPosition(e.x, e.y).setFlipX(shouldFlip);
      remaining.push(e);
    }
    this.enemies = remaining;
  }

  private triggerBossEncounter(): void {
    this.bossTriggered = true;
    const bossId =
      this.cfg.mode === 'boss_rush' && this.bossRushQueue.length > 0
        ? this.bossRushQueue.shift()!
        : this.cfg.replayBossId || this.mapDef.bossId;
    const def = BOSSES[bossId] || BOSSES['the_legend'];

    // Seal boss arena left wall so Pete fights cleanly inside the arena!
    if (!this.bossArenaWallGfx) {
      this.bossArenaWallGfx = this.add.graphics().setDepth(38);
    }
    this.bossArenaWallGfx.clear();
    this.bossArenaWallGfx.fillStyle(0x78350f, 0.9);
    this.bossArenaWallGfx.fillRect(this.level.bossArenaX - 10, this.level.bossFloorY - 220, 16, 220);

    this.isPaused = true;
    SoundEngine.playBossIntro();
    SoundEngine.setMusicMood(def.musicMood);

    GameBridge.onBossIntro(def.id, () => {
      this.isPaused = false;
      this.spawnBoss(def);
    });
  }

  private spawnBoss(def: BossDef): void {
    const diffMult =
      this.cfg.difficulty === 'pond_chill' ? 0.78 : this.cfg.difficulty === 'trash_nightmare' ? 1.45 : 1;
    const maxHp = Math.round(def.hp * diffMult);
    const bx = this.level.bossSpawnX;
    const by = this.level.bossFloorY - 48;

    let rig: FeaturedBossRig | undefined;
    let sprite: Phaser.GameObjects.Sprite | undefined;
    if (isFeaturedBossStyle(def.style)) {
      rig = createFeaturedBossRig(this, def.style, bx, by);
    } else {
      sprite = this.add.sprite(bx, by, `boss_${def.style}_0`).setDepth(52);
    }

    this.activeBoss = {
      def,
      x: bx,
      y: by,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      phase: 1,
      facing: -1,
      grounded: true,
      state: 'stalk',
      stateTimer: 1.5,
      attackCd: 1.3,
      jumpHeight: 0,
      flashTimer: 0,
      swallowTimer: 0,
      rig,
      sprite,
      animTimer: 0,
    };
  }

  private damageBoss(dmg: number, isCrit: boolean, weaponId?: string): void {
    const b = this.activeBoss;
    if (!b || this.bossDefeated) return;
    const r = Math.round(dmg);
    this.maxDamage = Math.max(this.maxDamage, r);
    b.hp = Math.max(0, b.hp - r);
    b.flashTimer = 0.09;
    if (b.rig) triggerBossRigFlash(b.rig);
    else b.sprite?.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

    this.spawnFloatingText(b.x + (Math.random() - 0.5) * 32, b.y - 95, isCrit ? `${r}!` : `${r}`, isCrit ? '#facc15' : '#fff7ed');

    if (b.hp <= b.maxHp * 0.5 && b.phase === 1) {
      b.phase = 2;
      this.spawnFloatingText(b.x, b.y - 115, 'PHASE 2 RAGE!', '#ef4444');
      SoundEngine.playWarning();
    } else if (b.def.phases >= 3 && b.hp <= b.maxHp * 0.25 && b.phase === 2) {
      b.phase = 3;
      this.spawnFloatingText(b.x, b.y - 115, 'FINAL PHASE!', '#facc15');
    }

    if (b.hp <= 0) {
      if (weaponId) {
        const s = SaveManager.get();
        s.stats.weaponKills[weaponId] = (s.stats.weaponKills[weaponId] || 0) + 1;
      }
      this.handleBossDefeated();
    }
  }

  private updateBoss(dt: number, _time: number): void {
    const b = this.activeBoss;
    if (!b || this.bossDefeated) return;

    if (b.flashTimer > 0) {
      b.flashTimer -= dt;
      if (b.flashTimer <= 0 && b.sprite) {
        b.sprite.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
      }
    }

    const dir = this.px >= b.x ? 1 : -1;
    b.facing = dir;
    b.stateTimer -= dt;
    b.attackCd -= dt;

    // Gravity & Floor Snap
    const floorY = this.level.bossFloorY - 48;
    b.vy += GRAVITY * 0.85 * dt;
    b.y += b.vy * dt;
    if (b.y >= floorY) {
      if (!b.grounded && b.state === 'slam_jump') {
        // Shockwave on landing!
        this.spawnExplosion(b.x, floorY + 24, 170, b.def.damage, 0xfacc15);
        this.triggerScreenShake(0.014, 180);
      }
      b.y = floorY;
      b.vy = 0;
      b.grounded = true;
    }
    b.jumpHeight = Math.max(0, floorY - b.y);

    // State Transitions
    if (b.state === 'gulp_suck') {
      // Josh's Mega Gulp: pulls Pete right into his mouth!
      const dx = b.x - this.px;
      const dy = b.y - 24 - (this.py - 28);
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        this.px += (dx / dist) * 290 * dt;
        this.py += (dy / dist) * 180 * dt;
      }
      if (dist < 56 && !this.swallowedByBoss) {
        this.swallowedByBoss = true;
        b.swallowTimer = 0.85;
        this.playerSprite.setVisible(false);
        this.weaponSprite.setVisible(false);
        SoundEngine.playSqueak();
      }
      if (this.swallowedByBoss) {
        b.swallowTimer -= dt;
        this.px = b.x;
        this.py = b.y - 20;
        if (b.swallowTimer <= 0) {
          this.swallowedByBoss = false;
          this.playerSprite.setVisible(true);
          this.weaponSprite.setVisible(true);
          this.pvx = -dir * 480;
          this.pvy = -420;
          this.damagePlayer(b.def.damage, -dir * 320);
          b.state = 'stalk';
          b.stateTimer = 1.6;
        }
      } else if (b.stateTimer <= 0) {
        b.state = 'stalk';
        b.stateTimer = 1.4;
      }
    } else if (b.state === 'charge' || b.state === 'uppercut_dash' || b.state === 'rampage_charge') {
      b.vx = b.vx || dir * b.def.speed * 2.4;
      if (b.stateTimer <= 0) {
        b.state = 'stunned';
        b.stateTimer = 0.9;
        b.vx = 0;
      }
    } else if (b.state === 'stunned') {
      b.vx = 0;
      if (b.stateTimer <= 0) {
        b.state = 'stalk';
        b.stateTimer = 1.2;
      }
    } else {
      // Stalk Pete & Pick Signature Side-Scrolling Attack
      const spd = b.def.speed * (b.phase >= 2 ? 1.25 : 1);
      b.vx = Math.abs(this.px - b.x) > 130 ? dir * spd : 0;

      if (b.attackCd <= 0) {
        b.attackCd = Math.max(0.85, 1.85 - b.phase * 0.28);
        const r = Math.random();
        if (b.def.style === 'throat_goat_josh' && r < 0.35) {
          b.state = 'gulp_suck';
          b.stateTimer = 2.4;
          this.spawnFloatingText(b.x, b.y - 105, 'MEGA GULP!!', '#ec4899');
        } else if (r < 0.35 && b.grounded) {
          b.state = 'slam_jump';
          b.vy = -560;
          b.grounded = false;
          b.vx = dir * spd * 1.45;
          b.stateTimer = 1.4;
        } else if (r < 0.65) {
          b.state = b.def.style === 'the_legend' ? 'uppercut_dash' : 'charge';
          b.vx = dir * spd * 2.5;
          b.stateTimer = 0.72;
        } else {
          b.state = 'attack';
          b.stateTimer = 0.65;
          const projTex =
            b.def.style === 'the_legend'
              ? 'proj_glove'
              : b.def.style === 'diane'
                ? 'proj_coupon'
                : b.def.style === 'throat_goat_josh'
                  ? 'proj_smoothie'
                  : b.def.style === 'sandwich_supreme'
                    ? 'proj_tomato'
                    : 'proj_enemy';
          const count = b.phase >= 2 ? 4 : 3;
          for (let i = 0; i < count; i++) {
            const ang = Math.atan2(this.py - 32 - (b.y - 36), this.px - b.x) + (i - (count - 1) / 2) * 0.22;
            this.spawnEnemyProjectile(b.x + dir * 28, b.y - 36, Math.cos(ang) * 420, Math.sin(ang) * 420, b.def.damage, projTex, b.def.style === 'sandwich_supreme' ? 320 : 0);
          }
        }
      }
    }

    b.x = Phaser.Math.Clamp(b.x + b.vx * dt, this.level.bossArenaX + 48, this.level.bossArenaRightX - 48);

    // Contact Hit
    if (!this.swallowedByBoss && Math.abs(this.px - b.x) < b.def.radius + 14 && Math.abs(this.py - 26 - (b.y - 36)) < b.def.radius + 18) {
      this.damagePlayer(b.def.damage, (this.px >= b.x ? 1 : -1) * 320);
    }

    // Update Featured Photo Boss Rig OR Standard Cartoon Boss Sprite
    if (b.rig) {
      const pose: BossRigAnimInput['pose'] =
        b.state === 'stunned'
          ? 'stunned'
          : b.state === 'gulp_suck'
            ? 'special'
            : b.state === 'attack' || b.state === 'uppercut_dash' || b.state === 'charge'
              ? 'attack'
              : 'walk';
      updateFeaturedBossRig(b.rig, {
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
        playerX: this.px,
        playerY: this.py,
        pose,
        actionState: b.state,
        phase: b.phase,
        isSwallowing: this.swallowedByBoss,
        jumpHeight: b.jumpHeight,
        timeSec: this.elapsedSec,
        dt,
        fixedDepth: 52,
      });
    } else if (b.sprite) {
      b.animTimer += dt;
      if (b.animTimer > 0.18) {
        b.animTimer = 0;
        const f = b.sprite.texture.key.endsWith('_0') ? 1 : 0;
        b.sprite.setTexture(`boss_${b.def.style}_${f}`);
      }
      b.sprite.setPosition(b.x, b.y).setFlipX(dir < 0);
    }
  }

  private handleBossDefeated(): void {
    const b = this.activeBoss;
    if (!b) return;
    this.bossesKilled += 1;
    this.coinsEarned += 150;
    this.breadEarned += 45;
    SoundEngine.playExplosion(true);
    SoundEngine.playRareLoot();
    this.triggerScreenShake(0.02, 400);

    // Fountain of Golden Eggs & Coins!
    for (let i = 0; i < 6; i++) {
      this.spawnPickup('coin', b.x + (i - 2.5) * 28, b.y - 50, 20);
    }

    if (this.cfg.mode === 'boss_rush' && this.bossRushQueue.length > 0) {
      if (b.rig) destroyFeaturedBossRig(b.rig);
      b.sprite?.destroy();
      this.activeBoss = null;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.spawnFloatingText(this.px, this.py - 80, 'NEXT BOSS INCOMING!', '#facc15');
      this.time.delayedCall(1400, () => this.triggerBossEncounter());
      return;
    }

    this.bossDefeated = true;
    this.swallowedByBoss = false;
    this.playerSprite.setVisible(true);
    this.weaponSprite.setVisible(true);
    this.spawnFloatingText(b.x, b.y - 120, b.def.defeatBanner || 'BOSS QUACKED!', '#22c55e');

    this.time.delayedCall(1200, () => {
      if (b.rig) destroyFeaturedBossRig(b.rig);
      b.sprite?.destroy();
      this.activeBoss = null;
      this.endRun(true, b.def.id);
    });
  }

  private spawnPickup(kind: RuntimePickup['kind'], x: number, y: number, value: number): void {
    const texMap: Record<RuntimePickup['kind'], string> = {
      coin: 'pickup_coin',
      bread: 'pickup_bread',
      xp: 'pickup_xp',
      ammo: 'pickup_ammo',
      health: 'pickup_health',
      invincible: 'pickup_invincible',
      speed: 'pickup_speed',
      upgrade: 'pickup_upgrade',
    };
    const sp = this.add.sprite(x, y, texMap[kind]).setDepth(36);
    this.pickups.push({
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: -240 - Math.random() * 120,
      value,
      sprite: sp,
      life: 18,
    });
  }

  private updatePickupsAndTriggers(dt: number, time: number): void {
    // Golden Eggs
    this.eggs.forEach((eg) => {
      if (!eg.collected && Phaser.Math.Distance.Between(this.px, this.py - 28, eg.x, eg.y) < 42) {
        eg.collected = true;
        eg.sprite.destroy();
        this.goldenEggsRun += 1;
        this.coinsEarned += 10;
        SoundEngine.playGoldenEgg();
        this.spawnFloatingText(eg.x, eg.y - 20, 'GOLDEN EGG! +1', '#fde047');
      }
    });

    // Checkpoints
    this.checkpoints.forEach((cp) => {
      if (!cp.activated && Math.abs(this.px - cp.x) < 42 && Math.abs(this.py - cp.y) < 70) {
        cp.activated = true;
        cp.sprite.setTexture('ss_checkpoint_on');
        this.respawnX = cp.x;
        this.respawnY = cp.y - 6;
        this.activeCheckpointIdx = cp.index;
        this.hp = Math.min(this.maxHp, this.hp + 25);
        SoundEngine.playRareLoot();
        this.spawnFloatingText(cp.x, cp.y - 95, 'CHECKPOINT REACHED!', '#4ade80');
      }
    });

    // Caged Duckling Prompt
    this.nearbyCage = null;
    this.nearbyPrompt = null;
    for (const cg of this.cages) {
      if (!cg.freed && Phaser.Math.Distance.Between(this.px, this.py - 28, cg.x, cg.y) < 72) {
        this.nearbyCage = cg;
        this.nearbyPrompt = this.isTouchPrimary() ? 'TAP TO FREE DUCKLING!' : '[E] FREE DUCKLING!';
        break;
      }
    }

    // Loose Pickups
    this.pickups = this.pickups.filter((pk) => {
      pk.life -= dt;
      pk.vy += GRAVITY * 0.7 * dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      const gCheck = this.isOverSolidGround(pk.x);
      if (gCheck.onGround && pk.y >= gCheck.surfaceY - 12) {
        pk.y = gCheck.surfaceY - 12;
        pk.vy = 0;
        pk.vx *= 0.75;
      }

      const d = Phaser.Math.Distance.Between(this.px, this.py - 26, pk.x, pk.y);
      if (d < this.stats.pickupRadius) {
        const ang = Math.atan2(this.py - 26 - pk.y, this.px - pk.x);
        pk.x += Math.cos(ang) * 420 * dt;
        pk.y += Math.sin(ang) * 420 * dt;
      }
      pk.sprite.setPosition(pk.x, pk.y + Math.sin(time * 0.006) * 2);

      if (d < 32) {
        SoundEngine.playPickup();
        if (pk.kind === 'coin') this.coinsEarned += pk.value;
        else if (pk.kind === 'bread') this.breadEarned += pk.value;
        else if (pk.kind === 'xp') this.gainXp(pk.value);
        else if (pk.kind === 'health') this.hp = Math.min(this.maxHp, this.hp + pk.value);
        else if (pk.kind === 'ammo') {
          const w = this.getActiveWeapon();
          this.weaponReserve[w.id] = (this.weaponReserve[w.id] || 0) + pk.value;
          this.spawnFloatingText(this.px, this.py - 56, `+${pk.value} AMMO`, '#facc15');
        } else if (pk.kind === 'speed') {
          this.speedBoostTimer = 9;
          this.spawnFloatingText(this.px, this.py - 56, 'SPEED BOOST!', '#38bdf8');
        } else if (pk.kind === 'invincible') {
          this.starInvincibleTimer = 8;
          this.invulnTimer = Math.max(this.invulnTimer, 8);
          this.spawnFloatingText(this.px, this.py - 56, 'STAR POWER!', '#fde047');
        } else if (pk.kind === 'upgrade') {
          this.gainXp(this.xpToNext);
        }
        pk.sprite.destroy();
        return false;
      }
      if (pk.life <= 0) {
        pk.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  private gainXp(amount: number): void {
    this.xp += amount;
    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.playerLevel += 1;
      this.xpToNext = Math.round(this.xpToNext * 1.35);
      const shuffled = [...UPGRADES].sort(() => Math.random() - 0.5).slice(0, 3);
      this.isPaused = true;
      GameBridge.onShowUpgrades(shuffled);
    }
  }

  private damagePlayer(raw: number, kbX: number): void {
    if (this.invulnTimer > 0 || this.starInvincibleTimer > 0 || this.runOver) return;
    let dmg = Math.round(raw);
    if (this.armor > 0) {
      const absorb = Math.min(this.armor, Math.ceil(dmg * 0.55));
      this.armor -= absorb;
      dmg -= absorb;
    }
    this.hp = Math.max(0, this.hp - Math.max(1, dmg));
    this.damageTakenCount += 1;
    this.invulnTimer = 0.9;
    this.hurtAnimTimer = 0.25;
    if (kbX !== 0) {
      this.pvx = kbX;
      this.pvy = -210;
    }
    SoundEngine.playHurt();
    this.triggerScreenShake(0.01, 140);

    if (this.hp <= 0) {
      this.lives -= 1;
      if (this.lives > 0) {
        this.hp = this.maxHp;
        this.armor = this.maxArmor;
        this.px = this.respawnX;
        this.py = this.respawnY;
        this.pvx = 0;
        this.pvy = 0;
        this.invulnTimer = 2.0;
        this.spawnFloatingText(this.px, this.py - 65, `${this.lives} LIVES LEFT!`, '#f97316');
      } else {
        this.endRun(false);
      }
    }
  }

  private updateChaosAndEndless(dt: number): void {
    if (this.cfg.mode === 'chaos') {
      if (this.activeEventTimer > 0) {
        this.activeEventTimer -= dt;
        if (this.activeEventTimer <= 0) this.activeEventId = null;
      }
      this.chaosEventTimer -= dt;
      if (this.chaosEventTimer <= 0) {
        this.chaosEventTimer = 22;
        const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        this.activeEventId = ev.title;
        this.activeEventTimer = ev.durationMs / 1000;
        GameBridge.onEventBanner(ev.title, ev.announcement);
      }
    }

    if (this.cfg.mode === 'endless' || this.cfg.mode === 'protect_nest') {
      this.endlessWaveTimer += dt;
      if (this.endlessWaveTimer >= 11 && this.enemies.length < 10) {
        this.endlessWaveTimer = 0;
        this.wave += 1;
        const sp = this.mapDef.enemies[Math.floor(Math.random() * this.mapDef.enemies.length)] || 'raccoon';
        const sx = Math.min(this.level.worldWidth - 120, Math.max(120, this.px + (Math.random() > 0.5 ? 420 : -420)));
        this.spawnEnemy(sp, sx, this.level.surfaceY - 20);
      }
    }
  }

  private endRun(victory: boolean, defeatedBossId?: string): void {
    if (this.runOver) return;
    this.runOver = true;
    const save = SaveManager.get();

    save.coins += this.coinsEarned;
    save.bread += this.breadEarned;
    save.goldenEggs += this.goldenEggsRun;
    save.stats.totalKills += this.kills;
    save.stats.raccoonsDefeated += this.raccoonsKilled;
    save.stats.bossesDefeated += this.bossesKilled;
    save.stats.ducklingsRescued += this.ducklingsRescued;
    save.stats.secretsFound += this.secretsFound;
    save.stats.highestDamage = Math.max(save.stats.highestDamage, this.maxDamage);
    save.stats.biggestStreak = Math.max(save.stats.biggestStreak, this.biggestStreak);
    save.stats.longestSurvivalSec = Math.max(save.stats.longestSurvivalSec, Math.round(this.elapsedSec));

    let stars = 0;
    let rating: 'S' | 'A' | 'B' | 'C' = 'C';
    if (victory) {
      const score = this.kills * 25 + this.goldenEggsRun * 150 + this.ducklingsRescued * 120 + Math.max(0, 300 - Math.round(this.elapsedSec));
      save.mapBestScores[this.mapDef.id] = Math.max(save.mapBestScores[this.mapDef.id] || 0, score);
      const t = Math.round(this.elapsedSec);
      const prevBestTime = save.mapBestTimesSec[this.mapDef.id];
      save.mapBestTimesSec[this.mapDef.id] = prevBestTime ? Math.min(prevBestTime, t) : t;

      if (this.damageTakenCount <= 2 && t <= 165) {
        rating = 'S';
        stars = 3;
      } else if (this.damageTakenCount <= 5 && t <= 220) {
        rating = 'A';
        stars = 3;
      } else if (this.lives >= 2) {
        rating = 'B';
        stars = 2;
      } else {
        rating = 'C';
        stars = 1;
      }
      save.mapStars[this.mapDef.id] = Math.max(save.mapStars[this.mapDef.id] || 0, stars);
      save.mapRatings[this.mapDef.id] = rating;

      if (!save.completedMaps.includes(this.mapDef.id)) {
        save.completedMaps.push(this.mapDef.id);
      }
      if (!save.unlockedHardMaps.includes(this.mapDef.id)) {
        save.unlockedHardMaps.push(this.mapDef.id);
      }
      // Unlock next maps pointing to this map
      Object.values(MAPS_BY_ID).forEach((m) => {
        if (m.unlockPrevMap === this.mapDef.id && !save.unlockedMaps.includes(m.id)) {
          save.unlockedMaps.push(m.id);
        }
      });
    }

    let newlyUnlockedRewards: RunResult['newlyUnlockedRewards'];
    if (victory && defeatedBossId) {
      SaveManager.recordBossDefeat(defeatedBossId, Math.round(this.elapsedSec), stars);
      const bDef = BOSSES[defeatedBossId];
      if (bDef?.rewardWeaponId && !save.unlockedWeapons.includes(bDef.rewardWeaponId)) {
        save.unlockedWeapons.push(bDef.rewardWeaponId);
        newlyUnlockedRewards = {
          ...(newlyUnlockedRewards || {}),
          weaponName: WEAPONS_BY_ID[bDef.rewardWeaponId]?.name,
        };
      }
      if (bDef?.rewardCosmeticId && !save.unlockedCosmetics.includes(bDef.rewardCosmeticId)) {
        save.unlockedCosmetics.push(bDef.rewardCosmeticId);
        newlyUnlockedRewards = {
          ...(newlyUnlockedRewards || {}),
          cosmeticName: COSMETICS.find((c) => c.id === bDef.rewardCosmeticId)?.name,
        };
      }
    }

    const newlyUnlockedAchievements = SaveManager.evaluateAchievements();
    newlyUnlockedAchievements.forEach((a) => GameBridge.onAchievementToast(a));
    SaveManager.save();

    GameBridge.onRunEnded({
      victory,
      mapId: this.mapDef.id,
      mode: this.cfg.mode,
      wave: this.wave,
      kills: this.kills,
      raccoonsKilled: this.raccoonsKilled,
      bossesKilled: this.bossesKilled,
      ducklingsRescued: this.ducklingsRescued,
      goldenEggsCollected: this.goldenEggsRun,
      secretsFound: this.secretsFound,
      elapsedSec: Math.round(this.elapsedSec),
      coinsEarned: this.coinsEarned,
      breadEarned: this.breadEarned,
      maxDamage: this.maxDamage,
      biggestStreak: this.biggestStreak,
      rating,
      newlyUnlockedAchievements,
      newlyUnlockedRewards,
      defeatedBossId,
      starsEarned: stars,
    });
  }

  private emitHud(): void {
    const save = SaveManager.get();
    const w = this.getActiveWeapon();
    const abil = ABILITIES_BY_ID[save.selectedAbility] || ABILITIES_BY_ID['quack_attack'];
    const modeDef = GAME_MODES.find((m) => m.id === this.cfg.mode);

    // Build 5-slot weapon belt (filling remaining slots with locked preview weapons so slot 5 shows padlock like reference HUD!)
    const slotWeapons: HudSlotWeapon[] = [];
    for (let i = 0; i < 5; i++) {
      const owned = this.ownedWeapons[i];
      if (owned) {
        slotWeapons.push({
          id: owned.id,
          name: owned.name,
          fireType: owned.fireType,
          color: owned.color,
          unlocked: true,
          evolved: this.evolvedWeapons.has(owned.id),
        });
      } else {
        const lockedCandidate = WEAPONS.find((cand) => !slotWeapons.some((s) => s.id === cand.id)) || WEAPONS[0];
        slotWeapons.push({
          id: lockedCandidate.id,
          name: lockedCandidate.name,
          fireType: lockedCandidate.fireType,
          color: lockedCandidate.color,
          unlocked: false,
          evolved: false,
        });
      }
    }

    const snapshot: HudSnapshot = {
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      lives: this.lives,
      maxLives: this.maxLives,
      armor: Math.round(this.armor),
      maxArmor: this.maxArmor,
      ammo: this.weaponMags[w.id] ?? 0,
      maxAmmo: w.magSize,
      reserveAmmo: this.weaponReserve[w.id] ?? 999,
      reloading: this.reloading,
      reloadProgress: this.reloading ? 1 - Math.max(0, this.reloadTimer / (w.reloadMs / 1000)) : 1,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.playerLevel,
      wave: this.wave,
      kills: this.kills,
      streak: this.streak,
      elapsedSec: Math.round(this.elapsedSec),
      coinsEarned: this.coinsEarned,
      breadEarned: this.breadEarned,
      goldenEggs: save.goldenEggs + this.goldenEggsRun,
      ducklingsRescued: this.ducklingsRescued,
      ducklingsTotal: this.cages.length,
      weaponId: w.id,
      weaponName: this.evolvedWeapons.has(w.id) ? w.evolvedName : w.name,
      weaponEvolved: this.evolvedWeapons.has(w.id),
      weaponsOwned: this.ownedWeapons.map((ow) => ({
        id: ow.id,
        name: ow.name,
        evolved: this.evolvedWeapons.has(ow.id),
      })),
      slotWeapons,
      activeWeaponIdx: this.activeWeaponIdx,
      abilityName: abil.name,
      abilityCooldownRatio: Math.min(1, this.abilityCd / (this.abilityMaxCd / 1000)),
      abilityReady: this.abilityCd <= 0.01,
      objectiveText: this.mapDef.objectiveText,
      activeEventTitle: this.activeEventId,
      activeEventTimer: Math.ceil(this.activeEventTimer),
      boss: this.activeBoss
        ? {
            name: this.activeBoss.def.name,
            subtitle: this.activeBoss.def.subtitle,
            style: this.activeBoss.def.style,
            hp: Math.round(this.activeBoss.hp),
            maxHp: this.activeBoss.maxHp,
            phase: this.activeBoss.phase,
          }
        : null,
      minimap: {
        playerX: this.px,
        playerY: this.py,
        worldSize: this.level.worldWidth,
        worldHeight: this.level.worldHeight,
        visitedCells: Array.from(this.visitedCells),
        bossPos: this.activeBoss ? { x: this.activeBoss.x, y: this.activeBoss.y } : { x: this.level.bossSpawnX, y: this.level.bossFloorY },
        ducklingsPos: this.cages.filter((c) => !c.freed).map((c) => ({ x: c.x, y: c.y })),
        secretsPos: [],
        nestPos: this.nestPos,
      },
      nestHp: this.nestPos ? this.nestHp : undefined,
      nestMaxHp: this.nestPos ? this.nestMaxHp : undefined,
      quipText: this.quipText,
      nearbyPrompt: this.nearbyPrompt,
      mapName: this.mapDef.name,
      levelBanner: this.mapDef.featuredCampaignLevel
        ? `LEVEL ${this.mapDef.featuredCampaignLevel} – ${this.mapDef.name.toUpperCase()}`
        : `${this.mapDef.name.toUpperCase()}`,
      modeName: modeDef?.name || 'Story Campaign',
      inWater: this.pInWater,
      crouching: this.pCrouching,
      onLadder: this.pOnLadder,
      distanceProgress: Math.min(1, this.px / this.level.bossArenaX),
      speedBoostActive: this.speedBoostTimer > 0,
      invincibleActive: this.starInvincibleTimer > 0,
      overdriveActive: this.overdriveTimer > 0,
      checkpointIndex: this.activeCheckpointIdx,
      checkpointTotal: this.checkpoints.length,
    };
    GameBridge.onHudUpdate(snapshot);
  }

  private triggerScreenShake(intensity: number, durationMs: number): void {
    const s = SaveManager.get().settings;
    if (s.reduceEffects || s.screenShake <= 0.02) return;
    this.cameras.main.shake(durationMs, intensity * s.screenShake);
  }

  private spawnFeatherPuff(x: number, y: number): void {
    if (SaveManager.get().settings.reduceEffects) return;
    for (let i = 0; i < 4; i++) {
      const f = this.add.ellipse(x, y, 10, 4, 0xffffff, 0.9).setDepth(54);
      this.tweens.add({
        targets: f,
        x: x + (Math.random() - 0.5) * 65,
        y: y - 15 - Math.random() * 35,
        rotation: Math.random() * 4,
        alpha: 0,
        duration: 360,
        onComplete: () => f.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"Luckiest Guy", cursive',
        fontSize: '18px',
        color,
        stroke: '#140d07',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(68);
    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 720,
      onComplete: () => txt.destroy(),
    });
  }

  private sayQuip(text: string): void {
    this.quipText = text;
    this.quipTimer = 3.2;
  }
}
