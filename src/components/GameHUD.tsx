import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Heart,
  Maximize,
  Minimize,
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
      className="pointer-events-none h-6 w-8 sm:h-7 sm:w-9 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
    />
  );
}

export const GameHUD: React.FC<Props> = ({ hud, onOpenPause }) => {
  const settings = SaveManager.get().settings;
  const [muted, setMuted] = useState(settings.musicVolume === 0 && settings.sfxVolume === 0);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [compactScreen, setCompactScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 900 || window.innerHeight < 520 : false
  );

  // Track active pointer IDs for simultaneous multi-touch (move + jump + fire)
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
    const releaseControls = () => {
      GameBridge.resetMobileInput();
      leftPtrRef.current = rightPtrRef.current = jumpPtrRef.current = firePtrRef.current = null;
      setLeftHeld(false); setRightHeld(false); setJumpHeld(false); setFireHeld(false);
    };
    const onVisibility = () => { if (document.hidden) releaseControls(); };
    window.addEventListener('blur', releaseControls);
    document.addEventListener('visibilitychange', onVisibility);
    const syncFs = () => { releaseControls(); setIsFullscreen(Boolean(document.fullscreenElement)); };
    syncDevice();
    window.addEventListener('resize', syncDevice);
    document.addEventListener('fullscreenchange', syncFs);
    return () => {
      window.removeEventListener('blur', releaseControls);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', syncDevice);
      document.removeEventListener('fullscreenchange', syncFs);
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

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
        await orientation?.lock?.('landscape').catch(() => {});
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen/orientation lock errors on unsupported browsers
    }
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const btnScale = settings.buttonSize;
  const moveSize = Math.max(44, Math.round((compactScreen ? 56 : 66) * 0.8 * btnScale));
  const fireSize = Math.max(48, Math.round((compactScreen ? 68 : 78) * 0.8 * btnScale));
  const jumpSize = Math.max(44, Math.round((compactScreen ? 56 : 64) * 0.8 * btnScale));
  const specialSize = Math.max(38, Math.round((compactScreen ? 46 : 54) * 0.8 * btnScale));
  const leftHanded = settings.leftHanded;

  const hudOpacity = Math.max(0.4, Math.min(1, settings.hudOpacity ?? 0.9));
  const hudScale = Math.max(0.75, Math.min(1.25, settings.hudScale ?? 0.92));
  const touchOffsetY = Math.max(0, Math.min(80, settings.touchOffsetY ?? 0));

  const activeSlot: HudSlotWeapon = hud.slotWeapons[hud.activeWeaponIdx] || {
    id: hud.weaponId,
    name: hud.weaponName,
    fireType: 'bullet',
    unlocked: true,
    evolved: hud.weaponEvolved,
  };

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
      <div className="flex items-start justify-between gap-2" style={{ opacity: hudOpacity }}>
        {/* TOP-LEFT: Duck Portrait + Hearts + Green Health Bar + Ammo + Compact Weapon Switcher */}
        <div
          className="pointer-events-auto flex items-start gap-2"
          style={{ transform: `scale(${hudScale})`, transformOrigin: 'top left' }}
        >
          <div className="relative shrink-0 rounded-full border-3 border-[#140d07] bg-[#1e293b] p-0.5 shadow-md">
            <CartoonPortrait kind="quack_norris" size={compactScreen ? 32 : 56} />
            <span className="absolute -bottom-1 -right-1 rounded-md border-2 border-[#140d07] bg-[#facc15] px-1 font-num text-[10px] font-black text-[#140d07]">
              L{hud.level}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            {/* Hearts + Shield + Ducklings + Stomp Combo */}
            <div className="flex flex-wrap items-center gap-1">
              {Array.from({ length: hud.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 sm:h-5 sm:w-5 drop-shadow ${
                    i < hud.lives ? 'fill-[#ef4444] text-[#140d07]' : 'fill-[#3f3f46] text-[#140d07]'
                  }`}
                />
              ))}
              {hud.armor > 0 && (
                <span className="ml-0.5 inline-flex items-center gap-0.5 rounded border-2 border-[#140d07] bg-[#bae6fd] px-1.5 py-0.5 font-num text-[10px] font-bold text-[#140d07]">
                  <Shield className="h-3 w-3 text-[#1d4ed8]" /> {hud.armor}
                </span>
              )}
              {hud.stompCombo >= 2 && (
                <span className="rounded border-2 border-[#140d07] bg-[#f97316] px-1.5 py-0.5 font-comic text-[10px] text-white shadow">
                  STOMP x{hud.stompCombo}!
                </span>
              )}
              {hud.ducklingsFollowCount > 0 && (
                <span className="rounded border-2 border-[#140d07] bg-[#fef08a] px-1.5 py-0.5 font-num text-[10px] font-bold text-[#140d07]">
                  🐥 {hud.ducklingsFollowCount}
                </span>
              )}
            </div>

            {/* Vivid Lime Health Bar */}
            <div className="h-3.5 sm:h-4 w-24 sm:w-44 overflow-hidden rounded-full border-2 border-[#140d07] bg-[#291a0d] shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-[#65a30d] via-[#84cc16] to-[#bef264] transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {!isTouchDevice && (            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.triggerReloadInPhaser();
                }}
                className="flex items-center gap-1.5 rounded-lg border-2 border-[#140d07] bg-[#1c140e]/90 px-2 py-0.5 text-white shadow active:scale-95"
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

              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.cycleWeaponInPhaser();
                }}
                className="flex items-center gap-1.5 rounded-lg border-2 border-[#140d07] bg-[#291a0d]/90 px-2 py-0.5 text-[#fef3c7] shadow active:scale-95 hover:border-[#facc15]"
                title="Tap to Switch Weapon (1-5 / Tab)"
              >
                {renderWeaponGlyph(activeSlot)}
                <div className="flex flex-col items-start leading-none">
                  <span className="max-w-[90px] truncate font-comic text-[10px] sm:text-xs text-[#fef08a]">
                    {hud.weaponName}
                  </span>
                  <span className="font-num text-[9px] font-bold text-[#fde68a]/85">
                    {hud.activeWeaponIdx + 1}/{Math.max(1, hud.unlockedWeapons.length)} SWAP
                  </span>
                </div>
                {hud.weaponEvolved && <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#facc15]" />}
              </button>
            </div>

)}
            {/* Active Power-Up Timers */}
            {hud.activePowerUps.length > 0 && !settings.minimalHud && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {hud.activePowerUps.map((p) => (
                  <span
                    key={p.id}
                    style={{ backgroundColor: p.color }}
                    className="rounded-md border-2 border-[#140d07] px-1.5 py-0.5 font-comic text-[10px] text-[#140d07] shadow-sm"
                  >
                    {p.label} {Math.ceil(p.remainingSec)}s
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* TOP-CENTER: Nailed Wooden Level Sign OR Compact Top-Center Boss Health Bar */}
        <div
          className="hidden sm:flex flex-col items-center gap-1"
          style={{ transform: `scale(${hudScale})`, transformOrigin: 'top center' }}
        >
          {!hud.boss && (
            <div className="wood-bg ink-box rounded-lg px-4 py-1 text-center text-[#fef3c7]">
              <div className="font-comic text-sm lg:text-base tracking-wide leading-tight whitespace-nowrap">
                {hud.levelBanner}
              </div>
              {hud.sectionName && !settings.minimalHud && (
                <div className="font-num text-[10px] font-bold text-[#fde68a]/90 tracking-wider uppercase">
                  {hud.sectionName}
                </div>
              )}
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1a1109]/60">
                <div
                  className="h-full bg-[#facc15] transition-all duration-150"
                  style={{ width: `${Math.round(hud.distanceProgress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.boss && (
            <div className="paper-bg ink-box-sm animate-comic-pop flex w-[178px] md:w-[235px] items-center gap-1.5 md:gap-2 rounded-lg px-2 py-0.5 md:px-2.5 md:py-1 text-left text-[#140d07]">
              <CartoonPortrait kind={hud.boss.style || 'the_legend'} size={24} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-comic text-[11px] md:text-xs text-[#dc2626] leading-tight">
                    {hud.boss.name}
                  </span>
                  <span className="shrink-0 font-num text-[9px] font-black text-[#452710]">
                    P{hud.boss.phase}
                  </span>
                </div>
                <div className="mt-0.5 h-2 w-full overflow-hidden rounded border border-[#140d07] bg-[#291a0d]">
                  <div
                    className="h-full bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#facc15] transition-all duration-100"
                    style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.activeEventTitle && !settings.minimalHud && (
            <div className="ink-box-sm rounded-lg bg-[#facc15] px-2.5 py-0.5 font-comic text-xs text-[#140d07]">
              {hud.activeEventTitle} ({hud.activeEventTimer}s)
            </div>
          )}

          {hud.quipText && !settings.minimalHud && !hud.boss && (
            <div className="ink-box-sm animate-comic-pop rounded-xl bg-white px-3 py-0.5 font-comic text-xs text-[#140d07]">
              "{hud.quipText}"
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Illustrated Golden Egg x N + Timer + Audio/Fullscreen/Pause */}
        <div
          className="pointer-events-auto flex items-center gap-1.5 sm:gap-2"
          style={{ transform: `scale(${hudScale})`, transformOrigin: 'top right' }}
        >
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

          {!settings.minimalHud && (
            <div className="hidden sm:flex rounded-xl border-2 border-[#140d07] bg-[#1c140e]/80 px-2.5 py-1 font-num text-xs font-bold tabular-nums text-[#fef3c7]">
              {Math.floor(hud.elapsedSec / 60)}:{String(hud.elapsedSec % 60).padStart(2, '0')}
            </div>
          )}

          <button
            onClick={toggleMute}
            className="ink-btn flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[#f5e6c4] text-[#140d07]"
            aria-label="Toggle Sound"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="ink-btn flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[#7dd3fc] text-[#140d07]"
            aria-label="Toggle Fullscreen Landscape"
            title="Fullscreen Landscape"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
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

      {/* MOBILE COMPACT TOP-CENTER SECTION & BOSS BAR (above arena platforms, clear of top corner HUDs) */}
      <div
        className="absolute top-[48px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5 sm:hidden"
        style={{ opacity: hudOpacity }}
      >
        {!hud.boss && hud.sectionName && !settings.minimalHud && (
          <div className="rounded-md border border-[#140d07] bg-[#1c140e]/70 px-2 py-0.5 font-comic text-[10px] text-[#fef3c7] whitespace-nowrap">
            {hud.sectionName} · {Math.round(hud.distanceProgress * 100)}%
          </div>
        )}
        {hud.boss && (
          <div className="paper-bg ink-box-sm flex w-[188px] items-center gap-1.5 rounded-lg px-2 py-0.5 text-left text-[#140d07]">
            <CartoonPortrait kind={hud.boss.style || 'the_legend'} size={24} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-comic text-[11px] leading-tight text-[#dc2626]">{hud.boss.name}</div>
              <div className="mt-0.5 h-2 w-full overflow-hidden rounded border border-[#140d07] bg-[#291a0d]">
                <div
                  className="h-full bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#facc15] transition-all duration-100"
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

      {isTouchDevice && (
        <div className="absolute bottom-[92px] right-2 flex max-w-[45vw] justify-end" style={{ opacity: hudOpacity, transform: 'scale(0.85)', transformOrigin: 'bottom right' }}>
            {/* Brass Bullets + Ammo / Reserve + Compact Active Weapon Switcher */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.triggerReloadInPhaser();
                }}
                className="flex items-center gap-1.5 rounded-lg border-2 border-[#140d07] bg-[#1c140e]/90 px-2 py-0.5 text-white shadow active:scale-95"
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

              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.cycleWeaponInPhaser();
                }}
                className="flex items-center gap-1.5 rounded-lg border-2 border-[#140d07] bg-[#291a0d]/90 px-2 py-0.5 text-[#fef3c7] shadow active:scale-95 hover:border-[#facc15]"
                title="Tap to Switch Weapon (1-5 / Tab)"
              >
                {renderWeaponGlyph(activeSlot)}
                <div className="flex flex-col items-start leading-none">
                  <span className="max-w-[90px] truncate font-comic text-[10px] sm:text-xs text-[#fef08a]">
                    {hud.weaponName}
                  </span>
                  <span className="font-num text-[9px] font-bold text-[#fde68a]/85">
                    {hud.activeWeaponIdx + 1}/{Math.max(1, hud.unlockedWeapons.length)} SWAP
                  </span>
                </div>
                {hud.weaponEvolved && <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#facc15]" />}
              </button>
            </div>


        </div>
      )}
      {/* BOTTOM CONTROLS (Clear Center View — Oversized 5-Slot Weapon Belt Removed) */}
      <div
        className={`flex items-end justify-between gap-2 ${isTouchDevice && leftHanded ? 'flex-row-reverse' : ''}`}
        style={isTouchDevice && touchOffsetY > 0 ? { transform: `translateY(-${touchOffsetY}px)` } : undefined}
      >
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
              onLostPointerCapture={(e) => { if (leftPtrRef.current === e.pointerId) { leftPtrRef.current = null; setLeft(false); } }}
              onPointerCancel={() => {
                leftPtrRef.current = null;
                setLeft(false);
              }}
              style={{ width: moveSize, height: moveSize }}
              className={`flex items-center justify-center rounded-full border-2 border-white/60 text-white shadow-md transition-transform ${
                leftHeld ? 'scale-95 bg-white/35' : 'bg-black/28'
              }`}
              aria-label="Move Left"
            >
              <ArrowLeft className="h-5 w-5 stroke-[2.75]" />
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
              onLostPointerCapture={(e) => { if (rightPtrRef.current === e.pointerId) { rightPtrRef.current = null; setRight(false); } }}
              onPointerCancel={() => {
                rightPtrRef.current = null;
                setRight(false);
              }}
              style={{ width: moveSize, height: moveSize }}
              className={`flex items-center justify-center rounded-full border-2 border-white/60 text-white shadow-md transition-transform ${
                rightHeld ? 'scale-95 bg-white/35' : 'bg-black/28'
              }`}
              aria-label="Move Right"
            >
              <ArrowRight className="h-5 w-5 stroke-[2.75]" />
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
              <div>A/D Move · W/Space Jump (Hold=Glide)</div>
              <div>S Crouch/Pound · Tab Swap · Mouse Aim</div>
            </div>
          </div>
        )}

        {/* BOTTOM-RIGHT: Special Attack + Jump + Fire (or Desktop Alt-Fire) */}
        {isTouchDevice ? (
          <div className="pointer-events-auto flex items-end gap-2 touch-none select-none">
            <div className="flex flex-col items-end gap-1.5">
              {/* Special Attack Button */}
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  GameBridge.triggerAbilityInPhaser();
                }}
                style={{ width: specialSize, height: specialSize }}
                className={`relative flex items-center justify-center overflow-hidden rounded-full border-2 border-white/65 shadow-md ${
                  hud.abilityReady ? 'bg-[#facc15]/60 text-[#140d07]' : 'bg-black/30 text-white/75'
                }`}
                aria-label="Special Attack"
              >
                {!hud.abilityReady && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/45"
                    style={{ height: `${hud.abilityCooldownRatio * 100}%` }}
                  />
                )}
                <Zap className="relative z-10 h-4 w-4" />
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
                onLostPointerCapture={(e) => { if (jumpPtrRef.current === e.pointerId) { jumpPtrRef.current = null; GameBridge.mobileInput.jumpHeld = false; setJumpHeld(false); } }}
                onPointerCancel={() => {
                jumpPtrRef.current = null;
                  GameBridge.mobileInput.jumpHeld = false;
                  setJumpHeld(false);
                }}
                style={{ width: jumpSize, height: jumpSize }}
                className={`flex items-center justify-center rounded-full border-2 border-white/60 text-white shadow-md transition-transform ${
                  jumpHeld ? 'scale-95 bg-white/35' : 'bg-black/28'
                }`}
                aria-label="Jump"
              >
                <ArrowUp className="h-5 w-5 stroke-[2.75]" />
              </button>
            </div>

            {/* Fire Button */}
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
                GameBridge.mobileInput.manualFire = true;
                setFireHeld(true);
              }}
              onPointerUp={(e) => {
                if (firePtrRef.current === e.pointerId) {
                  firePtrRef.current = null;
                  GameBridge.mobileInput.fireHeld = false;
                  setFireHeld(false);
                }
              }}
              onLostPointerCapture={(e) => { if (firePtrRef.current === e.pointerId) { firePtrRef.current = null; GameBridge.mobileInput.fireHeld = false; setFireHeld(false); } }}
              onPointerCancel={() => {
                firePtrRef.current = null;
                GameBridge.mobileInput.fireHeld = false;
                setFireHeld(false);
              }}
              style={{ width: fireSize, height: fireSize, touchAction: 'none' }}
              className={`pointer-events-auto relative z-50 flex flex-col items-center justify-center rounded-full border-2 border-white/75 shadow-lg transition-transform ${
                fireHeld ? 'scale-95 bg-[#dc2626]/80' : 'bg-[#ef4444]/55'
              }`}
              aria-label="Fire"
            >
              <Flame className="h-5 w-5 text-[#fef08a]" />
              <span className="font-comic text-[9px] text-white">FIRE</span>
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
