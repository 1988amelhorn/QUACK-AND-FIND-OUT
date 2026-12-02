import { DifficultyId, GameModeId, HudSnapshot, UpgradeDef } from './types';
import { MusicMood } from './audio/SoundEngine';

export interface RunStartConfig {
  mapId: string;
  mode: GameModeId;
  difficulty: DifficultyId;
  practiceMode?: boolean;
  bossOnly?: boolean;
  replayBossId?: string;
}

export interface RunResult {
  victory: boolean;
  mapId: string;
  mode: GameModeId;
  wave: number;
  kills: number;
  raccoonsKilled: number;
  bossesKilled: number;
  ducklingsRescued: number;
  elapsedSec: number;
  coinsEarned: number;
  breadEarned: number;
  maxDamage: number;
  biggestStreak: number;
  newlyUnlockedAchievements: string[];
  newlyUnlockedRewards?: { weaponName?: string; cosmeticName?: string };
  defeatedBossId?: string;
  starsEarned?: number;
  trueEndingTriggered?: boolean;
}

export type MenuSceneryAction =
  | 'play'
  | 'world_map'
  | 'boss_gallery'
  | 'hq_weapons'
  | 'hq_characters'
  | 'hq_main'
  | 'modes'
  | 'hq_achievements'
  | 'settings';

export interface MobileInputState {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  aimActive: boolean;
  firing: boolean;
  manualFire: boolean;
  secondaryFiring: boolean;
}

class GameBridgeClass {
  public onBootProgress: (pct: number) => void = () => {};
  public onBootComplete: () => void = () => {};
  public onMenuAction: (action: MenuSceneryAction) => void = () => {};
  public onHudUpdate: (hud: HudSnapshot) => void = () => {};
  public onShowUpgrades: (choices: UpgradeDef[]) => void = () => {};
  public onBossIntro: (bossId: string, onDone: () => void) => void = (_b, d) => d();
  public onPauseRequested: () => void = () => {};
  public onOpenMapOverlay: () => void = () => {};
  public onOpenCasino: () => void = () => {};
  public onOpenMerchant: () => void = () => {};
  public onRunEnded: (result: RunResult) => void = () => {};
  public onEventBanner: (title: string, subtitle: string) => void = () => {};
  public onAchievementToast: (achievementId: string) => void = () => {};
  public onMusicMood: (mood: MusicMood) => void = () => {};

  public mobileInput: MobileInputState = {
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    aimActive: false,
    firing: false,
    manualFire: false,
    secondaryFiring: false,
  };

  public resetMobileInput(): void {
    this.mobileInput.moveX = 0;
    this.mobileInput.moveY = 0;
    this.mobileInput.aimX = 0;
    this.mobileInput.aimY = 0;
    this.mobileInput.aimActive = false;
    this.mobileInput.firing = false;
    this.mobileInput.manualFire = false;
    this.mobileInput.secondaryFiring = false;
  }

  // Hooks registered by active Phaser Game instance
  public startRunInPhaser: (cfg: RunStartConfig) => void = () => {};
  public returnToMenuInPhaser: () => void = () => {};
  public setPausedInPhaser: (paused: boolean) => void = () => {};
  public applyUpgradeInPhaser: (upg: UpgradeDef) => void = () => {};
  public triggerAbilityInPhaser: () => void = () => {};
  public triggerDodgeInPhaser: () => void = () => {};
  public triggerReloadInPhaser: () => void = () => {};
  public triggerInteractInPhaser: () => void = () => {};
  public triggerSecondaryInPhaser: () => void = () => {};
  public switchWeaponInPhaser: (idx: number) => void = () => {};
  public grantMerchantHealOrBuff: (kind: 'heal' | 'ammo' | 'dmg') => void = () => {};
  public panMenuCameraTo: (action: MenuSceneryAction | 'center') => void = () => {};
  public refreshCosmeticsInPhaser: () => void = () => {};
}

export const GameBridge = new GameBridgeClass();
