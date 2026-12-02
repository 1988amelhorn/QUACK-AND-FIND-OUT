import { SaveData } from '../types';
import { ACHIEVEMENTS } from '../data/achievements';

const SAVE_KEY = 'duck_around_find_out_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 2,
    coins: 120,
    bread: 30,
    goldenDucks: 0,
    goldenEggs: 0,
    newGamePlusLevel: 0,
    selectedCharacter: 'quack_norris',
    selectedWeapon: 'pond_punisher',
    selectedAbility: 'quack_attack',
    selectedDifficulty: 'backwoods',
    unlockedCharacters: ['quack_norris'],
    unlockedWeapons: ['pond_punisher', 'pond_pistol', 'quack_47'],
    unlockedAbilities: ['quack_attack'],
    unlockedMaps: ['backyard_boxing', 'peaceful_pond'],
    completedMaps: [],
    unlockedHardMaps: [],
    unlockedCosmetics: ['hat_red_bandana'],
    equippedCosmetics: {
      hat: 'hat_red_bandana',
      glasses: 'glasses_aviator',
      outfit: 'outfit_camo',
    },
    abilityLevels: { quack_attack: 1 },
    permUpgrades: {},
    achievements: [],
    discoveredSecrets: [],
    seenStoryIds: [],
    dailyCompletedDate: null,
    bossRecords: {},
    mapBestScores: {},
    mapBestTimesSec: {},
    mapRatings: {},
    mapStars: {},
    stats: {
      totalKills: 0,
      raccoonsDefeated: 0,
      bossesDefeated: 0,
      ducklingsRescued: 0,
      highestWave: 0,
      longestSurvivalSec: 0,
      highestDamage: 0,
      biggestStreak: 0,
      secretsFound: 0,
      totalPlaytimeSec: 0,
      weaponKills: {},
      highScores: {},
    },
    settings: {
      musicVolume: 0.55,
      sfxVolume: 0.75,
      screenShake: 0.85,
      graphicsQuality: 'high',
      autoQuality: true,
      reduceEffects: false,
      autoAim: false,
      mobileControls: 'auto',
      controlMode: 'casual',
      floatingJoystick: true,
      joystickSize: 1.0,
      buttonSize: 1.0,
      joystickSensitivity: 1.0,
      aimAssist: 0.75,
      vibration: true,
      leftHanded: false,
      minimalHud: false,
      tutorialCompleted: false,
    },
  };
}

class SaveManagerClass {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  public load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      const unlockedMaps = Array.from(
        new Set([...(parsed.unlockedMaps || []), 'backyard_boxing', 'peaceful_pond'])
      );
      const unlockedWeapons = Array.from(
        new Set([...(parsed.unlockedWeapons || []), 'pond_punisher', 'pond_pistol', 'quack_47'])
      );
      return {
        ...def,
        ...parsed,
        unlockedMaps,
        unlockedWeapons,
        goldenEggs: parsed.goldenEggs ?? 0,
        equippedCosmetics: { ...def.equippedCosmetics, ...(parsed.equippedCosmetics || {}) },
        abilityLevels: { ...def.abilityLevels, ...(parsed.abilityLevels || {}) },
        permUpgrades: { ...def.permUpgrades, ...(parsed.permUpgrades || {}) },
        bossRecords: { ...def.bossRecords, ...(parsed.bossRecords || {}) },
        mapBestScores: { ...def.mapBestScores, ...(parsed.mapBestScores || {}) },
        mapBestTimesSec: { ...def.mapBestTimesSec, ...(parsed.mapBestTimesSec || {}) },
        mapRatings: { ...def.mapRatings, ...(parsed.mapRatings || {}) },
        mapStars: { ...def.mapStars, ...(parsed.mapStars || {}) },
        stats: {
          ...def.stats,
          ...(parsed.stats || {}),
          weaponKills: { ...def.stats.weaponKills, ...(parsed.stats?.weaponKills || {}) },
          highScores: { ...def.stats.highScores, ...(parsed.stats?.highScores || {}) },
        },
        settings: { ...def.settings, ...(parsed.settings || {}) },
      };
    } catch {
      return createDefaultSave();
    }
  }

  public get(): SaveData {
    return this.data;
  }

  public save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota issues
    }
  }

  public reset(): SaveData {
    this.data = createDefaultSave();
    this.save();
    return this.data;
  }

  public recordBossDefeat(bossId: string, timeSec: number, stars: number): void {
    const existing = this.data.bossRecords[bossId] || {
      defeatedCount: 0,
      bestTimeSec: null,
      bestStars: 0,
    };
    existing.defeatedCount += 1;
    existing.bestTimeSec =
      existing.bestTimeSec === null ? timeSec : Math.min(existing.bestTimeSec, timeSec);
    existing.bestStars = Math.max(existing.bestStars, stars);
    this.data.bossRecords[bossId] = existing;
    this.save();
  }

  public unlockAchievement(id: string): boolean {
    if (this.data.achievements.includes(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    this.data.achievements.push(id);
    this.data.coins += def.rewardCoins;
    this.save();
    return true;
  }

  public evaluateAchievements(): string[] {
    const unlocked: string[] = [];
    const s = this.data.stats;
    const tryUnlock = (id: string, cond: boolean) => {
      if (cond && this.unlockAchievement(id)) unlocked.push(id);
    };
    tryUnlock('certified_trash_collector', s.raccoonsDefeated >= 100);
    tryUnlock('public_enemy_quack', s.totalKills >= 500);
    tryUnlock('feather_mass_destruction', s.highestDamage >= 500);
    tryUnlock('pond_protector', this.data.completedMaps.includes('peaceful_pond'));
    tryUnlock('raccoon_wrecking_crew', s.bossesDefeated >= 3);
    tryUnlock('unbeakable', s.longestSurvivalSec >= 300);
    tryUnlock('duck_dynasty', s.ducklingsRescued >= 15);
    tryUnlock('honk_dangerous', this.data.unlockedCharacters.includes('canadian_goose') || this.data.unlockedWeapons.includes('honk_ray'));
    tryUnlock('secret_hunter', s.secretsFound >= 1);
    tryUnlock('legend_slayer', Boolean(this.data.bossRecords['the_legend']?.defeatedCount) || this.data.completedMaps.includes('backyard_boxing'));
    tryUnlock('diane_slayer', Boolean(this.data.bossRecords['diane']?.defeatedCount) || this.data.completedMaps.includes('dollar_disaster'));
    tryUnlock('goat_slayer', Boolean(this.data.bossRecords['throat_goat_josh']?.defeatedCount) || this.data.completedMaps.includes('smoothie_apocalypse'));
    tryUnlock('sandwich_crusher', Boolean(this.data.bossRecords['sandwich_supreme']?.defeatedCount) || this.data.completedMaps.includes('bread_kingdom'));
    tryUnlock('trash_king_slayer', this.data.completedMaps.includes('trash_kingdom'));
    tryUnlock('egg_hoarder', this.data.goldenEggs >= 50);
    return unlocked;
  }

  public getFavoriteWeaponId(): string {
    const entries = Object.entries(this.data.stats.weaponKills);
    if (entries.length === 0) return this.data.selectedWeapon;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }
}

export const SaveManager = new SaveManagerClass();

export function getTodayDateString(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
