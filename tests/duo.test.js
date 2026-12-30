// Two Cubbies playing together, over a pretend line that is as slow as the real one and carries only what the real one can.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parts } from '../kit/main.js'
import { assemble } from '../kit/runtime.js'
import { memoryStore } from '../kit/save.js'
import { stubCanvas } from '../kit/tests/stub.js'
import { newSave, repair, onTheWay, join, standing, parcel, unparcel, placeOf, worldOf, worldFrom, wayTo } from '../src/save.js'
import { startBattle, mover } from '../src/battle.js'
import { step } from '../src/layout.js'
import { rng } from '../kit/rng.js'
import { CONTENT, QUEST } from '../src/content.js'
import { DUO, VERSION } from '../src/game.js'
import { next } from './player.js'

const settle = async () => { for (let i = 0; i < 6; i++) await null }
// Two lobbies joined by a line. Messages take delay ms, at most 64 wait, and none may be over 512 bytes.
export function line ({ delay = 700, friends = [] } = {}) {
  const wire = { sent: [], up: true, time: 0, flight: [], ends: [], big: 0, tamper: null }
  const end = i => {
    let on = {}; const say = (name, v) => { for (const fn of on[name] || []) fn(v) }
    const lobby = {
      status: 'idle', limit: 16, friends,
      on (name, fn) { (on[name] ||= []).push(fn); if (name === 'friends') fn(lobby.friends); if (name === 'status') fn(lobby.status) },
      focus: () => true, host () { lobby.status = 'hosting'; say('code', { code: '042917', expiresAt: 0 }); return true },
      join (code) { lobby.status = 'joining'; if (code === '042917') wire.meet(); else { lobby.status = 'idle'; say('ended', 'failed') } return true },
      invite (id) { lobby.status = 'inviting'; const o = wire.ends[1 - i]; if (!o.open) return false; o.lobby.friends = o.lobby.friends.map(c => ({ ...c, invited: true })); o.say('friends', o.lobby.friends); o.say('invite', o.lobby.friends[0]); return true },
      accept () { wire.meet(1 - i); return true }, decline () { wire.ends[1 - i].lobby.status = 'idle'; wire.ends[1 - i].say('ended', 'declined'); lobby.friends = friends; say('friends', friends); return true }, cancel () { lobby.status = 'idle'; return true },
      send (m) {
        if (lobby.status !== 'online' || !wire.up || wire.flight.filter(x => x.to === 1 - i).length >= 64) return false
        const text = JSON.stringify(m); wire.big = Math.max(wire.big, Buffer.byteLength(text)); assert.ok(Buffer.byteLength(text) <= 512, text); wire.sent.push([i, m]); wire.flight.push({ to: 1 - i, at: wire.time + delay, text }); return true
      }
    }
    const me = { lobby, say, open: false, service: { get available () { return true }, open: async () => { on = {}; lobby.status = 'idle'; lobby.friends = friends; me.open = true; return lobby }, close () { if (!me.open) return; me.open = false; const was = lobby.status; lobby.status = 'closed'; const o = wire.ends[1 - i]; if (was === 'online' && o.open) { o.open = false; o.lobby.status = 'closed'; o.say('ended', 'closed') } } } }
    return me
  }
  wire.ends = [end(0), end(1)]
  wire.meet = (host = wire.ends[0].lobby.status === 'hosting' ? 0 : 1) => wire.ends.forEach((e, i) => { e.lobby.status = 'online'; e.say('status', 'online'); e.say('connected', { friend: { id: 'x' + i, slot: 3 }, asHost: i === host }) })
  wire.lift = up => { wire.up = up; for (const e of wire.ends) { e.lobby.status = up ? 'online' : 'offline'; e.say('status', e.lobby.status) } }
  wire.tick = ms => { wire.time += ms; for (const m of wire.flight.splice(0)) if (wire.up && m.at <= wire.time) { let v = JSON.parse(m.text); if (wire.tamper) v = wire.tamper(v, m.to); if (v) wire.ends[m.to].say('message', v) } else wire.flight.push(m) }
  return wire
}
const road = (n, seed) => { const s = onTheWay(newSave(), n); s.name = 'A'; delete s.direct; s.found = QUEST.flatMap((q, i) => n >= q.after ? [i + 1] : []); s.opened = [...s.found]; if (seed) { s.land = CONTENT[n - 1].land; join(s, n); startBattle(s, n, rng(seed)) } return s }
const wildRoad = (n, seed) => { const s = road(n); startBattle(s, 0, rng(seed)); return s }
export async function pair (a, b, options = {}) {
  const wire = line(options); const stores = [a, b].map(s => memoryStore({ save: s })); const canvases = [0, 1].map(() => options.draw ? stubCanvas(360, 240) : null)
  const games = stores.map((saves, i) => assemble(options.parts?.[i] || parts, { saves, seed: 5 + i, frames: null, multiplayer: wire.ends[i].service, canvas: canvases[i] }))
  const run = ms => { for (let t = 0; t < ms; t += 48) { wire.tick(48); for (const g of games) g.tick(48) } }
  const tap = (i, ...keys) => { for (const k of keys) { games[i].press(k); games[i].release(k); run(48) } }
  const mode = i => games[i].state.play.mode; const play = i => games[i].state.play
  for (const g of games) g.start()
  run(48); tap(0, 'a'); tap(1, 'a'); assert.equal(mode(0), 'saves')
  tap(0, 'up', 'right'); assert.equal(play(0).pick.row, 'friends'); tap(1, 'up', 'right')
  tap(0, 'a'); tap(1, 'a'); await settle(); run(96)
  const d = { wire, games, stores, run, tap, mode, play, canvases }
  if (!options.stay) { tap(0, 'a'); assert.deepEqual(play(0).friends.code, [0, 4, 2, 9, 1, 7]); tap(1, 'right', 'a', 'right', 'up', 'up', 'up', 'up', 'right', 'up', 'up', 'right', 'down', 'right', 'up', 'right', 'down', 'down', 'down'); assert.deepEqual(play(1).friends.code, [0, 4, 2, 9, 1, 7]); tap(1, 'a'); run(96); assert.equal(mode(0), 'saves'); assert.equal(mode(1), 'guest'); tap(0, 'a'); run(options.wait ?? 4000) }
  return d
}
const both = d => [0, 1].map(i => d.play(i))
// Play on: whoever has the turn presses what the scripted player would.
function fight (d, until, most = 900000, watch = () => {}) {
  const turns = []
  for (let t = 0; t < most && !until(); t += 48) {
    d.run(48); watch()
    for (const i of [0, 1]) { const g = d.play(i); if (!g.duo || !g.s.battle || g.anim || g.guard > 0 || g.duo.who !== i || g.bye) continue; const k = next(d.games[i].state); if (k) { if (turns.at(-1) !== i + g.s.battle.units[g.s.battle.order[g.s.battle.turn][1]].id) turns.push(i + mover(g.s.battle).id); d.games[i].press(k); d.games[i].release(k) } }
  }
  assert.ok(until(), 'the battle never came to its end'); return turns
}

test('without a friend service there is no friends button, and up there says no as before', () => {
  const g = assemble(parts, { saves: memoryStore({ save: road(2) }), seed: 1, frames: null }); g.start(); g.tick(16)
  for (const k of ['a', 'up', 'right', 'a']) { g.press(k); g.release(k); g.tick(16) }
  assert.equal(g.state.play.pairs, false); assert.notEqual(g.state.play.mode, 'friends')
})
const world = x => { const { at, face, name, slot, shelf, begun, direct, ...rest } = repair(x); return JSON.stringify(rest) }
const calm = s => { s.cleared = spotOf(s, 'ro').map(p => s.land + ':' + p); return s } // no monsters by the road
const spotOf = (s, kinds) => { const f = placeOf(s); return f.rows.flatMap((r, y) => [...r].flatMap((c, x) => kinds.includes(c) ? [y * f.w + x] : [])) }
// Walk one player to a square, press by press.
function walkTo (d, i, to) {
  for (let n = 0; n < 200 && d.mode(i) === 'roam' && d.play(i).s.at !== to; n++) { const s = d.play(i).s; const path = wayTo(s, to); if (path.length < 2) break; const f = placeOf(s); d.tap(i, ['up', 'down', 'left', 'right'].find(k => step(f, s.at, k) === path[1])); d.run(192) }
}
test('a guest is let into the owner\'s game as Posy, wherever their own game is, and their own save never changes', async () => {
  for (const [a, b] of [[road(2), road(9)], [road(9), road(2)], [road(5), newSave()].map(s => ({ ...s, name: 'A', begun: true }))]) {
    if (b.scene) { b.scene = null; b.battle = null; b.won = 1; b.at = road(2).at }
    const d = await pair(a, b, { draw: true }); const before = d.stores[1].get('save')
    assert.deepEqual([d.mode(0), d.mode(1)], ['roam', 'roam']); assert.deepEqual(both(d).map(g => [g.pal.me, g.pal.same, g.pal.land]), [[0, true, d.play(0).s.land], [1, true, d.play(0).s.land]])
    assert.equal(world(d.play(1).s), world(d.stores[0].get('save'))); assert.notEqual(d.play(1).s.at, d.play(0).s.at); assert.equal(d.play(0).pal.at, d.play(1).s.at); assert.equal(d.play(1).pal.at, d.play(0).s.at)
    for (const i of [0, 1]) { // each sees the other walk
      const s = d.play(i).s; const f = placeOf(s); const dir = ['up', 'right', 'down', 'left'].find(k => { const p = step(f, s.at, k); return p !== null && '.,'.includes(f.rows[Math.floor(p / f.w)][p % f.w]) }); d.tap(i, dir); d.run(300); let walked = false; for (let n = 0; n < 60; n++) { d.run(48); walked ||= !!d.play(1 - i).pal.walk }
      assert.ok(walked); assert.equal(d.play(1 - i).pal.at, d.play(i).s.at)
    }
    d.wire.ends[0].service.close(); d.wire.ends[1].say('ended', 'closed'); d.run(500); assert.equal(d.mode(1), 'saves'); assert.deepEqual(d.stores[1].get('save'), before)
  }
})
test('either player walks into a battle and both are in it; only the owner\'s game goes on', async () => {
  for (const who of [0, 1]) for (const n of [2, 4, 8]) {
    const a = road(n); a.team.forEach(m => { m.lv = Math.min(20, m.lv + 3) }); const d = await pair(a, road(3), { draw: true }); const mine = d.stores[1].get('save'); const won = d.stores[0].get('save').won
    const spots = spotOf(d.play(who).s, 'ro').filter(p => wayTo(d.play(who).s, p).length > 1).sort((p, q) => wayTo(d.play(who).s, p).length - wayTo(d.play(who).s, q).length); walkTo(d, who, spots[0]); d.run(9000)
    assert.ok(d.play(0).duo && d.play(1).duo, `player ${who}, ${n}: ${d.mode(0)} ${d.mode(1)}`); assert.equal(standing(d.play(0).s), standing(d.play(1).s))
    let odd = 0; const turns = fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils', 900000, () => { const [x, y] = both(d); if (x.duo && y.duo && x.duo.who === 0 && y.duo.who === 1 && !x.anim && !y.anim) odd++ })
    assert.equal(odd, 0, 'never two in charge at once'); for (const t of turns) { if (t.endsWith('rowan') && turns.some(x => x === '1posy')) assert.equal(t[0], '0', turns.join()); if (t.endsWith('posy')) assert.equal(t[0], '1') }
    assert.ok(turns.some(t => t[0] === '0') && turns.some(t => t[0] === '1')); assert.equal(d.wire.sent.filter(([, m]) => m.t === 'lost').length, 0)
    const spoils = d.play(1).s.spoils; assert.ok(spoils.team.length); d.run(3000); assert.deepEqual(d.play(1).s.spoils, d.play(0).s.spoils)
    for (let i = 0; i < 40 && d.mode(1) === 'spoils' && d.play(1).tally.index < spoils.team.length - 1; i++) d.tap(1, 'a'); d.run(2000); d.tap(1, 'a'); assert.equal(d.mode(1), 'spoils', 'the owner turns the page')
    d.tap(0, 'b'); d.run(5000); assert.deepEqual([d.mode(0), d.mode(1)], ['roam', 'roam']); assert.notEqual(d.play(0).s.at, d.play(1).s.at); const s = d.stores[0].get('save')
    assert.equal(s.won, won); assert.equal(s.cleared.length, 1); assert.equal(world(d.play(1).s), world(s)); assert.deepEqual(d.stores[1].get('save'), mine, 'the guest\'s own game is untouched'); assert.ok(d.play(0).pal && d.play(1).pal)
  }
})
test('a story battle found by the guest is told to both, and the owner turns the pages', async () => {
  const d = await pair(calm(road(2)), road(6), { draw: true }); walkTo(d, 1, spotOf(d.play(1).s, '2')[0]); d.run(6000); assert.deepEqual([d.mode(0), d.mode(1)], ['story', 'story']); d.tap(1, 'a'); assert.equal(d.play(1).s.scene.page, 0)
  for (let i = 0; i < 9 && d.mode(0) === 'story'; i++) { d.run(600); d.tap(0, 'a'); d.run(4000); assert.equal(d.mode(1) === 'story', d.mode(0) === 'story'); if (d.mode(0) === 'story') assert.equal(d.play(1).s.scene.page, d.play(0).s.scene.page) }
  d.run(3000); assert.ok(d.play(0).duo && d.play(1).duo); fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils'); assert.equal(d.stores[0].get('save').won, 2)
})
test('the guest follows to town, opens chests for the owner, and cannot go through doors alone', async () => {
  const d = await pair(calm(road(2)), road(6), { draw: true }); const s = d.play(1).s; const f = placeOf(s); const chest = spotOf(s, 'C').find(c => ['up', 'down', 'left', 'right'].some(k => { const p = step(f, c, k); return p !== null && '.,'.includes(f.rows[Math.floor(p / f.w)][p % f.w]) && wayTo(s, p).length > 1 })); assert.ok(chest !== undefined)
  const by = ['up', 'down', 'left', 'right'].map(k => [k, step(f, chest, k)]).find(([, p]) => p !== null && '.,'.includes(f.rows[Math.floor(p / f.w)][p % f.w]) && wayTo(s, p).length > 1); walkTo(d, 1, by[1]); d.run(300); const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[by[0]]
  assert.equal(d.stores[0].get('save').chests.length, 0); d.tap(1, back); assert.equal(d.mode(1), 'prize'); d.run(3000); assert.equal(d.mode(0), 'prize'); assert.equal(d.stores[0].get('save').chests.length, 1); d.tap(1, 'a'); d.tap(0, 'a'); d.run(4000); assert.equal(world(d.play(1).s), world(d.stores[0].get('save')))
  const town = spotOf(s, 'T')[0]; walkTo(d, 1, town); d.run(3000); assert.deepEqual([d.play(0).s.place, d.play(1).s.place], ['world', 'world']); walkTo(d, 0, town); d.run(5000); assert.deepEqual([d.play(0).s.place, d.play(1).s.place], ['town', 'town'])
  walkTo(d, 0, spotOf(d.play(0).s, 'W')[0]); d.run(3000); assert.equal(d.mode(0), 'weapons'); assert.equal(d.mode(1), 'roam')
})
test('a guest can leave from the road, and from the page that waits for the owner', async () => {
  const d = await pair(road(2), road(6)); d.tap(1, 'b'); assert.ok(d.play(1).bye); d.tap(1, 'a'); assert.ok(!d.play(1).bye); d.tap(1, 'b', 'right', 'a'); assert.equal(d.mode(1), 'saves'); d.run(1000); assert.equal(d.play(0).pal, null); assert.equal(d.mode(0), 'roam')
  d.tap(1, 'a'); assert.equal(d.mode(1), 'roam'); assert.equal(d.play(1).s.won, 5)
})
function fightAlone (d, i) { for (let t = 0; t < 900000 && d.mode(i) !== 'spoils'; t += 48) { d.run(48); const k = next(d.games[i].state); if (k) { d.games[i].press(k); d.games[i].release(k) } } assert.equal(d.mode(i), 'spoils') }
const joined = async (a, b, o) => { const d = await pair(a, b, o); d.run(6000); assert.ok(d.play(1).duo); return d }
const toGuest = d => fight(d, () => d.play(0).duo?.who === 1 && d.play(1).duo?.who === 1 && !d.play(0).anim && !d.play(1).anim && !d.wire.flight.some(m => m.text.includes('"p"')))
test('a line that breaks leaves the owner fighting on and sends the visitor home; nothing is lost', async () => {
  const d = await joined(road(4, 5), road(3)); const own = d.stores[1].get('save'); toGuest(d); d.wire.ends[0].service.close(); d.wire.ends[1].say('ended', 'closed'); d.run(500)
  assert.equal(d.mode(1), 'saves'); assert.deepEqual(d.stores[1].get('save'), own); assert.equal(d.play(1).pal, null)
  const e = await joined(road(4, 5), road(3)); toGuest(e); e.games[1].stop(); e.wire.ends[1].service.close(); e.run(500); assert.equal(e.play(0).duo, null); fightAlone(e, 0)
})
test('the owner can take the turn of a friend who has gone quiet, and nobody else can', async () => {
  const d = await joined(road(4, 5), road(3)); toGuest(d); d.tap(0, 'a'); assert.equal(d.play(0).duo.who, 1); d.run(DUO.wait + 5000); assert.equal(d.play(0).duo.late, true); d.tap(0, 'a'); assert.equal(d.play(0).duo.who, 0); d.run(4000); assert.equal(d.play(1).duo.who, 0)
  assert.equal(standing(d.play(0).s), standing(d.play(1).s)); fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils')
})
test('while the line is down the owner carries on alone; when it is back the guest is back in the battle', async () => {
  const d = await joined(road(4, 5), road(3)); toGuest(d); d.wire.lift(false); d.run(200); assert.equal(d.play(0).duo.late, true); d.tap(0, 'a'); assert.equal(d.play(0).duo, null); d.wire.lift(true); d.run(8000); assert.ok(d.play(0).duo && d.play(1).duo); fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils')
})
test('a guest can leave a battle with B, after being asked', async () => {
  const d = await joined(road(4, 5), road(3)); assert.equal(d.play(1).duo.who, 0); d.tap(1, 'b'); assert.ok(d.play(1).bye); d.tap(1, 'b'); assert.ok(!d.play(1).bye && d.play(1).duo); d.tap(1, 'b', 'right', 'a'); assert.equal(d.mode(1), 'saves'); d.run(2000); assert.equal(d.play(0).duo, null); fightAlone(d, 0)
})
test('two games that no longer agree are put right from the owner\'s', async () => {
  let once = 0; const d = await joined(road(4, 5), road(3)); d.wire.tamper = (m, to) => { if (m.t === 'p' && !once++) return { ...m, h: m.h ^ 1 } ; return m }
  fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils'); assert.ok(new Set(d.wire.sent.filter(([, m]) => m.t === 's').map(([, m]) => m.e)).size > 1)
})
test('rubbish on the line changes nothing', async () => {
  const d = await joined(road(4, 5), road(3)); const h = standing(d.play(0).s)
  const bad = [null, 3, 'x', [], {}, { t: 'p' }, { t: 'p', e: 1, i: 0, k: 'zz', h: 0 }, { t: 'p', e: 1, i: 0, k: 7 }, { t: 's', e: 1, i: 99, n: 2, d: 'x' }, { t: 's', e: 9, i: 0, n: 1, w: 0, r: 1, h: 1, d: '{' }, { t: 'at', l: 9 }, { t: 'at', l: 1, w: 'world', p: -1, f: 'up', d: [] }, { t: 'at', l: 1, w: 'world', p: 5, f: 'up', d: [1e9] }, { t: 'use', p: 'a' }, { t: 'use', p: 77, l: 2 }, { t: 'w', e: 5, i: 0, n: 1, d: '{' }, { t: 'w', i: {} }, { t: 'lost', e: 55 }]
  for (const m of bad) { d.wire.ends[0].say('message', m); if (m?.t !== 'p' && m?.t !== 's') d.wire.ends[1].say('message', m) } d.run(3000); assert.equal(standing(d.play(0).s), h); assert.ok(d.play(0).pal); fightAny(d)
})
const fightAny = d => fight(d, () => d.mode(0) === 'spoils')
test('different versions part again at once, with a picture that says so', async () => {
  const e = await pair(road(4), road(3)); e.wire.ends[1].say('message', { t: 'hi', v: VERSION + '1' }); e.run(1000); assert.equal(e.mode(1), 'friends'); assert.equal(e.play(1).friends.view, 'broken'); assert.equal(e.play(0).pal, null)
})
test('saved friends can be invited, and say yes or no', async () => {
  const card = { id: 'q', slot: 2, online: true, invited: false }
  for (const yes of [true, false]) {
    const d = await pair(road(2), road(2), { stay: true, friends: [card] }); d.tap(0, 'a'); assert.equal(d.play(0).friends.view, 'wait'); assert.equal(d.play(1).friends.view, 'asked'); d.tap(1, ...(yes ? ['a'] : ['right', 'a'])); d.run(200)
    if (yes) assert.deepEqual([d.play(0).pal.me, d.play(1).pal.me], [0, 1]); else { assert.equal(d.play(0).friends.view, 'list'); assert.equal(d.play(1).friends.view, 'list') }
  }
})
test('a battle in its pieces comes back the very same, and a damaged one is refused', () => {
  for (let n = 1; n <= 12; n++) for (let seed = 1; seed < 9; seed++) {
    const s = repair(n % 2 ? road(n, seed) : wildRoad(n, seed)); const p = parcel(s); const back = unparcel(p, standing(s)); assert.ok(back, `battle ${n}`); assert.equal(standing(back), standing(s)); assert.ok(p.length <= 30, String(p.length))
    assert.equal(unparcel(p.slice(1), standing(s)), null); assert.equal(unparcel(p, 5), null)
  }
})
test('any game crosses the line whole, without the player\'s name or their other games', () => {
  let most = 0
  for (let n = 1; n <= 12; n++) { const s = repair(road(n)); s.name = 'SECRET'; s.shelf = [null, { ...worldOf(road(3)), begun: true }, null]; s.cleared = spotOf(s, 'ro').map(p => s.land + ':' + p); const p = parcel(worldOf(s)); most = Math.max(most, p.length); assert.ok(!p.join('').includes('SECRET') && !p.join('').includes('shelf')); assert.equal(world(worldFrom(p)), world(s)); assert.equal(worldFrom(p.slice(1)), null) }
  assert.ok(most <= 12, String(most))
})
