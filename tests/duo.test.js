// Two Cubbies playing together, over a pretend line that is as slow as the real one and carries only what the real one can.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parts } from '../kit/main.js'
import { assemble } from '../kit/runtime.js'
import { memoryStore } from '../kit/save.js'
import { stubCanvas } from '../kit/tests/stub.js'
import { newSave, repair, onTheWay, join, standing, parcel, unparcel, placeOf, } from '../src/save.js'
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
  if (!options.stay) { tap(0, 'a'); assert.deepEqual(play(0).friends.code, [0, 4, 2, 9, 1, 7]); tap(1, 'right', 'a', 'right', 'up', 'up', 'up', 'up', 'right', 'up', 'up', 'right', 'down', 'right', 'up', 'right', 'down', 'down', 'down'); assert.deepEqual(play(1).friends.code, [0, 4, 2, 9, 1, 7]); tap(1, 'a'); run(96); assert.equal(mode(0), 'saves'); assert.equal(mode(1), 'saves'); tap(0, 'a'); tap(1, 'a'); run(1600) }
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
test('a code pairs two games, and each hero is seen walking on the other screen', async () => {
  const d = await pair(road(2), road(2), { draw: true }); d.run(1500)
  assert.deepEqual(both(d).map(g => [g.pal.me, g.pal.same, g.pal.land]), [[0, true, 1], [1, true, 1]])
  const s = d.play(0).s; const f = placeOf(s); const dir = ['up', 'right', 'down', 'left'].find(k => { const p = step(f, s.at, k); return p !== null && !'#~BNroTXSC'.includes(f.rows[Math.floor(p / f.w)][p % f.w]) })
  d.tap(0, dir); d.run(400); const to = d.play(0).s.at; assert.notEqual(to, s.at)
  let walked = false; for (let i = 0; i < 60; i++) { d.run(48); walked ||= !!d.play(1).pal.walk }
  assert.ok(walked); assert.equal(d.play(1).pal.at, to); assert.equal(d.play(1).pal.face, dir)
})
test('a battle found by one is offered to the other, fought together turn about, and both are rewarded', async () => {
  for (const [a, b] of [[road(2), road(4)], [road(8), road(3)]]) {
    const start = repair(a); const kind = start.won + 1
    const d = await pair({ ...road(kind, 11), name: 'A' }, b, { draw: true })
    d.run(2500); assert.equal(d.mode(1), 'invite'); const before = repair(d.stores[1].get('save'))
    d.tap(1, 'a'); assert.equal(d.mode(1), 'joining'); d.run(5000)
    assert.ok(d.play(0).duo && d.play(1).duo); assert.equal(d.play(1).s.battle.n, kind); assert.equal(d.play(1).duo.me, 1)
    assert.deepEqual({ ...repair(d.stores[1].get('save')) }, before, 'the visitor\'s own game is untouched')
    let odd = 0
    const turns = fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils', 900000, () => { const [x, y] = both(d); if (x.duo && y.duo && x.duo.who === x.duo.me && y.duo.who === y.duo.me && !x.anim && !y.anim) odd++ })
    assert.equal(odd, 0, 'never two in charge at once')
    assert.ok(turns.length >= 4); turns.forEach((t, i) => assert.equal(Number(t[0]), i % 2, 'the turns alternate: ' + turns))
    assert.equal(d.wire.sent.filter(([, m]) => m.t === 'lost').length, 0); assert.equal(new Set(d.wire.sent.filter(([, m]) => m.t === 's').map(([, m]) => m.e)).size, 1, 'sent across once')
    const after = d.stores[1].get('save'); const mine = d.stores[0].get('save')
    assert.equal(mine.won, kind); assert.equal(after.won, before.won); assert.ok(after.coins > before.coins); assert.equal(after.battle, null); assert.equal(after.spoils.n, 0)
    assert.ok(after.team.every((m, i) => m.lv * 100 + m.xp > before.team[i].lv * 100 + before.team[i].xp)); assert.deepEqual(after.team.map(m => m.id), before.team.map(m => m.id)); assert.ok(d.play(0).pal && d.play(1).pal)
    assert.deepEqual(repair(after).spoils, after.spoils)
  }
})
test('no thank you is kept to for that battle, and A beside the friend asks again', async () => {
  const beside_ = road(4); const f = placeOf(beside_); beside_.face = ['up', 'right', 'down', 'left'].find(k => '.,'.includes(f.rows[Math.floor(step(f, beside_.at, k) / f.w)]?.[step(f, beside_.at, k) % f.w])); const a = wildRoad(4, 3); a.at = step(f, beside_.at, beside_.face)
  const d = await pair(a, beside_); d.run(2500); assert.equal(d.mode(1), 'invite'); d.tap(1, 'right', 'a'); assert.equal(d.mode(1), 'roam'); d.run(8000); assert.equal(d.mode(1), 'roam')
  assert.equal(d.play(1).pal.fight.i, 1); d.tap(1, 'a'); assert.equal(d.mode(1), 'invite'); d.tap(1, 'b'); fightAlone(d, 0); d.run(3000); assert.equal(d.play(1).pal.fight, null)
})
function fightAlone (d, i) { for (let t = 0; t < 900000 && d.mode(i) !== 'spoils'; t += 48) { d.run(48); const k = next(d.games[i].state); if (k) { d.games[i].press(k); d.games[i].release(k) } } assert.equal(d.mode(i), 'spoils') }
const joined = async (a, b, o) => { const d = await pair(a, b, o); d.run(2500); d.tap(1, 'a'); d.run(5000); assert.ok(d.play(1).duo); return d }
const toGuest = d => fight(d, () => d.play(0).duo?.who === 1 && d.play(1).duo?.who === 1 && !d.play(0).anim && !d.play(1).anim && !d.wire.flight.some(m => m.text.includes('"p"')))
test('a line that breaks leaves the owner fighting on and sends the visitor home; nothing is lost', async () => {
  const d = await joined(road(4, 5), road(3)); const own = d.stores[1].get('save'); toGuest(d); d.wire.ends[0].service.close(); d.wire.ends[1].say('ended', 'closed'); d.run(500)
  assert.equal(d.mode(1), 'roam'); assert.deepEqual(d.stores[1].get('save'), own); assert.equal(d.play(1).pal, null)
  const e = await joined(road(4, 5), road(3)); toGuest(e); e.games[1].stop(); e.wire.ends[1].service.close(); e.run(500); assert.equal(e.play(0).duo, null); fightAlone(e, 0)
})
test('the owner can take the turn of a friend who has gone quiet, and nobody else can', async () => {
  const d = await joined(road(4, 5), road(3)); toGuest(d); d.tap(0, 'a'); assert.equal(d.play(0).duo.who, 1); d.run(DUO.wait + 5000); assert.equal(d.play(0).duo.late, true); d.tap(0, 'a'); assert.equal(d.play(0).duo.who, 0); d.run(4000); assert.equal(d.play(1).duo.who, 0)
  assert.equal(standing(d.play(0).s), standing(d.play(1).s)); fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils')
})
test('while the line is down the owner carries on alone; when it is back the visitor is asked again', async () => {
  const d = await joined(road(4, 5), road(3)); toGuest(d); d.wire.lift(false); d.run(200); assert.equal(d.play(0).duo.late, true); d.tap(0, 'a'); assert.equal(d.play(0).duo, null); d.wire.lift(true); d.run(4000); assert.equal(d.mode(1), 'invite'); d.tap(1, 'a'); d.run(5000); assert.ok(d.play(1).duo); fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils')
})
test('a visitor can leave with B, after being asked', async () => {
  const d = await joined(road(4, 5), road(3)); assert.equal(d.play(1).duo.who, 0); d.tap(1, 'b'); assert.ok(d.play(1).bye); d.tap(1, 'b'); assert.ok(!d.play(1).bye && d.play(1).duo); d.tap(1, 'b', 'right', 'a'); assert.equal(d.mode(1), 'roam'); d.run(2000); assert.equal(d.play(0).duo, null); fightAlone(d, 0)
})
test('two games that no longer agree are put right from the owner\'s', async () => {
  let once = 0; const d = await joined(road(4, 5), road(3)); d.wire.tamper = (m, to) => { if (m.t === 'p' && !once++) return { ...m, h: m.h ^ 1 } ; return m }
  fight(d, () => d.mode(0) === 'spoils' && d.mode(1) === 'spoils'); assert.ok(new Set(d.wire.sent.filter(([, m]) => m.t === 's').map(([, m]) => m.e)).size > 1)
})
test('rubbish on the line changes nothing', async () => {
  const d = await joined(road(4, 5), road(3)); const h = standing(d.play(0).s)
  const bad = [null, 3, 'x', [], {}, { t: 'p' }, { t: 'p', e: 1, i: 0, k: 'zz', h: 0 }, { t: 'p', e: 1, i: 0, k: 7 }, { t: 's', e: 1, i: 99, n: 2, d: 'x' }, { t: 's', e: 9, i: 0, n: 1, w: 0, r: 1, h: 1, d: '{' }, { t: 'at', l: 9 }, { t: 'at', l: 1, w: 'world', p: -1, f: 'up', d: [] }, { t: 'at', l: 1, w: 'world', p: 5, f: 'up', d: [1e9] }, { t: 'fight', i: 'a' }, { t: 'over', i: 77 }, { t: 'join', i: {} }, { t: 'lost', e: 55 }]
  for (const m of bad) d.wire.ends[0].say('message', m); d.run(3000); assert.equal(standing(d.play(0).s), h); assert.ok(d.play(0).pal); fightAny(d)
})
const fightAny = d => fight(d, () => d.mode(0) === 'spoils')
test('different versions see each other but are not offered battles', async () => {
  const e = await pair(road(4), road(3)); e.wire.ends[1].say('message', { t: 'hi', v: VERSION + '1' }); e.wire.ends[1].say('message', { t: 'fight', i: 5, l: 2 }); e.run(1000); assert.equal(e.mode(1), 'roam'); assert.equal(e.play(1).pal.fight, null)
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
