import { safe } from '../kit/canvas.js'

export const CANVAS = [360, 240]
export const SAFE = safe(...CANVAS)
export const CELL = 24
export const CROSS = { up: [0, -38], left: [-38, 0], right: [38, 0], down: [0, 38], box: 34, x: [78, 282], y: [94, 176] } // the four-way command menu, kept to one side of the friend whose go it is
export const DUEL = { hero: 88, foe: 262, foot: 128, farFoot: 112, strip: 146, a: 78, op: 132, b: 186, equals: 240, result: 294, count: [22, 164, 316, 45], tiles: [117, 180, 243], row: 224, pair: [148, 212], broad: [96, 180, 264], pairs: [132, 228] }
export const TALK = { face: [58, 200], bubble: [92, 172, 240, 56] }
export const SHOP = { row: 192, slot: 34, coins: [290, 16], card: [96, 112, 168, 48] }
export const PAGE = [319, 217]
export const HUD = { left: 24, right: 336, top: 6 }

// ---- squares
// Squares are numbers: y * width + x. A field is { rows, w, h }.
export const field = rows => ({ rows, w: rows[0].length, h: rows.length })
export const cell = (f, x, y) => y * f.w + x
export const col = (f, p) => p % f.w
export const row = (f, p) => Math.floor(p / f.w)
export const ground = (f, p) => f.rows[Math.floor(p / f.w)]?.[p % f.w]
export const distance = (f, p, q) => Math.abs(col(f, p) - col(f, q)) + Math.abs(row(f, p) - row(f, q))
export const step = (f, p, button) => {
  const x = col(f, p) + (button === 'right') - (button === 'left')
  const y = row(f, p) + (button === 'down') - (button === 'up')
  return x < 0 || y < 0 || x >= f.w || y >= f.h ? null : cell(f, x, y)
}
export const SIDES = ['right', 'up', 'down', 'left']
export const beside = (f, p) => SIDES.map(b => step(f, p, b)).filter(q => q !== null)
const COST = { '.': 1, o: 1, ',': 2, T: 2, '^': 2, x: 2 }
export function cost (f, p, mover) {
  const g = ground(f, p)
  if (g === undefined) return Infinity
  if (mover.soar) return 1
  if (g === '#') return Infinity
  if (mover.fly) return 1
  return mover.own?.[g] ?? COST[g] ?? Infinity
}
// The cheapest way to every square, keeping the square before each so a walk can be traced back.
export function flood (f, start, mover, blocked, budget = Infinity) {
  const dist = new Map([[start, 0]]); const prev = new Map(); const open = new Set([start])
  while (open.size) {
    let p
    for (const v of open) if (p === undefined || dist.get(v) < dist.get(p)) p = v
    open.delete(p)
    for (const q of beside(f, p)) {
      const d = dist.get(p) + cost(f, q, mover)
      if (blocked.has(q) || d > budget || !(d < (dist.get(q) ?? Infinity))) continue
      dist.set(q, d); prev.set(q, p); open.add(q)
    }
  }
  return { dist, prev }
}
export function trace (prev, end) {
  const path = [end]
  while (prev.has(path[0])) path.unshift(prev.get(path[0]))
  return path
}
