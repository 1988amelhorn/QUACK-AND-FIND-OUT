import React from 'react';
import { Rarity, UpgradeDef } from '../game/types';
import { SoundEngine } from '../game/audio/SoundEngine';

interface Props {
  choices: UpgradeDef[];
  level: number;
  onSelect: (upg: UpgradeDef) => void;
}

const RARITY_STYLES: Record<Rarity, { bg: string; label: string }> = {
  common: { bg: '#e5e7eb', label: 'COMMON' },
  uncommon: { bg: '#86efac', label: 'UNCOMMON' },
  rare: { bg: '#7dd3fc', label: 'RARE' },
  epic: { bg: '#d8b4fe', label: 'EPIC' },
  legendary: { bg: '#fde047', label: 'LEGENDARY' },
  mythical: { bg: '#fda4af', label: 'MYTHICAL' },
};

export const UpgradeModal: React.FC<Props> = ({ choices, level, onSelect }) => {
  return (
    <div className="game-hud pointer-events-none fixed inset-0 z-40 flex items-end justify-center">
      <div role="region" aria-label="Choose an upgrade" className="pointer-events-auto modal-scroll-y max-h-[38dvh] w-full max-w-3xl rounded-xl bg-[#1a1109]/95 p-2">
        <h2 className="mb-1 font-comic text-sm text-[#facc15]">Level {level} · Choose an upgrade</h2>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {choices.map((upg) => {
            const st = RARITY_STYLES[upg.rarity];
            return (
              <button
                key={upg.id}
                onClick={() => {
                  SoundEngine.playUiClick();
                  onSelect(upg);
                }}
                className="paper-bg ink-btn group flex flex-col justify-between min-w-0 rounded-lg p-1.5 sm:p-2 text-left text-[#1a1109]"
              >
                <div>
                  <div
                    className="mb-1 flex flex-wrap items-center gap-x-2 rounded border border-[#1a1109] px-1"
                    style={{ backgroundColor: st.bg }}
                  >
                    <span className="font-comic text-[9px] sm:text-xs">{st.label}</span>
                    {upg.synergyTag && <span className="hidden sm:inline font-num text-[9px] font-bold">SYNERGY</span>}
                  </div>
                  <h3 className="font-comic text-[11px] sm:text-base leading-tight wrap-break-word text-[#1a1109] group-hover:text-[#dc2626]">
                    {upg.name}
                  </h3>
                  <p className="mt-1 font-body text-[10px] sm:text-xs leading-tight font-semibold text-[#452710]">{upg.description}</p>
                </div>

              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
