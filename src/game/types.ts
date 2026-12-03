export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythical';

export type ControlMode = 'casual' | 'hybrid' | 'advanced';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type EnemyVariant = 'normal' | 'elite' | 'armored';

export type GameModeId =
  | 'story'
  | 'endless'
  | 'boss_rush'
  | 'protect_nest'
  | 'one_duck_army'
  | 'daily_challenge'
  | 'raccoon_revenge'
  | 'chaos';

export type DifficultyId =
  | 'casual_duck'
  | 'angry_duck'
  | 'certified_quackhead'
  | 'ducking_nightmare'
  // Legacy IDs supported seamlessly via normalizeDifficulty()
  | 'pond_chill'
  | 'backwoods'
  | 'trash_nightmare';

export type CanonicalDifficultyId =
  | 'casual_duck'
  | 'angry_duck'
  | 'certified_quackhead'
  | 'ducking_nightmare';

export function normalizeDifficulty(id: DifficultyId | string | undefined): CanonicalDifficultyId {
  switch (id) {
    case 'pond_chill':
    case 'casual_duck':
      return 'casual_duck';
    case 'backwoods':
    case 'angry_duck':
      return 'angry_duck';
    case 'certified_quackhead':
      return 'certified_quackhead';
    case 'trash_nightmare':
    case 'ducking_nightmare':
      return 'ducking_nightmare';
    default:
      return 'angry_duck';
  }
}

export interface DifficultyConfig {
  id: CanonicalDifficultyId;
  name: string;
  tagline: string;
  enemyHpMult: number;
  enemyDmgMult: number;
  enemySpeedMult: number;
  enemySpawnMult: number;
  attackCooldownMult: number;
  ammoGainMult: number;
  rewardMult: number;
  extraElites: boolean;
  badgeColor: string;
}

export const DIFFICULTY_CONFIGS: Record<CanonicalDifficultyId, DifficultyConfig> = {
  casual_duck: {
    id: 'casual_duck',
    name: 'Casual Duck',
    tagline: 'Extra ammo drops, relaxed patrol pacing & forgiving hits.',
    enemyHpMult: 0.78,
    enemyDmgMult: 0.72,
    enemySpeedMult: 0.86,
    enemySpawnMult: 0.85,
    attackCooldownMult: 1.28,
    ammoGainMult: 1.45,
    rewardMult: 0.9,
    extraElites: false,
    badgeColor: '#22c55e',
  },
  angry_duck: {
    id: 'angry_duck',
    name: 'Angry Duck',
    tagline: 'Balanced arcade chaos—the intended Duck Around experience.',
    enemyHpMult: 1.0,
    enemyDmgMult: 1.0,
    enemySpeedMult: 1.0,
    enemySpawnMult: 1.0,
    attackCooldownMult: 1.0,
    ammoGainMult: 1.0,
    rewardMult: 1.0,
    extraElites: false,
    badgeColor: '#ff7e1a',
  },
  certified_quackhead: {
    id: 'certified_quackhead',
    name: 'Certified Quackhead',
    tagline: 'Aggressive predators, faster boss patterns & scarcer ammo.',
    enemyHpMult: 1.32,
    enemyDmgMult: 1.35,
    enemySpeedMult: 1.15,
    enemySpawnMult: 1.22,
    attackCooldownMult: 0.82,
    ammoGainMult: 0.82,
    rewardMult: 1.35,
    extraElites: true,
    badgeColor: '#a855f7',
  },
  ducking_nightmare: {
    id: 'ducking_nightmare',
    name: 'Ducking Nightmare',
    tagline: 'Relentless elite swarms, razor telegraphs & massive loot.',
    enemyHpMult: 1.68,
    enemyDmgMult: 1.7,
    enemySpeedMult: 1.28,
    enemySpawnMult: 1.42,
    attackCooldownMult: 0.68,
    ammoGainMult: 0.7,
    rewardMult: 1.85,
    extraElites: true,
    badgeColor: '#ef4444',
  },
};

export type WeaponClass = 'pistol' | 'shotgun' | 'machinegun' | 'rocket' | 'golden' | 'special';

export type WeaponFireType =
  | 'shotgun'
  | 'bullet'
  | 'gatling'
  | 'grenade'
  | 'bouncing'
  | 'explosive'
  | 'melee'
  | 'confuse'
  | 'laser'
  | 'charged'
  | 'omega'
  | 'feather'
  | 'nuke';

export interface WeaponDef {
  id: string;
  name: string;
  evolvedName: string;
  secondaryName: string;
  rarity: Rarity;
  weaponClass: WeaponClass;
  fireType: WeaponFireType;
  costCoins: number;
  costBread: number;
  unlockRequirement?: string;
  damage: number;
  fireRate: number; // shots per second
  fireRateMs: number;
  magSize: number;
  reloadMs: number;
  projectileSpeed: number;
  pellets: number;
  spreadRad: number;
  spreadDeg: number;
  range: number;
  pierce: number;
  critBonus: number;
  explosiveRadius?: number;
  chainCount?: number;
  homing?: boolean;
  knockback: number;
  evolutionTag?: string;
  color: number;
  secondaryColor: number;
  description: string;
  evolvedDescription: string;
}

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  cooldownMs: number;
  durationMs: number;
  unlockCostBread: number;
  color: string;
  hotkeyHint?: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  description: string;
  passiveName: string;
  passiveDesc: string;
  unlockCoins: number;
  maxHp: number;
  speed: number;
  moveSpeed: number;
  damageMult: number;
  armor: number;
  pickupRadius: number;
  critChance: number;
  bodyColor: number;
  billColor: number;
  accentColor: number;
  primaryColor: string;
  hatStyle?: string;
  isRaccoon?: boolean;
  scale?: number;
}

export type DuckCharacterDef = CharacterDef;

export interface CosmeticDef {
  id: string;
  name: string;
  slot: 'hat' | 'glasses' | 'outfit' | 'skin';
  costCoins: number;
  unlockCondition?: string;
  color: number;
  description: string;
}

export interface UpgradeDef {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  statKey: string;
  value: number;
  synergyTag?: string;
  icon?: string;
  maxStacks?: number;
  apply?: {
    damageMult?: number;
    fireRateMult?: number;
    moveSpeedMult?: number;
    maxHpAdd?: number;
    healAdd?: number;
    critChanceAdd?: number;
    pickupRadiusAdd?: number;
    armorAdd?: number;
    projectileCountAdd?: number;
    dodgeAdd?: number;
    breadMultAdd?: number;
    pierceAdd?: number;
    xpMultAdd?: number;
    lifestealAdd?: number;
  };
}

export interface PermUpgradeDef {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCostBread: number;
  perLevelBonus: string;
}

export interface MapDef {
  id: string;
  name: string;
  subtitle: string;
  description?: string;
  objectiveText?: string;
  worldNumber?: number;
  levelNumber?: number;
  featuredCampaignLevel?: number;
  index?: number;
  worldX?: number;
  worldY?: number;
  unlockPrevMap?: string;
  isSecret?: boolean;
  starsRating?: number;
  themeColor: string;
  groundColor: number;
  groundAccent: number;
  waterColor: number;
  weather?: 'none' | 'rain' | 'snow' | 'ash' | 'fireflies';
  musicMood?:
    | 'pond'
    | 'town'
    | 'forest'
    | 'spooky'
    | 'snow'
    | 'world_1'
    | 'world_2'
    | 'world_3'
    | 'world_4'
    | 'world_5'
    | 'world_6'
    | 'world_7'
    | 'world_8'
    | 'world_9'
    | 'world_10';
  unlockRequirementText: string;
  requiredCompletedMapId?: string;
  bossId: string;
  minibossId?: string;
  bgAssetKey?: string;
  sectionNames?: [string, string, string];
  hasDarkSection?: boolean;
  hasVehicleSection?: boolean;
  isFeatured?: boolean;
  isSideScroll?: boolean;
  enemies: EnemySpecies[];
  hazards: string[];
  recommendedPower: string;
}

export type EnemySpecies =
  | 'raccoon'
  | 'trash_raccoon'
  | 'ninja_raccoon'
  | 'grenade_raccoon'
  | 'armored_raccoon'
  | 'raccoon_armored'
  | 'alligator'
  | 'snapping_turtle'
  | 'turtle'
  | 'hawk'
  | 'owl'
  | 'bat'
  | 'snake'
  | 'boar'
  | 'fox'
  | 'coyote'
  | 'mink'
  | 'weasel'
  | 'bobcat'
  | 'fish'
  | 'duck_trooper'
  | 'bear'
  | 'frog'
  | 'spider'
  | 'skunk'
  | 'squirrel'
  | 'goose'
  | 'goose_enemy'
  | 'mutant_veggie'
  | 'robot'
  | 'enemy_duck';

export interface EnemyArchetype {
  species: EnemySpecies;
  name: string;
  hp: number;
  baseHp: number;
  speed: number;
  damage: number;
  radius: number;
  color: number;
  accent: number;
  xp: number;
  xpValue: number;
  breadDrop: number;
  coinChance: number;
  ranged?: boolean;
  flying?: boolean;
  aquaticOnly?: boolean;
  spikyOrArmored?: boolean;
  stompsToKill?: number;
  explosive?: boolean;
  projectileColor?: number;
  projectileSpeed?: number;
  special?: 'steal_bread' | 'poison' | 'armor' | 'split' | 'ambush' | 'panic_tnt';
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  worldLabel: string;
  description: string;
  quote: string;
  introQuote: string;
  hp: number;
  damage: number;
  speed: number;
  radius: number;
  color: number;
  accent: number;
  style: string;
  portraitStyle: string;
  spriteKey?: string;
  portraitKey?: string;
  phases?: number;
  featuredLevel?: number;
  mapId: string;
  isMiniboss?: boolean;
  abilities: string[];
  abilityTags: string[];
  weaknessTip?: string;
  defeatBanner?: string;
  rewardWeaponId?: string;
  rewardCosmeticId?: string;
  musicMood?: string;
  rewardBread: number;
  rewardCoins: number;
  rewardGoldenDucks: number;
}

export interface BossRecord {
  defeatedCount: number;
  bestTimeSec: number;
  bestStars: number;
}

export interface StoryPanelDef {
  speaker: string;
  portrait: string;
  text: string;
  bgTheme: string;
}

export interface StorySceneDef {
  id: string;
  title: string;
  triggerMapId: string;
  panels: StoryPanelDef[];
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  secret?: boolean;
  rewardCoins: number;
  portraitStyle?: string;
}

export type PowerUpId =
  | 'golden_duck'
  | 'rapid_quack'
  | 'super_duck'
  | 'bread_magnet'
  | 'double_damage'
  | 'speed_duck'
  | 'extra_life';

export interface ActivePowerUpStatus {
  id: PowerUpId;
  label: string;
  remainingSec: number;
  color: string;
}

export interface HudSlotWeapon {
  id: string;
  name: string;
  fireType: WeaponFireType;
  unlocked: boolean;
  evolved: boolean;
}

export interface SaveData {
  version: number;
  bread: number;
  coins: number;
  goldenDucks: number;
  goldenEggs: number;
  selectedCharacter: string;
  selectedWeapon: string;
  selectedAbility: string;
  selectedMap: string;
  selectedDifficulty: CanonicalDifficultyId;
  unlockedCharacters: string[];
  unlockedWeapons: string[];
  unlockedAbilities: string[];
  unlockedMaps: string[];
  completedMaps: string[];
  unlockedHardMaps: string[];
  unlockedCosmetics: string[];
  equippedCosmetics: {
    hat: string | null;
    glasses: string | null;
    outfit: string | null;
    skin?: string | null;
  };
  permUpgrades: Record<string, number>;
  abilityLevels: Record<string, number>;
  achievements: string[];
  seenBossIntros: string[];
  seenStoryIds: string[];
  newGamePlusLevel: number;
  dailyCompletedDate: string | null;
  bestBossTimes: Record<string, number>;
  bossRecords: Record<string, BossRecord>;
  mapBestScores: Record<string, number>;
  mapBestTimesSec: Record<string, number>;
  mapStars: Record<string, number>;
  mapRatings: Record<string, 'S' | 'A' | 'B' | 'C'>;
  stats: {
    totalKills: number;
    raccoonsDefeated: number;
    bossesDefeated: number;
    ducklingsRescued: number;
    secretsFound: number;
    highestWave: number;
    longestSurvivalSec: number;
    highestDamage: number;
    totalPlaytimeSec: number;
    weaponKills: Record<string, number>;
    highScores: Record<string, number>;
  };
  settings: {
    masterVolume: number;
    sfxVolume: number;
    musicVolume: number;
    screenShake: number;
    floatingDamage: boolean;
    autoShoot: boolean;
    autoAim: boolean;
    manualUpgrades: boolean;
    showUpgradeToasts: boolean;
    graphicsQuality: GraphicsQuality;
    autoQuality: boolean;
    mobileControls: 'auto' | 'on' | 'off';
    controlScheme: 'auto' | 'touch' | 'keyboard';
    controlMode: ControlMode;
    floatingJoystick: boolean;
    joystickSize: number;
    buttonSize: number;
    joystickSensitivity: number;
    aimAssist: number;
    vibration: boolean;
    leftHanded: boolean;
    minimalHud: boolean;
    reduceEffects: boolean;
    tutorialCompleted: boolean;
    touchControlScale: number;
    hudOpacity: number;
    hudScale: number;
    touchOffsetY: number;
    muted: boolean;
  };
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  lives: number;
  maxLives: number;
  armor: number;
  xp: number;
  xpToNext: number;
  level: number;
  wave: number;
  elapsedSec: number;
  kills: number;
  breadRun: number;
  coinsRun: number;
  goldenEggs: number;
  goldenEggsRun: number;
  combo: number;
  stompCombo: number;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  ammoUnlimited: boolean;
  reloading: boolean;
  reloadProgress: number;
  score: number;
  weaponId: string;
  weaponIdx: number;
  activeWeaponIdx: number;
  weaponName: string;
  weaponEvolved: boolean;
  secondaryReady: boolean;
  secondaryCooldownRatio: number;
  abilityName: string;
  abilityReady: boolean;
  abilityCooldownRatio: number;
  isSideScroll: boolean;
  levelProgress: number;
  distanceProgress: number;
  levelBanner: string;
  damageFeedback: { amount: number; taken: boolean } | null;
  sectionIndex: number;
  sectionName: string;
  ducklingsRescuedInRun: number;
  ducklingsTotalInRun: number;
  ducklingsFollowCount: number;
  checkpointReady: boolean;
  inWater: boolean;
  speedBoostActive: boolean;
  invincibleActive: boolean;
  activePowerUps: ActivePowerUpStatus[];
  nearbyPrompt: string | null;
  activeEventTitle: string | null;
  activeEventTimer: number;
  quipText: string | null;
  boss: {
    id: string;
    name: string;
    title: string;
    style: string;
    hp: number;
    maxHp: number;
    phase: number;
    totalPhases: number;
    enraged: boolean;
    isMiniboss?: boolean;
  } | null;
  chaosEvent: string | null;
  nestHp?: number;
  nestMaxHp?: number;
  mapName: string;
  modeName: string;
  difficultyName: string;
  unlockedWeapons: string[];
  slotWeapons: HudSlotWeapon[];
  activeUpgrades: { id: string; name: string; count: number; rarity: Rarity }[];
}

export type ActiveModal =
  | null
  | 'hq'
  | 'map'
  | 'modes'
  | 'settings'
  | 'pause'
  | 'upgrade'
  | 'end'
  | 'boss_gallery'
  | 'boss_intro';
