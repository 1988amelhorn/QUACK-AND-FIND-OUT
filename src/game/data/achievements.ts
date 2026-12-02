import { AchievementDef } from '../types';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'certified_trash_collector', name: 'Certified Trash Collector', description: 'Defeat 100 raccoons across any mode.', rewardCoins: 80 },
  { id: 'what_the_duck', name: 'What the Duck?', description: 'Trigger your first Random Chaos Event.', rewardCoins: 50 },
  { id: 'feather_mass_destruction', name: 'Feather of Mass Destruction', description: 'Deal 500+ damage in a single critical hit or explosion.', rewardCoins: 120 },
  { id: 'public_enemy_quack', name: 'Public Enemy Quack', description: 'Defeat 500 total predators.', rewardCoins: 150 },
  { id: 'pond_protector', name: 'Pond Protector', description: 'Complete Peaceful Pond and defeat Don Raccoone.', rewardCoins: 100, portraitStyle: 'don_raccoone' },
  { id: 'raccoon_wrecking_crew', name: 'Raccoon Wrecking Crew', description: 'Defeat 3 different map bosses.', rewardCoins: 200 },
  { id: 'unbeakable', name: 'Unbeakable', description: 'Survive 5 minutes in Endless Survival.', rewardCoins: 180 },
  { id: 'duck_dynasty', name: 'Duck Dynasty', description: 'Rescue 15 kidnapped ducklings.', rewardCoins: 220 },
  { id: 'honk_dangerous', name: "Honk If You're Dangerous", description: 'Unlock the Canadian Goose or fire The Honk Ray.', rewardCoins: 160 },
  { id: 'evolution_master', name: 'Bread Evolutionist', description: 'Evolve a weapon into its ultimate form mid-run.', rewardCoins: 140 },
  { id: 'secret_hunter', name: 'Golden Rubber Sniffer', description: 'Discover a hidden secret room behind a cracked wall.', secret: true, rewardCoins: 150 },
  { id: 'legend_slayer', name: 'Kiddie Pool Knockout', description: 'Defeat Level 1 Boss: The Legend in The Backyard Boxing Arena.', rewardCoins: 200, portraitStyle: 'the_legend' },
  { id: 'diane_slayer', name: 'No Refunds, Diane!', description: 'Defeat Level 2 Boss: Diane, the Discount Destroyer at Dollar Disaster.', rewardCoins: 260, portraitStyle: 'diane' },
  { id: 'goat_slayer', name: 'The GOAT Slayer', description: 'Defeat Level 3 Boss: Josh, the Throat GOAT at Smoothie Apocalypse.', rewardCoins: 350, portraitStyle: 'throat_goat_josh' },
  { id: 'sandwich_crusher', name: 'Order Up!', description: 'Defeat Level 4 Boss: The Sandwich Supreme in The Bread Kingdom.', rewardCoins: 450, portraitStyle: 'sandwich_supreme' },
  { id: 'trash_king_slayer', name: 'Long Live the Pond', description: 'Overthrow King Garbageon in The Trash Kingdom.', rewardCoins: 500, portraitStyle: 'trash_king' },
];
