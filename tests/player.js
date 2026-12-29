import { heading } from '../src/journey.js'
import { nextGear, canPromote } from '../src/battle.js'

// Plays the story: follows the road, takes whatever the menus offer first, and answers correctly.
export function next (state) {
  if (state.paused) return 'b'
  if (state.screen === 'title') return 'a'
  if (state.ended) return null
  const g = state.play
  if (g.overview) return 'b'
  if (g.anim) return 'a'
  if (g.guard > 0) return null
  if (g.mode === 'name') return g.naming.text ? (g.naming.at === 27 ? 'a' : g.naming.at < 21 ? 'down' : 'right') : 'a'
  if (g.mode === 'roam') return g.walk ? null : heading(g.s)
  if (g.mode === 'shrine') return g.shop.choosing || canPromote(g.s.team[g.shop.index]) ? 'a' : g.s.team.some(canPromote) ? 'right' : 'b'
  if (g.mode === 'weapons') {
    const can = m => nextGear(g.s, m)?.price <= g.s.coins
    return can(g.s.team[g.shop.index]) ? 'a' : g.s.team.some(can) ? 'right' : 'b'
  }
  if (['goods', 'team', 'bag', 'spell'].includes(g.mode)) return 'b'
  if (g.mode === 'question') {
    const { tiles, index } = g.s.battle.q
    const wanted = tiles.indexOf(g.secret.value)
    return index === wanted ? 'a' : index < wanted ? 'right' : 'left'
  }
  return 'a'
}
