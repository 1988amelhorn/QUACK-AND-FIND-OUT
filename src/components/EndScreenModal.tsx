import React, { useMemo } from 'react';
import { Home, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/data/achievements';
import { BOSSES } from '../game/data/enemies';
import { DEATH_TITLES, VICTORY_FINALE_TEXT } from '../game/data/storyAndQuips';
import { RunResult } from '../game/GameBridge';
import { SoundEngine } from '../game/audio/SoundEngine';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  result: RunResult;
  onRetry: () => void;
  onNextLevel?: () => void;
  onReturnToCabin: () => void;
}

export const EndScreenModal: React.FC<Props> = ({ result, onRetry, onReturnToCabin, onNextLevel }) => {
  const deathCopy = useMemo(
    () => DEATH_TITLES[Math.floor(Math.random() * DEATH_TITLES.length)],
    []
  );

  const defeatedBoss = result.defeatedBossId ? BOSSES[result.defeatedBossId] : undefined;
  const stars = result.starsEarned || 0;

  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-xl rounded-2xl p-4 sm:p-6 text-center text-[#1a1109]">
        <div className="mb-2 sm:mb-3 flex items-center justify-center gap-3">
          <CartoonPortrait
            kind={result.victory ? 'quack_norris' : defeatedBoss?.style || 'don_raccoone'}
            size={84}
          />
          {result.victory && defeatedBoss && (
            <div className="relative">
              <div className="opacity-85 grayscale-[30%]">
                <CartoonPortrait kind={defeatedBoss.style} size={84} />
              </div>
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 -rotate-6 rounded border-2 border-[#1a1109] bg-[#dc2626] px-2 py-0.5 font-comic text-[10px] text-white whitespace-nowrap">
                QUACKED!
              </span>
            </div>
          )}
        </div>

        {result.victory && result.isCampaignFinale && (
          <div className="mb-1 inline-block rounded-full border-2 border-[#1a1109] bg-[#facc15] px-3 py-0.5 font-comic text-xs text-[#1a1109]">
            THE FINALE · POND REUNION
          </div>
        )}

        <h2
          className={`font-comic text-3xl sm:text-5xl comic-stroke leading-none ${
            result.victory ? 'text-[#22c55e]' : 'text-[#dc2626]'
          }`}
        >
          {result.victory
            ? result.isCampaignFinale
              ? VICTORY_FINALE_TEXT.headline
              : defeatedBoss?.featuredLevel
                ? 'BOSS QUACKED!'
                : 'POND LIBERATED!'
            : deathCopy.title}
        </h2>

        {result.victory && (
          <div className="mt-2 flex items-center justify-center gap-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-7 w-7 ${s <= stars ? 'fill-[#facc15] text-[#1a1109]' : 'text-[#a8a29e]'}`}
                />
              ))}
            </div>
            <span className="ink-box-sm rounded-lg bg-[#facc15] px-2.5 py-0.5 font-comic text-xl text-[#1a1109]">
              RANK {result.rating}
            </span>
          </div>
        )}

        <p className="mt-2 font-body text-sm font-bold text-[#452710]">
          {result.victory
            ? result.isCampaignFinale
              ? VICTORY_FINALE_TEXT.subhead
              : defeatedBoss?.defeatBanner || 'The Trash Syndicate scattered! Your bread & ducklings are safe—for now.'
            : deathCopy.subtitle}
        </p>

        {result.victory && result.isCampaignFinale && (
          <div className="mt-3 rounded-xl border-2 border-[#1a1109] bg-[#dcfce7] p-3 text-left">
            <div className="mb-2 flex items-center justify-center gap-2">
              <CartoonPortrait kind="duckling" size={40} />
              <CartoonPortrait kind="quack_norris" size={48} />
              <CartoonPortrait kind="duckling" size={40} />
            </div>
            <p className="font-body text-xs font-semibold text-[#14532d]">
              {VICTORY_FINALE_TEXT.epilogue}
            </p>
          </div>
        )}

        {/* Stats Breakdown */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-left font-num text-xs font-bold sm:grid-cols-3">
          <div className="ink-box-sm rounded-lg bg-[#fff7ed] p-2.5">Predators KO: {result.kills}</div>
          <div className="ink-box-sm rounded-lg bg-[#fff7ed] p-2.5">Golden Eggs: {result.goldenEggsCollected}</div>
          <div className="ink-box-sm rounded-lg bg-[#fff7ed] p-2.5">
            Time: {Math.floor(result.elapsedSec / 60)}:{String(result.elapsedSec % 60).padStart(2, '0')}
          </div>
          <div className="ink-box-sm rounded-lg bg-[#fef08a] p-2.5">Coins: +{result.coinsEarned}</div>
          <div className="ink-box-sm rounded-lg bg-[#fef08a] p-2.5">Bread: +{result.breadEarned}</div>
          <div className="ink-box-sm rounded-lg bg-[#bbf7d0] p-2.5">Ducklings: {result.ducklingsRescued}</div>
        </div>

        {result.newlyUnlockedRewards && (
          <div className="mt-4 rounded-xl border-2 border-[#1a1109] bg-[#bbf7d0] p-3 text-left">
            <div className="flex items-center gap-1.5 font-comic text-base text-[#15803d]">
              <Sparkles className="h-4 w-4" /> NEW BOSS LOOT UNLOCKED!
            </div>
            <div className="mt-1 flex flex-col gap-0.5 text-xs font-bold text-[#14532d]">
              {result.newlyUnlockedRewards.weaponName && (
                <span>NEW WEAPON: {result.newlyUnlockedRewards.weaponName}</span>
              )}
              {result.newlyUnlockedRewards.cosmeticName && (
                <span>NEW DUCK SKIN: {result.newlyUnlockedRewards.cosmeticName}</span>
              )}
            </div>
          </div>
        )}

        {result.newlyUnlockedAchievements.length > 0 && (
          <div className="mt-3 rounded-xl border-2 border-[#1a1109] bg-[#fde047] p-3 text-left">
            <div className="flex items-center gap-1.5 font-comic text-base">
              <Trophy className="h-4 w-4" /> NEW ACHIEVEMENTS UNLOCKED!
            </div>
            <div className="mt-1 text-xs font-bold">
              {result.newlyUnlockedAchievements
                .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name || id)
                .join(' · ')}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => {
              SoundEngine.playQuack(1.1);
              (onNextLevel || onRetry)();
            }}
            className="ink-btn flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#ff7e1a] py-3 font-comic text-2xl text-[#1a1109]"
          >
            {onNextLevel ? <>NEXT LEVEL ▶</> : <><RotateCcw className="h-5 w-5" /> PLAY AGAIN</>}
          </button>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              onReturnToCabin();
            }}
            className="ink-btn flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#f5e6c4] py-3 font-comic text-2xl text-[#1a1109]"
          >
            <Home className="h-5 w-5" /> BACK TO CABIN
          </button>
        </div>
      </div>
    </div>
  );
};
