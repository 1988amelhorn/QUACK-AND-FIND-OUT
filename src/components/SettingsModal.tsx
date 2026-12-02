import React, { useState } from 'react';
import { HelpCircle, Maximize, RotateCcw, Smartphone, Volume2, X } from 'lucide-react';
import { SoundEngine } from '../game/audio/SoundEngine';
import { SaveManager } from '../game/save/SaveManager';
import { ControlMode, GraphicsQuality } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  onClose: () => void;
  onReplayTutorial?: () => void;
}

const CONTROL_MODE_INFO: Record<ControlMode, { label: string; desc: string }> = {
  casual: {
    label: 'CASUAL',
    desc: 'Auto-aims & auto-fires at the nearest predator. Move & dodge with ease!',
  },
  hybrid: {
    label: 'HYBRID',
    desc: 'Auto-aims nearby targets, or push right stick to override aim & fire manually.',
  },
  advanced: {
    label: 'ADVANCED',
    desc: 'Full manual twin-stick shooter: left thumb moves, right thumb aims & fires.',
  },
};

export const SettingsModal: React.FC<Props> = ({ onClose, onReplayTutorial }) => {
  const save = SaveManager.get();
  const [musicVol, setMusicVol] = useState(save.settings.musicVolume);
  const [sfxVol, setSfxVol] = useState(save.settings.sfxVolume);
  const [shake, setShake] = useState(save.settings.screenShake);
  const [quality, setQuality] = useState<GraphicsQuality>(save.settings.graphicsQuality);
  const [autoQuality, setAutoQuality] = useState(save.settings.autoQuality);
  const [autoAim, setAutoAim] = useState(save.settings.autoAim);
  const [mobileCtrl, setMobileCtrl] = useState(save.settings.mobileControls);

  const [controlMode, setControlMode] = useState<ControlMode>(save.settings.controlMode);
  const [floatingJoystick, setFloatingJoystick] = useState(save.settings.floatingJoystick);
  const [joystickSize, setJoystickSize] = useState(save.settings.joystickSize);
  const [buttonSize, setButtonSize] = useState(save.settings.buttonSize);
  const [joystickSensitivity, setJoystickSensitivity] = useState(save.settings.joystickSensitivity);
  const [aimAssist, setAimAssist] = useState(save.settings.aimAssist);
  const [vibration, setVibration] = useState(save.settings.vibration);
  const [leftHanded, setLeftHanded] = useState(save.settings.leftHanded);
  const [minimalHud, setMinimalHud] = useState(save.settings.minimalHud);
  const [reduceEffects, setReduceEffects] = useState(save.settings.reduceEffects);
  const [manualUpgrades, setManualUpgrades] = useState(save.settings.manualUpgrades);
  const [showUpgradeToasts, setShowUpgradeToasts] = useState(save.settings.showUpgradeToasts);
  const [hudOpacity, setHudOpacity] = useState(save.settings.hudOpacity ?? 0.9);
  const [hudScale, setHudScale] = useState(save.settings.hudScale ?? 0.92);
  const [touchOffsetY, setTouchOffsetY] = useState(save.settings.touchOffsetY ?? 0);

  const [confirmReset, setConfirmReset] = useState(false);

  const syncAllAndSave = () => {
    save.settings.musicVolume = musicVol;
    save.settings.sfxVolume = sfxVol;
    save.settings.screenShake = shake;
    save.settings.graphicsQuality = quality;
    save.settings.autoQuality = autoQuality;
    save.settings.autoAim = autoAim;
    save.settings.mobileControls = mobileCtrl;
    save.settings.controlMode = controlMode;
    save.settings.floatingJoystick = floatingJoystick;
    save.settings.joystickSize = joystickSize;
    save.settings.buttonSize = buttonSize;
    save.settings.joystickSensitivity = joystickSensitivity;
    save.settings.aimAssist = aimAssist;
    save.settings.vibration = vibration;
    save.settings.leftHanded = leftHanded;
    save.settings.minimalHud = minimalHud;
    save.settings.reduceEffects = reduceEffects;
    save.settings.manualUpgrades = manualUpgrades;
    save.settings.showUpgradeToasts = showUpgradeToasts;
    save.settings.hudOpacity = hudOpacity;
    save.settings.hudScale = hudScale;
    save.settings.touchOffsetY = touchOffsetY;
    SaveManager.save();
    SoundEngine.syncVolumes();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl text-[#1a1109]">
        {/* Header */}
        <div className="wood-bg flex shrink-0 items-center justify-between border-b-3 border-[#1a1109] px-3 py-2.5 text-[#fef3c7] sm:px-5 sm:py-3">
          <h2 className="truncate font-comic text-xl sm:text-3xl comic-stroke-sm">
            MECHANICAL CONTROL PANEL
          </h2>
          <button
            onClick={() => {
              syncAllAndSave();
              onClose();
            }}
            className="ink-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#dc2626] text-white"
            aria-label="Close Settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="modal-scroll-y comic-scroll min-h-0 flex-1 space-y-4 p-3 sm:p-5 font-body text-xs sm:text-sm font-bold">
          {/* Touchscreen Control Mode */}
          <div className="ink-box-sm rounded-xl bg-[#fef3c7] p-3">
            <div className="flex items-center gap-1.5 font-comic text-base text-[#b45309]">
              <Smartphone className="h-4 w-4" /> TOUCH CONTROL MODE
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(['casual', 'hybrid', 'advanced'] as ControlMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    SoundEngine.playUiClick();
                    setControlMode(m);
                    save.settings.controlMode = m;
                    SaveManager.save();
                  }}
                  className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs sm:text-sm ${
                    controlMode === m ? 'bg-[#ff7e1a] text-[#1a1109]' : 'bg-[#fff7ed] text-[#452710]'
                  }`}
                >
                  {CONTROL_MODE_INFO[m].label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] font-semibold text-[#452710]">
              {CONTROL_MODE_INFO[controlMode].desc}
            </p>
          </div>

          {/* Mobile Joystick & Ergonomics */}
          <div className="ink-box-sm space-y-3 rounded-xl bg-[#fff7ed] p-3">
            <div className="font-comic text-base text-[#1d4ed8]">TOUCHSCREEN &amp; HUD TUNING</div>

            <div>
              <div className="flex justify-between">
                <span>Aim Assistance Cone</span>
                <span className="font-num">{Math.round(aimAssist * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={aimAssist}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setAimAssist(v);
                  save.settings.aimAssist = v;
                  SaveManager.save();
                }}
                className="mt-1 w-full accent-[#2563eb]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span>Stick Size</span>
                  <span className="font-num">{Math.round(joystickSize * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={joystickSize}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setJoystickSize(v);
                    save.settings.joystickSize = v;
                    SaveManager.save();
                  }}
                  className="mt-1 w-full accent-[#ff7e1a]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span>Button Size</span>
                  <span className="font-num">{Math.round(buttonSize * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={buttonSize}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setButtonSize(v);
                    save.settings.buttonSize = v;
                    SaveManager.save();
                  }}
                  className="mt-1 w-full accent-[#ff7e1a]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span>Sensitivity</span>
                  <span className="font-num">{Math.round(joystickSensitivity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={joystickSensitivity}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setJoystickSensitivity(v);
                    save.settings.joystickSensitivity = v;
                    SaveManager.save();
                  }}
                  className="mt-1 w-full accent-[#ff7e1a]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => {
                  const next = !floatingJoystick;
                  setFloatingJoystick(next);
                  save.settings.floatingJoystick = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs ${
                  floatingJoystick ? 'bg-[#86efac]' : 'bg-[#e5e7eb]'
                }`}
              >
                FLOATING STICK: {floatingJoystick ? 'ON' : 'FIXED'}
              </button>

              <button
                onClick={() => {
                  const next = !leftHanded;
                  setLeftHanded(next);
                  save.settings.leftHanded = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs ${
                  leftHanded ? 'bg-[#bae6fd]' : 'bg-[#e5e7eb]'
                }`}
              >
                LEFT-HANDED: {leftHanded ? 'ON' : 'OFF'}
              </button>

              <button
                onClick={() => {
                  const next = !vibration;
                  setVibration(next);
                  save.settings.vibration = next;
                  SaveManager.save();
                  if (next && typeof navigator.vibrate === 'function') {
                    navigator.vibrate(25);
                  }
                }}
                className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs ${
                  vibration ? 'bg-[#fde047]' : 'bg-[#e5e7eb]'
                }`}
              >
                HAPTICS: {vibration ? 'ON' : 'OFF'}
              </button>

              <button
                onClick={() => {
                  const next = !minimalHud;
                  setMinimalHud(next);
                  save.settings.minimalHud = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs ${
                  minimalHud ? 'bg-[#d8b4fe]' : 'bg-[#e5e7eb]'
                }`}
              >
                MINIMAL HUD: {minimalHud ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span>HUD Opacity</span>
                  <span className="font-num">{Math.round(hudOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={hudOpacity}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setHudOpacity(v);
                    save.settings.hudOpacity = v;
                    SaveManager.save();
                  }}
                  className="mt-1 w-full accent-[#2563eb]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span>HUD Scale</span>
                  <span className="font-num">{Math.round(hudScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.05}
                  value={hudScale}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setHudScale(v);
                    save.settings.hudScale = v;
                    SaveManager.save();
                  }}
                  className="mt-1 w-full accent-[#2563eb]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span>Touch Offset Y</span>
                  <span className="font-num">{touchOffsetY}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={4}
                  value={touchOffsetY}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setTouchOffsetY(v);
                    save.settings.touchOffsetY = v;
                    SaveManager.save();
                  }}
                  className="mt-1 w-full accent-[#2563eb]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span>Touchscreen Joysticks</span>
              <div className="flex gap-1.5">
                {(['auto', 'on', 'off'] as const).map((mc) => (
                  <button
                    key={mc}
                    onClick={() => {
                      setMobileCtrl(mc);
                      save.settings.mobileControls = mc;
                      SaveManager.save();
                    }}
                    className={`ink-btn min-h-[36px] rounded-lg px-3 py-1 font-comic text-xs uppercase ${
                      mobileCtrl === mc ? 'bg-[#38bdf8]' : 'bg-[#e5e7eb]'
                    }`}
                  >
                    {mc}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Upgrade Selection & PWA App */}
          <div className="ink-box-sm space-y-2.5 rounded-xl bg-[#fef3c7] p-3">
            <div className="font-comic text-base text-[#15803d]">UPGRADES &amp; INSTALLABLE APP</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                onClick={() => {
                  const next = !manualUpgrades;
                  setManualUpgrades(next);
                  save.settings.manualUpgrades = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs ${
                  !manualUpgrades ? 'bg-[#86efac]' : 'bg-[#fde047]'
                }`}
              >
                UPGRADES: {manualUpgrades ? 'MANUAL CHOICE' : 'AUTOMATIC (FAST)'}
              </button>

              <button
                onClick={() => {
                  const next = !showUpgradeToasts;
                  setShowUpgradeToasts(next);
                  save.settings.showUpgradeToasts = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[42px] rounded-lg px-2 py-1.5 font-comic text-xs ${
                  showUpgradeToasts ? 'bg-[#bae6fd]' : 'bg-[#e5e7eb]'
                }`}
              >
                UPGRADE TOASTS: {showUpgradeToasts ? 'ON' : 'OFF'}
              </button>
            </div>
            <p className="text-[11px] font-semibold text-[#452710]">
              Automatic picks the highest-value upgrade (prioritizing healing when HP is low) without interrupting combat.
            </p>
            <PWAInstallButton />
          </div>

          {/* Audio & Desktop Options */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between">
                <span className="flex items-center gap-1.5"><Volume2 className="h-4 w-4" /> Music Volume</span>
                <span className="font-num">{Math.round(musicVol * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={musicVol}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setMusicVol(v);
                  save.settings.musicVolume = v;
                  SoundEngine.syncVolumes();
                  SaveManager.save();
                }}
                className="mt-1 w-full accent-[#ff7e1a]"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <span className="flex items-center gap-1.5"><Volume2 className="h-4 w-4" /> Sound Effects Volume</span>
                <span className="font-num">{Math.round(sfxVol * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={sfxVol}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setSfxVol(v);
                  save.settings.sfxVolume = v;
                  SoundEngine.syncVolumes();
                  SaveManager.save();
                }}
                className="mt-1 w-full accent-[#ff7e1a]"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <span>Screen Shake Intensity</span>
                <span className="font-num">{Math.round(shake * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.1}
                value={shake}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setShake(v);
                  save.settings.screenShake = v;
                  SaveManager.save();
                }}
                className="mt-1 w-full accent-[#dc2626]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Graphics Quality</span>
              <div className="flex flex-wrap gap-1.5">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => {
                      setQuality(q);
                      save.settings.graphicsQuality = q;
                      SaveManager.save();
                    }}
                    className={`ink-btn min-h-[36px] rounded-lg px-2.5 py-1 font-comic text-xs uppercase ${
                      quality === q ? 'bg-[#facc15]' : 'bg-[#e5e7eb]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
                <button
                  onClick={() => {
                    const next = !autoQuality;
                    setAutoQuality(next);
                    save.settings.autoQuality = next;
                    SaveManager.save();
                  }}
                  className={`ink-btn min-h-[36px] rounded-lg px-2.5 py-1 font-comic text-xs ${
                    autoQuality ? 'bg-[#22c55e]' : 'bg-[#e5e7eb]'
                  }`}
                >
                  AUTO FPS: {autoQuality ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span>Auto-Aim Assist</span>
              <button
                onClick={() => {
                  const next = !autoAim;
                  setAutoAim(next);
                  save.settings.autoAim = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[36px] rounded-lg px-4 py-1 font-comic text-xs ${autoAim ? 'bg-[#22c55e]' : 'bg-[#e5e7eb]'}`}
              >
                {autoAim ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span>Reduce Visual Effects (Battery Saver)</span>
              <button
                onClick={() => {
                  const next = !reduceEffects;
                  setReduceEffects(next);
                  save.settings.reduceEffects = next;
                  SaveManager.save();
                }}
                className={`ink-btn min-h-[36px] rounded-lg px-4 py-1 font-comic text-xs ${reduceEffects ? 'bg-[#fde047]' : 'bg-[#e5e7eb]'}`}
              >
                {reduceEffects ? 'REDUCED' : 'FULL FX'}
              </button>
            </div>
          </div>

          {/* Bottom Utility Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#1a1109] pt-3">
            <button
              onClick={toggleFullscreen}
              className="ink-btn flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#38bdf8] px-3 py-2 font-comic text-xs sm:text-sm"
            >
              <Maximize className="h-4 w-4" /> FULLSCREEN
            </button>

            {onReplayTutorial && (
              <button
                onClick={() => {
                  syncAllAndSave();
                  onReplayTutorial();
                }}
                className="ink-btn flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#fde047] px-3 py-2 font-comic text-xs sm:text-sm"
              >
                <HelpCircle className="h-4 w-4" /> TUTORIAL
              </button>
            )}

            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="ink-btn flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#fca5a5] px-3 py-2 font-comic text-xs sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" /> RESET SAVE
              </button>
            ) : (
              <button
                onClick={() => {
                  SaveManager.reset();
                  setConfirmReset(false);
                  onClose();
                }}
                className="ink-btn min-h-[42px] rounded-xl bg-[#dc2626] px-3 py-2 font-comic text-xs sm:text-sm text-white"
              >
                CONFIRM WIPE!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
