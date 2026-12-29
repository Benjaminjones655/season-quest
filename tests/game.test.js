import test from 'node:test'
import assert from 'node:assert/strict'
import { CONTENT, TEAM, MONSTERS, GOODS, STORY, FOLK, CHESTS } from '../src/content.js'
import { WORLDS, TOWNS, FIELDS, WILDS } from '../src/maps.js'
import { SHEET } from '../art/atlas.js'
import { PLACES } from '../src/places.js'
import { LINES } from '../src/lines.js'
import { newSave, repair } from '../src/save.js'
import { onTheWay, join, games, heroName } from '../src/save.js'
import { readFileSync } from 'node:fs'
import { field, cell, distance, cost, flood } from '../src/field.js'
import { rangeOf, startBattle, fieldOf, lights, mover, stats, member, living, strikeTargets, spellTargets, ask, solve, choices, land, support, nextTurn, approach, wall, star, look } from '../src/battle.js'
import { placeOf, spots, storyAt, solid, doorAt, battleAt } from '../src/journey.js'
import { parts } from '../kit/main.js'
import { assemble } from '../kit/runtime.js'
import { memoryStore } from '../kit/save.js'
import { rng } from '../kit/rng.js'
import { next } from './player.js'
import { learned } from '../src/game.js'
import { tap } from '../kit/tests/stub.js'

const at = (n, seed = 5) => { const s = onTheWay(newSave(), n); join(s, n); startBattle(s, n, rng(seed)); return s }
const goTo = (s, id) => { const b = s.battle; b.turn = b.order.findIndex(([k, i]) => k === 'f' && b.units[i].id === id); const u = mover(b); b.from = b.cursor = u.at; return u }
const play = (save, seed = 3) => { const store = memoryStore(); const game = assemble(parts, { saves: store, seed, frames: null }); game.start(); game.tick(16); if (save) { game.jump('start') } return game }

test('every picture, sprite and spoken line the story names is there', () => {
  const pages = [...STORY.intro, ...Object.values(STORY.before).flat(), ...Object.values(STORY.after).flat()]
  for (const p of pages) { assert.ok(p.line === null || p.line in LINES, p.line); if (p.pic) assert.ok(PLACES[p.pic], p.pic); else assert.ok(SHEET.sprites['face-' + p.face]) }
  for (const name of [...pages.flatMap(p => p.shows || []), ...FOLK.flat().map(f => f[2])]) assert.ok(SHEET.sprites[name] || PLACES[name], name)
  for (const [who, line] of FOLK.flat()) assert.ok(SHEET.sprites['folk-' + who] && SHEET.sprites['face-' + who] && line in LINES, who)
  for (const [id, d] of Object.entries(TEAM)) {
    for (let i = 0; i < 5; i++) for (const pose of ['front', 'step', 'back', 'side', 'stride', 'ready', 'attack', 'cheer']) assert.ok(SHEET.sprites[`${id}-${i}-${pose}`], `${id}-${i}-${pose}`)
    for (let i = 1; i < 5; i++) assert.ok(SHEET.sprites[`${d.gear}-${i}`])
  }
  for (const m of Object.values(MONSTERS)) for (const pose of ['map', 'hop', 'ready', 'bonk']) assert.ok(SHEET.sprites[`${m.art}-${pose}`])
  for (const g of Object.values(GOODS)) assert.ok(SHEET.sprites[g.art])
})
test('every map has its painting, at the size its squares need', () => {
  WORLDS.forEach((rows, i) => assert.deepEqual(PLACES[`world-${i + 1}`].at.slice(2), [rows[0].length * 24, rows.length * 24]))
  TOWNS.forEach((rows, i) => assert.deepEqual(PLACES[`town-${i + 1}`].at.slice(2), [rows[0].length * 24, rows.length * 24]))
  const fits = (p, rows) => assert.ok(p.at[2] >= 360 && p.at[3] >= 240 && (p.off[0] + rows[0].length) * 24 <= p.at[2] && (p.off[1] + rows.length) * 24 <= p.at[3])
  for (const c of CONTENT) fits(PLACES[`battle-${c.n}`], FIELDS[c.n].rows)
  WILDS.forEach((w, i) => fits(PLACES[`wild-${i + 1}`], w.rows))
})
test('story battles come in order and cannot be walked round; every chest, town and way on can be reached', () => {
  for (let land = 1; land <= 5; land++) {
    const s = { ...newSave(), land, won: 0 }; const f = placeOf(s); const start = spots(f, 'S')[0]
    const walk = no => { const seen = new Set([start]); const q = [start]; while (q.length) { const p = q.pop(); for (const d of [1, -1, f.w, -f.w]) { const n = p + d; if (!seen.has(n) && n >= 0 && n < f.w * f.h && Math.abs(n % f.w - p % f.w) <= 1 && !'#~'.includes(f.rows[Math.floor(n / f.w)][n % f.w]) && !no.has(n)) { seen.add(n); q.push(n) } } } return seen }
    const open = walk(new Set())
    for (const p of [...spots(f, 'T'), ...spots(f, 'X'), ...spots(f, 'C')]) assert.ok(open.has(p))
    assert.equal(spots(f, 'C').length, CHESTS[land - 1].length)
    const fights = spots(f, '23456789abc').sort((a, b) => storyAt(s, a) - storyAt(s, b))
    fights.forEach((p, i) => { const cut = walk(new Set([p])); assert.ok(!cut.has(spots(f, 'X')[0])); for (const later of fights.slice(i + 1)) assert.ok(!cut.has(later)); assert.ok(cut.has(spots(f, 'T')[0])) })
    const t = { ...s, place: 'town' }; const g = placeOf(t)
    assert.equal(spots(g, 'N').length, 3); assert.deepEqual([...'WIH'].map(k => doorAt(t, spots(g, k)[0])), ['weapons', 'goods', 'shrine'])
  }
  assert.equal(battleAt('c'), 12)
})
test('lit squares match the step costs for every friend on every battlefield', () => {
  for (const c of CONTENT) {
    const s = at(c.n)
    for (const u of s.battle.units) {
      goTo(s, u.id); const st = stats(member(s, u.id)); const f = fieldOf(s.battle); const no = wall(s.battle, 'f')
      const best = new Map([[u.at, 0]]) // settle by brute force
      for (let k = 0; k < st.steps; k++) for (const [p, d] of [...best]) for (let q = 0; q < f.w * f.h; q++) if (distance(f, p, q) === 1 && !no.has(q)) { const e = d + cost(f, q, st); if (e <= st.steps && e < (best.get(q) ?? 99)) best.set(q, e) }
      const free = [...best.keys()].filter(p => p === u.at || !s.battle.units.some(v => v.at === p)).sort((a, b) => a - b)
      assert.deepEqual([...lights(s).lit].sort((a, b) => a - b), free, `${u.id} in ${c.id}`)
    }
  }
})
test('swords need the next square, magic reaches two and arrows three', () => {
  const s = at(9); const f = fieldOf(s.battle); const m = s.battle.foes[0]
  s.battle.foes.slice(1).forEach(x => { x.hp = 0 })
  for (const [id, reach] of [['rowan', 1], ['posy', 2], ['linnet', 3], ['crank', 3], ['moss', 1]]) {
    member(s, id).path = []; const u = goTo(s, id)
    for (let p = 0; p < f.w * f.h; p++) { u.at = p; assert.equal(strikeTargets(s, u).includes(m.id), distance(f, p, m.at) <= reach) }
  }
})
test('every question shows the numbers it uses, and a right answer takes exactly that many hearts', () => {
  for (const c of CONTENT) for (let seed = 1; seed < 30; seed++) {
    const s = at(c.n, seed); const b = s.battle; const random = rng(seed)
    for (const u of b.units) for (const m of living(b)) {
      goTo(s, u.id); b.act = 'strike'; b.target = m.id; ask(s, random); const q = b.q
      assert.equal(q.a, star(s, u)); assert.ok(q.tiles.includes(solve(q)) && new Set(q.tiles).size === 3 && q.tiles.every(t => t >= 0))
      assert.equal(q.b, m.times || m.plus || m.minus)
      const value = q.then ? solve(q.then) : solve(q); assert.ok(value >= 1, `${u.id} against ${m.kind}`)
      if (m.times) assert.ok(m.times <= 3)
    }
    const m = living(b)[0]; const u = goTo(s, 'rowan'); const before = m.hp; const v = Math.min(3, before); m.bubbles = 0; b.act = 'strike'; b.target = m.id
    const shown = land(s, v); assert.equal(m.hp, before - v); assert.equal(shown[0].value, v); assert.ok(u)
  }
})
test('the right answer is as likely in any of the three places', () => {
  const random = rng(4); const seen = [0, 0, 0]
  for (let i = 0; i < 3000; i++) { const q = choices({ a: 7, op: '-', b: 3 }, random); seen[q.tiles.indexOf(4)]++ }
  for (const n of seen) assert.ok(n > 900 && n < 1100, String(seen))
})
test('every power does what it promises', () => {
  const s = at(9); const b = s.battle; const f = fieldOf(b)
  const lone = (id, foeCells) => { const u = goTo(s, id); u.cool = 0; b.foes.forEach((m, i) => { m.hp = foeCells[i] === undefined ? 0 : m.max; m.bubbles = 0; if (foeCells[i] !== undefined) m.at = foeCells[i] }); return u }
  const here = cell(f, 5, 0)
  for (const m of s.team) m.path = []
  let u = lone('posy', [here + 2, here + 3, here + 2 + f.w]); u.at = here
  b.act = 'starburst'; b.target = 0; assert.equal(land(s, 2)[0].hits.length, 3, 'the burst reaches both neighbours'); assert.equal(u.cool, 3)
  u = lone('linnet', [here + 3, here + 2, here + 1]); u.at = here; b.act = 'arrows'; b.target = 0; assert.equal(land(s, 2)[0].hits.length, 2)
  member(s, 'linnet').path = [0, 0]; assert.equal(land(s, 1)[0].hits.length, 3); member(s, 'linnet').path = []
  u = lone('bristle', [here + 4]); u.at = here; b.act = 'dig'; b.target = 0; assert.deepEqual(spellTargets(s, u, 'dig'), [0]); land(s, 1); assert.equal(distance(f, u.at, b.foes[0].at), 1)
  u = goTo(s, 'ember'); const down = b.units[0]; down.hp = 0; down.at = u.at + 1; assert.deepEqual(spellTargets(s, u, 'rekindle'), [down.id]); support(s, 'rekindle', down.id); assert.equal(down.hp, down.max)
  u = goTo(s, 'moss'); const pal = b.units[1]; pal.at = u.at + 1; support(s, 'shell', 'moss'); assert.ok(u.shell && pal.shell)
  member(s, 'rowan').path = [0]; u = goTo(s, 'rowan'); u.hp = 1; support(s, 'heal', 'rowan'); assert.equal(u.hp, 5)
  member(s, 'rowan').path = [0, 1]; assert.equal(stats(member(s, 'rowan')).far, 4)
})
test('both promotion choices of every friend change something, and all five looks differ', () => {
  for (const id of Object.keys(TEAM)) {
    const m = { id, lv: 1, xp: 0, path: [], weapon: 0, worn: null, berries: 0 }
    const seen = [[], [0], [1], [0, 0], [0, 1]].map(path => JSON.stringify(stats({ ...m, path })))
    assert.notEqual(seen[1], seen[2]); assert.notEqual(seen[3], seen[4]); assert.equal(new Set(seen).size, 5)
    assert.deepEqual([[], [0], [1], [1, 0], [0, 1]].map(path => look({ path })), [0, 1, 2, 3, 4])
  }
})
test('nobody can lose: a tired team wakes up, monsters keep their damage and bonks shrink to one', () => {
  const s = at(8); const b = s.battle; b.units.forEach(u => { u.hp = 0 }); b.foes[0].hp = 1; b.foes.forEach(m => { m.awake = false })
  const shown = nextTurn(s); assert.ok(shown.some(a => a.kind === 'nap')); assert.ok(b.tired && b.units.some(u => u.hp > 0)); assert.equal(b.foes[0].hp, 1)
  for (const a of shown) if (a.kind === 'bonk') assert.equal(a.loss, 1)
})
test('monsters never share a square or stand in the water, over long battles', () => {
  for (const c of CONTENT) {
    const s = at(c.n, 11); const b = s.battle; const f = fieldOf(b)
    for (let i = 0; i < 120; i++) {
      nextTurn(s)
      const all = [...b.units, ...living(b)]; assert.equal(new Set(all.map(u => u.at)).size, all.length, c.id)
      for (const m of living(b)) if (!MONSTERS[m.kind].fly) assert.ok(isFinite(cost(f, m.at, {})), `${m.kind} in ${c.id}`)
    }
  }
})
test('a friend sent forward by the menu always gets nearer or can already hit', () => {
  for (const c of CONTENT) for (let seed = 1; seed < 12; seed++) {
    const s = at(c.n, seed); const b = s.battle
    for (let i = 0; i < 40 && living(b).length; i++) { const u = mover(b); if (u && !strikeTargets(s, u).length) { const path = approach(b, 'f', u, stats(member(s, u.id))); assert.ok(lights(s).lit.includes(path.at(-1))); u.at = path.at(-1) } nextTurn(s) }
    assert.ok(b.units.some(u => strikeTargets(s, u).length), `${c.id}: somebody reached a target`)
  }
})
test('damaged saves are mended and good ones come back whole', () => {
  for (const c of CONTENT) { const s = at(c.n); assert.deepEqual(repair(JSON.parse(JSON.stringify(s))), s, c.id) }
  const s = at(6); const keys = Object.keys(s); const bad = [null, -1, 'x', [], {}, 1e9, NaN]
  for (const k of keys) for (const v of bad) { const r = repair({ ...JSON.parse(JSON.stringify(s)), [k]: v }); assert.ok(!solid(r, r.at)); if (r.battle) lights(r) }
  for (const k of Object.keys(s.battle)) for (const v of bad) { const r = repair({ ...s, battle: { ...s.battle, [k]: v } }); lights(r); assert.ok(living(r.battle).length) }
  for (const v of [...bad, { v: 1, page: 3 }]) assert.equal(repair(v).scene.id, 'intro')
})
test('shops take the right coins and never sell what cannot be paid for', () => {
  const s = onTheWay(newSave(), 2); s.place = 'town'; const door = spots(placeOf(s), 'W')[0]; s.at = door + placeOf(s).w
  const game = assemble(parts, { saves: memoryStore({ save: s }), seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a'); tap(game, 'up'); game.tick(300)
  assert.equal(game.state.play.mode, 'weapons')
  const before = game.state.save; tap(game, 'a'); const after = game.state.save
  assert.equal(after.coins, before.coins - 10); assert.equal(after.team[0].weapon, 1)
  tap(game, 'a'); assert.equal(game.state.save.coins, after.coins, 'no better sword is sold here'); tap(game, 'right'); tap(game, 'a'); assert.equal(game.state.save.team[1].weapon, 1); assert.equal(game.state.save.coins, 0)
})
test('the search for the way never asks for an unreachable square', () => { const f = field(['..', '..']); assert.equal(flood(f, 0, {}, new Set()).dist.size, 4); assert.ok(play()) })
test('the page after a battle shows all the experience it gave, and the bag holds what it says', () => {
  for (let seed = 1; seed < 6; seed++) {
    const s = at(3, seed); const total = m => m.lv * 100 + m.xp; const had = Object.fromEntries(s.team.map(m => [m.id, total(m)])); const bag = { ...s.bag }; const coins = s.coins
    const game = assemble(parts, { saves: memoryStore({ save: s }), seed, frames: null }); game.start(); game.tick(16); tap(game, 'a')
    for (let n = 0; n < 6000 && game.state.play.mode !== 'spoils'; n++) { const b = next(game.state); if (b) tap(game, b); else game.tick(67) }
    const end = game.state.save; assert.equal(end.coins, coins + end.spoils.coins); assert.equal(Object.keys(end.spoils.items).length, 1)
    for (const k of Object.keys(bag)) assert.ok(end.bag[k] === bag[k] + (end.spoils.items[k] || 0))
    for (const old of end.spoils.team) { const m = end.team.find(x => x.id === old.id); assert.equal(total(old), had[old.id]); assert.ok(learned(old, m) >= 95) }
    assert.deepEqual(repair(JSON.parse(JSON.stringify(end))), end)
    for (let i = 0; i < end.team.length; i++) { assert.equal(game.state.play.tally.index, i); tap(game, 'a'); assert.equal(game.state.play.tally.index, i, 'the first A fills the bar'); tap(game, 'a') }
    assert.notEqual(game.state.play?.mode, 'spoils')
  }
})
test('choosing attack lights exactly the squares it can hit, even with nobody there', () => {
  for (const c of CONTENT) {
    const s = at(c.n); const f = fieldOf(s.battle)
    for (const u of s.battle.units) {
      goTo(s, u.id); const reach = stats(member(s, u.id)).reach; const lit = rangeOf(s, u, 'strike')
      for (let p = 0; p < f.w * f.h; p++) if (p !== u.at && f.rows[Math.floor(p / f.w)][p % f.w] !== '#') assert.equal(lit.includes(p), distance(f, u.at, p) <= reach)
      if (reach === 1) assert.ok(lit.length <= 4)
      for (const spell of TEAM[u.id].spells.filter(Boolean)) for (const id of spellTargets(s, u, spell).filter(Number.isInteger)) assert.ok(rangeOf(s, u, spell).includes(s.battle.foes[id].at))
    }
  }
  const s = at(1); const game = assemble(parts, { saves: memoryStore({ save: s }), seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a')
  for (let n = 0; n < 200 && game.state.play.mode !== 'menu'; n++) { const b = next(game.state); if (b) tap(game, b); else game.tick(67) }
  assert.equal(game.state.play.range.length, 0); tap(game, 'up'); assert.equal(game.state.play.range.length, 4)
  tap(game, 'a'); assert.equal(game.state.play.mode, 'menu', 'nobody to hit: still choosing'); tap(game, 'a'); assert.notEqual(game.state.play.mode, 'menu', 'the next A moves on')
})
test('attack always asks which enemy, only offers those in reach, and B goes back', () => {
  const s = at(2); const b = s.battle; const f = fieldOf(b); const u = goTo(s, 'posy'); s.battle.phase = 'menu'; b.foes.forEach(m => { m.awake = true })
  const near = Array.from({ length: f.w * f.h }, (_, p) => p).filter(p => distance(f, p, u.at) === 2 && isFinite(cost(f, p, {})) && !b.units.some(v => v.at === p))
  b.foes[0].at = near[0]; b.foes[1].at = near[1]
  for (const many of [1, 2]) {
    const save = JSON.parse(JSON.stringify(s)); if (many === 1) save.battle.foes[1].at = f.w * f.h - 1 - [...f.rows.at(-1)].reverse().findIndex(c => c === '.')
    save.battle.moved = true
    const game = assemble(parts, { saves: memoryStore({ save }), seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a')
    assert.equal(game.state.play.mode, 'menu'); tap(game, 'a'); const g = () => game.state.play
    assert.equal(g().mode, 'target'); assert.equal(g().targets.length, strikeTargets(save, save.battle.units.find(v => v.id === 'posy')).length); assert.equal(g().targets.length, many); assert.ok(g().range.length)
    if (many === 2) { const first = g().s.battle.target; tap(game, 'right'); assert.notEqual(g().s.battle.target, first) }
    tap(game, 'b'); assert.equal(g().mode, 'menu'); tap(game, 'a'); tap(game, 'a'); assert.equal(g().mode, 'question')
  }
})
test('the hero takes the name the player types, asked once, and can be renamed', () => {
  const store = memoryStore(); const game = assemble(parts, { saves: store, seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a')
  const g = () => game.state.play; const type = word => { for (const c of word) { const to = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ<>'.indexOf(c); for (let n = 0; g().naming && g().naming.at !== to && n < 40; n++) tap(game, g().naming.at < to ? (to - g().naming.at >= 7 ? 'down' : 'right') : 'left'); tap(game, 'a') } }
  assert.equal(g().mode, 'name'); type('MAXX<'); assert.equal(g().naming.text, 'MAX'); type('>')
  assert.equal(g().mode, 'story'); assert.equal(heroName(store.get('save')), 'MAX')
  const again = assemble(parts, { saves: store, seed: 2, frames: null }); again.start(); again.tick(16); tap(again, 'a')
  assert.equal(again.state.play.mode, 'saves', 'not asked again'); tap(again, 'up'); tap(again, 'a'); assert.equal(again.state.play.naming.text, 'MAX')
  for (let i = 0; i < 3; i++) tap(again, 'b'); assert.equal(again.state.play.mode, 'name'); tap(again, 'b'); assert.equal(again.state.play.mode, 'saves', 'B with nothing typed goes back'); assert.equal(store.get('save').name, 'MAX')
})
test('three games are kept apart: a new one, opening either, and throwing one away', () => {
  const v2 = JSON.parse(readFileSync(new URL('./saves/v2.json', import.meta.url))); const store = memoryStore({ save: v2 })
  const open = () => { const x = assemble(parts, { saves: store, seed: 2, frames: null }); x.start(); x.tick(16); tap(x, 'a'); return x }
  let game = open(); const g = () => game.state.play; assert.equal(g().mode, 'name', 'an older game is kept, and asks for a name'); tap(game, 'a'); for (let i = 0; i < 3; i++) tap(game, 'down'); for (let i = 0; i < 6; i++) tap(game, 'right'); tap(game, 'a')
  assert.equal(g().mode, 'saves'); assert.deepEqual(games(game.state.save).map(x => !!x), [true, false, false]); const team = JSON.stringify(v2.team)
  tap(game, 'right'); assert.equal(g().pick.at, 1); tap(game, 'down'); assert.equal(g().pick.row, 'game', 'nothing to throw away there'); tap(game, 'a')
  assert.equal(g().mode, 'story'); assert.equal(game.state.save.won, 0); assert.equal(game.state.save.name, 'A'); assert.equal(JSON.stringify(game.state.save.shelf[0].team), team)
  game = open(); assert.equal(g().pick.at, 1); tap(game, 'left'); tap(game, 'a'); assert.equal(JSON.stringify(game.state.save.team), team); assert.equal(game.state.save.won, v2.won); assert.equal(game.state.save.slot, 0); assert.ok(game.state.save.shelf[1])
  game = open(); tap(game, 'down'); tap(game, 'a'); assert.ok(g().pick.ask); assert.equal(g().pick.yes, false); tap(game, 'a'); assert.ok(games(game.state.save)[0], 'the hand starts on keeping it')
  tap(game, 'right'); tap(game, 'down'); tap(game, 'a'); tap(game, 'right'); tap(game, 'a'); assert.deepEqual(games(game.state.save).map(x => !!x), [true, false, false]); assert.equal(JSON.stringify(game.state.save.team), team, 'the other game is untouched')
  tap(game, 'left'); tap(game, 'down'); tap(game, 'a'); tap(game, 'right'); tap(game, 'a'); assert.deepEqual(games(game.state.save), [null, null, null]); assert.equal(game.state.save.name, 'A')
  assert.deepEqual(repair(store.get('save')), store.get('save'))
  tap(game, 'a'); assert.equal(g().mode, 'story')
})
test('a save that will not write loses neither game', () => {
  const s = onTheWay(newSave(), 5); delete s.direct; const store = memoryStore({ save: s }); let fail = false
  const game = assemble(parts, { saves: { ...store, set: (k, v) => { if (fail && k === 'save') throw Error('full'); store.set(k, v) } }, seed: 1, frames: null }); game.start(); game.tick(16); tap(game, 'a'); fail = true
  const before = JSON.stringify(game.state.save); tap(game, 'right'); tap(game, 'a'); assert.equal(JSON.stringify(game.state.save), before); assert.equal(game.state.play.mode, 'saves')
  tap(game, 'left'); tap(game, 'down'); tap(game, 'a'); tap(game, 'right'); tap(game, 'a'); assert.equal(JSON.stringify(game.state.save), before)
})
