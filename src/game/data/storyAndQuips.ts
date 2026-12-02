import { StorySceneDef } from '../types';

export interface StorySceneLine {
  speaker: string;
  line: string;
}

export const MAP_STORY_INTROS: Record<string, StorySceneLine[]> = {
  world_1_industrial: [
    { speaker: 'Pete (White Pekin)', line: 'Ten worlds of chaos, locked gates, and kidnapped ducklings. Time to lock and load.' },
    { speaker: 'The Pink Menace', line: 'Turn back, feathers! My steam wrench bends ducks into pretzels!' },
  ],
  world_2_mutant_farm: [
    { speaker: 'Captain Carrot', line: 'From the deep dark roots I rise! Eat your veggies before they stomp you!' },
  ],
  world_3_neon_city: [
    { speaker: 'The Neon Overlord', line: 'Welcome to Neon City. My hover-chair drones have you locked on.' },
  ],
  world_4_desert_canyon: [
    { speaker: 'The Canyon Outlaw', line: 'Two six-shooters, red rock dust, and zero mercy for waterfowl!' },
  ],
  world_5_golden_casino: [
    { speaker: 'The Legend', line: 'Step into the Golden Casino ring, Pete! Let’s see if your beak can take a haymaker!' },
  ],
  world_6_purple_mountain: [
    { speaker: 'The Lavender Lunatic', line: 'I was comfy in my blanket on the recliner until you marched up my mountain.' },
  ],
  world_7_turbo_speedway: [
    { speaker: 'The Drift Queen', line: 'Checkered flag drops NOW! Try dodging a turbo drift at 120 miles an hour!' },
  ],
  world_8_duck_sanctuary: [
    { speaker: 'The Pond Guardian', line: 'Every gosling in pink visors answers to ME. Stay off the grass!' },
  ],
  world_9_secret_lab: [
    { speaker: 'Professor Four', line: 'My four-armed bunny-mech is 400% more advanced than your bread cannon!' },
  ],
  world_10_trailer_park: [
    { speaker: 'The Final Boss', line: 'You ducked around across ten worlds. Now step inside my kitchen and find out.' },
  ],
};

export const STORY_SCENES: StorySceneDef[] = [
  {
    id: 'story_world_1',
    title: 'OPERATION: BREAD STORM',
    triggerMapId: 'world_1_industrial',
    panels: [
      {
        speaker: 'PETE (White Pekin Duck)',
        portrait: 'quack_norris',
        text: 'The Trash Syndicate locked our ducklings across 10 chaotic worlds! Grab the pump shotgun and move out!',
        bgTheme: '#fef3c7',
      },
      {
        speaker: 'THE PINK MENACE',
        portrait: 'the_pink_menace',
        text: 'Union rules say NO DUCKS on the foundry catwalks! Turn around or get wrenched!',
        bgTheme: '#fce7f3',
      },
    ],
  },
  {
    id: 'story_world_5',
    title: 'CASINO RING SHOWDOWN',
    triggerMapId: 'world_5_golden_casino',
    panels: [
      {
        speaker: 'THE LEGEND',
        portrait: 'the_legend',
        text: 'Welcome to the Golden Casino Ring, duck! Hope your feathers are ready for heavyweight haymakers!',
        bgTheme: '#fef08a',
      },
    ],
  },
  {
    id: 'story_world_10',
    title: 'THE FINAL RECKONING',
    triggerMapId: 'world_10_trailer_park',
    panels: [
      {
        speaker: 'THE FINAL BOSS',
        portrait: 'the_final_boss',
        text: 'You ducked around across ten whole worlds, Pete. Step into my kitchen and find out!',
        bgTheme: '#e2e8f0',
      },
    ],
  },
  {
    id: 'ending_standard',
    title: 'YOU DUCKED AROUND. THEY FOUND OUT.',
    triggerMapId: 'ending_standard',
    panels: [
      {
        speaker: 'PETE & THE FLOCK',
        portrait: 'quack_norris',
        text: 'With The Final Boss buried in flying toasters, every last duckling returns safely to the sunlit woodland pond!',
        bgTheme: '#bbf7d0',
      },
    ],
  },
  {
    id: 'ending_true_secret',
    title: 'TRUE GOLDEN POND ENDING',
    triggerMapId: 'ending_true_secret',
    panels: [
      {
        speaker: 'KING PETE',
        portrait: 'quack_norris',
        text: 'Every Golden Egg collected, every secret unearthed, and all 10 worlds liberated! Long live the Pond!',
        bgTheme: '#fef08a',
      },
    ],
  },
];

export const GAME_MODES: { id: string; name: string; desc: string }[] = [
  { id: 'story', name: 'Story Campaign', desc: '10 escalating worlds, minibosses & finale' },
  { id: 'endless', name: 'Endless Pond', desc: 'Survive infinite escalating predator waves' },
  { id: 'boss_rush', name: 'Boss Rush', desc: 'Face iconic bosses back-to-back' },
  { id: 'protect_nest', name: 'Protect the Nest', desc: 'Defend the central nest from raccoon sieges' },
  { id: 'one_duck_army', name: 'One Duck Army', desc: 'Heavy elite waves & turbocharged loot' },
  { id: 'daily_challenge', name: 'Daily Challenge', desc: 'Daily seeded chaos mission' },
  { id: 'raccoon_revenge', name: 'Raccoon Revenge', desc: 'Play as Bandit Rocco vs angry ducks' },
  { id: 'chaos', name: 'Chaos Mode', desc: 'Nonstop random absurd events!' },
];

export const VICTORY_FINALE_TEXT = {
  headline: 'YOU DUCKED AROUND. THEY FOUND OUT.',
  subhead: 'All 10 Worlds Liberated · Every Duckling Reunited!',
  epilogue:
    'With The Final Boss dazed in a pile of flying toasters, Pete marches back to the sunlit woodland pond surrounded by every rescued duckling. Peace returns to the riverfront—until someone touches his breadcrumbs again.',
};

export const MENU_PETE_QUIPS: string[] = [
  'Quack! Ready to liberate all 10 worlds, commander!',
  'Lock and load! Those ducklings need rescuing!',
  'Nice sunlit pond... too bad the Syndicate ruins everything!',
  'Tap my feathers again and I’m charging double bread!',
  'White Pekin pride! Time to duck around and let ’em find out!',
];

export const LOADING_TIPS: string[] = [
  'TIP: Jump directly onto raccoon & mutant heads to Stomp them Mario-style and chain combo multipliers!',
  'TIP: Hold Jump mid-air to Wing-Glide slowly over alligator lagoons, or press Down mid-air for a Ground-Pound!',
  'TIP: Shoot cracked bunker walls to uncover secret bonus rooms packed with Golden Eggs and power-ups!',
  'TIP: Tap the compact top-left Weapon Badge (or press Tab) anytime to cycle through unlocked weapons!',
  'TIP: Rescue caged ducklings to build your Pond Sanctuary—each little buddy cheers Pete onward!',
];

export const COMBAT_QUIPS: string[] = [
  'QUACK AND LOAD!',
  'KEEP THE CHANGE, TRASH PANDA!',
  'WHO LET THE GATORS OUT?!',
  'STOMPED FLAT LIKE PANCAKES!',
  'HOT LEAD & GOLDEN CRUMBS!',
  'YOU DUCKED AROUND!',
  'TIME TO FIND OUT!',
  'NOT ON MY POND!',
];

export const DEATH_QUIPS: string[] = [
  'You Got Quacked.',
  'Unfortunate Ducking Accident.',
  'The Raccoons Send Their Regards.',
  'Duck Around Responsibly.',
  'What the Duck Was That?',
];

export const DEATH_TITLES: { title: string; subtitle: string }[] = [
  { title: 'You Got Quacked.', subtitle: 'The Syndicate celebrated early—grab your shotgun and run it back!' },
  { title: 'Unfortunate Ducking Accident.', subtitle: 'Those hazards pack a punch. Time for a comeback!' },
  { title: 'The Raccoons Send Their Regards.', subtitle: 'Never trust a raccoon near TNT or a smoothie blender.' },
  { title: 'Duck Around Responsibly.', subtitle: 'Pete brushed the feathers off and is ready for Round 2.' },
  { title: 'What the Duck Was That?', subtitle: 'Even White Pekin commandos need a second try sometimes!' },
];

export const VICTORY_QUIPS: string[] = [
  'World cleared! Pete is officially unstoppable!',
  'Raccoon Syndicate obliterated. Ducklings rescued!',
  'Certified Quack Commander victory!',
  'They ducked around... and thoroughly found out!',
];

export const CHAOS_EVENTS: { id: string; name: string; desc: string }[] = [
  { id: 'bread_rain', name: 'BREAD RAIN!', desc: 'Free golden loaves rain across the level!' },
  { id: 'golden_egg_storm', name: 'GOLDEN EGG STORM!', desc: 'Bonus coins and shiny eggs spawn everywhere!' },
  { id: 'super_speed', name: 'TURBO FEATHERS!', desc: 'Everyone moves at blazing turbo speed for 12s!' },
  { id: 'low_gravity', name: 'MOON POND GRAVITY!', desc: 'Jump sky-high across rooftops and cliffs for 12s!' },
  { id: 'tiny_swarm', name: 'TINY RACCOON BLITZ!', desc: 'A stampede of speedy mini-bandits rushes in!' },
];

export const RANDOM_EVENTS = CHAOS_EVENTS;
