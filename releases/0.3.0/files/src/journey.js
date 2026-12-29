// Travelling: the five lands and their towns, what stands on each square, and which way to go next.
import { CONTENT, MONSTERS, FOLK } from './content.js'
import { WORLDS, TOWNS, WILDS } from './maps.js'
import { nextGear, canPromote } from './battle.js'
import { field, cell, ground, flood, trace, beside, step } from './field.js'

const worlds = WORLDS.map(field); const towns = TOWNS.map(field)
export const placeOf = s => (s.place === 'town' ? towns : worlds)[s.land - 1]
const STORY = '123456789abc'
export const battleAt = c => STORY.indexOf(c) + 1
const all = new Map() // squares of each kind, worked out once per map
export function spots (f, kinds) {
  const key = f.rows; if (!all.has(key)) all.set(key, {}); const known = all.get(key)
  if (!known[kinds]) known[kinds] = f.rows.flatMap((r, y) => [...r].flatMap((c, x) => kinds.includes(c) ? [cell(f, x, y)] : []))
  return known[kinds]
}
export const square = (land, kind) => spots(worlds[land - 1], kind)[0]
export const finished = s => s.won === CONTENT.length
const key = (s, p) => s.land + ':' + p
export const wildAt = (s, p) => s.place === 'world' && 'ro'.includes(ground(placeOf(s), p)) && !s.cleared.includes(key(s, p))
export const chestAt = (s, p) => s.place === 'world' && ground(placeOf(s), p) === 'C' && !s.chests.includes(key(s, p))
export const chestIndex = (s, p) => spots(placeOf(s), 'C').indexOf(p)
export const mark = key
export function storyAt (s, p) {
  if (s.place !== 'world') return 0
  const n = battleAt(ground(placeOf(s), p))
  return n && (n > s.won || (n === CONTENT.length && finished(s))) ? n : 0
}
export const wildKind = (s, p) => { const list = WILDS[s.land - 1].monsters; return MONSTERS[list[(p * 7) % list.length][0]].art }
export const folkAt = (s, p) => { const i = s.place === 'town' ? spots(placeOf(s), 'N').indexOf(p) : -1; return i < 0 ? null : FOLK[s.land - 1][i] }
export const solid = (s, p) => p === null || '#~BN'.includes(ground(placeOf(s), p)) || chestAt(s, p)
export const doorAt = (s, p) => s.place === 'town' ? { W: 'weapons', I: 'goods', H: 'shrine', E: 'gate' }[ground(placeOf(s), p)] : { T: 'town', X: 'onward', S: 'back' }[ground(placeOf(s), p)]

// Where the story goes next, for the compass and the scripted player.
// Worth a trip to town: someone ready for the shrine, or enough coins for new weapons.
export function errand (s) {
  if (s.team.some(canPromote)) return 'H'
  const deals = s.team.map(m => nextGear(s, m)).filter(Boolean).sort((a, b) => a.price - b.price)
  let left = s.coins; const buys = deals.filter(d => (left -= d.price) >= 0).length
  return buys && (s.place === 'town' || buys * 2 >= deals.length) ? 'W' : null
}
export function goal (s) {
  const f = placeOf(s); const job = errand(s)
  if (s.place === 'town') return spots(f, job || 'E')[0]
  if (job) return spots(f, 'T')[0]
  const next = CONTENT[Math.min(s.won, CONTENT.length - 1)]
  if (next.land > s.land) return spots(f, 'X')[0]
  if (next.land < s.land) return spots(f, 'S')[0]
  return spots(f, STORY[next.n - 1])[0]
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
