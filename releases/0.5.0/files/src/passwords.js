import { onTheWay } from './save.js'
import { startBattle } from './battle.js'
import { rng } from '../kit/rng.js'
import { CONTENT } from './content.js'

// One word for each story battle: the game as it is on the road to it, except the first, which opens in the battle.
export const PASSWORDS = {
  start: s => s,
  ...Object.fromEntries(CONTENT.map(c => [c.id, s => onTheWay(s, c.n)])),
  meadow: s => { onTheWay(s, 1); startBattle(s, 1, rng(7)); return s },
  done: s => { onTheWay(s, CONTENT.length); s.won = CONTENT.length; s.spoils = { n: CONTENT.length, coins: 35, items: { cake: 1 }, team: s.team.map(m => ({ id: m.id, lv: m.lv - 1, xp: m.xp })) }; return s }
}
