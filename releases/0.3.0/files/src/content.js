import { FIELDS } from './maps.js'

// The twelve story battles, in order. Everything a battle needs is on its row or in src/maps.js.
const row = (n, id, name, land, lesson, adds, asks, means, uses = 'dab') => ({
  id, n, name, land, lesson, adds, asks, means,
  uses: ['up', 'down', 'left', 'right', 'a', 'b'], feature: FIELDS[n].feature,
  friends: FIELDS[n].friends, monsters: FIELDS[n].monsters
})
export const CONTENT = [
  row(1, 'meadow', 'First Meadow', 1, 'addition', 'Add a soft spot to a sword hit', 'walk next to a sleepy monster and add', 'Rowan can walk on blue squares to reach either sleeping Mudlump.'),
  row(2, 'brook', 'Brook', 1, 'addition', 'Magic reaches across water', 'reach over a stream', 'Posy can hit a monster on the far side of the water.'),
  row(3, 'hollow', 'Bramble Hollow', 1, 'subtraction', 'A boss with a shield', 'take one away', 'The Bramble Boar guards the first globe.'),
  row(4, 'quarry', 'Quarry', 2, 'subtraction', 'Special powers and boulders', 'split boulders and take away a small shield', 'Boulders block both gaps in the wall.'),
  row(5, 'shore', 'Sunny Shore', 2, 'subtraction', 'A friend who flies over water', 'fly over the lagoon', 'Ember can cross the lagoon that everyone else walks around.'),
  row(6, 'woods', 'Red Woods', 3, 'subtraction', 'Arrows reach three squares', 'shoot over trees', 'Linnet can hit from three squares away.'),
  row(7, 'ridge', 'Windy Ridge', 3, 'subtraction', 'Wind slides everyone one square', 'plan for the wind', 'Blowing leaves show which way the wind will push.'),
  row(8, 'harvest', 'Harvest Field', 3, 'subtraction', 'A shell that keeps friends safe', 'shelter near Moss', 'Friends beside Moss cannot be bonked.'),
  row(9, 'lake', 'Frozen Lake', 4, 'multiplication', 'Cracks make one hit land many times', 'count rows of dots', 'The number on the cracked ice says how many times the hit lands.'),
  row(10, 'blizzard', 'Blizzard Pass', 4, 'multiplication', 'Monsters hidden by snow', 'walk close to see', 'Only eyes show until a friend is near.'),
  row(11, 'stair', 'Tower Stair', 5, 'two steps', 'Two short questions in one attack', 'times, then take away', 'Clockwork guards have cracks and a shield.'),
  row(12, 'tower', 'Top of the Tower', 5, 'two steps', 'Four bubbles to burst', 'win four times over', 'Morwick hides behind four bubbles.')
]

// Friends. own: what each kind of ground costs them. first/second: the two promotion choices each time.
export const TEAM = {
  rowan: { joins: 1, power: 3, hearts: 7, steps: 4, reach: 1, own: {}, gear: 'sword', spells: [null, 'heal', 'bolt'], first: [{ power: 1 }, { steps: 1 }], second: [{ many: 2 }, { bonus: 2, far: 4 }] },
  posy: { joins: 2, power: 2, hearts: 5, steps: 4, reach: 2, own: {}, gear: 'wand', shot: 'pw-starburst', spells: ['starburst'], first: [{ power: 1 }, { reach: 1 }], second: [{ bonus: 1 }, { soothe: 2 }] },
  thimble: { joins: 3, power: 4, hearts: 7, steps: 4, reach: 1, own: { '^': 1 }, gear: 'axe', spells: ['chop'], first: [{ power: 1 }, { hearts: 2 }], second: [{ bonus: 1 }, { behind: true }] },
  bristle: { joins: 4, power: 3, hearts: 6, steps: 5, reach: 1, own: { T: 1, ',': 1 }, gear: 'glove', spells: ['dig'], first: [{ power: 1 }, { steps: 1 }], second: [{ around: true }, { far: 99 }] },
  ember: { joins: 5, power: 3, hearts: 5, steps: 6, reach: 2, fly: true, own: {}, gear: 'charm', shot: 'pw-rekindle', spells: ['rekindle'], first: [{ power: 1 }, { steps: 1 }], second: [{ all: true }, { far: 99 }] },
  linnet: { joins: 6, power: 3, hearts: 5, steps: 5, reach: 3, own: { T: 1 }, gear: 'bow', shot: 'pw-arrows', spells: ['arrows'], first: [{ reach: 1 }, { power: 1 }], second: [{ many: 2 }, { bonus: 1 }] },
  moss: { joins: 8, power: 3, hearts: 8, steps: 4, reach: 1, own: { ',': 1 }, gear: 'staff', spells: ['shell'], first: [{ power: 1 }, { steps: 1 }], second: [{ soothe: 1 }, { wide: 2 }] },
  crank: { joins: 9, power: 4, hearts: 9, steps: 4, reach: 3, own: { ',': 1, T: 3, '^': 3 }, gear: 'cannon', shot: 'pw-boom', spells: ['boom'], first: [{ power: 1 }, { hearts: 2 }], second: [{ bonus: 1 }, { far: 5 }] }
}
// Sprite help by land: the freed spring sprite adds 3, the summer sprite 10. After that the hits multiply instead.
export const HELP = [0, 3, 10, 0, 0]
export const USUAL = [4, 8, 15, 7, 9] // the hit a well-equipped friend has in each land, for sizing monsters
export const MONSTERS = {
  Mudlump: { art: 'mudlump', steps: 2, reach: 1, bonk: 1, plus: [1, 3] },
  Thornling: { art: 'thornling', steps: 3, reach: 1, bonk: 1, plus: [1, 2] },
  'Bramble Boar': { art: 'boar', steps: 3, reach: 1, bonk: 2, minus: [1, 1], boss: true },
  Snapper: { art: 'snapper', steps: 3, reach: 1, bonk: 1, minus: [2, 4] },
  Sunbug: { art: 'sunbug', steps: 4, reach: 1, bonk: 1, minus: [1, 2], fly: true },
  'King Snapper': { art: 'king', steps: 3, reach: 1, bonk: 2, minus: [5, 5], boss: true },
  Gourdling: { art: 'gourdling', steps: 4, reach: 1, bonk: 2, minus: [5, 8] },
  Leafcrow: { art: 'leafcrow', steps: 5, reach: 1, bonk: 1, plus: [1, 3], fly: true },
  'Acorn Slinger': { art: 'slinger', steps: 3, reach: 2, bonk: 1, minus: [3, 5] },
  Scarecrow: { art: 'scarecrow', steps: 4, reach: 1, bonk: 3, minus: [9, 9], boss: true },
  Nipper: { art: 'nipper', steps: 4, reach: 1, bonk: 2, times: [2, 3] },
  'Snow Lobber': { art: 'lobber', steps: 3, reach: 2, bonk: 2, times: [3, 3] },
  'Frost Bear': { art: 'bear', steps: 4, reach: 1, bonk: 3, times: [2, 2], boss: true },
  Clockling: { art: 'clockling', steps: 4, reach: 1, bonk: 2, times: [2, 3], minus: [3, 6] },
  Kite: { art: 'kite', steps: 5, reach: 1, bonk: 2, times: [3, 3], minus: [2, 5], fly: true },
  Morwick: { art: 'morwick', steps: 4, reach: 2, bonk: 3, times: [2, 2], minus: [7, 7], boss: true, bubbles: 3 }
}
// Growing. A level is 100 points, like the old strategy games. Hits and pops earn some, and so does every win.
export const GROW = { level: 100, hit: 10, pop: 20, help: 12, story: 95, wild: 70, top: 20, power: [10], hearts: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], cap: 30 }
export const COINS = [3, 4, 5, 6, 7]
export const GEAR = { price: [10, 15, 20, 25] }
export const GOODS = {
  apple: { price: 3, art: 'ui-apple', from: 1, heal: 4 },
  cake: { price: 6, art: 'ui-cake', from: 1, heal: 99 },
  bell: { price: 6, art: 'ui-bell', from: 1, wake: true },
  candy: { price: 5, art: 'ui-candy', from: 2, power: 3 },
  boots: { price: 30, art: 'ui-boots', from: 2, worn: true, steps: 1 },
  ring: { price: 30, art: 'ui-ring', from: 3, worn: true, guard: 1 }
}
export const CARRY = 9 // of each snack
// Chests, by land, in the order they appear on the map.
export const CHESTS = [[{ coins: 12 }], [{ berry: 1 }, { coins: 20 }], [{ coins: 25 }, { berry: 1 }], [{ good: 'cake', n: 2 }, { berry: 1 }], [{ berry: 1 }, { good: 'bell', n: 2 }]]
export const FOLK = [
  [['elder', 't1a', 'free-spring'], ['girl', 't1b', 'sword-1'], ['boy', 't1c', 'ui-chest']],
  [['fisher', 't2a', 'snapper-map'], ['girl', 't2b', 'ui-coin'], ['boy', 't2c', 'king-map']],
  [['woodcutter', 't3a', 'leafcrow-map'], ['boy', 't3b', 'ui-xp'], ['grandma', 't3c', 'crown']],
  [['innkeeper', 't4a', 'ui-moon'], ['girl', 't4b', 'pw-crack'], ['grandma', 't4c', 'multiply']],
  [['tinker', 't5a', 'ui-bag'], ['boy', 't5b', 'clockling-map'], ['grandma', 't5c', 'morwick-map']]
]
// Story pages. pic: a full picture. face: a portrait over the battlefield, with something to show in the bubble.
const pic = (name, line = name) => ({ pic: name, line })
const face = (name, line, shows) => ({ face: name, line, shows })
export const STORY = {
  intro: [pic('dance'), pic('globes'), pic('harbor'), pic('meet-alder', 'wizard'), { ...pic('ask-alder', 'ask'), named: true }, pic('boat')],
  before: {
    1: [face('alder', 'b1', ['mudlump-map', 'mudlump-map'])],
    2: [face('posy', null, ['pw-starburst', 'ui-splash', 'thornling-map'])],
    3: [pic('meet-thimble', null), face('thimble', 'b3', ['boar-map', 'pw-shield'])],
    4: [pic('meet-bristle', 'bristle'), face('thimble', 'b4', ['pw-chop', 'ui-rock'])],
    5: [pic('meet-ember', 'ember'), face('ember', 'b5', ['king-map', 'pw-shield'])],
    6: [pic('meet-linnet', 'linnet'), face('linnet', 'b6', ['gourdling-map', 'leafcrow-map'])],
    7: [face('linnet', 'b7', ['leafcrow-map', 'ui-go'])],
    8: [pic('meet-moss', 'moss'), face('moss', 'b8', ['scarecrow-map', 'pw-shell'])],
    9: [pic('meet-crank', 'crank'), face('crank', 'b9', ['nipper-map', 'pw-crack'])],
    10: [face('crank', 'b10', ['ui-eyes', 'ui-go'])],
    11: [face('posy', 'b11', ['clockling-map', 'kite-map'])],
    12: [face('morwick', 'b12', ['ui-bubble'])]
  },
  after: {
    1: [face('posy', 'posy', ['pw-team', 'ui-go'])],
    3: [pic('free-spring', 'spring')],
    5: [pic('free-summer', 'summer')],
    8: [pic('free-fall', 'fall')],
    10: [pic('free-winter', 'winter')],
    12: [pic('end-morwick', 'end1'), pic('end-dance', 'end2'), pic('end-home', 'end3')]
  }
}
export const HINTS = Object.fromEntries(Object.entries({ walk: 3, menu: 3, answer: 3, target: 1, way: 6, page: 2, shop: 2 }).map(([target, solved]) =>
  [target, { target, after: target === 'way' ? 3000 : 4000, stop: { solved } }]))
