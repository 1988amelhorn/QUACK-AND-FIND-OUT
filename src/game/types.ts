export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythical';

export type GameModeId =
  | 'story'
  | 'endless'
  | 'boss_rush'
  | 'protect_nest'
  | 'one_duck_army'
  | 'daily_challenge'
  | 'raccoon_revenge'
  | 'chaos';

export type DifficultyId = 'pond_chill' | 'backwoods' | 'trash_nightmare';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type ControlMode = 'casual' | 'advanced' | 'hybrid';

export type WeaponFireType =
  | 'bullet'
  | 'explosive'
  | 'shotgun'
  | 'bouncing'
  | 'feather'
  | 'nuke'
  | 'charged'
  | 'water'
  | 'gatling'
  | 'trash'
  | 'confuse'
  | 'grenade'
  | 'laser'
  | 'melee'
  | 'omega';

export interface WeaponDef {
  id: string;
  name: string;
  evolvedName: string;
  description: string;
  evolvedDescription: string;
  rarity: Rarity;
  fireType: WeaponFireType;
  damage: number;
  fireRateMs: number;
  magSize: number;
  reloadMs: number;
  projectileSpeed: number;
  pellets: number;
  spreadDeg: number;
  range: number;
  knockback: number;
  critBonus: number;
  secondaryName: string;
  secondaryDesc: string;
  evolutionTag: string;
  costCoins: number;
  costBread: number;
  unlockRequirement?: string;
  color: string;
}

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  cooldownMs: number;
  durationMs: number;
  unlockCostBread: number;
  color: string;
  hotkeyHint: string;
}

export interface DuckCharacterDef {
  id: string;
  name: string;
  title: string;
  description: string;
  maxHp: number;
  armor: number;
  moveSpeed: number;
  critChance: number;
  damageMult: number;
  startingWeapon: string;
  startingAbility: string;
  unlockCoins: number;
  unlockRequirement?: string;
  primaryColor: string;
  accentColor: string;
  hatStyle: string;
  scale?: number;
  isRaccoon?: boolean;
}

export interface CosmeticItem {
  id: string;
  name: string;
  slot: 'hat' | 'glasses' | 'outfit';
  description: string;
  costCoins: number;
  color: string;
}

export type EnemySpecies =
  | 'raccoon'
  | 'raccoon_armored'
  | 'fox'
  | 'coyote'
  | 'owl'
  | 'hawk'
  | 'turtle'
  | 'alligator'
  | 'snake'
  | 'boar'
  | 'skunk'
  | 'goose_enemy'
  | 'mink'
  | 'bobcat'
  | 'weasel'
  | 'fish'
  | 'duck_trooper';

export type EnemyVariant = 'normal' | 'armored' | 'elite' | 'explosive' | 'mutated';

export interface EnemyDef {
  species: EnemySpecies;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  xpValue: number;
  behavior: string;
  weakness?: string;
  color: string;
  accent: string;
  quips: string[];
}

export interface BossDef {
  id: string;
  name: string;
  subtitle: string;
  mapId: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  color: string;
  accent: string;
  style:
    | 'the_legend'
    | 'diane'
    | 'throat_goat_josh'
    | 'sandwich_supreme'
    | 'don_raccoone'
    | 'big_rig'
    | 'sir_foxington'
    | 'snappy'
    | 'owl_capone'
    | 'coyote_brother'
    | 'tractor_terror'
    | 'mecha_raccoon'
    | 'godgator'
    | 'quackenstein'
    | 'trash_king'
    | 'mega_goose';
  introQuote: string;
  phases: number;
  musicMood: 'boss_mafia' | 'boss_rock' | 'boss_spooky' | 'boss_final';
  description?: string;
  abilities?: string[];
  weaknessTip?: string;
  defeatBanner?: string;
  portraitImage?: string;
  rewardWeaponId?: string;
  rewardCosmeticId?: string;
  featuredLevel?: 1 | 2 | 3 | 4;
}

export interface MapDef {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  description: string;
  themeColor: string;
  groundColor: string;
  groundAccent: string;
  waterColor: string;
  propType:
    | 'sunset_farm'
    | 'dark_swamp'
    | 'neon_city'
    | 'mountain_bunker'
    | 'boxing'
    | 'store'
    | 'smoothie'
    | 'bread_kingdom'
    | 'pond'
    | 'town'
    | 'forest'
    | 'swamp'
    | 'cemetery'
    | 'snow'
    | 'farm'
    | 'sewer'
    | 'jurassic'
    | 'area51'
    | 'kingdom';
  weather: 'sunbeams' | 'smog' | 'fireflies' | 'spores' | 'fog' | 'blizzard' | 'dust' | 'drips' | 'ash' | 'static' | 'embers';
  hazardType:
    | 'boxing_ropes'
    | 'soap_puddles'
    | 'conveyor_belts'
    | 'mustard_river'
    | 'deep_water'
    | 'trash_mines'
    | 'briars'
    | 'sinking_mud'
    | 'curse_mist'
    | 'slippery_ice'
    | 'tractors'
    | 'toxic_sludge'
    | 'lava_vents'
    | 'lasers'
    | 'crusher';
  enemies: EnemySpecies[];
  bossId: string;
  wavesToBoss: number;
  ducklingsToRescue: number;
  worldX: number;
  worldY: number;
  unlockPrevMap?: string;
  isSecret?: boolean;
  featuredCampaignLevel?: 1 | 2 | 3 | 4;
  starsRating?: number;
  recommendedWeaponId?: string;
  musicMood: 'pond' | 'town' | 'forest' | 'spooky' | 'snow' | 'boss_rock';
  objectiveText: string;
}

export interface UpgradeDef {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  statKey:
    | 'damage'
    | 'fireRate'
    | 'moveSpeed'
    | 'projectiles'
    | 'ricochet'
    | 'explosive'
    | 'crit'
    | 'regen'
    | 'armor'
    | 'poison'
    | 'fire'
    | 'lightning'
    | 'companion'
    | 'cooldown'
    | 'pickupRadius'
    | 'maxHp';
  value: number;
  synergyTag?: string;
  icon: string;
}

export interface RandomEventDef {
  id: string;
  title: string;
  announcement: string;
  durationMs: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  secret?: boolean;
  rewardCoins: number;
  portraitStyle?: string;
}

export interface StorySceneDef {
  id: string;
  triggerMapId?: string;
  title: string;
  panels: {
    speaker: string;
    portrait:
      | 'quack_norris'
      | 'the_legend'
      | 'diane'
      | 'throat_goat_josh'
      | 'sandwich_supreme'
      | 'don_raccoone'
      | 'duckling'
      | 'goose'
      | 'professor'
      | 'trash_king'
      | 'alexander'
      | 'alien_raccoon';
    mood: 'angry' | 'smug' | 'shocked' | 'heroic' | 'evil';
    text: string;
    bgTheme: string;
  }[];
}

export interface BossRecord {
  defeatedCount: number;
  bestTimeSec: number | null;
  bestStars: number;
}

export interface SaveData {
  version: number;
  coins: number;
  bread: number;
  goldenDucks: number;
  goldenEggs: number;
  newGamePlusLevel: number;
  selectedCharacter: string;
  selectedWeapon: string;
  selectedAbility: string;
  selectedDifficulty: DifficultyId;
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
  };
  abilityLevels: Record<string, number>;
  permUpgrades: Record<string, number>;
  achievements: string[];
  discoveredSecrets: string[];
  seenStoryIds: string[];
  dailyCompletedDate: string | null;
  bossRecords: Record<string, BossRecord>;
  mapBestScores: Record<string, number>;
  mapBestTimesSec: Record<string, number>;
  mapRatings: Record<string, 'S' | 'A' | 'B' | 'C'>;
  mapStars: Record<string, number>;
  stats: {
    totalKills: number;
    raccoonsDefeated: number;
    bossesDefeated: number;
    ducklingsRescued: number;
    highestWave: number;
    longestSurvivalSec: number;
    highestDamage: number;
    biggestStreak: number;
    secretsFound: number;
    totalPlaytimeSec: number;
    weaponKills: Record<string, number>;
    highScores: Record<string, number>;
  };
  settings: {
    musicVolume: number;
    sfxVolume: number;
    screenShake: number;
    graphicsQuality: GraphicsQuality;
    autoQuality: boolean;
    reduceEffects: boolean;
    autoAim: boolean;
    mobileControls: 'auto' | 'on' | 'off';
    controlMode: ControlMode;
    floatingJoystick: boolean;
    joystickSize: number;
    buttonSize: number;
    joystickSensitivity: number;
    aimAssist: number;
    vibration: boolean;
    leftHanded: boolean;
    minimalHud: boolean;
    tutorialCompleted: boolean;
  };
}

export interface HudSlotWeapon {
  id: string;
  name: string;
  fireType: WeaponFireType;
  color: string;
  unlocked: boolean;
  evolved: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  lives: number;
  maxLives: number;
  armor: number;
  maxArmor: number;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  reloading: boolean;
  reloadProgress: number;
  xp: number;
  xpToNext: number;
  level: number;
  wave: number;
  kills: number;
  streak: number;
  elapsedSec: number;
  coinsEarned: number;
  breadEarned: number;
  goldenEggs: number;
  ducklingsRescued: number;
  ducklingsTotal: number;
  weaponId: string;
  weaponName: string;
  weaponEvolved: boolean;
  weaponsOwned: { id: string; name: string; evolved: boolean }[];
  slotWeapons: HudSlotWeapon[];
  activeWeaponIdx: number;
  abilityName: string;
  abilityCooldownRatio: number;
  abilityReady: boolean;
  objectiveText: string;
  activeEventTitle: string | null;
  activeEventTimer: number;
  boss: {
    name: string;
    subtitle: string;
    style?: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  minimap: {
    playerX: number;
    playerY: number;
    worldSize: number;
    worldHeight?: number;
    visitedCells: string[];
    bossPos: { x: number; y: number } | null;
    ducklingsPos: { x: number; y: number }[];
    secretsPos: { x: number; y: number }[];
    nestPos: { x: number; y: number } | null;
  };
  nestHp?: number;
  nestMaxHp?: number;
  quipText: string | null;
  nearbyPrompt: string | null;
  mapName: string;
  levelBanner: string;
  modeName: string;
  inWater: boolean;
  crouching: boolean;
  onLadder: boolean;
  distanceProgress: number;
  speedBoostActive: boolean;
  invincibleActive: boolean;
  overdriveActive: boolean;
  checkpointIndex: number;
  checkpointTotal: number;
}
