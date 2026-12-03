import { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { BossGalleryModal } from './components/BossGalleryModal';
import { BossIntroOverlay } from './components/BossIntroOverlay';
import { ComicLoadingScreen } from './components/ComicLoadingScreen';
import { EndScreenModal } from './components/EndScreenModal';
import { GameHUD } from './components/GameHUD';
import { GameModesModal } from './components/GameModesModal';
import { HeadquartersModal, HqTab } from './components/HeadquartersModal';
import { MobileMainMenu } from './components/MobileMainMenu';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseModal } from './components/PauseModal';
import { MerchantModal, SecretCasinoModal } from './components/SecretCasinoModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryCutsceneModal } from './components/StoryCutsceneModal';
import { TouchTutorialOverlay } from './components/TouchTutorialOverlay';
import { UpgradeModal } from './components/UpgradeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { ACHIEVEMENTS } from './game/data/achievements';
import { CAMPAIGN_MAPS, CLASSIC_MAPS } from './game/data/maps';
import { STORY_SCENES } from './game/data/storyAndQuips';
import { SoundEngine } from './game/audio/SoundEngine';
import { GameBridge, MenuSceneryAction, RunResult, RunStartConfig } from './game/GameBridge';
import { SaveManager } from './game/save/SaveManager';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';
import { MenuCabinScene } from './game/scenes/MenuCabinScene';
import { DifficultyId, GameModeId, HudSnapshot, StorySceneDef, UpgradeDef } from './game/types';

export default function App() {
  const phaserContainerRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<Phaser.Game | null>(null);

  const [bootDone, setBootDone] = useState(false);
  const [bootProgress, setBootProgress] = useState(0);

  const [inGame, setInGame] = useState(false);
  const [lastRunCfg, setLastRunCfg] = useState<RunStartConfig>({
    mapId: SaveManager.get().selectedMap || 'world_1_industrial',
    mode: 'story',
    difficulty: SaveManager.get().selectedDifficulty,
  });

  // Modals & Overlays
  const [activeOverlay, setActiveOverlay] = useState<
    null | 'world_map' | 'boss_gallery' | 'hq' | 'modes' | 'settings' | 'pause' | 'casino' | 'merchant'
  >(null);
  const [hqInitialTab, setHqInitialTab] = useState<HqTab>('sanctuary');

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [showMinimapFull, setShowMinimapFull] = useState(false);
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeDef[] | null>(null);
  const [bossIntro, setBossIntro] = useState<{ bossId: string; onDone: () => void } | null>(null);
  const [storyScene, setStoryScene] = useState<{ scene: StorySceneDef; after: () => void } | null>(null);
  const [runResult, setRunResult] = useState<RunResult | null>(null);

  const [eventBanner, setEventBanner] = useState<{ title: string; subtitle: string } | null>(null);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);
  const [upgradeToast, setUpgradeToast] = useState<{ name: string; reason: string } | null>(null);
  const upgradeToastTimerRef = useRef<number | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 960 || window.innerHeight < 620 : false
  );

  useEffect(() => {
    const onResize = () => {
      const vw = window.visualViewport?.width || window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      setIsCompactViewport(vw < 960 || vh < 620);
      phaserGameRef.current?.scale.resize(vw, vh);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (!inGame) return;
    if (!activeOverlay && !upgradeChoices && !bossIntro && !storyScene && !showTutorial && !runResult) {
      GameBridge.setPausedInPhaser(false);
    }
  }, [inGame, activeOverlay, upgradeChoices, bossIntro, storyScene, showTutorial, runResult]);

  const launchRunDirect = useCallback((cfg: RunStartConfig) => {
    const game = phaserGameRef.current;
    if (!game) return;
    setLastRunCfg(cfg);
    setRunResult(null);
    setUpgradeChoices(null);
    setActiveOverlay(null);
    setInGame(true);
    if (game.scene.isActive('MenuCabinScene')) {
      game.scene.stop('MenuCabinScene');
    }
    if (game.scene.isActive('GameScene')) {
      game.scene.stop('GameScene');
    }
    game.scene.start('GameScene', cfg);

    const save = SaveManager.get();
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const touchLayout = save.settings.mobileControls === 'on' || (save.settings.mobileControls === 'auto' && hasTouch);
    if (!save.settings.tutorialCompleted && (touchLayout || window.innerWidth < 960 || window.innerHeight < 620)) {
      window.setTimeout(() => {
        GameBridge.setPausedInPhaser(true);
        setShowTutorial(true);
      }, 120);
    }
  }, []);

  const launchRunWithStory = useCallback(
    (cfg: RunStartConfig) => {
      if (cfg.mode === 'story' && !cfg.practiceMode) {
        const save = SaveManager.get();
        const sceneDef = STORY_SCENES.find((s) => s.triggerMapId === cfg.mapId && !save.seenStoryIds.includes(s.id));
        if (sceneDef) {
          save.seenStoryIds.push(sceneDef.id);
          SaveManager.save();
          setActiveOverlay(null);
          setStoryScene({
            scene: sceneDef,
            after: () => {
              setStoryScene(null);
              launchRunDirect(cfg);
            },
          });
          return;
        }
      }
      launchRunDirect(cfg);
    },
    [launchRunDirect]
  );

  const returnToCabin = useCallback(() => {
    const game = phaserGameRef.current;
    if (!game) return;
    setInGame(false);
    setHud(null);
    setRunResult(null);
    setUpgradeChoices(null);
    setBossIntro(null);
    setActiveOverlay(null);
    if (game.scene.isActive('GameScene')) {
      game.scene.stop('GameScene');
    }
    game.scene.start('MenuCabinScene');
  }, []);

  useEffect(() => {
    GameBridge.onBootProgress = (pct) => setBootProgress(pct);
    GameBridge.onBootComplete = () => setBootDone(true);

    GameBridge.onMenuAction = (action: MenuSceneryAction) => {
      SoundEngine.unlock();
      if (action === 'play') {
        const save = SaveManager.get();
        const nextCampaign = CAMPAIGN_MAPS.find(
          (m) => save.unlockedMaps.includes(m.id) && !save.completedMaps.includes(m.id)
        );
        const latestMap = nextCampaign?.id || CAMPAIGN_MAPS[0]?.id || 'backyard_boxing';
        launchRunWithStory({
          mapId: latestMap,
          mode: 'story',
          difficulty: save.selectedDifficulty,
        });
      } else if (action === 'world_map') {
        setActiveOverlay('world_map');
      } else if (action === 'boss_gallery') {
        setActiveOverlay('boss_gallery');
      } else if (action === 'modes') {
        setActiveOverlay('modes');
      } else if (action === 'settings') {
        setActiveOverlay('settings');
      } else if (action === 'hq_weapons') {
        setHqInitialTab('weapons');
        setActiveOverlay('hq');
      } else if (action === 'hq_characters') {
        setHqInitialTab('characters');
        setActiveOverlay('hq');
      } else if (action === 'hq_achievements') {
        setHqInitialTab('achievements');
        setActiveOverlay('hq');
      } else {
        setHqInitialTab('sanctuary');
        setActiveOverlay('hq');
      }
    };

    GameBridge.onHudUpdate = (snapshot) => setHud(snapshot);
    GameBridge.onShowUpgrades = (choices) => setUpgradeChoices(choices);
    GameBridge.onUpgradeToast = (upg, reason) => {
      setUpgradeToast({ name: upg.name, reason });
      if (upgradeToastTimerRef.current) window.clearTimeout(upgradeToastTimerRef.current);
      upgradeToastTimerRef.current = window.setTimeout(() => {
        setUpgradeToast(null);
        upgradeToastTimerRef.current = null;
      }, 3200);
    };
    GameBridge.onBossIntro = (bossId, onDone) => setBossIntro({ bossId, onDone });
    GameBridge.onPauseRequested = () => {
      setActiveOverlay((prev) => (prev === 'pause' ? null : 'pause'));
    };
    GameBridge.onOpenMapOverlay = () => setShowMinimapFull((v) => !v);
    GameBridge.onOpenCasino = () => setActiveOverlay('casino');
    GameBridge.onOpenMerchant = () => setActiveOverlay('merchant');

    GameBridge.onEventBanner = (title, subtitle) => {
      setEventBanner({ title, subtitle });
      window.setTimeout(() => setEventBanner(null), 4200);
    };

    GameBridge.onAchievementToast = (id) => {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        setAchievementToast(`Achievement Unlocked: ${def.name}`);
        window.setTimeout(() => setAchievementToast(null), 3500);
      }
    };

    GameBridge.onRunEnded = (res) => {
      if (
        res.victory &&
        (res.mapId === 'world_10_trailer_park' ||
          res.mapId === 'bread_kingdom' ||
          res.mapId === 'trash_kingdom')
      ) {
        const endStory = STORY_SCENES.find((s) =>
          s.id === (res.trueEndingTriggered ? 'ending_true_secret' : 'ending_standard')
        );
        if (endStory) {
          setStoryScene({
            scene: endStory,
            after: () => {
              setStoryScene(null);
              setRunResult(res);
            },
          });
          return;
        }
      }
      setRunResult(res);
    };
  }, [launchRunWithStory]);

  // Auto-pause on tab switch / app backgrounding
  useEffect(() => {
    const autoPause = () => {
      if (inGame && !runResult && !upgradeChoices && !bossIntro && !storyScene && !showTutorial) {
        GameBridge.setPausedInPhaser(true);
        setActiveOverlay((prev) => prev || 'pause');
      }
      GameBridge.resetMobileInput();
    };
    const onVisibility = () => {
      if (document.hidden) autoPause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', autoPause);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', autoPause);
    };
  }, [inGame, runResult, upgradeChoices, bossIntro, storyScene, showTutorial]);

  // Mount Phaser once
  useEffect(() => {
    if (!phaserContainerRef.current || phaserGameRef.current) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: phaserContainerRef.current,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#1b140e',
      render: {
        antialias: true,
        pixelArt: false,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        zoom: 1,
      },
      physics: {
        default: 'arcade',
        arcade: { debug: false },
      },
      scene: [BootScene, MenuCabinScene, GameScene],
    };
    void dpr;

    phaserGameRef.current = new Phaser.Game(config);

    return () => {
      phaserGameRef.current?.destroy(true);
      phaserGameRef.current = null;
    };
  }, []);

  const handleLaunchFromMap = (mapId: string, difficulty: DifficultyId) => {
    launchRunWithStory({ mapId, mode: 'story', difficulty });
  };

  const handleChallengeBoss = (mapId: string, bossId: string, difficulty: DifficultyId) => {
    launchRunDirect({
      mapId,
      mode: 'story',
      difficulty,
      bossOnly: true,
      replayBossId: bossId,
    });
  };

  const handleSelectGameMode = (mode: GameModeId) => {
    const save = SaveManager.get();
    const nextCampaign = CAMPAIGN_MAPS.find(
      (m) => save.unlockedMaps.includes(m.id) && !save.completedMaps.includes(m.id)
    );
    const mapId = nextCampaign?.id || CAMPAIGN_MAPS[0]?.id || 'backyard_boxing';
    launchRunWithStory({ mapId, mode, difficulty: save.selectedDifficulty });
  };

  const handleMenuAction = useCallback((action: MenuSceneryAction) => {
    GameBridge.onMenuAction(action);
  }, []);

  const progression = CAMPAIGN_MAPS.some(m => m.id === runResult?.mapId)
    ? CAMPAIGN_MAPS : CLASSIC_MAPS.filter(m => m.id !== 'peaceful_pond');
  const nextLevel = runResult?.victory && runResult.mode === 'story' && !lastRunCfg.practiceMode && !lastRunCfg.bossOnly
    ? progression.find((m, i) => i > 0 && progression[i - 1].id === runResult.mapId)
    : undefined;

  const activeGameplay = inGame && !activeOverlay && !runResult && !upgradeChoices && !bossIntro && !storyScene && !showTutorial;

  return (
    <div
      className={`relative h-[100dvh] w-screen overflow-hidden bg-[#1b140e] ${
        activeGameplay ? 'gameplay-touch-lock' : ''
      }`}
      onPointerDown={() => SoundEngine.unlock()}
      onContextMenu={(e) => {
        if (inGame) e.preventDefault();
      }}
    >
      {/* Phaser 3 Canvas Viewport */}
      <div ref={phaserContainerRef} className="h-full w-full" />

      {/* Comic Loading Screen */}
      {!bootDone && <ComicLoadingScreen progress={bootProgress} />}

      {/* Mobile / Compact Main Menu Overlay */}
      {bootDone && !inGame && !activeOverlay && !storyScene && !showTutorial && isCompactViewport && (
        <MobileMainMenu onAction={handleMenuAction} />
      )}

      {/* Desktop Main Menu Quick Corner Helper Bar */}
      {bootDone && !inGame && !activeOverlay && !storyScene && !showTutorial && !isCompactViewport && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 -translate-x-1/2">
          <div className="paper-bg ink-box-sm rounded-xl px-4 py-1.5 font-body text-xs font-bold text-[#1a1109]">
            Click any cabin prop to explore · Bread: {SaveManager.get().bread} · Coins: {SaveManager.get().coins}
          </div>
        </div>
      )}

      {/* Subtle creator credit on the home screen */}
      {bootDone && !inGame && !activeOverlay && !storyScene && !showTutorial && (
        <div className="pointer-events-none fixed right-3 z-30 rounded bg-black/60 px-2 py-1 font-body text-[11px] font-semibold text-white/90" style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)' }}>
          Created By A.M
        </div>
      )}

      {/* Active Gameplay HUD */}
      {inGame && hud && !runResult && (
        <GameHUD
          hud={hud}
          showMinimapFull={showMinimapFull}
          onToggleMinimapFull={() => setShowMinimapFull((v) => !v)}
          onOpenPause={() => {
            GameBridge.setPausedInPhaser(true);
            setActiveOverlay('pause');
          }}
        />
      )}

      {/* Chaos Random Event Comic Banner */}
      {eventBanner && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-40 -translate-x-1/2">
          <div className="ink-box animate-comic-pop -rotate-1 rounded-xl bg-[#facc15] px-6 py-2.5 text-center text-[#1a1109]">
            <div className="font-comic text-2xl text-[#dc2626]">{eventBanner.title}</div>
            <div className="text-xs font-bold">{eventBanner.subtitle}</div>
          </div>
        </div>
      )}

      {/* Non-blocking Auto-Pick Upgrade Toast */}
      {upgradeToast && inGame && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-40 -translate-x-1/2 px-3">
          <div className="ink-box-sm animate-comic-pop flex items-center gap-2 rounded-xl bg-[#dcfce7] px-4 py-2 text-[#14532d] shadow-xl">
            <span className="rounded bg-[#22c55e] px-1.5 py-0.5 font-comic text-[10px] text-[#1a1109]">
              AUTO UPGRADE
            </span>
            <span className="font-comic text-sm sm:text-base">{upgradeToast.name}</span>
            <span className="hidden sm:inline font-body text-xs font-bold text-[#166534]">
              — {upgradeToast.reason}
            </span>
          </div>
        </div>
      )}

      {/* Achievement Unlocked Toast */}
      {achievementToast && (
        <div className="pointer-events-none fixed bottom-6 right-6 z-50">
          <div className="ink-box animate-comic-pop rounded-xl bg-[#22c55e] px-5 py-3 font-comic text-lg text-[#1a1109]">
            {achievementToast}
          </div>
        </div>
      )}

      {/* Offline Status Pill */}
      <OfflineIndicator />

      {/* Modals */}
      {activeOverlay === 'world_map' && (
        <WorldMapModal
          onClose={() => setActiveOverlay(null)}
          onLaunchMap={handleLaunchFromMap}
          onReplayBoss={handleChallengeBoss}
        />
      )}

      {activeOverlay === 'boss_gallery' && (
        <BossGalleryModal
          onClose={() => setActiveOverlay(null)}
          onChallengeBoss={handleChallengeBoss}
        />
      )}

      {activeOverlay === 'hq' && (
        <HeadquartersModal
          initialTab={hqInitialTab}
          onClose={() => setActiveOverlay(null)}
          onStartPractice={() =>
            launchRunDirect({
              mapId: 'peaceful_pond',
              mode: 'story',
              difficulty: 'casual_duck',
              practiceMode: true,
            })
          }
          onPlayStory={() => setActiveOverlay('world_map')}
          onOpenBossGallery={() => setActiveOverlay('boss_gallery')}
        />
      )}

      {activeOverlay === 'modes' && (
        <GameModesModal
          onClose={() => setActiveOverlay(null)}
          onSelectMode={handleSelectGameMode}
        />
      )}

      {activeOverlay === 'settings' && (
        <SettingsModal
          onClose={() => {
            if (inGame) setActiveOverlay('pause');
            else setActiveOverlay(null);
          }}
          onReplayTutorial={() => {
            setActiveOverlay(null);
            if (inGame) GameBridge.setPausedInPhaser(true);
            setShowTutorial(true);
          }}
        />
      )}

      {activeOverlay === 'pause' && (
        <PauseModal
          onResume={() => {
            setActiveOverlay(null);
            GameBridge.setPausedInPhaser(false);
          }}
          onRestart={() => launchRunDirect(lastRunCfg)}
          onOpenSettings={() => setActiveOverlay('settings')}
          onQuitToHq={returnToCabin}
        />
      )}

      {activeOverlay === 'casino' && (
        <SecretCasinoModal
          onClose={() => {
            setActiveOverlay(null);
            GameBridge.setPausedInPhaser(false);
          }}
        />
      )}

      {activeOverlay === 'merchant' && (
        <MerchantModal
          onPick={(kind) => {
            setActiveOverlay(null);
            GameBridge.grantMerchantHealOrBuff(kind);
          }}
        />
      )}

      {upgradeChoices && hud && (
        <UpgradeModal
          choices={upgradeChoices}
          level={hud.level}
          onSelect={(upg) => {
            setUpgradeChoices(null);
            GameBridge.applyUpgradeInPhaser(upg);
          }}
        />
      )}

      {bossIntro && (
        <BossIntroOverlay
          bossId={bossIntro.bossId}
          onContinue={() => {
            const cb = bossIntro.onDone;
            setBossIntro(null);
            cb();
          }}
        />
      )}

      {storyScene && (
        <StoryCutsceneModal
          scene={storyScene.scene}
          onComplete={storyScene.after}
        />
      )}

      {showTutorial && (
        <TouchTutorialOverlay
          onComplete={() => {
            setShowTutorial(false);
            if (inGame) GameBridge.setPausedInPhaser(false);
          }}
        />
      )}

      {runResult && (
        <EndScreenModal
          result={runResult}
          onRetry={() => launchRunDirect(lastRunCfg)}
          onNextLevel={nextLevel ? () => {
            const save = SaveManager.get();
            if (!save.unlockedMaps.includes(nextLevel.id)) { save.unlockedMaps.push(nextLevel.id); SaveManager.save(); }
            GameBridge.resetMobileInput();
            setRunResult(null);
            setHud(null);
            launchRunWithStory({ mapId: nextLevel.id, mode: 'story', difficulty: lastRunCfg.difficulty });
          } : undefined}
          onReturnToCabin={returnToCabin}
        />
      )}
    </div>
  );
}
