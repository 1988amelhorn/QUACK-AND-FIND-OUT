import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Heart,
  Lock,
  Pause,
  RotateCw,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameBridge } from '../game/GameBridge';
import { SaveManager } from '../game/save/SaveManager';
import { SoundEngine } from '../game/audio/SoundEngine';
import { HudSlotWeapon, HudSnapshot } from '../game/types';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  hud: HudSnapshot;
  showMinimapFull: boolean;
  onToggleMinimapFull: () => void;
  onOpenPause: () => void;
}

function getWeaponIconPath(slot: HudSlotWeapon): string {
  if (slot.id === 'pond_punisher' || slot.fireType === 'shotgun') return '/assets/weapons/shotgun.png';
  if (slot.id === 'pond_pistol' || slot.fireType === 'bullet') return '/assets/weapons/pistol.png';
  if (slot.fireType === 'grenade' || slot.fireType === 'bouncing' || slot.fireType === 'explosive') {
    return '/assets/weapons/grenade.png';
  }
  return '/assets/weapons/blaster.png';
}

function renderWeaponGlyph(slot: HudSlotWeapon) {
  return (
    <img
      src={getWeaponIconPath(slot)}
      alt={slot.name}
      draggable={false}
      className="h-7 w-10 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] pointer-events-none"
    />
  );
}

export const GameHUD: React.FC<Props> = ({ hud, onOpenPause }) => {
  const settings = SaveManager.get().settings;
  const [muted, setMuted] = useState(settings.musicVolume === 0 && settings.sfxVolume === 0);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [compactScreen, setCompactScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 900 || window.innerHeight < 520 : false
  );

  // Track active pointer IDs for simultaneous multi-touch (move + jump + fire!)
  const [leftHeld, setLeftHeld] = useState(false);
  const [rightHeld, setRightHeld] = useState(false);
  const [jumpHeld, setJumpHeld] = useState(false);
  const [fireHeld, setFireHeld] = useState(false);

  const leftPtrRef = useRef<number | null>(null);
  const rightPtrRef = useRef<number | null>(null);
  const jumpPtrRef = useRef<number | null>(null);
  const firePtrRef = useRef<number | null>(null);

  useEffect(() => {
    const syncDevice = () => {
      const s = SaveManager.get().settings;
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setCompactScreen(window.innerWidth < 900 || window.innerHeight < 520);
      setIsTouchDevice(s.mobileControls === 'on' || (s.mobileControls === 'auto' && hasTouch));
    };
    syncDevice();
    window.addEventListener('resize', syncDevice);
    return () => {
      window.removeEventListener('resize', syncDevice);
      GameBridge.resetMobileInput();
    };
  }, []);

  const toggleMute = () => {
    const s = SaveManager.get().settings;
    if (!muted) {
      s.musicVolume = 0;
      s.sfxVolume = 0;
      setMuted(true);
    } else {
      s.musicVolume = 0.55;
      s.sfxVolume = 0.75;
      setMuted(false);
    }
    SoundEngine.syncVolumes();
    SaveManager.save();
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const btnScale = settings.buttonSize;
  const moveSize = Math.round((compactScreen ? 56 : 66) * btnScale);
  const fireSize = Math.round((compactScreen ? 68 : 78) * btnScale);
  const jumpSize = Math.round((compactScreen ? 56 : 64) * btnScale);
  const specialSize = Math.round((compactScreen ? 46 : 54) * btnScale);
  const leftHanded = settings.leftHanded;

  const setLeft = (down: boolean) => {
    GameBridge.mobileInput.left = down;
    setLeftHeld(down);
  };
  const setRight = (down: boolean) => {
    GameBridge.mobileInput.right = down;
    setRightHeld(down);
  };

  return (
    <div className="safe-area-pad pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3.5 select-none">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Duck Portrait + Hearts + Green Health Bar + Ammo Count */}
        <div className="pointer-events-auto flex items-start gap-2">
          <div className="relative shrink-0 rounded-full border-3 border-[#140d07] bg-[#1e293b] p-0.5 shadow-md">
            <CartoonPortrait kind="quack_norris" size={compactScreen ? 46 : 58} />
            <span className="absolute -bottom-1 -right-1 rounded-md border-2 border-[#140d07] bg-[#facc15] px-1 font-num text-[10px] font-black text-[#140d07]">
              L{hud.level}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            {/* Hearts + Shield */}
            <div className="flex items-center gap-1">
              {Array.from({ length: hud.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 sm:h-5 sm:w-5 drop-shadow ${
                    i < hud.lives ? 'fill-[#ef4444] text-[#140d07]' : 'fill-[#3f3f46] text-[#140d07]'
                  }`}
                />
              ))}
              {hud.armor > 0 && (
                <span className="ml-1 inline-flex items-center gap-0.5 rounded border-2 border-[#140d07] bg-[#bae6fd] px-1.5 py-0.5 font-num text-[10px] font-bold text-[#140d07]">
                  <Shield className="h-3 w-3 text-[#1d4ed8]" /> {hud.armor}
                </span>
              )}
              {hud.speedBoostActive && (
                <span className="rounded border border-[#140d07] bg-[#38bdf8] px-1 font-comic text-[9px] text-[#140d07]">
                  SPEED
                </span>
              )}
              {hud.invincibleActive && (
                <span className="rounded border border-[#140d07] bg-[#fde047] px-1 font-comic text-[9px] text-[#140d07]">
                  STAR
                </span>
              )}
            </div>

            {/* Vivid Lime Health Bar */}
            <div className="h-3.5 sm:h-4 w-32 sm:w-44 overflow-hidden rounded-full border-2 border-[#140d07] bg-[#291a0d] shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-[#65a30d] via-[#84cc16] to-[#bef264] transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Brass Bullets + Ammo / Reserve */}
            <div className="flex items-center gap-1.5">
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.triggerReloadInPhaser();
                }}
                className="flex items-center gap-1.5 rounded-lg border-2 border-[#140d07] bg-[#1c140e]/85 px-2 py-0.5 text-white shadow"
                title="Reload (R)"
              >
                <span className="inline-flex gap-0.5">
                  {[0, 1, 2].map((b) => (
                    <span
                      key={b}
                      className="inline-block h-3 w-1.5 rounded-t-sm border border-[#140d07] bg-[#facc15]"
                    />
                  ))}
                </span>
                <span className="font-num text-xs sm:text-sm font-black tabular-nums">
                  {hud.reloading
                    ? `RLD ${Math.round(hud.reloadProgress * 100)}%`
                    : `${hud.ammo} / ${hud.reserveAmmo}`}
                </span>
                <RotateCw className="h-3 w-3 text-[#facc15]" />
              </button>
              <span className="hidden sm:inline font-comic text-xs text-[#fef3c7] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
                {hud.weaponName}
              </span>
            </div>
          </div>
        </div>

        {/* TOP-CENTER: Nailed Wooden Level Sign & Boss Wanted Bar */}
        <div className="hidden sm:flex flex-col items-center gap-1.5">
          <div className="wood-bg ink-box rounded-lg px-4 sm:px-5 py-1 text-center text-[#fef3c7]">
            <div className="font-comic text-sm sm:text-base lg:text-lg tracking-wide leading-tight whitespace-nowrap">
              {hud.levelBanner}
            </div>
            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1a1109]/60">
              <div
                className="h-full bg-[#facc15] transition-all duration-150"
                style={{ width: `${Math.round(hud.distanceProgress * 100)}%` }}
              />
            </div>
          </div>

          {hud.boss && (
            <div className="paper-bg ink-box animate-comic-pop flex w-[320px] sm:w-[360px] items-center gap-3 rounded-xl px-3 py-1.5 text-left text-[#140d07]">
              <CartoonPortrait kind={hud.boss.style || 'the_legend'} size={44} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-comic text-base text-[#dc2626] leading-tight">
                  WANTED: {hud.boss.name}
                </div>
                <div className="mt-1 h-3 w-full overflow-hidden rounded border-2 border-[#140d07] bg-[#291a0d]">
                  <div
                    className="h-full bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#facc15]"
                    style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.activeEventTitle && (
            <div className="ink-box-sm rounded-lg bg-[#facc15] px-3 py-0.5 font-comic text-sm text-[#140d07]">
              {hud.activeEventTitle} ({hud.activeEventTimer}s)
            </div>
          )}

          {hud.quipText && (
            <div className="ink-box-sm animate-comic-pop rounded-xl bg-white px-3.5 py-1 font-comic text-sm text-[#140d07]">
              "{hud.quipText}"
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Illustrated Golden Egg x N + Timer + Audio/Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#140d07] bg-[#1c140e]/85 px-2.5 py-1 text-white shadow">
            <img
              src="/assets/terrain/golden_egg.png"
              alt="Golden Egg"
              className="h-5 w-4 object-contain drop-shadow"
            />
            <span className="font-comic text-base sm:text-xl tabular-nums text-[#fef08a]">
              x {hud.goldenEggs}
            </span>
          </div>

          <div className="hidden sm:flex rounded-xl border-2 border-[#140d07] bg-[#1c140e]/80 px-2.5 py-1 font-num text-xs font-bold tabular-nums text-[#fef3c7]">
            {Math.floor(hud.elapsedSec / 60)}:{String(hud.elapsedSec % 60).padStart(2, '0')}
          </div>

          <button
            onClick={toggleMute}
            className="ink-btn flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[#f5e6c4] text-[#140d07]"
            aria-label="Toggle Sound"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            onClick={onOpenPause}
            className="ink-btn flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[#e5e7eb] text-[#140d07]"
            aria-label="Settings and Pause"
          >
            {compactScreen ? <Pause className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* MOBILE COMPACT BOSS BAR (small viewports) */}
      <div className="mx-auto flex flex-col items-center gap-1 sm:hidden">
        {hud.boss && (
          <div className="paper-bg ink-box-sm flex w-[270px] items-center gap-2 rounded-lg px-2 py-1 text-left text-[#140d07]">
            <CartoonPortrait kind={hud.boss.style || 'the_legend'} size={32} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-comic text-xs text-[#dc2626]">{hud.boss.name}</div>
              <div className="mt-0.5 h-2.5 w-full overflow-hidden rounded border border-[#140d07] bg-[#291a0d]">
                <div
                  className="h-full bg-gradient-to-r from-[#dc2626] to-[#facc15]"
                  style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INTERACT PROMPT (Rescue Duckling) */}
      {hud.nearbyPrompt && (
        <div className="pointer-events-auto mx-auto">
          <button
            onClick={() => GameBridge.triggerInteractInPhaser()}
            className="ink-btn min-h-[44px] rounded-xl bg-[#facc15] px-4 py-2 font-comic text-base sm:text-xl text-[#140d07]"
          >
            {hud.nearbyPrompt}
          </button>
        </div>
      )}

      {/* BOTTOM CONTROLS & COMPACT 5-SLOT METALLIC WEAPON BELT */}
      <div className={`flex items-end justify-between gap-2 ${isTouchDevice && leftHanded ? 'flex-row-reverse' : ''}`}>
        {/* BOTTOM-LEFT: Clean Semi-Transparent Left/Right OR Desktop Ability Info */}
        {isTouchDevice ? (
          <div className="pointer-events-auto flex items-center gap-2 touch-none select-none">
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                leftPtrRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore
                }
                setLeft(true);
              }}
              onPointerUp={(e) => {
                if (leftPtrRef.current === e.pointerId) {
                  leftPtrRef.current = null;
                  setLeft(false);
                }
              }}
              onPointerCancel={() => {
                leftPtrRef.current = null;
                setLeft(false);
              }}
              style={{ width: moveSize, height: moveSize }}
              className={`flex items-center justify-center rounded-full border-3 border-white/85 text-white shadow-lg transition-transform ${
                leftHeld ? 'scale-95 bg-white/40' : 'bg-black/40'
              }`}
              aria-label="Move Left"
            >
              <ArrowLeft className="h-7 w-7 stroke-[3]" />
            </button>

            <button
              onPointerDown={(e) => {
                e.preventDefault();
                rightPtrRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore
                }
                setRight(true);
              }}
              onPointerUp={(e) => {
                if (rightPtrRef.current === e.pointerId) {
                  rightPtrRef.current = null;
                  setRight(false);
                }
              }}
              onPointerCancel={() => {
                rightPtrRef.current = null;
                setRight(false);
              }}
              style={{ width: moveSize, height: moveSize }}
              className={`flex items-center justify-center rounded-full border-3 border-white/85 text-white shadow-lg transition-transform ${
                rightHeld ? 'scale-95 bg-white/40' : 'bg-black/40'
              }`}
              aria-label="Move Right"
            >
              <ArrowRight className="h-7 w-7 stroke-[3]" />
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => GameBridge.triggerAbilityInPhaser()}
              className={`ink-btn relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-xl ${
                hud.abilityReady ? 'bg-[#facc15]' : 'bg-[#6b7280]'
              } text-[#140d07]`}
            >
              {!hud.abilityReady && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/45"
                  style={{ height: `${hud.abilityCooldownRatio * 100}%` }}
                />
              )}
              <Zap className="relative z-10 h-5 w-5" />
              <span className="relative z-10 font-comic text-[10px]">[Q]</span>
            </button>
            <div className="paper-bg ink-box-sm hidden lg:block rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-[#140d07]">
              <div>A/D Move · W/Space Jump (x2)</div>
              <div>S Crouch/Drop · Mouse Aim & Shoot</div>
            </div>
          </div>
        )}

        {/* BOTTOM-CENTER: Compact 5-Slot Metallic Weapon Belt */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 rounded-xl border-3 border-[#140d07] bg-[#1c140e]/85 p-1 sm:p-1.5 shadow-xl">
          {hud.slotWeapons.map((slot, idx) => {
            const active = idx === hud.activeWeaponIdx && slot.unlocked;
            return (
              <button
                key={`${slot.id}-${idx}`}
                disabled={!slot.unlocked}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (slot.unlocked) GameBridge.switchWeaponInPhaser(idx);
                }}
                className={`relative flex h-10 w-11 sm:h-12 sm:w-14 items-center justify-center rounded-lg border-2 transition-transform ${
                  active
                    ? 'scale-105 border-[#facc15] bg-gradient-to-b from-[#52525b] to-[#27272a] shadow-[0_0_10px_rgba(250,204,21,0.75)]'
                    : slot.unlocked
                      ? 'border-[#52525b] bg-gradient-to-b from-[#3f3f46] to-[#18181b] hover:border-[#fef08a]'
                      : 'border-[#3f3f46] bg-[#18181b]/90 opacity-75'
                }`}
                title={slot.unlocked ? slot.name : `Unlock ${slot.name} in Weapons Shed`}
              >
                {slot.unlocked ? (
                  <>
                    {renderWeaponGlyph(slot)}
                    {slot.evolved && (
                      <Sparkles className="absolute top-0.5 right-0.5 h-3 w-3 text-[#facc15]" />
                    )}
                  </>
                ) : (
                  <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-[#9ca3af]" />
                )}
                <span className="absolute bottom-0 left-1 font-num text-[8px] sm:text-[9px] font-bold text-[#fef3c7]/80">
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* BOTTOM-RIGHT: Special Attack + Jump + Fire (or Desktop Alt-Fire) */}
        {isTouchDevice ? (
          <div className="pointer-events-auto flex items-end gap-2 touch-none select-none">
            <div className="flex flex-col items-end gap-1.5">
              {/* 1 Special Attack Button */}
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.triggerAbilityInPhaser();
                }}
                style={{ width: specialSize, height: specialSize }}
                className={`relative flex items-center justify-center overflow-hidden rounded-full border-3 border-white/85 shadow-lg ${
                  hud.abilityReady ? 'bg-[#facc15]/90 text-[#140d07]' : 'bg-black/45 text-white/75'
                }`}
                aria-label="Special Attack"
              >
                {!hud.abilityReady && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/50"
                    style={{ height: `${hud.abilityCooldownRatio * 100}%` }}
                  />
                )}
                <Zap className="relative z-10 h-5 w-5" />
              </button>

              {/* Jump Button */}
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  jumpPtrRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  GameBridge.mobileInput.jumpHeld = true;
                  GameBridge.mobileInput.jumpQueued = true;
                  setJumpHeld(true);
                }}
                onPointerUp={(e) => {
                  if (jumpPtrRef.current === e.pointerId) {
                    jumpPtrRef.current = null;
                    GameBridge.mobileInput.jumpHeld = false;
                    setJumpHeld(false);
                  }
                }}
                onPointerCancel={() => {
                  jumpPtrRef.current = null;
                  GameBridge.mobileInput.jumpHeld = false;
                  setJumpHeld(false);
                }}
                style={{ width: jumpSize, height: jumpSize }}
                className={`flex items-center justify-center rounded-full border-3 border-white/85 text-white shadow-lg transition-transform ${
                  jumpHeld ? 'scale-95 bg-white/40' : 'bg-black/40'
                }`}
                aria-label="Jump"
              >
                <ArrowUp className="h-7 w-7 stroke-[3]" />
              </button>
            </div>

            {/* Large Fire Button */}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                firePtrRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore
                }
                GameBridge.mobileInput.fireHeld = true;
                setFireHeld(true);
              }}
              onPointerUp={(e) => {
                if (firePtrRef.current === e.pointerId) {
                  firePtrRef.current = null;
                  GameBridge.mobileInput.fireHeld = false;
                  setFireHeld(false);
                }
              }}
              onPointerCancel={() => {
                firePtrRef.current = null;
                GameBridge.mobileInput.fireHeld = false;
                setFireHeld(false);
              }}
              style={{ width: fireSize, height: fireSize }}
              className={`flex flex-col items-center justify-center rounded-full border-3 border-white/95 shadow-xl transition-transform ${
                fireHeld ? 'scale-95 bg-[#dc2626]' : 'bg-[#ef4444]/80'
              }`}
              aria-label="Fire"
            >
              <Flame className="h-7 w-7 text-[#fef08a]" />
              <span className="font-comic text-[10px] text-white">FIRE</span>
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => GameBridge.triggerSecondaryInPhaser()}
              className="ink-btn flex h-12 items-center gap-1.5 rounded-xl bg-[#fb7185] px-3 font-comic text-sm text-[#140d07]"
            >
              <Flame className="h-4 w-4" /> ALT-FIRE [RMB]
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
