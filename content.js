/* ============================================================
   Harper's Butterfly Garden — Content
   Everything you might add over time lives here: scenes, words,
   rewards, music. The game (game.js) and the offline service worker
   (sw.js) both read this file, so a new scene only needs to be added
   once and it is automatically saved for offline play.
   ============================================================ */

const CONTENT = {

  // Bump the id whenever something new ships. The splash screen shows a
  // "New!" ribbon once per id, so a grown-up has something to point at.
  announcement: {
    id: 'garden-2',
    text: '✨ New: design your own butterfly!',
    opens: 'butterfly', // where tapping it goes: 'butterfly' or 'garden'
  },

  // Two cocoons in her garden that hatch into baby butterflies.
  bigSister: {
    // null = not yet. A date like '2027-02-01' turns it on that day, even with
    // no internet, once the tablet has downloaded this version. 'now' turns
    // it on right away. After it is on, never remove or postpone the date.
    activateOn: 'now',
    wordsToHatch: 5,
    babyColors: ['blue', 'pink'],
    words: ['BABY', 'SISTER', 'BROTHER', 'TWINS', 'FAMILY', 'LOVE'],
    announcement: { id: 'nest-1', text: '🐛 Something new is in your garden!', opens: 'garden' },
  },

  // Every device erases its saved game once when it first sees a new id
  // here. Changing it erases her garden again, so leave it alone unless
  // that is what you want.
  resetOnce: 'expanded-1',

  splash: 'images/splash-screen.webp',
  // Start screen used during these months (1 = January) instead.
  winterSplash: {
    months: [12, 1, 2],
    image: 'images/splash-screen-winter.webp',
  },
  successSound: 'sounds/success.mp3',

  music: [
    'sounds/bg-music-1.mp3',
    'sounds/bg-music-2.mp3',
    'sounds/bg-music-3.mp3',
  ],

  // Words that can show up in any scene. The first game of each launch
  // is always the first of these.
  nameWords: ['HARPER'],

  // During these months (1 = January), the first new scene after opening
  // the game is one of these. After that, every scene takes its turn.
  opening: {
    months: [9, 10, 11, 12, 1, 2],
    scenes: ['snowy', 'sparklesnow', 'snowwoods', 'autumn', 'pumpkins', 'leafwoods'],
  },

  // Each scene is a background picture plus words that match it.
  // Keep words to 9 letters or fewer so they fit on a phone.
  // weather: 'snow' or 'leaves' adds that over the picture.
  scenes: [
    {
      id: 'meadow',
      name: 'Sunny Meadow',
      bg: 'images/bg-garden-meadow.webp',
      words: ['MEADOW', 'FLOWER', 'SUNSHINE', 'RAINBOW', 'BUTTERFLY', 'CLOUD', 'GRASS', 'DAISY'],
    },
    {
      id: 'gate',
      name: 'Garden Gate',
      bg: 'images/bg-garden-gate.webp',
      words: ['GARDEN', 'BLOSSOM', 'GATE', 'ROSE', 'PETAL', 'SPRING', 'TULIP', 'BLOOM'],
    },
    {
      id: 'animals',
      name: 'Animal Friends',
      bg: 'images/bg-garden-animals.webp',
      words: ['RABBIT', 'FOX', 'BIRD', 'BUNNY', 'MUSHROOM', 'LADYBUG', 'FRIEND'],
    },
    {
      id: 'ocean',
      name: 'Lighthouse Bay',
      bg: 'images/bg-garden-ocean.webp',
      words: ['OCEAN', 'BOAT', 'SAILBOAT', 'WAVES', 'SHELL', 'BEACH', 'SEA', 'LIGHT'],
    },
    {
      id: 'stream',
      name: 'Sparkle Stream',
      bg: 'images/bg-garden-stream.webp',
      words: ['STREAM', 'WATER', 'ROCKS', 'SPLASH', 'FROG', 'DUCK', 'RIVER', 'PEBBLES'],
    },
    {
      id: 'snowy',
      name: 'Snowy Friends',
      bg: 'images/bg-garden-winter.webp',
      weather: 'snow',
      words: ['SNOW', 'WINTER', 'RABBIT', 'FOX', 'SNOWFLAKE', 'MITTEN', 'FROSTY', 'PINECONE', 'FROST', 'PINE', 'CARDINAL', 'DEER', 'OWL'],
    },
    {
      id: 'sparklesnow',
      name: 'Sparkle Snow',
      bg: 'images/bg-garden-sparkle-winter.webp',
      weather: 'snow',
      words: ['ICICLE', 'SNOWMAN', 'SPARKLE', 'SLED', 'BERRY', 'SCARF', 'STAR', 'COCOA', 'HOLLY', 'IVY', 'SNOWDROP', 'EVERGREEN', 'GARDEN'],
    },
    {
      id: 'autumn',
      name: 'Autumn Friends',
      bg: 'images/bg-garden-autumn.webp',
      weather: 'leaves',
      words: ['AUTUMN', 'LEAVES', 'ACORN', 'FOX', 'RABBIT', 'SQUIRREL', 'MUSHROOM', 'COZY', 'FOREST', 'MAPLE', 'OAK', 'HEDGEHOG', 'CHESTNUT', 'WOODS'],
    },
    {
      id: 'pumpkins',
      name: 'Pumpkin Field',
      bg: 'images/bg-garden-happy-autumn.webp',
      weather: 'leaves',
      words: ['PUMPKIN', 'HARVEST', 'LEAF', 'ORANGE', 'FENCE', 'APPLE', 'SUNFLOWER', 'MEADOW', 'HAY', 'CROW', 'CORN', 'BREEZE'],
    },
    {
      id: 'snowwoods',
      name: 'Snowy Forest',
      bg: 'images/bg-garden-winter-forest.webp',
      weather: 'snow',
      words: ['FOREST', 'TREES', 'BRANCH', 'SNOWBALL', 'BERRIES', 'HILLS', 'PINE', 'SNOW'],
    },
    {
      id: 'leafwoods',
      name: 'Autumn Forest',
      bg: 'images/bg-garden-autumn-forest.webp',
      weather: 'leaves',
      words: ['TREES', 'BIRCH', 'MOSS', 'FERN', 'ROCKS', 'BERRIES', 'MUSHROOM', 'BRANCH', 'LEAVES'],
    },
  ],

  // One of these is unlocked every time a word is finished. They show up
  // in Harper's Garden. Categories: flower, butterfly, animal, treasure.
  // Butterflies are drawn (see palette). An item with an image shows that
  // picture; everything else uses its emoji.
  rewards: [
    // Flowers
    { id: 'sunflower_patch',  name: 'Sunflower Patch',  emoji: '🌻', category: 'flower', season: 'summer', description: 'A bright sunny patch for Harper’s garden.' },
    { id: 'daisy_cluster',    name: 'Daisy Cluster',    emoji: '🌼', category: 'flower', season: 'spring', description: 'Little daisies that love the morning.' },
    { id: 'pink_rose_bush',   name: 'Pink Rose Bush',   emoji: '🌹', category: 'flower', season: 'summer', description: 'Soft petals that smell like a sweet dream.' },
    { id: 'lavender_bunch',   name: 'Lavender Bunch',   emoji: '💐', category: 'flower', season: 'summer', description: 'A purple bunch that makes the garden feel calm.' },
    { id: 'tulip_patch',      name: 'Tulip Patch',      emoji: '🌷', category: 'flower', season: 'spring', description: 'Tulips standing tall to say hello.' },
    { id: 'cherry_blossoms',  name: 'Cherry Blossoms',  emoji: '🌸', category: 'flower', season: 'spring', description: 'Pink petals dancing down from the tree.' },
    { id: 'hibiscus_blooms',  name: 'Hibiscus Blooms',  emoji: '🌺', category: 'flower', season: 'summer', description: 'Big, bright blooms for sunny days.' },
    { id: 'autumn_mums',      name: 'Autumn Mums',      emoji: '🏵️', category: 'flower', season: 'autumn', description: 'Cozy golden flowers for cool days.' },

    // Butterfly friends (drawn in the game, palettes below)
    { id: 'pink_garden_butterfly',  name: 'Pink Garden Butterfly',  emoji: '🦋', category: 'butterfly', season: 'spring', description: 'A gentle friend who loves the rose bushes.',
      palette: { top: 'rgba(255,140,190,0.92)', topLine: 'rgba(200,60,120,0.7)', bottom: 'rgba(255,105,170,0.82)', bottomLine: 'rgba(190,50,110,0.6)', spot: 'rgba(255,240,250,0.85)', body: '#a3336b', head: '#7a1f4f', antenna: '#7a1f4f', tip: '#ff6fa8' } },
    { id: 'monarch_butterfly',      name: 'Monarch Butterfly',      emoji: '🦋', category: 'butterfly', season: 'autumn', description: 'Orange wings that travel far and wide.',
      palette: { top: 'rgba(255,145,30,0.96)', topLine: 'rgba(40,24,12,0.9)', bottom: 'rgba(240,120,20,0.92)', bottomLine: 'rgba(40,24,12,0.85)', spot: 'rgba(255,255,255,0.95)', body: '#2a1a10', head: '#1a0f08', antenna: '#1a0f08', tip: '#ff9a3c' } },
    { id: 'blue_morpho_butterfly',  name: 'Blue Morpho Butterfly',  emoji: '🦋', category: 'butterfly', season: 'summer', description: 'Wings that shimmer like a bright blue sky.',
      palette: { top: 'rgba(60,140,255,0.93)', topLine: 'rgba(10,50,150,0.8)', bottom: 'rgba(30,100,230,0.88)', bottomLine: 'rgba(10,50,150,0.7)', spot: 'rgba(190,230,255,0.85)', body: '#12285e', head: '#0c1c45', antenna: '#0c1c45', tip: '#5aa0ff' } },
    { id: 'rainbow_butterfly',      name: 'Rainbow Butterfly',      emoji: '🦋', category: 'butterfly', season: 'spring', description: 'Every color of the rainbow on two wings.',
      palette: { rainbow: true, topLine: 'rgba(255,255,255,0.7)', bottomLine: 'rgba(255,255,255,0.55)', spot: 'rgba(255,255,255,0.8)', body: '#5b2d91', head: '#40206a', antenna: '#40206a', tip: '#ffffff' } },
    { id: 'moonlight_butterfly',    name: 'Moonlight Butterfly',    emoji: '🦋', category: 'butterfly', season: 'summer', description: 'A glowing friend who comes out at night.',
      palette: { glow: 'rgba(200,215,255,0.55)', top: 'rgba(200,215,255,0.92)', topLine: 'rgba(120,140,220,0.7)', bottom: 'rgba(170,190,250,0.86)', bottomLine: 'rgba(110,130,210,0.6)', spot: 'rgba(255,255,255,0.95)', body: '#3b3f7a', head: '#2b2f5e', antenna: '#2b2f5e', tip: '#dfe6ff' } },
    { id: 'snow_sparkle_butterfly', name: 'Snow Sparkle Butterfly', emoji: '🦋', category: 'butterfly', season: 'winter', description: 'A winter butterfly that leaves tiny snowflakes behind.',
      palette: { glow: 'rgba(190,235,255,0.5)', top: 'rgba(235,248,255,0.96)', topLine: 'rgba(140,200,235,0.85)', bottom: 'rgba(205,235,250,0.9)', bottomLine: 'rgba(130,190,230,0.7)', spot: 'rgba(140,210,255,0.9)', body: '#5f8fb5', head: '#446f93', antenna: '#446f93', tip: '#bfe8ff' } },

    // Animal friends
    { id: 'rabbit_friend',    name: 'Rabbit Friend',    emoji: '🐇', category: 'animal', season: 'spring', description: 'A gentle bunny who likes the meadow flowers.' },
    { id: 'fox_friend',       name: 'Fox Friend',       emoji: '🦊', category: 'animal', season: 'autumn', description: 'A curious fox with a fluffy tail.' },
    { id: 'hedgehog_friend',  name: 'Hedgehog Friend',  emoji: '🦔', category: 'animal', season: 'autumn', description: 'A tiny hedgehog snuffling through the leaves.' },
    { id: 'deer_friend',      name: 'Deer Friend',      emoji: '🦌', category: 'animal', season: 'spring', description: 'A shy little deer with spots on its back.' },
    { id: 'raccoon_friend',   name: 'Raccoon Friend',   emoji: '🦝', category: 'animal', season: 'autumn', description: 'A sneaky raccoon with a masked face.' },
    { id: 'duckling_friend',  name: 'Duckling Friend',  emoji: '🐥', category: 'animal', season: 'spring', description: 'A fluffy duckling who splashes in the stream.' },
    { id: 'bluebird_friend',  name: 'Bluebird Friend',  emoji: '🐦', category: 'animal', season: 'spring', description: 'A bluebird who sings from the tree branches.' },
    { id: 'squirrel_friend',  name: 'Squirrel Friend',  emoji: '🐿️', category: 'animal', season: 'autumn', description: 'A busy squirrel collecting acorns.' },
    { id: 'ladybug_friend',   name: 'Ladybug Friend',   emoji: '🐞', category: 'animal', season: 'summer', description: 'A polka-dot ladybug resting on a leaf.' },
    { id: 'frog_friend',      name: 'Frog Friend',      emoji: '🐸', category: 'animal', season: 'summer', description: 'A froggy friend who hops between the rocks.' },
    { id: 'snail_friend',     name: 'Snail Friend',     emoji: '🐌', category: 'animal', season: 'spring', description: 'A slow and steady snail who takes it easy.' },
    { id: 'bee_friend',       name: 'Bee Friend',       emoji: '🐝', category: 'animal', season: 'summer', description: 'A buzzy bee visiting the flowers.' },

    // Garden treasures
    { id: 'mushroom_ring',    name: 'Mushroom Ring',    emoji: '🍄', category: 'treasure', season: 'autumn', description: 'A ring of red mushrooms where fairies dance.' },
    { id: 'cozy_birdhouse',   name: 'Cozy Birdhouse',   emoji: '🏡', category: 'treasure', season: 'winter', description: 'A tiny home for singing friends.' },
    { id: 'garden_lantern',   name: 'Garden Lantern',   emoji: '🏮', category: 'treasure', season: 'summer', description: 'A warm light that glows when the sun goes down.' },
    { id: 'friendly_oak',     name: 'Friendly Oak Tree', emoji: '🌳', category: 'treasure', season: 'spring', description: 'A big tree with shade for everyone to rest.' },
    { id: 'fountain',         name: 'Fountain',         emoji: '⛲', category: 'treasure', season: 'summer', description: 'Splashy water that sparkles in the sun.' },
    { id: 'rainbow_gate',     name: 'Rainbow Gate',     emoji: '🌈', category: 'treasure', season: 'spring', description: 'A rainbow arch to walk under.' },
    { id: 'pumpkin_patch',    name: 'Pumpkin Patch',    emoji: '🎃', image: 'images/pumpkin.svg', category: 'treasure', season: 'autumn', description: 'Big orange pumpkins for a cozy fall.' },
    { id: 'little_sailboat',  name: 'Little Sailboat',  emoji: '⛵', category: 'treasure', season: 'summer', description: 'A little boat sailing toward the lighthouse.' },
    { id: 'wishing_star',     name: 'Wishing Star',     emoji: '🌟', category: 'treasure', season: 'winter', description: 'A sparkly star for making a wish.' },
  ],

  // Shown once every reward has been unlocked and a word is finished.
  repeatMessages: [
    'Your garden is blooming brighter!',
    'More magic sparkles joined the garden!',
    'The butterflies are dancing for you!',
  ],
};

// Every file the game needs, so the service worker can save all of it
// for offline play. Derived from the data above, never edited by hand.
CONTENT.assets = [
  CONTENT.splash,
  CONTENT.winterSplash.image,
  CONTENT.successSound,
  ...CONTENT.music,
  ...CONTENT.scenes.map(s => s.bg),
  ...CONTENT.rewards.filter(r => r.image).map(r => r.image),
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-512-maskable.png',
];
