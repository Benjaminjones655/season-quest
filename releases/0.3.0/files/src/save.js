import { CONTENT, TEAM, MONSTERS, GOODS, GROW, CARRY, STORY } from './content.js'
import { FIELDS } from './maps.js'
import { square, spots, placeOf, solid } from './journey.js'
import { startBattle, fieldOf, stats, awake, living } from './battle.js'
import { cost } from './field.js'

export const SAVE_VERSION = 3
export const SLOTS = 3 // games one player can keep
export const NAME = { max: 10, plain: 'ROWAN' } // the hero's name, and what he is called when nobody types one
const recruit = (id, lead) => ({ id, lv: lead ? (lead.path.length ? 15 : Math.min(15, lead.lv)) : 1, xp: 0, path: [], weapon: 0, worn: null, berries: 0 })
export function newSave () {
  return {
    v: SAVE_VERSION, land: 1, place: 'world', at: square(1, 'S'), face: 'right', coins: 0,
    bag: Object.fromEntries(Object.entries(GOODS).filter(([, g]) => !g.worn).map(([k]) => [k, 0])),
    team: [recruit('rowan')], won: 0, wilds: 0, cleared: [], chests: [],
    scene: { id: 'intro', page: 0 }, battle: null, spoils: null, asked: [], begun: false,
    // The game being played is the save itself; the player's other games wait on the shelf, each at its own place.
    slot: 0, shelf: Array(SLOTS).fill(null), name: null
  }
}
// One game out of the save, without what belongs to the player.
export function gameOf (s) { const { v, slot, shelf, name, direct, ...game } = s; return JSON.parse(JSON.stringify(game)) }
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
export const scenePages = s => s.scene ? (s.scene.id === 'intro' ? STORY.intro : STORY[s.scene.id][s.scene.n]) : []

// A save as it would be on the way to battle n, for the passwords and tests.
export function onTheWay (s, n) {
  Object.assign(s, newSave(), { scene: null, won: n - 1, coins: 20, begun: true, name: '', direct: true }) // direct: opens there, not at the list of games
  const land = CONTENT[n - 1].land
  s.land = land; s.at = square(land, 'S'); s.bag.apple = 3
  const steps = Math.round((n - 1) * 2.9)
  s.team[0].lv = 1 + steps
  if (s.team[0].lv > 20) { s.team[0].path = [0]; s.team[0].lv -= 20 }
  join(s, n === 1 ? 1 : Math.max(2, n - 1))
  for (const m of s.team) {
    m.weapon = Math.min(4, land - 1)
    if (s.team[0].path.length) { m.path = [m.id.length % 2]; m.lv = s.team[0].lv } else m.lv = s.team[0].lv
  }
  const f = placeOf(s); const here = CONTENT.filter(c => c.land === land && c.n < n).at(-1)
  if (here) { s.at = spots(f, '123456789abc'[here.n - 1])[0] ?? s.at }
  return s
}

const whole = (n, low, high) => Number.isSafeInteger(n) && n >= low && n <= high
const learner = (s, t) => whole(t?.lv, 1, GROW.top) && whole(t.xp, 0, 1e6) && s.team.some(m => m.id === t.id)
export function repair (raw) {
  if (!raw) return newSave()
  if (raw.v !== 2 && raw.v !== SAVE_VERSION) { // version 1 held one battle: won, or not yet
    if (raw.done?.[0] !== 'meadow') return newSave()
    const s = onTheWay(newSave(), 2); delete s.direct; s.name = null; return s
  }
  const s = mendGame(raw); s.begun = raw.v === 2 || raw.begun === true // version 2 held one game and no name
  if (raw.v === 2) return s
  s.slot = whole(raw.slot, 0, SLOTS - 1) ? raw.slot : 0
  if (Array.isArray(raw.shelf)) s.shelf = s.shelf.map((_, i) => i !== s.slot && raw.shelf[i] && typeof raw.shelf[i] === 'object' ? { ...gameOf(mendGame(raw.shelf[i])), begun: true } : null)
  if (typeof raw.name === 'string' && /^[A-Z]*$/.test(raw.name) && raw.name.length <= NAME.max) s.name = raw.name
  if (raw.direct === true) s.direct = true
  return s
}
function mendGame (raw) {
  const s = newSave()
  try {
    if (whole(raw.won, 0, CONTENT.length)) s.won = raw.won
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
    s.place = raw.place === 'town' ? 'town' : 'world'
    const f = placeOf(s)
    s.at = whole(raw.at, 0, f.w * f.h - 1) && !solid(s, raw.at) ? raw.at : spots(f, s.place === 'town' ? 'E' : 'S')[0]
    if (['left', 'right', 'up', 'down'].includes(raw.face)) s.face = raw.face
    s.scene = null
    const sc = raw.scene
    if (sc && (sc.id === 'intro' || ((sc.id === 'before' || sc.id === 'after') && STORY[sc.id][sc.n]))) {
      s.scene = { ...sc }
      if (!whole(sc.page, 0, scenePages(s).length - 1)) s.scene.page = 0
      if (sc.id === 'before' && sc.n !== s.won + 1 && s.won < CONTENT.length) s.scene = null
    }
    if (raw.spoils && whole(raw.spoils.coins, 0, 1e5) && Array.isArray(raw.spoils.team)) s.spoils = JSON.parse(JSON.stringify(raw.spoils))
    if (s.spoils && !(s.spoils.team.length && s.spoils.team.every(t => learner(s, t)))) s.spoils = null
    if (s.spoils) s.spoils.items = Object.fromEntries(Object.entries(s.spoils.items || {}).filter(([k, n]) => k in s.bag && whole(n, 1, CARRY)))
    if (raw.battle) s.battle = mendBattle(s, raw.battle)
    if (!s.won && !s.battle && !s.spoils && !s.scene) s.scene = { id: 'intro', page: 0 }
  } catch (_) { return newSave() }
  return s
}
// A battle is kept only if every part of it still makes sense; otherwise it starts again with nothing lost outside it.
function mendBattle (s, b) {
  const n = whole(b.n, 1, CONTENT.length) ? b.n : 0
  const again = () => { let i = 0; const roll = () => (i = (i * 37 + 11) % 97) / 97; if (n) { s.land = CONTENT[n - 1].land; join(s, n) } s.battle = null; startBattle(s, n, roll); return s.battle }
  const fresh = again()
  const copy = JSON.parse(JSON.stringify({ ...fresh, ...b, n, land: fresh.land }))
  const f = fieldOf(copy)
  const at = p => whole(p, 0, f.w * f.h - 1) && isFinite(cost(f, p, { fly: true }))
  const ok = Array.isArray(copy.units) && copy.units.length === fresh.units.length && copy.units.every(u => s.team.some(m => m.id === u?.id) && at(u.at) && whole(u.hp, 0, u.max) && whole(u.max, 1, 40) && whole(u.cool, 0, 3)) &&
    Array.isArray(copy.foes) && copy.foes.length === fresh.foes.length && copy.foes.every((m, i) => m?.id === i && MONSTERS[m.kind] && at(m.at) && whole(m.max, 1, 200) && whole(m.hp, 0, m.max) && whole(m.plus, 0, 9) && whole(m.minus, 0, 9) && whole(m.times, 0, 4) && whole(m.bubbles, 0, 3)) &&
    new Set([...copy.units, ...living(copy)].map(u => u.at)).size === copy.units.length + living(copy).length &&
    awake(copy).length && living(copy).length && Array.isArray(copy.order) && copy.order.every(o => Array.isArray(o) && (o[0] === 'f' ? copy.units[o[1]] : copy.foes[o[1]])) && copy.order[copy.turn]?.[0] === 'f' && copy.units[copy.order[copy.turn][1]].hp > 0 &&
    whole(copy.round, 1, 1e6) && whole(copy.quiet, 0, 1e6) && whole(copy.coins, 0, 1e5) && copy.rocks && typeof copy.rocks === 'object' && !Array.isArray(copy.rocks) && Object.entries(copy.rocks).every(([p, v]) => at(Number(p)) && whole(v, 1, 2))
  if (!ok) return fresh
  if (!Array.isArray(b.start) || !b.start.length || !b.start.every(t => learner(s, t))) copy.start = fresh.start
  // Questions and menus are asked afresh; the walk already taken stays.
  const u = copy.units[copy.order[copy.turn][1]]
  if (copy.phase === 'question' && goodQuestion(copy)) return copy
  Object.assign(copy, { phase: copy.moved ? 'menu' : 'walk', cursor: u.at, target: null, act: null, q: null, pick: 0, picked: false })
  if (!at(copy.from)) copy.from = u.at
  return copy
}
function goodQuestion (b) {
  const q = b.q; const value = q && (q.op === '+' ? q.a + q.b : q.op === '-' ? q.a - q.b : q.a * q.b)
  return !!q && ['+', '-', 'x'].includes(q.op) && whole(q.a, 1, 99) && whole(q.b, 1, 99) && b.foes[b.target]?.hp > 0 && typeof b.act === 'string' && Array.isArray(q.tiles) && [2, 3].includes(q.tiles.length) && q.tiles.every(t => whole(t, 0, 200)) && q.tiles.includes(value) && whole(q.index, 0, q.tiles.length - 1) && (!q.then || (whole(q.then.a, 1, 200) && whole(q.then.b, 1, 99)))
}
export { stats }
