// The whole story, from the title to the last page, by players of very different skill.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CONTENT } from '../src/content.js'
import { parts } from '../kit/main.js'
import { assemble } from '../kit/runtime.js'
import { memoryStore } from '../kit/save.js'
import { rng } from '../kit/rng.js'
import { tap } from '../kit/tests/stub.js'
import { next } from './player.js'
import { heading } from '../src/save.js'

export function story (seed, choose, level = 0, limit = 60000) {
  const game = assemble(parts, { saves: memoryStore(), seed, frames: null }); game.start(); game.tick(16)
  const seen = []; let turns = 0; let naps = 0; let last = null; let misses = 0
  for (let n = 0; n < limit; n++) {
    const state = game.state; const g = state.play
    if (g?.anim && g.anim.start !== last) { last = g.anim.start; if (['hit', 'miss', 'rest', 'cast'].includes(g.anim.kind)) turns++; if (g.anim.kind === 'nap') naps++; if (g.anim.kind === 'miss' && g.anim.last) misses++ }
    if (g?.mode === 'spoils' && g.s.spoils.n) { const s = g.s; if (seen.at(-1)?.n !== s.spoils.n) seen.push({ n: s.spoils.n, turns, naps, misses, lead: s.team[0].path.length * 20 + s.team[0].lv, coins: s.coins }); if (s.spoils.n === CONTENT.length) return seen; tap(game, 'a'); continue }
    if (g?.mode === 'level') for (let i = 0; i < level; i++) tap(game, 'right')
    const b = choose(state); if (b) tap(game, b); else game.tick(67)
  }
  return seen
}
const wrong = (random, first) => state => {
  const g = state.play
  if (g?.mode === 'question' && !g.anim && !g.guard && random() > first) return ['a', 'left', 'right'][Math.floor(random() * 3)]
  return next(state)
}
test('a careful player finishes the story, promoted twice, on every seed tried', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) { const s = story(seed, next); assert.deepEqual(s.map(b => b.n), CONTENT.map(c => c.n), `seed ${seed}`); assert.ok(s[7].lead >= 20 && s.at(-1).lead > 40, `seed ${seed} level ${s.at(-1).lead}`) }
})
test('a learner who often misses still finishes', () => {
  for (const seed of [1, 2, 3, 4]) assert.equal(story(seed, wrong(rng(seed), 0.55)).at(-1)?.n, CONTENT.length, `seed ${seed}`)
})
for (const level of [1, 2]) test(`the story can be finished at level ${level}, by a careful player and one who often misses`, () => {
  for (const seed of [1, 2]) assert.ok(story(seed, next, level).at(-1)?.n === CONTENT.length, `seed ${seed}`)
  assert.equal(story(3, wrong(rng(3), 0.55), level).at(-1)?.n, CONTENT.length)
})
test('a player who never shops or visits the shrine still finishes', () => {
  // Goes straight for the next story battle, whatever the town has to offer.
  const straight = state => state.play?.mode === 'roam' && !state.play.walk && state.screen === 'game' ? heading({ ...state.play.s, coins: 0, team: state.play.s.team.map(m => ({ ...m, lv: 1 })) }) : next(state)
  for (const seed of [1, 2]) assert.equal(story(seed, straight).at(-1)?.n, CONTENT.length, `seed ${seed}`)
})
