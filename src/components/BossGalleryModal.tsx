import React, { useState } from 'react';
import { Award, ShieldAlert, Skull, Star, Swords, Trophy, X } from 'lucide-react';
import { BOSSES } from '../game/data/enemies';
import { COSMETICS } from '../game/data/characters';
import { WEAPONS_BY_ID } from '../game/data/weapons';
import { SaveManager } from '../game/save/SaveManager';
import { SoundEngine } from '../game/audio/SoundEngine';
import { DifficultyId } from '../game/types';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  onClose: () => void;
  onChallengeBoss: (mapId: string, bossId: string, difficulty: DifficultyId) => void;
}

export const BossGalleryModal: React.FC<Props> = ({ onClose, onChallengeBoss }) => {
  const save = SaveManager.get();
  const [group, setGroup] = useState<'featured' | 'classic'>('featured');

  const allBosses = Object.values(BOSSES);
  const featuredBosses = allBosses
    .filter((b) => Boolean(b.featuredLevel))
    .sort((a, b) => (a.featuredLevel || 0) - (b.featuredLevel || 0));
  const classicBosses = allBosses.filter((b) => !b.featuredLevel);
  const list = group === 'featured' ? featuredBosses : classicBosses;

  return (
    <div className="safe-area-pad fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-5">
      <div className="paper-bg ink-box animate-comic-pop flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl text-[#1a1109]">
        {/* Header */}
        <div className="wood-bg flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-3 border-[#1a1109] px-3 py-2.5 text-[#fef3c7] sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Skull className="h-5 w-5 shrink-0 text-[#facc15] sm:h-7 sm:w-7" />
            <div>
              <h2 className="truncate font-comic text-lg sm:text-3xl comic-stroke-sm">
                MOST WANTED BOSS GALLERY
              </h2>
              <div className="hidden text-xs font-bold text-[#fde68a] sm:block">
                Inspect every Trash Syndicate mastermind, unlock loot, or jump straight into a Boss Rematch!
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="ink-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#dc2626] text-white"
            aria-label="Close Boss Gallery"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex shrink-0 gap-2 border-b-3 border-[#1a1109] bg-[#dfd0a8] px-3 py-2 sm:px-5">
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              setGroup('featured');
            }}
            className={`ink-btn min-h-[40px] rounded-lg px-3 py-1.5 font-comic text-xs sm:text-sm ${
              group === 'featured' ? 'bg-[#ff7e1a] text-[#1a1109]' : 'bg-[#fef3c7] text-[#452710]'
            }`}
          >
            10 CAMPAIGN BOSSES (WORLDS 1-10)
          </button>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              setGroup('classic');
            }}
            className={`ink-btn min-h-[40px] rounded-lg px-3 py-1.5 font-comic text-xs sm:text-sm ${
              group === 'classic' ? 'bg-[#38bdf8] text-[#1a1109]' : 'bg-[#fef3c7] text-[#452710]'
            }`}
          >
            CLASSIC SYNDICATE BOSSES ({classicBosses.length})
          </button>
        </div>

        {/* Gallery Grid */}
        <div className="modal-scroll-y min-h-0 flex-1 p-3 sm:p-5 comic-scroll">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {list.map((boss) => {
              const rec = save.bossRecords[boss.id];
              const defeatedCount = rec?.defeatedCount || 0;
              const bestStars = rec?.bestStars || 0;
              const rewardWep = boss.rewardWeaponId ? WEAPONS_BY_ID[boss.rewardWeaponId] : null;
              const rewardCos = boss.rewardCosmeticId ? COSMETICS.find((c) => c.id === boss.rewardCosmeticId) : null;

              return (
                <div
                  key={boss.id}
                  className="ink-box-sm flex flex-col justify-between rounded-2xl bg-[#fff7ed] p-3.5 sm:p-4"
                >
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <div className="relative mx-auto shrink-0 sm:mx-0">
                        <CartoonPortrait kind={boss.style} size={108} />
                        {boss.featuredLevel && (
                          <span className="absolute -left-2 -top-2 rounded-lg border-2 border-[#1a1109] bg-[#facc15] px-2 py-0.5 font-comic text-xs text-[#1a1109]">
                            WORLD {boss.featuredLevel}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-comic text-2xl leading-none text-[#dc2626]">{boss.name}</h3>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`h-4 w-4 ${
                                  s <= bestStars ? 'fill-[#facc15] text-[#1a1109]' : 'text-[#a8a29e]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="text-xs font-bold text-[#78350f]">"{boss.subtitle}"</div>
                        <p className="mt-1.5 font-body text-xs font-semibold text-[#452710]">
                          {boss.description || boss.introQuote}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2 font-num text-[11px] font-bold">
                          <span className="rounded bg-[#fee2e2] px-2 py-0.5 text-[#991b1b]">HP {boss.hp}</span>
                          <span className="rounded bg-[#fef3c7] px-2 py-0.5 text-[#92400e]">
                            KO'd: {defeatedCount}x
                          </span>
                          {rec?.bestTimeSec ? (
                            <span className="rounded bg-[#dcfce7] px-2 py-0.5 text-[#166534]">
                              Best: {rec.bestTimeSec}s
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Special Moves List */}
                    {boss.abilities && boss.abilities.length > 0 && (
                      <div className="mt-3 rounded-xl border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">
                        <div className="mb-1 flex items-center gap-1 font-comic text-xs text-[#b45309]">
                          <ShieldAlert className="h-3.5 w-3.5" /> SIGNATURE MOVES
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {boss.abilities.map((ab) => (
                            <span
                              key={ab}
                              className="rounded border border-[#1a1109] bg-white px-2 py-0.5 text-[11px] font-bold text-[#1a1109]"
                            >
                              {ab}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Rewards */}
                    {(rewardWep || rewardCos) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#1a1109] bg-[#dcfce7] p-2 text-xs font-bold text-[#14532d]">
                        <Trophy className="h-4 w-4 shrink-0 text-[#ca8a04]" />
                        <span>
                          FIRST-CLEAR LOOT:{' '}
                          {[rewardWep?.name, rewardCos?.name].filter(Boolean).join(' + ')}
                        </span>
                        {defeatedCount > 0 && <Award className="h-4 w-4 text-[#16a34a]" />}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      SoundEngine.playQuack(1.05);
                      onChallengeBoss(boss.mapId, boss.id, save.selectedDifficulty);
                    }}
                    className="ink-btn mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ff7e1a] py-2 font-comic text-xl text-[#1a1109]"
                  >
                    <Swords className="h-5 w-5" /> CHALLENGE {boss.name.toUpperCase()} NOW!
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
