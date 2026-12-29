import { onTheWay } from './save.js'
import { startBattle } from './battle.js'
import { CONTENT } from './content.js'

const even = () => { let i = 0; return () => (i = (i * 37 + 11) % 97) / 97 }
// One word for each story battle: the game as it is on the road to it, except the first, which opens in the battle.
export const PASSWORDS = {
  start: s => s,
  ...Object.fromEntries(CONTENT.map(c => [c.id, s => onTheWay(s, c.n)])),
  meadow: s => { onTheWay(s, 1); startBattle(s, 1, even()); return s },
  done: s => { onTheWay(s, CONTENT.length); s.won = CONTENT.length; s.spoils = { n: CONTENT.length, coins: 35, items: { cake: 1 }, team: s.team.map(m => ({ id: m.id, lv: m.lv - 1, xp: m.xp })) }; return s }
}
