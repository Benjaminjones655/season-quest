import { safe } from '../kit/canvas.js'

export const CANVAS = [360, 240]
export const SAFE = safe(...CANVAS)
export const CELL = 24
export const CROSS = { up: [0, -38], left: [-38, 0], right: [38, 0], down: [0, 38], box: 34, x: [78, 282], y: [94, 176] } // the four-way command menu, kept to one side of the friend whose go it is
export const DUEL = { hero: 88, foe: 262, foot: 128, farFoot: 112, strip: 155, a: 78, op: 132, b: 186, equals: 240, result: 294, dots: 186, tiles: [117, 180, 243], row: 216, pair: [148, 212] }
export const TALK = { face: [58, 200], bubble: [92, 172, 240, 56] }
export const SHOP = { row: 192, slot: 34, coins: [290, 16], card: [96, 112, 168, 48] }
export const PAGE = [319, 217]
export const HUD = { left: 24, right: 336, top: 6 }
