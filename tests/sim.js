import { next } from './player.js'

export const RUNS = 40
// From the title to the end of the first land. tests/journey.test.js plays the rest.
export const PLAYERS = {
  careful: next,
  clumsy (state, random) {
    const mode = state.play?.mode
    if (mode === 'question' && !state.play.anim && random() < 0.4) return 'a'
    if (['walk', 'menu', 'roam'].includes(mode) && random() < 0.4) return ['up', 'right', 'down', 'left', 'b'][Math.floor(random() * 5)]
    return next(state)
  },
  idle: () => null,
  onlyA: state => ['roam', 'weapons', 'goods', 'shrine'].includes(state.play?.mode) ? next(state) : 'a' // follows the road, and otherwise only ever presses A
}
export const TARGETS = [
  ...['careful', 'onlyA', 'clumsy'].map(player => ({ what: player + ' finishes', player, measure: 'finished', min: 1 })),
  { what: 'Idle never advances', player: 'idle', measure: 'finished', max: 0 },
  { what: 'Clumsy players exercise misses', player: 'clumsy', measure: 'misses', min: 0.1 }
]
