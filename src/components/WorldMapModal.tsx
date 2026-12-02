import React, { useState } from 'react';
import { Check, Compass, Flag, HelpCircle, Lock, Minus, Plus, Skull, Star, Swords, Trophy, X } from 'lucide-react';
import { COSMETICS } from '../game/data/characters';
import { BOSSES } from '../game/data/enemies';
import { CAMPAIGN_MAPS, CLASSIC_POND_MAPS, MAPS } from '../game/data/maps';
import { WEAPONS_BY_ID } from '../game/data/weapons';
import { SaveManager } from '../game/save/SaveManager';
import { DIFFICULTY_CONFIGS, DifficultyId, MapDef, normalizeDifficulty } from '../game/types';
import { SoundEngine } from '../game/audio/SoundEngine';
import { CartoonPortrait } from './CartoonPortraits';

interface Props {
  onClose: () => void;
  onLaunchMap: (mapId: string, difficulty: DifficultyId) => void;
  onReplayBoss?: (mapId: string, bossId: string, difficulty: DifficultyId) => void;
}

export const WorldMapModal: React.FC<Props> = ({ onClose, onLaunchMap, onReplayBoss }) => {
  const save = SaveManager.get();
  const [regionTab, setRegionTab] = useState<'campaign' | 'classic'>('campaign');
  const [selectedMap, setSelectedMap] = useState<MapDef>(CAMPAIGN_MAPS[0] || MAPS[0]);
  const [difficulty, setDifficulty] = useState<DifficultyId>(normalizeDifficulty(save.selectedDifficulty));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ x: number; y: number } | null>(null);

  const isUnlocked = (m: MapDef) => save.unlockedMaps.includes(m.id);
  const isCompleted = (m: MapDef) => save.completedMaps.includes(m.id);
  const isHardUnlocked = (m: MapDef) => save.unlockedHardMaps.includes(m.id);

  const chooseDiff = (d: DifficultyId) => {
    const norm = normalizeDifficulty(d);
    setDifficulty(norm);
    save.selectedDifficulty = norm;
    SaveManager.save();
  };

  const selectedBoss = BOSSES[selectedMap.bossId];
  const rewardWeapon = selectedBoss?.rewardWeaponId ? WEAPONS_BY_ID[selectedBoss.rewardWeaponId] : null;
  const rewardCosmetic = selectedBoss?.rewardCosmeticId
    ? COSMETICS.find((c) => c.id === selectedBoss.rewardCosmeticId)
    : null;
  const bestScore = save.mapBestScores[selectedMap.id] || 0;
  const earnedStars = save.mapStars[selectedMap.id] || 0;

  return (
    <div className="safe-area-pad fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-5">
      <div className="paper-bg ink-box animate-comic-pop flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl text-[#1a1109]">
        {/* Header */}
        <div className="wood-bg flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-3 border-[#1a1109] px-3 py-2.5 text-[#fef3c7] sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Compass className="h-5 w-5 shrink-0 text-[#facc15] sm:h-7 sm:w-7" />
            <h2 className="truncate font-comic text-lg sm:text-3xl comic-stroke-sm">
              WORLD CAMPAIGN &amp; BOSS MAP
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {regionTab === 'classic' && (
              <>
                <button
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
                  className="ink-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5e6c4] text-[#1a1109]"
                  aria-label="Zoom Out"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(1.5, z + 0.15))}
                  className="ink-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5e6c4] text-[#1a1109]"
                  aria-label="Zoom In"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="ink-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#dc2626] text-white"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex shrink-0 gap-2 border-b-3 border-[#1a1109] bg-[#dfd0a8] px-3 py-2 sm:px-5">
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              setRegionTab('campaign');
              setSelectedMap(CAMPAIGN_MAPS[0] || MAPS[0]);
            }}
            className={`ink-btn min-h-[40px] rounded-lg px-3 py-1.5 font-comic text-xs sm:text-sm ${
              regionTab === 'campaign' ? 'bg-[#ff7e1a] text-[#1a1109]' : 'bg-[#fef3c7] text-[#452710]'
            }`}
          >
            10-WORLD BOSS CAMPAIGN
          </button>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              setRegionTab('classic');
              setSelectedMap(CLASSIC_POND_MAPS[0] || MAPS[0]);
            }}
            className={`ink-btn min-h-[40px] rounded-lg px-3 py-1.5 font-comic text-xs sm:text-sm ${
              regionTab === 'classic' ? 'bg-[#38bdf8] text-[#1a1109]' : 'bg-[#fef3c7] text-[#452710]'
            }`}
          >
            CLASSIC POND REGIONS ({CLASSIC_POND_MAPS.length})
          </button>
        </div>

        {/* Body Split */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          {regionTab === 'campaign' ? (
            /* Interactive Connected 10-World Boss Trail */
            <div className="modal-scroll-y relative flex-1 border-b-3 border-[#1a1109] bg-[#e9d5a1] p-3 sm:p-5 lg:border-b-0 lg:border-r-3 comic-scroll">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#1a1109] bg-[#fef3c7] px-3 py-2 text-xs font-bold text-[#452710]">
                <span>CLEAR EACH WORLD TO UNLOCK THE NEXT BOSS ARENA &amp; EXCLUSIVE LOOT!</span>
                <span className="font-num text-[#b45309]">
                  {CAMPAIGN_MAPS.filter((m) => isCompleted(m)).length}/{CAMPAIGN_MAPS.length} CLEARED
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CAMPAIGN_MAPS.map((m) => {
                  const unlocked = isUnlocked(m);
                  const done = isCompleted(m);
                  const active = selectedMap.id === m.id;
                  const boss = BOSSES[m.bossId];
                  const stars = save.mapStars[m.id] || 0;

                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        SoundEngine.playUiClick();
                        setSelectedMap(m);
                      }}
                      className={`ink-btn relative flex flex-col justify-between rounded-2xl p-3 text-left transition-transform ${
                        active ? 'ring-4 ring-[#dc2626] bg-[#fef08a]' : unlocked ? 'bg-[#fff7ed]' : 'bg-[#d6d3d1]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative shrink-0">
                          <div className={unlocked ? '' : 'opacity-65 grayscale-[35%]'}>
                            <CartoonPortrait kind={boss?.style || 'the_legend'} size={74} />
                          </div>
                          {!unlocked && (
                            <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1a1109] bg-[#452710] text-white">
                              <Lock className="h-3.5 w-3.5" />
                            </div>
                          )}
                          {done && (
                            <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1a1109] bg-[#22c55e] text-[#1a1109]">
                              <Check className="h-4 w-4 stroke-[3]" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="rounded border-2 border-[#1a1109] px-2 py-0.5 font-comic text-[11px] text-[#1a1109]"
                              style={{ backgroundColor: m.themeColor }}
                            >
                              WORLD {m.worldNumber || m.featuredCampaignLevel}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-3.5 w-3.5 ${
                                    s <= stars ? 'fill-[#facc15] text-[#1a1109]' : 'text-[#a8a29e]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="mt-1 font-comic text-lg leading-tight text-[#1a1109]">{m.name}</div>
                          <div className="text-[11px] font-bold text-[#dc2626]">BOSS: {boss?.name}</div>
                          <div className="mt-1 font-num text-[10px] font-bold text-[#78350f]">
                            DIFFICULTY: {'★'.repeat(m.starsRating || 3)}
                            {!unlocked && ' · LOCKED'}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Classic Pond Regions Pan/Zoom Treasure Map Canvas */
            <div
              className="relative h-52 shrink-0 cursor-grab overflow-hidden border-b-3 border-[#1a1109] bg-[#e5d09b] sm:h-64 lg:h-auto lg:flex-1 lg:border-b-0 lg:border-r-3 touch-none"
              onPointerDown={(e) => setDragging({ x: e.clientX - pan.x, y: e.clientY - pan.y })}
              onPointerMove={(e) => {
                if (!dragging) return;
                setPan({
                  x: Math.max(-900, Math.min(200, e.clientX - dragging.x)),
                  y: Math.max(-420, Math.min(180, e.clientY - dragging.y)),
                });
              }}
              onPointerUp={() => setDragging(null)}
              onPointerLeave={() => setDragging(null)}
            >
              <div
                className="relative h-[720px] w-[1440px] origin-top-left transition-transform duration-75"
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              >
                <svg viewBox="0 0 1440 720" className="h-full w-full">
                  <rect x="0" y="0" width="1440" height="720" fill="#d9be83" />
                  <path d="M 960 470 Q 1180 420 1440 540 L 1440 720 L 920 720 Z" fill="#67b8d6" stroke="#1a1109" strokeWidth="4" />
                  <ellipse cx="1100" cy="585" rx="95" ry="62" fill="#84cc16" stroke="#1a1109" strokeWidth="4" />
                  <path d="M 0 560 Q 250 480 450 560 T 950 480" fill="none" stroke="#38bdf8" strokeWidth="26" strokeLinecap="round" />
                  <path d="M 0 560 Q 250 480 450 560 T 950 480" fill="none" stroke="#1a1109" strokeWidth="3" strokeDasharray="8 6" />
                  <polygon points="780,190 835,90 890,190" fill="#e2e8f0" stroke="#1a1109" strokeWidth="4" />
                  <polygon points="850,195 920,75 985,195" fill="#cbd5e1" stroke="#1a1109" strokeWidth="4" />

                  {CLASSIC_POND_MAPS.map((m) => {
                    if (!m.unlockPrevMap) return null;
                    const prev = CLASSIC_POND_MAPS.find((p) => p.id === m.unlockPrevMap);
                    if (!prev) return null;
                    return (
                      <line
                        key={m.id}
                        x1={prev.worldX}
                        y1={prev.worldY}
                        x2={m.worldX}
                        y2={m.worldY}
                        stroke="#78350f"
                        strokeWidth="5"
                        strokeDasharray="10 8"
                      />
                    );
                  })}
                </svg>

                {CLASSIC_POND_MAPS.map((m) => {
                  const unlocked = isUnlocked(m);
                  const done = isCompleted(m);
                  const active = selectedMap.id === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        SoundEngine.playUiClick();
                        setSelectedMap(m);
                      }}
                      style={{ left: m.worldX, top: m.worldY }}
                      className={`ink-btn absolute -translate-x-1/2 -translate-y-1/2 rounded-xl px-3 py-2 text-left transition-transform ${
                        active ? 'scale-110 ring-4 ring-[#dc2626]' : ''
                      } ${unlocked ? 'bg-[#fef3c7]' : 'bg-[#a8a29e]'}`}
                    >
                      <div className="flex items-center gap-1.5">
                        {done ? (
                          <Flag className="h-4 w-4 text-[#16a34a]" />
                        ) : unlocked ? (
                          <Skull className="h-4 w-4 text-[#dc2626]" />
                        ) : m.isSecret ? (
                          <HelpCircle className="h-4 w-4 text-[#452710]" />
                        ) : (
                          <Lock className="h-4 w-4 text-[#452710]" />
                        )}
                        <span className="font-comic text-sm text-[#1a1109] whitespace-nowrap">
                          {unlocked ? `${m.index}. ${m.name}` : m.isSecret ? '??? Secret Island' : `${m.index}. Locked`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Right/Bottom Panel: Region Quick Picker + Wanted Poster & Launch */}
          <div className="paper-bg modal-scroll-y flex min-h-0 flex-1 flex-col justify-between p-3.5 sm:p-5 lg:w-[390px] lg:flex-none comic-scroll">
            <div>
              {regionTab === 'classic' && (
                <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
                  {CLASSIC_POND_MAPS.map((m) => {
                    const unlocked = isUnlocked(m);
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          SoundEngine.playUiClick();
                          setSelectedMap(m);
                        }}
                        className={`ink-btn shrink-0 rounded-lg px-2.5 py-1.5 font-comic text-xs ${
                          selectedMap.id === m.id ? 'bg-[#ff7e1a] text-[#1a1109]' : unlocked ? 'bg-[#fef3c7]' : 'bg-[#d6d3d1]'
                        }`}
                      >
                        {m.index}. {unlocked ? m.name : 'Locked'}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="font-comic text-xs sm:text-sm text-[#dc2626]">
                  {selectedMap.worldNumber
                    ? `WORLD ${selectedMap.worldNumber}`
                    : selectedMap.featuredCampaignLevel
                      ? `LEVEL ${selectedMap.featuredCampaignLevel}`
                      : `REGION #${selectedMap.index}`}{' '}
                  · {isCompleted(selectedMap) ? 'CLEARED' : isUnlocked(selectedMap) ? 'HOSTILE' : 'LOCKED'}
                </span>
                <div className="flex items-center gap-1.5">
                  {save.mapRatings[selectedMap.id] && (
                    <span className="rounded border border-[#1a1109] bg-[#facc15] px-1.5 py-0.5 font-comic text-[10px] text-[#1a1109]">
                      RANK {save.mapRatings[selectedMap.id]}
                    </span>
                  )}
                  {save.mapBestTimesSec[selectedMap.id] && (
                    <span className="font-num text-[11px] font-bold text-[#0284c7]">
                      {save.mapBestTimesSec[selectedMap.id]}s
                    </span>
                  )}
                  {bestScore > 0 && <span className="font-num text-[11px] font-bold text-[#15803d]">BEST {bestScore}</span>}
                  {earnedStars > 0 && <span className="font-num text-[11px] font-bold text-[#ca8a04]">{'★'.repeat(earnedStars)}</span>}
                </div>
              </div>

              <h3 className="mt-1 font-comic text-2xl sm:text-3xl text-[#1a1109]">{selectedMap.name}</h3>
              <div className="font-body text-sm font-bold text-[#78350f]">{selectedMap.subtitle}</div>
              <p className="mt-2 font-body text-xs sm:text-sm font-medium text-[#452710]">{selectedMap.description}</p>

              {/* Wanted Poster Boss Info */}
              {selectedBoss && (
                <div className="ink-box-sm mt-3 flex items-center gap-3 rounded-xl bg-[#fff7ed] p-2.5">
                  <CartoonPortrait kind={selectedBoss.style} size={58} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="font-comic text-sm text-[#dc2626] truncate">
                      BOSS: {selectedBoss.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#452710]">"{selectedBoss.subtitle}"</div>
                    <div className="mt-1 text-[11px] font-semibold text-[#1a1109]">{selectedMap.objectiveText}</div>
                  </div>
                </div>
              )}

              {/* Unlockable Rewards Preview */}
              {(rewardWeapon || rewardCosmetic) && (
                <div className="mt-2.5 flex items-center gap-2 rounded-xl border-2 border-[#1a1109] bg-[#dcfce7] p-2 text-[11px] font-bold text-[#14532d]">
                  <Trophy className="h-4 w-4 shrink-0 text-[#ca8a04]" />
                  <span>
                    REWARDS: {[rewardWeapon?.name, rewardCosmetic?.name].filter(Boolean).join(' + ')}
                  </span>
                </div>
              )}

              {/* Difficulty Selector */}
              <div className="mt-3">
                <div className="mb-1.5 font-comic text-base text-[#1a1109]">DIFFICULTY</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.values(DIFFICULTY_CONFIGS).map((d) => {
                    const lockedNightmare = d.id === 'ducking_nightmare' && !isHardUnlocked(selectedMap);
                    const active = normalizeDifficulty(difficulty) === d.id;
                    return (
                      <button
                        key={d.id}
                        disabled={lockedNightmare}
                        onClick={() => chooseDiff(d.id)}
                        className={`ink-btn rounded-lg px-2 py-1.5 font-comic text-[11px] leading-tight ${
                          active
                            ? 'bg-[#ff7e1a] text-[#1a1109]'
                            : lockedNightmare
                              ? 'bg-[#d6d3d1] text-[#78716c] opacity-60'
                              : 'bg-[#fef3c7] text-[#1a1109]'
                        }`}
                      >
                        {lockedNightmare ? 'Clear First' : d.name}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 text-[11px] font-semibold text-[#452710]">
                  {DIFFICULTY_CONFIGS[normalizeDifficulty(difficulty)].tagline}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {isUnlocked(selectedMap) ? (
                <>
                  <button
                    onClick={() => {
                      SoundEngine.playQuack(1.1);
                      onLaunchMap(selectedMap.id, difficulty);
                    }}
                    className="ink-btn min-h-[48px] w-full rounded-xl bg-[#22c55e] py-3 font-comic text-xl sm:text-2xl text-[#1a1109]"
                  >
                    DEPLOY TO {selectedMap.name.toUpperCase()}!
                  </button>
                  {onReplayBoss && selectedBoss && (
                    <button
                      onClick={() => {
                        SoundEngine.playQuack(0.95);
                        onReplayBoss(selectedMap.id, selectedBoss.id, difficulty);
                      }}
                      className="ink-btn flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] py-2 font-comic text-base text-[#1a1109]"
                    >
                      <Swords className="h-4 w-4" /> DIRECT BOSS FIGHT: {selectedBoss.name}
                    </button>
                  )}
                </>
              ) : (
                <div className="ink-box-sm rounded-xl bg-[#d6d3d1] p-3 text-center font-comic text-sm text-[#452710]">
                  DEFEAT WORLD {(selectedMap.worldNumber || selectedMap.featuredCampaignLevel || selectedMap.index || 2) - 1} TO UNLOCK!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
