// Run with node tools/balance/verify-meadow.mjs. No simulation or random sampling.
// B reverses every unconfirmed cursor step. We can therefore check every possible start
// of a turn, including positions that cannot actually arise in normal play.
// The two monsters have identical movement. Neither can harm Rowan here.
import assert from 'node:assert/strict'
import { CONTENT, ROWAN, MUDLUMP } from '../../src/content.js'
import { flood, approach, distance, cost } from '../../src/layout.js'

const cells = Array.from(CONTENT[0].rows.join(''), (_, p) => p).filter(p => Number.isFinite(cost(p)))
// Sum the costs of the interior cells of a cheapest path. This measure is
// symmetric, equals zero in melee reach, and ignores the two occupied ends.
const gaps = []
for (const p of cells) {
  const { dist } = flood(p, new Set())
  gaps[p] = []
  for (const q of cells) {
    if (p === q) continue
    const gap = dist.get(q) - cost(q)
    assert(Number.isInteger(gap) && gap >= 0)
    assert.equal(gap === 0, distance(p, q) === 1)
    if (q < p) assert.equal(gaps[q][p], gap)
    gaps[p][q] = gap
  }
}

function checkPath (start, targets, allies, steps) {
  const path = approach(start, targets, allies, steps)
  assert.equal(path[0], start)
  let left = steps
  for (let i = 1; i < path.length; i++) {
    assert.equal(distance(path[i - 1], path[i]), 1)
    assert(!targets.includes(path[i]))
    left -= cost(path[i])
    assert(left >= 0)
  }
  assert(!allies.includes(path.at(-1)))
  return path.at(-1)
}

let boards = 0
let replies = 0
for (const hero of cells) {
  const gap = gaps[hero]
  const others = cells.filter(p => p !== hero)
  for (const f of others) {
    // From each legal placement a hero turn either hits or reduces the
    // minimum gap. A hit removes one of at most three remaining hits.
    const solo = checkPath(hero, [f], [], ROWAN.steps)
    assert(gap[f] === 0 ? solo === hero : gaps[solo][f] < gap[f])
    boards++
    for (const other of others) {
      if (f === other) continue
      if (f < other) {
        const next = checkPath(hero, [f, other], [], ROWAN.steps)
        const before = Math.min(gap[f], gap[other])
        const after = Math.min(gaps[next][f], gaps[next][other])
        assert(before === 0 ? next === hero : after < before)
        boards++
      }
    }
    // At the new position each awake monster moves in order. Check every
    // possible ally position, both orders, and solo play. A dozing monster
    // stays put. Thus no sequence of replies can reverse that progress.
    for (const other of others) {
      const allies = f === other ? [] : [other]
      const next = checkPath(f, [hero], allies, MUDLUMP.steps)
      const allyGap = allies.length ? gap[other] : Infinity
      assert(Math.min(gap[next], allyGap) <= Math.min(gap[f], allyGap))
      replies++
    }
  }
}
console.log(boards, 'placements and', replies, 'monster replies checked. No movement dead ends.')
