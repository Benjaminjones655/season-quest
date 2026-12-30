// A battle is plain data inside the save. These functions change it and return what happened, in order, for the view to show.
import { CONTENT, TEAM, MONSTERS, HELP, USUAL, TOUGH, SMALL, ALERT, GROW, COINS, GOODS, GEAR, LEVELS } from './content.js'
import { FIELDS, WILDS } from './art.js'
import { field, cell, col, row, distance, flood, trace, beside, cost, ground } from './layout.js'

// ---- where a battle is fought
// b.site: which painting (from), the part of it in use (x, y, w, h), seen from the other side or not (flip), and the things standing on it.
// Things are [kind, x, y], before any flip. A battle from before 0.5.0 has no site: the whole painting, as it is.
export const PROPS = { tall: ['#', 1, 1], wide: ['#', 2, 1], pool: ['~', 3, 2], snag: ['x', 1, 1] } // ground, width and height in squares. x can be stepped through but not stopped on
const painted = from => (from.startsWith('wild-') ? WILDS[from.slice(5) - 1] : FIELDS[from.slice(7)])?.rows
export const siteOf = b => b.site || { from: b.n ? 'battle-' + b.n : 'wild-' + b.land }
function squares (site) {
  let rows = painted(site.from)
  if (site.w) rows = rows.slice(site.y, site.y + site.h).map(r => r.slice(site.x, site.x + site.w))
  if (site.from !== 'battle-4' || site.wild) rows = rows.map(r => r.replaceAll('o', '.')) // boulders only stand in the quarry's own battle
  const grid = rows.map(r => [...r])
  for (const [kind, x, y] of site.props || []) { const [c, w, h] = PROPS[kind]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = c }
  return grid.map(r => (site.flip ? r.reverse() : r).join(''))
}
const fields = new Map(); const laid = new WeakMap()
export function fieldOf (b) {
  const known = b.site ? laid : fields; const key = b.site || siteOf(b).from
  if (!known.has(key)) {
    const f = field(squares(siteOf(b)))
    f.snags = f.rows.flatMap((r, y) => [...r].flatMap((c, x) => c === 'x' ? [cell(f, x, y)] : []))
    known.set(key, f)
  }
  return known.get(key)
}
const pick = (list, random) => list[Math.floor(random() * list.length)]
const walks = (f, start) => flood(f, start, {}, new Set()).dist
function room (f, start) { // how many squares can be walked to without stepping through thorns, which the slowest friends cannot
  const seen = new Uint8Array(f.w * f.h); const next = [start]; seen[start] = 1; let n = 0
  while (next.length) { const p = next.pop(); n++; for (const q of beside(f, p)) if (!seen[q] && !'#~x'.includes(ground(f, q))) { seen[q] = 1; next.push(q) } }
  return n
}
// Draws up a battlefield: part of a painting, things to walk round, and where everybody begins. Null when it does not work out.
function layOut (n, land, friends, foes, random) {
  const from = n ? 'battle-' + n : pick(['wild-' + land, 'wild-' + land, ...CONTENT.filter(c => c.land === land).map(c => 'battle-' + c.n)], random)
  const all = painted(from); const site = { from, props: [] }
  if (!n) { // a wayside fight uses a part of any painting of this land
    const w = Math.min(13, all[0].length); const h = Math.min(10, all.length)
    Object.assign(site, { wild: true, x: Math.floor(random() * (all[0].length - w + 1)), y: Math.floor(random() * (all.length - h + 1)), w, h })
  }
  const first = n === 1; const flip = !first && random() < 0.5; let f = field(squares(site)); const { w, h } = f
  const open = (x, y) => f.rows[y]?.[x] === '.'
  // Friends gather by one edge, around Rowan.
  const lead = first ? cell(f, 1, 5) : cell(f, 1, 2 + Math.floor(random() * (h - 4)))
  if (ground(f, lead) !== '.') return null
  const near = [...walks(f, lead)].filter(([p]) => open(col(f, p), row(f, p)) && col(f, p) <= 3).sort((a, b) => a[1] - b[1]).map(([p]) => p)
  if (near.length < friends + 3) return null
  const team = near.slice(0, friends)
  // Things to go round. Each may close no pocket of ground off.
  let space = room(f, lead); let covered = 0
  const want = first ? 5 : Math.round(w * h * (0.08 + random() * 0.06)); const sorts = pick([['tall', 'tall', 'wide', 'snag'], ['pool', 'pool', 'tall', 'snag'], ['wide', 'wide', 'tall', 'pool'], ['snag', 'snag', 'tall', 'pool', 'wide']], random)
  for (let i = 0; i < 60 && covered < want; i++) {
    const kind = pick(first ? ['tall', 'snag'] : sorts, random); const [, pw, ph] = PROPS[kind]
    const x = 2 + Math.floor(random() * (w - 2 - pw)); const y = Math.floor(random() * (h - ph + 1)); const down = random() < 0.5
    const row_ = kind === 'tall' && !first ? 1 + Math.floor(random() * 3) : 1; const add = [] // trees like company
    for (let k = 0; k < row_; k++) add.push([kind, x + (down ? 0 : k), y + (down ? k : 0)])
    const cells = add.flatMap(([, px, py]) => Array.from({ length: pw * ph }, (_, c) => [px + c % pw, py + Math.floor(c / pw)]))
    if (!cells.every(([px, py]) => px < w && open(px, py) && team.every(p => distance(f, p, cell(f, px, py)) > 1) && beside(f, cell(f, px, py)).every(p => ground(f, p) !== 'o'))) continue
    const g = field(squares({ ...site, props: [...site.props, ...add] })); const left = room(g, lead)
    if (left < space - cells.length) continue
    const free = p => !'#~x'.includes(ground(g, p)) // and no square beside it becomes a dead end
    if (cells.some(([px, py]) => beside(g, cell(g, px, py)).some(p => free(p) && beside(g, p).filter(free).length < 2 && beside(f, p).filter(q => !'#~x'.includes(ground(f, q))).length > 1))) continue
    site.props.push(...add); f = g; space = left; covered += cells.length
  }
  // Monsters keep their distance, in one of a few arrangements.
  const paths = walks(f, lead); const stand = p => paths.has(p) && ground(f, p) !== 'x'
  const far = friends <= 3 ? 11 : Infinity // the first few friends are slow: no long marches for them
  const spots = [...paths.keys()].filter(p => '.,'.includes(ground(f, p)) && col(f, p) >= Math.floor(w * 0.45) && paths.get(p) <= far && team.every(t => distance(f, t, p) >= 5) && beside(f, p).filter(stand).length > 2)
  if (spots.length < foes.length * 2) return null
  const centres = [pick(spots, random), pick(spots, random)]; const line = Math.floor(w * (0.55 + random() * 0.35))
  const score = pick([p => Math.min(...centres.map(c => distance(f, c, p))), p => Math.abs(col(f, p) - line) * 1.5, p => Math.min(row(f, p), h - 1 - row(f, p)) * 1.5, () => 0], random)
  const used = new Set()
  const places = foes.map(kind => {
    const back = MONSTERS[kind].boss; const left = spots.filter(p => !used.has(p) && (!back || col(f, p) >= w * 0.7)); const from_ = left.length ? left : spots.filter(p => !used.has(p))
    const rate = new Map(from_.map(p => [p, (back ? w - col(f, p) : score(p)) + random() * 4])); const p = from_.reduce((a, b) => rate.get(b) < rate.get(a) ? b : a)
    used.add(p); return p
  })
  if (!places.some(p => paths.get(p) <= Math.max(10, w * 0.7))) return null // somebody to meet before long
  const turn = p => flip ? cell(f, w - 1 - col(f, p), row(f, p)) : p
  return { site: { ...site, flip }, team: team.map(turn), places: places.map(turn) }
}
// How many monsters, of which kinds, and how many hits each takes. More of them means each is a little weaker.
function muster (n, land, friends, random) {
  const more = pick(n === 1 ? [0] : n === 2 ? [0, 0, 1] : n ? [-1, 0, 1, 1, 2] : [0, 0, 1, 1, 2], random)
  if (!n) {
    const plan = WILDS[land - 1]; const base = plan.squares.length; const count = Math.min(friends + 1, base + more)
    return Array.from({ length: count }, () => { const [kind, hits] = pick(plan.monsters, random); return [kind, Math.max(0.8, hits * Math.min(1, base * 1.2 / count))] })
  }
  const all = FIELDS[n].monsters.map(m => m.slice(2)); const boss = all.filter(([kind]) => MONSTERS[kind].boss); const crowd = all.filter(([kind]) => !MONSTERS[kind].boss)
  const base = crowd.length; const list = crowd.map(m => ({ m, at: random() })).sort((a, b) => a.at - b.at).map(({ m }) => m)
  if (more < 0) list.pop(); else for (let i = 0; i < more; i++) list.push(pick(crowd, random))
  return [...list.map(([kind, hits]) => [kind, Math.max(0.8, hits * Math.min(1.1, (base + 0.4) / list.length))]), ...boss]
}
export const look = m => m.path.length === 0 ? 0 : m.path.length === 1 ? 1 + m.path[0] : 3 + m.path[1]
export function stats (m) {
  const d = TEAM[m.id]; const out = { power: d.power + m.weapon, hearts: d.hearts + m.berries, steps: d.steps, reach: d.reach, guard: d.guard, uses: d.uses, bonus: 0, many: 1, fly: d.fly, soar: d.soar, own: d.own }
  for (let t = 0; t <= m.path.length; t++) {
    const lv = t < m.path.length ? GROW.top : m.lv
    out.power += GROW.power.filter(n => lv >= n).length; out.hearts += GROW.hearts.filter(n => lv >= n).length; out.guard += GROW.guard.filter(n => lv >= n).length
  }
  const extra = m.path.length ? d.first[m.path[0]] : {}
  for (const k of ['power', 'hearts', 'steps', 'reach', 'uses']) out[k] += extra[k] || 0
  out.uses += Math.floor(d.more * m.path.length) + (d.learns && knows(m) ? 1 : 0)
  if (m.path.length > 1) Object.assign(out, { ...out, ...d.second[m.path[1]] })
  out.steps += GOODS[m.worn]?.steps || 0; out.guard += GOODS[m.worn]?.guard || 0
  out.hearts = Math.min(GROW.cap, out.hearts); out.might = Math.round(out.power * (d.fight || 1)) // what the pages show beside the swords
  return out
}
// The four numbers on a friend's page, with everything they carry or have eaten: the plain number, and what each thing adds.
export function boosts (m) {
  const page = x => { const st = stats(x); const good = GOODS[x.treat]; return { hearts: st.hearts + (good?.meal || 0), power: Math.round((st.power + (good?.power || 0)) * (TEAM[x.id].fight || 1)), steps: st.steps, guard: st.guard } }
  let on = { ...m, weapon: 0, worn: null, berries: 0, treat: null }; let was = page(on)
  const out = Object.fromEntries(Object.entries(was).map(([k, base]) => [k, { base, now: base, from: [] }]))
  for (const [key, art] of [['weapon', `${TEAM[m.id].gear}-${m.weapon}`], ['berries', GOODS.berry.art], ['worn', GOODS[m.worn]?.art], ['treat', GOODS[m.treat]?.art]]) {
    on = { ...on, [key]: m[key] }; const is = page(on)
    for (const k of Object.keys(out)) if (is[k] !== was[k]) { out[k].from.push([art, is[k] - was[k]]); out[k].now = is[k] }
    was = is
  }
  return out
}
const knows = m => m.path.length > 0 || m.lv >= 10 // the last spell, for a friend who learns one
export const member = (s, id) => s.team.find(m => m.id === id)
export const spellsOf = m => m.id === 'rowan' ? TEAM.rowan.spells.slice(1, 1 + m.path.length)   : TEAM[m.id].twists ? [...m.path.map((n, i) => TEAM[m.id].twists[i + 1][n]).reverse(), TEAM[m.id].twists[0]].slice(0, Math.max(1, m.path.length)).concat(TEAM[m.id].spells) : TEAM[m.id].spells.filter(x => x !== TEAM[m.id].learns || knows(m))
export const usesLeft = (s, u) => Math.max(0, stats(member(s, u.id)).uses - u.used)
export const living = b => b.foes.filter(f => f.hp > 0)
export const awake = b => b.units.filter(u => u.hp > 0)
export const nextGear = (s, m) => m.weapon < Math.min(4, s.land) ? { tier: m.weapon + 1, price: GEAR.price[m.weapon] } : null
export const canPromote = m => m.lv >= GROW.top && m.path.length < 2
export const mover = b => { const t = b.order[b.turn]; return t && t[0] === 'f' ? b.units[t[1]] : null }
const PLAIN = { k: 1, roll: 1, foes: MONSTERS }
export const numbers = s => LEVELS[s.level]?.[(s.battle?.land ?? s.land) - 1] || PLAIN // how big the sums are here, at the level this game is played at
export const star = (s, u, bonus = 0) => Math.round((stats(member(s, u.id)).power + HELP[s.land - 1] + bonus + (u.candy ? GOODS.candy.power : 0)) * (TEAM[u.id].fight || 1)) * numbers(s).k
// Up close, a wand, a bow or a cannon is only good for a bop. It always gets through a shield, if only just.
export const bops = (s, u, m) => !!TEAM[u.id].bop && distance(fieldOf(s.battle), u.at, m.at) <= 1
export function swing (s, u, act, m) {
  const st = stats(member(s, u.id)); const full = star(s, u, act === 'strike' ? 0 : (st.bonus || 0) + ({ chop: 1, comet: 2, gust: 1, blaze: 1, frost: 3, rocks: 2, storm: 2 }[act] || 0))
  if (act !== 'strike' || !bops(s, u, m)) return full
  return Math.min(full, Math.max(2, Math.round(full * TEAM[u.id].bop), Math.ceil(((m.minus || 0) + 1) / (m.times || 1))))
}
const between = ([a, b], random) => a + Math.floor(random() * (b - a + 1))

export function startBattle (s, n, random, prize = 0) { // prize: the land whose quest item these monsters carry
  const land = n ? CONTENT[n - 1].land : s.land
  const b = { n, land, units: [], foes: [], order: [], turn: -1, round: 0, quiet: 0, rocks: {}, site: null, tired: false, phase: 'walk', cursor: 0, from: 0, moved: false, pick: 0, picked: false, target: null, act: null, q: null, coins: 0, prize, start: s.team.map(m => ({ id: m.id, lv: m.lv, xp: m.xp })) } // start: to show at the end what the battle taught
  s.battle = b
  let who = s.team
  if (!n) { // Rowan and up to three others, taking turns
    const rest = s.team.slice(1); const from = rest.length ? s.wilds % rest.length : 0
    who = [s.team[0], ...[...rest.slice(from), ...rest.slice(0, from)].slice(0, 3)]
  }
  const kinds = muster(n, land, who.length, random); let plan = null
  for (let i = 0; i < 80 && !plan; i++) plan = layOut(n, land, who.length, kinds.map(([kind]) => kind), random)
  if (plan) b.site = plan.site
  else { // it always works out; if it ever did not, the painting's own places are still there
    delete b.site; const f = fieldOf(b); const old = n ? FIELDS[n] : WILDS[land - 1]; const spots = n ? old.monsters : old.squares
    kinds.length = Math.min(kinds.length, spots.length); plan = { team: old.friends.map(p => cell(f, ...p)), places: kinds.map((_, i) => cell(f, spots[i][0], spots[i][1])) }
  }
  const f = fieldOf(b)
  // The slowest stand in front, nearest to the monsters, so that they are not left behind.
  const gap = p => Math.min(...plan.places.map(q => distance(f, p, q))); const spots = [...plan.team].sort((p, q) => gap(p) - gap(q))
  const slow = who.map((m, i) => ({ i, steps: stats(m).steps })).sort((p, q) => p.steps - q.steps || p.i - q.i); plan.team = who.map((_, i) => spots[slow.findIndex(x => x.i === i)])
  b.units = who.map((m, i) => { const h = stats(m).hearts + (GOODS[m.treat]?.meal || 0); return { id: m.id, at: plan.team[i], hp: h, max: h, used: 0, shell: false, candy: m.treat === 'candy' } })
  for (const m of who) m.treat = null // eaten on the road, good for one battle
  const rule = numbers(s); const strong = b.units.map(u => star(s, { ...u, candy: false })); // a candy is the player's gain: it must not bring tougher monsters
  const weakest = Math.min(...strong); const typical = strong.reduce((n, x) => n + x, 0) / strong.length
  b.foes = kinds.map(([kind, hits], id) => {
    const k = rule.foes[kind]
    const plus = k.plus ? between(k.plus, random) : 0; const times = k.times ? between(k.times, random) : 0; const split = k.split ? between(k.split, random) : 0
    let minus = k.minus ? between(k.minus, random) : 0
    minus = Math.min(minus, weakest * (times || 1) - 1) // the weakest friend always lands at least one
    const usual = (n && n < 3 ? 3 * rule.k : Math.max(USUAL[land - 1] * rule.k, typical)) + (rule.roll - 1) / 2
    const max = Math.min(999, Math.max(1, Math.round(hits * ((n > 2 || (!n && land > 2)) && id % 3 === 2 && !MONSTERS[kind].boss ? SMALL : TOUGH[land - 1]) * ((usual + plus) * (times || 1) - minus) / (split || 1))))
    return { id, kind, at: plan.places[id], hp: max, max, plus, minus, times, ...(split ? { split } : {}), awake: false, bubbles: MONSTERS[kind].bubbles || 0 }
  })
  f.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'o') b.rocks[cell(f, x, y)] = 2 }))
  wake(b); nextTurn(s)
  return b
}
export function wake (b) {
  const f = fieldOf(b)
  for (const m of living(b)) if (!m.awake && awake(b).some(u => distance(f, u.at, m.at) <= ALERT[b.land - 1])) m.awake = true
}
// What stands in the way: the other side and boulders block; friends can be walked past but not stood on.
const rocksAt = b => Object.keys(b.rocks).map(Number)
export const wall = (b, side, st) => new Set([...(side === 'f' ? living(b) : awake(b)).map(u => u.at), ...(st?.soar ? [] : rocksAt(b))])
const taken = (b, side, me) => new Set((side === 'f' ? b.units : [...living(b), ...b.units]).filter(u => u !== me).map(u => u.at).concat(TEAM[me.id]?.soar ? [] : fieldOf(b).snags)) // nobody stops on a dizzy friend, or among thorns
export function lights (s) {
  const b = s.battle; const u = mover(b)
  const st = stats(member(s, u.id))
  const { dist, prev } = flood(fieldOf(b), b.from, st, wall(b, 'f', st), st.steps)
  const no = taken(b, 'f', u)
  return { dist, prev, lit: [...dist.keys()].filter(p => !no.has(p)), pass: [...dist.keys()] }
}
export const foesNear = (b, at, reach) => living(b).filter(m => distance(fieldOf(b), at, m.at) <= reach)
  .sort((x, y) => distance(fieldOf(b), at, x.at) - distance(fieldOf(b), at, y.at) || x.id - y.id)
export const rocksNear = (b, at) => rocksAt(b).filter(p => distance(fieldOf(b), at, p) === 1)

// The walk a friend or monster takes toward the other side by itself. It goes round thorns: slow walkers cannot cross them in one turn, and there is always a way round.
export function approach (b, side, me, st) {
  const f = fieldOf(b); const { dist, prev } = flood(f, me.at, st, new Set([...wall(b, side, st), ...(st.soar ? [] : f.snags)])); const no = taken(b, side, me)
  const goals = side === 'f' ? living(b).map(m => m.at) : awake(b).filter(u => !u.shell || b.units.every(v => v.shell || !v.hp)).map(u => u.at)
  const pickEnd = (targets, reach) => {
    let end = null
    for (const [p, d] of dist) if (!no.has(p) && targets.some(t => distance(f, p, t) <= reach) && (end === null || d < dist.get(end))) end = p
    return end
  }
  let end = pickEnd(goals, st.reach)
  if (end === null && side === 'f') end = pickEnd(rocksAt(b), 1)
  if (end === null) { // nowhere to stand: get as near as the crowd allows
    const near = p => Math.min(...goals.map(t => distance(f, p, t)))
    for (const p of dist.keys()) if (!no.has(p) && (end === null || near(p) < near(end))) end = p
    if (end === null || near(end) >= near(me.at)) return [me.at]
  }
  while (dist.get(end) > st.steps || no.has(end)) { if (!prev.has(end)) return [me.at]; end = prev.get(end) }
  return trace(prev, end)
}
export function cancelTarget (b) { b.target = null; b.act = null; b.q = null }

// Whose go is it? Friends and monsters alternate, and the longer side finishes the round.
export function nextTurn (s) {
  const b = s.battle; const shown = []; const f = fieldOf(b)
  for (let guard = 0; guard < 400; guard++) {
    if (!living(b).length) return shown
    if (!awake(b).length) {
      for (const u of b.units) { u.hp = u.max; u.at = freeNear(b, u) }
      b.tired = true; shown.push({ kind: 'nap', duration: 1500, units: b.units.map(u => ({ ...u })) })
    }
    b.turn++
    if (b.turn >= b.order.length) {
      if (b.round) {
        if (++b.quiet >= 2) { // a long quiet spell: the nearest sleeper comes over
          const gap = m => Math.min(...awake(b).map(u => distance(f, u.at, m.at)))
          const near = living(b).filter(m => !m.awake).sort((x, y) => gap(x) - gap(y))[0]
          if (near) near.awake = true
        }
        const down = b.quiet >= 3 && b.units.find(u => u.hp <= 0) // nobody has hit anything for a while: a dizzy friend may be lying in the only way through, and gets up again
        if (down) { down.hp = Math.ceil(down.max / 2); shown.push({ kind: 'cast', unit: down.id, good: 'bell', on: [down.id], duration: 800 }) }
        if (CONTENT[b.n - 1]?.feature === 'wind' && b.round % 2 === 0) shown.push(blow(b, b.round % 4 === 2 ? 1 : -1))
      }
      b.round++; b.turn = 0; b.order = []
      const friends = b.units.map((_, i) => i); const foes = living(b).map(m => m.id)
      for (let i = 0; i < Math.max(friends.length, foes.length); i++) {
        if (i < friends.length) b.order.push(['f', friends[i]])
        if (i < foes.length) b.order.push(['m', foes[i]])
      }
    }
    const [side, i] = b.order[b.turn]
    if (side === 'f') {
      const u = b.units[i]
      if (u.hp <= 0) continue
      if (u.id === 'moss') for (const v of b.units) v.shell = false
      Object.assign(b, { phase: 'walk', from: u.at, cursor: u.at, moved: false, target: null, act: null, q: null, pick: 0, picked: false })
      return shown
    }
    const m = b.foes[i]
    if (m.hp > 0 && m.awake) shown.push(...monsterGo(s, m))
  }
  throw Error('A battle never came round to a friend')
}
function monsterGo (s, m) {
  const b = s.battle; const f = fieldOf(b); const k = MONSTERS[m.kind]; const shown = []
  const path = approach(b, 'm', m, k)
  if (path.length > 1) { m.at = path.at(-1); shown.push({ kind: 'walk', side: 'm', id: m.id, path, duration: (path.length - 1) * 190 }) }
  if (CONTENT[b.n - 1]?.feature === 'sleepy') return shown
  const u = awake(b).filter(u => !u.shell && distance(f, u.at, m.at) <= k.reach).sort((x, y) => distance(f, x.at, m.at) - distance(f, y.at, m.at) || x.hp - y.hp)[0]
  if (u) {
    const loss = b.tired ? 1 : Math.max(1, k.bonk - stats(member(s, u.id)).guard); const before = u.hp
    u.hp = Math.max(0, u.hp - loss)
    shown.push({ kind: 'bonk', foe: m.id, unit: u.id, before, loss: before - u.hp, dizzy: u.hp === 0, duration: 1150 })
  }
  return shown
}
function freeNear (b, u) {
  const f = fieldOf(b); const no = new Set([...living(b).map(m => m.at), ...taken(b, 'f', u), ...rocksAt(b)])
  if (!no.has(u.at)) return u.at
  let best = u.at; let gap = Infinity
  for (let p = 0; p < f.w * f.h; p++) if (!no.has(p) && isFinite(cost(f, p, {})) && distance(f, p, u.at) < gap) { best = p; gap = distance(f, p, u.at) }
  return best
}
function blow (b, way) {
  const f = fieldOf(b); const all = [...b.units, ...living(b)].sort((x, y) => (col(f, y.at) - col(f, x.at)) * way); const moves = []
  for (const u of all) {
    const x = col(f, u.at) + way; if (x < 0 || x >= f.w) continue
    const p = cell(f, x, row(f, u.at))
    if ((!TEAM[u.id]?.soar && ('#~x'.includes(ground(f, p)) || b.rocks[p])) || all.some(v => v !== u && v.at === p)) continue
    moves.push({ side: 'used' in u ? 'f' : 'm', id: u.id, from: u.at, to: p }); u.at = p
  }
  return { kind: 'wind', way, moves, duration: 900 }
}

// ---- what a friend can do from where they stand
export const RANGE = { bolt: 3, dart: 3, starburst: 2, comet: 3, chop: 3, dig: 6, rekindle: 3, arrows: 0, boom: 0, heal: 2, shell: 0, gust: 3, blaze: 3, frost: 4, rocks: 3, storm: 5 }
export const ASKS = ['bolt', 'dart', 'starburst', 'comet', 'chop', 'dig', 'arrows', 'boom', 'gust', 'blaze', 'frost', 'rocks', 'storm'] // powers that ask a question
export const TWISTS = ['gust', 'blaze', 'frost', 'rocks', 'storm'] // the phoenix's tornadoes
export const spellReach = (spell, st) => TWISTS.includes(spell) ? RANGE[spell] : st.far || RANGE[spell] || st.reach
// Every square an attack, a special or an item can reach from where a friend stands, for lighting up.
export function rangeOf (s, u, act) {
  if (!act) return []
  const f = fieldOf(s.battle); const st = stats(member(s, u.id))
  const far = act === 'strike' ? st.reach : act.startsWith('use-') ? (act === 'use-bell' ? 0 : 1) : act === 'shell' ? st.wide || 1 : spellReach(act, st)
  return Array.from({ length: f.w * f.h }, (_, p) => p).filter(p => p !== u.at && ground(f, p) !== '#' && distance(f, u.at, p) <= far)
}
export function spellTargets (s, u, spell) {
  const b = s.battle; const f = fieldOf(b); const st = stats(member(s, u.id)); const far = spellReach(spell, st)
  if (spell === 'heal') return b.units.filter(v => v.hp > 0 && v.hp < v.max && distance(f, u.at, v.at) <= 2).map(v => v.id)
  if (spell === 'rekindle') return b.units.filter(v => v.hp <= 0 && distance(f, u.at, v.at) <= far).map(v => v.id)
  if (spell === 'shell') return [u.id]
  if (spell === 'dig') return foesNear(b, u.at, far).filter(m => landing(b, u, m) !== null).map(m => m.id)
  const foes = foesNear(b, u.at, far).filter(m => spell !== 'chop' || landing(b, u, m) !== null).map(m => m.id) // Thimble leaps to his monster
  return spell === 'chop' && !foes.length ? rocksNear(b, u.at).map(p => 'rock' + p) : foes
}
function landing (b, u, m) {
  const f = fieldOf(b); if (distance(f, u.at, m.at) === 1) return u.at
  const no = new Set([...b.units.filter(v => v !== u).map(v => v.at), ...living(b).map(v => v.at), ...rocksAt(b), ...f.snags])
  const spots = beside(f, m.at).filter(p => !no.has(p) && isFinite(cost(f, p, {})))
  return spots.length ? spots.sort((p, q) => distance(f, p, u.at) - distance(f, q, u.at))[0] : null
}
export function strikeTargets (s, u) {
  const b = s.battle; const foes = foesNear(b, u.at, stats(member(s, u.id)).reach).sort((x, y) => bops(s, u, x) - bops(s, u, y)).map(m => m.id) // a good shot before a bop
  return foes.length ? foes : rocksNear(b, u.at).map(p => 'rock' + p)
}
// Can this friend hit somebody from here, by hand or with a special they still have?
export const magicTargets = (s, u) => usesLeft(s, u) ? spellsOf(member(s, u.id)).filter(x => ASKS.includes(x)).flatMap(x => spellTargets(s, u, x)) : []
export const canHit = (s, u) => strikeTargets(s, u).length > 0 || magicTargets(s, u).length > 0
export function aiming (s, u) { // stats, with the reach of the longest attack they have left
  const st = stats(member(s, u.id)); const far = usesLeft(s, u) ? spellsOf(member(s, u.id)).filter(x => ASKS.includes(x) && x !== 'dig').map(x => spellReach(x, st)) : []
  return { ...st, reach: Math.max(st.reach, ...far) }
}
export const goodUsable = (b, name) => name === 'bell' ? b.units.some(u => u.hp <= 0) : name === 'candy' ? !mover(b).candy && foesNear(b, mover(b).at, 99).length > 0 : goodTargets(b, name).length > 0
export function goodTargets (b, name) {
  const u = mover(b); const f = fieldOf(b)
  if (name === 'bell') return b.units.filter(v => v.hp <= 0).map(v => v.id)
  if (name === 'candy') return [u.id]
  return b.units.filter(v => v.hp > 0 && v.hp < v.max && distance(f, u.at, v.at) <= 1).map(v => v.id)
}

// ---- the question
export const solve = ({ a, op, b }) => op === '+' ? a + b : op === '-' ? a - b : op === '/' ? a / b : a * b
export function choices (q, random, level = 0) {
  const value = solve(q); const by = q.op === 'x' ? q.a : 1
  // Above easy, the other answers are the slips people make: a ten forgotten, one row too many, one out.
  const slips = !level ? [-2, -1, 1, 2].map(n => n * by) : q.op === 'x' ? [-q.a, q.a, -q.b, q.b, -10, 10] : q.op === '/' || value < 12 ? [-2, -1, 1, 2] : [-10, 10, -10, 10, -1, 1, -2, 2]
  const offsets = [...new Set(slips)].filter(d => value + d >= 0 + (level > 0))
  const take = () => offsets.splice(Math.floor(random() * offsets.length), 1)[0]
  const tiles = [value + take(), value + take()]
  tiles.splice(Math.floor(random() * 3), 0, value)
  return { ...q, tiles, index: 1, preview: false }
}
export function ask (s, random) {
  const b = s.battle; const u = mover(b); const m = b.foes[b.target]
  const rule = numbers(s); let a = swing(s, u, b.act, m)
  if (rule.roll > 1) a += Math.floor(random() * rule.roll)
  if (m.split) while (a * m.times % m.split) a++ // it always shares out evenly
  const first = m.times ? { a, op: 'x', b: m.times } : m.plus ? { a, op: '+', b: m.plus } : { a, op: '-', b: m.minus }
  const then = m.times && m.split ? { a: a * m.times, op: '/', b: m.split } : m.times && m.minus ? { a: a * m.times, op: '-', b: m.minus } : null
  b.q = { ...choices(first, random, s.level), then, second: false }
  b.phase = 'question'
}
// Points toward the next level. Anyone behind Rowan learns faster.
export function gain (s, id, points) {
  const m = member(s, id); const from = m.lv; const lead = s.team[0]
  const behind = m !== lead && m.path.length * 20 + m.lv < lead.path.length * 20 + lead.lv
  m.xp += Math.round(points * (behind ? 1.6 : 1))
  while (m.xp >= GROW.level && m.lv < GROW.top) { m.xp -= GROW.level; m.lv++ }
  if (m.lv >= GROW.top) m.xp = Math.min(m.xp, GROW.level * 5) // kept for after the promotion
  return m.lv > from ? { id, from, to: m.lv } : null
}
export function hurt (s, id, loss) {
  const b = s.battle; const m = b.foes[id]; const before = m.hp; m.awake = true
  m.hp = Math.max(0, m.hp - loss)
  const out = { id, before, loss: before - m.hp, pop: m.hp === 0, bubble: false }
  if (out.pop && m.bubbles) { m.bubbles--; m.hp = m.max; out.pop = false; out.bubble = true }
  if (out.pop) b.coins += COINS[b.land - 1] * (MONSTERS[m.kind].boss ? 5 : 1)
  return out
}
// A right answer lands. Everyone else in the blast loses exactly as many hearts.
export function land (s, value) {
  const b = s.battle; const f = fieldOf(b); const u = mover(b); const st = stats(member(s, u.id)); const m = b.foes[b.target]; const act = b.act
  const others = living(b).filter(x => x !== m); let more = []; let hop = null
  if (act === 'storm') more = others.filter(x => distance(f, x.at, m.at) <= 3).sort((x, y) => distance(f, x.at, m.at) - distance(f, y.at, m.at) || x.id - y.id).slice(0, 2)
  if (['starburst', 'comet', 'boom', 'blaze', 'rocks'].includes(act)) more = others.filter(x => distance(f, x.at, m.at) === 1)
  if (act === 'arrows' || (act === 'bolt' && st.many > 1)) more = foesNear(b, u.at, spellReach(act, st)).filter(x => x !== m).slice(0, act === 'arrows' ? (st.many || 1) : 2)
  if (act === 'chop') { hop = landing(b, u, m); if (hop !== null) u.at = hop }
  if (act === 'chop' && st.behind) more = others.filter(x => col(f, x.at) - col(f, m.at) === col(f, m.at) - col(f, u.at) && row(f, x.at) - row(f, m.at) === row(f, m.at) - row(f, u.at))
  if (act === 'dig') { hop = landing(b, u, m); if (hop !== null) { u.at = hop; if (st.around) more = others.filter(x => distance(f, x.at, hop) === 1) } }
  const hits = [m, ...more].map(x => hurt(s, x.id, value))
  const soothed = ['dart', 'starburst', 'comet'].includes(act) && st.soothe ? b.units.filter(v => v !== u && v.hp > 0 && distance(f, v.at, u.at) === 1) : []
  for (const v of soothed) v.hp = Math.min(v.max, v.hp + st.soothe)
  if (act !== 'strike') u.used++
  u.candy = false; b.quiet = 0
  const level = gain(s, u.id, hits.reduce((n, h) => n + GROW.hit + (h.pop || h.bubble ? GROW.pop : 0), 0))
  const [duration, strike] = TIMING[act === 'strike' && u.id === 'ember' ? 'flap' : act]
  const shown = [{ kind: 'hit', unit: u.id, act, value, hits, hop, duration, strike }]
  if (level) shown.push({ kind: 'level', ...level, duration: 1500 })
  wake(b)
  return shown
}
// Each attack has its own little show: how long it lasts (ms), and when in it the hit lands.
export const TIMING = { strike: [1450, 0.44], dart: [1900, 0.52], starburst: [2500, 0.6], comet: [2700, 0.58], chop: [2200, 0.5], dig: [2700, 0.58], arrows: [2300, 0.56], boom: [2200, 0.54], bolt: [2100, 0.5], flap: [1700, 0.54], gust: [2200, 0.56], blaze: [2500, 0.56], frost: [2500, 0.56], rocks: [2500, 0.56], storm: [2600, 0.56] }
export function smash (b, p) {
  const u = mover(b); const whole = b.act === 'chop'; b.quiet = 0
  b.rocks[p] -= whole ? 2 : 1; const gone = b.rocks[p] <= 0
  if (gone) delete b.rocks[p]
  if (whole) u.used++
  return { kind: 'rock', unit: u.id, at: p, gone, duration: 620 }
}
export function support (s, spell, targetId) {
  const b = s.battle; const f = fieldOf(b); const u = mover(b); const st = stats(member(s, u.id)); const on = []
  const lift = (v, n) => { on.push(v.id); v.hp = Math.min(v.max, Math.max(0, v.hp) + n) }
  if (spell === 'heal') lift(b.units.find(v => v.id === targetId), 4)
  if (spell === 'rekindle') for (const v of b.units.filter(v => v.hp <= 0 && (st.all ? distance(f, u.at, v.at) <= 3 : v.id === targetId))) { lift(v, 99); v.at = freeNear(b, v) }
  if (spell === 'shell') for (const v of b.units) if (v.hp > 0 && distance(f, u.at, v.at) <= (st.wide || 1)) { v.shell = true; on.push(v.id); if (st.soothe) v.hp = Math.min(v.max, v.hp + 1) }
  u.used++
  const level = gain(s, u.id, GROW.help)
  return [{ kind: 'cast', unit: u.id, spell, on, duration: 900 }, ...(level ? [{ kind: 'level', ...level, duration: 1500 }] : [])]
}
export function useGood (s, name, targetId) {
  const b = s.battle; const u = mover(b); const v = b.units.find(v => v.id === targetId)
  s.bag[name]--
  if (name === 'candy') u.candy = true
  else { if (v.hp <= 0) v.at = freeNear(b, v); v.hp = Math.min(v.max, v.hp + (GOODS[name].heal || 99)) }
  return { kind: 'cast', unit: u.id, good: name, on: [v.id], duration: 800 }
}
