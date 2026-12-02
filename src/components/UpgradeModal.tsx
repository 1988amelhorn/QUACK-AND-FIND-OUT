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
    <div className="safe-area-pad fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-2 sm:p-4 backdrop-blur-[2px]">
      <div className="animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-4xl px-1 py-2">
        <div className="mb-3 sm:mb-5 text-center">
          <h2 className="font-comic text-3xl sm:text-5xl text-[#facc15] comic-stroke">
            LEVEL {level} BUNKER CRATE!
          </h2>
          <p className="mt-1 font-body text-xs sm:text-base font-bold text-[#fef3c7]">
            Pick one collectible trading card to power up Pete:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:gap-4 md:grid-cols-3">
          {choices.map((upg) => {
            const st = RARITY_STYLES[upg.rarity];
            return (
              <button
                key={upg.id}
                onClick={() => {
                  SoundEngine.playUiClick();
                  onSelect(upg);
                }}
                className="paper-bg ink-btn group flex flex-col justify-between rounded-xl p-3 sm:p-4 text-left text-[#1a1109]"
              >
                <div>
                  <div
                    className="mb-2 sm:mb-3 flex items-center justify-between rounded-lg border-2 border-[#1a1109] px-2.5 py-1"
                    style={{ backgroundColor: st.bg }}
                  >
                    <span className="font-comic text-xs sm:text-sm tracking-wide">{st.label}</span>
                    {upg.synergyTag && <span className="font-num text-[10px] font-bold">SYNERGY</span>}
                  </div>
                  <h3 className="font-comic text-xl sm:text-2xl leading-tight text-[#1a1109] group-hover:text-[#dc2626]">
                    {upg.name}
                  </h3>
                  <p className="mt-1 font-body text-xs sm:text-sm font-semibold text-[#452710]">{upg.description}</p>
                </div>

                <div className="mt-3 sm:mt-5 rounded-lg border-2 border-[#1a1109] bg-[#ff7e1a] py-1.5 sm:py-2 text-center font-comic text-base sm:text-lg text-[#1a1109]">
                  EQUIP CARD!
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
