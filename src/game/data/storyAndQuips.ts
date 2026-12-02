import { GameModeId, RandomEventDef, StorySceneDef } from '../types';

export const GAME_MODES: { id: GameModeId; name: string }[] = [
  { id: 'story', name: 'Story Mode' },
  { id: 'endless', name: 'Endless Survival' },
  { id: 'boss_rush', name: 'Boss Rush' },
  { id: 'protect_nest', name: 'Protect the Nest' },
  { id: 'one_duck_army', name: 'One Duck Army' },
  { id: 'daily_challenge', name: 'Daily Quack Challenge' },
  { id: 'raccoon_revenge', name: 'Raccoon Revenge' },
  { id: 'chaos', name: 'Chaos Mode' },
];

export const COMBAT_QUIPS: string[] = [
  'You picked the wrong pond.',
  'I’m all out of breadcrumbs.',
  'Quack around and find out.',
  'Nobody touches my ducklings.',
  'That’s one way to take out the trash.',
  'I woke up and chose quack.',
  'This pond ain’t big enough for the both of us.',
  'You just got ducked up.',
  'Say hello to my little bill!',
  'No bread, no mercy.',
  'Keep the change, trash panda!',
  'I’m an ordinary duck with extraordinary firepower.',
  'Waddle away while you still can!',
  'Order up: one knuckle sandwich on rye.',
];

export const LOADING_TIPS: string[] = [
  'Tip: Raccoons will literally steal your dropped ammo if you let them!',
  'Tip: Shoot cracked walls to uncover hidden rooms, golden ducks, and the underground casino.',
  'Tip: Dodge rolling grants brief invulnerability—even through boss lasers.',
  'Tip: Snakes love hiding in tall grass. Shoot the grass or dive right past!',
  'Tip: Spending too long swimming in deep water attracts giant hungry fish.',
  'Tip: Pair weapons with matching upgrade tags to EVOLVE them mid-run!',
  'Tip: Never trust a suspicious goose. Especially if it wears sunglasses.',
  'Tip: Breaking trash cans sometimes yields rare bread—and sometimes angry raccoons.',
  'Tip: Press Q whenever your feathers feel threatened.',
  'Tip: Dodge-roll out of The Legend’s uppercut lane, Diane’s runaway carts, and Josh, the Throat GOAT’s Mega Gulp vacuum!',
  'Tip: Bait Josh, the Throat GOAT into charging into an arena wall to stun him!',
  'Fact: Pete doesn’t sleep. He floats menacingly on the pond.',
];

export const DEATH_TITLES: { title: string; subtitle: string }[] = [
  { title: 'YOU HAVE BEEN DUCKED', subtitle: 'The raccoons celebrated by eating Pete’s emergency bagel.' },
  { title: 'REST IN POND', subtitle: 'Your snowy white Pekin feathers floated into the sunset.' },
  { title: 'THE TRASH WON THIS ROUND', subtitle: 'Don Raccoone sent his regards and a slightly chewed boot.' },
  { title: 'YOUR BREAD HAS BEEN REVOKED', subtitle: 'No sourdough for fallen Pekins. Time to reload!' },
  { title: 'FEATHER DOWN', subtitle: 'Someone call pond dispatch—Pete needs a nap.' },
  { title: 'QUACK IN PEACE', subtitle: 'At least Pete took half the raccoon syndicate with him.' },
];

export const RANDOM_EVENTS: RandomEventDef[] = [
  { id: 'bread_rain', title: 'BREAD RAIN!', announcement: 'A bakery blimp exploded! Bread is raining from the sky!', durationMs: 12000 },
  { id: 'tornado', title: 'POND TORNADO!', announcement: 'A cartoon twister is sweeping across the battlefield!', durationMs: 11000 },
  { id: 'giant_goose', title: 'ROGUE MEGA-GOOSE!', announcement: 'A giant angry goose showed up and is attacking EVERYTHING!', durationMs: 14000 },
  { id: 'bank_robbery', title: 'RACCOON HEIST!', announcement: 'Bandit raccoons are fleeing with bags of shiny coins—blast them!', durationMs: 13000 },
  { id: 'ice_cream_truck', title: 'ICE CREAM TRUCK!', announcement: 'Ding-a-ling! A mystery ice cream truck dropped rare loot crates!', durationMs: 10000 },
  { id: 'ufo_abduction', title: 'DUCK UFO INVASION!', announcement: 'A duck-shaped saucer is abducting random predators!', durationMs: 10000 },
  { id: 'mini_enemies', title: 'HONEY I SHRUNK THE TRASH!', announcement: 'All enemies temporarily shrank to hilarious miniature sizes!', durationMs: 12000 },
  { id: 'merchant', title: 'MYSTERIOUS MERCHANT!', announcement: 'A trenchcoat beaver opened a pop-up black-market stand nearby!', durationMs: 18000 },
  { id: 'pond_flood', title: 'FLASH FLOOD!', announcement: 'The pond overflowed! High water slows predators—watch for fish!', durationMs: 13000 },
  { id: 'blackout', title: 'SUDDEN BLACKOUT!', announcement: 'Who turned out the sun?! Flashlight mode engaged!', durationMs: 11000 },
  { id: 'meteor', title: 'BREAD METEOR!', announcement: 'A blazing crouton meteor just slammed into the map!', durationMs: 7000 },
  { id: 'fisherman', title: 'ANGRY FISHERMAN!', announcement: 'Old Man Chuck is casting giant hooks everywhere! Watch out!', durationMs: 13000 },
  { id: 'rubber_army', title: 'RUBBER DUCK INVASION!', announcement: 'Friendly squeaky rubber ducks are bouncing across the arena!', durationMs: 12000 },
  { id: 'fish_weapons', title: 'FISH AMMO GLITCH!', announcement: 'Every weapon temporarily fires slapping pond trout!', durationMs: 11000 },
  { id: 'raccoon_parade', title: 'RACCOON PARADE!', announcement: 'A full marching band of trash pandas unexpectedly marched in!', durationMs: 12000 },
];

export const STORY_SCENES: StorySceneDef[] = [
  {
    id: 'intro_boxing',
    triggerMapId: 'backyard_boxing',
    title: 'Level 1: The Raccoon Run',
    panels: [
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'angry',
        text: 'Sunset on the farm, raccoons in the barn, gators under the bridge—and they hired a backyard boxer to guard my stolen sourdough?!',
        bgTheme: '#ef4444',
      },
      {
        speaker: 'THE LEGEND',
        portrait: 'the_legend',
        mood: 'smug',
        text: "Step across that bridge, little duck! YOU'RE ABOUT TO GET QUACKED!",
        bgTheme: '#b45309',
      },
    ],
  },
  {
    id: 'intro_dollar',
    triggerMapId: 'dollar_disaster',
    title: 'Level 2: Swamp of No Return',
    panels: [
      {
        speaker: 'DIANE: THE DISCOUNT DESTROYER',
        portrait: 'diane',
        mood: 'angry',
        text: 'Bayou Clearance Outpost policy says NO DUCKS, NO OUTSIDE BREAD, AND NO REFUNDS ON THIS BEATDOWN!',
        bgTheme: '#06b6d4',
      },
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'heroic',
        text: 'Check the swamp boardwalk—I brought half-off duck-buckshot.',
        bgTheme: '#1e293b',
      },
    ],
  },
  {
    id: 'intro_smoothie',
    triggerMapId: 'smoothie_apocalypse',
    title: 'Level 3: Trash Panda Territory',
    panels: [
      {
        speaker: 'Josh, the Throat GOAT',
        portrait: 'throat_goat_josh',
        mood: 'smug',
        text: "Welcome to Trash Panda Territory! YOU'RE ABOUT TO FIND OUT WHY THEY CALL ME THE GOAT!",
        bgTheme: '#ec4899',
      },
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'shocked',
        text: 'Wait—did that smoothie-apron goat on the neon rooftop just try to inhale an entire dumpster?! Stay back!!',
        bgTheme: '#7c3aed',
      },
    ],
  },
  {
    id: 'intro_bread_kingdom',
    triggerMapId: 'bread_kingdom',
    title: 'Level 4: The Final Quackdown',
    panels: [
      {
        speaker: 'THE SANDWICH SUPREME',
        portrait: 'sandwich_supreme',
        mood: 'evil',
        text: 'Inside this snowy mountain bunker, every stolen bagel and baguette belongs to my deli empire! I AM THE ULTIMATE MEAL DEAL!',
        bgTheme: '#f59e0b',
      },
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'heroic',
        text: 'Nobody puts a slice of toast on their head and bosses around a white Pekin duck. Order up!',
        bgTheme: '#dc2626',
      },
    ],
  },
  {
    id: 'intro_pond',
    triggerMapId: 'peaceful_pond',
    title: 'Chapter 1: Bread Theft at Sunset',
    panels: [
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'heroic',
        text: 'Ah... Tuesday at Peaceful Pond. Warm water, fresh sourdough, and three adorable ducklings.',
        bgTheme: '#38bdf8',
      },
      {
        speaker: 'Don Raccoone',
        portrait: 'don_raccoone',
        mood: 'smug',
        text: 'Nice loaf ya got there, Pekin-boy. The Trash Syndicate owns this pond now. Grab the kids and the carbs, boys!',
        bgTheme: '#451a03',
      },
      {
        speaker: 'Duckling #2',
        portrait: 'duckling',
        mood: 'shocked',
        text: 'HELP PAPA PETE! They smelled like old sardines and drywall!!',
        bgTheme: '#7c2d12',
      },
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'angry',
        text: '*kicks open secret trapdoor under his lily pad revealing 400 crates of pond artillery* ...I woke up and chose quack.',
        bgTheme: '#dc2626',
      },
    ],
  },
  {
    id: 'twist_sewer',
    triggerMapId: 'sewer_syndicate',
    title: 'Plot Twist: The Syndicate Blueprints',
    panels: [
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'shocked',
        text: 'Wait a minute... these sewer blueprints aren’t just for stealing picnic baskets.',
        bgTheme: '#15803d',
      },
      {
        speaker: 'Professor Quack',
        portrait: 'professor',
        mood: 'shocked',
        text: 'Pete! Look at the stamp! The raccoons are funding UFO mutant labs at Area 51/2 with stolen artisanal ciabatta!',
        bgTheme: '#4c1d95',
      },
      {
        speaker: 'Suspicious Goose',
        portrait: 'goose',
        mood: 'evil',
        text: '*walks past slowly wearing a fake mustache* ...Honk. Nothing to see here. Definitely not pulling the strings.',
        bgTheme: '#1f2937',
      },
    ],
  },
  {
    id: 'climax_kingdom',
    triggerMapId: 'trash_kingdom',
    title: 'Final Chapter: The Fortress of Garbage',
    panels: [
      {
        speaker: 'King Garbageon',
        portrait: 'trash_king',
        mood: 'evil',
        text: 'Ten maps. Thousands of my finest garbage goons. All for one crusty white Pekin duck?!',
        bgTheme: '#7f1d1d',
      },
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'angry',
        text: 'You took my ducklings. You took my sourdough. And frankly, your interior decorating is garbage.',
        bgTheme: '#b45309',
      },
    ],
  },
  {
    id: 'ending_standard',
    title: 'Victory at The Trash Kingdom!',
    panels: [
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'heroic',
        text: 'King Garbageon is toast. The ducklings are safe. Wait... where’s the rest of the stolen bread?',
        bgTheme: '#2563eb',
      },
      {
        speaker: 'Duckling #1',
        portrait: 'duckling',
        mood: 'heroic',
        text: 'Papa Pete! Look up! That suspicious goose is flying away in a bread-powered rocket!!',
        bgTheme: '#0f172a',
      },
      {
        speaker: 'Narrator',
        portrait: 'goose',
        mood: 'evil',
        text: 'Rescue ALL ducklings across the world map to unlock the TRUE SECRET ENDING... and New Game Plus!',
        bgTheme: '#f59e0b',
      },
    ],
  },
  {
    id: 'ending_true_secret',
    title: 'TRUE ENDING: The Goose Conspiracy Unmasked!',
    panels: [
      {
        speaker: 'Suspicious Goose',
        portrait: 'goose',
        mood: 'shocked',
        text: 'NO! You rescued EVERY SINGLE DUCKLING?! My sourdough death-star was 99% baked!!',
        bgTheme: '#7c3aed',
      },
      {
        speaker: 'Pete (White Pekin Duck)',
        portrait: 'quack_norris',
        mood: 'heroic',
        text: 'Nobody out-quacks a white Pekin dad with a belt full of rubber duck grenades. Pond’s closed, pal.',
        bgTheme: '#16a34a',
      },
      {
        speaker: 'All Ducklings',
        portrait: 'duckling',
        mood: 'heroic',
        text: 'QUACK! QUACK! QUACK! (The pond shines brighter than ever—New Game Plus & Canadian Goose unlocked!)',
        bgTheme: '#eab308',
      },
    ],
  },
];
