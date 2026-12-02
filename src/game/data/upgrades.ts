import { UpgradeDef } from '../types';

export const UPGRADES: UpgradeDef[] = [
  { id: 'dmg_common', name: 'Spicy Breadcrumbs', description: '+15% weapon damage across all attacks.', rarity: 'common', statKey: 'damage', value: 0.15, synergyTag: 'damage', icon: 'bread' },
  { id: 'dmg_rare', name: 'Double-Baked Baguette', description: '+28% weapon damage & crisp impact.', rarity: 'rare', statKey: 'damage', value: 0.28, synergyTag: 'damage', icon: 'sword' },
  { id: 'dmg_mythic', name: 'Golden Sourdough Core', description: '+55% damage and massive knockback!', rarity: 'mythical', statKey: 'damage', value: 0.55, synergyTag: 'damage', icon: 'crown' },
  { id: 'fr_common', name: 'Trigger-Happy Webs', description: '+16% faster firing & reload speed.', rarity: 'common', statKey: 'fireRate', value: 0.16, synergyTag: 'fireRate', icon: 'bolt' },
  { id: 'fr_epic', name: 'Espresso Pond Water', description: '+35% firing speed. Quack Norris blinks never.', rarity: 'epic', statKey: 'fireRate', value: 0.35, synergyTag: 'fireRate', icon: 'zap' },
  { id: 'spd_common', name: 'Turbo Waddle', description: '+15% movement speed on land and water.', rarity: 'common', statKey: 'moveSpeed', value: 0.15, synergyTag: 'moveSpeed', icon: 'feather' },
  { id: 'spd_rare', name: 'Greased Tailfeathers', description: '+25% speed and quicker dodge roll recovery.', rarity: 'rare', statKey: 'moveSpeed', value: 0.25, synergyTag: 'moveSpeed', icon: 'wind' },
  { id: 'proj_uncommon', name: 'Twin-Bill Barrel', description: '+1 extra projectile fired per shot.', rarity: 'uncommon', statKey: 'projectiles', value: 1, synergyTag: 'projectiles', icon: 'layers' },
  { id: 'proj_legendary', name: 'Flock Barrage', description: '+2 extra projectiles per shot!', rarity: 'legendary', statKey: 'projectiles', value: 2, synergyTag: 'projectiles', icon: 'sparkles' },
  { id: 'rico_uncommon', name: 'Rubberized Shells', description: 'Bullets ricochet +1 time off walls and obstacles.', rarity: 'uncommon', statKey: 'ricochet', value: 1, synergyTag: 'ricochet', icon: 'repeat' },
  { id: 'rico_epic', name: 'Pinball Chaos', description: 'Bullets ricochet +2 times and seek targets!', rarity: 'epic', statKey: 'ricochet', value: 2, synergyTag: 'ricochet', icon: 'repeat' },
  { id: 'exp_rare', name: 'Baking Powder Rounds', description: 'Shots gain explosive AoE splash damage.', rarity: 'rare', statKey: 'explosive', value: 1, synergyTag: 'explosive', icon: 'flame' },
  { id: 'exp_legendary', name: 'Cartoon Dynamite Core', description: 'Huge explosive blast radius on every shot!', rarity: 'legendary', statKey: 'explosive', value: 2, synergyTag: 'explosive', icon: 'bomb' },
  { id: 'crit_uncommon', name: 'Angry Eyebrow Focus', description: '+12% critical hit chance & +25% crit damage.', rarity: 'uncommon', statKey: 'crit', value: 0.12, synergyTag: 'crit', icon: 'crosshair' },
  { id: 'crit_epic', name: 'Eagle-Eyed Mallard', description: '+24% crit chance & comic slow-mo crits!', rarity: 'epic', statKey: 'crit', value: 0.24, synergyTag: 'crit', icon: 'target' },
  { id: 'regen_uncommon', name: 'Fresh Pond Snacks', description: 'Regenerate +1.5 HP every second.', rarity: 'uncommon', statKey: 'regen', value: 1.5, synergyTag: 'regen', icon: 'heart' },
  { id: 'regen_legendary', name: 'Bottomless Breadbasket', description: 'Regenerate +4 HP/sec and +25 Max HP.', rarity: 'legendary', statKey: 'regen', value: 4, synergyTag: 'regen', icon: 'heart' },
  { id: 'armor_common', name: 'Tin Trash Armor', description: '+2 Armor plates & +15 Max HP.', rarity: 'common', statKey: 'armor', value: 2, synergyTag: 'armor', icon: 'shield' },
  { id: 'armor_epic', name: 'Titanium Duck Vest', description: '+5 Armor plates & -20% damage taken.', rarity: 'epic', statKey: 'armor', value: 5, synergyTag: 'armor', icon: 'shield' },
  { id: 'poison_rare', name: 'Moldy Rye Coating', description: 'Shots poison enemies for damage over time.', rarity: 'rare', statKey: 'poison', value: 1, synergyTag: 'poison', icon: 'biohazard' },
  { id: 'fire_rare', name: 'Toasted Chili Crumbs', description: 'Shots ignite predators for sizzling burn damage.', rarity: 'rare', statKey: 'fire', value: 1, synergyTag: 'fire', icon: 'flame' },
  { id: 'light_epic', name: 'Static Feather Charge', description: 'Hits arc chain lightning to nearby predators.', rarity: 'epic', statKey: 'lightning', value: 1, synergyTag: 'lightning', icon: 'zap' },
  { id: 'comp_rare', name: 'Battle Duckling Wingman', description: 'Summons an armed orbital duckling that auto-fires!', rarity: 'rare', statKey: 'companion', value: 1, synergyTag: 'companion', icon: 'bird' },
  { id: 'cd_uncommon', name: 'Quack Energy Drink', description: '-20% special ability cooldown time.', rarity: 'uncommon', statKey: 'cooldown', value: 0.2, synergyTag: 'cooldown', icon: 'clock' },
  { id: 'rad_common', name: 'Carbohydrate Radar', description: '+55% bread, coin, & XP pickup radius.', rarity: 'common', statKey: 'pickupRadius', value: 0.55, synergyTag: 'pickupRadius', icon: 'magnet' },
  { id: 'hp_common', name: 'Hearty Pond Feast', description: '+30 Max HP and heal 35 HP immediately.', rarity: 'common', statKey: 'maxHp', value: 30, icon: 'heart' },
];

export interface PermUpgradeDef {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCostBread: number;
  perLevelBonus: string;
}

export const PERM_UPGRADES: PermUpgradeDef[] = [
  { id: 'perm_hp', name: 'Pond Endurance', description: 'Increases starting Max HP for all ducks.', maxLevel: 6, baseCostBread: 15, perLevelBonus: '+15 Max HP / lvl' },
  { id: 'perm_dmg', name: 'Bunker Gunpowder', description: 'Boosts all weapon damage permanently.', maxLevel: 6, baseCostBread: 20, perLevelBonus: '+8% Damage / lvl' },
  { id: 'perm_spd', name: 'Webbed Footwork', description: 'Increases movement speed permanently.', maxLevel: 5, baseCostBread: 15, perLevelBonus: '+6% Speed / lvl' },
  { id: 'perm_armor', name: 'Scrap Plating', description: 'Start every mission with extra armor.', maxLevel: 5, baseCostBread: 20, perLevelBonus: '+1 Armor / lvl' },
  { id: 'perm_greed', name: 'Bread Sniffer', description: 'Increases bread & coin drops from enemies.', maxLevel: 5, baseCostBread: 18, perLevelBonus: '+12% Loot / lvl' },
  { id: 'perm_cd', name: 'Tactical Quacking', description: 'Reduces special ability cooldowns.', maxLevel: 5, baseCostBread: 22, perLevelBonus: '-7% Cooldown / lvl' },
];
