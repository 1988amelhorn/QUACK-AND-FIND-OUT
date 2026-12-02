import { ACHIEVEMENTS } from '../data/achievements';
import { CanonicalDifficultyId, normalizeDifficulty, SaveData } from '../types';

const SAVE_KEY = 'duck_around_find_out_save_v1';

export function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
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

export function createDefaultSave(): SaveData {
  return {
    version: 3,
    bread: 60,
    coins: 120,
    goldenDucks: 1,
    goldenEggs: 0,
    selectedCharacter: 'quack_norris',
    selectedWeapon: 'pond_punisher',
    selectedAbility: 'quack_attack',
    selectedMap: 'world_1_industrial',
    selectedDifficulty: 'angry_duck',
    unlockedCharacters: ['quack_norris'],
    unlockedWeapons: ['pond_punisher', 'pond_pistol', 'quack_47', 'rubber_duck_grenades'],
    unlockedAbilities: ['quack_attack'],
    unlockedMaps: ['world_1_industrial', 'backyard_boxing', 'peaceful_pond'],
    completedMaps: [],
    unlockedHardMaps: [],
    unlockedCosmetics: [],
    equippedCosmetics: {
      hat: null,
      glasses: null,
      outfit: null,
      skin: null,
    },
    permUpgrades: {},
    abilityLevels: { quack_attack: 1 },
    achievements: [],
    seenBossIntros: [],
    seenStoryIds: [],
    newGamePlusLevel: 0,
    dailyCompletedDate: null,
    bestBossTimes: {},
    bossRecords: {},
    mapBestScores: {},
    mapBestTimesSec: {},
    mapStars: {},
    mapRatings: {},
    stats: {
      totalKills: 0,
      raccoonsDefeated: 0,
      bossesDefeated: 0,
      ducklingsRescued: 0,
      secretsFound: 0,
      highestWave: 1,
      longestSurvivalSec: 0,
      highestDamage: 0,
      totalPlaytimeSec: 0,
      weaponKills: {},
      highScores: {},
    },
    settings: {
      masterVolume: 0.75,
      sfxVolume: 0.85,
      musicVolume: 0.55,
      screenShake: 1,
      floatingDamage: true,
      autoShoot: false,
      autoAim: true,
      manualUpgrades: false,
      showUpgradeToasts: true,
      graphicsQuality: 'high',
      autoQuality: true,
      mobileControls: 'auto',
      controlScheme: 'auto',
      controlMode: 'hybrid',
      floatingJoystick: true,
      joystickSize: 1,
      buttonSize: 1,
      joystickSensitivity: 1,
      aimAssist: 0.55,
      vibration: true,
      leftHanded: false,
      minimalHud: false,
      reduceEffects: false,
      tutorialCompleted: false,
      touchControlScale: 1,
      hudOpacity: 0.9,
      hudScale: 0.92,
      touchOffsetY: 0,
      muted: false,
    },
  };
}

class SaveManagerImpl {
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

      const mergedMaps = Array.from(
        new Set([
          ...def.unlockedMaps,
          ...(Array.isArray(parsed.unlockedMaps) ? parsed.unlockedMaps : []),
        ])
      );
      const completed = Array.isArray(parsed.completedMaps) ? parsed.completedMaps : [];

      if (completed.includes('backyard_boxing') && !mergedMaps.includes('world_2_mutant_farm')) {
        mergedMaps.push('world_2_mutant_farm');
      }

      // Normalize character selection cleanly so legacy saves preserve Pete
      let selectedCharacter = parsed.selectedCharacter || def.selectedCharacter;
      if (selectedCharacter === 'pete') selectedCharacter = 'quack_norris';
      if (selectedCharacter === 'goose') selectedCharacter = 'canadian_goose';

      const unlockedCharacters = Array.from(
        new Set(
          (Array.isArray(parsed.unlockedCharacters) ? parsed.unlockedCharacters : def.unlockedCharacters).map((c) =>
            c === 'pete' ? 'quack_norris' : c === 'goose' ? 'canadian_goose' : c
          )
        )
      );

      // Normalize weapon IDs seamlessly
      const mapWep = (id: string) =>
        id === 'bread_shotgun'
          ? 'pond_punisher'
          : id === 'bread_pistol'
          ? 'pond_pistol'
          : id === 'rubber_duck_grenade'
          ? 'rubber_duck_grenades'
          : id;

      const selectedWeapon = mapWep(parsed.selectedWeapon || def.selectedWeapon);
      const unlockedWeapons = Array.from(
        new Set([
          ...def.unlockedWeapons,
          ...(Array.isArray(parsed.unlockedWeapons) ? parsed.unlockedWeapons.map(mapWep) : []),
        ])
      );

      const selectedAbility =
        parsed.selectedAbility === 'quack_shockwave'
          ? 'quack_attack'
          : parsed.selectedAbility || def.selectedAbility;
      const unlockedAbilities = Array.from(
        new Set([
          ...def.unlockedAbilities,
          ...(Array.isArray(parsed.unlockedAbilities)
            ? parsed.unlockedAbilities.map((a) => (a === 'quack_shockwave' ? 'quack_attack' : a))
            : []),
        ])
      );

      const selectedDifficulty: CanonicalDifficultyId = normalizeDifficulty(parsed.selectedDifficulty);
      const selectedMap = parsed.selectedMap || def.selectedMap;

      const rawSettings = (parsed.settings || {}) as Partial<SaveData['settings']>;
      const rawShake = rawSettings.screenShake as unknown;
      const normalizedShake =
        typeof rawShake === 'number' ? rawShake : rawShake === false ? 0 : 1;

      const merged: SaveData = {
        ...def,
        ...parsed,
        version: 3,
        selectedCharacter,
        selectedWeapon,
        selectedAbility,
        selectedDifficulty,
        selectedMap,
        unlockedCharacters,
        unlockedWeapons,
        unlockedAbilities,
        unlockedMaps: mergedMaps,
        completedMaps: completed,
        unlockedHardMaps: Array.isArray(parsed.unlockedHardMaps) ? parsed.unlockedHardMaps : [],
        seenBossIntros: Array.isArray(parsed.seenBossIntros) ? parsed.seenBossIntros : [],
        seenStoryIds: Array.isArray(parsed.seenStoryIds) ? parsed.seenStoryIds : [],
        equippedCosmetics: { ...def.equippedCosmetics, ...(parsed.equippedCosmetics || {}) },
        permUpgrades: { ...def.permUpgrades, ...(parsed.permUpgrades || {}) },
        abilityLevels: { ...def.abilityLevels, ...(parsed.abilityLevels || {}) },
        bestBossTimes: { ...def.bestBossTimes, ...(parsed.bestBossTimes || {}) },
        bossRecords: { ...def.bossRecords, ...(parsed.bossRecords || {}) },
        mapBestScores: { ...def.mapBestScores, ...(parsed.mapBestScores || {}) },
        mapBestTimesSec: { ...def.mapBestTimesSec, ...(parsed.mapBestTimesSec || {}) },
        mapStars: { ...def.mapStars, ...(parsed.mapStars || {}) },
        mapRatings: { ...def.mapRatings, ...(parsed.mapRatings || {}) },
        stats: {
          ...def.stats,
          ...(parsed.stats || {}),
          weaponKills: { ...(parsed.stats?.weaponKills || {}) },
          highScores: { ...(parsed.stats?.highScores || {}) },
        },
        settings: {
          ...def.settings,
          ...rawSettings,
          screenShake: normalizedShake,
        },
      };
      return merged;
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
      // Ignore quota errors cleanly
    }
  }

  public reset(): SaveData {
    this.data = createDefaultSave();
    this.save();
    return this.data;
  }

  public getPermBonus(id: string): number {
    return this.data.permUpgrades[id] || 0;
  }

  public hasSeenBossIntro(bossId: string): boolean {
    return this.data.seenBossIntros.includes(bossId);
  }

  public markBossIntroSeen(bossId: string): void {
    if (!this.data.seenBossIntros.includes(bossId)) {
      this.data.seenBossIntros.push(bossId);
      this.save();
    }
  }

  public recordBossDefeat(bossId: string, timeSec: number, stars = 3): void {
    const prevBest = this.data.bestBossTimes[bossId];
    if (typeof prevBest !== 'number' || timeSec < prevBest) {
      this.data.bestBossTimes[bossId] = Math.round(timeSec);
    }
    const existing = this.data.bossRecords[bossId] || {
      defeatedCount: 0,
      bestTimeSec: Math.round(timeSec),
      bestStars: stars,
    };
    existing.defeatedCount += 1;
    existing.bestTimeSec = Math.min(existing.bestTimeSec, Math.round(timeSec));
    existing.bestStars = Math.max(existing.bestStars, stars);
    this.data.bossRecords[bossId] = existing;
    this.save();
  }

  public isBossDefeated(bossId: string): boolean {
    if (typeof this.data.bestBossTimes[bossId] === 'number') return true;
    if (this.data.bossRecords[bossId]?.defeatedCount > 0) return true;
    const bossMapBindings: Record<string, string> = {
      the_legend: 'backyard_boxing',
      diane: 'swamp_of_no_return',
      throat_goat_josh: 'trash_panda_territory',
      sandwich_supreme: 'the_final_quackdown',
      the_pink_menace: 'world_1_industrial',
      captain_carrot: 'world_2_mutant_farm',
      neon_overlord: 'world_3_neon_city',
      canyon_outlaw: 'world_4_desert_canyon',
      lavender_lunatic: 'world_6_purple_mountain',
      drift_queen: 'world_7_turbo_speedway',
      pond_guardian: 'world_8_duck_sanctuary',
      professor_four: 'world_9_secret_lab',
      the_final_boss: 'world_10_trailer_park',
      don_raccoone: 'peaceful_pond',
      trash_king: 'trash_kingdom',
    };
    const mId = bossMapBindings[bossId];
    return Boolean(mId && this.data.completedMaps.includes(mId));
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
    const newly: string[] = [];
    const check = (id: string, cond: boolean) => {
      if (cond && this.unlockAchievement(id)) newly.push(id);
    };

    check('certified_trash_collector', this.data.stats.raccoonsDefeated >= 100);
    check('public_enemy_quack', this.data.stats.totalKills >= 500);
    check('feather_mass_destruction', this.data.stats.highestDamage >= 500);
    check('pond_protector', this.data.completedMaps.includes('peaceful_pond'));
    check('raccoon_wrecking_crew', this.data.stats.bossesDefeated >= 3);
    check('unbeakable', this.data.stats.longestSurvivalSec >= 300);
    check('duck_dynasty', this.data.stats.ducklingsRescued >= 15);
    check(
      'honk_dangerous',
      this.data.unlockedCharacters.includes('canadian_goose') ||
        this.data.unlockedCharacters.includes('goose') ||
        this.data.unlockedWeapons.includes('honk_ray')
    );
    check('secret_hunter', this.data.stats.secretsFound >= 1);
    check('egg_hoarder', this.data.goldenEggs >= 50);
    check('legend_slayer', this.isBossDefeated('the_legend'));
    check('diane_slayer', this.isBossDefeated('diane'));
    check('goat_slayer', this.isBossDefeated('throat_goat_josh'));
    check('sandwich_crusher', this.isBossDefeated('sandwich_supreme'));
    check('trash_king_slayer', this.data.completedMaps.includes('trash_kingdom'));
    check('campaign_champion', this.isBossDefeated('the_final_boss'));
    check(
      'skin_collector',
      this.data.unlockedCosmetics.filter((c) => c.startsWith('skin_')).length >= 3
    );
    check('alexander_unlocked', this.data.unlockedCharacters.includes('alexander'));

    this.evaluateSecretSkinUnlocks();
    return newly;
  }

  public evaluateSecretSkinUnlocks(): string[] {
    const unlockedNow: string[] = [];
    const grant = (skinId: string, cond: boolean) => {
      if (cond && !this.data.unlockedCosmetics.includes(skinId)) {
        this.data.unlockedCosmetics.push(skinId);
        unlockedNow.push(skinId);
      }
    };
    grant('skin_golden_pete', this.data.goldenEggs >= 30 || this.data.coins >= 600);
    grant('skin_ninja_pete', this.data.stats.secretsFound >= 3);
    grant('skin_cowboy_pete', this.isBossDefeated('canyon_outlaw'));
    grant('skin_robotic_pete', this.isBossDefeated('professor_four'));
    grant('skin_rambo_pete', this.data.stats.totalKills >= 300);
    grant('skin_king_duck', this.isBossDefeated('the_final_boss'));
    if (unlockedNow.length > 0) this.save();
    return unlockedNow;
  }

  public getFavoriteWeaponId(): string {
    const entries = Object.entries(this.data.stats.weaponKills);
    if (entries.length === 0) return this.data.selectedWeapon;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }
}

export const SaveManager = new SaveManagerImpl();
