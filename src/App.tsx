import { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { RotateCw } from 'lucide-react';
import { BossGalleryModal } from './components/BossGalleryModal';
import { BossIntroOverlay } from './components/BossIntroOverlay';
import { ComicLoadingScreen } from './components/ComicLoadingScreen';
import { EndScreenModal } from './components/EndScreenModal';
import { GameHUD } from './components/GameHUD';
import { GameModesModal } from './components/GameModesModal';
import { HeadquartersModal, HqTab } from './components/HeadquartersModal';
import { MobileMainMenu } from './components/MobileMainMenu';
import { PauseModal } from './components/PauseModal';
import { MerchantModal, SecretCasinoModal } from './components/SecretCasinoModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryCutsceneModal } from './components/StoryCutsceneModal';
import { TouchTutorialOverlay } from './components/TouchTutorialOverlay';
import { UpgradeModal } from './components/UpgradeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { ACHIEVEMENTS } from './game/data/achievements';
import { CAMPAIGN_MAPS } from './game/data/maps';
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
    mapId: 'backyard_boxing',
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
  const [showTutorial, setShowTutorial] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 960 || window.innerHeight < 620 : false
  );
  const [isPortraitMobile, setIsPortraitMobile] = useState(
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth && window.innerWidth < 920 : false
  );
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  useEffect(() => {
    const onResize = () => {
      setIsCompactViewport(window.innerWidth < 960 || window.innerHeight < 620);
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 920;
      setIsPortraitMobile(portrait);
      if (!portrait) setPortraitDismissed(false);
      phaserGameRef.current?.scale.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const showRotatePrompt =
    inGame && isPortraitMobile && !portraitDismissed && !activeOverlay && !runResult && !upgradeChoices && !bossIntro && !storyScene;

  useEffect(() => {
    if (!inGame) return;
    if (showRotatePrompt) {
      GameBridge.setPausedInPhaser(true);
    } else if (!activeOverlay && !upgradeChoices && !bossIntro && !storyScene && !showTutorial && !runResult) {
      GameBridge.setPausedInPhaser(false);
    }
  }, [inGame, showRotatePrompt, activeOverlay, upgradeChoices, bossIntro, storyScene, showTutorial, runResult]);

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
      if (res.victory && (res.mapId === 'bread_kingdom' || res.mapId === 'trash_kingdom')) {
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

      {/* Landscape Rotation Prompt for Portrait Phones During Gameplay */}
      {showRotatePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/90 p-6 backdrop-blur-sm">
          <div className="paper-bg ink-box max-w-sm rounded-2xl p-6 text-center text-[#1a1109]">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-3 border-[#140d07] bg-[#facc15] shadow-md">
              <RotateCw className="h-9 w-9 animate-spin text-[#140d07]" style={{ animationDuration: '3.2s' }} />
            </div>
            <h2 className="font-comic text-2xl text-[#dc2626]">ROTATE YOUR PHONE</h2>
            <p className="mt-2 font-body text-sm font-bold text-[#452710]">
              Turn your device sideways to Landscape (16:9) for the full arcade view and corner touch controls!
            </p>
            <button
              onClick={() => setPortraitDismissed(true)}
              className="ink-btn mt-4 min-h-[44px] rounded-xl bg-[#e5e7eb] px-4 py-2 font-comic text-sm text-[#1a1109]"
            >
              PLAY PORTRAIT ANYWAY
            </button>
          </div>
        </div>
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

      {/* Achievement Unlocked Toast */}
      {achievementToast && (
        <div className="pointer-events-none fixed bottom-6 right-6 z-50">
          <div className="ink-box animate-comic-pop rounded-xl bg-[#22c55e] px-5 py-3 font-comic text-lg text-[#1a1109]">
            {achievementToast}
          </div>
        </div>
      )}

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
              difficulty: 'pond_chill',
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
          onReturnToCabin={returnToCabin}
        />
      )}
    </div>
  );
}
