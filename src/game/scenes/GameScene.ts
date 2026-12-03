import Phaser from 'phaser';
import { GameBridge, RunResult, RunStartConfig } from '../GameBridge';
import { ABILITIES_BY_ID } from '../data/abilities';
import { CHARACTERS_BY_ID, RACCOON_REVENGE_CHAR } from '../data/characters';
import { BOSSES, ENEMIES } from '../data/enemies';
import { CAMPAIGN_MAPS, MAPS, MAPS_BY_ID } from '../data/maps';
import { CHAOS_EVENTS, COMBAT_QUIPS, GAME_MODES } from '../data/storyAndQuips';
import { UPGRADES } from '../data/upgrades';
import { WEAPONS, WEAPONS_BY_ID } from '../data/weapons';
import { SoundEngine, MusicMood } from '../audio/SoundEngine';
import { SaveManager } from '../save/SaveManager';
import {
  ensureWorldEnvironmentTextures,
  getGroundTextureKey,
  getPlatformTextureKey,
} from '../art/WorldEnvironmentArt';
import {
  createFeaturedBossRig,
  destroyFeaturedBossRig,
  FeaturedBossRig,
  isFeaturedBossStyle,
  triggerBossRigFlash,
  updateFeaturedBossRig,
} from '../art/BossRig';
import { regenerateCharacterTextures } from '../art/CartoonArtist';
import {
  buildSideScrollLevel,
  CheckpointFlag,
  CollapsingBridge,
  DucklingCage,
  FallingHazard,
  GoldenEggPickup,
  MineCartObj,
  PlatformBox,
  PowerUpSpawn,
  PropCrate,
  RaccoonBehavior,
  SecretRoom,
  SecretWall,
  SideScrollLevelData,
  WaterZone,
  ZiplineTrack,
} from '../levels/SideScrollLevels';
import {
  ActivePowerUpStatus,
  BossDef,
  DIFFICULTY_CONFIGS,
  DuckCharacterDef,
  EnemyArchetype,
  EnemySpecies,
  HudSlotWeapon,
  HudSnapshot,
  MapDef,
  normalizeDifficulty,
  PowerUpId,
  Rarity,
  UpgradeDef,
  WeaponDef,
} from '../types';

interface PlatformView {
  data: PlatformBox;
  spr: Phaser.GameObjects.TileSprite;
  prevX: number;
  prevY: number;
}

interface BridgeView {
  data: CollapsingBridge;
  spr: Phaser.GameObjects.TileSprite;
  baseX: number;
}

interface CrateView {
  data: PropCrate;
  spr: Phaser.GameObjects.Image;
  signLabel?: Phaser.GameObjects.Text;
}

interface CageView {
  data: DucklingCage;
  spr: Phaser.GameObjects.Image;
}

interface EggView {
  data: GoldenEggPickup;
  spr: Phaser.GameObjects.Image;
  baseY: number;
}

interface SecretWallView {
  data: SecretWall;
  rect: Phaser.GameObjects.Rectangle;
  crack: Phaser.GameObjects.Graphics;
}

interface CheckpointView {
  data: CheckpointFlag;
  spr: Phaser.GameObjects.Image;
}

interface PowerUpView {
  data: PowerUpSpawn;
  spr: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  collected: boolean;
  baseY: number;
}

interface FallingHazardView {
  data: FallingHazard;
  gfx: Phaser.GameObjects.Container;
}

interface MineCartView {
  data: MineCartObj;
  gfx: Phaser.GameObjects.Container;
}

interface EnemyEnt {
  id: number;
  species: EnemySpecies;
  arch: EnemyArchetype;
  spr: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  facing: 1 | -1;
  patrolMinX: number;
  patrolMaxX: number;
  inWater: boolean;
  waterZone?: WaterZone;
  grounded: boolean;
  shootCd: number;
  panicTimer: number;
  panicText?: Phaser.GameObjects.Text;
  flashTimer: number;
  animTimer: number;
  animFrame: number;
  stompsLeft: number;
  isBossMinion?: boolean;
  behavior: RaccoonBehavior;
  aiTimer: number;
  chargePhase: 'none' | 'windup' | 'charging';
  telegraphSpr?: Phaser.GameObjects.Text;
}

interface ProjectileEnt {
  spr: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  fromPlayer: boolean;
  radius: number;
  life: number;
  pierce: number;
  ricochet: number;
  explosiveRadius: number;
  gravity: number;
  homing: boolean;
  chainCount: number;
  knockback: number;
  weaponId?: string;
  hitIds: Set<number>;
}

interface PickupEnt {
  spr: Phaser.GameObjects.Image;
  kind: 'coin' | 'bread' | 'xp' | 'ammo' | 'health';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
}

interface FollowerDuckling {
  spr: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  peckCd: number;
}

interface ActiveBossState {
  def: BossDef;
  isMiniboss: boolean;
  rig?: FeaturedBossRig;
  fallbackSpr?: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  phase: number;
  totalPhases: number;
  state: 'idle' | 'chase' | 'attack' | 'charge' | 'gulp_suck' | 'stunned' | 'leap' | 'rage' | 'defeated';
  stateTimer: number;
  attackCd: number;
  jumpHeight: number;
  jumpVy: number;
  arenaLeft: number;
  arenaRight: number;
  swallowCooldown: number;
  isSwallowing: boolean;
  swallowTimer: number;
  flashTimer: number;
  telegraphTimer: number;
  telegraphType: 'none' | 'projectile' | 'gulp';
  telegraphSign?: Phaser.GameObjects.Text;
  retreatTimer: number;
}

interface WeatherParticle {
  gfx: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

const POWERUP_META: Record<PowerUpId, { label: string; color: string; durationSec: number; tex: string }> = {
  golden_duck: { label: 'Golden Duck', color: '#facc15', durationSec: 10, tex: 'pickup_invincible' },
  rapid_quack: { label: 'Rapid Quack', color: '#fb923c', durationSec: 12, tex: 'pickup_upgrade' },
  super_duck: { label: 'Super Duck', color: '#ef4444', durationSec: 14, tex: 'pickup_health' },
  bread_magnet: { label: 'Bread Magnet', color: '#eab308', durationSec: 15, tex: 'pickup_bread' },
  double_damage: { label: 'Double Damage', color: '#c084fc', durationSec: 12, tex: 'pickup_upgrade' },
  speed_duck: { label: 'Speed Duck', color: '#38bdf8', durationSec: 12, tex: 'pickup_speed' },
  extra_life: { label: 'Extra Life', color: '#22c55e', durationSec: 0, tex: 'pickup_health' },
};

const UPGRADE_PRIORITY_SURVIVAL: Record<string, number> = {
  maxHp: 120,
  regen: 115,
  armor: 105,
  damage: 70,
  projectiles: 65,
  explosive: 55,
  fireRate: 50,
  moveSpeed: 48,
  crit: 40,
  pickupRadius: 35,
  cooldown: 32,
  companion: 45,
  lightning: 42,
  ricochet: 38,
  fire: 35,
  poison: 30,
};

const UPGRADE_PRIORITY_OFFENSE: Record<string, number> = {
  damage: 115,
  projectiles: 112,
  explosive: 100,
  fireRate: 95,
  crit: 88,
  companion: 84,
  lightning: 82,
  ricochet: 76,
  fire: 72,
  poison: 65,
  moveSpeed: 62,
  cooldown: 60,
  armor: 52,
  regen: 50,
  maxHp: 46,
  pickupRadius: 42,
};

export class GameScene extends Phaser.Scene {
  private cfg!: RunStartConfig;
  private mapDef!: MapDef;
  private level!: SideScrollLevelData;
  private charDef!: DuckCharacterDef;
  private isIllustratedPete = false;

  // Parallax & atmosphere
  private skyBackdrop: Phaser.GameObjects.Rectangle | null = null;
  private bgFar: Phaser.GameObjects.TileSprite | null = null;
  private bgMain: Phaser.GameObjects.TileSprite | null = null;
  private weatherParticles: WeatherParticle[] = [];
  private darkOverlay: Phaser.GameObjects.Graphics | null = null;
  private lightningOverlay: Phaser.GameObjects.Rectangle | null = null;
  private lightningTimer = 7;
  private ambientClouds: { spr: Phaser.GameObjects.Image; speed: number; baseY: number }[] = [];
  private ambientBirds: { spr: Phaser.GameObjects.Image; speed: number; baseY: number; phase: number }[] = [];
  private ambientButterflies: { spr: Phaser.GameObjects.Image; baseX: number; baseY: number; phase: number }[] = [];
  private rotatingCogs: Phaser.GameObjects.Image[] = [];
  private swayingProps: { spr: Phaser.GameObjects.Image; baseAngle: number; phase: number; amp: number }[] = [];
  private waterShimmers: { gfx: Phaser.GameObjects.Rectangle; baseX: number; phase: number }[] = [];
  private tumbleweeds: { spr: Phaser.GameObjects.Image; speed: number; minX: number; maxX: number }[] = [];
  private trafficVehicles: { spr: Phaser.GameObjects.Image; speed: number; minX: number; maxX: number }[] = [];
  private fogBands: { rect: Phaser.GameObjects.Rectangle; speed: number; baseAlpha: number; phase: number }[] = [];
  private camFollowTarget: { x: number; y: number } = { x: 210, y: 580 };

  // World views
  private platformViews: PlatformView[] = [];
  private bridgeViews: BridgeView[] = [];
  private crateViews: CrateView[] = [];
  private cageViews: CageView[] = [];
  private eggViews: EggView[] = [];
  private secretWallViews: SecretWallView[] = [];
  private secretOverlays: { room: SecretRoom; rect: Phaser.GameObjects.Rectangle }[] = [];
  private checkpointViews: CheckpointView[] = [];
  private powerUpViews: PowerUpView[] = [];
  private fallingViews: FallingHazardView[] = [];
  private cartViews: MineCartView[] = [];
  private bouncePadSprs: { x: number; y: number; boostVy: number; gfx: Phaser.GameObjects.Ellipse }[] = [];

  // Player state
  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private weaponSprite!: Phaser.GameObjects.Image;
  private bubbleSprite: Phaser.GameObjects.Arc | null = null;
  private auraRing: Phaser.GameObjects.Arc | null = null;

  private px = 210;
  private py = 620;
  private pvx = 0;
  private pvy = 0;
  private facing: 1 | -1 = 1;
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsUsed = 0;
  private maxJumps = 2;
  private inWater = false;
  private wallSliding: -1 | 0 | 1 = 0;
  private groundPounding = false;
  private activeZipline: { track: ZiplineTrack; t: number } | null = null;
  private activeCart: MineCartView | null = null;
  private dodgeTimer = 0;
  private dodgeCd = 0;
  private invulnTimer = 0;
  private hurtAnimTimer = 0;
  private dropThroughTimer = 0;
  private respawnX = 210;
  private respawnY = 620;

  // Player stats & progression
  private hp = 120;
  private maxHp = 120;
  private armor = 0;
  private maxArmor = 0;
  private lives = 3;
  private maxLives = 3;
  private xp = 0;
  private xpToNext = 55;
  private runLevel = 1;
  private score = 0;
  private kills = 0;
  private raccoonsKilled = 0;
  private bossesKilled = 0;
  private ducklingsRescued = 0;
  private goldenEggsRun = 0;
  private secretsFound = 0;
  private breadRun = 0;
  private coinsRun = 0;
  private combo = 0;
  private comboTimer = 0;
  private stompCombo = 0;
  private maxDamageHit = 0;
  private biggestStreak = 0;
  private elapsedSec = 0;

  // Modifiers from upgrades + powerups
  private dmgMult = 1;
  private fireRateMult = 1;
  private speedMult = 1;
  private extraProjectiles = 0;
  private extraRicochet = 0;
  private explosiveLevel = 0;
  private critChanceAdd = 0;
  private regenPerSec = 0;
  private pickupRadiusBonus = 0;
  private cooldownMult = 1;
  private poisonLevel = 0;
  private fireLevel = 0;
  private lightningLevel = 0;
  private companionCount = 0;
  private activeUpgrades = new Map<string, { id: string; name: string; count: number; rarity: Rarity }>();
  private powerUpTimers: Partial<Record<PowerUpId, number>> = {};

  // Weapons & Ammo
  private unlockedWeapons: WeaponDef[] = [];
  private activeWeaponIdx = 0;
  private weaponMag = new Map<string, number>();
  private weaponReserve = new Map<string, number>();
  private fireCd = 0;
  private secondaryCd = 0;
  private reloading = false;
  private reloadTimer = 0;
  private reloadTotal = 1;

  // Abilities
  private abilityId = 'quack_attack';
  private abilityCd = 0;
  private abilityActiveTimer = 0;

  // Entities
  private enemies: EnemyEnt[] = [];
  private projectiles: ProjectileEnt[] = [];
  private pickups: PickupEnt[] = [];
  private followers: FollowerDuckling[] = [];
  private orbitalAngle = 0;
  private orbitalDucklings: Phaser.GameObjects.Sprite[] = [];
  private nextEnemyId = 1;
  private pendingSpawnIdx = 0;

  // Boss & Mode state
  private activeBoss: ActiveBossState | null = null;
  private minibossTriggered = false;
  private minibossDefeated = false;
  private mainBossTriggered = false;
  private bossRushIdx = 0;
  private wave = 1;
  private waveTimer = 0;
  private nestHp = 500;
  private nestMaxHp = 500;
  private chaosTimer = 18;
  private activeChaosEvent: string | null = null;
  private chaosActiveTimer = 0;
  private levelBanner = '';
  private levelBannerTimer = 0;
  private quipText: string | null = null;
  private quipTimer = 0;
  private currentSectionIdx = 1;
  private hudEmitTimer = 0;
  private playerAnimTimer = 0;
  private playerAnimFrame = 0;
  private runEnded = false;
  private paused = false;
  private toxicTick = 0;
  private prevGamepadButtons: boolean[] = [];

  // Keyboard
  private keys!: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    fireJ: Phaser.Input.Keyboard.Key;
    fireZ: Phaser.Input.Keyboard.Key;
    abilityQ: Phaser.Input.Keyboard.Key;
    secondaryE: Phaser.Input.Keyboard.Key;
    reloadR: Phaser.Input.Keyboard.Key;
    dashShift: Phaser.Input.Keyboard.Key;
    tab: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super('GameScene');
  }

  init(data: RunStartConfig): void {
    this.cfg = data || {
      mapId: SaveManager.get().selectedMap || 'world_1_industrial',
      mode: 'story',
      difficulty: SaveManager.get().selectedDifficulty || 'angry_duck',
    };
  }

  create(): void {
    const save = SaveManager.get();
    this.mapDef = MAPS_BY_ID[this.cfg.mapId] || MAPS[0];
    this.level = buildSideScrollLevel(this.mapDef, Date.now() % 997);

    // Reset state
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.followers = [];
    this.orbitalDucklings = [];
    this.platformViews = [];
    this.bridgeViews = [];
    this.crateViews = [];
    this.cageViews = [];
    this.eggViews = [];
    this.secretWallViews = [];
    this.secretOverlays = [];
    this.checkpointViews = [];
    this.powerUpViews = [];
    this.fallingViews = [];
    this.cartViews = [];
    this.bouncePadSprs = [];
    this.weatherParticles = [];
    this.ambientClouds = [];
    this.ambientBirds = [];
    this.ambientButterflies = [];
    this.rotatingCogs = [];
    this.swayingProps = [];
    this.waterShimmers = [];
    this.tumbleweeds = [];
    this.trafficVehicles = [];
    this.fogBands = [];
    this.lightningOverlay = null;
    this.lightningTimer = 7;
    this.skyBackdrop = null;
    this.activeUpgrades.clear();
    this.powerUpTimers = {};
    this.weaponMag.clear();
    this.weaponReserve.clear();
    this.activeBoss = null;
    this.minibossTriggered = false;
    this.minibossDefeated = !this.level.miniboss;
    this.mainBossTriggered = false;
    this.bossRushIdx = 0;
    this.pendingSpawnIdx = 0;
    this.runEnded = false;
    this.paused = false;
    this.activeZipline = null;
    this.activeCart = null;
    this.groundPounding = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.stompCombo = 0;
    this.score = 0;
    this.kills = 0;
    this.raccoonsKilled = 0;
    this.bossesKilled = 0;
    this.ducklingsRescued = 0;
    this.goldenEggsRun = 0;
    this.secretsFound = 0;
    this.breadRun = 0;
    this.coinsRun = 0;
    this.maxDamageHit = 0;
    this.biggestStreak = 0;
    this.elapsedSec = 0;
    this.wave = 1;
    this.waveTimer = 0;
    this.xp = 0;
    this.xpToNext = 55;
    this.runLevel = 1;
    this.currentSectionIdx = 1;
    this.chaosTimer = 15;
    this.activeChaosEvent = null;
    this.chaosActiveTimer = 0;

    // Resolve Character & Permanent Upgrades
    if (this.cfg.mode === 'raccoon_revenge') {
      this.charDef = RACCOON_REVENGE_CHAR;
    } else {
      this.charDef = CHARACTERS_BY_ID[save.selectedCharacter] || CHARACTERS_BY_ID['quack_norris'];
    }
    regenerateCharacterTextures(this, this.charDef.id, save.equippedCosmetics);
    const hasCustomLook = Boolean(
      save.equippedCosmetics?.skin ||
        save.equippedCosmetics?.hat ||
        save.equippedCosmetics?.outfit ||
        (save.equippedCosmetics?.glasses && save.equippedCosmetics.glasses !== 'glasses_aviator')
    );
    this.isIllustratedPete =
      this.charDef.id === 'quack_norris' && !hasCustomLook && this.textures.exists('art_pete_idle_0');

    const permHp = SaveManager.getPermBonus('perm_hp') * 15;
    const permDmg = (SaveManager.getPermBonus('perm_dmg') || SaveManager.getPermBonus('perm_damage')) * 0.08;
    const permSpd = (SaveManager.getPermBonus('perm_spd') || SaveManager.getPermBonus('perm_speed')) * 0.06;
    const permArmor = SaveManager.getPermBonus('perm_armor');
    const permCd = SaveManager.getPermBonus('perm_cd') * 0.07;

    this.maxHp = this.charDef.maxHp + permHp;
    this.hp = this.maxHp;
    this.maxArmor = this.charDef.armor + permArmor;
    this.armor = this.maxArmor;
    this.lives = this.cfg.mode === 'one_duck_army' ? 1 : 3;
    this.maxLives = this.lives;
    this.dmgMult = this.charDef.damageMult + permDmg + (this.cfg.mode === 'one_duck_army' ? 0.35 : 0);
    this.fireRateMult = 1;
    this.speedMult = 1 + permSpd;
    this.extraProjectiles = 0;
    this.extraRicochet = 0;
    this.explosiveLevel = 0;
    this.critChanceAdd = 0;
    this.regenPerSec = 0;
    this.pickupRadiusBonus = 0;
    this.cooldownMult = Math.max(0.45, 1 - permCd);
    this.poisonLevel = 0;
    this.fireLevel = 0;
    this.lightningLevel = 0;
    this.companionCount = 0;

    // Setup Weapons
    const unlockedIds = save.unlockedWeapons.length > 0 ? save.unlockedWeapons : ['pond_punisher', 'pond_pistol'];
    this.unlockedWeapons = unlockedIds.map((id) => WEAPONS_BY_ID[id]).filter(Boolean);
    if (this.unlockedWeapons.length === 0) this.unlockedWeapons = [WEAPONS[0]];
    const selIdx = this.unlockedWeapons.findIndex((w) => w.id === save.selectedWeapon);
    this.activeWeaponIdx = selIdx >= 0 ? selIdx : 0;
    this.unlockedWeapons.forEach((w) => {
      this.weaponMag.set(w.id, w.magSize);
      this.weaponReserve.set(w.id, w.id === 'pond_pistol' ? 999 : w.magSize * 5);
    });
    this.fireCd = 0;
    this.secondaryCd = 0;
    this.reloading = false;
    this.reloadTimer = 0;

    this.abilityId = save.selectedAbility || 'quack_attack';
    this.abilityCd = 0;
    this.abilityActiveTimer = 0;

    // Generate world-specific textured terrain & environment assets
    ensureWorldEnvironmentTextures(this, this.mapDef);

    // Build World Visuals & Geometry
    this.buildParallaxAndWeather();
    this.buildLevelGeometry();

    // Player Spawn
    this.px = this.cfg.bossOnly ? this.level.bossArenaX + 190 : this.level.spawnX;
    this.py = this.level.baseGroundY - 36;
    this.respawnX = this.px;
    this.respawnY = this.py;
    this.pvx = 0;
    this.pvy = 0;

    this.playerShadow = this.add.ellipse(this.px, this.py + 30, 56, 16, 0x140d07, 0.32).setDepth(38);
    const pScale = this.charDef.scale || 1;
    const initialTex = this.isIllustratedPete ? 'art_pete_idle_0' : `ss_char_${this.charDef.id}_idle_0`;
    this.playerSprite = this.add
      .sprite(this.px, this.py, this.textures.exists(initialTex) ? initialTex : `char_${this.charDef.id}_0`)
      .setOrigin(0.5, 0.85)
      .setDepth(40);
    const targetH = 82 * pScale;
    this.playerSprite.setScale(targetH / (this.playerSprite.height || 96));

    this.weaponSprite = this.add.image(this.px + 22, this.py - 28, this.getWeaponTexKey(this.getActiveWeapon())).setDepth(41);
    this.weaponSprite.setScale(0.92 * pScale);

    // Camera Setup — clamp vertical bounds cleanly right below ground so ZERO dead empty space shows underneath!
    const visibleBottomY = this.level.baseGroundY + 110;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.worldWidth, visibleBottomY);
    this.camFollowTarget = { x: this.px, y: this.py - 90 };
    cam.startFollow(this.camFollowTarget, true, 0.16, 0.16);
    this.updateCameraScale();
    this.scale.on('resize', this.updateCameraScale, this);

    // Input Setup
    this.setupInputs();
    this.setupBridgeHooks();

    // Per-Level Background Music
    SoundEngine.setMusicMood(this.resolveLevelMusicMood());

    const firstSection = this.mapDef.sectionNames?.[0] || this.mapDef.subtitle;
    this.showBanner(`${this.mapDef.name.toUpperCase()} · ${firstSection.toUpperCase()}`, 3.2);

    // Mode-specific setup
    if (this.cfg.mode === 'protect_nest') {
      this.nestHp = 550;
      this.nestMaxHp = 550;
      const nestSpr = this.add.image(420, this.level.baseGroundY - 24, 'prop_nest').setDepth(24);
      void nestSpr;
    }
    if (this.cfg.bossOnly || this.cfg.mode === 'boss_rush') {
      const targetId = this.cfg.replayBossId || this.mapDef.bossId;
      this.triggerBossEncounter(targetId, false);
    }

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.updateCameraScale, this);
    });
  }

  private resolveLevelMusicMood(): MusicMood {
    const mood = this.mapDef.musicMood || 'pond';
    return mood as MusicMood;
  }

  private updateCameraScale(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    const cam = this.cameras.main;
    const visibleWorldH = this.level.baseGroundY + 110; // ~800px world height so ground sits in bottom ~15%
    // Ensure viewport height in world units never exceeds visibleWorldH -> eliminates bottom void & black borders!
    const minZoomForHeight = h / (visibleWorldH - 20);
    const preferredZoom = w < 700 ? Math.max(minZoomForHeight, w / 560) : Math.max(minZoomForHeight, Math.min(1.24, h / 680));
    const zoom = Phaser.Math.Clamp(Math.max(minZoomForHeight, preferredZoom), 0.78, 1.55);
    cam.setZoom(zoom);

    if (this.skyBackdrop) {
      this.skyBackdrop.setSize(w, h);
    }
    if (this.lightningOverlay) {
      this.lightningOverlay.setSize(w, h);
    }
    if (this.bgMain) {
      const tex = this.textures.get(this.bgMain.texture.key).getSourceImage() as HTMLImageElement;
      const th = tex?.height || 768;
      // Scale uniformly by viewport height so image never stretches and always covers 100% height + tiles smoothly
      const sc = Math.max(h / th, 0.5);
      this.bgMain.setSize(w, h).setTileScale(sc, sc);
    }
    if (this.bgFar) {
      const tex = this.textures.get(this.bgFar.texture.key).getSourceImage() as HTMLImageElement;
      const th = tex?.height || 768;
      const sc = Math.max(h / th, 0.5);
      this.bgFar.setSize(w, h).setTileScale(sc, sc);
    }
  }

  private buildParallaxAndWeather(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;

    // Sky Backdrop matching biome so zero black letterbox ever appears
    const skyCol =
      this.mapDef.id === 'world_3_neon_city' || this.mapDef.id === 'world_6_purple_mountain'
        ? 0x1e1b4b
        : this.mapDef.id === 'world_10_trailer_park'
          ? 0x271917
          : this.mapDef.id === 'world_9_secret_lab' || this.mapDef.id === 'the_final_quackdown'
            ? 0x1e293b
            : 0xf59e0b;
    this.skyBackdrop = this.add.rectangle(0, 0, w, h, skyCol, 1).setOrigin(0, 0).setScrollFactor(0).setDepth(-40);

    if (this.textures.exists('art_bg_level1_far_forest')) {
      this.bgFar = this.add
        .tileSprite(0, 0, w, h, 'art_bg_level1_far_forest')
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(-35)
        .setAlpha(0.5);
    }

    const bgKey = this.mapDef.bgAssetKey ? `art_bg_${this.mapDef.bgAssetKey}` : 'art_bg_level1_sunset_farm';
    const finalBg = this.textures.exists(bgKey) ? bgKey : 'art_bg_level1_sunset_farm';
    if (this.textures.exists(finalBg)) {
      this.bgMain = this.add
        .tileSprite(0, 0, w, h, finalBg)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(-30)
        .setAlpha(0.88)
        .setTint(0xe7e5e4);
    }

    // Drifting sky clouds & distant flying birds (purely decorative, subtle contrast behind foreground!)
    for (let i = 0; i < 6; i++) {
      const c = this.add
        .image(Math.random() * w, 46 + (i % 3) * 52, 'env_cloud_puff')
        .setScrollFactor(0)
        .setDepth(-22)
        .setAlpha(this.mapDef.id === 'world_10_trailer_park' ? 0.25 : 0.42)
        .setScale(0.75 + (i % 3) * 0.22);
      if (this.mapDef.id === 'world_10_trailer_park') c.setTint(0x64748b);
      this.ambientClouds.push({ spr: c, speed: 10 + (i % 4) * 5, baseY: c.y });
    }
    for (let i = 0; i < 5; i++) {
      const b = this.add
        .image(Math.random() * w, 78 + (i % 3) * 44, 'env_bird_silhouette')
        .setScrollFactor(0)
        .setDepth(-21)
        .setAlpha(0.5)
        .setScale(0.7 + (i % 2) * 0.25);
      this.ambientBirds.push({ spr: b, speed: 34 + i * 7, baseY: b.y, phase: i * 1.4 });
    }

    // World 2, 6, 10 drifting ground fog layers
    if (
      this.mapDef.id === 'world_2_mutant_farm' ||
      this.mapDef.id === 'world_6_purple_mountain' ||
      this.mapDef.id === 'world_10_trailer_park' ||
      this.mapDef.id === 'swamp_of_no_return'
    ) {
      const fogCol = this.mapDef.id === 'world_6_purple_mountain' ? 0xc084fc : 0xd1fae5;
      for (let i = 0; i < 3; i++) {
        const band = this.add
          .rectangle(i * 480, this.level.baseGroundY - 38 - i * 18, 520, 44, fogCol, 0.14)
          .setScrollFactor(0.35, 1)
          .setDepth(8);
        this.fogBands.push({ rect: band, speed: 18 + i * 7, baseAlpha: 0.14, phase: i * 1.9 });
      }
    }

    // World 10 Thunderstorm Lightning Flash layer
    if (this.mapDef.id === 'world_10_trailer_park') {
      this.lightningOverlay = this.add.rectangle(0, 0, w, h, 0xfef9c3, 0).setOrigin(0, 0).setScrollFactor(0).setDepth(74);
    }

    if (this.mapDef.hasDarkSection) {
      this.darkOverlay = this.add.graphics().setScrollFactor(0).setDepth(85);
    }

    const weather = this.mapDef.weather || 'none';
    if (weather !== 'none') {
      const count = weather === 'rain' ? 38 : weather === 'snow' ? 32 : 22;
      const col =
        weather === 'snow'
          ? 0xf8fafc
          : weather === 'rain'
            ? 0x7dd3fc
            : weather === 'ash'
              ? 0xfdba74
              : 0xfef08a;
      for (let i = 0; i < count; i++) {
        const dot = this.add
          .circle(Math.random() * w, Math.random() * h, weather === 'fireflies' ? 3 : 2.3, col, 0.72)
          .setScrollFactor(0)
          .setDepth(75);
        this.weatherParticles.push({
          gfx: dot,
          x: dot.x,
          y: dot.y,
          vx: weather === 'rain' ? -95 : weather === 'fireflies' ? 18 : -24,
          vy: weather === 'rain' ? 430 : weather === 'snow' ? 72 : weather === 'ash' ? -35 : 10,
          phase: i * 0.7,
        });
      }
    }
  }

  private buildLevelGeometry(): void {
    // 1. Rich Biome Scenery Landmarks + Animated Details (deeper tone so gameplay pops!)
    const sceneryTexMap: Record<string, string> = {
      barn: 'ss_barn_red',
      windmill: 'ss_windmill_tower',
      cypress: this.textures.exists('art_cypress_tree') ? 'art_cypress_tree' : 'prop_tree',
      snow_pine: 'prop_pine',
      neon_sign: 'ss_factory_neon',
      gear_pipe: 'env_prop_gear_pipe',
      mushroom: 'env_prop_mushroom',
      hollow_log: 'env_prop_hollow_log',
      waterfall: 'env_prop_waterfall',
      cactus: 'env_prop_cactus',
      mine_shaft: 'env_prop_mine_shaft',
      marquee: 'env_prop_marquee',
      fountain: 'env_prop_fountain',
      tombstone: 'env_prop_tombstone',
      lantern: 'env_prop_lantern',
      race_gantry: 'env_prop_race_gantry',
      cryo_tube: 'env_prop_cryo_tube',
      trailer: 'env_prop_trailer',
      junk_pile: 'env_prop_junk_pile',
      dog_house: 'env_prop_dog_house',
      lava_crack: 'env_prop_lava_crack',
      ruined_building: 'env_prop_ruined_building',
      broken_fence: 'env_prop_broken_fence',
      graffiti_wall: 'env_prop_graffiti_wall',
    };
    this.level.scenery.forEach((sc, idx) => {
      const key = sceneryTexMap[sc.kind] || 'ss_barn_red';
      if (this.textures.exists(key)) {
        const img = this.add.image(sc.x, sc.y, key).setOrigin(0.5, 1).setDepth(5).setTint(0xe4e4e7);
        img.setScale((sc.scale || 1) * (key.startsWith('art_') ? 0.52 : 1));
        if (sc.kind === 'cypress' || sc.kind === 'snow_pine') {
          this.swayingProps.push({ spr: img, baseAngle: 0, phase: idx * 0.9, amp: 1.5 });
        }
        if (sc.kind === 'gear_pipe' || sc.kind === 'windmill') {
          const cog = this.add.image(sc.x + 28, sc.y - 122, 'env_cogwheel').setDepth(4).setScale(0.65).setTint(0xcbd5e1);
          this.rotatingCogs.push(cog);
        }
        if (sc.kind === 'mushroom' || sc.kind === 'cypress') {
          if (idx % 2 === 0 && (this.mapDef.id === 'world_2_mutant_farm' || this.mapDef.id === 'world_8_duck_sanctuary')) {
            const bf = this.add.image(sc.x, sc.y - 72, 'env_butterfly').setDepth(30).setScale(0.85);
            this.ambientButterflies.push({ spr: bf, baseX: sc.x, baseY: sc.y - 72, phase: idx * 1.3 });
          }
        }
      }
    });

    // World-specific moving props: Desert tumbleweeds & City/Speedway background traffic
    if (this.mapDef.id === 'world_4_desert_canyon') {
      for (let i = 0; i < 6; i++) {
        const tw = this.add.image(900 + i * 2100, this.level.baseGroundY - 18, 'env_tumbleweed').setDepth(7).setAlpha(0.78);
        this.tumbleweeds.push({ spr: tw, speed: 68 + (i % 3) * 20, minX: 400 + i * 2100, maxX: 1950 + i * 2100 });
      }
    }
    if (this.mapDef.id === 'world_3_neon_city' || this.mapDef.id === 'world_7_turbo_speedway') {
      for (let i = 0; i < 8; i++) {
        const car = this.add
          .image(600 + i * 1650, this.level.baseGroundY - 38 - (i % 2) * 32, 'env_car_silhouette')
          .setDepth(3)
          .setAlpha(0.62);
        const dir = i % 2 === 0 ? 1 : -1;
        car.setFlipX(dir < 0);
        this.trafficVehicles.push({
          spr: car,
          speed: dir * (160 + (i % 3) * 45),
          minX: 200,
          maxX: this.level.worldWidth - 200,
        });
      }
    }

    // 2. Water Zones (Rich shaded water + animated wave highlights + cattails!)
    this.level.waterZones.forEach((wz, idx) => {
      const col = wz.toxic ? 0x65a30d : this.mapDef.waterColor || 0x0ea5e9;
      this.add.rectangle(wz.x + wz.w * 0.5, (wz.surfaceY + wz.bottomY) * 0.5, wz.w, wz.bottomY - wz.surfaceY, col, 0.72).setDepth(45);
      this.add.rectangle(wz.x + wz.w * 0.5, wz.surfaceY + 4, wz.w, 8, wz.toxic ? 0xbef264 : 0xbae6fd, 0.78).setDepth(46);
      for (let s = 0; s < 3; s++) {
        const sx = wz.x + 55 + s * (wz.w * 0.28);
        const sh = this.add.rectangle(sx, wz.surfaceY + 18 + s * 14, 48, 4, 0xe0f2fe, 0.45).setDepth(47);
        this.waterShimmers.push({ gfx: sh, baseX: sx, phase: idx + s * 1.4 });
      }
      if (this.textures.exists('art_cattails_lilypad')) {
        this.add.image(wz.x + 28, wz.surfaceY + 6, 'art_cattails_lilypad').setOrigin(0.5, 1).setScale(0.32).setDepth(47);
        this.add.image(wz.x + wz.w - 28, wz.surfaceY + 6, 'art_cattails_lilypad').setOrigin(0.5, 1).setScale(0.32).setFlipX(true).setDepth(47);
      }
    });

    // 3. Textured Grounds (Zero flat rectangles / zero red horizontal lines!)
    const groundTexKey = getGroundTextureKey(this.mapDef.id);
    this.level.grounds.forEach((gr) => {
      const h = Math.max(190, this.level.worldHeight - gr.topY + 90);
      if (gr.kind === 'wood_bridge' && this.textures.exists('art_wood_bridge')) {
        // Support wooden beams down into water
        this.add.rectangle(gr.x + 18, gr.topY + 75, 14, 150, 0x451a03).setStrokeStyle(2.5, 0x140d07).setDepth(14);
        this.add.rectangle(gr.x + gr.w - 18, gr.topY + 75, 14, 150, 0x451a03).setStrokeStyle(2.5, 0x140d07).setDepth(14);
        const br = this.add.tileSprite(gr.x, gr.topY - 4, gr.w, 34, 'art_wood_bridge').setOrigin(0, 0).setDepth(18);
        br.setTileScale(0.32, 0.32);
      } else {
        const gt = this.add.tileSprite(gr.x, gr.topY - 3, gr.w, h, groundTexKey).setOrigin(0, 0).setDepth(15);
        gt.setTileScale(0.75, 0.75);
      }
    });

    // 4. One-Way & Moving Platforms (World-matched textures!)
    const platTex = this.textures.exists(getPlatformTextureKey(this.mapDef.id))
      ? getPlatformTextureKey(this.mapDef.id)
      : this.textures.exists('art_wood_platform')
        ? 'art_wood_platform'
        : 'ss_crate_wood';
    this.level.platforms.forEach((p) => {
      const spr = this.add.tileSprite(p.x, p.y, p.w, p.h, platTex).setOrigin(0, 0).setDepth(19);
      if (platTex.startsWith('art_')) spr.setTileScale(0.28, 0.28);
      this.platformViews.push({ data: p, spr, prevX: p.x, prevY: p.y });
    });

    // 5. Collapsing Bridges
    const brTex = this.textures.exists('art_wood_bridge') ? 'art_wood_bridge' : 'ss_crate_wood';
    this.level.collapsingBridges.forEach((cb) => {
      const spr = this.add.tileSprite(cb.x, cb.y, cb.w, cb.h, brTex).setOrigin(0, 0).setDepth(19);
      spr.setTileScale(0.28, 0.28).setTint(0xfca5a5);
      this.bridgeViews.push({ data: cb, spr, baseX: cb.x });
    });

    // 6. Ziplines
    this.level.ziplines.forEach((z) => {
      const g = this.add.graphics().setDepth(18);
      g.lineStyle(5, 0x140d07, 1);
      g.lineBetween(z.x1, z.y1, z.x2, z.y2);
      g.lineStyle(2.5, 0xfacc15, 1);
      g.lineBetween(z.x1, z.y1, z.x2, z.y2);
      g.fillStyle(0x475569, 1);
      g.fillCircle(z.x1, z.y1, 7);
      g.fillCircle(z.x2, z.y2, 7);
    });

    // 7. Bounce Pads
    this.level.bouncePads.forEach((bp) => {
      const pad = this.add.ellipse(bp.x, bp.y - 8, 56, 18, 0xf43f5e, 1).setStrokeStyle(3, 0x140d07).setDepth(21);
      this.bouncePadSprs.push({ x: bp.x, y: bp.y, boostVy: bp.boostVy, gfx: pad });
    });

    // 8. Mine Carts
    this.level.mineCarts.forEach((mc) => {
      const box = this.add.rectangle(0, -18, 64, 30, 0x64748b).setStrokeStyle(3, 0x140d07);
      const w1 = this.add.circle(-18, -2, 8, 0x18181b).setStrokeStyle(2, 0xfacc15);
      const w2 = this.add.circle(18, -2, 8, 0x18181b).setStrokeStyle(2, 0xfacc15);
      const c = this.add.container(mc.x, mc.y, [box, w1, w2]).setDepth(26);
      this.cartViews.push({ data: mc, gfx: c });
    });

    // 9. Falling Hazards
    this.level.fallingHazards.forEach((fh) => {
      const col = fh.kind === 'stalactite' ? 0xa855f7 : fh.kind === 'rock' ? 0x92400e : 0x78350f;
      const body = this.add.polygon(0, 0, [0, -28, 22, 16, -22, 16], col).setStrokeStyle(3, 0x140d07);
      const c = this.add.container(fh.x, fh.y, [body]).setDepth(28);
      this.fallingViews.push({ data: fh, gfx: c });
    });

    // 10. Secret Rooms & Breakable Secret Walls
    this.level.secrets.forEach((sr) => {
      const cover = this.add
        .rectangle(sr.x + sr.w * 0.5, sr.y + sr.h * 0.5, sr.w, sr.h, 0x0f172a, 0.88)
        .setStrokeStyle(3, 0x140d07)
        .setDepth(58);
      this.secretOverlays.push({ room: sr, rect: cover });
    });
    this.level.secretWalls.forEach((sw) => {
      const rect = this.add
        .rectangle(sw.x + sw.w * 0.5, sw.y + sw.h * 0.5, sw.w, sw.h, 0x78716c, 1)
        .setStrokeStyle(3.5, 0x140d07)
        .setDepth(25);
      const crack = this.add.graphics().setDepth(26);
      crack.lineStyle(3, 0x140d07, 1);
      crack.lineBetween(sw.x + 12, sw.y + 8, sw.x + 28, sw.y + sw.h * 0.5);
      crack.lineBetween(sw.x + 28, sw.y + sw.h * 0.5, sw.x + 14, sw.y + sw.h - 10);
      this.secretWallViews.push({ data: sw, rect, crack });
    });

    // 11. Crates, Hay Bales, TNT Barrels & Destructible Wooden Signs!
    this.level.crates.forEach((cr) => {
      const key =
        cr.kind === 'sign'
          ? 'env_destructible_sign'
          : cr.kind === 'barrel_tnt'
            ? this.textures.exists('art_explosive_barrel')
              ? 'art_explosive_barrel'
              : 'ss_barrel_explosive'
            : cr.kind === 'hay_bale'
              ? this.textures.exists('art_hay_bale')
                ? 'art_hay_bale'
                : 'ss_hay_bale'
              : this.textures.exists('art_crate')
                ? 'art_crate'
                : 'ss_crate_wood';
      const spr = this.add.image(cr.x, cr.y, key).setOrigin(0.5, 1).setDepth(23);
      spr.setScale((cr.kind === 'sign' ? 58 : 48) / (spr.height || 64));
      let signLabel: Phaser.GameObjects.Text | undefined;
      if (cr.kind === 'sign' && cr.signText) {
        signLabel = this.add
          .text(cr.x, cr.y - 42, cr.signText, {
            fontFamily: '"Bangers", Impact, sans-serif',
            fontSize: '10px',
            color: '#140d07',
          })
          .setOrigin(0.5)
          .setDepth(24);
      }
      this.crateViews.push({ data: cr, spr, signLabel });
    });

    // 12. Duckling Cages
    const cageTex = this.textures.exists('art_duck_cage') ? 'art_duck_cage' : 'prop_cage';
    this.level.cages.forEach((cg) => {
      const spr = this.add.image(cg.x, cg.y, cageTex).setOrigin(0.5, 1).setDepth(24);
      spr.setScale(58 / (spr.height || 58));
      this.cageViews.push({ data: cg, spr });
    });

    // 13. Golden Eggs
    const eggTex = this.textures.exists('art_golden_egg') ? 'art_golden_egg' : 'ss_golden_egg';
    this.level.goldenEggs.forEach((eg) => {
      const spr = this.add.image(eg.x, eg.y, eggTex).setDepth(26);
      spr.setScale(34 / (spr.height || 50));
      this.eggViews.push({ data: eg, spr, baseY: eg.y });
    });

    // 14. Checkpoints
    this.level.checkpoints.forEach((cp) => {
      const spr = this.add.image(cp.x, cp.y, 'ss_checkpoint_off').setOrigin(0.5, 1).setDepth(20);
      this.checkpointViews.push({ data: cp, spr });
    });

    // 15. Power-Up Spawns
    this.level.powerUps.forEach((pu) => {
      const meta = POWERUP_META[pu.kind];
      const ring = this.add.circle(pu.x, pu.y, 20, Phaser.Display.Color.HexStringToColor(meta.color).color, 0.28).setDepth(25);
      ring.setStrokeStyle(2.5, 0x140d07);
      const spr = this.add.image(pu.x, pu.y, meta.tex).setDepth(26);
      this.powerUpViews.push({ data: pu, spr, ring, collected: false, baseY: pu.y });
    });
  }

  private mouseFireHeld = false;
  private mouseFireQueued = false;

  private setupInputs(): void {
    this.mouseFireHeld = false;
    this.mouseFireQueued = false;
    const canvas = this.game.canvas;
    const down = (e: MouseEvent) => {
      if (this.paused || this.runEnded) return;
      if (e.button === 0) { this.mouseFireHeld = true; this.mouseFireQueued = true; }
      if (e.button === 2) { e.preventDefault(); this.fireSecondary(); }
    };
    const up = (e: MouseEvent) => { if (e.button === 0) this.mouseFireHeld = false; };
    const reset = () => { this.mouseFireHeld = false; this.mouseFireQueued = false; };
    const context = (e: MouseEvent) => e.preventDefault();
    canvas.addEventListener('mousedown', down);
    canvas.addEventListener('contextmenu', context);
    window.addEventListener('mouseup', up);
    window.addEventListener('blur', reset);
    this.events.once('shutdown', () => {
      canvas.removeEventListener('mousedown', down);
      canvas.removeEventListener('contextmenu', context);
      window.removeEventListener('mouseup', up);
      window.removeEventListener('blur', reset);
      reset();
    });
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      fireJ: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      fireZ: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z),
      abilityQ: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      secondaryE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      reloadR: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      dashShift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      tab: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };

    kb.on('keydown-ESC', () => {
      if (!this.runEnded) GameBridge.onPauseRequested();
    });
    kb.on('keydown-TAB', (e: KeyboardEvent) => {
      e.preventDefault();
      GameBridge.cycleWeaponInPhaser();
    });
    kb.on('keydown-Q', () => GameBridge.triggerAbilityInPhaser());
    kb.on('keydown-E', () => GameBridge.triggerSecondaryInPhaser());
    kb.on('keydown-R', () => GameBridge.triggerReloadInPhaser());
    kb.on('keydown-SHIFT', () => GameBridge.triggerDodgeInPhaser());
  }

  private setupBridgeHooks(): void {
    GameBridge.setPausedInPhaser = (paused) => {
      this.paused = paused;
      if (paused) { this.mouseFireHeld = false; this.mouseFireQueued = false; }
    };
    GameBridge.applyUpgradeInPhaser = (upg) => {
      this.applyUpgrade(upg);
      this.paused = false;
    };
    GameBridge.triggerAbilityInPhaser = () => this.activateAbility();
    GameBridge.triggerDodgeInPhaser = () => this.triggerDodge();
    GameBridge.triggerReloadInPhaser = () => this.startReload();
    GameBridge.triggerSecondaryInPhaser = () => this.fireSecondary();
    GameBridge.switchWeaponInPhaser = (idx) => this.switchWeapon(idx);
    GameBridge.cycleWeaponInPhaser = () => {
      if (this.unlockedWeapons.length <= 1) return;
      this.switchWeapon((this.activeWeaponIdx + 1) % this.unlockedWeapons.length);
    };
    GameBridge.grantMerchantHealOrBuff = (kind) => {
      if (kind === 'heal') this.hp = Math.min(this.maxHp, this.hp + 60);
      else if (kind === 'dmg') this.dmgMult += 0.2;
      else if (kind === 'ammo') {
        const w = this.getActiveWeapon();
        this.weaponMag.set(w.id, w.magSize);
        this.weaponReserve.set(w.id, w.magSize * 5);
      }
      this.paused = false;
    };
    GameBridge.returnToMenuInPhaser = () => {
      this.scene.stop('GameScene');
    };
  }

  private getActiveWeapon(): WeaponDef {
    return this.unlockedWeapons[this.activeWeaponIdx] || WEAPONS[0];
  }

  private getWeaponTexKey(w: WeaponDef): string {
    if (w.fireType === 'shotgun' && this.textures.exists('art_wep_shotgun')) return 'art_wep_shotgun';
    if (w.fireType === 'bullet' && this.textures.exists('art_wep_pistol')) return 'art_wep_pistol';
    if (w.fireType === 'grenade' && this.textures.exists('art_wep_grenade')) return 'art_wep_grenade';
    if ((w.fireType === 'laser' || w.fireType === 'confuse') && this.textures.exists('art_wep_blaster')) return 'art_wep_blaster';
    const ss = `ss_wep_${w.id}`;
    return this.textures.exists(ss) ? ss : 'art_wep_shotgun';
  }

  private switchWeapon(idx: number): void {
    if (idx < 0 || idx >= this.unlockedWeapons.length || idx === this.activeWeaponIdx) return;
    this.activeWeaponIdx = idx;
    this.reloading = false;
    this.reloadTimer = 0;
    const w = this.getActiveWeapon();
    this.weaponSprite.setTexture(this.getWeaponTexKey(w));
    SoundEngine.playUiClick();
  }

  private startReload(): void {
    const w = this.getActiveWeapon();
    const mag = this.weaponMag.get(w.id) ?? 0;
    const res = this.weaponReserve.get(w.id) ?? 0;
    if (this.reloading || mag >= w.magSize || res <= 0) return;
    this.reloading = true;
    this.reloadTotal = (w.reloadMs / 1000) / Math.max(1, this.fireRateMult);
    this.reloadTimer = this.reloadTotal;
    SoundEngine.playReloadClick();
  }

  private triggerDodge(): void {
    if (this.dodgeCd > 0 || this.dodgeTimer > 0) return;
    this.dodgeTimer = 0.22;
    this.dodgeCd = 0.85;
    this.invulnTimer = Math.max(this.invulnTimer, 0.28);
    this.pvx = this.facing * 520;
    SoundEngine.playJump(false);
  }

  private activateAbility(): void {
    if (this.abilityCd > 0) return;
    const ab = ABILITIES_BY_ID[this.abilityId];
    if (!ab) return;
    this.abilityCd = (ab.cooldownMs / 1000) * this.cooldownMult;
    this.abilityActiveTimer = ab.durationMs / 1000;
    SoundEngine.playQuack(0.95);

    if (ab.id === 'quack_attack' || ab.id === 'mighty_honk') {
      if (ab.id === 'mighty_honk') SoundEngine.playHonk();
      const ring = this.add.circle(this.px, this.py - 28, 22, 0xfacc15, 0.35).setStrokeStyle(4, 0x140d07).setDepth(55);
      this.tweens.add({ targets: ring, radius: 220, alpha: 0, duration: 360, onComplete: () => ring.destroy() });
      // Knockback enemies & shatter enemy projectiles
      this.projectiles = this.projectiles.filter((p) => {
        if (!p.fromPlayer && Phaser.Math.Distance.Between(this.px, this.py - 28, p.x, p.y) < 230) {
          p.spr.destroy();
          return false;
        }
        return true;
      });
      this.enemies.forEach((e) => {
        const d = Phaser.Math.Distance.Between(this.px, this.py, e.x, e.y);
        if (d < 240) {
          this.damageEnemy(e, 65 * this.dmgMult, true);
          e.vx = (e.x >= this.px ? 1 : -1) * 320;
        }
      });
      if (this.activeBoss && Phaser.Math.Distance.Between(this.px, this.py, this.activeBoss.x, this.activeBoss.y) < 260) {
        this.damageBoss(85 * this.dmgMult);
      }
    } else if (ab.id === 'emergency_egg') {
      this.pvy = -440;
      this.pvx = -this.facing * 260;
      this.triggerExplosion(this.px, this.py - 20, 145, 130 * this.dmgMult);
    } else if (ab.id === 'duck_army') {
      this.spawnFollowerDuckling();
    } else if (ab.id === 'duck_and_cover' || ab.id === 'pond_dive') {
      this.invulnTimer = Math.max(this.invulnTimer, ab.durationMs / 1000);
    } else if (ab.id === 'feather_storm') {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        this.spawnProjectile({
          x: this.px,
          y: this.py - 30,
          vx: Math.cos(ang) * 580,
          vy: Math.sin(ang) * 580,
          damage: 32 * this.dmgMult,
          fromPlayer: true,
          radius: 10,
          life: 0.9,
          pierce: 2,
          tex: 'proj_feather',
        });
      }
    }
    this.showQuip(ab.name.toUpperCase() + '!');
  }

  private fireSecondary(): void {
    if (this.secondaryCd > 0 || this.reloading) return;
    const w = this.getActiveWeapon();
    this.secondaryCd = 2.6 * this.cooldownMult;
    SoundEngine.playShoot(w.fireType);
    for (let i = -1; i <= 1; i++) {
      this.spawnProjectile({
        x: this.px + this.facing * 24,
        y: this.py - 32,
        vx: this.facing * w.projectileSpeed * 0.95,
        vy: i * 110,
        damage: w.damage * 1.45 * this.dmgMult,
        fromPlayer: true,
        radius: 13,
        life: 1.1,
        pierce: 2,
        explosiveRadius: 90,
        tex: 'proj_rubber_duck',
        weaponId: w.id,
      });
    }
  }

  private spawnProjectile(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    fromPlayer: boolean;
    radius: number;
    life: number;
    pierce?: number;
    ricochet?: number;
    explosiveRadius?: number;
    gravity?: number;
    homing?: boolean;
    chainCount?: number;
    knockback?: number;
    tex?: string;
    weaponId?: string;
  }): void {
    const tex = opts.tex || (opts.fromPlayer ? 'proj_bullet' : 'proj_enemy');
    const spr = this.add.image(opts.x, opts.y, this.textures.exists(tex) ? tex : 'proj_bullet').setDepth(42);
    spr.setRotation(Math.atan2(opts.vy, opts.vx));
    this.projectiles.push({
      spr,
      x: opts.x,
      y: opts.y,
      vx: opts.vx,
      vy: opts.vy,
      damage: opts.damage,
      fromPlayer: opts.fromPlayer,
      radius: opts.radius,
      life: opts.life,
      pierce: opts.pierce ?? 1,
      ricochet: opts.ricochet ?? 0,
      explosiveRadius: opts.explosiveRadius ?? 0,
      gravity: opts.gravity ?? 0,
      homing: Boolean(opts.homing),
      chainCount: opts.chainCount ?? 0,
      knockback: opts.knockback ?? 90,
      weaponId: opts.weaponId,
      hitIds: new Set<number>(),
    });
  }

  private firePrimaryWeapon(): void {
    if (this.fireCd > 0 || this.reloading) return;
    const w = this.getActiveWeapon();
    const mag = this.weaponMag.get(w.id) ?? 0;
    if (mag <= 0) {
      const res = this.weaponReserve.get(w.id) ?? 0;
      if (res > 0) {
        this.startReload();
      } else {
        // Auto-switch to a loaded weapon if empty & out of reserve
        const nextLoaded = this.unlockedWeapons.findIndex(
          (uw) => (this.weaponMag.get(uw.id) ?? 0) > 0 || (this.weaponReserve.get(uw.id) ?? 0) > 0 || uw.id === 'pond_pistol'
        );
        if (nextLoaded >= 0 && nextLoaded !== this.activeWeaponIdx) {
          this.switchWeapon(nextLoaded);
          this.showQuip('OUT OF AMMO! SWITCHING!');
        } else {
          // Emergency pistol refill so never softlocked
          this.weaponMag.set(w.id, Math.max(4, Math.floor(w.magSize / 2)));
        }
      }
      return;
    }

    this.weaponMag.set(w.id, mag - 1);
    if (mag - 1 <= 0) {
      if ((this.weaponReserve.get(w.id) ?? 0) > 0) {
        this.startReload();
      }
    }

    const rapidActive = (this.powerUpTimers.rapid_quack || 0) > 0 ? 1.6 : 1;
    const superActive = (this.powerUpTimers.super_duck || 0) > 0 ? 1.35 : 1;
    const doubleDmg = (this.powerUpTimers.double_damage || 0) > 0 ? 2 : 1;
    const angry = this.abilityActiveTimer > 0 && this.abilityId === 'angry_bird_mode' ? 1.5 : 1;

    this.fireCd = (w.fireRateMs / 1000) / Math.max(0.5, this.fireRateMult * rapidActive * superActive * angry);
    SoundEngine.playShoot(w.fireType);

    const muzzleX = this.px + this.facing * 36;
    const muzzleY = this.py - 30;
    const mfKey = Math.random() < 0.5 ? 'art_muzzle_flash_0' : 'art_muzzle_flash_1';
    if (this.textures.exists(mfKey)) {
      const mf = this.add.image(muzzleX, muzzleY, mfKey).setFlipX(this.facing < 0).setDepth(43).setScale(0.32);
      this.tweens.add({ targets: mf, alpha: 0, scale: 0.48, duration: 75, onComplete: () => mf.destroy() });
    }
    if (this.textures.exists('art_shell_casing_0')) {
      const casing = this.add.image(this.px + this.facing * 12, muzzleY - 4, 'art_shell_casing_0').setDepth(41).setScale(0.26);
      this.tweens.add({
        targets: casing,
        x: casing.x - this.facing * 34,
        y: casing.y + 38,
        angle: 260,
        alpha: 0,
        duration: 380,
        onComplete: () => casing.destroy(),
      });
    }

    const totalPellets = w.pellets + this.extraProjectiles;
    const isCrit = Math.random() < this.charDef.critChance + w.critBonus + this.critChanceAdd;
    const baseDmg = w.damage * this.dmgMult * doubleDmg * superActive * angry * (isCrit ? 1.65 : 1);
    const tex =
      w.fireType === 'grenade'
        ? 'proj_rubber_duck'
        : w.fireType === 'explosive' || w.fireType === 'nuke'
          ? 'proj_bread'
          : w.fireType === 'laser'
            ? 'proj_egg'
            : w.fireType === 'confuse'
              ? 'proj_feather'
              : 'proj_bullet';

    for (let i = 0; i < totalPellets; i++) {
      const spread = (Math.random() - 0.5) * w.spreadRad;
      const spd = w.projectileSpeed;
      const vx = Math.cos(spread) * spd * this.facing;
      const vy = Math.sin(spread) * spd + (w.fireType === 'grenade' ? -260 : 0);
      this.spawnProjectile({
        x: muzzleX,
        y: muzzleY,
        vx,
        vy,
        damage: baseDmg,
        fromPlayer: true,
        radius: w.fireType === 'explosive' || w.fireType === 'nuke' ? 13 : 9,
        life: w.range / Math.max(200, spd),
        pierce: w.pierce,
        ricochet: this.extraRicochet,
        explosiveRadius: (w.explosiveRadius || 0) + this.explosiveLevel * 45,
        gravity: w.fireType === 'grenade' ? 760 : 0,
        homing: w.homing,
        chainCount: (w.chainCount || 0) + this.lightningLevel,
        knockback: w.knockback,
        tex,
        weaponId: w.id,
      });
    }
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number): void {
    SoundEngine.playExplosion(radius > 110);
    const shakeScale = SaveManager.get().settings.screenShake;
    if (shakeScale > 0) this.cameras.main.shake(150, 0.008 * shakeScale);

    const expKey = this.textures.exists('art_explosion') ? 'art_explosion' : 'ss_explosion_0';
    const spr = this.add.image(x, y, expKey).setDepth(56).setScale(0.35);
    this.tweens.add({
      targets: spr,
      scale: (radius / 85) * 0.72,
      alpha: 0,
      duration: 280,
      onComplete: () => spr.destroy(),
    });

    this.enemies.forEach((e) => {
      if (Phaser.Math.Distance.Between(x, y, e.x, e.y) <= radius + e.radius) {
        this.damageEnemy(e, damage, true);
      }
    });
    if (this.activeBoss && Phaser.Math.Distance.Between(x, y, this.activeBoss.x, this.activeBoss.y - 40) <= radius + 65) {
      this.damageBoss(damage);
    }
  }

  private showBanner(text: string, sec = 2.6): void {
    this.levelBanner = text;
    this.levelBannerTimer = sec;
  }

  private showQuip(text: string): void {
    this.quipText = text;
    this.quipTimer = 2.1;
  }

  private spawnPopupText(x: number, y: number, text: string, color = '#fef08a'): void {
    if (!SaveManager.get().settings.floatingDamage) return;
    const t = this.add
      .text(x, y, text, {
        fontFamily: '"Bangers", Impact, sans-serif',
        fontSize: '20px',
        color,
        stroke: '#140d07',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(68);
    this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 550, onComplete: () => t.destroy() });
  }

  private spawnPickup(kind: PickupEnt['kind'], x: number, y: number, value: number): void {
    const tex = `pickup_${kind}`;
    const spr = this.add.image(x, y, this.textures.exists(tex) ? tex : 'pickup_coin').setDepth(32);
    this.pickups.push({
      spr,
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: -190 - Math.random() * 90,
      value,
      life: 16,
    });
  }

  private spawnFollowerDuckling(): void {
    if (this.followers.length >= 6) return;
    const spr = this.add.sprite(this.px - this.facing * 32, this.py - 12, 'prop_duckling').setDepth(39);
    this.followers.push({ spr, x: spr.x, y: spr.y, peckCd: 0.4 });
  }

  private gainXp(amount: number): void {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.runLevel += 1;
      this.xpToNext = Math.round(this.xpToNext * 1.24 + 22);
      const pool = Phaser.Utils.Array.Shuffle([...UPGRADES]).slice(0, 3);
      const settings = SaveManager.get().settings;
      if (!settings.manualUpgrades) {
        const lowHp = this.hp / Math.max(1, this.maxHp) < 0.45;
        const table = lowHp ? UPGRADE_PRIORITY_SURVIVAL : UPGRADE_PRIORITY_OFFENSE;
        const scored = [...pool].sort((a, b) => (table[b.statKey] || 40) - (table[a.statKey] || 40));
        const best = scored[0] || pool[0];
        if (best) {
          this.applyUpgrade(best);
          SoundEngine.playPickup();
          if (settings.showUpgradeToasts) {
            const reason = lowHp
              ? 'Auto-picked survivability while HP was low'
              : `Auto-picked best ${best.statKey} boost`;
            GameBridge.onUpgradeToast(best, reason);
          }
        }
      } else {
        this.paused = true;
        GameBridge.onShowUpgrades(pool);
        break;
      }
    }
  }

  private applyUpgrade(upg: UpgradeDef): void {
    const existing = this.activeUpgrades.get(upg.id);
    this.activeUpgrades.set(upg.id, {
      id: upg.id,
      name: upg.name,
      count: (existing?.count || 0) + 1,
      rarity: upg.rarity,
    });

    switch (upg.statKey) {
      case 'damage':
        this.dmgMult += upg.value;
        break;
      case 'fireRate':
        this.fireRateMult += upg.value;
        break;
      case 'moveSpeed':
        this.speedMult += upg.value;
        break;
      case 'projectiles':
        this.extraProjectiles += upg.value;
        break;
      case 'ricochet':
        this.extraRicochet += upg.value;
        break;
      case 'explosive':
        this.explosiveLevel += upg.value;
        break;
      case 'crit':
        this.critChanceAdd += upg.value;
        break;
      case 'regen':
        this.regenPerSec += upg.value;
        if (upg.value >= 3) {
          this.maxHp += 25;
          this.hp = Math.min(this.maxHp, this.hp + 25);
        }
        break;
      case 'armor':
        this.maxArmor += upg.value;
        this.armor += upg.value;
        this.maxHp += 15;
        this.hp = Math.min(this.maxHp, this.hp + 15);
        break;
      case 'maxHp':
        this.maxHp += upg.value;
        this.hp = Math.min(this.maxHp, this.hp + upg.value + 5);
        break;
      case 'poison':
        this.poisonLevel += upg.value;
        break;
      case 'fire':
        this.fireLevel += upg.value;
        break;
      case 'lightning':
        this.lightningLevel += upg.value;
        break;
      case 'companion': {
        this.companionCount += upg.value;
        const orb = this.add.sprite(this.px, this.py - 30, 'prop_duckling').setDepth(42).setScale(0.75);
        this.orbitalDucklings.push(orb);
        break;
      }
      case 'cooldown':
        this.cooldownMult = Math.max(0.4, this.cooldownMult * (1 - upg.value));
        break;
      case 'pickupRadius':
        this.pickupRadiusBonus += upg.value * 110;
        break;
    }
  }

  private getEnemyTex(species: EnemySpecies, frame: number, panic = false): string {
    if (species === 'raccoon' || species === 'trash_raccoon' || species === 'ninja_raccoon' || species === 'grenade_raccoon' || species === 'armored_raccoon' || species === 'raccoon_armored') {
      if (panic && this.textures.exists('art_raccoon_stun')) return 'art_raccoon_stun';
      const k = `art_raccoon_run_${frame % 8}`;
      if (this.textures.exists(k)) return k;
    }
    if (species === 'alligator' && this.textures.exists('art_alligator_lurk')) return 'art_alligator_lurk';
    if (species === 'snake' && this.textures.exists('art_snake_coiled')) return 'art_snake_coiled';
    if (species === 'boar' && this.textures.exists('art_boar_charge')) return 'art_boar_charge';
    if ((species === 'hawk' || species === 'owl' || species === 'bat') && this.textures.exists('art_hawk_dive')) return 'art_hawk_dive';

    const ss = `ss_enemy_${species}_${frame % 3}`;
    if (this.textures.exists(ss)) return ss;
    return `ss_enemy_raccoon_${frame % 3}`;
  }

  private spawnEnemy(
    species: EnemySpecies,
    x: number,
    y: number,
    patrolMinX: number,
    patrolMaxX: number,
    inWater = false,
    waterZone?: WaterZone,
    isBossMinion = false,
    behavior?: RaccoonBehavior
  ): void {
    const arch = ENEMIES[species] || ENEMIES['raccoon'];
    const diff = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
    const hpScaled = Math.round(arch.hp * diff.enemyHpMult * (1 + (this.mapDef.worldNumber || 1) * 0.08));

    // Clamp aquatic-only alligators strictly inside their water zone!
    const clampedX = waterZone ? Phaser.Math.Clamp(x, waterZone.x + 28, waterZone.x + waterZone.w - 28) : x;
    const clampedY = waterZone ? waterZone.surfaceY + 14 : y;

    const spr = this.add.sprite(clampedX, clampedY, this.getEnemyTex(species, 0)).setDepth(35);
    const targetH = species === 'bear' ? 76 : species === 'alligator' ? 42 : 58;
    spr.setScale(targetH / (spr.height || 80));

    const resolvedBehavior: RaccoonBehavior =
      behavior ||
      (species.includes('raccoon')
        ? Math.random() < 0.25
          ? 'charge'
          : Math.random() < 0.22
            ? 'jump'
            : 'patrol'
        : 'patrol');

    this.enemies.push({
      id: this.nextEnemyId++,
      species,
      arch,
      spr,
      x: clampedX,
      y: clampedY,
      vx: arch.speed * diff.enemySpeedMult * (Math.random() < 0.5 ? 1 : -1),
      vy: 0,
      hp: hpScaled,
      maxHp: hpScaled,
      radius: arch.radius,
      facing: 1,
      patrolMinX: waterZone ? waterZone.x + 28 : patrolMinX,
      patrolMaxX: waterZone ? waterZone.x + waterZone.w - 28 : patrolMaxX,
      inWater: inWater || Boolean(arch.aquaticOnly),
      waterZone,
      grounded: false,
      shootCd: 1.4 + Math.random() * 1.4,
      panicTimer: 0,
      flashTimer: 0,
      animTimer: 0,
      animFrame: 0,
      stompsLeft: arch.stompsToKill || 1,
      isBossMinion,
      behavior: resolvedBehavior,
      aiTimer: 0.5 + Math.random() * 0.9,
      chargePhase: 'none',
    });
  }

  private damageEnemy(e: EnemyEnt, rawDmg: number, isStompOrSpecial = false): void {
    const dmg = Math.max(1, Math.round(rawDmg));
    e.hp -= dmg;
    this.maxDamageHit = Math.max(this.maxDamageHit, dmg);
    e.flashTimer = 0.09;
    e.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.spawnPopupText(e.x, e.y - 28, `${dmg}`, isStompOrSpecial ? '#facc15' : '#ffffff');

    if (e.hp <= 0) {
      this.kills += 1;
      if (e.species.includes('raccoon')) this.raccoonsKilled += 1;
      const save = SaveManager.get();
      const w = this.getActiveWeapon();
      save.stats.weaponKills[w.id] = (save.stats.weaponKills[w.id] || 0) + 1;

      this.combo += 1;
      this.comboTimer = 3.5;
      this.biggestStreak = Math.max(this.biggestStreak, this.combo);
      this.score += Math.round(e.arch.xp * 12);

      const diff = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
      this.spawnPickup('xp', e.x, e.y - 10, e.arch.xp);
      this.spawnPickup('bread', e.x - 10, e.y - 14, e.arch.breadDrop);
      if (Math.random() < e.arch.coinChance) this.spawnPickup('coin', e.x + 10, e.y - 14, Math.ceil(3 * diff.rewardMult));
      if (Math.random() < 0.25 * diff.ammoGainMult) this.spawnPickup('ammo', e.x, e.y - 16, Math.ceil(6 * diff.ammoGainMult));
      if (Math.random() < 0.12) this.spawnPickup('health', e.x + 6, e.y - 16, 18);

      e.panicText?.destroy();
      e.telegraphSpr?.destroy();
      e.spr.destroy();
    }
  }

  private triggerBossEncounter(bossId: string, isMiniboss: boolean): void {
    const def = BOSSES[bossId] || BOSSES['the_pink_menace'];
    const diff = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
    const hpScaled = Math.round(def.hp * diff.enemyHpMult);

    const arenaLeft = isMiniboss && this.level.miniboss ? this.level.miniboss.arenaX : this.level.bossArenaX;
    const arenaRight = isMiniboss && this.level.miniboss ? this.level.miniboss.arenaX + 980 : this.level.worldWidth - 60;
    const spawnX = isMiniboss && this.level.miniboss ? this.level.miniboss.bossX : this.level.bossSpawnX;
    const spawnY = this.level.baseGroundY - 46;

    const startFight = () => {
      SoundEngine.playBossIntro();
      SoundEngine.setMusicMood((def.musicMood as MusicMood) || 'boss_rock');

      // Keep boss encounters clean by clearing distant stray enemies outside the arena
      this.enemies = this.enemies.filter((e) => {
        if (e.x < arenaLeft - 60 || e.x > arenaRight + 60) {
          e.panicText?.destroy();
          e.telegraphSpr?.destroy();
          e.spr.destroy();
          return false;
        }
        return true;
      });

      let rig: FeaturedBossRig | undefined;
      let fallbackSpr: Phaser.GameObjects.Sprite | undefined;
      if (isFeaturedBossStyle(def.style)) {
        rig = createFeaturedBossRig(this, def.style, spawnX, spawnY);
      } else {
        const key = `boss_${def.style}_0`;
        fallbackSpr = this.add.sprite(spawnX, spawnY, this.textures.exists(key) ? key : 'boss_don_raccoone_0').setOrigin(0.5, 1).setDepth(52);
      }

      this.activeBoss = {
        def,
        isMiniboss,
        rig,
        fallbackSpr,
        x: spawnX,
        y: spawnY,
        vx: 0,
        vy: 0,
        hp: hpScaled,
        maxHp: hpScaled,
        phase: 1,
        totalPhases: def.phases || 3,
        state: 'chase',
        stateTimer: 1.5,
        attackCd: 1.7,
        jumpHeight: 0,
        jumpVy: 0,
        arenaLeft,
        arenaRight,
        swallowCooldown: 4.5,
        isSwallowing: false,
        swallowTimer: 0,
        flashTimer: 0,
        telegraphTimer: 0,
        telegraphType: 'none',
        retreatTimer: 0,
      };
      this.showBanner(`${isMiniboss ? 'MINIBOSS' : 'BOSS'}: ${def.name}`, 3.0);
    };

    if (!isMiniboss && !SaveManager.hasSeenBossIntro(def.id)) {
      SaveManager.markBossIntroSeen(def.id);
      this.paused = true;
      GameBridge.onBossIntro(def.id, () => {
        this.paused = false;
        startFight();
      });
    } else {
      startFight();
    }
  }

  private damageBoss(rawDmg: number): void {
    const b = this.activeBoss;
    if (!b || b.state === 'defeated') return;
    const dmg = Math.max(1, Math.round(rawDmg * (b.state === 'stunned' ? 1.35 : 1)));
    b.hp -= dmg;
    this.maxDamageHit = Math.max(this.maxDamageHit, dmg);

    if (b.rig) triggerBossRigFlash(b.rig);
    else if (b.fallbackSpr) {
      b.flashTimer = 0.09;
      b.fallbackSpr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    }
    this.spawnPopupText(b.x, b.y - 120, `${dmg}`, '#facc15');

    // Phase escalation
    const hpRatio = Math.max(0, b.hp / b.maxHp);
    const nextPhase = Math.min(b.totalPhases, Math.floor((1 - hpRatio) * b.totalPhases) + 1);
    if (nextPhase > b.phase) {
      b.phase = nextPhase;
      if (b.hp > 0) {
        b.attackCd = Math.max(b.attackCd, 1.2);
      }
      this.showBanner(`${b.def.name} · PHASE ${b.phase}!`, 2.2);
      SoundEngine.playWarning();
    }

    if (b.hp <= 0) {
      b.state = 'defeated';
      SoundEngine.playExplosion(true);
      SoundEngine.playVictory();
      this.bossesKilled += 1;
      this.score += b.isMiniboss ? 1200 : 3500;
      this.breadRun += b.def.rewardBread;
      this.coinsRun += b.def.rewardCoins;
      if (b.def.rewardGoldenDucks) SaveManager.get().goldenDucks += b.def.rewardGoldenDucks;

      b.telegraphSign?.destroy();
      if (b.rig) destroyFeaturedBossRig(b.rig);
      if (b.fallbackSpr) b.fallbackSpr.destroy();

      if (b.isMiniboss) {
        this.activeBoss = null;
        this.minibossDefeated = true;
        this.hp = Math.min(this.maxHp, this.hp + 45);
        this.showBanner(`${b.def.name} DEFEATED! GATE UNLOCKED!`, 2.8);
        SoundEngine.setMusicMood(this.resolveLevelMusicMood());
      } else if (this.cfg.mode === 'boss_rush') {
        this.activeBoss = null;
        this.bossRushIdx += 1;
        const rushOrder = CAMPAIGN_MAPS.map((m) => m.bossId);
        if (this.bossRushIdx < rushOrder.length) {
          this.hp = Math.min(this.maxHp, this.hp + 60);
          this.triggerBossEncounter(rushOrder[this.bossRushIdx], false);
        } else {
          this.finishRun(true, b.def.id);
        }
      } else {
        const defeatedId = b.def.id;
        this.activeBoss = null;
        this.finishRun(true, defeatedId);
      }
    }
  }

  private hurtPlayer(rawDmg: number, knockDir = 0): void {
    if (this.invulnTimer > 0 || (this.powerUpTimers.golden_duck || 0) > 0 || this.runEnded) return;
    const diff = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
    let dmg = Math.max(1, Math.round(rawDmg * diff.enemyDmgMult));

    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, Math.ceil(dmg * 0.5));
      this.armor -= absorbed;
      dmg = Math.max(1, dmg - absorbed);
    }

    this.hp -= dmg;
    this.invulnTimer = 0.95;
    this.hurtAnimTimer = 0.3;
    this.combo = 0;
    this.stompCombo = 0;
    if (knockDir !== 0) {
      this.pvx = knockDir * 240;
      this.pvy = -260;
    }

    SoundEngine.playHurt();
    const shake = SaveManager.get().settings.screenShake;
    if (shake > 0) this.cameras.main.shake(120, 0.008 * shake);
    this.spawnPopupText(this.px, this.py - 56, `-${dmg}`, '#ef4444');

    if (this.hp <= 0) {
      this.lives -= 1;
      if (this.lives > 0) {
        this.hp = this.maxHp;
        this.armor = this.maxArmor;
        this.px = this.respawnX;
        this.py = this.respawnY - 24;
        this.pvx = 0;
        this.pvy = 0;
        this.invulnTimer = 2.0;
        this.showBanner(`RESPAWN AT CHECKPOINT! (${this.lives} LIVES LEFT)`, 2.2);
      } else {
        this.hp = 0;
        this.finishRun(false);
      }
    }
  }

  private finishRun(victory: boolean, defeatedBossId?: string): void {
    if (this.runEnded) return;
    this.runEnded = true;
    const save = SaveManager.get();

    const lootMult = 1 + SaveManager.getPermBonus('perm_greed') * 0.12;
    const finalCoins = Math.max(5, Math.round(this.coinsRun * lootMult));
    const finalBread = Math.max(3, Math.round(this.breadRun * lootMult));
    save.coins += finalCoins;
    save.bread += finalBread;
    save.goldenEggs += this.goldenEggsRun;

    save.stats.totalKills += this.kills;
    save.stats.raccoonsDefeated += this.raccoonsKilled;
    save.stats.bossesDefeated += this.bossesKilled;
    save.stats.ducklingsRescued += this.ducklingsRescued;
    save.stats.secretsFound += this.secretsFound;
    save.stats.highestDamage = Math.max(save.stats.highestDamage, this.maxDamageHit);
    save.stats.longestSurvivalSec = Math.max(save.stats.longestSurvivalSec, Math.round(this.elapsedSec));
    save.stats.totalPlaytimeSec += Math.round(this.elapsedSec);
    save.stats.highestWave = Math.max(save.stats.highestWave, this.wave);
    save.stats.highScores[this.mapDef.id] = Math.max(save.stats.highScores[this.mapDef.id] || 0, this.score);

    let starsEarned = 0;
    const rating: 'S' | 'A' | 'B' | 'C' =
      victory && this.lives >= this.maxLives
        ? 'S'
        : victory
          ? this.ducklingsRescued >= 2 || this.goldenEggsRun >= 3
            ? 'A'
            : 'B'
          : 'C';

    const newlyUnlockedRewards: RunResult['newlyUnlockedRewards'] = {};

    if (victory) {
      starsEarned = rating === 'S' ? 3 : rating === 'A' ? 2 : 1;
      save.mapStars[this.mapDef.id] = Math.max(save.mapStars[this.mapDef.id] || 0, starsEarned);
      save.mapBestScores[this.mapDef.id] = Math.max(save.mapBestScores[this.mapDef.id] || 0, this.score);
      if (!save.completedMaps.includes(this.mapDef.id)) save.completedMaps.push(this.mapDef.id);

      // Unlock next campaign world
      const idx = CAMPAIGN_MAPS.findIndex((m) => m.id === this.mapDef.id);
      if (idx >= 0 && idx + 1 < CAMPAIGN_MAPS.length) {
        const nextId = CAMPAIGN_MAPS[idx + 1].id;
        if (!save.unlockedMaps.includes(nextId)) save.unlockedMaps.push(nextId);
      }

      if (defeatedBossId) {
        SaveManager.recordBossDefeat(defeatedBossId, this.elapsedSec, starsEarned);
        const bossDef = BOSSES[defeatedBossId];
        if (bossDef?.rewardWeaponId && !save.unlockedWeapons.includes(bossDef.rewardWeaponId)) {
          save.unlockedWeapons.push(bossDef.rewardWeaponId);
          newlyUnlockedRewards.weaponName = WEAPONS_BY_ID[bossDef.rewardWeaponId]?.name;
        }
        if (bossDef?.rewardCosmeticId && !save.unlockedCosmetics.includes(bossDef.rewardCosmeticId)) {
          save.unlockedCosmetics.push(bossDef.rewardCosmeticId);
          newlyUnlockedRewards.cosmeticName = bossDef.rewardCosmeticId;
        }
      }
    }

    const newlyUnlockedAchievements = SaveManager.evaluateAchievements();
    const skinUnlocks = SaveManager.evaluateSecretSkinUnlocks();
    if (skinUnlocks.length > 0 && !newlyUnlockedRewards.cosmeticName) {
      newlyUnlockedRewards.cosmeticName = skinUnlocks[0];
    }
    SaveManager.save();

    const result: RunResult = {
      victory,
      isCampaignFinale: victory && defeatedBossId === 'the_final_boss',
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
      coinsEarned: finalCoins,
      breadEarned: finalBread,
      maxDamage: this.maxDamageHit,
      biggestStreak: this.biggestStreak,
      rating,
      newlyUnlockedAchievements,
      newlyUnlockedRewards,
      defeatedBossId,
      starsEarned,
      trueEndingTriggered: victory && defeatedBossId === 'the_final_boss' && save.goldenEggs >= 30,
    };
    GameBridge.onRunEnded(result);
  }

  private pollGamepad(): { moveX: number; jumpHeld: boolean; jumpJustPressed: boolean; fireHeld: boolean; downHeld: boolean } {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads?.[0];
    if (!gp) return { moveX: 0, jumpHeld: false, jumpJustPressed: false, fireHeld: false, downHeld: false };

    const axisX = Math.abs(gp.axes[0] || 0) > 0.25 ? gp.axes[0] : 0;
    const dLeft = gp.buttons[14]?.pressed ? -1 : 0;
    const dRight = gp.buttons[15]?.pressed ? 1 : 0;
    const moveX = axisX !== 0 ? axisX : dLeft + dRight;
    const jumpHeld = Boolean(gp.buttons[0]?.pressed);
    const prevJump = this.prevGamepadButtons[0] || false;
    const jumpJustPressed = jumpHeld && !prevJump;
    const fireHeld = Boolean(gp.buttons[2]?.pressed || gp.buttons[7]?.pressed);
    const downHeld = Boolean(gp.buttons[13]?.pressed || (gp.axes[1] || 0) > 0.55);

    const abilityPressed = Boolean(gp.buttons[3]?.pressed);
    if (abilityPressed && !this.prevGamepadButtons[3]) this.activateAbility();

    const dashPressed = Boolean(gp.buttons[1]?.pressed);
    if (dashPressed && !this.prevGamepadButtons[1]) this.triggerDodge();

    const rbPressed = Boolean(gp.buttons[5]?.pressed);
    if (rbPressed && !this.prevGamepadButtons[5]) GameBridge.cycleWeaponInPhaser();

    this.prevGamepadButtons = gp.buttons.map((b) => b.pressed);
    return { moveX, jumpHeld, jumpJustPressed, fireHeld, downHeld };
  }

  update(time: number, delta: number): void {
    if (this.paused || this.runEnded) return;
    const dt = Math.min(delta / 1000, 0.045);
    const tSec = time / 1000;
    this.elapsedSec += dt;

    // Update timers
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.secondaryCd > 0) this.secondaryCd -= dt;
    if (this.abilityCd > 0) this.abilityCd -= dt;
    if (this.abilityActiveTimer > 0) this.abilityActiveTimer -= dt;
    if (this.dodgeCd > 0) this.dodgeCd -= dt;
    if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hurtAnimTimer > 0) this.hurtAnimTimer -= dt;
    if (this.dropThroughTimer > 0) this.dropThroughTimer -= dt;
    if (this.levelBannerTimer > 0) this.levelBannerTimer -= dt;
    if (this.quipTimer > 0) {
      this.quipTimer -= dt;
      if (this.quipTimer <= 0) this.quipText = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.stompCombo = 0;
      }
    }

    (Object.keys(this.powerUpTimers) as PowerUpId[]).forEach((pid) => {
      const rem = this.powerUpTimers[pid] || 0;
      if (rem > 0) {
        const next = Math.max(0, rem - dt);
        if (next <= 0) delete this.powerUpTimers[pid];
        else this.powerUpTimers[pid] = next;
      }
    });

    if (this.regenPerSec > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.regenPerSec * dt);
    }

    // Reload tick
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const w = this.getActiveWeapon();
        const res = this.weaponReserve.get(w.id) ?? 0;
        const mag = this.weaponMag.get(w.id) ?? 0;
        const needed = Math.min(w.magSize - mag, res);
        this.weaponMag.set(w.id, mag + needed);
        if (w.id !== 'pond_pistol') this.weaponReserve.set(w.id, res - needed);
        this.reloading = false;
      }
    }

    // Camera Framing & Parallax & Ambient World Details
    const cam = this.cameras.main;
    const targetCamX =
      this.activeBoss && this.activeBoss.state !== 'defeated'
        ? Phaser.Math.Clamp(
            this.px * 0.56 + this.activeBoss.x * 0.44,
            this.activeBoss.arenaLeft + 220,
            this.activeBoss.arenaRight - 220
          )
        : this.px + this.facing * 45;
    const targetCamY = Math.min(this.py - 84, this.level.baseGroundY - 115);
    this.camFollowTarget.x = Phaser.Math.Linear(this.camFollowTarget.x, targetCamX, Math.min(1, dt * 7));
    this.camFollowTarget.y = Phaser.Math.Linear(this.camFollowTarget.y, targetCamY, Math.min(1, dt * 7));

    if (this.bgFar) this.bgFar.tilePositionX = (cam.scrollX * 0.12) / (this.bgFar.tileScaleX || 1);
    if (this.bgMain) this.bgMain.tilePositionX = (cam.scrollX * 0.25) / (this.bgMain.tileScaleX || 1);

    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    this.ambientClouds.forEach((c, idx) => {
      c.spr.x -= c.speed * dt;
      c.spr.y = c.baseY + Math.sin(tSec * 0.5 + idx) * 4;
      if (c.spr.x < -120) c.spr.x = w + 120;
    });
    this.ambientBirds.forEach((b) => {
      b.spr.x += b.speed * dt;
      b.spr.y = b.baseY + Math.sin(tSec * 2.8 + b.phase) * 9;
      if (b.spr.x > w + 60) b.spr.x = -60;
    });
    this.ambientButterflies.forEach((bf) => {
      bf.spr.x = bf.baseX + Math.sin(tSec * 1.7 + bf.phase) * 26;
      bf.spr.y = bf.baseY + Math.cos(tSec * 2.9 + bf.phase) * 14;
      bf.spr.setScale(0.75 + Math.sin(tSec * 10 + bf.phase) * 0.15, 0.85);
    });
    this.rotatingCogs.forEach((cog, idx) => {
      cog.angle += (idx % 2 === 0 ? 48 : -48) * dt;
    });
    this.swayingProps.forEach((sp) => {
      sp.spr.setAngle(sp.baseAngle + Math.sin(tSec * 1.4 + sp.phase) * sp.amp);
    });
    this.waterShimmers.forEach((ws) => {
      ws.gfx.x = ws.baseX + Math.sin(tSec * 2.2 + ws.phase) * 12;
      ws.gfx.alpha = 0.28 + Math.abs(Math.sin(tSec * 3.1 + ws.phase)) * 0.35;
    });
    this.tumbleweeds.forEach((tw) => {
      tw.spr.x -= tw.speed * dt;
      tw.spr.angle -= tw.speed * 2.2 * dt;
      if (tw.spr.x < tw.minX) tw.spr.x = tw.maxX;
    });
    this.trafficVehicles.forEach((tv) => {
      tv.spr.x += tv.speed * dt;
      if (tv.speed > 0 && tv.spr.x > tv.maxX) tv.spr.x = tv.minX;
      if (tv.speed < 0 && tv.spr.x < tv.minX) tv.spr.x = tv.maxX;
    });
    this.fogBands.forEach((fb) => {
      fb.rect.alpha = fb.baseAlpha + Math.sin(tSec * 0.9 + fb.phase) * 0.05;
    });
    if (this.lightningOverlay) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 5.5 + Math.random() * 6.5;
        this.lightningOverlay.setAlpha(0.32);
        this.tweens.add({ targets: this.lightningOverlay, alpha: 0, duration: 240 });
      }
    }

    this.weatherParticles.forEach((wp) => {
      wp.x += (wp.vx + Math.sin(tSec * 2 + wp.phase) * 14) * dt;
      wp.y += wp.vy * dt;
      if (wp.x < -10) wp.x = w + 10;
      if (wp.x > w + 10) wp.x = -10;
      if (wp.y < -10) wp.y = h + 10;
      if (wp.y > h + 10) wp.y = -10;
      wp.gfx.setPosition(wp.x, wp.y);
    });

    // Moving Platforms & Collapsing Bridges & Mine Carts
    this.platformViews.forEach((pv) => {
      pv.prevX = pv.data.x;
      pv.prevY = pv.data.y;
      if (pv.data.moving) {
        const offset = Math.sin(tSec * (pv.data.moveSpeed || 1.5)) * (pv.data.moveRange || 60);
        if (pv.data.moveAxis === 'x') pv.data.x = pv.data.origX + offset;
        else pv.data.y = pv.data.origY + offset;
        pv.spr.setPosition(pv.data.x, pv.data.y);
      }
    });

    this.bridgeViews.forEach((bv) => {
      const cb = bv.data;
      if (cb.stepped && !cb.collapsed) {
        cb.stepTimer -= dt;
        bv.spr.setX(bv.baseX + Math.sin(tSec * 45) * 3.5);
        if (cb.stepTimer <= 0) {
          cb.collapsed = true;
          cb.respawnTimer = 3.5;
          bv.spr.setVisible(false);
        }
      } else if (cb.collapsed) {
        cb.respawnTimer -= dt;
        if (cb.respawnTimer <= 0) {
          cb.collapsed = false;
          cb.stepped = false;
          cb.y = cb.origY;
          bv.spr.setPosition(bv.baseX, cb.origY).setVisible(true);
        }
      }
    });

    this.cartViews.forEach((cv) => {
      const mc = cv.data;
      mc.x += mc.dir * mc.speed * dt;
      if (mc.x >= mc.maxX) {
        mc.x = mc.maxX;
        mc.dir = -1;
      } else if (mc.x <= mc.minX) {
        mc.x = mc.minX;
        mc.dir = 1;
      }
      cv.gfx.setPosition(mc.x, mc.y);
    });

    // Input aggregation (Keyboard + Touch + Gamepad)
    const mob = GameBridge.mobileInput;
    const gp = this.pollGamepad();
    const moveLeft = this.keys.left.isDown || this.keys.a.isDown || mob.left || mob.moveX < -0.25 || gp.moveX < -0.25;
    const moveRight = this.keys.right.isDown || this.keys.d.isDown || mob.right || mob.moveX > 0.25 || gp.moveX > 0.25;
    const jumpHeld =
      this.keys.space.isDown || this.keys.up.isDown || this.keys.w.isDown || mob.jumpHeld || mob.up || gp.jumpHeld;
    const jumpJust =
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      mob.jumpQueued ||
      gp.jumpJustPressed;
    mob.jumpQueued = false;
    const downHeld = this.keys.down.isDown || this.keys.s.isDown || mob.down || gp.downHeld;
    const downJust =
      Phaser.Input.Keyboard.JustDown(this.keys.down) || Phaser.Input.Keyboard.JustDown(this.keys.s);

    // Fire only from an explicit attack control. Movement and jump touches
    // must never trigger the weapon, even with an older saved autoShoot setting.
    const fireHeld =
      this.mouseFireHeld || this.mouseFireQueued ||
      this.keys.fireJ.isDown ||
      this.keys.fireZ.isDown ||
      mob.fireHeld ||
      mob.firing ||
      mob.manualFire ||
      gp.fireHeld;

    if (jumpJust) this.jumpBufferTimer = 0.18;
    else if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    // Player Physics (Zipline / Mine Cart / Platforming)
    const chaosSpeed = this.activeChaosEvent === 'super_speed' ? 1.45 : 1;
    const pSpeedBoost = (this.powerUpTimers.speed_duck || 0) > 0 ? 1.38 : 1;
    const topSpeed = this.charDef.moveSpeed * this.speedMult * chaosSpeed * pSpeedBoost;
    const grav = this.activeChaosEvent === 'low_gravity' ? 880 : 1480;

    if (this.activeZipline) {
      const z = this.activeZipline.track;
      const len = Math.max(40, Phaser.Math.Distance.Between(z.x1, z.y1, z.x2, z.y2));
      this.activeZipline.t += (420 * dt) / len;
      this.px = Phaser.Math.Linear(z.x1, z.x2, this.activeZipline.t);
      this.py = Phaser.Math.Linear(z.y1, z.y2, this.activeZipline.t) + 54;
      this.pvx = 240;
      this.pvy = 0;
      if (this.activeZipline.t >= 1 || jumpJust) {
        this.activeZipline = null;
        if (jumpJust) this.pvy = -560;
      }
    } else if (this.activeCart) {
      this.px = this.activeCart.data.x;
      this.py = this.activeCart.data.y - 12;
      this.pvx = this.activeCart.data.dir * this.activeCart.data.speed;
      this.pvy = 0;
      this.grounded = true;
      this.jumpsUsed = 0;
      if (jumpJust) {
        this.activeCart = null;
        this.pvy = -610;
        this.grounded = false;
        SoundEngine.playJump(false);
      }
    } else {
      if (this.dodgeTimer <= 0) {
        const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        if (dir !== 0) {
          this.facing = dir as 1 | -1;
          this.pvx = Phaser.Math.Linear(this.pvx, dir * topSpeed, Math.min(1, dt * 15));
        } else {
          this.pvx = Phaser.Math.Linear(this.pvx, 0, Math.min(1, dt * 16));
        }
      }

      // Check water zone
      const wz = this.level.waterZones.find((z) => this.px >= z.x && this.px <= z.x + z.w && this.py >= z.surfaceY);
      const wasWater = this.inWater;
      this.inWater = Boolean(wz);
      if (this.inWater && !wasWater) SoundEngine.playSplash();
      if (wz?.toxic) {
        this.toxicTick += dt;
        if (this.toxicTick >= 0.75) {
          this.toxicTick = 0;
          this.hurtPlayer(6);
        }
      }

      // Ground pound trigger
      if (!this.grounded && !this.inWater && downJust && this.pvy > -120) {
        this.groundPounding = true;
        this.pvy = 980;
        this.pvx *= 0.25;
      }

      // Apply gravity / Wing-Glide / Water buoyancy
      if (this.inWater) {
        this.pvy += 460 * dt;
        if (jumpHeld) this.pvy = Math.max(this.pvy - 920 * dt, -340);
        this.pvy = Phaser.Math.Clamp(this.pvy, -360, 240);
        this.jumpsUsed = 0;
      } else {
        this.pvy += grav * dt;
        // Short taps produce short hops; holding jump preserves full height.
        if (!jumpHeld && this.pvy < -280 && !this.groundPounding) this.pvy = Math.min(-280, this.pvy + 1800 * dt);
        if (jumpHeld && this.pvy > 135 && !this.groundPounding) {
          // Wing-Glide!
          this.pvy = 135;
        }
        if (this.wallSliding !== 0 && this.pvy > 165) {
          this.pvy = 165;
        }
      }

      // Drop through one-way platforms
      if (this.grounded && downJust) {
        this.dropThroughTimer = 0.22;
      }

      // Jump execution
      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0 || this.grounded) {
          this.pvy = -660;
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.jumpsUsed = 1;
          this.groundPounding = false;
          SoundEngine.playJump(false);
        } else if (this.wallSliding !== 0) {
          this.pvy = -630;
          this.pvx = -this.wallSliding * topSpeed * 1.15;
          this.wallSliding = 0;
          this.jumpBufferTimer = 0;
          SoundEngine.playJump(true);
        } else if (this.jumpsUsed < this.maxJumps) {
          this.pvy = -590;
          this.jumpsUsed += 1;
          this.jumpBufferTimer = 0;
          this.groundPounding = false;
          SoundEngine.playJump(true);
        }
      }

      // Integrate position
      const prevY = this.py;
      this.px += this.pvx * dt;
      this.py += this.pvy * dt;

      // Arena clamping if miniboss or final boss active
      let minX = 28;
      let maxX = this.level.worldWidth - 28;
      if (this.activeBoss) {
        minX = this.activeBoss.arenaLeft + 24;
        maxX = this.activeBoss.arenaRight - 24;
      } else if (!this.minibossDefeated && this.level.miniboss && this.px >= this.level.miniboss.triggerX) {
        maxX = this.level.miniboss.arenaX + 960;
      }
      this.px = Phaser.Math.Clamp(this.px, minX, maxX);

      // Secret Wall Blocking
      this.wallSliding = 0;
      this.secretWallViews.forEach((swv) => {
        const sw = swv.data;
        if (sw.broken) return;
        if (this.py > sw.y + 8 && this.py - 54 < sw.y + sw.h) {
          if (this.px + 20 > sw.x && this.px - 20 < sw.x + sw.w) {
            if (this.px < sw.x + sw.w * 0.5) {
              this.px = sw.x - 20;
              if (!this.grounded && moveRight) this.wallSliding = 1;
            } else {
              this.px = sw.x + sw.w + 20;
              if (!this.grounded && moveLeft) this.wallSliding = -1;
            }
            this.pvx = 0;
          }
        }
      });

      // Floor / Platform Landing Resolution
      const wasGrounded = this.grounded;
      this.grounded = false;

      if (this.pvy >= 0) {
        // Solid ground segments
        for (const gr of this.level.grounds) {
          if (this.px >= gr.x - 12 && this.px <= gr.x + gr.w + 12 && prevY <= gr.topY + 14 && this.py >= gr.topY) {
            this.py = gr.topY;
            this.pvy = 0;
            this.grounded = true;
            break;
          }
        }
        // One-way / Moving platforms
        if (!this.grounded && this.dropThroughTimer <= 0) {
          for (const pv of this.platformViews) {
            const p = pv.data;
            if (this.px >= p.x - 10 && this.px <= p.x + p.w + 10 && prevY <= p.y + 16 && this.py >= p.y) {
              this.py = p.y;
              this.pvy = 0;
              this.grounded = true;
              this.px += p.x - pv.prevX;
              break;
            }
          }
        }
        // Collapsing bridges
        if (!this.grounded) {
          for (const bv of this.bridgeViews) {
            const cb = bv.data;
            if (cb.collapsed) continue;
            if (this.px >= cb.x - 8 && this.px <= cb.x + cb.w + 8 && prevY <= cb.y + 14 && this.py >= cb.y) {
              this.py = cb.y;
              this.pvy = 0;
              this.grounded = true;
              if (!cb.stepped) {
                cb.stepped = true;
                cb.stepTimer = 0.55;
              }
              break;
            }
          }
        }
      }

      if (this.grounded) {
        this.coyoteTimer = 0.14;
        this.jumpsUsed = 0;
        if (!wasGrounded && this.groundPounding) {
          this.groundPounding = false;
          this.triggerExplosion(this.px, this.py - 8, 115, 75 * this.dmgMult);
          this.secretWallViews.forEach((swv) => {
            if (!swv.data.broken && Math.abs(swv.data.x - this.px) < 110) {
              this.damageSecretWall(swv, 60);
            }
          });
          this.crateViews.forEach((cv) => {
            if (!cv.data.broken && Math.abs(cv.data.x - this.px) < 95 && Math.abs(cv.data.y - this.py) < 75) {
              cv.data.hp = 0;
              cv.data.broken = true;
              cv.spr.destroy();
              cv.signLabel?.destroy();
              if (cv.data.kind === 'barrel_tnt') {
                this.triggerExplosion(cv.data.x, cv.data.y - 24, 155, 130 * this.dmgMult);
              } else {
                this.spawnPickup('coin', cv.data.x, cv.data.y - 24, cv.data.kind === 'sign' ? 4 : 5);
                if (cv.data.kind === 'sign') {
                  this.spawnPopupText(cv.data.x, cv.data.y - 44, `${cv.data.signText || 'SIGN'} SMASHED!`, '#fef08a');
                }
              }
            }
          });
        }
      } else if (this.coyoteTimer > 0) {
        this.coyoteTimer -= dt;
      }

      // Check Zipline catch while airborne
      if (!this.grounded && this.pvy >= -120) {
        for (const z of this.level.ziplines) {
          if (Math.abs(this.px - z.x1) < 38 && Math.abs(this.py - 54 - z.y1) < 42) {
            this.activeZipline = { track: z, t: 0 };
            this.groundPounding = false;
            break;
          }
        }
      }

      // Check Mine Cart boarding
      if (this.pvy >= 0) {
        for (const cv of this.cartViews) {
          if (Math.abs(this.px - cv.data.x) < 34 && Math.abs(this.py - cv.data.y) < 28) {
            this.activeCart = cv;
            break;
          }
        }
      }

      // Bounce pads
      this.bouncePadSprs.forEach((bp) => {
        if (Math.abs(this.px - bp.x) < 34 && Math.abs(this.py - bp.y) < 24 && this.pvy >= 0) {
          this.pvy = bp.boostVy;
          this.grounded = false;
          this.jumpsUsed = 1;
          SoundEngine.playJump(true);
          this.tweens.add({ targets: bp.gfx, scaleY: 0.55, yoyo: true, duration: 110 });
        }
      });

      // Bottom pit rescue
      if (this.py > this.level.worldHeight - 10) {
        this.hurtPlayer(45);
        if (!this.runEnded) {
          this.px = this.respawnX;
          this.py = this.respawnY - 24;
          this.pvx = 0;
          this.pvy = 0;
        }
      }
    }

    // Firing
    if (fireHeld) this.firePrimaryWeapon();
    // Consume a tap once, even if released before the next game frame.
    mob.manualFire = false;
    this.mouseFireQueued = false;

    // Update Player Sprite & Visual Pose
    this.updatePlayerVisuals(dt, tSec);

    // Check Section Transitions, Checkpoints, Secret Rooms, Cages, Eggs, Power-ups, Falling Hazards
    this.updateWorldInteractions(dt, tSec);

    // Activate Upcoming Enemy Spawns & Modes
    this.updateSpawningAndModes(dt);

    // Update Projectiles, Enemies, Followers, Boss, Pickups
    this.updateProjectiles(dt);
    this.updateEnemies(dt, tSec);
    this.updateFollowersAndOrbitals(dt, tSec);
    if (this.activeBoss) this.updateBoss(dt, tSec);
    this.updatePickups(dt);

    // Update Dark Cavern Spotlight (World 6 Section 2)
    if (this.darkOverlay) {
      this.darkOverlay.clear();
      const inDarkSec = this.px >= this.level.sections[1] && this.px < this.level.sections[2];
      if (inDarkSec) {
        const sx = (this.px - cam.scrollX) * cam.zoom;
        const sy = (this.py - 32 - cam.scrollY) * cam.zoom;
        this.darkOverlay.fillStyle(0x090414, 0.52);
        this.darkOverlay.fillRect(0, 0, w, h);
        this.darkOverlay.fillStyle(0xfef08a, 0.14);
        this.darkOverlay.fillCircle(sx, sy, 145);
      }
    }

    // Emit HUD at ~18 Hz
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.055) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayerVisuals(dt: number, tSec: number): void {
    this.playerAnimTimer += dt;
    if (this.playerAnimTimer >= 0.11) {
      this.playerAnimTimer = 0;
      this.playerAnimFrame = (this.playerAnimFrame + 1) % 4;
    }

    const moving = Math.abs(this.pvx) > 28;
    let pose = 'idle_0';
    if (this.hurtAnimTimer > 0) pose = 'hurt';
    else if (this.inWater) pose = this.playerAnimFrame % 2 === 0 ? 'swim_0' : 'swim_1';
    else if (!this.grounded) pose = this.pvy < 0 ? 'jump' : 'fall';
    else if (moving) pose = `run_${this.playerAnimFrame}`;
    else pose = `idle_${this.playerAnimFrame % 2}`;

    let texKey = `ss_char_${this.charDef.id}_${pose}`;
    if (this.isIllustratedPete) {
      if (this.hurtAnimTimer > 0) texKey = 'art_pete_hurt';
      else if (this.inWater) texKey = 'art_pete_swim';
      else if (!this.grounded) texKey = this.pvy < 0 ? 'art_pete_jump' : 'art_pete_fall';
      else if (moving) texKey = `art_pete_run_${this.playerAnimFrame}`;
      else texKey = `art_pete_idle_${this.playerAnimFrame}`;
    }
    if (this.textures.exists(texKey) && this.playerSprite.texture.key !== texKey) {
      this.playerSprite.setTexture(texKey);
      const targetH = 82 * (this.charDef.scale || 1);
      this.playerSprite.setScale(targetH / (this.playerSprite.height || 96));
    }

    this.playerSprite.setPosition(this.px, this.py);
    this.playerSprite.setFlipX(this.facing < 0);
    this.playerShadow.setPosition(this.px, this.py - 2).setVisible(this.grounded);

    if ((this.powerUpTimers.golden_duck || 0) > 0) {
      this.playerSprite.setTint(0xfacc15).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (this.invulnTimer > 0 && Math.floor(tSec * 16) % 2 === 0) {
      this.playerSprite.setAlpha(0.5);
    } else {
      this.playerSprite.setAlpha(1).setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    }

    this.weaponSprite.setPosition(this.px + this.facing * 20, this.py - 30);
    this.weaponSprite.setFlipX(this.facing < 0);
    this.weaponSprite.setScale(0.32 * (this.charDef.scale || 1));

    // Ability bubble/aura visuals
    if (this.abilityActiveTimer > 0 && (this.abilityId === 'duck_and_cover' || this.abilityId === 'pond_dive')) {
      if (!this.bubbleSprite) {
        this.bubbleSprite = this.add.circle(this.px, this.py - 32, 36, 0x38bdf8, 0.28).setStrokeStyle(3, 0xe0f2fe).setDepth(45);
      }
      this.bubbleSprite.setPosition(this.px, this.py - 32).setVisible(true);
    } else if (this.bubbleSprite) {
      this.bubbleSprite.setVisible(false);
    }

    if ((this.powerUpTimers.golden_duck || 0) > 0 || this.abilityActiveTimer > 0) {
      if (!this.auraRing) {
        this.auraRing = this.add.circle(this.px, this.py - 32, 42, 0xfacc15, 0.16).setStrokeStyle(2.5, 0xfef08a).setDepth(37);
      }
      this.auraRing.setPosition(this.px, this.py - 32).setVisible(true).setScale(1 + Math.sin(tSec * 10) * 0.08);
    } else if (this.auraRing) {
      this.auraRing.setVisible(false);
    }
  }

  private damageSecretWall(swv: SecretWallView, dmg: number): void {
    if (swv.data.broken) return;
    swv.data.hp -= dmg;
    if (swv.data.hp <= 0) {
      swv.data.broken = true;
      swv.rect.destroy();
      swv.crack.destroy();
      SoundEngine.playExplosion(false);
      this.spawnPopupText(swv.data.x, swv.data.y + 40, 'SECRET OPEN!', '#facc15');
    }
  }

  private updateWorldInteractions(dt: number, tSec: number): void {
    // Sections
    if (this.px >= this.level.sections[2] && this.currentSectionIdx < 3) {
      this.currentSectionIdx = 3;
      this.showBanner(this.mapDef.sectionNames?.[2]?.toUpperCase() || 'SECTION 3', 2.4);
    } else if (this.px >= this.level.sections[1] && this.currentSectionIdx < 2) {
      this.currentSectionIdx = 2;
      this.showBanner(this.mapDef.sectionNames?.[1]?.toUpperCase() || 'SECTION 2', 2.4);
    }

    // Secret Rooms discovery
    this.secretOverlays.forEach((so) => {
      if (!so.room.discovered && this.px >= so.room.x && this.px <= so.room.x + so.room.w && Math.abs(this.py - (so.room.y + so.room.h)) < 120) {
        so.room.discovered = true;
        so.rect.setAlpha(0.15);
        this.secretsFound += 1;
        this.score += 400;
        SoundEngine.playRareLoot();
        this.showBanner(so.room.rewardText, 3.2);
      }
    });

    // Checkpoints
    this.checkpointViews.forEach((cpv) => {
      if (!cpv.data.activated && Math.abs(this.px - cpv.data.x) < 65 && Math.abs(this.py - cpv.data.y) < 100) {
        cpv.data.activated = true;
        cpv.spr.setTexture('ss_checkpoint_on');
        if (cpv.data.x >= this.respawnX) {
          this.respawnX = cpv.data.x;
          this.respawnY = cpv.data.y - 36;
        }
        this.hp = Math.min(this.maxHp, this.hp + 30);
        SoundEngine.playPickup();
        this.showBanner(`CHECKPOINT: ${cpv.data.label.toUpperCase()}`, 2.4);
      }
    });

    // Golden Eggs
    this.eggViews.forEach((ev) => {
      if (ev.data.collected) return;
      ev.spr.setY(ev.baseY + Math.sin(tSec * 4 + ev.data.x * 0.01) * 5);
      if (Phaser.Math.Distance.Between(this.px, this.py - 32, ev.data.x, ev.data.y) < 52) {
        ev.data.collected = true;
        ev.spr.destroy();
        this.goldenEggsRun += ev.data.value;
        this.score += 250 * ev.data.value;
        SoundEngine.playGoldenEgg();
        this.spawnPopupText(ev.data.x, ev.data.y, `+${ev.data.value} EGG!`, '#facc15');
      }
    });

    // Power-Ups
    this.powerUpViews.forEach((pv) => {
      if (pv.collected) return;
      const by = pv.baseY + Math.sin(tSec * 3.5 + pv.data.x * 0.01) * 6;
      pv.spr.setY(by);
      pv.ring.setY(by);
      if (Phaser.Math.Distance.Between(this.px, this.py - 32, pv.data.x, by) < 54) {
        pv.collected = true;
        pv.spr.destroy();
        pv.ring.destroy();
        const meta = POWERUP_META[pv.data.kind];
        if (pv.data.kind === 'extra_life') {
          this.lives = Math.min(5, this.lives + 1);
          this.maxLives = Math.max(this.maxLives, this.lives);
          this.hp = Math.min(this.maxHp, this.hp + 45);
        } else {
          this.powerUpTimers[pv.data.kind] = meta.durationSec;
          if (pv.data.kind === 'super_duck') {
            this.hp = Math.min(this.maxHp, this.hp + 35);
          }
        }
        SoundEngine.playRareLoot();
        this.showBanner(`POWER-UP: ${meta.label.toUpperCase()}!`, 2.1);
      }
    });

    // Falling Hazards
    this.fallingViews.forEach((fv) => {
      const fh = fv.data;
      if (fh.fallen) return;
      if (!fh.triggered && this.px >= fh.triggerX) {
        fh.triggered = true;
        SoundEngine.playWarning();
      }
      if (fh.triggered) {
        fh.vy += 980 * dt;
        fh.y += fh.vy * dt;
        fv.gfx.setPosition(fh.x, fh.y);
        if (Phaser.Math.Distance.Between(this.px, this.py - 28, fh.x, fh.y) < 38) {
          this.hurtPlayer(20, this.px >= fh.x ? 1 : -1);
          fh.fallen = true;
          fv.gfx.destroy();
        } else if (fh.y >= this.level.baseGroundY) {
          fh.fallen = true;
          fv.gfx.setY(this.level.baseGroundY - 8);
        }
      }
    });
  }

  private updateSpawningAndModes(dt: number): void {
    const camRight = this.cameras.main.scrollX + (this.scale.width || 1280) / this.cameras.main.zoom + 340;
    while (
      this.pendingSpawnIdx < this.level.enemySpawns.length &&
      this.level.enemySpawns[this.pendingSpawnIdx].x <= camRight
    ) {
      const sp = this.level.enemySpawns[this.pendingSpawnIdx++];
      if (this.activeBoss && this.enemies.length >= 2) continue;
      const wz = sp.inWater ? this.level.waterZones.find((z) => sp.x >= z.x && sp.x <= z.x + z.w) : undefined;
      this.spawnEnemy(sp.species, sp.x, sp.y, sp.patrolMinX, sp.patrolMaxX, sp.inWater, wz, false, sp.behavior);
    }

    // Miniboss Trigger
    if (!this.minibossTriggered && this.level.miniboss && !this.cfg.bossOnly && this.px >= this.level.miniboss.triggerX) {
      this.minibossTriggered = true;
      this.triggerBossEncounter(this.level.miniboss.id, true);
    }

    // Final Boss Trigger
    if (!this.mainBossTriggered && this.minibossDefeated && this.px >= this.level.bossArenaX + 60) {
      this.mainBossTriggered = true;
      this.triggerBossEncounter(this.mapDef.bossId, false);
    }

    // Mode waves (Endless / Protect Nest / Chaos / One Duck Army / Daily) — paused during active boss fights
    if (
      !this.activeBoss &&
      (this.cfg.mode === 'endless' ||
        this.cfg.mode === 'protect_nest' ||
        this.cfg.mode === 'one_duck_army' ||
        this.cfg.mode === 'chaos' ||
        this.cfg.mode === 'daily_challenge')
    ) {
      this.waveTimer += dt;
      if (this.waveTimer >= 14 && this.enemies.length < 10) {
        this.waveTimer = 0;
        this.wave += 1;
        const speciesList = this.mapDef.enemies.filter((s) => s !== 'alligator');
        for (let i = 0; i < 3; i++) {
          const sp = speciesList[i % Math.max(1, speciesList.length)] || 'raccoon';
          const sx = Phaser.Math.Clamp(this.px + (i % 2 === 0 ? 440 : -440), 120, this.level.worldWidth - 120);
          this.spawnEnemy(sp, sx, this.level.baseGroundY - 30, sx - 280, sx + 280, false);
        }
      }
    }

    // Chaos Mode Random Events
    if (this.cfg.mode === 'chaos' || this.cfg.mode === 'daily_challenge') {
      if (this.chaosActiveTimer > 0) {
        this.chaosActiveTimer -= dt;
        if (this.chaosActiveTimer <= 0) this.activeChaosEvent = null;
      } else {
        this.chaosTimer -= dt;
        if (this.chaosTimer <= 0) {
          this.chaosTimer = 20;
          const ev = CHAOS_EVENTS[Math.floor(Math.random() * CHAOS_EVENTS.length)];
          this.activeChaosEvent = ev.id;
          this.chaosActiveTimer = 12;
          GameBridge.onEventBanner(ev.name, ev.desc);
          if (ev.id === 'bread_rain') {
            for (let i = -2; i <= 2; i++) this.spawnPickup('bread', this.px + i * 70, this.py - 220, 4);
          } else if (ev.id === 'golden_egg_storm') {
            for (let i = -2; i <= 2; i++) this.spawnPickup('coin', this.px + i * 70, this.py - 220, 6);
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const nextList: ProjectileEnt[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) {
        p.spr.destroy();
        continue;
      }
      p.vy += p.gravity * dt;

      // Homing onto closest enemy or boss
      if (p.homing && p.fromPlayer) {
        let tx = this.activeBoss ? this.activeBoss.x : 0;
        let ty = this.activeBoss ? this.activeBoss.y - 60 : 0;
        let bestD = this.activeBoss ? Phaser.Math.Distance.Between(p.x, p.y, tx, ty) : 450;
        for (const e of this.enemies) {
          const d = Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            tx = e.x;
            ty = e.y;
          }
        }
        if (bestD < 440) {
          const spd = Math.hypot(p.vx, p.vy);
          const ang = Phaser.Math.Angle.RotateTo(Math.atan2(p.vy, p.vx), Math.atan2(ty - p.y, tx - p.x), 5.5 * dt);
          p.vx = Math.cos(ang) * spd;
          p.vy = Math.sin(ang) * spd;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spr.setPosition(p.x, p.y).setRotation(Math.atan2(p.vy, p.vx));

      // Ground bounce / hit
      const onGround = this.level.grounds.find((g) => p.x >= g.x && p.x <= g.x + g.w && p.y >= g.topY);
      if (onGround) {
        if (p.ricochet > 0 || p.gravity > 0) {
          p.vy = -Math.abs(p.vy) * 0.72;
          p.y = onGround.topY - 4;
          p.ricochet = Math.max(0, p.ricochet - 1);
          if (p.gravity > 0 && p.explosiveRadius > 0 && p.ricochet === 0) {
            this.triggerExplosion(p.x, p.y, p.explosiveRadius, p.damage);
            p.spr.destroy();
            continue;
          }
        } else {
          if (p.explosiveRadius > 0) this.triggerExplosion(p.x, p.y, p.explosiveRadius, p.damage);
          p.spr.destroy();
          continue;
        }
      }

      if (!p.fromPlayer) {
        if (Phaser.Math.Distance.Between(p.x, p.y, this.px, this.py - 30) < p.radius + 22) {
          this.hurtPlayer(p.damage, p.vx >= 0 ? 1 : -1);
          p.spr.destroy();
          continue;
        }
        nextList.push(p);
        continue;
      }

      // Hit secret walls
      let consumed = false;
      for (const swv of this.secretWallViews) {
        const sw = swv.data;
        if (!sw.broken && p.x >= sw.x && p.x <= sw.x + sw.w && p.y >= sw.y && p.y <= sw.y + sw.h) {
          this.damageSecretWall(swv, p.damage);
          consumed = true;
          break;
        }
      }
      if (consumed) {
        p.spr.destroy();
        continue;
      }

      // Hit crates / TNT barrels / destructible signs
      for (const cv of this.crateViews) {
        if (cv.data.broken) continue;
        if (Phaser.Math.Distance.Between(p.x, p.y, cv.data.x, cv.data.y - 24) < 30 + p.radius) {
          cv.data.hp -= p.damage;
          if (cv.data.hp <= 0) {
            cv.data.broken = true;
            cv.spr.destroy();
            cv.signLabel?.destroy();
            if (cv.data.kind === 'barrel_tnt') {
              this.triggerExplosion(cv.data.x, cv.data.y - 24, 155, 130 * this.dmgMult);
            } else if (cv.data.kind === 'sign') {
              SoundEngine.playPickup();
              this.spawnPickup('coin', cv.data.x, cv.data.y - 24, 4);
              this.spawnPickup('bread', cv.data.x + 12, cv.data.y - 24, 3);
              this.spawnPopupText(cv.data.x, cv.data.y - 44, `${cv.data.signText || 'SIGN'} SMASHED!`, '#fef08a');
            } else {
              SoundEngine.playPickup();
              this.spawnPickup('coin', cv.data.x, cv.data.y - 24, 5);
              this.spawnPickup('ammo', cv.data.x + 10, cv.data.y - 24, 8);
            }
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        p.spr.destroy();
        continue;
      }

      // Hit duckling cages
      for (const cgv of this.cageViews) {
        if (cgv.data.freed) continue;
        if (Phaser.Math.Distance.Between(p.x, p.y, cgv.data.x, cgv.data.y - 26) < 34 + p.radius) {
          cgv.data.hp -= p.damage;
          if (cgv.data.hp <= 0) {
            this.freeDucklingCage(cgv);
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        p.spr.destroy();
        continue;
      }

      // Hit enemies
      for (const e of this.enemies) {
        if (e.hp <= 0 || p.hitIds.has(e.id)) continue;
        if (Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y - 20) <= e.radius + p.radius) {
          p.hitIds.add(e.id);
          if (p.explosiveRadius > 0) {
            this.triggerExplosion(p.x, p.y, p.explosiveRadius, p.damage);
            p.pierce = 0;
          } else {
            this.damageEnemy(e, p.damage);
          }
          if (p.chainCount > 0) {
            const chainTarget = this.enemies.find((oe) => oe.id !== e.id && oe.hp > 0 && Phaser.Math.Distance.Between(e.x, e.y, oe.x, oe.y) < 180);
            if (chainTarget) this.damageEnemy(chainTarget, p.damage * 0.65);
          }
          p.pierce -= 1;
          if (p.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        p.spr.destroy();
        continue;
      }

      // Hit boss
      if (this.activeBoss && Phaser.Math.Distance.Between(p.x, p.y, this.activeBoss.x, this.activeBoss.y - 68) <= 68 + p.radius) {
        if (p.explosiveRadius > 0) {
          this.triggerExplosion(p.x, p.y, p.explosiveRadius, p.damage);
        } else {
          this.damageBoss(p.damage);
        }
        p.spr.destroy();
        continue;
      }

      nextList.push(p);
    }
    this.projectiles = nextList;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  private freeDucklingCage(cgv: CageView): void {
    cgv.data.freed = true;
    cgv.spr.destroy();
    this.ducklingsRescued += 1;
    this.breadRun += 12;
    this.score += 350;
    SoundEngine.playSqueak();
    this.spawnFollowerDuckling();
    this.spawnPopupText(cgv.data.x, cgv.data.y - 36, 'DUCKLING RESCUED!', '#fde047');
  }

  private updateEnemies(dt: number, tSec: number): void {
    const alive: EnemyEnt[] = [];
    const diff = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        if (e.flashTimer <= 0) e.spr.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
      }

      // Raccoons panic near unbroken TNT barrels!
      if (e.species.includes('raccoon')) {
        const nearTnt = this.crateViews.find(
          (cv) => !cv.data.broken && cv.data.kind === 'barrel_tnt' && Math.abs(cv.data.x - e.x) < 120
        );
        if (nearTnt && e.panicTimer <= 0) {
          e.panicTimer = 1.6;
          e.vx = (e.x >= nearTnt.data.x ? 1 : -1) * Math.abs(e.arch.speed) * 1.45;
          if (!e.panicText) {
            e.panicText = this.add
              .text(e.x, e.y - 52, '!', {
                fontFamily: '"Bangers", Impact, sans-serif',
                fontSize: '24px',
                color: '#ef4444',
                stroke: '#140d07',
                strokeThickness: 4,
              })
              .setOrigin(0.5)
              .setDepth(60);
          }
        }
      }
      if (e.panicTimer > 0) {
        e.panicTimer -= dt;
        if (e.panicTimer <= 0 && e.panicText) {
          e.panicText.destroy();
          e.panicText = undefined;
        }
      }

      // Distinct Raccoon AI Behaviors (Patrol / Charge / Jump / Throw)
      const distX = this.px - e.x;
      const absDistX = Math.abs(distX);
      const basePatrolSpd = e.arch.speed * diff.enemySpeedMult;

      if (!e.waterZone && !e.arch.flying && e.panicTimer <= 0) {
        e.aiTimer -= dt;
        if (e.behavior === 'patrol' && e.grounded && absDistX > 22 && absDistX < 250 && Math.abs(this.py - e.y) < 85) {
          // Nearby patrols pursue the player instead of letting them stroll past.
          e.vx = Math.sign(distX) * basePatrolSpd * 1.35;
        } else if (e.behavior === 'charge') {
          if (e.chargePhase === 'none' && e.aiTimer <= 0 && absDistX < 340 && Math.abs(this.py - e.y) < 120) {
            e.chargePhase = 'windup';
            e.aiTimer = 0.42;
            e.vx = 0;
            e.facing = distX >= 0 ? 1 : -1;
            if (!e.telegraphSpr) {
              e.telegraphSpr = this.add
                .text(e.x, e.y - 58, '!', {
                  fontFamily: '"Bangers", Impact, sans-serif',
                  fontSize: '22px',
                  color: '#facc15',
                  stroke: '#140d07',
                  strokeThickness: 4,
                })
                .setOrigin(0.5)
                .setDepth(60);
            }
          } else if (e.chargePhase === 'windup' && e.aiTimer <= 0) {
            e.chargePhase = 'charging';
            e.aiTimer = 1.1;
            // Commit to the telegraphed direction so a well-timed dodge works.
            e.vx = e.facing * basePatrolSpd * 2.0;
            e.telegraphSpr?.destroy();
            e.telegraphSpr = undefined;
          } else if (e.chargePhase === 'charging' && e.aiTimer <= 0) {
            e.chargePhase = 'none';
            e.aiTimer = 1.6;
            e.vx = e.facing * basePatrolSpd;
          }
        } else if (e.behavior === 'jump') {
          if (e.grounded && e.aiTimer <= 0 && absDistX < 380) {
            e.aiTimer = 1.5 + Math.random() * 0.9;
            e.vy = -450;
            e.grounded = false;
            if (absDistX > 36) e.vx = Math.sign(distX) * basePatrolSpd * 1.15;
          }
        } else if (e.behavior === 'throw') {
          if (e.aiTimer <= 0 && absDistX < 460 && Math.abs(this.py - e.y) < 160) {
            e.aiTimer = (2.1 + Math.random() * 0.9) * diff.attackCooldownMult;
            const throwDir = distX >= 0 ? 1 : -1;
            e.facing = throwDir;
            this.spawnProjectile({
              x: e.x + throwDir * 14,
              y: e.y - 26,
              vx: throwDir * Math.max(190, Math.min(340, absDistX * 0.95)),
              vy: -260,
              damage: e.arch.damage * 0.8,
              fromPlayer: false,
              radius: 8,
              life: 2.0,
              gravity: 660,
              tex: 'proj_enemy',
            });
          }
        }
      }

      // Movement
      if (e.waterZone) {
        // Strict Aquatic Clamping for Alligators!
        e.x += e.vx * dt;
        if (e.x <= e.waterZone.x + 28) {
          e.x = e.waterZone.x + 28;
          e.vx = Math.abs(e.vx);
        } else if (e.x >= e.waterZone.x + e.waterZone.w - 28) {
          e.x = e.waterZone.x + e.waterZone.w - 28;
          e.vx = -Math.abs(e.vx);
        }
        e.y = e.waterZone.surfaceY + 14 + Math.sin(tSec * 4 + e.id) * 5;
      } else if (e.arch.flying) {
        e.x += e.vx * dt;
        if (e.x <= e.patrolMinX || e.x >= e.patrolMaxX) e.vx = -e.vx;
        e.y += Math.sin(tSec * 3.5 + e.id) * 38 * dt;
      } else {
        const enemyPrevY = e.y;
        e.vy += 1200 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.grounded = false;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(e.vx) || basePatrolSpd;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -(Math.abs(e.vx) || basePatrolSpd);
        }
        for (const gr of this.level.grounds) {
          if (e.x >= gr.x && e.x <= gr.x + gr.w && enemyPrevY <= gr.topY + 12 && e.y >= gr.topY && e.vy >= 0) {
            e.y = gr.topY;
            e.vy = 0;
            e.grounded = true;
            break;
          }
        }
      }

      if (!e.waterZone && !e.arch.flying && !e.grounded && e.vy >= 0) {
        for (const pv of this.platformViews) {
          const p = pv.data;
          if (e.x >= p.x && e.x <= p.x + p.w && e.y >= p.y && e.y - e.vy * dt <= p.y + 12) {
            e.y = p.y;
            e.vy = 0;
            e.grounded = true;
            break;
          }
        }
      }
      if (e.chargePhase !== 'windup') {
        e.facing = e.vx !== 0 ? (e.vx >= 0 ? 1 : -1) : e.facing;
      }
      e.animTimer += dt;
      if (e.animTimer >= 0.14) {
        e.animTimer = 0;
        e.animFrame = (e.animFrame + 1) % 8;
        e.spr.setTexture(this.getEnemyTex(e.species, e.animFrame, e.panicTimer > 0));
      }
      e.spr.setPosition(e.x, e.y).setFlipX(e.facing < 0);
      e.panicText?.setPosition(e.x, e.y - 54);
      e.telegraphSpr?.setPosition(e.x, e.y - 58);

      // Ranged enemy fire
      if (e.arch.ranged && Math.abs(e.x - this.px) < 520) {
        e.shootCd -= dt;
        if (e.shootCd <= 0) {
          e.shootCd = (2.1 + Math.random()) * diff.attackCooldownMult;
          const ang = Math.atan2(this.py - 28 - (e.y - 20), this.px - e.x);
          const spd = e.arch.projectileSpeed || 310;
          this.spawnProjectile({
            x: e.x,
            y: e.y - 22,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            damage: e.arch.damage * 0.85,
            fromPlayer: false,
            radius: 8,
            life: 2.2,
            tex: e.arch.special === 'poison' ? 'proj_poison' : 'proj_enemy',
          });
        }
      }

      // Check Mario Head-Stomp FIRST, then Player Contact Hurt!
      const dx = Math.abs(this.px - e.x);
      const dy = this.py - (e.y - 24);
      if (dx < e.radius + 24 && Math.abs(dy) < e.radius + 26) {
        const isStomp = !this.grounded && (this.pvy > 45 || this.groundPounding) && this.py <= e.y - 4;
        if (isStomp) {
          this.stompCombo += 1;
          this.comboTimer = 3.5;
          const wasPound = this.groundPounding;
          this.pvy = -575;
          this.jumpsUsed = 0;
          this.groundPounding = false;
          this.invulnTimer = Math.max(this.invulnTimer, 0.14);
          SoundEngine.playJump(true);
          const isArmored = e.species === 'armored_raccoon' || e.species === 'raccoon_armored' || e.species === 'bear';
          const stompDmg = isArmored && !wasPound
            ? Math.max(e.maxHp * 0.55, 58 + this.stompCombo * 14) * this.dmgMult
            : Math.max(e.maxHp + 8, 65 + this.stompCombo * 14) * this.dmgMult;
          SoundEngine.playStomp();
          this.damageEnemy(e, stompDmg, true);
          this.spawnPopupText(e.x, e.y - 48, `STOMP x${this.stompCombo}!`, '#facc15');
        } else {
          this.hurtPlayer(e.arch.damage, this.px >= e.x ? 1 : -1);
        }
      }

      if (e.hp > 0) alive.push(e);
    }
    this.enemies = alive;
  }

  private updateFollowersAndOrbitals(dt: number, tSec: number): void {
    this.followers.forEach((f, idx) => {
      const tx = this.px - this.facing * (34 + idx * 24);
      const ty = this.py - 6;
      f.x = Phaser.Math.Linear(f.x, tx, Math.min(1, dt * 6));
      f.y = Phaser.Math.Linear(f.y, ty, Math.min(1, dt * 8));
      f.spr.setPosition(f.x, f.y + Math.sin(tSec * 8 + idx) * 3).setFlipX(this.facing < 0);
      f.peckCd -= dt;
      if (f.peckCd <= 0) {
        f.peckCd = 0.7;
        const target = this.enemies.find((e) => Phaser.Math.Distance.Between(f.x, f.y, e.x, e.y) < 110);
        if (target) {
          this.damageEnemy(target, 16 * this.dmgMult);
          SoundEngine.playSqueak();
        }
      }
    });

    this.orbitalAngle += dt * 3.2;
    this.orbitalDucklings.forEach((orb, idx) => {
      const ang = this.orbitalAngle + (idx * Math.PI * 2) / Math.max(1, this.orbitalDucklings.length);
      orb.setPosition(this.px + Math.cos(ang) * 58, this.py - 32 + Math.sin(ang) * 36);
    });
  }

  private updateBoss(dt: number, tSec: number): void {
    const b = this.activeBoss;
    if (!b || b.state === 'defeated') return;

    if (b.flashTimer > 0 && b.fallbackSpr) {
      b.flashTimer -= dt;
      if (b.flashTimer <= 0) b.fallbackSpr.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    }

    const diff = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
    const spd = b.def.speed * diff.enemySpeedMult * (1 + (b.phase - 1) * 0.14);

    // Clear or update overhead telegraph sign
    const showTelegraph = (label: string, color = '#facc15') => {
      if (!b.telegraphSign) {
        b.telegraphSign = this.add
          .text(b.x, b.y - 128 - b.jumpHeight, label, {
            fontFamily: '"Bangers", Impact, sans-serif',
            fontSize: '20px',
            color,
            stroke: '#140d07',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(64);
      } else {
        b.telegraphSign.setText(label).setColor(color);
      }
    };
    const clearTelegraph = () => {
      b.telegraphType = 'none';
      b.telegraphTimer = 0;
      if (b.telegraphSign) {
        b.telegraphSign.destroy();
        b.telegraphSign = undefined;
      }
    };

    // Special Boss Mechanic: Throat Goat Josh's Mega Gulp Suction Vortex with Telegraph!
    if (b.def.style === 'throat_goat_josh') {
      b.swallowCooldown -= dt;
      if (b.swallowCooldown <= 0 && b.state !== 'gulp_suck' && b.telegraphType !== 'gulp') {
        b.telegraphType = 'gulp';
        b.telegraphTimer = 0.65;
        b.swallowCooldown = 8.2;
        SoundEngine.playWarning();
        showTelegraph('! MEGA GULP !', '#f472b6');
        this.showQuip('WATCH OUT! MEGA GULP INCOMING!');
      }
      if (b.telegraphType === 'gulp') {
        b.telegraphTimer -= dt;
        if (b.telegraphTimer <= 0) {
          clearTelegraph();
          b.state = 'gulp_suck';
          b.stateTimer = 2.4;
        }
      }
      if (b.state === 'gulp_suck') {
        const pullDir = b.x >= this.px ? 1 : -1;
        this.px += pullDir * 185 * dt;
        if (Phaser.Math.Distance.Between(this.px, this.py, b.x, b.y - 40) < 62 && !b.isSwallowing) {
          b.isSwallowing = true;
          b.swallowTimer = 0.7;
          this.hurtPlayer(b.def.damage, -pullDir);
          this.pvx = -pullDir * 440;
          this.pvy = -420;
        }
      }
    }

    b.stateTimer -= dt;
    b.attackCd -= dt;
    if (b.retreatTimer > 0) b.retreatTimer -= dt;

    // Standoff spacing & chase physics so boss never hugs or traps Pete
    const dist = this.px - b.x;
    const minStandoff = 128;
    if (b.state !== 'stunned' && b.state !== 'gulp_suck') {
      if (b.retreatTimer > 0) {
        b.vx = -Math.sign(dist || 1) * spd * 1.1;
      } else if (Math.abs(dist) < 88) {
        b.retreatTimer = 0.7;
        b.vx = -Math.sign(dist || 1) * spd * 1.15;
        if (b.jumpHeight <= 0) b.jumpVy = 320;
      } else if (Math.abs(dist) > minStandoff) {
        b.vx = Math.sign(dist) * spd;
      } else {
        b.vx = 0;
      }
      b.x = Phaser.Math.Clamp(b.x + b.vx * dt, b.arenaLeft + 60, b.arenaRight - 60);
    }

    if (b.jumpHeight > 0 || b.jumpVy !== 0) {
      b.jumpVy -= 1100 * dt;
      b.jumpHeight += b.jumpVy * dt;
      if (b.jumpHeight <= 0) {
        b.jumpHeight = 0;
        b.jumpVy = 0;
      }
    }

    // Readable Attack Telegraph + Cadence
    if (b.attackCd > 0 && b.attackCd <= 0.55 && b.telegraphType === 'none' && b.state !== 'gulp_suck') {
      b.telegraphType = 'projectile';
      b.telegraphTimer = b.attackCd;
      SoundEngine.playWarning();
      showTelegraph('! ATTACK !', '#facc15');
    }

    if (b.attackCd <= 0 && b.state !== 'gulp_suck' && b.state !== 'stunned' && b.telegraphType !== 'gulp') {
      if (b.telegraphType === 'projectile') clearTelegraph();
      const cdBase = b.def.id === 'the_final_boss' && b.phase >= 4 ? 1.0 : 1.95;
      b.attackCd = (cdBase * diff.attackCooldownMult) / (1 + (b.phase - 1) * 0.1);
      b.state = b.phase >= 3 ? 'rage' : 'attack';
      b.stateTimer = 0.48;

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

      const style = b.def.style;
      const count = style === 'diane' ? (b.phase >= 3 ? 5 : 3) : style === 'the_legend' ? 1 : b.phase >= 3 ? 3 : 2;
      const aim = style === 'the_legend' ? (this.px >= b.x ? 0 : Math.PI) : Math.atan2(this.py - 30 - (b.y - 54), this.px - b.x);
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * (style === 'diane' ? 0.36 : 0.25);
        const pSpd = (style === 'the_legend' ? 470 : style === 'sandwich_supreme' ? 245 : 320) + b.phase * 36;
        this.spawnProjectile({
          x: b.x,
          y: b.y - 54,
          vx: Math.cos(aim + offset) * pSpd,
          vy: style === 'sandwich_supreme' ? -230 - i * 35 : Math.sin(aim + offset) * pSpd,
          gravity: style === 'sandwich_supreme' ? 440 : 0,
          damage: b.def.damage * 0.85,
          fromPlayer: false,
          radius: 12,
          life: 2.6,
          tex: projTex,
        });
      }

      if (Math.random() < 0.32 && b.jumpHeight <= 0) {
        b.jumpVy = 510;
      }

      // Pond Guardian summons max 2 goslings inside arena!
      if (b.def.style === 'pond_guardian' && this.enemies.filter((e) => e.isBossMinion).length < 2) {
        const sx = Phaser.Math.Clamp(b.x + (Math.random() < 0.5 ? -90 : 90), b.arenaLeft + 50, b.arenaRight - 50);
        this.spawnEnemy('goose', sx, b.y, b.arenaLeft + 40, b.arenaRight - 40, false, undefined, true);
      }
    } else if (b.stateTimer <= 0 && b.state !== 'chase') {
      if (b.state === 'attack' || b.state === 'rage') {
        b.state = 'stunned';
        b.stateTimer = 0.45;
        b.attackCd = Math.max(b.attackCd, 0.65);
      } else {
        b.state = 'chase';
      }
      b.isSwallowing = false;
    }

    if (b.telegraphSign) {
      b.telegraphSign.setPosition(b.x, b.y - 128 - b.jumpHeight).setScale(1 + Math.sin(tSec * 18) * 0.1);
    }

    // Update Rig or Fallback Sprite
    if (b.rig) {
      const pose =
        b.state === 'stunned'
          ? 'stunned'
          : b.state === 'gulp_suck' || b.state === 'rage'
            ? 'special'
            : b.state === 'attack'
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
        isSwallowing: b.isSwallowing,
        jumpHeight: b.jumpHeight,
        timeSec: tSec,
        dt,
      });
    } else if (b.fallbackSpr) {
      b.fallbackSpr.setPosition(b.x, b.y - b.jumpHeight).setFlipX(this.px < b.x);
    }

    // Boss contact / stomp check
    if (Phaser.Math.Distance.Between(this.px, this.py - 28, b.x, b.y - 48) < 56) {
      if ((this.pvy > 10 || this.groundPounding) && this.py < b.y - 50) {
        this.pvy = -610;
        this.groundPounding = false;
        this.invulnTimer = Math.max(this.invulnTimer, 0.16);
        this.damageBoss(55 * this.dmgMult);
        SoundEngine.playJump(true);
      } else {
        this.hurtPlayer(b.def.damage, this.px >= b.x ? 1 : -1);
      }
    }
  }

  private updatePickups(dt: number): void {
    const magnetRange =
      105 +
      this.pickupRadiusBonus +
      ((this.powerUpTimers.bread_magnet || 0) > 0 || (this.abilityActiveTimer > 0 && this.abilityId === 'bread_magnet')
        ? 380
        : 0);

    const alive: PickupEnt[] = [];
    for (const pk of this.pickups) {
      pk.life -= dt;
      if (pk.life <= 0) {
        pk.spr.destroy();
        continue;
      }
      pk.vy += 680 * dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= 0.94;
      for (const gr of this.level.grounds) {
        if (pk.x >= gr.x && pk.x <= gr.x + gr.w && pk.y >= gr.topY - 6) {
          pk.y = gr.topY - 6;
          pk.vy = 0;
          break;
        }
      }

      const d = Phaser.Math.Distance.Between(this.px, this.py - 28, pk.x, pk.y);
      if (d < magnetRange) {
        const ang = Math.atan2(this.py - 28 - pk.y, this.px - pk.x);
        const pullSpd = d < 95 ? 540 : 320;
        pk.x += Math.cos(ang) * pullSpd * dt;
        pk.y += Math.sin(ang) * pullSpd * dt;
      }
      pk.spr.setPosition(pk.x, pk.y);

      if (d < 36) {
        if (pk.kind === 'coin') this.coinsRun += pk.value;
        else if (pk.kind === 'bread') this.breadRun += pk.value;
        else if (pk.kind === 'xp') this.gainXp(pk.value);
        else if (pk.kind === 'health') this.hp = Math.min(this.maxHp, this.hp + pk.value);
        else if (pk.kind === 'ammo') {
          const w = this.getActiveWeapon();
          this.weaponReserve.set(w.id, (this.weaponReserve.get(w.id) ?? 0) + pk.value);
        }
        SoundEngine.playPickup();
        pk.spr.destroy();
        continue;
      }
      alive.push(pk);
    }
    this.pickups = alive;
  }

  private emitHud(): void {
    const w = this.getActiveWeapon();
    const ab = ABILITIES_BY_ID[this.abilityId];
    const diffCfg = DIFFICULTY_CONFIGS[normalizeDifficulty(this.cfg.difficulty)];
    const modeName = GAME_MODES.find((m) => m.id === this.cfg.mode)?.name || 'Story Campaign';
    const progress = Phaser.Math.Clamp(this.px / Math.max(1, this.level.bossArenaX), 0, 1);

    const activePowerUps: ActivePowerUpStatus[] = (Object.keys(this.powerUpTimers) as PowerUpId[])
      .filter((k) => (this.powerUpTimers[k] || 0) > 0)
      .map((k) => ({
        id: k,
        label: POWERUP_META[k].label,
        remainingSec: this.powerUpTimers[k] || 0,
        color: POWERUP_META[k].color,
      }));

    const slotWeapons: HudSlotWeapon[] = this.unlockedWeapons.slice(0, 6).map((uw) => ({
      id: uw.id,
      name: uw.name,
      fireType: uw.fireType,
      unlocked: true,
      evolved: false,
    }));

    const snapshot: HudSnapshot = {
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      lives: this.lives,
      maxLives: this.maxLives,
      armor: this.armor,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.runLevel,
      wave: this.wave,
      elapsedSec: Math.floor(this.elapsedSec),
      kills: this.kills,
      breadRun: this.breadRun,
      coinsRun: this.coinsRun,
      goldenEggs: SaveManager.get().goldenEggs + this.goldenEggsRun,
      goldenEggsRun: this.goldenEggsRun,
      combo: this.combo,
      stompCombo: this.stompCombo,
      ammo: this.weaponMag.get(w.id) ?? 0,
      maxAmmo: w.magSize,
      reserveAmmo: this.weaponReserve.get(w.id) ?? 0,
      ammoUnlimited: w.id === 'pond_pistol',
      reloading: this.reloading,
      reloadProgress: this.reloading && this.reloadTotal > 0 ? 1 - this.reloadTimer / this.reloadTotal : 0,
      score: this.score,
      weaponId: w.id,
      weaponIdx: this.activeWeaponIdx,
      activeWeaponIdx: this.activeWeaponIdx,
      weaponName: w.name,
      weaponEvolved: false,
      secondaryReady: this.secondaryCd <= 0,
      secondaryCooldownRatio: Math.max(0, Math.min(1, this.secondaryCd / (2.6 * this.cooldownMult))),
      abilityName: ab?.name || 'Quack Attack',
      abilityReady: this.abilityCd <= 0,
      abilityCooldownRatio: ab ? Math.max(0, Math.min(1, this.abilityCd / ((ab.cooldownMs / 1000) * this.cooldownMult))) : 0,
      isSideScroll: true,
      levelProgress: progress,
      distanceProgress: progress,
      levelBanner: this.levelBannerTimer > 0 ? this.levelBanner : '',
      sectionIndex: this.currentSectionIdx,
      sectionName: this.mapDef.sectionNames?.[this.currentSectionIdx - 1] || this.mapDef.subtitle,
      ducklingsRescuedInRun: this.ducklingsRescued,
      ducklingsTotalInRun: this.level.cages.length,
      ducklingsFollowCount: this.followers.length,
      checkpointReady: this.level.checkpoints.some((c) => c.activated),
      inWater: this.inWater,
      speedBoostActive: (this.powerUpTimers.speed_duck || 0) > 0,
      invincibleActive: (this.powerUpTimers.golden_duck || 0) > 0 || this.invulnTimer > 0,
      activePowerUps,
      nearbyPrompt: null,
      activeEventTitle: this.activeChaosEvent ? CHAOS_EVENTS.find((e) => e.id === this.activeChaosEvent)?.name || null : null,
      activeEventTimer: Math.ceil(this.chaosActiveTimer),
      quipText: this.quipText || (this.combo >= 6 && Math.random() < 0.02 ? COMBAT_QUIPS[Math.floor(Math.random() * COMBAT_QUIPS.length)] : null),
      boss: this.activeBoss
        ? {
            id: this.activeBoss.def.id,
            name: this.activeBoss.def.name,
            title: this.activeBoss.def.title,
            style: this.activeBoss.def.style,
            hp: Math.max(0, Math.ceil(this.activeBoss.hp)),
            maxHp: this.activeBoss.maxHp,
            phase: this.activeBoss.phase,
            totalPhases: this.activeBoss.totalPhases,
            enraged: this.activeBoss.phase >= 3,
            isMiniboss: this.activeBoss.isMiniboss,
          }
        : null,
      chaosEvent: this.activeChaosEvent,
      nestHp: this.cfg.mode === 'protect_nest' ? this.nestHp : undefined,
      nestMaxHp: this.cfg.mode === 'protect_nest' ? this.nestMaxHp : undefined,
      mapName: this.mapDef.name,
      modeName,
      difficultyName: diffCfg.name,
      unlockedWeapons: this.unlockedWeapons.map((uw) => uw.id),
      slotWeapons,
      activeUpgrades: Array.from(this.activeUpgrades.values()),
    };

    GameBridge.onHudUpdate(snapshot);
  }
}
