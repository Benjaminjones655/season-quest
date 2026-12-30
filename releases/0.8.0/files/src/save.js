import { CONTENT, TEAM, MONSTERS, GOODS, GROW, CARRY, STORY, QUEST, FOLK, sailing } from './content.js'
import { WORLDS, TOWNS, WILDS } from './art.js'
import { startBattle, fieldOf, PROPS, stats, awake, living, nextGear, canPromote, numbers } from './battle.js'
import { rng } from '../kit/rng.js'
import { cost, field, cell, ground, flood, trace, beside, step } from './layout.js'

export const SAVE_VERSION = 5
export const SLOTS = 3 // games one player can keep
export const NAME = { max: 10, plain: 'ROWAN' } // the hero's name, and what he is called when nobody types one
const recruit = (id, lead) => ({ id, lv: lead ? (lead.path.length ? 15 : Math.min(15, lead.lv)) : 1, xp: 0, path: [], weapon: 0, worn: null, berries: 0, treat: null }) // treat: what they ate on the road, for the next battle
export function newSave () {
  return {
    v: SAVE_VERSION, land: 1, place: 'world', at: square(1, 'S'), face: 'right', coins: 0,
    bag: Object.fromEntries(Object.keys(GOODS).map(k => [k, 0])),
    level: 0, // how big the numbers are: 0 easy, 1 medium, 2 hard. Picked when the game begins
    team: [recruit('rowan')], won: 0, wilds: 0, cleared: [], chests: [], found: [], opened: [], sailed: 0, // found and opened: lands whose quest item is found, and used
    scene: { id: 'intro', page: 0 }, battle: null, spoils: null, asked: [], begun: false,
    // The game being played is the save itself; the player's other games wait on the shelf, each at its own place.
    slot: 0, shelf: Array(SLOTS).fill(null), name: null
  }
}
// One game out of the save, without what belongs to the player.
export function gameOf (s) { const { v, slot, shelf, name, direct, crossing, ...game } = s; return JSON.parse(JSON.stringify(game)) }
export const games = s => s.shelf.map((g, i) => i === s.slot ? (s.begun ? s : null) : g)
export function openGame (s, i) { // puts the game being played back on the shelf and takes down another, or a new one
  if (i !== s.slot) {
    const other = s.shelf[i]; s.shelf[s.slot] = s.begun ? gameOf(s) : null; s.shelf[i] = null; s.slot = i
    Object.assign(s, other || gameOf(newSave()))
  }
  s.begun = true
}
export function dropGame (s, i) { if (i === s.slot) Object.assign(s, gameOf(newSave())); else s.shelf[i] = null }
export const heroName = s => s.name || NAME.plain
// Friends join as the battle that brings them begins, a little behind Rowan's level at most.
export function join (s, n) {
  for (const [id, d] of Object.entries(TEAM)) {
    if (d.joins <= n && !s.team.some(m => m.id === id)) {
      const m = recruit(id, s.team[0]); m.weapon = Math.max(0, Math.min(...s.team.map(t => t.weapon))); s.team.push(m)
    }
  }
}
export const scenePages = s => s.scene ? (s.scene.id === 'intro' ? STORY.intro : s.scene.id === 'sail' ? sailing(s.scene) : STORY[s.scene.id][s.scene.n]) : []

const gone = won => QUEST.flatMap((q, i) => won >= q.after ? [i + 1] : []) // lands whose road must be open by now
// A save as it would be on the way to battle n, for the passwords and tests.
export function onTheWay (s, n) {
  Object.assign(s, newSave(), { scene: null, won: n - 1, coins: 20, begun: true, name: '', direct: true }) // direct: opens there, not at the list of games
  const land = CONTENT[n - 1].land
  s.land = land; s.at = square(land, 'S'); s.bag.apple = 3; s.found = gone(n - 1); s.opened = gone(n - 1); s.sailed = land - 1
  const steps = Math.round((n - 1) * 2.9)
  s.team[0].lv = 1 + steps
  if (s.team[0].lv > 20) { s.team[0].path = [0]; s.team[0].lv -= 20 }
  join(s, n === 1 ? 1 : Math.max(2, n - 1))
  for (const m of s.team) {
    m.weapon = Math.min(4, land - 1)
    if (s.team[0].path.length) { m.path = [m.id.length % 2]; m.lv = s.team[0].lv } else m.lv = s.team[0].lv
  }
  const f = placeOf(s); const here = CONTENT.filter(c => c.land === land && c.n < n).at(-1)
  if (here) { s.at = spots(f, MARKS[here.n - 1])[0] ?? s.at }
  return s
}

const whole = (n, low, high) => Number.isSafeInteger(n) && n >= low && n <= high
const learner = (s, t) => whole(t?.lv, 1, GROW.top) && whole(t.xp, 0, 1e6) && s.team.some(m => m.id === t.id)
export function repair (raw) {
  if (!raw) return newSave()
  if (![2, 3, 4, SAVE_VERSION].includes(raw.v)) { // version 1 held one battle: won, or not yet
    if (raw.done?.[0] !== 'meadow') return newSave()
    const s = onTheWay(newSave(), 2); delete s.direct; s.name = null; return s
  }
  const old = raw.v < 4 // before 0.4.0 the lands were smaller, and nothing blocked the road
  const s = mendGame(raw, old); s.begun = raw.v === 2 || raw.begun === true // version 2 held one game and no name
  if (raw.v === 2) return s
  s.slot = whole(raw.slot, 0, SLOTS - 1) ? raw.slot : 0
  if (Array.isArray(raw.shelf)) s.shelf = s.shelf.map((_, i) => i !== s.slot && raw.shelf[i] && typeof raw.shelf[i] === 'object' ? { ...gameOf(mendGame(raw.shelf[i], old)), begun: true } : null)
  if (typeof raw.name === 'string' && /^[A-Z]*$/.test(raw.name) && raw.name.length <= NAME.max) s.name = raw.name
  if (raw.direct === true) s.direct = true
  if (whole(raw.crossing, 1, 4)) s.crossing = raw.crossing
  return s
}
const CHESTS_WERE = { 1: [193], 2: [74, 522], 3: [71, 529], 4: [174, 196], 5: [214, 505] } // where they stood on the smaller maps
function mendGame (raw, old) {
  const s = newSave()
  try {
    if (whole(raw.won, 0, CONTENT.length)) s.won = raw.won
    if (whole(raw.level, 0, 2)) s.level = raw.level // games from before there was a choice are easy ones
    if (Array.isArray(raw.team)) {
      s.team = []
      for (const id of Object.keys(TEAM)) {
        const m = raw.team.find(t => t?.id === id)
        if (!m && id !== 'rowan') continue
        const out = recruit(id)
        if (m) {
          if (whole(m.lv, 1, GROW.top)) out.lv = m.lv
          if (whole(m.xp, 0, 1e6)) out.xp = m.xp
          if (Array.isArray(m.path) && m.path.length <= 2 && m.path.every(n => n === 0 || n === 1)) out.path = [...m.path]
          if (whole(m.weapon, 0, 4)) out.weapon = m.weapon
          if (whole(m.berries, 0, 20)) out.berries = m.berries
          if (GOODS[m.worn]?.worn) out.worn = m.worn
          if (GOODS[m.treat]?.meal || m.treat === 'candy') out.treat = m.treat
        }
        s.team.push(out)
      }
    }
    join(s, Math.max(1, s.won))
    if (whole(raw.coins, 0, 1e6)) s.coins = raw.coins
    for (const k of Object.keys(s.bag)) if (whole(raw.bag?.[k], 0, CARRY)) s.bag[k] = raw.bag[k]
    if (whole(raw.wilds, 0, 1e6)) s.wilds = raw.wilds
    for (const k of ['cleared', 'chests', 'asked']) if (Array.isArray(raw[k])) s[k] = raw[k].filter(v => typeof v === 'string').slice(0, 200)
    const top = CONTENT[Math.min(s.won, CONTENT.length - 1)].land
    s.land = whole(raw.land, 1, top) ? raw.land : top
    for (const k of ['found', 'opened']) if (Array.isArray(raw[k])) s[k] = [...new Set(raw[k].filter(n => whole(n, 1, 5)))]
    for (const n of gone(s.won)) { if (!s.found.includes(n)) s.found.push(n); if (!s.opened.includes(n)) s.opened.push(n) }
    s.opened = s.opened.filter(n => s.found.includes(n))
    s.sailed = whole(raw.sailed, 0, 4) ? raw.sailed : s.land - 1
    s.place = raw.place === 'town' ? 'town' : 'world'
    const f = placeOf(s)
    if (old) { // the same chests stay opened, and the hero stands by the last battle won in this land
      s.cleared = []; s.chests = s.chests.flatMap(k => { const [n, p] = k.split(':').map(Number); const i = CHESTS_WERE[n]?.indexOf(p) ?? -1; return i < 0 ? [] : [n + ':' + spots(placeOf({ place: 'world', land: n }), 'C')[i]] })
    }
    const n = whole(raw.battle?.n, 1, CONTENT.length) ? raw.battle.n : 0
    const last = CONTENT.filter(c => c.land === s.land && (c.n <= s.won || c.n === n)).map(c => spots(f, MARKS[c.n - 1])[0]).filter(Number.isInteger).at(-1)
    const back = s.place === 'town' ? spots(f, 'E')[0] : old && last !== undefined ? last : square(s.land, 'S')
    s.at = !(old && s.place === 'world') && whole(raw.at, 0, f.w * f.h - 1) && !solid(s, raw.at) ? raw.at : back
    if (['left', 'right', 'up', 'down'].includes(raw.face)) s.face = raw.face
    s.scene = null
    const sc = raw.scene
    if (sc?.id === 'sail' && whole(sc.n, 1, 4)) s.scene = { id: 'sail', n: sc.n, page: 0, ...(sc.first ? { first: true } : {}), ...(sc.back ? { back: true } : {}) }
    if (s.scene) { if (whole(sc.page, 0, scenePages(s).length - 1)) s.scene.page = sc.page } else if (sc && (sc.id === 'intro' || ((sc.id === 'before' || sc.id === 'after') && STORY[sc.id][sc.n]))) {
      s.scene = { ...sc }
      if (!whole(sc.page, 0, scenePages(s).length - 1)) s.scene.page = 0
      if (sc.id === 'before' && sc.n !== s.won + 1 && s.won < CONTENT.length) s.scene = null
    }
    if (raw.spoils && whole(raw.spoils.coins, 0, 1e5) && Array.isArray(raw.spoils.team)) s.spoils = JSON.parse(JSON.stringify(raw.spoils))
    if (s.spoils && !(s.spoils.team.length && s.spoils.team.every(t => learner(s, t)))) s.spoils = null
    if (s.spoils) s.spoils.items = Object.fromEntries(Object.entries(s.spoils.items || {}).filter(([k, n]) => k in s.bag && whole(n, 1, CARRY)))
    if (s.spoils && !whole(s.spoils.quest, 1, 5)) delete s.spoils.quest
    if (raw.battle) s.battle = mendBattle(s, raw.battle)
    if (!s.won && !s.battle && !s.spoils && !s.scene) s.scene = { id: 'intro', page: 0 }
  } catch (_) { return newSave() }
  return s
}
// A battle is kept only if every part of it still makes sense; otherwise it starts again with nothing lost outside it.
function mendBattle (s, b) {
  const n = whole(b.n, 1, CONTENT.length) ? b.n : 0
  const again = () => { if (n) { s.land = CONTENT[n - 1].land; join(s, n) } s.battle = null; startBattle(s, n, rng(7), whole(b.prize, 1, 5) ? b.prize : 0); return s.battle }
  const fresh = again()
  const copy = JSON.parse(JSON.stringify({ ...fresh, ...b, n, land: fresh.land, prize: fresh.prize }))
  if (!b.site) delete copy.site; else if (!goodSite(b, fresh.land, n)) return fresh
  if (Array.isArray(copy.units)) copy.units = copy.units.map(u => { const { cool, ...rest } = u || {}; return { ...rest, used: whole(rest.used, 0, 99) ? rest.used : 0 } })
  const f = fieldOf(copy)
  const at = p => whole(p, 0, f.w * f.h - 1) && isFinite(cost(f, p, { fly: true })) && ground(f, p) !== 'x'
  const on = (u, p) => TEAM[u.id].soar ? whole(p, 0, f.w * f.h - 1) : at(p) // Ember may be hovering over anything
  const ok = Array.isArray(copy.units) && copy.units.length === fresh.units.length && copy.units.every(u => s.team.some(m => m.id === u?.id) && on(u, u.at) && whole(u.hp, 0, u.max) && whole(u.max, 1, 46)) &&
    Array.isArray(copy.foes) && whole(copy.foes.length, 1, 14) && copy.foes.every((m, i) => m?.id === i && MONSTERS[m.kind] && at(m.at) && whole(m.max, 1, 999) && whole(m.hp, 0, m.max) && (['plus', 'minus', 'times', 'split'].every(k => { const r = numbers(s).foes[m.kind]?.[k]; return r ? whole(m[k], 1, r[1]) : !m[k] })) && whole(m.bubbles, 0, 3)) &&
    new Set([...copy.units, ...living(copy)].map(u => u.at)).size === copy.units.length + living(copy).length &&
    awake(copy).length && living(copy).length && Array.isArray(copy.order) && copy.order.every(o => Array.isArray(o) && (o[0] === 'f' ? copy.units[o[1]] : copy.foes[o[1]])) && copy.order[copy.turn]?.[0] === 'f' && copy.units[copy.order[copy.turn][1]].hp > 0 &&
    whole(copy.round, 1, 1e6) && whole(copy.quiet, 0, 1e6) && whole(copy.coins, 0, 1e5) && copy.rocks && typeof copy.rocks === 'object' && !Array.isArray(copy.rocks) && Object.entries(copy.rocks).every(([p, v]) => at(Number(p)) && whole(v, 1, 2))
  if (!ok) return fresh
  if (!Array.isArray(b.start) || !b.start.length || !b.start.every(t => learner(s, t))) copy.start = fresh.start
  // Questions and menus are asked afresh; the walk already taken stays.
  const u = copy.units[copy.order[copy.turn][1]]
  if (copy.phase === 'question' && goodQuestion(copy)) return copy
  Object.assign(copy, { phase: copy.moved ? 'menu' : 'walk', cursor: u.at, target: null, act: null, q: null, pick: 0, picked: false })
  if (!on(u, copy.from)) copy.from = u.at
  return copy
}
function goodSite (b, land, n) {
  const t = b.site; const own = n ? ['battle-' + n] : ['wild-' + land, ...CONTENT.filter(c => c.land === land).map(c => 'battle-' + c.n)]
  if (!own.includes(t?.from) || !Array.isArray(t.props) || t.props.length > 60) return false
  const { w, h } = fieldOf({ site: { from: t.from } })
  if (n ? 'w' in t || t.wild : !(t.wild === true && whole(t.w, 8, w) && whole(t.h, 8, h) && whole(t.x, 0, w - t.w) && whole(t.y, 0, h - t.h))) return false
  return t.props.every(p => Array.isArray(p) && Object.hasOwn(PROPS, p[0]) && whole(p[1], 0, (t.w || w) - PROPS[p[0]][1]) && whole(p[2], 0, (t.h || h) - PROPS[p[0]][2]))
}
function goodQuestion (b) {
  const q = b.q; const value = q && (q.op === '+' ? q.a + q.b : q.op === '-' ? q.a - q.b : q.op === '/' ? q.a / q.b : q.a * q.b)
  return !!q && ['+', '-', 'x', '/'].includes(q.op) && whole(q.a, 1, 999) && whole(q.b, 1, 999) && b.foes[b.target]?.hp > 0 && typeof b.act === 'string' && Array.isArray(q.tiles) && [2, 3].includes(q.tiles.length) && q.tiles.every(t => whole(t, 0, 1999)) && q.tiles.includes(value) && whole(q.index, 0, q.tiles.length - 1) && (!q.then || (whole(q.then.a, 1, 999) && whole(q.then.b, 1, 99)))
}
export { stats }

// ---- the journey
// Travelling: the five lands and their towns, what stands on each square, and which way to go next.

const worlds = WORLDS.map(field); const towns = TOWNS.map(field)
export const placeOf = s => (s.place === 'town' ? towns : worlds)[s.land - 1]
const MARKS = '123456789abc'
export const battleAt = c => MARKS.indexOf(c) + 1
const all = new Map() // squares of each kind, worked out once per map
export function spots (f, kinds) {
  const key = f.rows; if (!all.has(key)) all.set(key, {}); const known = all.get(key)
  if (!known[kinds]) known[kinds] = f.rows.flatMap((r, y) => [...r].flatMap((c, x) => kinds.includes(c) ? [cell(f, x, y)] : []))
  return known[kinds]
}
export const square = (land, kind) => spots(worlds[land - 1], kind)[0]
export const finished = s => s.won === CONTENT.length
export const mark = (s, p) => s.land + ':' + p
export const wildAt = (s, p) => s.place === 'world' && 'ro'.includes(ground(placeOf(s), p)) && !s.cleared.includes(mark(s, p))
// The quest item of a land: the monster carrying it, and what it opens.
export const carrierAt = (s, p) => s.place === 'world' && ground(placeOf(s), p) === 'k' && !s.found.includes(s.land)
export const shutAt = (s, p) => s.place === 'world' && ground(placeOf(s), p) === 'g' && !s.opened.includes(s.land)
export const questItem = s => { const i = s.found.find(n => !s.opened.includes(n)); return i ? { land: i, ...QUEST[i - 1] } : null }
export const inBag = s => [...(questItem(s) ? ['q-' + questItem(s).item] : []), ...Object.keys(GOODS).filter(k => s.bag[k] > 0)] // what the travelling bag shows
export const boatAt = f => { const x = spots(f, 'X')[0]; return [1, f.w, f.w + 1, -1, 2, -f.w].map(d => x + d).find(p => ground(f, p) === '~') }
export const canOpen = s => questItem(s)?.land === s.land && beside(placeOf(s), s.at).some(p => shutAt(s, p))
export const chestAt = (s, p) => s.place === 'world' && ground(placeOf(s), p) === 'C' && !s.chests.includes(mark(s, p))
export const chestIndex = (s, p) => spots(placeOf(s), 'C').indexOf(p)
export function storyAt (s, p) {
  if (s.place !== 'world') return 0
  const n = battleAt(ground(placeOf(s), p))
  return n && (n > s.won || (n === CONTENT.length && finished(s))) ? n : 0
}
export const wildKind = (s, p) => { const list = WILDS[s.land - 1].monsters; return MONSTERS[list[(p * 7) % list.length][0]].art }
export const folkAt = (s, p) => { const i = s.place === 'town' ? spots(placeOf(s), 'N').indexOf(p) : -1; return i < 0 ? null : FOLK[s.land - 1][i] }
export const solid = (s, p) => p === null || '#~BN'.includes(ground(placeOf(s), p)) || chestAt(s, p) || shutAt(s, p)
export const doorAt = (s, p) => s.place === 'town' ? { W: 'weapons', I: 'goods', H: 'shrine', E: 'gate' }[ground(placeOf(s), p)] : { T: 'town', X: 'onward', S: 'back' }[ground(placeOf(s), p)]

// Where the story goes next, for the compass and the scripted player.
// Worth a trip to town: someone ready for the shrine, or enough coins for new weapons.
export function errand (s) {
  const ready = s.team.filter(canPromote).length // on the road, one trip for several friends rather than one each
  if (s.place === 'town' ? ready : ready * 2 >= s.team.length || canPromote(s.team[0])) return 'H'
  const deals = s.team.map(m => nextGear(s, m)).filter(Boolean).sort((a, b) => a.price - b.price)
  let left = s.coins; const buys = deals.filter(d => (left -= d.price) >= 0).length
  return buys && (s.place === 'town' || buys * 2 >= deals.length) ? 'W' : null
}
export function goal (s) {
  const f = placeOf(s); const job = errand(s)
  if (s.place === 'town') return spots(f, job || 'E')[0]
  if (job) return spots(f, 'T')[0]
  const next = CONTENT[Math.min(s.won, CONTENT.length - 1)]
  const to = next.land > s.land ? spots(f, 'X')[0] : next.land < s.land ? spots(f, 'S')[0] : spots(f, MARKS[next.n - 1])[0]
  if (to === s.at || wayTo(s, to).length > 1) return to
  return s.found.includes(s.land) ? spots(f, 'g')[0] : spots(f, 'k')[0]
}
export function wayTo (s, target) {
  const f = placeOf(s); const no = new Set()
  f.rows.forEach((r, y) => [...r].forEach((c, x) => {
    const p = cell(f, x, y)
    if (p !== target && (solid(s, p) || doorAt(s, p))) no.add(p)
  }))
  no.delete(s.at)
  const { dist, prev } = flood({ ...f, rows: f.rows.map(() => '.'.repeat(f.w)) }, s.at, {}, no)
  return dist.has(target) ? trace(prev, target) : [s.at]
}
export function heading (s) {
  let target = goal(s)
  if (target === s.at) target = beside(placeOf(s), s.at).find(p => !solid(s, p))
  let next = wayTo(s, target)[1]
  if (next === undefined) next = beside(placeOf(s), s.at).find(p => !solid(s, p) && !doorAt(s, p))
  return next === undefined ? null : ['left', 'right', 'up', 'down'].find(b => step(placeOf(s), s.at, b) === next)
}

// ---- two players together
// What a guest needs: on the road the owner's game, in a battle only the battle, the team and the bag. It is cut into
// pieces small enough to send. The player's name and their other games are never sent.
export const PIECE = 330
const ordered = v => Array.isArray(v) ? v.map(ordered) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordered(v[k])])) : v
// One number for how a battle stands, so two Cubbies can tell that they still agree. Both must be on the same version.
export function standing (s) {
  if (!s.battle) return 0
  const { start, ...b } = s.battle; let h = 2166136261
  for (const c of JSON.stringify([ordered(b), ordered(s.bag), s.level])) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) }
  return h >>> 0
}
export function parcel (s) {
  const text = JSON.stringify(s.battle ? { v: SAVE_VERSION, begun: true, won: s.won, level: s.level, land: s.land, wilds: s.wilds, coins: s.coins, found: s.found, opened: s.opened, team: s.team, bag: s.bag, asked: s.asked, battle: s.battle } : s).replaceAll('"', "'")
  return Array.from({ length: Math.ceil(text.length / PIECE) }, (_, i) => text.slice(i * PIECE, (i + 1) * PIECE))
}
export function unparcel (pieces, hash) { // null unless every part of it makes sense and it is the very same battle
  try {
    const s = repair(JSON.parse(pieces.join('').replaceAll("'", '"')))
    return s.battle && standing(s) === hash ? Object.assign(s, { scene: null, spoils: null, begun: true }) : null
  } catch (_) { return null }
}
export const worldOf = s => ({ v: SAVE_VERSION, ...gameOf(s) })
export function worldFrom (pieces) { try { const raw = JSON.parse(pieces.join('').replaceAll("'", '"')); return raw?.v === SAVE_VERSION && !raw.battle ? repair(raw) : null } catch (_) { return null } }
export function nextTo (s) { // a free square beside the hero, for the friend who walks along
  const free = p => !solid(s, p) && !doorAt(s, p) && !wildAt(s, p) && !carrierAt(s, p) && !storyAt(s, p)
  return beside(placeOf(s), s.at).find(free) ?? s.at
}
