import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Map as MapIcon,
  Maximize,
  Pause,
  RefreshCw,
  RotateCw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameBridge } from '../game/GameBridge';
import { SaveManager } from '../game/save/SaveManager';
import { SoundEngine } from '../game/audio/SoundEngine';
import { HudSnapshot } from '../game/types';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  hud: HudSnapshot;
  showMinimapFull: boolean;
  onToggleMinimapFull: () => void;
  onOpenPause: () => void;
}

interface StickOffset {
  x: number;
  y: number;
  active: boolean;
  originX: number;
  originY: number;
}

export const GameHUD: React.FC<Props> = ({ hud, showMinimapFull, onToggleMinimapFull, onOpenPause }) => {
  const settings = SaveManager.get().settings;
  const [muted, setMuted] = useState(settings.musicVolume === 0 && settings.sfxVolume === 0);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [minimalHud, setMinimalHud] = useState(settings.minimalHud);
  const [compactScreen, setCompactScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 820 || window.innerHeight < 520 : false
  );

  // Visual knob & floating origin state
  const [moveKnob, setMoveKnob] = useState<StickOffset>({ x: 0, y: 0, active: false, originX: 0, originY: 0 });
  const [aimKnob, setAimKnob] = useState<StickOffset>({ x: 0, y: 0, active: false, originX: 0, originY: 0 });
  const [firePressed, setFirePressed] = useState(false);

  const moveZoneRef = useRef<HTMLDivElement>(null);
  const aimPadRef = useRef<HTMLDivElement>(null);
  const movePointerIdRef = useRef<number | null>(null);
  const aimPointerIdRef = useRef<number | null>(null);
  const moveOriginRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });

  useEffect(() => {
    const syncDevice = () => {
      const s = SaveManager.get().settings;
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const narrow = window.innerWidth < 820 || window.innerHeight < 520;
      setCompactScreen(narrow);
      setMinimalHud(s.minimalHud);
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

  const toggleMinimal = () => {
    const s = SaveManager.get().settings;
    s.minimalHud = !minimalHud;
    setMinimalHud(!minimalHud);
    SaveManager.save();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const stickDiameter = Math.round((compactScreen ? 96 : 112) * settings.joystickSize);
  const stickRadius = stickDiameter / 2;
  const knobSize = Math.round(stickDiameter * 0.42);
  const btnDiameter = Math.round((compactScreen ? 46 : 52) * settings.buttonSize);
  const sens = settings.joystickSensitivity;
  const controlMode = settings.controlMode;
  const leftHanded = settings.leftHanded;

  // --- Left Movement Joystick Pointer Handlers (supports floating or fixed) ---
  const handleMovePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== null || !moveZoneRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    movePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without capture support
    }
    const rect = moveZoneRef.current.getBoundingClientRect();
    let cx = rect.left + rect.width / 2;
    let cy = rect.top + rect.height / 2;
    if (settings.floatingJoystick) {
      cx = Math.max(rect.left + stickRadius * 0.65, Math.min(rect.right - stickRadius * 0.65, e.clientX));
      cy = Math.max(rect.top + stickRadius * 0.65, Math.min(rect.bottom - stickRadius * 0.65, e.clientY));
    }
    moveOriginRef.current = { cx, cy };
    updateMoveFromPointer(e.clientX, e.clientY, rect);
  };

  const updateMoveFromPointer = (clientX: number, clientY: number, rect: DOMRect) => {
    const { cx, cy } = moveOriginRef.current;
    let dx = (clientX - cx) / stickRadius;
    let dy = (clientY - cy) / stickRadius;
    const rawLen = Math.hypot(dx, dy);
    if (rawLen > 1) {
      dx /= rawLen;
      dy /= rawLen;
    }
    const scaledX = Math.max(-1, Math.min(1, dx * sens));
    const scaledY = Math.max(-1, Math.min(1, dy * sens));
    GameBridge.mobileInput.moveX = scaledX;
    GameBridge.mobileInput.moveY = scaledY;
    setMoveKnob({
      x: dx * (stickRadius * 0.62),
      y: dy * (stickRadius * 0.62),
      active: true,
      originX: cx - rect.left,
      originY: cy - rect.top,
    });
  };

  const handleMovePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== e.pointerId || !moveZoneRef.current) return;
    e.preventDefault();
    updateMoveFromPointer(e.clientX, e.clientY, moveZoneRef.current.getBoundingClientRect());
  };

  const handleMovePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== e.pointerId) return;
    movePointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    GameBridge.mobileInput.moveX = 0;
    GameBridge.mobileInput.moveY = 0;
    setMoveKnob({ x: 0, y: 0, active: false, originX: 0, originY: 0 });
  };

  // --- Right Aim Joystick Pointer Handlers ---
  const handleAimPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPointerIdRef.current !== null || !aimPadRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    aimPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    updateAimFromPointer(e.clientX, e.clientY, aimPadRef.current.getBoundingClientRect());
  };

  const updateAimFromPointer = (clientX: number, clientY: number, rect: DOMRect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (clientX - cx) / (rect.width / 2);
    let dy = (clientY - cy) / (rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    const deadzone = 0.22;
    const pushed = len > deadzone;
    GameBridge.mobileInput.aimX = pushed ? dx : 0;
    GameBridge.mobileInput.aimY = pushed ? dy : 0;
    GameBridge.mobileInput.aimActive = pushed;
    GameBridge.mobileInput.firing = pushed;
    setAimKnob({
      x: dx * (stickRadius * 0.6),
      y: dy * (stickRadius * 0.6),
      active: true,
      originX: 0,
      originY: 0,
    });
  };

  const handleAimPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPointerIdRef.current !== e.pointerId || !aimPadRef.current) return;
    e.preventDefault();
    updateAimFromPointer(e.clientX, e.clientY, aimPadRef.current.getBoundingClientRect());
  };

  const handleAimPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPointerIdRef.current !== e.pointerId) return;
    aimPointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    GameBridge.mobileInput.aimX = 0;
    GameBridge.mobileInput.aimY = 0;
    GameBridge.mobileInput.aimActive = false;
    GameBridge.mobileInput.firing = false;
    setAimKnob({ x: 0, y: 0, active: false, originX: 0, originY: 0 });
  };

  const cycleWeapon = () => {
    if (hud.weaponsOwned.length <= 1) return;
    const next = (hud.activeWeaponIdx + 1) % hud.weaponsOwned.length;
    GameBridge.switchWeaponInPhaser(next);
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  const mmSize = showMinimapFull ? (compactScreen ? 168 : 240) : compactScreen ? 74 : 118;
  const cells = 10;
  const cellPx = mmSize / cells;

  // Move Joystick Component
  const moveStickElement = (
    <div
      ref={moveZoneRef}
      onPointerDown={handleMovePointerDown}
      onPointerMove={handleMovePointerMove}
      onPointerUp={handleMovePointerUp}
      onPointerCancel={handleMovePointerUp}
      className="pointer-events-auto relative touch-none select-none"
      style={{
        width: settings.floatingJoystick ? Math.max(132, stickDiameter + 34) : stickDiameter,
        height: settings.floatingJoystick ? Math.max(122, stickDiameter + 24) : stickDiameter,
      }}
    >
      <div
        className="flex items-center justify-center rounded-full border-3 border-[#1a1109] bg-[#f5e6c4]/35 backdrop-blur-[1px] transition-opacity"
        style={{
          width: stickDiameter,
          height: stickDiameter,
          position: settings.floatingJoystick && moveKnob.active ? 'absolute' : 'relative',
          left: settings.floatingJoystick && moveKnob.active ? moveKnob.originX - stickRadius : undefined,
          top: settings.floatingJoystick && moveKnob.active ? moveKnob.originY - stickRadius : undefined,
          margin: settings.floatingJoystick && !moveKnob.active ? 'auto' : undefined,
          opacity: moveKnob.active ? 0.92 : 0.65,
        }}
      >
        <div
          className="rounded-full border-3 border-[#1a1109] bg-[#ff7e1a] shadow-sm transition-transform duration-75"
          style={{
            width: knobSize,
            height: knobSize,
            transform: `translate(${moveKnob.x}px, ${moveKnob.y}px)`,
          }}
        />
      </div>
    </div>
  );

  // Action Buttons + Aim Control Element
  const rightControlsElement = (
    <div className={`pointer-events-auto flex items-end gap-2 touch-none select-none ${leftHanded ? 'flex-row-reverse' : ''}`}>
      {/* Stacked Action Buttons */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          {hud.weaponsOwned.length > 1 && (
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                cycleWeapon();
              }}
              style={{ width: Math.round(btnDiameter * 0.88), height: Math.round(btnDiameter * 0.88) }}
              className="ink-btn flex flex-col items-center justify-center rounded-full bg-[#fef08a]/85 font-comic text-[9px] text-[#1a1109]"
              aria-label="Switch Weapon"
            >
              <RefreshCw className="h-4 w-4" />
              <span>SWAP</span>
            </button>
          )}

          <button
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              GameBridge.triggerReloadInPhaser();
            }}
            style={{ width: Math.round(btnDiameter * 0.88), height: Math.round(btnDiameter * 0.88) }}
            className="ink-btn flex flex-col items-center justify-center rounded-full bg-[#e5e7eb]/85 font-comic text-[9px] text-[#1a1109]"
            aria-label="Reload Weapon"
          >
            <RotateCw className="h-4 w-4" />
            <span>RLD</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              GameBridge.triggerAbilityInPhaser();
            }}
            style={{ width: btnDiameter, height: btnDiameter }}
            className={`ink-btn relative flex flex-col items-center justify-center overflow-hidden rounded-full ${
              hud.abilityReady ? 'bg-[#facc15]/88' : 'bg-[#94a3b8]/75'
            } font-comic text-[9px] text-[#1a1109]`}
            aria-label="Special Ability"
          >
            {!hud.abilityReady && (
              <div
                className="absolute inset-x-0 bottom-0 bg-black/45"
                style={{ height: `${hud.abilityCooldownRatio * 100}%` }}
              />
            )}
            <Zap className="relative z-10 h-5 w-5" />
          </button>

          <button
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              GameBridge.triggerDodgeInPhaser();
            }}
            style={{ width: btnDiameter, height: btnDiameter }}
            className="ink-btn flex items-center justify-center rounded-full bg-[#38bdf8]/88 font-comic text-[11px] text-[#1a1109]"
            aria-label="Dodge Roll"
          >
            ROLL
          </button>
        </div>
      </div>

      {/* Mode-specific Right Thumb Zone */}
      {controlMode === 'casual' ? (
        <div className="flex flex-col items-center gap-1.5">
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              GameBridge.triggerSecondaryInPhaser();
            }}
            style={{
              width: Math.round(btnDiameter * 1.15),
              height: Math.round(btnDiameter * 1.15),
            }}
            className="ink-btn flex flex-col items-center justify-center rounded-full bg-[#fb7185]/85 font-comic text-[10px] text-[#1a1109]"
            aria-label="Alt Fire"
          >
            <Flame className="h-5 w-5" />
            <span>ALT</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          {controlMode === 'hybrid' && (
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                GameBridge.mobileInput.manualFire = true;
                setFirePressed(true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                GameBridge.mobileInput.manualFire = false;
                setFirePressed(false);
              }}
              onPointerCancel={() => {
                GameBridge.mobileInput.manualFire = false;
                setFirePressed(false);
              }}
              style={{ width: Math.round(btnDiameter * 1.05), height: Math.round(btnDiameter * 0.78) }}
              className={`ink-btn rounded-full font-comic text-xs ${
                firePressed ? 'bg-[#dc2626] text-white' : 'bg-[#fca5a5]/88 text-[#1a1109]'
              }`}
            >
              FIRE
            </button>
          )}
          <div
            ref={aimPadRef}
            onPointerDown={handleAimPointerDown}
            onPointerMove={handleAimPointerMove}
            onPointerUp={handleAimPointerUp}
            onPointerCancel={handleAimPointerUp}
            className="relative flex items-center justify-center rounded-full border-3 border-[#1a1109] bg-[#dc2626]/35 backdrop-blur-[1px]"
            style={{
              width: stickDiameter,
              height: stickDiameter,
              opacity: aimKnob.active ? 0.92 : 0.68,
            }}
          >
            <div
              className="flex items-center justify-center rounded-full border-3 border-[#1a1109] bg-[#dc2626] text-white transition-transform duration-75"
              style={{
                width: knobSize,
                height: knobSize,
                transform: `translate(${aimKnob.x}px, ${aimKnob.y}px)`,
              }}
            >
              <Crosshair className="h-4 w-4" />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="safe-area-pad pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4 select-none">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Feather Health, Armor & Breadcrumb XP */}
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[52vw] sm:max-w-[280px]">
          <div className="paper-bg ink-box rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 text-[#1a1109]">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold">
              <span className="font-comic text-sm sm:text-base text-[#dc2626]">
                HP {hud.hp}/{hud.maxHp}
              </span>
              <span className="flex items-center gap-0.5 font-num text-[#1d4ed8]">
                <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> {hud.armor}/{hud.maxArmor}
              </span>
            </div>

            <div className="mt-1 h-3 sm:h-4 w-full overflow-hidden rounded border-2 border-[#1a1109] bg-[#2a1a0e]">
              <div
                className="h-full bg-gradient-to-r from-[#dc2626] to-[#f97316] transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            <div className="mt-1 flex items-center gap-1.5">
              <span className="font-comic text-[11px] sm:text-xs text-[#78350f]">L{hud.level}</span>
              <div className="h-2 sm:h-2.5 flex-1 overflow-hidden rounded border-2 border-[#1a1109] bg-[#2a1a0e]">
                <div className="h-full bg-[#facc15] transition-all duration-150" style={{ width: `${xpPct}%` }} />
              </div>
              <span className="font-num text-[10px] sm:text-[11px] font-bold text-[#78350f]">W{hud.wave}</span>
            </div>
          </div>

          {/* Objective Sticky Note (hidden in Minimal HUD to maximize visibility) */}
          {!minimalHud && (
            <div className="ink-box-sm -rotate-1 rounded-md bg-[#fef08a] px-2.5 py-1 text-[10px] sm:text-xs font-bold text-[#1a1109]">
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate">{hud.objectiveText}</span>
                {hud.ducklingsTotal > 0 && (
                  <span className="font-num shrink-0 text-[#b45309]">
                    {hud.ducklingsRescued}/{hud.ducklingsTotal}
                  </span>
                )}
              </div>
              {hud.nestHp !== undefined && hud.nestMaxHp && (
                <div className="mt-0.5 text-[10px] text-[#dc2626] font-num">
                  Nest: {hud.nestHp}/{hud.nestMaxHp}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Boss Wanted Poster Health Bar OR Active Event (hidden on narrow portrait top bar if overlapped, moves cleanly) */}
        <div className="hidden md:flex flex-col items-center gap-2">
          {hud.boss && (
            <div className="paper-bg ink-box animate-comic-pop flex w-[380px] lg:w-[440px] items-center gap-3 rounded-xl px-3.5 py-2 text-left text-[#1a1109]">
              <CartoonPortrait kind={hud.boss.style || 'don_raccoone'} size={50} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-comic text-lg lg:text-xl text-[#dc2626] leading-tight">
                  WANTED: {hud.boss.name}
                </div>
                <div className="truncate text-[11px] font-bold text-[#452710]">{hud.boss.subtitle} · PHASE {hud.boss.phase}</div>
                <div className="mt-1 h-3.5 w-full overflow-hidden rounded border-2 border-[#1a1109] bg-[#291a0d]">
                  <div
                    className="h-full bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#facc15] transition-all duration-100"
                    style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.activeEventTitle && (
            <div className="ink-box-sm rounded-lg bg-[#facc15] px-4 py-1 text-center text-[#1a1109]">
              <span className="font-comic text-base">{hud.activeEventTitle}</span>
              <span className="ml-2 font-num text-xs font-bold">{hud.activeEventTimer}s</span>
            </div>
          )}

          {hud.quipText && (
            <div className="ink-box-sm animate-comic-pop rounded-xl bg-white px-4 py-1.5 font-comic text-base text-[#1a1109]">
              "{hud.quipText}"
            </div>
          )}
        </div>

        {/* Top-Right: Loot Summary + Utility Buttons + Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
            {!minimalHud && (
              <div className="paper-bg ink-box-sm rounded-lg px-2 py-1 text-[10px] sm:text-xs font-bold text-[#1a1109] font-num">
                B:{hud.breadEarned} · C:{hud.coinsEarned} · K:{hud.kills}
              </div>
            )}
            <button
              onClick={toggleMinimal}
              className="ink-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[#f5e6c4] text-[#1a1109]"
              title="Minimal HUD"
              aria-label="Toggle Minimal HUD"
            >
              {minimalHud ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button
              onClick={toggleMute}
              className="ink-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[#f5e6c4] text-[#1a1109]"
              title="Toggle Sound"
              aria-label="Toggle Sound"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="ink-btn hidden sm:flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5e6c4] text-[#1a1109]"
              title="Fullscreen"
              aria-label="Toggle Fullscreen"
            >
              <Maximize className="h-4 w-4" />
            </button>
            <button
              onClick={onToggleMinimapFull}
              className="ink-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[#f5e6c4] text-[#1a1109]"
              title="Toggle Map (Tab)"
              aria-label="Toggle Map"
            >
              <MapIcon className="h-4 w-4" />
            </button>
            <button
              onClick={onOpenPause}
              className="ink-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#ff7e1a] text-[#1a1109]"
              title="Pause (Esc)"
              aria-label="Pause Game"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Folded Explorer Map */}
          {(!minimalHud || showMinimapFull) && (
            <div
              onClick={onToggleMinimapFull}
              className="paper-bg ink-box relative cursor-pointer overflow-hidden rounded-lg"
              style={{ width: mmSize, height: mmSize }}
            >
              {Array.from({ length: cells }).map((_, gx) =>
                Array.from({ length: cells }).map((__, gy) => {
                  const visited = hud.minimap.visitedCells.includes(`${gx},${gy}`);
                  return (
                    <div
                      key={`${gx}-${gy}`}
                      className="absolute"
                      style={{
                        left: gx * cellPx,
                        top: gy * cellPx,
                        width: cellPx + 0.5,
                        height: cellPx + 0.5,
                        backgroundColor: visited ? 'rgba(132, 204, 22, 0.35)' : 'rgba(26, 17, 9, 0.25)',
                      }}
                    />
                  );
                })
              )}

              {hud.minimap.ducklingsPos.map((d, i) => (
                <div
                  key={i}
                  className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1a1109] bg-[#facc15]"
                  style={{
                    left: (d.x / hud.minimap.worldSize) * mmSize,
                    top: (d.y / hud.minimap.worldSize) * mmSize,
                  }}
                />
              ))}

              {hud.minimap.bossPos && (
                <div
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1a1109] bg-[#dc2626]"
                  style={{
                    left: (hud.minimap.bossPos.x / hud.minimap.worldSize) * mmSize,
                    top: (hud.minimap.bossPos.y / hud.minimap.worldSize) * mmSize,
                  }}
                />
              )}

              <div
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1a1109] bg-white"
                style={{
                  left: (hud.minimap.playerX / hud.minimap.worldSize) * mmSize,
                  top: (hud.minimap.playerY / hud.minimap.worldSize) * mmSize,
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Compact Boss Bar / Event Toast below top bar */}
      {(hud.boss || hud.activeEventTitle || hud.quipText) && (
        <div className="mx-auto flex w-full max-w-[290px] flex-col items-center gap-1 md:hidden">
          {hud.boss && (
            <div className="paper-bg ink-box-sm flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[#1a1109]">
              <CartoonPortrait kind={hud.boss.style || 'don_raccoone'} size={34} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 font-comic text-xs text-[#dc2626]">
                  <span className="truncate">{hud.boss.name}</span>
                  <span className="shrink-0">P{hud.boss.phase}</span>
                </div>
                <div className="mt-0.5 h-2.5 w-full overflow-hidden rounded border border-[#1a1109] bg-[#291a0d]">
                  <div
                    className="h-full bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#facc15]"
                    style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
          {hud.activeEventTitle && (
            <div className="ink-box-sm rounded-md bg-[#facc15] px-2.5 py-0.5 font-comic text-xs text-[#1a1109]">
              {hud.activeEventTitle} ({hud.activeEventTimer}s)
            </div>
          )}
          {hud.quipText && !minimalHud && (
            <div className="ink-box-sm rounded-lg bg-white px-2.5 py-0.5 font-comic text-xs text-[#1a1109]">
              "{hud.quipText}"
            </div>
          )}
        </div>
      )}

      {/* Center Interact Prompt */}
      {hud.nearbyPrompt && (
        <div className="pointer-events-auto mx-auto">
          <button
            onClick={() => GameBridge.triggerInteractInPhaser()}
            className="ink-btn min-h-[44px] rounded-xl bg-[#facc15] px-4 py-2 font-comic text-base sm:text-xl text-[#1a1109]"
          >
            {hud.nearbyPrompt}
          </button>
        </div>
      )}

      {/* Bottom Row: Mobile Controls + Compact Ammo Strip OR Desktop HUD */}
      <div className="flex flex-col gap-1.5">
        {/* On Touch Devices: Compact Ammo Strip right above thumb controls */}
        {isTouchDevice && (
          <div className="pointer-events-auto mx-auto flex items-center gap-2">
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                GameBridge.triggerReloadInPhaser();
              }}
              className="paper-bg ink-box-sm flex items-center gap-2 rounded-lg px-2.5 py-1 text-[#1a1109]"
            >
              <span className="font-comic text-xs sm:text-sm truncate max-w-[130px]">
                {hud.weaponName}
              </span>
              {hud.weaponEvolved && (
                <Sparkles className="h-3 w-3 text-[#d97706]" />
              )}
              {hud.reloading ? (
                <span className="font-num text-[11px] font-bold text-[#0284c7]">
                  RELOADING {Math.round(hud.reloadProgress * 100)}%
                </span>
              ) : (
                <span className="font-num text-xs font-bold text-[#b45309]">
                  {hud.ammo}/{hud.maxAmmo}
                </span>
              )}
            </button>
            {hud.weaponsOwned.length > 1 && (
              <span className="ink-box-sm rounded bg-[#452710] px-1.5 py-0.5 font-num text-[10px] font-bold text-[#fef3c7]">
                {hud.activeWeaponIdx + 1}/{hud.weaponsOwned.length}
              </span>
            )}
          </div>
        )}

        <div className={`flex items-end justify-between gap-2 ${isTouchDevice && leftHanded ? 'flex-row-reverse' : ''}`}>
          {isTouchDevice ? (
            <>
              {moveStickElement}
              {rightControlsElement}
            </>
          ) : (
            <>
              {/* Desktop Special Ability */}
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  onClick={() => GameBridge.triggerAbilityInPhaser()}
                  className={`ink-btn relative flex h-16 w-16 flex-col items-center justify-center overflow-hidden rounded-xl ${
                    hud.abilityReady ? 'bg-[#facc15]' : 'bg-[#6b7280]'
                  } text-[#1a1109]`}
                >
                  {!hud.abilityReady && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-black/45"
                      style={{ height: `${hud.abilityCooldownRatio * 100}%` }}
                    />
                  )}
                  <Zap className="relative z-10 h-6 w-6" />
                  <span className="relative z-10 font-comic text-[11px]">[Q] ABILITY</span>
                </button>
                <div className="paper-bg ink-box-sm hidden sm:block rounded-lg px-3 py-2 text-xs font-bold text-[#1a1109]">
                  <div className="font-comic text-sm text-[#b45309]">{hud.abilityName}</div>
                  <div>SPACE Dodge · R Reload · RMB Alt-Fire</div>
                </div>
              </div>

              {/* Desktop Ammo Belt & Weapon Switcher */}
              <div className="pointer-events-auto flex flex-col items-end gap-1.5">
                {hud.weaponsOwned.length > 1 && (
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {hud.weaponsOwned.map((w, idx) => (
                      <button
                        key={w.id}
                        onClick={() => GameBridge.switchWeaponInPhaser(idx)}
                        className={`ink-btn rounded-lg px-2.5 py-1 text-xs font-bold ${
                          idx === hud.activeWeaponIdx ? 'bg-[#facc15] text-[#1a1109]' : 'bg-[#452710] text-[#fef3c7]'
                        }`}
                      >
                        {idx + 1}. {w.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="paper-bg ink-box flex items-center gap-3 rounded-xl px-4 py-2 text-[#1a1109]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-comic text-lg text-[#1a1109]">
                        {hud.weaponName}
                      </span>
                      {hud.weaponEvolved && (
                        <span className="inline-flex items-center gap-1 rounded border-2 border-[#1a1109] bg-[#facc15] px-1.5 py-0.5 text-[10px] font-bold">
                          <Sparkles className="h-3 w-3" /> EVOLVED
                        </span>
                      )}
                    </div>
                    {hud.reloading ? (
                      <div className="mt-1 h-3 w-36 overflow-hidden rounded border-2 border-[#1a1109] bg-[#291a0d]">
                        <div className="h-full bg-[#38bdf8]" style={{ width: `${hud.reloadProgress * 100}%` }} />
                      </div>
                    ) : (
                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({ length: Math.min(12, hud.maxAmmo) }).map((_, i) => {
                          const filled = i < Math.ceil((hud.ammo / Math.max(1, hud.maxAmmo)) * Math.min(12, hud.maxAmmo));
                          return (
                            <div
                              key={i}
                              className={`h-3.5 w-2 rounded-t-sm border border-[#1a1109] ${filled ? 'bg-[#f59e0b]' : 'bg-[#78716c]/35'}`}
                            />
                          );
                        })}
                        <span className="ml-1.5 font-num text-sm font-bold">
                          {hud.ammo}/{hud.maxAmmo}
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => GameBridge.triggerReloadInPhaser()}
                    className="ink-btn flex h-10 w-10 items-center justify-center rounded-lg bg-[#e5e7eb] text-[#1a1109]"
                    title="Reload (R)"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
