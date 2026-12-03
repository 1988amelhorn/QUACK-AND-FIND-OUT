import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Compass,
  Play,
  Settings,
  Skull,
  Swords,
  Users,
  Wrench,
} from 'lucide-react';
import { MenuSceneryAction } from '../game/GameBridge';
import { SaveManager } from '../game/save/SaveManager';
import { DIFFICULTY_CONFIGS, normalizeDifficulty } from '../game/types';
import { SoundEngine } from '../game/audio/SoundEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  onAction: (action: MenuSceneryAction) => void;
}

export const MobileMainMenu: React.FC<Props> = ({ onAction }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const save = SaveManager.get();
  const diffCfg = DIFFICULTY_CONFIGS[normalizeDifficulty(save.selectedDifficulty)];

  const trigger = (action: MenuSceneryAction) => {
    SoundEngine.unlock();
    SoundEngine.playUiClick();
    if (action === 'play') SoundEngine.playQuack(1.1);
    onAction(action);
  };

  return (
    <div className="safe-area-pad pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4">
      {/* Top: Complete Game Logo + Bread/Coins/Difficulty + Optional PWA Install */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div className="paper-bg ink-box w-full max-w-md rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 text-center">
          <h1 className="font-comic text-[22px] leading-none text-[#ff7e1a] comic-stroke-sm sm:text-4xl">
            DUCK AROUND &amp; FIND OUT
          </h1>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[10px] font-bold text-[#452710] sm:text-xs">
            <span>PETE THE WHITE PEKIN DUCK</span>
            <span aria-hidden="true">·</span>
            <span className="font-num text-[#b45309]">BREAD {save.bread}</span>
            <span aria-hidden="true">·</span>
            <span className="font-num text-[#b45309]">COINS {save.coins}</span>
            <span aria-hidden="true">·</span>
            <span className="font-num text-[#15803d]">{diffCfg.name.toUpperCase()}</span>
          </div>
        </div>
        <div className="flex justify-center">
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Bottom Thumb-Zone Navigation (Leaves center open for animated woodland pond & Pete) */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col gap-1.5 sm:gap-2">
        {moreOpen && (
          <div className="paper-bg ink-box animate-comic-pop modal-scroll-y grid max-h-[38dvh] grid-cols-2 gap-1.5 rounded-xl p-2 sm:gap-2 sm:p-2.5">
            <button
              onClick={() => trigger('hq_characters')}
              className="ink-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#d8b4fe] px-2 py-1.5 font-comic text-xs sm:text-sm text-[#1a1109]"
            >
              <Users className="h-4 w-4 shrink-0" /> CHARACTERS
            </button>
            <button
              onClick={() => trigger('hq_weapons')}
              className="ink-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#fca5a5] px-2 py-1.5 font-comic text-xs sm:text-sm text-[#1a1109]"
            >
              <Wrench className="h-4 w-4 shrink-0" /> WEAPONS &amp; LAB
            </button>
            <button
              onClick={() => trigger('hq_achievements')}
              className="ink-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#fde047] px-2 py-1.5 font-comic text-xs sm:text-sm text-[#1a1109]"
            >
              <BarChart3 className="h-4 w-4 shrink-0" /> STATS &amp; TROPHIES
            </button>
            <button
              onClick={() => trigger('hq_main')}
              className="ink-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#86efac] px-2 py-1.5 font-comic text-xs sm:text-sm text-[#1a1109]"
            >
              <Award className="h-4 w-4 shrink-0" /> DUCK HQ
            </button>
            <button
              onClick={() => trigger('boss_gallery')}
              className="ink-btn col-span-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#f9a8d4] px-2 py-1.5 font-comic text-xs sm:text-sm text-[#1a1109]"
            >
              <Skull className="h-4 w-4 shrink-0" /> BOSS GALLERY &amp; REMATCHES
            </button>
          </div>
        )}

        {/* Primary Play CTA */}
        <button
          onClick={() => trigger('play')}
          className="ink-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#ff7e1a] py-2 sm:py-3 font-comic text-2xl sm:text-3xl text-[#1a1109]"
        >
          <Play className="h-6 w-6 fill-[#1a1109] sm:h-7 sm:w-7" />
          <span className="flex flex-col items-center leading-none">PLAY NOW!<span className="mt-1 font-body text-[11px] font-bold">Created By A.M</span></span>
        </button>

        {/* Compact Bottom Action Row */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            onClick={() => trigger('world_map')}
            className="ink-btn flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-[#fef08a] px-1 py-1 text-[#1a1109]"
          >
            <Compass className="h-4 w-4" />
            <span className="font-comic text-[10px] sm:text-[11px] leading-tight">MAP</span>
          </button>
          <button
            onClick={() => trigger('modes')}
            className="ink-btn flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-[#7dd3fc] px-1 py-1 text-[#1a1109]"
          >
            <Swords className="h-4 w-4" />
            <span className="font-comic text-[10px] sm:text-[11px] leading-tight">MODES</span>
          </button>
          <button
            onClick={() => setMoreOpen((v) => !v)}
            className="ink-btn flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-[#f5e6c4] px-1 py-1 text-[#1a1109]"
          >
            {moreOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            <span className="font-comic text-[10px] sm:text-[11px] leading-tight">MORE</span>
          </button>
          <button
            onClick={() => trigger('settings')}
            className="ink-btn flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-[#cbd5e1] px-1 py-1 text-[#1a1109]"
          >
            <Settings className="h-4 w-4" />
            <span className="font-comic text-[10px] sm:text-[11px] leading-tight">SETTINGS</span>
          </button>
        </div>
      </div>
    </div>
  );
};
