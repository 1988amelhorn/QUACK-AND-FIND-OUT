import React, { useState } from 'react';
import { Award, Check, Crosshair, FlaskConical, Heart, Shield, Shirt, ShoppingBag, Trophy, Users, X } from 'lucide-react';
import { ABILITIES } from '../game/data/abilities';
import { ACHIEVEMENTS } from '../game/data/achievements';
import { CHARACTERS, CHARACTERS_BY_ID, COSMETICS } from '../game/data/characters';
import { PERM_UPGRADES } from '../game/data/upgrades';
import { WEAPONS, WEAPONS_BY_ID } from '../game/data/weapons';
import { SaveManager } from '../game/save/SaveManager';
import { SoundEngine } from '../game/audio/SoundEngine';
import { GameBridge } from '../game/GameBridge';
import { CartoonPortrait } from './CartoonPortraits';

export type HqTab = 'sanctuary' | 'weapons' | 'lab' | 'characters' | 'outfits' | 'achievements';

interface Props {
  initialTab?: HqTab;
  onClose: () => void;
  onStartPractice: () => void;
  onPlayStory: () => void;
  onOpenBossGallery?: () => void;
}

export const HeadquartersModal: React.FC<Props> = ({ initialTab = 'sanctuary', onClose, onStartPractice, onPlayStory, onOpenBossGallery }) => {
  const [tab, setTab] = useState<HqTab>(initialTab);
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const save = SaveManager.get();
  const hqTier = Math.min(4, 1 + Math.floor(save.completedMaps.length / 2));

  const buyWeapon = (id: string, coins: number, bread: number) => {
    if (save.coins < coins || save.bread < bread) return;
    save.coins -= coins;
    save.bread -= bread;
    save.unlockedWeapons.push(id);
    save.selectedWeapon = id;
    SaveManager.evaluateAchievements();
    SaveManager.save();
    SoundEngine.playRareLoot();
    refresh();
  };

  const buyAbility = (id: string, bread: number) => {
    if (save.bread < bread) return;
    save.bread -= bread;
    save.unlockedAbilities.push(id);
    save.abilityLevels[id] = 1;
    save.selectedAbility = id;
    SaveManager.save();
    SoundEngine.playRareLoot();
    refresh();
  };

  const upgradeAbility = (id: string) => {
    const lvl = save.abilityLevels[id] || 1;
    const cost = lvl * 25;
    if (lvl >= 5 || save.bread < cost) return;
    save.bread -= cost;
    save.abilityLevels[id] = lvl + 1;
    SaveManager.save();
    SoundEngine.playUiClick();
    refresh();
  };

  const buyPermUpgrade = (id: string, cost: number, maxLevel: number) => {
    const lvl = save.permUpgrades[id] || 0;
    if (lvl >= maxLevel || save.bread < cost) return;
    save.bread -= cost;
    save.permUpgrades[id] = lvl + 1;
    SaveManager.save();
    SoundEngine.playRareLoot();
    refresh();
  };

  const buyCharacter = (id: string, coins: number) => {
    if (save.coins < coins) return;
    save.coins -= coins;
    save.unlockedCharacters.push(id);
    save.selectedCharacter = id;
    SaveManager.evaluateAchievements();
    SaveManager.save();
    GameBridge.refreshCosmeticsInPhaser();
    SoundEngine.playQuack(1.1);
    refresh();
  };

  const buyCosmetic = (id: string, slot: 'hat' | 'glasses' | 'outfit' | 'skin', coins: number) => {
    if (!save.unlockedCosmetics.includes(id)) {
      if (save.coins < coins) return;
      save.coins -= coins;
      save.unlockedCosmetics.push(id);
    }
    save.equippedCosmetics[slot] = save.equippedCosmetics[slot] === id ? null : id;
    SaveManager.evaluateAchievements();
    SaveManager.save();
    GameBridge.refreshCosmeticsInPhaser();
    SoundEngine.playUiClick();
    refresh();
  };

  return (
    <div className="safe-area-pad fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-5">
      <div className="paper-bg ink-box animate-comic-pop flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl text-[#1a1109]">
        {/* Top Wood Header */}
        <div className="wood-bg flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-3 border-[#1a1109] px-3 py-2.5 text-[#fef3c7] sm:px-5 sm:py-3">
          <div className="min-w-0">
            <h2 className="truncate font-comic text-lg sm:text-3xl comic-stroke-sm">
              QUACK BUNKER HQ · TIER {hqTier}
            </h2>
            <div className="hidden text-xs font-bold text-[#fde68a] sm:block">
              Upgrades visibly as you rescue ducklings &amp; liberate ponds!
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="ink-box-sm rounded-lg bg-[#fef3c7] px-2.5 py-1 font-num text-[11px] sm:text-sm font-bold text-[#1a1109]">
              B:{save.bread} · C:{save.coins} · GD:{save.goldenDucks}
            </div>
            <button
              onClick={onClose}
              className="ink-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#dc2626] text-white"
              aria-label="Close HQ"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (Horizontally scrollable on narrow phones) */}
        <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b-3 border-[#1a1109] bg-[#dfd0a8] px-3 py-2 sm:flex-wrap sm:px-4">
          {(
            [
              { id: 'sanctuary', label: 'HQ & Sanctuary', icon: Heart },
              { id: 'weapons', label: 'Armory & Abilities', icon: ShoppingBag },
              { id: 'lab', label: 'Upgrade Lab', icon: FlaskConical },
              { id: 'characters', label: 'Characters', icon: Users },
              { id: 'outfits', label: 'Outfit Shop', icon: Shirt },
              { id: 'achievements', label: 'Trophies & Stats', icon: Trophy },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  SoundEngine.playUiClick();
                  setTab(t.id);
                }}
                className={`ink-btn flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-comic text-xs sm:text-sm whitespace-nowrap ${
                  tab === t.id ? 'bg-[#ff7e1a] text-[#1a1109]' : 'bg-[#fef3c7] text-[#452710]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="modal-scroll-y min-h-0 flex-1 p-3 sm:p-5 comic-scroll">
          {tab === 'sanctuary' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="ink-box-sm rounded-xl bg-[#86efac]/35 p-5 lg:col-span-2">
                <h3 className="font-comic text-2xl text-[#15803d]">
                  DUCKLING RESCUE SANCTUARY (HQ LEVEL {hqTier})
                </h3>
                <p className="mt-1 text-sm font-semibold text-[#452710]">
                  Rescued Ducklings living safely at the pond: <span className="font-num font-bold">{save.stats.ducklingsRescued}</span>
                </p>

                <div className="mt-4 flex flex-wrap gap-3 rounded-xl border-2 border-[#1a1109] bg-[#bae6fd]/60 p-4">
                  {save.stats.ducklingsRescued === 0 ? (
                    <div className="text-sm font-bold text-[#452710]">
                      No ducklings rescued yet! Play Peaceful Pond and break open cages to bring them home.
                    </div>
                  ) : (
                    Array.from({ length: Math.min(18, save.stats.ducklingsRescued) }).map((_, i) => (
                      <div key={i} className="flex flex-col items-center">
                        <CartoonPortrait kind="duckling" size={48} />
                        <span className="font-num text-[10px] font-bold">#{i + 1}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={onPlayStory}
                    className="ink-btn rounded-xl bg-[#22c55e] px-5 py-3 font-comic text-xl text-[#1a1109]"
                  >
                    MISSION SELECTION
                  </button>
                  <button
                    onClick={onStartPractice}
                    className="ink-btn flex items-center gap-2 rounded-xl bg-[#38bdf8] px-5 py-3 font-comic text-xl text-[#1a1109]"
                  >
                    <Crosshair className="h-5 w-5" /> TARGET PRACTICE RANGE
                  </button>
                  {onOpenBossGallery && (
                    <button
                      onClick={onOpenBossGallery}
                      className="ink-btn flex items-center gap-2 rounded-xl bg-[#f472b6] px-5 py-3 font-comic text-xl text-[#1a1109]"
                    >
                      <Trophy className="h-5 w-5" /> BOSS GALLERY
                    </button>
                  )}
                </div>
              </div>

              <div className="ink-box-sm rounded-xl bg-[#fff7ed] p-5">
                <h3 className="font-comic text-2xl text-[#b45309]">ACTIVE LOADOUT</h3>
                <div className="mt-3 flex items-center gap-3">
                  <CartoonPortrait kind={save.selectedCharacter} size={72} />
                  <div>
                    <div className="font-comic text-xl">{CHARACTERS_BY_ID[save.selectedCharacter]?.name || 'Pete'}</div>
                    <div className="text-xs font-bold text-[#452710]">
                      Weapon: {WEAPONS_BY_ID[save.selectedWeapon]?.name}
                    </div>
                    <div className="text-xs font-bold text-[#452710]">
                      Ability: {ABILITIES.find((a) => a.id === save.selectedAbility)?.name}
                    </div>
                  </div>
                </div>
                {save.newGamePlusLevel > 0 && (
                  <div className="mt-4 rounded-lg border-2 border-[#1a1109] bg-[#facc15] p-2 text-center font-comic text-sm">
                    NEW GAME+ TIER {save.newGamePlusLevel} ACTIVE!
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'weapons' && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 font-comic text-2xl text-[#dc2626]">WEAPON BUNKER &amp; COLLECTION ({save.unlockedWeapons.length}/{WEAPONS.length})</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {WEAPONS.map((w) => {
                    const owned = save.unlockedWeapons.includes(w.id);
                    const equipped = save.selectedWeapon === w.id;
                    return (
                      <div key={w.id} className={`ink-box-sm flex flex-col justify-between rounded-xl p-4 ${equipped ? 'bg-[#fef08a]' : 'bg-[#fff7ed]'}`}>
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-comic text-xl">{w.name}</span>
                            <span className="font-num text-[11px] font-bold uppercase text-[#78350f]">{w.rarity}</span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#452710]">{w.description}</p>
                          <div className="mt-2 text-[11px] font-bold text-[#b45309]">
                            Evolves into: {w.evolvedName} · Alt: {w.secondaryName}
                          </div>
                          {w.unlockRequirement && !owned && (
                            <div className="mt-1.5 inline-block rounded border border-[#1a1109] bg-[#fde68a] px-2 py-0.5 text-[10px] font-bold text-[#92400e]">
                              FREE REWARD: {w.unlockRequirement}
                            </div>
                          )}
                        </div>
                        <div className="mt-3">
                          {owned ? (
                            <button
                              onClick={() => {
                                save.selectedWeapon = w.id;
                                SaveManager.save();
                                SoundEngine.playUiClick();
                                refresh();
                              }}
                              className={`ink-btn w-full rounded-lg py-1.5 font-comic text-sm ${
                                equipped ? 'bg-[#22c55e] text-[#1a1109]' : 'bg-[#e5e7eb] text-[#1a1109]'
                              }`}
                            >
                              {equipped ? 'EQUIPPED' : 'EQUIP WEAPON'}
                            </button>
                          ) : (
                            <button
                              disabled={save.coins < w.costCoins || save.bread < w.costBread}
                              onClick={() => buyWeapon(w.id, w.costCoins, w.costBread)}
                              className="ink-btn w-full rounded-lg bg-[#ff7e1a] py-1.5 font-comic text-sm text-[#1a1109] disabled:opacity-50"
                            >
                              BUY ({w.costCoins} Coins · {w.costBread} Bread)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-comic text-2xl text-[#1d4ed8]">SPECIAL DUCK ABILITIES [Q]</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {ABILITIES.map((a) => {
                    const owned = save.unlockedAbilities.includes(a.id);
                    const equipped = save.selectedAbility === a.id;
                    const lvl = save.abilityLevels[a.id] || 1;
                    return (
                      <div key={a.id} className={`ink-box-sm flex flex-col justify-between rounded-xl p-4 ${equipped ? 'bg-[#bae6fd]' : 'bg-[#fff7ed]'}`}>
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-comic text-lg">{a.name}</span>
                            {owned && <span className="font-num text-xs font-bold">LVL {lvl}/5</span>}
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#452710]">{a.description}</p>
                        </div>
                        <div className="mt-3 flex gap-2">
                          {owned ? (
                            <>
                              <button
                                onClick={() => {
                                  save.selectedAbility = a.id;
                                  SaveManager.save();
                                  SoundEngine.playUiClick();
                                  refresh();
                                }}
                                className={`ink-btn flex-1 rounded-lg py-1.5 font-comic text-xs ${equipped ? 'bg-[#22c55e]' : 'bg-[#e5e7eb]'}`}
                              >
                                {equipped ? 'ACTIVE' : 'SELECT'}
                              </button>
                              {lvl < 5 && (
                                <button
                                  disabled={save.bread < lvl * 25}
                                  onClick={() => upgradeAbility(a.id)}
                                  className="ink-btn rounded-lg bg-[#facc15] px-2.5 py-1.5 font-comic text-xs disabled:opacity-50"
                                >
                                  UP ({lvl * 25}B)
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              disabled={save.bread < a.unlockCostBread}
                              onClick={() => buyAbility(a.id, a.unlockCostBread)}
                              className="ink-btn w-full rounded-lg bg-[#38bdf8] py-1.5 font-comic text-xs disabled:opacity-50"
                            >
                              UNLOCK ({a.unlockCostBread} Bread)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'lab' && (
            <div>
              <h3 className="mb-3 font-comic text-2xl text-[#7c3aed]">PROFESSOR QUACK’S PERMANENT UPGRADE LAB</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {PERM_UPGRADES.map((u) => {
                  const lvl = save.permUpgrades[u.id] || 0;
                  const cost = (lvl + 1) * u.baseCostBread;
                  const maxed = lvl >= u.maxLevel;
                  return (
                    <div key={u.id} className="ink-box-sm flex flex-col justify-between rounded-xl bg-[#fff7ed] p-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-comic text-xl">{u.name}</span>
                          <span className="font-num text-xs font-bold text-[#7c3aed]">LVL {lvl}/{u.maxLevel}</span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#452710]">{u.description}</p>
                        <div className="mt-2 font-num text-xs font-bold text-[#15803d]">{u.perLevelBonus}</div>
                      </div>
                      <button
                        disabled={maxed || save.bread < cost}
                        onClick={() => buyPermUpgrade(u.id, cost, u.maxLevel)}
                        className="ink-btn mt-4 w-full rounded-lg bg-[#facc15] py-2 font-comic text-sm text-[#1a1109] disabled:opacity-50"
                      >
                        {maxed ? 'MAXED OUT!' : `UPGRADE (${cost} Bread)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'characters' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {CHARACTERS.map((c) => {
                const owned = save.unlockedCharacters.includes(c.id);
                const selected = save.selectedCharacter === c.id;
                return (
                  <div key={c.id} className={`ink-box-sm flex flex-col justify-between rounded-xl p-4 ${selected ? 'bg-[#fef08a]' : 'bg-[#fff7ed]'}`}>
                    <div className="flex items-start gap-3">
                      <CartoonPortrait kind={c.id} size={64} className="shrink-0" />
                      <div>
                        <div className="font-comic text-xl leading-tight">{c.name}</div>
                        <div className="text-[11px] font-bold text-[#b45309]">{c.title}</div>
                        <p className="mt-1 text-xs font-semibold text-[#452710]">{c.description}</p>
                        <div className="mt-1.5 flex flex-wrap gap-2 font-num text-[11px] font-bold">
                          <span className="flex items-center gap-0.5"><Heart className="h-3 w-3 text-[#dc2626]" />{c.maxHp}</span>
                          <span className="flex items-center gap-0.5"><Shield className="h-3 w-3 text-[#2563eb]" />{c.armor}</span>
                          <span>DMG {Math.round(c.damageMult * 100)}%</span>
                          {c.scale && c.scale > 1.1 && (
                            <span className="rounded bg-[#fde047] px-1 text-[10px] text-[#1a1109]">GIANT</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      {owned ? (
                        <button
                          onClick={() => {
                            save.selectedCharacter = c.id;
                            SaveManager.save();
                            GameBridge.refreshCosmeticsInPhaser();
                            SoundEngine.playQuack(c.scale && c.scale > 1.1 ? 0.78 : 1.1);
                            refresh();
                          }}
                          className={`ink-btn w-full rounded-lg py-1.5 font-comic text-sm ${selected ? 'bg-[#22c55e]' : 'bg-[#e5e7eb]'}`}
                        >
                          {selected ? 'SELECTED HERO' : 'SELECT DUCK'}
                        </button>
                      ) : (
                        <button
                          disabled={save.coins < c.unlockCoins}
                          onClick={() => buyCharacter(c.id, c.unlockCoins)}
                          className="ink-btn w-full rounded-lg bg-[#a855f7] py-1.5 font-comic text-sm text-white disabled:opacity-55"
                        >
                          {save.coins >= c.unlockCoins
                            ? `UNLOCK NOW (${c.unlockCoins} Coins)`
                            : `UNLOCK AT ${c.unlockCoins} COINS (${save.coins}/${c.unlockCoins})`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'outfits' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {COSMETICS.map((item) => {
                const owned = save.unlockedCosmetics.includes(item.id);
                const equipped = save.equippedCosmetics[item.slot] === item.id;
                return (
                  <div key={item.id} className={`ink-box-sm flex flex-col justify-between rounded-xl p-4 ${equipped ? 'bg-[#fef08a]' : 'bg-[#fff7ed]'}`}>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-comic text-xl">{item.name}</span>
                        <span className={`rounded border border-[#1a1109] px-1.5 py-0.5 font-num text-[10px] font-bold uppercase ${
                          item.slot === 'skin' ? 'bg-[#fde047] text-[#1a1109]' : 'bg-[#fef3c7] text-[#78350f]'
                        }`}>
                          {item.slot === 'skin' ? 'PETE SKIN' : item.slot}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#452710]">{item.description}</p>
                      {item.unlockCondition && !owned && (
                        <div className="mt-1.5 inline-block rounded border border-[#1a1109] bg-[#fde68a] px-2 py-0.5 text-[10px] font-bold text-[#92400e]">
                          MILESTONE: {item.unlockCondition}
                        </div>
                      )}
                    </div>
                    <button
                      disabled={!owned && save.coins < item.costCoins}
                      onClick={() => buyCosmetic(item.id, item.slot, item.costCoins)}
                      className={`ink-btn mt-3 w-full rounded-lg py-1.5 font-comic text-sm ${
                        equipped ? 'bg-[#22c55e]' : owned ? 'bg-[#e5e7eb]' : 'bg-[#ff7e1a]'
                      } disabled:opacity-50`}
                    >
                      {equipped ? 'EQUIPPED (CLICK TO REMOVE)' : owned ? 'EQUIP' : `BUY (${item.costCoins} Coins)`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="space-y-6">
              {/* Career Stats */}
              <div className="ink-box-sm rounded-xl bg-[#fff7ed] p-4">
                <h3 className="mb-3 font-comic text-2xl text-[#b45309]">POND COMBAT STATISTICS</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-num text-xs font-bold">
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Total Kills: {save.stats.totalKills}</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Raccoons Defeated: {save.stats.raccoonsDefeated}</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Bosses Defeated: {save.stats.bossesDefeated}</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Ducklings Rescued: {save.stats.ducklingsRescued}</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Highest Wave: {save.stats.highestWave}</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Best Survival: {save.stats.longestSurvivalSec}s</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Biggest Hit: {save.stats.highestDamage}</div>
                  <div className="rounded-lg border-2 border-[#1a1109] bg-[#fef3c7] p-2.5">Secrets Found: {save.stats.secretsFound}</div>
                </div>
                <div className="mt-3 text-xs font-bold text-[#452710]">
                  Favorite Weapon: {WEAPONS_BY_ID[SaveManager.getFavoriteWeaponId()]?.name || 'Quack-47'} · Playtime: {Math.floor(save.stats.totalPlaytimeSec / 60)}m {save.stats.totalPlaytimeSec % 60}s
                </div>
              </div>

              {/* Achievement Board */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = save.achievements.includes(ach.id);
                  return (
                    <div key={ach.id} className={`ink-box-sm flex items-center justify-between rounded-xl p-3.5 ${unlocked ? 'bg-[#bbf7d0]' : 'bg-[#e7e5e4]'}`}>
                      <div className="flex items-center gap-3">
                        {ach.portraitStyle ? (
                          <div className={unlocked ? '' : 'opacity-70 grayscale-[45%]'}>
                            <CartoonPortrait kind={ach.portraitStyle} size={46} />
                          </div>
                        ) : (
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#1a1109] ${unlocked ? 'bg-[#facc15]' : 'bg-[#a8a29e]'}`}>
                            {unlocked ? <Check className="h-5 w-5" /> : <Award className="h-5 w-5" />}
                          </div>
                        )}
                        <div>
                          <div className="font-comic text-lg">{ach.name}</div>
                          <div className="text-xs font-semibold text-[#452710]">{ach.description}</div>
                        </div>
                      </div>
                      <span className="font-num text-xs font-bold text-[#b45309]">+{ach.rewardCoins}c</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
