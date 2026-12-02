import { AchievementDef } from '../types';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'certified_trash_collector', name: 'Certified Trash Collector', description: 'Defeat 100 raccoons across any mode.', rewardCoins: 80 },
  { id: 'what_the_duck', name: 'What the Duck?', description: 'Trigger your first Random Chaos Event.', rewardCoins: 50 },
  { id: 'feather_mass_destruction', name: 'Feather of Mass Destruction', description: 'Deal 500+ damage in a single critical hit or explosion.', rewardCoins: 120 },
  { id: 'public_enemy_quack', name: 'Public Enemy Quack', description: 'Defeat 500 total predators.', rewardCoins: 150 },
  { id: 'pond_protector', name: 'Pond Protector', description: 'Complete Peaceful Pond and defeat Don Raccoone.', rewardCoins: 100, portraitStyle: 'don_raccoone' },
  { id: 'raccoon_wrecking_crew', name: 'Raccoon Wrecking Crew', description: 'Defeat 3 different bosses.', rewardCoins: 200 },
  { id: 'unbeakable', name: 'Unbeakable', description: 'Survive 5 minutes in Endless Survival.', rewardCoins: 180 },
  { id: 'duck_dynasty', name: 'Duck Dynasty', description: 'Rescue 15 kidnapped ducklings.', rewardCoins: 220 },
  { id: 'honk_dangerous', name: "Honk If You're Dangerous", description: 'Unlock the Canadian Goose or fire The Honk Ray.', rewardCoins: 160 },
  { id: 'evolution_master', name: 'Bread Evolutionist', description: 'Evolve a weapon into its ultimate form mid-run.', rewardCoins: 140 },
  { id: 'secret_hunter', name: 'Golden Rubber Sniffer', description: 'Discover a hidden underground tunnel, waterfall cave, or secret room.', secret: true, rewardCoins: 150 },
  { id: 'egg_hoarder', name: '24-Karat Nest Egg', description: 'Collect 50 Golden Eggs across side-scrolling runs.', rewardCoins: 240 },
  { id: 'legend_slayer', name: 'Kiddie Pool Knockout', description: 'Defeat The Legend in the ring.', rewardCoins: 200, portraitStyle: 'the_legend' },
  { id: 'diane_slayer', name: 'No Refunds, Diane!', description: 'Defeat Diane, the Discount Destroyer.', rewardCoins: 260, portraitStyle: 'diane' },
  { id: 'goat_slayer', name: 'The GOAT Slayer', description: 'Defeat Josh, the Throat GOAT.', rewardCoins: 350, portraitStyle: 'throat_goat_josh' },
  { id: 'sandwich_crusher', name: 'Order Up!', description: 'Defeat The Sandwich Supreme.', rewardCoins: 450, portraitStyle: 'sandwich_supreme' },
  { id: 'campaign_champion', name: 'You Ducked Around. They Found Out.', description: 'Clear all 10 Worlds and defeat The Final Boss.', rewardCoins: 800, portraitStyle: 'the_final_boss' },
  { id: 'alexander_unlocked', name: 'Colossal Quack', description: 'Unlock Alexander, the giant pond titan.', rewardCoins: 180 },
  { id: 'skin_collector', name: 'Golden Closet', description: 'Unlock 3 Secret Pete Skins.', rewardCoins: 200 },
];
