import React from 'react';
import { Calendar, Flame, Lock, ShieldAlert, Skull, Sparkles, Swords, X } from 'lucide-react';
import { getTodayDateString, SaveManager } from '../game/save/SaveManager';
import { GameModeId } from '../game/types';
import { SoundEngine } from '../game/audio/SoundEngine';

interface Props {
  onClose: () => void;
  onSelectMode: (mode: GameModeId) => void;
}

export const GameModesModal: React.FC<Props> = ({ onClose, onSelectMode }) => {
  const save = SaveManager.get();
  const raccoonUnlocked = save.completedMaps.length >= 1 || save.stats.bossesDefeated >= 1;
  const today = getTodayDateString();

  const modes: {
    id: GameModeId;
    name: string;
    desc: string;
    color: string;
    icon: React.FC<{ className?: string }>;
    locked?: boolean;
    lockNote?: string;
    badge?: string;
  }[] = [
    {
      id: 'story',
      name: 'Story Mode',
      desc: 'Liberate all 11 regions, rescue every kidnapped duckling, and defeat The Trash Syndicate.',
      color: '#22c55e',
      icon: Sparkles,
    },
    {
      id: 'endless',
      name: 'Endless Survival',
      desc: 'Survive infinitely escalating waves of predators. How long can Pete last?',
      color: '#38bdf8',
      icon: Flame,
    },
    {
      id: 'boss_rush',
      name: 'Boss Rush',
      desc: 'Face consecutive syndicate bosses back-to-back with upgrades between battles.',
      color: '#ef4444',
      icon: Skull,
    },
    {
      id: 'protect_nest',
      name: 'Protect the Nest',
      desc: 'Defend the central pond nest & eggs against relentless raccoon sieges.',
      color: '#facc15',
      icon: ShieldAlert,
    },
    {
      id: 'one_duck_army',
      name: 'One Duck Army',
      desc: 'High-stakes single-run gauntlet with boosted loot and fierce elite enemies.',
      color: '#f97316',
      icon: Swords,
    },
    {
      id: 'daily_challenge',
      name: 'Daily Quack Challenge',
      desc: `Seeded challenge (${today}) with fixed randomized map & weapon!`,
      color: '#a855f7',
      icon: Calendar,
      badge: save.dailyCompletedDate === today ? 'CLEARED TODAY' : 'BONUS REWARDS',
    },
    {
      id: 'raccoon_revenge',
      name: 'Raccoon Revenge',
      desc: 'Unlockable mode! Play as Bandit Rocco fighting an army of furious pond ducks.',
      color: '#71717a',
      icon: Swords,
      locked: !raccoonUnlocked,
      lockNote: 'Defeat 1 Boss to unlock',
    },
    {
      id: 'chaos',
      name: 'Chaos Mode',
      desc: 'Ridiculous random events trigger nonstop—bread rain, UFOs, tornadoes & fish guns!',
      color: '#ec4899',
      icon: Sparkles,
    },
  ];

  return (
    <div className="safe-area-pad fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-[#1a1109]">
        <div className="wood-bg flex shrink-0 items-center justify-between border-b-3 border-[#1a1109] px-4 py-2.5 text-[#fef3c7] sm:px-5 sm:py-3">
          <h2 className="font-comic text-xl sm:text-3xl comic-stroke-sm">SELECT GAME MODE</h2>
          <button
            onClick={onClose}
            className="ink-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#dc2626] text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="modal-scroll-y grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-5 lg:grid-cols-4 comic-scroll">
          {modes.map((m) => {
            const Icon = m.icon;
            const hi = save.stats.highScores[m.id] || 0;
            return (
              <button
                key={m.id}
                disabled={m.locked}
                onClick={() => {
                  SoundEngine.playQuack(1.05);
                  onSelectMode(m.id);
                }}
                className="ink-btn flex flex-col justify-between rounded-xl bg-[#fff7ed] p-4 text-left disabled:opacity-60"
              >
                <div>
                  <div
                    className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#1a1109]"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.locked ? <Lock className="h-5 w-5 text-[#1a1109]" /> : <Icon className="h-6 w-6 text-[#1a1109]" />}
                  </div>
                  <div className="font-comic text-xl leading-tight">{m.name}</div>
                  {m.badge && (
                    <div className="mt-1 font-num text-[10px] font-bold text-[#7c3aed]">{m.badge}</div>
                  )}
                  <p className="mt-1.5 text-xs font-semibold text-[#452710]">
                    {m.locked ? m.lockNote : m.desc}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-[#1a1109]/30 pt-2 font-num text-[11px] font-bold text-[#78350f]">
                  <span>BEST: {hi}</span>
                  <span className="font-comic text-sm text-[#1a1109]">{m.locked ? 'LOCKED' : 'PLAY →'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
