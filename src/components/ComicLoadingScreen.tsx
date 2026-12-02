import React, { useMemo } from 'react';
import { LOADING_TIPS } from '../game/data/storyAndQuips';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  progress: number;
}

export const ComicLoadingScreen: React.FC<Props> = ({ progress }) => {
  const tip = useMemo(() => LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)], []);
  const pct = Math.min(100, Math.round(progress * 100));

  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-[#23170d] p-2 sm:p-4">
      <div className="paper-bg ink-box modal-scroll-y relative max-h-[94dvh] w-full max-w-xl rounded-xl p-4 sm:p-6 text-[#1a1109]">
        <div className="flex items-center justify-between border-b-2 border-[#1a1109] pb-2 sm:pb-3">
          <span className="font-comic text-sm sm:text-lg text-[#dc2626]">ISSUE #01 · POND EDITION</span>
          <span className="font-num text-xs sm:text-sm font-bold">PRICE: 1 LOAF</span>
        </div>

        <div className="my-3 sm:my-5 flex flex-col items-center text-center">
          <div className="mb-2 sm:mb-3 flex items-center gap-3 sm:gap-4">
            <CartoonPortrait kind="quack_norris" size={72} className="animate-float-slow" />
            <span className="font-comic text-3xl sm:text-4xl text-[#dc2626] comic-stroke">VS.</span>
            <CartoonPortrait kind="don_raccoone" size={68} />
          </div>
          <h1 className="font-comic text-3xl sm:text-5xl text-[#ff7e1a] comic-stroke leading-none">
            DUCK AROUND &amp; FIND OUT
          </h1>
          <p className="mt-1.5 font-body text-xs sm:text-sm font-semibold text-[#452710]">
            Hand-inking cartoon raccoons &amp; polishing explosive sourdough...
          </p>
        </div>

        <div className="ink-box-sm h-7 w-full overflow-hidden rounded-lg bg-[#291a0d] p-1">
          <div
            className="h-full rounded bg-gradient-to-r from-[#ff7e1a] to-[#facc15] transition-all duration-150"
            style={{ width: `${Math.max(8, pct)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs font-bold">
          <span>LOADING ASSETS</span>
          <span className="font-num">{pct}%</span>
        </div>

        <div className="mt-5 rounded-lg border-2 border-dashed border-[#1a1109] bg-[#fff7ed] p-3 text-center text-sm font-semibold text-[#452710]">
          {tip}
        </div>
      </div>
    </div>
  );
};
