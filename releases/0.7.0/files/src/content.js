import { FIELDS } from './art.js'

// The twelve story battles, in order. Everything a battle needs is on its row or among the maps in src/art.js.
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

// Friends. steps: how far they go in a turn (heavy and small friends least, the elf most). guard: taken off every bonk.
// uses: special attacks in one battle, and how many more each promotion brings (learns: one more from level 10 too).
// fight: how much harder a fighter hits. bop: how little a magic or ranged friend does to a monster on the very next square.
// soar: high above everything, so no ground, tree, wall, water or boulder is ever in the way.
// twists: the tornado at the start, then the one each promotion choice adds.
// own: what each kind of ground costs them. first/second: the two promotion choices each time.
export const TEAM = {
  rowan: { fight: 1.3, joins: 1, power: 3, hearts: 7, steps: 3, guard: 1, reach: 1, uses: 2, more: 1, own: {}, gear: 'sword', spells: [null, 'heal', 'bolt'], first: [{ power: 1 }, { steps: 1 }], second: [{ many: 2 }, { bonus: 2, far: 4 }] },
  posy: { bop: 0.6, joins: 2, power: 2, hearts: 5, steps: 3, guard: 0, reach: 1, uses: 3, more: 1, learns: 'comet', own: {}, gear: 'wand', spells: ['dart', 'starburst', 'comet'], first: [{ power: 1 }, { uses: 1 }], second: [{ bonus: 1 }, { soothe: 2 }] },
  thimble: { fight: 1.4, joins: 3, power: 4, hearts: 7, steps: 3, guard: 2, reach: 1, uses: 2, more: 0.5, own: { '^': 1, ',': 1 }, gear: 'axe', spells: ['chop'], first: [{ power: 1 }, { hearts: 2 }], second: [{ bonus: 1 }, { behind: true }] },
  bristle: { fight: 1.2, joins: 4, power: 3, hearts: 6, steps: 3, guard: 1, reach: 1, uses: 1, more: 0.5, own: { T: 1, ',': 1 }, gear: 'glove', spells: ['dig'], first: [{ power: 1 }, { steps: 1 }], second: [{ around: true }, { far: 99 }] },
  ember: { bop: 0.6, joins: 5, power: 3, hearts: 5, steps: 6, guard: 0, reach: 2, uses: 2, more: 1, fly: true, soar: true, own: {}, gear: 'charm', shot: 'ui-gust', spells: ['rekindle'], twists: ['gust', ['blaze', 'frost'], ['rocks', 'storm']], first: [{ power: 1 }, { steps: 1 }], second: [{ all: true }, { far: 99 }] },
  linnet: { bop: 0.6, joins: 6, power: 3, hearts: 5, steps: 5, guard: 0, reach: 3, uses: 2, more: 1, own: { T: 1 }, gear: 'bow', shot: 'fx-arrow', spells: ['arrows'], first: [{ reach: 1 }, { power: 1 }], second: [{ many: 2 }, { bonus: 1 }] },
  moss: { joins: 8, power: 3, hearts: 8, steps: 3, guard: 3, reach: 1, uses: 2, more: 1, own: { ',': 1 }, gear: 'staff', spells: ['shell'], first: [{ power: 1 }, { steps: 1 }], second: [{ soothe: 1 }, { wide: 2 }] },
  crank: { bop: 0.6, joins: 9, power: 4, hearts: 9, steps: 3, guard: 2, reach: 3, uses: 1, more: 0.5, own: { ',': 1, T: 3, '^': 3 }, gear: 'cannon', shot: 'fx-cabbage', spells: ['boom'], first: [{ power: 1 }, { hearts: 2 }], second: [{ bonus: 1 }, { far: 5 }] }
}
// Sprite help by land: the freed spring sprite adds 3, the summer sprite 10. After that the hits multiply instead.
export const HELP = [0, 3, 10, 0, 0]
export const USUAL = [4, 8, 15, 7, 9] // the least a monster is sized for in each land: the hit a friend has there. A team that hits harder than this meets tougher monsters
export const TOUGH = [1, 1.2, 1.4, 1.5, 1.6] // how many of those hits a monster takes, by land, on top of its own number
export const SMALL = 0.62 // every third monster is a small one that often goes in one good hit
export const ALERT = [6, 7, 8, 9, 9] // how near a friend comes, in squares, before a sleeping monster wakes, by land
// The three number levels, picked when a game begins. 0 is easy: the plain numbers in MONSTERS. 1 is for first and second grade
// (within 20, then within 100, then fives and tens of a kind), 2 for third and fourth (two and three figures, tables, sharing out).
// Friends, monsters, shops and maps are the same in all three; only the numbers in the sums are bigger. By land:
// k: what a friend's strength is multiplied by, roll: how much a swing adds by luck (0 to roll - 1). Then each monster's own
// numbers: plus, minus, times, and split, which shares the hit out. gift: what the freed sprite's page shows, sign and number.
export const LEVELS = [null, [
  { k: 2, roll: 2, foes: { Mudlump: { plus: [4, 9] }, Thornling: { plus: [3, 9] }, 'Bramble Boar': { minus: [3, 5] } } },
  { k: 2, roll: 2, foes: { Snapper: { minus: [5, 9] }, Sunbug: { minus: [3, 7] }, 'King Snapper': { minus: [9, 9] } }, gift: ['add', 6] },
  { k: 3, roll: 3, foes: { Gourdling: { minus: [14, 28] }, Leafcrow: { plus: [12, 29] }, 'Acorn Slinger': { minus: [11, 19] }, Scarecrow: { minus: [29, 29] } }, gift: ['add', 30] },
  { k: 1, roll: 2, foes: { Nipper: { times: [3, 5] }, 'Snow Lobber': { times: [4, 5] }, 'Frost Bear': { times: [5, 5] } }, gift: ['multiply', 5] },
  { k: 1, roll: 2, foes: { Clockling: { times: [3, 5], minus: [6, 15] }, Kite: { times: [4, 5], minus: [8, 19] }, Morwick: { times: [5, 5], minus: [18, 18] } } }
], [
  { k: 10, roll: 10, foes: { Mudlump: { plus: [15, 59] }, Thornling: { plus: [17, 49] }, 'Bramble Boar': { minus: [16, 19] } } },
  { k: 10, roll: 10, foes: { Snapper: { minus: [24, 38] }, Sunbug: { minus: [15, 29] }, 'King Snapper': { minus: [47, 47] } }, gift: ['add', 30] },
  { k: 20, roll: 20, foes: { Gourdling: { minus: [115, 189] }, Leafcrow: { plus: [125, 289] }, 'Acorn Slinger': { minus: [86, 148] }, Scarecrow: { minus: [197, 197] } }, gift: ['add', 200] },
  { k: 1, roll: 3, foes: { Nipper: { times: [6, 9] }, 'Snow Lobber': { times: [4, 8], split: [2, 4] }, 'Frost Bear': { times: [7, 7] } }, gift: ['multiply', 9] },
  { k: 2, roll: 2, foes: { Clockling: { times: [3, 6], minus: [15, 38] }, Kite: { times: [3, 5], split: [2, 4] }, Morwick: { times: [4, 4], minus: [37, 37] } } }
]]
export const MONSTERS = {
  Mudlump: { art: 'mudlump', steps: 2, reach: 1, bonk: 2, plus: [1, 3] },
  Thornling: { art: 'thornling', steps: 2, reach: 1, bonk: 2, plus: [1, 2] },
  'Bramble Boar': { art: 'boar', steps: 2, reach: 1, bonk: 3, minus: [1, 1], boss: true },
  Snapper: { art: 'snapper', steps: 2, reach: 1, bonk: 2, minus: [2, 4] },
  Sunbug: { art: 'sunbug', steps: 3, reach: 1, bonk: 2, minus: [1, 2], fly: true },
  'King Snapper': { art: 'king', steps: 2, reach: 1, bonk: 4, minus: [5, 5], boss: true },
  Gourdling: { art: 'gourdling', steps: 3, reach: 1, bonk: 4, minus: [5, 8] },
  Leafcrow: { art: 'leafcrow', steps: 4, reach: 1, bonk: 3, plus: [1, 3], fly: true },
  'Acorn Slinger': { art: 'slinger', steps: 3, reach: 2, bonk: 3, minus: [3, 5] },
  Scarecrow: { art: 'scarecrow', steps: 3, reach: 1, bonk: 5, minus: [9, 9], boss: true },
  Nipper: { art: 'nipper', steps: 3, reach: 1, bonk: 5, times: [2, 3] },
  'Snow Lobber': { art: 'lobber', steps: 3, reach: 2, bonk: 4, times: [3, 3] },
  'Frost Bear': { art: 'bear', steps: 3, reach: 1, bonk: 6, times: [2, 2], boss: true },
  Clockling: { art: 'clockling', steps: 3, reach: 1, bonk: 6, times: [2, 3], minus: [3, 6] },
  Kite: { art: 'kite', steps: 4, reach: 1, bonk: 5, times: [3, 3], minus: [2, 5], fly: true },
  Morwick: { art: 'morwick', steps: 3, reach: 2, bonk: 6, times: [2, 2], minus: [7, 7], boss: true, bubbles: 3 }
}
// Growing. A level is 100 points, like the old strategy games. Hits and pops earn some, and so does every win, more of it in the later lands.
export const GROW = { level: 100, hit: 10, pop: 20, help: 12, story: 95, wild: 70, land: [1, 1.3, 1.7, 2.3, 3], top: 20, power: [10], guard: [12], hearts: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], cap: 30 }
export const COINS = [3, 4, 5, 6, 7]
export const GEAR = { price: [10, 15, 20, 25] }
export const GOODS = {
  apple: { price: 3, art: 'ui-apple', from: 1, heal: 4, meal: 3 }, // meal: extra hearts for the next battle, when eaten on the road
  cake: { price: 6, art: 'ui-cake', from: 1, heal: 99, meal: 6 },
  bell: { price: 6, art: 'ui-bell', from: 1, wake: true },
  candy: { price: 5, art: 'ui-candy', from: 2, power: 3 },
  boots: { price: 30, art: 'ui-boots', from: 2, worn: true, steps: 1 },
  ring: { price: 30, art: 'ui-ring', from: 3, worn: true, guard: 1 },
  berry: { art: 'ui-berry', from: 9, grow: 1 } // never sold: one more heart for good
}
export const SNACKS = ['apple', 'cake', 'bell', 'candy'] // what can be used in a battle
// What blocks the road in each land, and the thing that opens it. One of the monsters is carrying that thing.
// after: the story battle that can only have been won with the way open.
export const QUEST = [{ item: 'key', after: 3 }, { item: 'hammer', after: 5 }, { item: 'planks', after: 7 }, { item: 'lantern', after: 10 }, { item: 'cog', after: 11 }]
export const CARRY = 9 // of each snack
// Chests, by land, in the order they appear on the map.
export const CHESTS = [
  [{ coins: 12 }, { berry: 1 }, { good: 'apple', n: 2 }], [{ berry: 1 }, { coins: 20 }, { good: 'candy', n: 2 }], [{ coins: 25 }, { berry: 1 }, { good: 'boots', n: 1 }],
  [{ good: 'cake', n: 2 }, { berry: 1 }, { coins: 30 }, { good: 'ring', n: 1 }], [{ berry: 1 }, { good: 'bell', n: 2 }, { coins: 40 }, { good: 'cake', n: 2 }]
]
export const FOLK = [
  [['elder', 't1a', 'free-spring'], ['girl', 't1b', 'sword-1'], ['boy', 't1c', 'ui-chest']],
  [['fisher', 't2a', 'snapper-map'], ['girl', 't2b', 'ui-coin'], ['boy', 't2c', 'king-map']],
  [['woodcutter', 't3a', 'leafcrow-map'], ['boy', 't3b', 'ui-xp'], ['grandma', 't3c', 'crown']],
  [['innkeeper', 't4a', 'ui-moon'], ['girl', 't4b', 'pw-crack'], ['grandma', 't4c', 'multiply']],
  [['tinker', 't5a', 'ui-bag'], ['boy', 't5b', 'clockling-map'], ['grandma', 't5c', 'morwick-map']]
]
// Story pages. gift: what a freed sprite does for the team. sail: the boat between two lands. view: a first look over a new land. pic: a full picture. face: a portrait over the battlefield, with something to show in the bubble.
export const sailing = scene => scene.first ? [{ sail: scene.n, long: true, line: null }, { view: scene.n + 1, line: 'sail' + scene.n }] : [{ sail: scene.n, back: !!scene.back, line: null }]
const pic = (name, line = name) => ({ pic: name, line })
const face = (name, line, shows) => ({ face: name, line, shows })
export const STORY = {
  intro: [pic('dance'), pic('globes'), pic('harbor'), pic('meet-alder', 'wizard'), { ...pic('ask-alder', 'ask'), named: true }, pic('boat')],
  before: {
    1: [face('alder', 'b1', ['mudlump-map', 'mudlump-map'])],
    2: [face('posy', null, ['ui-dart', 'ui-splash', 'thornling-map'])],
    3: [pic('meet-thimble', null), face('thimble', 'b3', ['boar-map', 'pw-shield'])],
    4: [pic('meet-bristle', 'bristle'), face('thimble', 'b4', ['pw-chop', 'ui-rock'])],
    5: [pic('meet-ember', 'ember'), face('ember', 'b5', ['king-map', 'pw-shield'])],
    6: [pic('meet-linnet', 'linnet'), face('linnet', 'b6', ['gourdling-map', 'leafcrow-map'])],
    7: [face('linnet', 'b7', ['leafcrow-map', 'ui-feet'])],
    8: [pic('meet-moss', 'moss'), face('moss', 'b8', ['scarecrow-map', 'pw-shell'])],
    9: [pic('meet-crank', 'crank'), face('crank', 'b9', ['nipper-map', 'pw-crack'])],
    10: [face('crank', 'b10', ['ui-eyes', 'ui-feet'])],
    11: [face('posy', 'b11', ['clockling-map', 'kite-map'])],
    12: [face('morwick', 'b12', ['ui-bubble'])]
  },
  after: {
    1: [face('posy', 'posy', ['pw-team', 'ui-feet'])],
    3: [pic('free-spring', 'spring'), { gift: 3, line: null }],
    5: [pic('free-summer', 'summer'), { gift: 5, line: null }],
    8: [pic('free-fall', 'fall'), { gift: 8, line: null }],
    10: [pic('free-winter', 'winter'), { gift: 10, line: null }],
    12: [pic('end-morwick', 'end1'), pic('end-dance', 'end2'), pic('end-home', 'end3')]
  }
}
export const HINTS = Object.fromEntries(Object.entries({ walk: 3, menu: 3, answer: 3, target: 1, way: 6, page: 2, shop: 2 }).map(([target, solved]) =>
  [target, { target, after: target === 'way' ? 3000 : 4000, stop: { solved } }]))
// The spoken clips: how long each lasts in ms, so the music knows when to come back, and its file.
export const LINES = {"dance": 5996, "globes": 5154, "harbor": 5104, "boat": 5116, "b1": 5613, "posy": 5300, "t1a": 5050, "t1b": 4768, "t1c": 5126, "smith": 3457, "grocer": 4658, "b3": 7462, "spring": 6068, "t2a": 4728, "t2b": 5476, "t2c": 4954, "bristle": 6191, "b4": 4918, "ember": 5340, "b5": 5813, "summer": 5734, "t3a": 5625, "t3b": 4164, "t3c": 5319, "linnet": 5230, "b6": 5063, "b7": 5702, "moss": 5961, "b8": 4987, "fall": 6274, "t4a": 5201, "t4b": 5960, "t4c": 3964, "crank": 5366, "b9": 4538, "b10": 5382, "winter": 6167, "t5a": 5689, "t5b": 6037, "t5c": 5275, "b11": 5220, "b12": 6905, "end1": 7114, "end2": 4032, "end3": 5994, "promote": 4623, "treasure": 3954, "wizard": 6743, "ask": 5992, "sail1": 9468, "sail2": 7591, "sail3": 7873, "sail4": 10011, "need": 6847, "rock": 7112, "plus1": 1599, "plus2": 1571, "plus3": 1709, "minus1": 1756, "minus2": 1728, "minus3": 1866, "minus4": 1853, "minus5": 2034, "minus6": 1984, "minus7": 1953, "minus8": 1827, "minus9": 1955, "times2": 1564, "times3": 1702}
export const CLIPS = {
  dance: 'audio/say/dance.mp3',
  globes: 'audio/say/globes.mp3',
  harbor: 'audio/say/harbor.mp3',
  boat: 'audio/say/boat.mp3',
  b1: 'audio/say/b1.mp3',
  posy: 'audio/say/posy.mp3',
  t1a: 'audio/say/t1a.mp3',
  t1b: 'audio/say/t1b.mp3',
  t1c: 'audio/say/t1c.mp3',
  smith: 'audio/say/smith.mp3',
  grocer: 'audio/say/grocer.mp3',
  b3: 'audio/say/b3.mp3',
  spring: 'audio/say/spring.mp3',
  t2a: 'audio/say/t2a.mp3',
  t2b: 'audio/say/t2b.mp3',
  t2c: 'audio/say/t2c.mp3',
  bristle: 'audio/say/bristle.mp3',
  b4: 'audio/say/b4.mp3',
  ember: 'audio/say/ember.mp3',
  b5: 'audio/say/b5.mp3',
  summer: 'audio/say/summer.mp3',
  t3a: 'audio/say/t3a.mp3',
  t3b: 'audio/say/t3b.mp3',
  t3c: 'audio/say/t3c.mp3',
  linnet: 'audio/say/linnet.mp3',
  b6: 'audio/say/b6.mp3',
  b7: 'audio/say/b7.mp3',
  moss: 'audio/say/moss.mp3',
  b8: 'audio/say/b8.mp3',
  fall: 'audio/say/fall.mp3',
  t4a: 'audio/say/t4a.mp3',
  t4b: 'audio/say/t4b.mp3',
  t4c: 'audio/say/t4c.mp3',
  crank: 'audio/say/crank.mp3',
  b9: 'audio/say/b9.mp3',
  b10: 'audio/say/b10.mp3',
  winter: 'audio/say/winter.mp3',
  t5a: 'audio/say/t5a.mp3',
  t5b: 'audio/say/t5b.mp3',
  t5c: 'audio/say/t5c.mp3',
  b11: 'audio/say/b11.mp3',
  b12: 'audio/say/b12.mp3',
  end1: 'audio/say/end1.mp3',
  end2: 'audio/say/end2.mp3',
  end3: 'audio/say/end3.mp3',
  promote: 'audio/say/promote.mp3',
  treasure: 'audio/say/treasure.mp3',
  wizard: 'audio/say/wizard.mp3',
  ask: 'audio/say/ask.mp3',
  sail1: 'audio/say/sail1.mp3',
  sail2: 'audio/say/sail2.mp3',
  sail3: 'audio/say/sail3.mp3',
  sail4: 'audio/say/sail4.mp3',
  need: 'audio/say/need.mp3',
  rock: 'audio/say/rock.mp3',
  plus1: 'audio/say/plus1.mp3',
  plus2: 'audio/say/plus2.mp3',
  plus3: 'audio/say/plus3.mp3',
  minus1: 'audio/say/minus1.mp3',
  minus2: 'audio/say/minus2.mp3',
  minus3: 'audio/say/minus3.mp3',
  minus4: 'audio/say/minus4.mp3',
  minus5: 'audio/say/minus5.mp3',
  minus6: 'audio/say/minus6.mp3',
  minus7: 'audio/say/minus7.mp3',
  minus8: 'audio/say/minus8.mp3',
  minus9: 'audio/say/minus9.mp3',
  times2: 'audio/say/times2.mp3',
  times3: 'audio/say/times3.mp3'
}
