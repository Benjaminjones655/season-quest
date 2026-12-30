import test from 'node:test'
import assert from 'node:assert/strict'
import { CONTENT, TEAM, MONSTERS, GOODS, STORY, FOLK, CHESTS, QUEST, SNACKS, LINES } from '../src/content.js'
import { WORLDS, TOWNS, FIELDS, WILDS } from '../src/art.js'
import { SHEET } from '../art/atlas.js'
import { PLACES } from '../src/art.js'
import { newSave, repair } from '../src/save.js'
import { onTheWay, join, games, heroName } from '../src/save.js'
import { readFileSync } from 'node:fs'
import { field, cell, distance, cost, flood } from '../src/layout.js'
import { boosts, rangeOf, startBattle, fieldOf, lights, mover, stats, member, living, strikeTargets, spellTargets, canHit, aiming, siteOf, swing, PROPS, usesLeft, spellsOf, canPromote, numbers, ask, solve, choices, land, support, nextTurn, approach, wall, star, look } from '../src/battle.js'
import { placeOf, spots, storyAt, solid, doorAt, battleAt, square, boatAt } from '../src/save.js'
import { parts } from '../kit/main.js'
import { assemble } from '../kit/runtime.js'
import { memoryStore } from '../kit/save.js'
import { rng } from '../kit/rng.js'
import { next } from './player.js'
import { learned, sideOf } from '../src/game.js'
import { tap } from '../kit/tests/stub.js'
import { called, count, perk } from '../src/draw.js'

const at = (n, seed = 5) => { const s = onTheWay(newSave(), n); s.found = QUEST.flatMap((q, i) => n >= q.after ? [i + 1] : []); s.opened = [...s.found]; join(s, n); startBattle(s, n, rng(seed)); return s }
const goTo = (s, id) => { const b = s.battle; b.turn = b.order.findIndex(([k, i]) => k === 'f' && b.units[i].id === id); const u = mover(b); b.from = b.cursor = u.at; return u }
const play = (save, seed = 3) => { const store = memoryStore(); const game = assemble(parts, { saves: store, seed, frames: null }); game.start(); game.tick(16); if (save) { game.jump('start') } return game }

test('every picture, sprite and spoken line the story names is there', () => {
  const pages = [...STORY.intro, ...Object.values(STORY.before).flat(), ...Object.values(STORY.after).flat()]
  for (const p of pages) { assert.ok(p.line === null || p.line in LINES, p.line); if (p.gift) continue; if (p.pic) assert.ok(PLACES[p.pic], p.pic); else assert.ok(SHEET.sprites['face-' + p.face]) }
  for (const name of [...pages.flatMap(p => p.shows || []), ...FOLK.flat().map(f => f[2])]) assert.ok(SHEET.sprites[name] || PLACES[name], name)
  for (const [who, line] of FOLK.flat()) assert.ok(SHEET.sprites['folk-' + who] && SHEET.sprites['face-' + who] && line in LINES, who)
  for (const [id, d] of Object.entries(TEAM)) {
    for (let i = 0; i < 5; i++) for (const pose of ['front', 'step', 'back', 'up1', 'up2', 'side', 'stride', 'ready', 'attack', 'cheer']) assert.ok(SHEET.sprites[`${id}-${i}-${pose}`], `${id}-${i}-${pose}`)
    for (let i = 1; i < 5; i++) assert.ok(SHEET.sprites[`${d.gear}-${i}`])
  }
  for (const m of Object.values(MONSTERS)) for (const pose of ['map', 'hop', 'ready', 'bonk']) assert.ok(SHEET.sprites[`${m.art}-${pose}`])
  for (const g of Object.values(GOODS)) assert.ok(SHEET.sprites[g.art])
  for (const q of QUEST) for (const k of ['', '-shut', '-open']) assert.ok(SHEET.sprites['q-' + q.item + k])
  for (let n = 1; n < 5; n++) { assert.deepEqual(PLACES['sail-' + n].at.slice(2), [720, 240]); assert.ok('sail' + n in LINES && SHEET.sprites['sprite-' + n]) }
  for (let i = 0; i < 5; i++) for (const name of [`thimble-${i}-leap`, `thimble-${i}-slam`, `bristle-${i}-dive`, `bristle-${i}-burst`, `posy-${i}-cast`, `posy-${i}-bonk`]) assert.ok(SHEET.sprites[name], name)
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
test('each land has one thing in the way, and the monsters hiding what opens it can always be reached first', () => {
  for (let land = 1; land <= 5; land++) {
    const s = { ...newSave(), land, won: 0 }; const f = placeOf(s); const [k, g] = [spots(f, 'k'), spots(f, 'g')]; assert.equal(k.length, 1); assert.equal(g.length, 1)
    const from = [spots(f, 'S')[0]]; const seen = new Set(from); while (from.length) { const p = from.pop(); for (const d of [1, -1, f.w, -f.w]) { const q = p + d; if (!seen.has(q) && !'#~g'.includes(f.rows[Math.floor(q / f.w)][q % f.w])) { seen.add(q); from.push(q) } } }
    assert.ok(seen.has(k[0]), 'the carrier is on this side'); assert.ok(!seen.has(spots(f, 'X')[0]), 'nobody leaves without opening it')
    const after = CONTENT.filter(c => c.land === land && spots(f, '123456789abc'[c.n - 1]).some(p => !seen.has(p))).map(c => c.n); assert.equal(Math.min(...after), QUEST[land - 1].after)
    assert.ok(solid(s, g[0])); assert.ok(!solid({ ...s, opened: [land] }, g[0])); if (land < 5) assert.ok(boatAt(f) !== undefined)
  }
})
test('the phoenix goes furthest, then the elf, and nobody is left behind', () => {
  const steps = Object.fromEntries(Object.keys(TEAM).map(id => [id, stats({ id, lv: 1, xp: 0, path: [], weapon: 0, worn: null, berries: 0 }).steps]))
  assert.ok(Object.values(steps).every(n => n >= 3)); assert.ok(Object.entries(steps).every(([id, n]) => id === 'ember' || n < steps.ember)); assert.ok(Object.entries(steps).every(([id, n]) => ['ember', 'linnet'].includes(id) || n < steps.linnet))
  assert.ok(Math.max(...Object.values(MONSTERS).map(m => m.steps)) <= 4)
})
test('a special runs out, and is back in the next battle; Posy has three spells to choose from as she learns', () => {
  const s = at(4); const b = s.battle; const u = goTo(s, 'thimble'); const f = fieldOf(b); b.foes.forEach((m, i) => { m.hp = i ? 0 : 99; m.max = 99; m.bubbles = 0 }); b.foes[0].at = u.at + 1; assert.ok(f)
  assert.equal(usesLeft(s, u), 2); b.act = 'chop'; b.target = 0; land(s, 1); assert.equal(usesLeft(s, u), 1); land(s, 1); assert.equal(usesLeft(s, u), 0); land(s, 1); assert.equal(usesLeft(s, u), 0)
  startBattle(s, 4, rng(1)); assert.equal(usesLeft(s, goTo(s, 'thimble')), 2)
  const posy = more => ({ id: 'posy', lv: 1, xp: 0, path: [], weapon: 0, worn: null, berries: 0, ...more })
  assert.deepEqual(spellsOf(posy()), ['dart', 'starburst']); assert.deepEqual(spellsOf(posy({ lv: 10 })), ['dart', 'starburst', 'comet'])
  const uses = [posy(), posy({ lv: 10 }), posy({ path: [0] }), posy({ path: [1] }), posy({ path: [1, 0] })].map(m => stats(m).uses); assert.equal(uses[0], 3); assert.ok(uses.every((n, i) => !i || n > uses[i - 1]), String(uses))
  assert.equal(stats({ ...posy(), id: 'bristle' }).uses, 1)
})
test('defense takes hearts off every bonk, and a bonk never does nothing', () => {
  const s = at(8); const b = s.battle; const u = goTo(s, 'moss'); b.units.forEach(v => { if (v !== u) v.hp = 0 }); b.foes.forEach((m, i) => { m.hp = i ? 0 : 9; m.awake = true }); const spot = [1, -1].map(d => u.at + d).find(p => isFinite(cost(fieldOf(b), p, {}))); b.foes[0].at = spot; b.turn = -1; b.order = [['m', 0], ['f', b.units.indexOf(u)]]
  const bonk = nextTurn(s).find(a => a.kind === 'bonk'); assert.equal(bonk.loss, Math.max(1, MONSTERS[b.foes[0].kind].bonk - stats(member(s, 'moss')).guard))
})
test('lit squares match the step costs for every friend on every battlefield', () => {
  for (const c of CONTENT) {
    const s = at(c.n)
    for (const u of s.battle.units) {
      goTo(s, u.id); const st = stats(member(s, u.id)); const f = fieldOf(s.battle); const no = wall(s.battle, 'f', st)
      const best = new Map([[u.at, 0]]) // settle by brute force
      for (let k = 0; k < st.steps; k++) for (const [p, d] of [...best]) for (let q = 0; q < f.w * f.h; q++) if (distance(f, p, q) === 1 && !no.has(q)) { const e = d + cost(f, q, st); if (e <= st.steps && e < (best.get(q) ?? 99)) best.set(q, e) }
      const free = [...best.keys()].filter(p => p === u.at || st.soar || f.rows[Math.floor(p / f.w)][p % f.w] !== 'x').filter(p => p === u.at || !s.battle.units.some(v => v.at === p)).sort((a, b) => a - b)
      assert.deepEqual([...lights(s).lit].sort((a, b) => a - b), free, `${u.id} in ${c.id}`)
    }
  }
})
test('the phoenix flies over everything, may hover anywhere, and is still there after switching off', () => {
  const m = { id: 'ember', lv: 1, xp: 0, path: [], weapon: 0, worn: null, berries: 0 }; const seen = new Set()
  for (const c of CONTENT.filter(c => c.n >= 5)) {
    const s = at(c.n); const b = s.battle; const u = goTo(s, 'ember'); const f = fieldOf(b); const st = stats(m)
    b.foes.forEach(v => { v.awake = true })
    for (let p = 0; p < f.w * f.h; p++) {
      assert.equal(cost(f, p, st), 1); if ([...b.units, ...living(b)].some(v => v.at === p)) continue
      const kind = b.rocks[p] ? 'o' : f.rows[Math.floor(p / f.w)][p % f.w]; if (seen.has(kind)) continue; seen.add(kind)
      u.at = b.from = b.cursor = p; b.phase = 'walk'; const back = repair(JSON.parse(JSON.stringify(s))); assert.equal(back.battle.units.find(v => v.id === 'ember').at, p, `hovering over ${kind} in battle ${c.n}`)
      assert.ok(lights(s).lit.length > 1)
    }
  }
  for (const kind of '#~x') assert.ok(seen.has(kind), kind)
})
test('each promotion gives the phoenix a stronger tornado', () => {
  const m = path => ({ id: 'ember', lv: 1, xp: 0, path, weapon: 0, worn: null, berries: 0 })
  assert.deepEqual([[], [0], [1], [0, 0], [0, 1], [1, 0], [1, 1]].map(p => spellsOf(m(p))), [['gust', 'rekindle'], ['blaze', 'rekindle'], ['frost', 'rekindle'], ['rocks', 'blaze', 'rekindle'], ['storm', 'blaze', 'rekindle'], ['rocks', 'frost', 'rekindle'], ['storm', 'frost', 'rekindle']])
  for (const t of ['gust', 'blaze', 'frost', 'rocks', 'storm']) for (const k of ['tw-' + t, `tw-${t}-b`, 'ui-' + t]) assert.ok(SHEET.sprites[k], k)
  const s = at(8); const b = s.battle; const f = fieldOf(b); const u = goTo(s, 'ember'); const foe = b.foes[0]; b.foes.forEach((v, i) => { v.hp = i < 3 ? 99 : 0; v.max = 99 }); const mid = cell(f, 4, 4)
  foe.at = mid; b.foes[1].at = mid + 1; b.foes[2].at = mid + f.w * 2; u.at = mid - 2; b.target = 0
  const hits = act => { b.act = act; return land(s, 1)[0].hits.length }
  assert.deepEqual(['gust', 'frost', 'blaze', 'rocks', 'storm'].map(hits), [1, 1, 2, 2, 3])
})
test('Thimble leaps to a monster up to three squares away, and slow friends start in front', () => {
  const s = at(7); const b = s.battle; const u = goTo(s, 'thimble'); const f = fieldOf(b); const mid = cell(f, 4, 4); b.foes.forEach((v, i) => { v.hp = i ? 0 : 99; v.max = 99 })
  b.units.forEach((v, i) => { if (v !== u) v.at = i }); let row = 0; const open = p => isFinite(cost(f, p, {})) && !f.snags.includes(p) && !b.rocks[p]
  let here = -1; for (row = 1; row < f.h && here < 0; row++) for (let x = 0; x + 3 < f.w; x++) if ([0, 1, 2, 3].every(i => open(cell(f, x + i, row)))) { here = cell(f, x, row); break }
  assert.ok(here >= 0 && mid); u.at = here; b.foes[0].at = here + 3; assert.deepEqual(spellTargets(s, u, 'chop'), [0]); b.act = 'chop'; b.target = 0; land(s, 1); assert.equal(distance(f, u.at, here + 3), 1)
  for (const c of CONTENT.filter(c => c.n >= 3)) { const t = at(c.n); const g = fieldOf(t.battle); const gap = v => Math.min(...t.battle.foes.map(m => distance(g, m.at, v.at))); const who = id => gap(t.battle.units.find(v => v.id === id)); if (c.n >= 6) assert.ok(who('thimble') <= who('linnet'), `battle ${c.n}`) }
})
test('from the third land on, most monsters take more than one ordinary hit', () => {
  for (const c of CONTENT.filter(c => c.n >= 6)) { let one = 0; let all = 0
    for (let seed = 1; seed < 15; seed++) { const s = at(c.n, seed); const b = s.battle; const mid = b.units.map(u => star(s, u)).sort((x, y) => x - y)[b.units.length >> 1]; for (const m of b.foes) { all++; const hit = m.times && m.split ? (mid * m.times) / m.split : (mid + (m.plus || 0)) * (m.times || 1) - (m.minus || 0); if (hit >= m.max) one++ } }
    assert.ok(one / all < 0.5, `battle ${c.n}: ${one} of ${all}`) }
})
test('medium and hard: every sum works out, fits its level, and survives being switched off', () => {
  const most = [null, [40, 40, 120, 90, 110], [140, 160, 999, 180, 200]]
  for (const level of [1, 2]) for (const c of CONTENT) for (let seed = 1; seed < 25; seed++) {
    const s = onTheWay(newSave(), c.n); s.level = level; join(s, c.n); const random = rng(seed); startBattle(s, c.n, random); const b = s.battle
    for (const u of b.units) for (const m of living(b)) for (const act of ['strike', u.id === 'posy' ? 'comet' : 'strike']) {
      goTo(s, u.id); b.act = act; b.target = m.id; ask(s, random); const q = b.q; const first = solve(q); const value = q.then ? solve(q.then) : first; const where = `${level} ${c.id} ${u.id} ${JSON.stringify(q)}`
      assert.ok(q.a >= swing(s, u, act, m) && Number.isInteger(first) && Number.isInteger(value) && value >= 1 && first <= most[level][c.land - 1], where)
      for (const t of q.then ? [q.tiles, choices(q.then, random, level).tiles] : [q.tiles]) assert.ok(t.length === 3 && new Set(t).size === 3 && t.every(v => Number.isInteger(v) && v >= 1), where)
      assert.equal(q.op, m.times ? 'x' : m.plus ? '+' : '-'); if (level === 1) assert.ok(!m.split)
      if (m !== living(b)[b.units.indexOf(u) % living(b).length]) continue // saving is tried once for each friend
      b.moved = true; const kept = repair(JSON.parse(JSON.stringify(s))); assert.equal(kept.level, level); assert.deepEqual(kept.battle.q, q); assert.deepEqual(kept.battle.foes, b.foes)
    }
  }
  assert.equal(numbers({ level: 0, land: 1 }).k, 1); assert.equal(repair({ ...newSave(), level: 7 }).level, 0)
})
test('swords and wands need the next square, sparks reach two and arrows three', () => {
  const s = at(9); const f = fieldOf(s.battle); const m = s.battle.foes[0]
  s.battle.foes.slice(1).forEach(x => { x.hp = 0 })
  for (const [id, reach] of [['rowan', 1], ['posy', 1], ['ember', 2], ['linnet', 3], ['crank', 3], ['moss', 1]]) {
    member(s, id).path = []; const u = goTo(s, id)
    for (let p = 0; p < f.w * f.h; p++) { u.at = p; assert.equal(strikeTargets(s, u).includes(m.id), distance(f, p, m.at) <= reach) }
  }
})
test('every question shows the numbers it uses, and a right answer takes exactly that many hearts', () => {
  for (const c of CONTENT) for (let seed = 1; seed < 30; seed++) {
    const s = at(c.n, seed); const b = s.battle; const random = rng(seed)
    for (const u of b.units) for (const m of living(b)) {
      goTo(s, u.id); b.act = 'strike'; b.target = m.id; ask(s, random); const q = b.q
      assert.equal(q.a, swing(s, u, 'strike', m)); assert.ok(q.tiles.includes(solve(q)) && new Set(q.tiles).size === 3 && q.tiles.every(t => t >= 0))
      assert.equal(q.b, m.times || m.plus || m.minus)
      const value = q.then ? solve(q.then) : solve(q); assert.ok(value >= 1, `${u.id} against ${m.kind}`)
      if (m.times) assert.ok(m.times <= 3)
    }
    const m = living(b)[0]; const u = goTo(s, 'rowan'); const before = m.hp; const v = Math.min(3, before); m.bubbles = 0; b.act = 'strike'; b.target = m.id
    const shown = land(s, v); assert.equal(m.hp, before - v); assert.equal(shown[0].value, v); assert.ok(u)
  }
})
test('no two battles are laid out alike, and every one of them can be fought', () => {
  for (const c of CONTENT) for (const wild of [false, true]) {
    const looks = new Set(); const counts = new Set(); let things = 0; const runs = 40
    for (let seed = 1; seed <= runs; seed++) {
      const s = onTheWay(newSave(), c.n); join(s, c.n); startBattle(s, wild ? 0 : c.n, rng(seed)); const b = s.battle; const f = fieldOf(b); const where = `${c.id} ${wild ? 'wayside ' : ''}seed ${seed}`
      assert.ok(b.site, where + ' was laid out'); looks.add(JSON.stringify([b.site, b.foes.map(m => m.at)])); counts.add(b.foes.length); things += b.site.props.length
      const everyone = [...b.units, ...b.foes].map(u => u.at); assert.equal(new Set(everyone).size, everyone.length, where)
      const { dist } = flood(f, b.units[0].at, {}, new Set(f.snags)) // the slowest friends cannot cross thorns
      for (const p of everyone) assert.ok(dist.has(p) && !f.snags.includes(p), where + ': all on ground that can be walked to')
      for (const u of b.units) { goTo(s, u.id); assert.ok(lights(s).lit.length > 1, where + ': room to move'); assert.ok(b.foes.every(m => distance(f, u.at, m.at) >= 5), where + ': nobody starts beside a monster') }
      assert.equal(b.foes.filter(m => MONSTERS[m.kind].boss).length, wild ? 0 : FIELDS[c.n].monsters.filter(m => MONSTERS[m[2]].boss).length, where)
      const [, , w, h] = PLACES[siteOf(b).from].at; assert.ok(f.w * 24 <= w && f.h * 24 <= h)
    }
    assert.ok(looks.size === runs, c.id); assert.ok(things / runs >= 2, `${c.id} ${things / runs}`); if (c.n > 1) assert.ok(counts.size > 1, c.id + ' has different numbers of monsters')
  }
  for (const land of [1, 2, 3, 4, 5]) for (const kind of Object.keys(PROPS)) assert.ok(SHEET.sprites[`g${land}-${kind}`])
})
test('thorns can be stepped through but nobody stops there, and only wings cross a pool', () => {
  const s = at(5); const b = s.battle; b.site = { from: 'battle-5', flip: false, props: [['snag', 2, 3], ['pool', 4, 2]] }; b.foes.forEach((m, i) => { m.at = 13 + 14 * i }); b.units.forEach((u, i) => { u.at = 14 * (11 + i % 3) + Math.floor(i / 3) }); const f = fieldOf(b)
  let u = goTo(s, 'rowan'); u.at = b.from = cell(f, 1, 3); let l = lights(s); assert.ok(!l.lit.includes(cell(f, 2, 3))); assert.ok(l.pass.includes(cell(f, 2, 3))); assert.ok(l.lit.includes(cell(f, 3, 3)))
  u.at = b.from = cell(f, 3, 3); assert.ok(!lights(s).pass.includes(cell(f, 4, 3))); u.at = 14 * 13 + 3
  u = goTo(s, 'ember'); u.at = b.from = cell(f, 3, 3); assert.ok(lights(s).lit.includes(cell(f, 4, 3)))
})
test('left to themselves, slow walkers go round thorns and always arrive', () => {
  const s = at(5); const b = s.battle; const f0 = fieldOf(b); b.site = { from: 'battle-5', flip: false, props: Array.from({ length: f0.h - 1 }, (_, y) => ['snag', 3, y]) }; const f = fieldOf(b)
  const u = goTo(s, 'thimble'); b.units.forEach((v, i) => { if (v !== u) v.at = cell(f, 0, i) }); b.foes.forEach((m, i) => { m.at = i ? f.w * f.h - 1 : cell(f, 4, 3); if (i) m.hp = 0 }); u.at = cell(f, 2, 3)
  let turns = 0; for (; distance(f, u.at, b.foes[0].at) > 1 && turns < 30; turns++) { const path = approach(b, 'f', u, stats(member(s, 'thimble'))); assert.ok(path.length > 1, 'never stands still'); assert.ok(!path.some(p => f.snags.includes(p))); u.at = path.at(-1) }
  assert.ok(turns < 30)
})
test('a dizzy friend lying in the only way through gets up after a quiet spell', () => {
  const s = at(3); const b = s.battle; const m = b.foes.at(-1); b.foes.forEach(x => { if (x !== m) x.hp = 0 }); m.awake = false; const posy = b.units[1]; posy.hp = 0; let rose = null
  for (let i = 0; i < 20 && !rose; i++) rose = nextTurn(s).find(a => a.kind === 'cast' && a.on[0] === 'posy')
  assert.ok(rose); assert.ok(posy.hp > 0 && posy.hp < posy.max); assert.equal(new Set([...b.units, m].map(u => u.at)).size, b.units.length + 1)
})
test('fighters hit hardest up close; wands, bows and cannons only bop there', () => {
  for (const c of CONTENT.slice(8)) {
    const s = at(c.n); const b = s.battle; const f = fieldOf(b); for (const m of s.team) Object.assign(m, { path: [], lv: 10, weapon: 2 }); const m = b.foes[0]; Object.assign(m, { plus: 1, minus: 0, times: 0 }); m.at = cell(f, 8, 8)
    const close = id => { const u = goTo(s, id); u.at = cell(f, 9, 8); return swing(s, u, 'strike', m) }; const far = id => { const u = goTo(s, id); u.at = cell(f, 10, 8); return swing(s, u, 'strike', m) }
    for (const soft of ['posy', 'ember', 'linnet', 'crank']) for (const hard of ['rowan', 'thimble', 'bristle']) assert.ok(close(soft) < close(hard), `${soft} ${hard}`)
    assert.ok(close('thimble') >= close('rowan')); for (const id of ['ember', 'linnet', 'crank']) assert.ok(close(id) < far(id), id)
    const posy = goTo(s, 'posy'); posy.at = cell(f, 9, 8); assert.ok(swing(s, posy, 'dart', m) > swing(s, posy, 'strike', m)); for (const [id, act] of [['thimble', 'chop'], ['bristle', 'dig']]) { const u = goTo(s, id); u.at = cell(f, 9, 8); assert.ok(swing(s, u, act, m) >= swing(s, u, 'strike', m), id) }
  }
})
test('a battle saved by 0.4.0 goes on where it was', () => {
  const s = at(6); const b = s.battle; delete b.site; const plan = FIELDS[6]; const f = fieldOf(b); b.units.forEach((u, i) => { u.at = cell(f, ...plan.friends[i]) }); b.foes = b.foes.slice(0, 3); b.foes.forEach((m, i) => { m.at = cell(f, plan.monsters[i][0], plan.monsters[i][1]) }); b.order = [...b.units.map((_, i) => ['f', i]), ['m', 0], ['m', 1], ['m', 2]]; b.from = b.cursor = mover(b).at
  assert.deepEqual(repair(JSON.parse(JSON.stringify(s))), s)
  const t = at(6); for (const site of [null, 1, {}, { from: 'battle-12', props: [] }, { from: 'battle-6', props: [['tall', 99, 0]] }, { from: 'battle-6', props: 'x' }]) { const r = repair({ ...JSON.parse(JSON.stringify(t)), battle: { ...t.battle, site } }); lights(r); assert.ok(living(r.battle).length) }
})
test('the right answer is as likely in any of the three places', () => {
  const random = rng(4); const seen = [0, 0, 0]
  for (let i = 0; i < 3000; i++) { const q = choices({ a: 7, op: '-', b: 3 }, random); seen[q.tiles.indexOf(4)]++ }
  for (const n of seen) assert.ok(n > 900 && n < 1100, String(seen))
})
test('every power does what it promises', () => {
  const s = at(9); const b = s.battle; const f = fieldOf(b)
  const lone = (id, foeCells) => { const u = goTo(s, id); u.used = 0; b.foes.forEach((m, i) => { m.hp = foeCells[i] === undefined ? 0 : m.max; m.bubbles = 0; if (foeCells[i] !== undefined) m.at = foeCells[i] }); return u }
  const here = cell(f, 5, 0)
  for (const m of s.team) m.path = []
  let u = lone('posy', [here + 2, here + 3, here + 2 + f.w]); u.at = here
  b.act = 'starburst'; b.target = 0; assert.equal(land(s, 2)[0].hits.length, 3, 'the burst reaches both neighbours'); assert.equal(u.used, 1)
  u = lone('linnet', [here + 3, here + 2, here + 1]); u.at = here; b.act = 'arrows'; b.target = 0; assert.equal(land(s, 2)[0].hits.length, 2)
  member(s, 'linnet').path = [0, 0]; assert.equal(land(s, 1)[0].hits.length, 3); member(s, 'linnet').path = []
  u = lone('bristle', [here + 4]); u.at = here; b.act = 'dig'; b.target = 0; assert.deepEqual(spellTargets(s, u, 'dig'), [0]); land(s, 1); assert.equal(distance(f, u.at, b.foes[0].at), 1)
  u = goTo(s, 'ember'); u.at = here; const down = b.units[0]; down.hp = 0; down.at = u.at + 1; assert.deepEqual(spellTargets(s, u, 'rekindle'), [down.id]); support(s, 'rekindle', down.id); assert.equal(down.hp, down.max)
  u = goTo(s, 'moss'); u.at = here; const pal = b.units[1]; pal.at = u.at + 1; support(s, 'shell', 'moss'); assert.ok(u.shell && pal.shell)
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
    for (let i = 0; i < 40 && living(b).length; i++) { const u = mover(b); if (u && !canHit(s, u)) { const path = approach(b, 'f', u, aiming(s, u)); assert.ok(lights(s).lit.includes(path.at(-1))); u.at = path.at(-1) } nextTurn(s) }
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
      for (const spell of spellsOf(member(s, u.id))) for (const id of spellTargets(s, u, spell).filter(Number.isInteger)) assert.ok(rangeOf(s, u, spell).includes(s.battle.foes[id].at))
    }
  }
  const s = at(1); const game = assemble(parts, { saves: memoryStore({ save: s }), seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a')
  for (let n = 0; n < 200 && game.state.play.mode !== 'menu'; n++) { const b = next(game.state); if (b) tap(game, b); else game.tick(67) }
  assert.equal(game.state.play.range.length, 0); tap(game, 'up'); assert.equal(game.state.play.range.length, 4)
  tap(game, 'a'); assert.equal(game.state.play.mode, 'menu', 'nobody to hit: still choosing'); tap(game, 'a'); assert.notEqual(game.state.play.mode, 'menu', 'the next A moves on')
})
test('attack always asks which enemy, only offers those in reach, and B goes back', () => {
  const s = at(2); const b = s.battle; const f = fieldOf(b); const u = goTo(s, 'posy'); s.battle.phase = 'menu'; b.foes.forEach(m => { m.awake = true })
  const near = Array.from({ length: f.w * f.h }, (_, p) => p).filter(p => distance(f, p, u.at) === 1 && isFinite(cost(f, p, {})) && !b.units.some(v => v.at === p))
  b.foes[0].at = near[0]; b.foes[1].at = near[1]
  for (const many of [1, 2]) {
    const save = JSON.parse(JSON.stringify(s)); if (many === 1) save.battle.foes[1].at = f.w * f.h - 1 - [...f.rows.at(-1)].reverse().findIndex(c => c === '.')
    save.battle.moved = true
    const game = assemble(parts, { saves: memoryStore({ save }), seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a')
    assert.equal(game.state.play.mode, 'menu'); const g = () => game.state.play; assert.equal(sideOf(g().s.battle, g().menu), 'left', 'beside a monster Posy is offered her magic first'); tap(game, 'up'); tap(game, 'a')
    assert.equal(g().mode, 'target'); assert.equal(g().targets.length, strikeTargets(save, save.battle.units.find(v => v.id === 'posy')).length); assert.equal(g().targets.length, many); assert.ok(g().range.length)
    if (many === 2) { const first = g().s.battle.target; tap(game, 'right'); assert.notEqual(g().s.battle.target, first) }
    tap(game, 'b'); assert.equal(g().mode, 'menu'); tap(game, 'up'); tap(game, 'a'); tap(game, 'a'); assert.equal(g().mode, 'question')
  }
})
test('the hero takes the name the player types, asked once, and can be renamed', () => {
  const store = memoryStore(); const game = assemble(parts, { saves: store, seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a')
  const g = () => game.state.play; const type = word => { for (const c of word) { const to = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ<>'.indexOf(c); for (let n = 0; g().naming && g().naming.at !== to && n < 40; n++) tap(game, g().naming.at < to ? (to - g().naming.at >= 7 ? 'down' : 'right') : 'left'); tap(game, 'a') } }
  assert.equal(g().mode, 'name'); type('MAXX<'); assert.equal(g().naming.text, 'MAX'); type('>')
  assert.equal(g().mode, 'level', 'then how big the numbers are'); tap(game, 'b'); assert.equal(g().mode, 'name'); assert.equal(g().naming.text, 'MAX'); type('>'); tap(game, 'a')
  assert.equal(g().mode, 'story'); assert.equal(heroName(store.get('save')), 'MAX'); assert.equal(store.get('save').level, 0)
  const again = assemble(parts, { saves: store, seed: 2, frames: null }); again.start(); again.tick(16); tap(again, 'a')
  assert.equal(again.state.play.mode, 'saves', 'not asked again'); tap(again, 'up'); tap(again, 'a'); assert.equal(again.state.play.naming.text, 'MAX')
  for (let i = 0; i < 3; i++) tap(again, 'b'); assert.equal(again.state.play.mode, 'name'); tap(again, 'b'); assert.equal(again.state.play.mode, 'saves', 'B with nothing typed goes back'); assert.equal(store.get('save').name, 'MAX')
})
test('three games are kept apart: a new one, opening either, and throwing one away', () => {
  const v2 = JSON.parse(readFileSync(new URL('./saves/v2.json', import.meta.url))); const store = memoryStore({ save: v2 })
  const open = () => { const x = assemble(parts, { saves: store, seed: 2, frames: null }); x.start(); x.tick(16); tap(x, 'a'); return x }
  let game = open(); const g = () => game.state.play; assert.equal(g().mode, 'name', 'an older game is kept, and asks for a name'); tap(game, 'a'); for (let i = 0; i < 3; i++) tap(game, 'down'); for (let i = 0; i < 6; i++) tap(game, 'right'); tap(game, 'a')
  assert.equal(g().mode, 'saves'); assert.deepEqual(games(game.state.save).map(x => !!x), [true, false, false]); const team = JSON.stringify(v2.team.map(m => ({ ...m, treat: null })))
  tap(game, 'right'); assert.equal(g().pick.at, 1); tap(game, 'down'); assert.equal(g().pick.row, 'game', 'nothing to throw away there'); tap(game, 'a')
  assert.equal(g().mode, 'level'); tap(game, 'b'); assert.equal(g().mode, 'saves'); assert.equal(g().pick.at, 1); assert.equal(game.state.save.slot, 0, 'nothing begun yet'); tap(game, 'a'); tap(game, 'left'); tap(game, 'right'); tap(game, 'right'); tap(game, 'right'); tap(game, 'a')
  assert.equal(game.state.save.level, 2); assert.equal(game.state.save.shelf[0].level, 0, 'each game keeps its own level')
  assert.equal(g().mode, 'story'); assert.equal(game.state.save.won, 0); assert.equal(game.state.save.name, 'A'); assert.equal(JSON.stringify(game.state.save.shelf[0].team), team)
  game = open(); assert.equal(g().pick.at, 1); tap(game, 'left'); tap(game, 'a'); assert.equal(JSON.stringify(game.state.save.team), team); assert.equal(game.state.save.won, v2.won); assert.equal(game.state.save.slot, 0); assert.ok(game.state.save.shelf[1])
  game = open(); tap(game, 'down'); tap(game, 'a'); assert.ok(g().pick.ask); assert.equal(g().pick.yes, false); tap(game, 'a'); assert.ok(games(game.state.save)[0], 'the hand starts on keeping it')
  tap(game, 'right'); tap(game, 'down'); tap(game, 'a'); tap(game, 'right'); tap(game, 'a'); assert.deepEqual(games(game.state.save).map(x => !!x), [true, false, false]); assert.equal(JSON.stringify(game.state.save.team), team, 'the other game is untouched')
  tap(game, 'left'); tap(game, 'down'); tap(game, 'a'); tap(game, 'right'); tap(game, 'a'); assert.deepEqual(games(game.state.save), [null, null, null]); assert.equal(game.state.save.name, 'A')
  assert.deepEqual(repair(store.get('save')), store.get('save'))
  tap(game, 'a'); assert.equal(g().mode, 'level'); tap(game, 'a'); assert.equal(g().mode, 'story')
})
test('a save that will not write loses neither game', () => {
  const s = onTheWay(newSave(), 5); delete s.direct; const store = memoryStore({ save: s }); let fail = false
  const game = assemble(parts, { saves: { ...store, set: (k, v) => { if (fail && k === 'save') throw Error('full'); store.set(k, v) } }, seed: 1, frames: null }); game.start(); game.tick(16); tap(game, 'a'); fail = true
  const before = JSON.stringify(game.state.save); tap(game, 'right'); tap(game, 'a'); tap(game, 'a'); assert.equal(JSON.stringify(game.state.save), before); assert.equal(game.state.play.mode, 'level'); tap(game, 'b'); assert.equal(game.state.play.mode, 'saves')
  tap(game, 'left'); tap(game, 'down'); tap(game, 'a'); tap(game, 'right'); tap(game, 'a'); assert.equal(JSON.stringify(game.state.save), before)
})
test('on the road: B opens the bag, food waits for the next battle, a berry stays for good, worn things swap', () => {
  const s = onTheWay(newSave(), 4); Object.assign(s.bag, { apple: 1, berry: 1, boots: 1, ring: 1, bell: 1 }); s.team[0].worn = 'ring'
  const store = memoryStore({ save: s }); const game = assemble(parts, { saves: store, seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a'); const g = () => game.state.play; const save = () => game.state.save
  tap(game, 'b'); assert.equal(g().mode, 'team'); tap(game, 'down'); assert.equal(g().team.row, 'bag')
  tap(game, 'a'); assert.equal(g().team.row, 'who'); tap(game, 'a'); assert.equal(save().bag.apple, 0); assert.equal(save().team[0].treat, 'apple')
  const pick = name => { for (let i = 0; i < 9; i++) { tap(game, 'left') } const list = Object.keys(GOODS).filter(k => save().bag[k] > 0); while (list[g().team.pick] !== name) tap(game, 'right') }
  pick('bell'); tap(game, 'a'); assert.equal(g().team.row, 'bag', 'the bell is for battles')
  const before = stats(save().team[0]); pick('berry'); tap(game, 'a'); tap(game, 'a'); assert.equal(stats(save().team[0]).hearts, before.hearts + 1)
  pick('boots'); tap(game, 'a'); tap(game, 'a'); assert.equal(save().team[0].worn, 'boots'); assert.equal(save().bag.ring, 2); assert.equal(stats(save().team[0]).steps, before.steps + 1)
  tap(game, 'b'); assert.equal(g().mode, 'roam')
  const t = JSON.parse(JSON.stringify(save())); assert.deepEqual(repair(t), t); startBattle(t, 4, rng(1)); assert.equal(t.battle.units[0].max, stats(t.team[0]).hearts + GOODS.apple.meal); assert.equal(t.team[0].treat, null)
})
test('the road is shut until the right monsters give up the key, then opens for good', () => {
  for (const land of [1, 2, 3, 4, 5]) {
    const n = QUEST[land - 1].after; const s = onTheWay(newSave(), n); s.found = s.found.filter(x => x !== land); s.opened = s.opened.filter(x => x !== land); const f = placeOf(s); const gate = square(land, 'g')
    s.at = gate - 1; s.face = 'right'; const store = memoryStore({ save: s }); const game = assemble(parts, { saves: store, seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a'); const g = () => game.state.play; assert.ok(f)
    tap(game, 'right'); assert.equal(g().mode, 'talk'); assert.equal(g().talk.lost, land); tap(game, 'a'); assert.equal(g().s.at, gate - 1)
    for (let i = 0; i < 9000 && !(game.state.save.found.includes(land) && g().mode === 'roam'); i++) { const b = next(game.state); if (b) tap(game, b); else game.tick(67) }
    assert.ok(game.state.save.found.includes(land), 'land ' + land); assert.ok(!game.state.save.opened.includes(land))
    for (let i = 0; i < 4000 && !game.state.save.opened.includes(land); i++) { const b = next(game.state); if (b) tap(game, b); else game.tick(67) }
    assert.ok(game.state.save.opened.includes(land)); assert.ok(!solid(game.state.save, gate)); assert.deepEqual(repair(JSON.parse(JSON.stringify(game.state.save))), game.state.save)
  }
})
test('a land ends with a sprite set free and a voyage to the next, never the title picture', () => {
  for (const n of [3, 5, 8, 10]) {
    const s = at(n); const land = s.land; Object.assign(s, { battle: null, won: n, at: spots(placeOf(s), '123456789abc'[n - 1])[0], spoils: { n, coins: 5, items: {}, team: s.team.map(m => ({ id: m.id, lv: m.lv, xp: m.xp })) } })
    const store = memoryStore({ save: repair(s) }); const game = assemble(parts, { saves: store, seed: 2, frames: null }); game.start(); game.tick(16); tap(game, 'a'); const seen = []
    for (let i = 0; i < 400 && !(game.state.save.land > land && game.state.play?.mode === 'roam'); i++) {
      if (game.state.screen === 'title') { assert.equal(game.state.save.crossing, land); if (seen.at(-1) !== 'voyage') seen.push('voyage') } else if (game.state.play.mode === 'story') { const k = Object.keys(game.state.play.page)[0]; if (seen.at(-1) !== k) seen.push(k) }
      tap(game, 'a'); game.tick(200)
    }
    assert.deepEqual(seen, ['pic', 'gift', 'voyage', 'view']); assert.equal(game.state.save.land, land + 1); assert.equal(game.state.save.sailed, land); assert.ok(!('crossing' in game.state.save))
    // switched off at sea: the title, the list of games, and then the new land
    const half = assemble(parts, { saves: memoryStore({ save: { ...repair(s), name: 'A', direct: false, spoils: null, land: land + 1, at: square(land + 1, 'S'), sailed: land, crossing: land, scene: { id: 'sail', n: land, first: true, page: 1 } } }), seed: 2, frames: null }); half.start(); half.tick(16); assert.ok(!half.state.save?.crossing); tap(half, 'a'); assert.equal(half.state.play.mode, 'saves'); tap(half, 'a'); assert.equal(half.state.play.page.view, land + 1)
  }
})
test('every save 0.3.0 could write opens in the same place in the story', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v3.json', import.meta.url))); const s = repair(old)
  for (const k of ['won', 'land', 'coins', 'name', 'slot']) assert.deepEqual(s[k], old[k], k)
  assert.deepEqual(s.team.map(({ treat, ...m }) => m), old.team); assert.equal(s.chests.length, old.chests.length); assert.deepEqual(repair(s), s)
})
test('a real 0.4.0 save, switched off in the middle of a battle, opens in that same battle', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v4.json', import.meta.url))); const s = repair(old); assert.ok(old.battle && !old.battle.site)
  for (const k of ['n', 'round', 'turn', 'foes', 'units', 'order']) assert.deepEqual(s.battle[k], old.battle[k], k)
  for (const k of ['won', 'land', 'coins', 'name', 'slot', 'team', 'level']) assert.deepEqual(s[k], old[k], k)
  const game = assemble(parts, { saves: memoryStore({ save: old }), seed: 3, frames: null }); game.start(); game.tick(16)
  for (let i = 0; i < 9000 && (game.state.screen === 'title' || game.state.play?.s?.battle || i < 20); i++) { const b = next(game.state); b ? tap(game, b) : game.tick(67) }
  assert.equal(game.state.save.won, old.battle.n)
})
function recorder () { // every picture and number a page asks for, and where
  const seen = []; let [k, ox, oy] = [1, 0, 0]; const old = []
  const ctx = { save: () => old.push([k, ox, oy]), restore: () => { [k, ox, oy] = old.pop() }, translate: (x, y) => { ox += x * k; oy += y * k }, scale: z => { k *= z } }
  const art = { size: name => { const v = SHEET.sprites[name]; assert.ok(v, 'no picture called ' + name); return [v.at[2], v.at[3]] } }
  const sprite = (name, x, y, w, h) => { const [aw, ah] = art.size(name); seen.push({ name, x: ox + x * k, y: oy + y * k, w: (w ?? aw) * k, h: (h ?? ah) * k }) }
  return { seen, ctx, art, sprite, panel () {}, digits: (n, x, y) => seen.push({ n, x: ox + x * k, y: oy + y * k, w: 0, h: 0 }), alpha: (_, fn) => fn() }
}
test('every sum there can be has its counting picture, and it shows the right numbers', () => {
  const worth = (seen, kind) => seen.reduce((sum, p, i) => sum + (p.name?.startsWith('cube-' + kind) ? 1 : 0), 0)
  for (const op of ['+', '-']) {
    for (let a = 1; a <= 30; a++) for (let b = 1; b <= (op === '-' ? a : 30 - a); b++) {
      const p = recorder(); count(p, { a, op, b }); const plates = p.seen.reduce((n, q) => n + (q.n || 0), 0)
      const [blue, orange, gone] = ['a', 'b', 'x'].map(k => worth(p.seen, k)); assert.equal(blue + orange + gone + plates, op === '+' ? a + b : a, a + op + b); if (op === '-') assert.equal(gone, b)
      for (const q of p.seen) assert.ok(q.name === undefined || !q.name.startsWith('cube') || q.w >= 14, `${a}${op}${b}: blocks too small`)
    }
    for (let a = 31; a < 520; a += 7) for (let b = 3; b < Math.min(a, 290); b += 11) {
      const p = recorder(); count(p, { a, op, b }); assert.ok(p.seen.length > 1)
      if (op === '-' && a < 100) { const crossed = p.seen.filter(q => q.name?.startsWith('cube-x')); assert.equal(crossed.reduce((n, q) => n + (q.w > q.h * 1.3 ? 10 : 1), 0), b, a + '-' + b) }
      else assert.equal(worth(p.seen, 'a') + worth(p.seen, 'b') + p.seen.reduce((n, q) => n + (q.n || 0), 0), a + b, a + op + b)
    }
  }
  for (let a = 1; a <= 33; a++) for (let b = 1; b <= 9; b++) { const p = recorder(); count(p, { a, op: 'x', b }); assert.equal(worth(p.seen, 'a') + worth(p.seen, 'b') + p.seen.reduce((n, q) => n + (q.n || 0), 0), a * b, a + 'x' + b) }
  // nothing leaves the panel
  for (const [a, op, b] of [[79, '+', 59], [77, '+', 29], [99, '+', 99], [519, '-', 289], [30, '-', 9], [28, '+', 2], [9, 'x', 5], [16, 'x', 9], [33, 'x', 6], [69, '-', 19], [90, '-', 9], [98, '-', 9]]) { const p = recorder(); count(p, { a, op, b }); for (const q of p.seen) assert.ok(q.x - q.w / 2 >= 24 && q.x + q.w / 2 <= 336 && q.y - q.h / 2 >= 164 && q.y + q.h / 2 <= 209, `${a}${op}${b}: ${JSON.stringify(q)}`) }
})
test('every promotion says what it brings with real pictures, never the see-through square of the battlefield', () => {
  for (const id of Object.keys(TEAM)) for (const path of [[], [0], [1]]) for (const n of [0, 1]) {
    const p = recorder(); perk(p, { id, path, lv: 20, weapon: 0, berries: 0, worn: null }, n, 100, 184); assert.ok(p.seen.length >= 3, id)
    for (const q of p.seen) { assert.ok(!['reach', 'light'].includes(q.name), id); assert.ok(q.x - q.w / 2 >= 41 && q.x + q.w / 2 <= 159, `${id} ${path} ${n}: ${JSON.stringify(q)}`) }
  }
})
test('a friend’s page counts everything carried or eaten, and says what each thing adds', () => {
  for (const id of Object.keys(TEAM)) for (const worn of [null, 'boots', 'ring']) for (const treat of [null, 'candy', 'cake', 'apple']) for (const weapon of [0, 3]) {
    const m = { id, lv: 12, xp: 0, path: [], weapon, berries: 2, worn, treat }; const has = boosts(m); const st = stats(m)
    for (const k of Object.keys(has)) { assert.equal(has[k].base + has[k].from.reduce((n, [, x]) => n + x, 0), has[k].now, k); for (const [art] of has[k].from) assert.ok(SHEET.sprites[art], art) }
    assert.equal(has.steps.now, st.steps); assert.equal(has.guard.now, st.guard); assert.equal(has.hearts.now, st.hearts + (GOODS[treat]?.meal || 0))
    assert.equal(has.power.from.some(([art]) => art === 'ui-candy'), treat === 'candy'); if (treat !== 'candy') assert.equal(has.power.now, st.might)
  }
})
test('every friend’s page has a name, spelled with letters the game has', () => {
  const s = newSave(); const names = Object.keys(TEAM).map(id => called(s, id)); assert.equal(new Set(names).size, names.length)
  assert.deepEqual(names.slice(0, 2), ['ROWAN', 'POSY']); assert.ok(names.includes('OLD CRANK')); s.name = 'WREN'; assert.equal(called(s, 'rowan'), 'WREN')
  for (const c of names.join('').replaceAll(' ', '')) assert.ok(SHEET.sprites['s' + c], c)
})
test('a candy makes the friend stronger without making the monsters tougher', () => {
  const foes = treat => { const s = onTheWay(newSave(), 6); join(s, 6); s.team.forEach(m => { m.treat = treat }); startBattle(s, 6, rng(5)); return s.battle.foes }
  assert.deepEqual(foes('candy'), foes(null))
})
