import React, { useState } from 'react';
import { Coins, Sparkles, X } from 'lucide-react';
import { SoundEngine } from '../game/audio/SoundEngine';
import { SaveManager } from '../game/save/SaveManager';

interface CasinoProps {
  onClose: () => void;
}

const SYMBOLS = ['BREAD', 'DUCK', 'TRASH', 'CROWN', 'EGG'];

export const SecretCasinoModal: React.FC<CasinoProps> = ({ onClose }) => {
  const save = SaveManager.get();
  const [reels, setReels] = useState(['DUCK', 'BREAD', 'DUCK']);
  const [msg, setMsg] = useState('Spin with fictional Pond Coins only! 20 Coins per spin.');
  const [, setTick] = useState(0);

  const spin = () => {
    if (save.coins < 20) {
      setMsg('Not enough Coins! Blast more raccoons first.');
      return;
    }
    save.coins -= 20;
    const next = [
      SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
      SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
      SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
    ];
    setReels(next);
    SoundEngine.playSqueak();

    if (next[0] === next[1] && next[1] === next[2]) {
      save.coins += 180;
      save.bread += 40;
      SoundEngine.playRareLoot();
      setMsg('TRIPLE JACKPOT! +180 Coins & +40 Bread!');
    } else if (next[0] === next[1] || next[1] === next[2] || next[0] === next[2]) {
      save.coins += 45;
      setMsg('NICE PAIR! +45 Pond Coins!');
    } else {
      setMsg('Raccoons ate your bet! Spin again?');
    }
    SaveManager.save();
    setTick((t) => t + 1);
  };

  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-md rounded-2xl p-4 sm:p-6 text-center text-[#1a1109]">
        <div className="flex items-center justify-between border-b-3 border-[#1a1109] pb-2">
          <h2 className="font-comic text-xl sm:text-2xl text-[#7c3aed]">SECRET SEWER CASINO</h2>
          <button
            onClick={onClose}
            className="ink-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[#dc2626] text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs font-bold text-[#452710]">
          Fictional in-game currency only · Pond Coins: <span className="font-num">{save.coins}</span>
        </p>

        <div className="my-5 grid grid-cols-3 gap-3">
          {reels.map((r, i) => (
            <div key={i} className="ink-box-sm rounded-xl bg-[#fef08a] py-5 font-comic text-xl text-[#1a1109]">
              {r}
            </div>
          ))}
        </div>

        <div className="mb-4 text-sm font-bold text-[#b45309]">{msg}</div>

        <button
          onClick={spin}
          className="ink-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] py-3 font-comic text-2xl text-[#1a1109]"
        >
          <Coins className="h-5 w-5" /> SPIN SLOTS (20 COINS)
        </button>
      </div>
    </div>
  );
};

interface MerchantProps {
  onPick: (kind: 'heal' | 'ammo' | 'dmg') => void;
}

export const MerchantModal: React.FC<MerchantProps> = ({ onPick }) => {
  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-md rounded-2xl p-4 sm:p-6 text-center text-[#1a1109]">
        <h2 className="font-comic text-2xl sm:text-3xl text-[#0284c7]">TRENCHCOAT BEAVER’S STASH</h2>
        <p className="mt-1 text-xs font-bold text-[#452710]">
          "Psst! Don’t tell The Trash King I’m selling supplies to a duck. Pick one freebie!"
        </p>
        <div className="mt-5 flex flex-col gap-3">
          <button
            onClick={() => onPick('heal')}
            className="ink-btn rounded-xl bg-[#22c55e] py-3 font-comic text-xl"
          >
            FULL HP &amp; ARMOR REFILL
          </button>
          <button
            onClick={() => onPick('ammo')}
            className="ink-btn rounded-xl bg-[#facc15] py-3 font-comic text-xl"
          >
            INSTANT AMMO TOP-UP
          </button>
          <button
            onClick={() => onPick('dmg')}
            className="ink-btn flex items-center justify-center gap-2 rounded-xl bg-[#f97316] py-3 font-comic text-xl"
          >
            <Sparkles className="h-5 w-5" /> +25% DAMAGE BOOST
          </button>
        </div>
      </div>
    </div>
  );
};
