import React, { useEffect, useState } from 'react';
import { BOSSES } from '../game/data/enemies';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  bossId: string;
  onContinue: () => void;
}

export const BossIntroOverlay: React.FC<Props> = ({ bossId, onContinue }) => {
  const boss = BOSSES[bossId] || BOSSES['don_raccoone'];
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    const t1 = window.setTimeout(() => setCountdown(2), 950);
    const t2 = window.setTimeout(() => setCountdown(1), 1900);
    const t3 = window.setTimeout(() => setCountdown(0), 2850);
    const done = window.setTimeout(onContinue, 3450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(done);
    };
  }, [onContinue]);

  return (
    <div
      onClick={onContinue}
      className="safe-area-pad fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/80 p-2 sm:p-4"
    >
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y relative max-h-[94dvh] w-full max-w-2xl overflow-hidden rounded-2xl p-4 sm:p-6 text-center text-[#1a1109]">
        <div className="halftone-overlay pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-block -rotate-2 rounded-lg border-3 border-[#1a1109] bg-[#dc2626] px-3 py-0.5 font-comic text-base sm:text-xl text-white">
              BOSS APPROACHING!
            </span>
            {boss.featuredLevel && (
              <span className="inline-block rotate-1 rounded-lg border-3 border-[#1a1109] bg-[#facc15] px-2.5 py-0.5 font-comic text-sm sm:text-base text-[#1a1109]">
                LEVEL {boss.featuredLevel} SHOWDOWN
              </span>
            )}
          </div>

          <div className="my-2 sm:my-3 flex justify-center">
            <CartoonPortrait kind={boss.style} size={116} className="animate-float-slow" />
          </div>

          <h2 className="font-comic text-3xl sm:text-5xl text-[#ff7e1a] comic-stroke leading-none">
            {boss.name}
          </h2>
          <div className="mt-1 font-comic text-sm sm:text-lg text-[#452710]">"{boss.subtitle}"</div>

          <div className="mt-2.5 rounded-xl border-2 border-[#1a1109] bg-[#fff7ed] p-2.5 font-body text-xs sm:text-base font-bold text-[#1a1109]">
            "{boss.introQuote}"
          </div>

          {boss.abilities && boss.abilities.length > 0 && (
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {boss.abilities.slice(0, 3).map((ab) => (
                <span
                  key={ab}
                  className="rounded-lg border-2 border-[#1a1109] bg-[#fef08a] px-2 py-0.5 font-body text-[10px] sm:text-xs font-bold text-[#1a1109]"
                >
                  {ab}
                </span>
              ))}
            </div>
          )}

          {boss.weaknessTip && (
            <div className="mt-2 rounded-lg border-2 border-[#1a1109] bg-[#bbf7d0] px-3 py-1.5 font-body text-[11px] sm:text-xs font-bold text-[#14532d]">
              TIP: {boss.weaknessTip}
            </div>
          )}

          <div className="mt-3 flex items-center justify-center gap-3">
            <span className="inline-flex min-w-[110px] items-center justify-center rounded-xl border-3 border-[#1a1109] bg-[#ff7e1a] px-4 py-1.5 font-comic text-lg sm:text-2xl text-[#1a1109]">
              {countdown > 0 ? `FIGHT IN ${countdown}...` : 'FIGHT!!'}
            </span>
            <span className="font-comic text-xs sm:text-sm text-[#78350f]">TAP ANYWHERE TO SKIP</span>
          </div>
        </div>
      </div>
    </div>
  );
};
