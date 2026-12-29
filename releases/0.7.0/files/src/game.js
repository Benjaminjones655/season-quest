import { CONTENT, STORY, HINTS, GOODS, SNACKS, QUEST, CHESTS, CARRY, GROW, LINES } from './content.js'
import { step as stepTo, trace } from './layout.js'
import { rangeOf, bops, startBattle, fieldOf, lights, stats, member, mover, living, look, spellsOf, spellTargets, strikeTargets, magicTargets, canHit, aiming, usesLeft, TIMING, goodUsable, goodTargets, approach, nextTurn, ask, solve, choices, land as landHit, smash, support, useGood, gain, cancelTarget, wake, ASKS, nextGear, canPromote } from './battle.js'
import { rng } from '../kit/rng.js'
import { repair, standing, parcel, unparcel, join, scenePages, games, openGame, dropGame, SLOTS, NAME, placeOf, wildAt, chestAt, chestIndex, storyAt, folkAt, solid, doorAt, mark, square, spots, carrierAt, shutAt, questItem, canOpen, inBag } from './save.js'
export { newSave, repair, SAVE_VERSION } from './save.js'
export const VERSION = '0.7.0'

const copy = value => JSON.parse(JSON.stringify(value))
export const PACE = 140 // ms to walk one square
const TRAVEL = ['travel1', 'travel2', 'travel3', 'travel4', 'travel5']
// The last battle of each land closes a chapter. After its story the boat sets sail: the kit counts that as its title
// screen, which begins the next chapter, and src/draw.js paints the voyage there. Only the very last chapter shows the title.
const closes = n => n > 0 && CONTENT[n]?.land !== CONTENT[n - 1].land
// The page after a battle, one friend at a time: when the bar starts and stops filling, and when the next friend steps up (ms).
export const TALLY = { from: 350, full: 1450, next: 3800 }
// Two players: how often things are sent, how fast a friend's buttons are played back, and how long a quiet friend is waited for (ms).
export const DUO = { at: 700, send: 350, beat: 140, think: 420, wait: 30000, again: 8000, join: 25000, gone: 5000 }
const FIGHT = ['walk', 'menu', 'spell', 'bag', 'target', 'question']
const KEYS = { u: 'up', d: 'down', l: 'left', r: 'right', a: 'a', b: 'b' }
export const FACES = ['girl', 'boy', 'fisher', 'smith', 'grocer', 'priest', 'grandma', 'elder', 'tinker', 'woodcutter', 'innkeeper', 'posy', 'linnet', 'thimble', 'bristle', 'moss'] // a saved friend's portrait, by their place in the list
const SIDES = ['up', 'left', 'right', 'down']
export const sideOf = (b, menu) => b.picked && (menu[SIDES[b.pick]] || b.pick === 0 || (b.pick === 1 && menu.spells)) ? SIDES[b.pick] : menu.up && !(menu.soft && menu.near) ? 'up' : menu.near ? 'left' : 'down'
export const learned = (old, m) => (m.lv - old.lv) * GROW.level + m.xp - old.xp
// What is heard while an attack plays, as [part of the way through, sound].
const CUES = {
  chop: [[0.08, 'leap'], [0.5, 'quake']], dig: [[0.06, 'rustle'], [0.3, 'rumble'], [0.58, 'quake']], dart: [[0.05, 'charge'], [0.32, 'zip']], starburst: [[0.05, 'charge'], [0.36, 'zip'], [0.48, 'zip']],
  comet: [[0.05, 'charge'], [0.3, 'rumble'], [0.58, 'quake']], arrows: [[0.2, 'zip'], [0.32, 'zip'], [0.44, 'zip']], boom: [[0.14, 'leap'], [0.54, 'quake']], bolt: [[0.1, 'rumble'], [0.48, 'quake']],
  gust: [[0.08, 'wind']], blaze: [[0.08, 'wind'], [0.3, 'charge']], frost: [[0.08, 'wind'], [0.3, 'zip']], rocks: [[0.08, 'wind'], [0.3, 'rumble'], [0.56, 'quake']], storm: [[0.08, 'wind'], [0.3, 'rumble'], [0.54, 'quake']]
}
export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
export const goodsHere = land => Object.keys(GOODS).filter(k => GOODS[k].from <= land)

export function createRules (kit) {
  let g; let steps = [] // steps: the animations still to come, with what each one changes
  let atSea = false // the boat is crossing right now, behind the kit's title screen
  let bed = null; let hush = null // the tune for this screen, and when the narrator will be done
  const now = () => kit.clock.now
  let visit = null // a friend's battle being played here. It lives only in memory: this player's own save is not touched
  let party = null // a battle two are fighting together
  let remote = false; let wrote = false // whose button is being played, and whether it changed anything
  const live = () => visit || kit.save
  const dice = () => party ? party.roll() : kit.random() // together, both Cubbies must roll the same
  const solved = name => { if (!remote) kit.solved(name) }
  const nope = (button, quiet = false) => { if (remote) return; g.nope = now(); kit.emit({ t: 'nope', button }); if (!quiet) kit.sound('nope') }
  // The narrator speaks in place of the music, which comes back when the line is over or skipped.
  const speak = name => { if (name in LINES) { hush = now() + LINES[name] + 100; kit.track(name) } }
  const quiet = () => { if (hush !== null) { hush = null; kit.track(bed) } }
  const tune = (name, line) => { bed = name; hush = null; if (line in LINES) speak(line); else kit.track(name) }
  function store (s, button) {
    wrote = true
    if (visit) { visit = copy(s); if (!s.battle && s.spoils) reward(s.spoils); return true }
    if (kit.commit(save => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, copy(s)) })) return true
    nope(button); return false
  }
  const music = s => s.battle ? (s.battle.n === 12 ? 'boss' : 'battle') : s.scene?.id === 'sail' ? 'title' : s.place === 'town' || s.scene?.id === 'after' ? 'town' : TRAVEL[s.land - 1]

  // Look at the save and show the screen it describes.
  function show (more = {}) {
    if (visit && !visit.battle) { visit = null; party = null; g.bye = null }
    const s = copy(live())
    const old = g.mode
    Object.assign(g, { s, v: s.battle, since: now(), anim: null, guard: 0, heard: null, secret: null, overview: false, walk: null, shop: null, talk: null, team: null, prize: null, bump: null, opening: null, lit: [], pass: [], range: [], targets: [], menu: null }, more)
    g.duo = null; g.row = s.battle?.n && !s.spoils && !visit ? CONTENT[s.battle.n - 1].id : null
    g.ended = closes(s.spoils?.n || 0)
    if (s.spoils) { g.mode = 'spoils'; g.tally = { index: 0, since: now(), rang: false }; tune('town'); if (old !== 'spoils') kit.sound('level'); return }
    if (s.scene) {
      g.mode = 'story'; g.page = scenePages(s)[s.scene.page]; g.guard = 350
      tune(s.scene.id === 'intro' || s.scene.n === 12 ? 'title' : music(s), g.page.line); return
    }
    tune(music(s))
    if (s.battle) { battleView(); return }
    g.mode = g.talk ? 'talk' : g.shop ? g.shop.kind : g.team ? 'team' : g.prize ? 'prize' : 'roam'
  }
  function battleView () {
    const s = g.s; const b = s.battle; const u = mover(b)
    if (party && party.turn?.key !== party.key) party.turn = { key: party.key, since: now() }
    g.duo = party && { who: party.who, me: party.me, late: false, since: party.turn.since }
    g.mode = b.phase; g.guard = 0; g.secret = null; g.targets = []; g.menu = null
    if (b.phase === 'walk') { const l = lights(s); g.lit = l.lit; g.pass = l.pass } else { g.lit = []; g.pass = [] }
    if (b.phase === 'menu') g.menu = menuOf(s, u)
    if (b.phase === 'spell') g.menu = { spells: spellsOf(member(s, u.id)), uses: usesLeft(s, u) }
    if (b.phase === 'bag') g.menu = { goods: SNACKS }
    reach()
    if (b.phase === 'target') g.targets = b.act === 'strike' ? strikeTargets(s, u) : b.act.startsWith('use-') ? goodTargets(b, b.act.slice(4)) : spellTargets(s, u, b.act)
    if (b.phase === 'question') {
      g.secret = { value: solve(b.q) }; g.guard = 500
      if (b.q.tiles.length === 3 && !b.q.preview && !s.asked.includes(b.q.op) && !s.level) speak(sumLine(b.q))
    }
  }
  const sumLine = q => ({ '+': 'plus', '-': 'minus', x: 'times' })[q.op] + q.b
  // The squares the chosen attack or special can hit, lit while choosing it.
  function reach () {
    const s = g.s; const b = s.battle; const u = mover(b); const spells = b && u ? spellsOf(member(s, u.id)) : []
    const side = g.menu && g.mode === 'menu' ? sideOf(b, g.menu) : null
    g.range = rangeOf(s, u, side === 'up' ? 'strike' : side === 'left' ? spells.find(x => spellTargets(s, u, x).length) || spells[0] : g.mode === 'spell' ? spells[b.pick] : g.mode === 'target' ? b.act : null)
  }
  function menuOf (s, u) {
    const b = s.battle; const m = member(s, u.id)
    const spells = spellsOf(m); const uses = usesLeft(s, u)
    return {
      up: strikeTargets(s, u).length > 0, soft: strikeTargets(s, u).every(t => typeof t === 'number' && bops(s, u, b.foes[t])), // only a bop from here: offer the magic first
      left: uses > 0 && spells.some(sp => spellTargets(s, u, sp).length > 0),
      near: magicTargets(s, u).length > 0, spells: spells.length > 0, uses, most: stats(m).uses,
      right: SNACKS.some(k => s.bag[k] > 0 && goodUsable(b, k)),
      down: true, go: !b.moved && !canHit(s, u)
    }
  }
  // Plays what happened, one thing at a time, over the battle as it was. Any press of A hurries it.
  function animate (list, done = show) {
    steps = list.slice()
    const next = () => {
      const a = steps.shift()
      if (!a) { done(); return }
      const cues = (a.kind === 'hit' && CUES[a.act === 'strike' && a.unit === 'ember' ? 'gust' : a.act] || []).slice(); const lands = a.strike || 0.44
      g.anim = { ...a, start: now(), progress: 0 }; g.mode = 'animation'; g.lit = []; g.pass = []; g.range = []; g.secret = null; g.menu = null; g.targets = []
      if (a.kind === 'level') kit.sound('level')
      if (a.kind === 'cast' || a.kind === 'nap' || a.kind === 'smile') kit.sound('heal')
      if (a.kind === 'miss') kit.sound('miss')
      if (a.kind === 'wind') kit.sound('wind')
      kit.scenes.play([{
        dur: a.duration,
        run (p) {
          g.anim.progress = p
          while (cues.length && p >= cues[0][0]) kit.sound(cues.shift()[1])
          if (!g.anim.struck && p >= lands) {
            g.anim.struck = true
            if (a.kind === 'hit') kit.sound('hit')
            if (a.kind === 'bonk') kit.sound('bonk')
            if (a.kind === 'rock') kit.sound('hit')
          }
          if (a.kind === 'hit' && !g.anim.popped && p > lands + 0.18 && a.hits.some(h => h.pop || h.bubble)) { kit.sound('pop'); g.anim.popped = true }
        },
        end () { settle(a); next() }
      }])
    }
    next()
  }
  function settle (a) { // the change each animation leaves behind on the picture
    const v = g.v; if (!v) return
    if (a.kind === 'walk') (a.side === 'f' ? v.units.find(u => u.id === a.id) : v.foes[a.id]).at = a.path.at(-1)
    if (a.kind === 'hit') {
      for (const h of a.hits) { const m = v.foes[h.id]; m.hp = h.bubble ? m.max : h.before - h.loss; if (h.bubble) m.bubbles-- }
      if (a.hop !== null) v.units.find(u => u.id === a.unit).at = a.hop
    }
    if (a.kind === 'bonk') v.units.find(u => u.id === a.unit).hp = a.before - a.loss
    if (a.kind === 'nap') v.units = copy(a.units)
    if (a.kind === 'wind') for (const m of a.moves) (m.side === 'f' ? v.units.find(u => u.id === m.id) : v.foes[m.id]).at = m.to
    if (a.kind === 'rock' && a.gone) delete v.rocks[a.at]
    if (a.kind === 'cast') { const s = g.s.battle; if (s) for (const id of a.on) Object.assign(v.units.find(u => u.id === id), s.units.find(u => u.id === id)) }
  }
  // Save the outcome first, then let it play.
  function play (s, shown, button = 'a', done = show) {
    const before = g.v ? copy(g.v) : null
    if (!store(s, button)) return
    g.s = copy(s); g.v = before
    animate(shown, done)
  }
  function endGo (s, shown, button) {
    const b = s.battle
    if (!living(b).length) { win(s); return play(s, [...shown, { kind: 'cheer', duration: 900 }], button) }
    play(s, [...shown, ...nextTurn(s)], button)
  }
  function win (s) {
    const b = s.battle; const n = b.n; const before = b.start
    for (const m of s.team) gain(s, m.id, (n ? GROW.story : GROW.wild) * GROW.land[b.land - 1])
    s.coins += b.coins
    // Something for the bag: always after a story battle, now and then after the others.
    const snacks = SNACKS.filter(k => GOODS[k].from <= s.land && s.bag[k] < CARRY); const items = {}
    if (snacks.length && (n || dice() < 0.35)) { const k = snacks[Math.floor(dice() * snacks.length)]; s.bag[k]++; items[k] = 1 }
    s.spoils = { n, coins: b.coins, items, team: before }
    if (b.prize && !s.found.includes(b.prize)) { s.found.push(b.prize); s.spoils.quest = b.prize }
    if (n) s.won = Math.max(s.won, n); else { s.cleared.push(mark(s, s.at)); s.wilds++ }
    s.battle = null
    if (!visit) kit.emit({ t: 'done', id: n ? CONTENT[n - 1].id : undefined })
  }

  // ---- before a game: the hero's name, and the player's games
  function front (mode, more = {}) {
    const s = copy(kit.save)
    Object.assign(g, { s, v: null, mode, since: now(), anim: null, guard: 0, heard: null, secret: null, overview: false, walk: null, shop: null, talk: null, team: null, prize: null, lit: [], pass: [], range: [], targets: [], menu: null, row: null, ended: false, pairs: !!kit.multiplayer?.available }, more)
    tune('title')
  }
  const askName = s => front('name', { naming: { text: s.name || '', at: 0 } })
  const askLevel = (slot, from) => front('level', { choice: { slot, from, at: 0 } }) // a new game: how big should the numbers be?
  const list = (at = kit.save.slot, row = 'game') => front('saves', { pick: { at, row, ask: false, yes: false } })
  const fresh = s => !s.begun && s.shelf.every(x => !x)
  function begin () {
    const s = kit.save; const landing = atSea; atSea = false
    if (s.crossing) kit.commit(save => { delete save.crossing })
    if (landing) return show()
    if (s.direct) { kit.commit(save => { delete save.direct }); return show() }
    if (s.name === null) return askName(s)
    if (fresh(s)) return askLevel(0, 'name')
    list()
  }
  function enter (i, level = null) { const s = copy(kit.save); openGame(s, i); if (level !== null) s.level = level; if (store(s, 'a')) { kit.fence(); show() } }

  // ---- presses, by screen
  const PRESS = {
    friends (button) {
      const f = g.friends; const { view } = f
      if (button === 'b') {
        if (['list', 'linked', 'opening', 'broken'].includes(view)) { if (view !== 'linked') hangUp(); return list(kit.save.slot, 'friends') }
        if (view === 'asked') { link.decline(f.id); return roster() }
        if (view === 'type') return roster()
        link.cancel(); return roster()
      }
      if (view === 'broken') return button === 'a' ? friends() : nope(button)
      if (view === 'linked') { // the open door says goodbye
        if (button === 'left' || button === 'right') { if (f.yes === (button === 'right')) return nope(button); f.yes = !f.yes; return }
        if (button !== 'a') return nope(button)
        if (f.yes) { hangUp(); kit.sound('rustle') } return list(kit.save.slot, 'friends')
      }
      if (view === 'asked') {
        if (button === 'left' || button === 'right') { if (f.yes === (button === 'left')) return nope(button); f.yes = !f.yes; return }
        if (button !== 'a') return nope(button)
        if (!f.yes) { link.decline(f.id); return roster() }
        if (!link.accept(f.id)) { roster(); return nope(button) }
        f.view = 'wait'; return
      }
      if (view === 'type') { // six numbers: up and down turn them, A goes on
        if (button === 'left' || button === 'right') { const to = f.digit + (button === 'left' ? -1 : 1); if (to < 0 || to > 5) return nope(button); f.digit = to; return }
        if (button === 'up' || button === 'down') { f.code[f.digit] = (f.code[f.digit] + (button === 'up' ? 1 : 9)) % 10; return }
        if (f.digit < 5) { f.digit++; kit.sound('hop'); return }
        if (!link.join(f.code.join(''))) return nope(button)
        f.id = null; f.view = 'wait'; return
      }
      if (view !== 'list') return nope(button) // waiting: only B, to stop
      const n = f.cards.length + 2; const wide = 6
      const by = { left: -1, right: 1, up: -wide, down: wide }[button]
      if (by) { const to = f.at + by; if (to < 0 || to >= n) return nope(button); f.at = to; const c = f.cards[to]; if (c) link.focus(c.id); return }
      if (f.at === f.cards.length) { Object.assign(f, { view: 'give', code: null }); if (!link.host()) { roster(); nope(button) } return }
      if (f.at > f.cards.length) { if (f.cards.length >= link.limit) return nope(button); Object.assign(f, { view: 'type', code: [0, 0, 0, 0, 0, 0], digit: 0 }); return }
      const c = f.cards[f.at]
      if (c.invited) return askedBy(c)
      if (!link.invite(c.id)) return nope(button)
      f.id = c.id; f.view = 'wait'
    },
    invite (button) { // your friend has found a battle: will you join in?
      const y = g.invite
      if (button === 'left' || button === 'right') { if (y.yes === (button === 'left')) return nope(button); y.yes = !y.yes; return }
      if (button !== 'a' && button !== 'b') return nope(button)
      if (button === 'b' || !y.yes) { g.invite = null; g.mode = 'roam'; g.since = now(); return }
      kit.sound('level'); g.mode = 'joining'; g.since = now(); post({ t: 'join', i: g.pal.fight.i })
    },
    joining (button) { if (button !== 'b') return nope(button); post({ t: 'bye' }); parts = null; g.invite = null; g.mode = 'roam' },
    name (button, s) { // seven letters across; after Z come rub out and done
      const n = g.naming; const cells = LETTERS.length + 2; const rub = LETTERS.length
      const by = { left: -1, right: 1, up: -7, down: 7 }[button]
      if (by) { n.at = (n.at + by + cells) % cells; return }
      if (button === 'b' && !n.text && s.name !== null) return list(s.slot, 'name')
      if (button === 'b' || n.at === rub) { if (!n.text) return nope(button); n.text = n.text.slice(0, -1); return }
      if (n.at < rub) {
        if (n.text.length >= NAME.max) { n.at = rub + 1; return nope(button) }
        n.text += LETTERS[n.at]; kit.sound('hop'); if (n.text.length === NAME.max) n.at = rub + 1; return
      }
      s.name = n.text
      if (!store(s, button)) return
      kit.sound('level')
      if (fresh(s)) askLevel(s.slot, 'name'); else list()
    },
    level (button, s) { // three signs side by side, easy first
      const c = g.choice; const to = c.at + (button === 'left' ? -1 : button === 'right' ? 1 : 0)
      if (button === 'b') return c.from === 'name' ? askName(s) : list(c.slot)
      if (button === 'a') { kit.sound('level'); return enter(c.slot, c.at) }
      if (to === c.at || to < 0 || to > 2) return nope(button)
      c.at = to
    },
    saves (button, s) {
      const p = g.pick; const all = games(s); const by = button === 'left' ? -1 : button === 'right' ? 1 : 0
      if (p.ask) { // really throw it away? the hand starts on keeping it
        if (by) { if (p.yes === (by > 0)) return nope(button); p.yes = by > 0; return }
        if (button === 'b' || (button === 'a' && !p.yes)) { p.ask = false; p.row = 'game'; return }
        if (button !== 'a') return nope(button)
        dropGame(s, p.at); if (!store(s, button)) return
        kit.sound('rustle'); return list(p.at)
      }
      if (by) {
        if (p.row === 'friends') { if (by > 0) return nope(button); p.row = 'name'; return }
        if (p.row === 'name') { if (by < 0 || !kit.multiplayer?.available) return nope(button); p.row = 'friends'; return }
        p.at = (p.at + by + SLOTS) % SLOTS; if (!all[p.at]) p.row = 'game'; return
      }
      const rows = ['name', 'game', ...(all[p.at] ? ['bin'] : [])]; const to = Math.max(0, rows.indexOf(p.row)) + (button === 'up' ? -1 : button === 'down' ? 1 : 0)
      if (button === 'up' || button === 'down') { if (!rows[to]) return nope(button); p.row = rows[to]; return }
      if (button !== 'a') return p.row === 'game' ? nope(button) : void (p.row = 'game')
      if (p.row === 'friends') return friends()
      if (p.row === 'name') return askName(s)
      if (p.row === 'bin') { p.ask = true; p.yes = false; return }
      if (all[p.at]) enter(p.at); else askLevel(p.at, 'saves')
    },
    story (button, s) {
      if (button !== 'a') return nope(button)
      if (g.guard > 0) return nope(button, true)
      const last = ++s.scene.page >= scenePages(s).length
      if (last) {
        const { id, n } = s.scene; s.scene = null
        if (id === 'intro') s.scene = { id: 'before', n: 1, page: 0 }
        else if (id === 'before') { join(s, n); startBattle(s, n, kit.random) }
        else if (id === 'after' && closes(n) && n < CONTENT.length) {
          const to = CONTENT[n - 1].land + 1
          Object.assign(s, { land: to, place: 'world', at: square(to, 'S'), face: 'right', sailed: Math.max(s.sailed, to - 1), crossing: to - 1, scene: { id: 'sail', n: to - 1, first: true, page: 1 } })
          solved('page')
          if (g.pal) { delete s.crossing; s.scene.page = 0; if (store(s, button)) { kit.fence(); show() } return } // the title screen would hang up on the friend, so the voyage is a page instead
          if (store(s, button)) { atSea = true; kit.title() } return
        } else if (id === 'after' && n === CONTENT.length) { solved('page'); if (store(s, button)) kit.title(); return }
      }
      solved('page')
      if (store(s, button)) show()
    },
    spoils (button, s) {
      const last = s.spoils.team.length - 1; const to = g.tally.index + (button === 'left' ? -1 : 1)
      const turn = i => { g.tally = { index: i, since: now(), rang: false } }
      if (button === 'left' || button === 'right') return to < 0 || to > last ? nope(button) : turn(to)
      if (button !== 'a' && button !== 'b') return nope(button) // B goes straight on
      if (button === 'a' && now() - g.tally.since < TALLY.full) { g.tally.since = now() - TALLY.full; return }
      if (button === 'a' && to <= last) return turn(to)
      const n = s.spoils.n; s.spoils = null
      if (n && STORY.after[n]) s.scene = { id: 'after', n, page: 0 }
      if (n === 1) { join(s, 2); s.at = square(1, 'S') }
      if (store(s, button)) show()
    },
    roam (button, s) {
      if (g.walk) { g.walk.next = button; return } // finish the step first; arrive() answers it
      if (button === 'b') return openBag('team')
      if (button === 'a') {
        const p = stepTo(placeOf(s), s.at, s.face)
        if (g.pal?.fight && near(s) && p === g.pal.at) return invite() // changed your mind? the friend can be asked
        if (p !== null && touch(s, p)) return
        kit.sound('hop'); g.hop = now(); g.wave = true; return
      }
      stride(button)
    },
    // The travelling bag. Up top the friends, below what is carried; some things then ask who they are for.
    team (button, s) {
      const y = g.team; const things = inBag(s); const n = y.row === 'bag' ? things.length : s.team.length
      const side = button === 'left' ? -1 : button === 'right' ? 1 : 0
      if (side) {
        if (n < 2) return nope(button)
        if (y.row === 'bag') y.pick = (y.pick + side + n) % n; else y.index = (y.index + side + n) % n
        return
      }
      if (button === 'b') { if (y.row === 'who') { y.row = 'bag'; return } g.team = null; g.mode = 'roam'; return }
      if (button === 'up') { if (y.row === 'team') return nope(button); y.row = y.row === 'who' ? 'bag' : 'team'; return }
      if (y.row === 'team') { if (!things.length) return nope(button); y.row = 'bag'; y.pick = Math.min(y.pick, things.length - 1); return }
      if (button !== 'a') return nope(button)
      const name = things[y.pick]
      if (y.row === 'bag') {
        if (name.startsWith('q-')) return canOpen(s) ? open(s) : nope(button)
        if (GOODS[name].wake) return nope(button) // the bell is for battles
        y.row = 'who'; return
      }
      const m = s.team[y.index]; const good = GOODS[name]
      if (good.grow) { if (m.berries >= 20) return nope(button); m.berries++ } else if (good.worn) {
        if (m.worn === name) return nope(button)
        if (m.worn) s.bag[m.worn] = Math.min(CARRY, s.bag[m.worn] + 1)
        m.worn = name
      } else { if (m.treat) return nope(button); m.treat = name }
      s.bag[name]--
      if (!store(s, button)) return
      kit.sound('heal'); g.s = copy(s); const left = inBag(s)
      Object.assign(y, { row: left.length ? 'bag' : 'team', pick: Math.max(0, Math.min(y.pick, left.length - 1)), joy: now(), gave: name })
    },
    talk (button) { if (button === 'a' || button === 'b') { g.talk = null; g.mode = 'roam' } else nope(button) },
    prize (button) { if (button === 'a' || button === 'b') { g.prize = null; g.mode = 'roam' } else nope(button) },
    weapons (button, s) {
      const shop = g.shop
      if (move(button, shop, s.team.length)) return
      if (button === 'b') return leaveShop()
      if (button !== 'a') return nope(button)
      const m = s.team[shop.index]; const deal = nextGear(s, m)
      if (!deal || s.coins < deal.price) return nope(button)
      s.coins -= deal.price; m.weapon = deal.tier
      bought(s, button, m.id)
    },
    goods (button, s) {
      const shop = g.shop; const list = goodsHere(s.land)
      if (shop.wear) { // who puts it on?
        if (move(button, shop, s.team.length, 'who')) return
        if (button === 'b') { shop.wear = null; return }
        if (button !== 'a') return nope(button)
        const m = s.team[shop.who]
        if (m.worn === shop.wear) return nope(button)
        s.coins -= GOODS[shop.wear].price; if (m.worn) s.bag[m.worn] = Math.min(CARRY, s.bag[m.worn] + 1)
        m.worn = shop.wear; const id = m.id; shop.wear = null
        return bought(s, button, id)
      }
      if (move(button, shop, list.length)) return
      if (button === 'b') return leaveShop()
      if (button !== 'a') return nope(button)
      const name = list[shop.index]; const good = GOODS[name]
      if (s.coins < good.price || (!good.worn && s.bag[name] >= CARRY)) return nope(button)
      if (good.worn) { shop.wear = name; shop.who = 0; return }
      s.coins -= good.price; s.bag[name]++
      bought(s, button, null)
    },
    shrine (button, s) {
      const shop = g.shop; const m = s.team[shop.index]
      if (shop.choosing) {
        if (button === 'left' || button === 'right') { const n = button === 'left' ? 0 : 1; if (n === shop.choice) return nope(button); shop.choice = n; return }
        if (button === 'b') { shop.choosing = false; return }
        if (button !== 'a') return nope(button)
        m.path.push(shop.choice); m.lv = 1
        while (m.xp >= GROW.level && m.lv < GROW.top) { m.xp -= GROW.level; m.lv++ }
        if (!store(s, button)) return
        g.s = copy(s); Object.assign(shop, { choosing: false, joy: now(), who: m.id }); kit.sound('level'); return
      }
      if (move(button, shop, s.team.length)) return
      if (button === 'b') return leaveShop()
      if (button !== 'a' || !canPromote(m)) return nope(button)
      Object.assign(shop, { choosing: true, choice: 0 })
    },
    // ---- battle
    walk (button, s) {
      const b = s.battle; const f = fieldOf(b); const u = mover(b)
      if (button === 'a') {
        if (!g.lit.includes(b.cursor)) { // a friend is standing there: say no, and bring the hand home so A works next time
          b.cursor = u.at; if (store(s, button)) { show(); nope(button) } return
        }
        solved('walk')
        const path = trace(lights(s).prev, b.cursor)
        b.phase = 'menu'
        if (path.length > 1) { u.at = b.cursor; b.moved = true; wake(b); return play(s, [{ kind: 'walk', side: 'f', id: u.id, path, duration: (path.length - 1) * 150 }]) }
      } else if (button === 'b') {
        if (b.cursor === u.at) { g.overview = true; return }
        b.cursor = u.at
      } else {
        const p = stepTo(f, b.cursor, button)
        if (p === null || !g.pass.includes(p)) return nope(button, true)
        b.cursor = p
      }
      if (store(s, button)) show()
    },
    menu (button, s) {
      const b = s.battle; const u = mover(b); const menu = g.menu
      const order = SIDES; const now_ = sideOf(b, menu)
      if (order.includes(button)) {
        // Attack and special can always be looked at, to see how far they reach.
        if (!(menu[button] || button === 'up' || (button === 'left' && menu.spells)) || button === now_) return nope(button, button === now_)
        b.pick = order.indexOf(button); b.picked = true
        if (store(s, button)) { g.s = s; reach() }
        return
      }
      b.picked = false
      if (button === 'a' && !menu[now_]) { if (store(s, button)) show(); return nope(button) } // nobody to hit from here
      if (button === 'b') { // take the walk back
        u.at = b.from; b.moved = false; b.phase = 'walk'; b.cursor = u.at
        if (store(s, button)) show()
        return
      }
      solved('menu')
      if (now_ === 'up') return aim(s, 'strike')
      if (now_ === 'left') {
        const spells = spellsOf(member(s, u.id))
        if (spells.length > 1) { b.phase = 'spell'; b.pick = Math.max(0, spells.findIndex(x => spellTargets(s, u, x).length)); if (store(s, button)) show(); return }
        return aim(s, spells[0])
      }
      if (now_ === 'right') { b.phase = 'bag'; b.pick = Math.max(0, SNACKS.findIndex(k => s.bag[k] > 0 && goodUsable(b, k))); if (store(s, button)) show(); return }
      if (menu.go) { // walk toward the nearest monster without being told how
        const path = approach(b, 'f', u, aiming(s, u))
        if (path.length > 1) {
          u.at = path.at(-1); b.moved = true; b.phase = 'menu'; wake(b)
          const walk = { kind: 'walk', side: 'f', id: u.id, path, duration: (path.length - 1) * 150 }
          return canHit(s, u) ? play(s, [walk]) : endGo(s, [walk], button)
        }
      }
      endGo(s, [{ kind: 'rest', unit: u.id, duration: 260 }], button)
    },
    spell (button, s) {
      const b = s.battle; const u = mover(b); const list = g.menu.spells
      if (moveIn(button, b, list.length)) { if (store(s, button)) { g.s = s; reach() } return }
      if (button === 'b') { b.phase = 'menu'; b.pick = 0; if (store(s, button)) show(); return }
      if (button !== 'a' || !usesLeft(s, u) || !spellTargets(s, u, list[b.pick]).length) return nope(button)
      aim(s, list[b.pick])
    },
    bag (button, s) {
      const b = s.battle; const list = g.menu.goods; const name = list[b.pick]
      if (moveIn(button, b, list.length)) { if (store(s, button)) g.s = s; return }
      if (button === 'b') { b.phase = 'menu'; b.pick = 0; if (store(s, button)) show(); return }
      if (button !== 'a' || !s.bag[name] || !goodUsable(b, name)) return nope(button)
      if (name === 'candy') { const shown = useGood(s, name, mover(b).id); b.phase = 'menu'; b.pick = 0; return play(s, [shown]) }
      aim(s, 'use-' + name)
    },
    target (button, s) {
      const b = s.battle; const list = g.targets; const i = list.indexOf(b.target)
      const by = button === 'left' || button === 'up' ? -1 : button === 'right' || button === 'down' ? 1 : 0
      if (by) {
        if (list.length < 2) return nope(button)
        b.target = list[(i + by + list.length) % list.length]
        if (store(s, button)) { g.s = s; g.v = s.battle }
        return
      }
      if (button === 'b') { cancelTarget(b); b.phase = 'menu'; b.pick = 0; if (store(s, button)) show(); return }
      solved('target'); act(s)
    },
    question (button, s) {
      const b = s.battle; const q = b.q
      if (button === 'a') return g.guard > 1e-6 ? nope(button, true) : answer(s)
      if (button === 'b' && q.tiles.length === 3 && !q.second) { cancelTarget(b); b.phase = 'menu'; b.pick = 0; if (store(s, button)) show(); return }
      if (button === 'up') { // hear it again, with dots to count
        if (s.level) { if (g.heard) return nope(button, true); kit.sound('hop'); g.heard = now(); return } // bigger numbers are not read out, only shown
        if (hush !== null || !(sumLine(q) in LINES)) return nope(button, true); speak(sumLine(q)); g.heard = now(); return
      }
      const by = button === 'left' ? -1 : button === 'right' ? 1 : 0
      if (!by || q.tiles[q.index + by] === undefined) return nope(button)
      q.index += by; q.preview = true
      if (store(s, button)) { g.s = s; g.v = s.battle }
    }
  }
  const moveIn = (button, b, n) => { const by = button === 'left' ? -1 : button === 'right' ? 1 : 0; if (!by || n < 2) return false; b.pick = (b.pick + by + n) % n; return true }
  function move (button, shop, n, key = 'index') {
    const by = button === 'left' ? -1 : button === 'right' ? 1 : 0
    if (!by || n < 2) return false
    shop[key] = (shop[key] + by + n) % n; shop.joy = null; return true
  }
  function bought (s, button, id) {
    if (!store(s, button)) return
    solved('shop'); g.s = copy(s); g.shop.joy = now(); g.shop.who2 = id; kit.sound('coin')
  }
  function leaveShop () { g.shop = null; g.mode = 'roam'; g.since = now() }
  function aim (s, what) {
    const b = s.battle; const u = mover(b); b.act = what
    const list = what === 'strike' ? strikeTargets(s, u) : what.startsWith('use-') ? goodTargets(b, what.slice(4)) : spellTargets(s, u, what)
    b.target = list[0]; b.pick = 0
    if (what === 'shell') return act(s) // everything else asks who, even when there is only one
    b.phase = 'target'
    if (store(s, 'a')) show()
  }
  function act (s) {
    const b = s.battle
    if (typeof b.target === 'string' && b.target.startsWith('rock')) return endGo(s, [smash(b, Number(b.target.slice(4)))], 'a')
    if (b.act === 'strike' || ASKS.includes(b.act)) { ask(s, dice); if (store(s, 'a')) show(); return }
    if (b.act.startsWith('use-')) return endGo(s, [useGood(s, b.act.slice(4), b.target)], 'a')
    endGo(s, support(s, b.act, b.target), 'a')
  }
  function answer (s) {
    const b = s.battle; const q = b.q; const value = q.tiles[q.index]; const want = g.secret.value; const ok = value === want
    if (!remote) kit.record('attempt', { item: q.a + q.op + q.b, target: want, answer: value, ok })
    if (ok) {
      solved('answer')
      if (!s.asked.includes(q.op)) s.asked.push(q.op)
      if (q.then) { b.q = { ...choices(q.then, dice, s.level), then: null, second: true }; return play(s, [{ kind: 'smile', value, duration: 620 }]) }
      const shown = landHit(s, value)
      return endGo(s, shown, 'a')
    }
    const last = q.tiles.length === 2 && !b.tired // a tired team may keep trying
    if (q.tiles.length > 2) { q.tiles.splice(q.index, 1); q.index = Math.min(q.index, q.tiles.length - 1); q.preview = false } else if (!last) q.index = 1 - q.index // the hand hops to the tile not yet tried
    if (last) { mover(b).candy = false; b.quiet = 0; return endGo(s, [{ kind: 'miss', last, value, duration: 900 }], 'a') }
    play(s, [{ kind: 'miss', last, value, duration: 700 }])
  }

  // ---- walking about
  function openBag (row, pick = 0) { g.team = { index: 0, row, pick, joy: null }; g.mode = 'team'; g.since = now() }
  function open (s) { // the key turns, the hammer falls: the road is open for good
    s.opened.push(s.land)
    if (!store(s, 'a')) return
    kit.fence(); show({ opening: { land: s.land, start: now() } }); kit.sound('quake'); kit.sound('level')
  }
  function sail (s, dir, by) { // to the next land, or back. The save is across already; the voyage is the picture of it
    const n = by > 0 ? s.land : s.land - 1; const first = by > 0 && s.sailed < n
    s.land += by; s.at = square(s.land, by > 0 ? 'S' : 'X'); s.sailed = Math.max(s.sailed, n)
    s.scene = { id: 'sail', n, page: 0, ...(first ? { first } : {}), ...(by < 0 ? { back: true } : {}) }
    if (store(s, dir)) { kit.fence(); show() }
  }
  function touch (s, p) { // things that are used by walking into them or pressing A
    if (chestAt(s, p)) {
      const gift = CHESTS[s.land - 1][chestIndex(s, p)] || { coins: 10 }
      s.chests.push(mark(s, p))
      if (gift.coins) s.coins += gift.coins
      if (gift.good) s.bag[gift.good] = Math.min(CARRY, s.bag[gift.good] + gift.n)
      if (gift.berry) s.bag.berry = Math.min(CARRY, s.bag.berry + gift.berry)
      if (!store(s, 'a')) return true
      show({ prize: gift }); g.mode = 'prize'; kit.sound('level'); speak('treasure'); return true
    }
    if (shutAt(s, p)) {
      if (questItem(s)?.land === s.land) { openBag('bag'); return true }
      const strong = s.land === 2 // the dwarf has a go at the boulder first
      g.bump = { at: p, start: now(), strong }; g.talk = { who: strong ? 'thimble' : 'posy', shows: null, lost: s.land }; g.mode = 'talk'; g.since = now(); kit.sound(strong ? 'hit' : 'bonk'); speak(strong ? 'rock' : 'need'); return true
    }
    const folk = folkAt(s, p)
    if (folk) { g.talk = { who: folk[0], shows: folk[2] }; g.mode = 'talk'; g.since = now(); speak(folk[1]); return true }
    return false
  }
  function stride (button) {
    const s = g.s; const p = stepTo(placeOf(s), s.at, button); s.face = button
    if (solid(s, p)) { if (p === null || !touch(copy(s), p)) nope(button, true); return }
    g.walk = { from: s.at, to: p, start: now(), dir: button }
  }
  function arrive () {
    const { to, dir, next } = g.walk; const s = copy(g.s); s.at = to; s.face = dir; g.s = s; g.walk = null; g.feet = !g.feet
    const door = doorAt(s, to); const wild = wildAt(s, to); const n = storyAt(s, to)
    if (n) { s.scene = { id: 'before', n, page: 0 }; if (store(s, dir)) { kit.fence(); show() } return }
    if (wild || carrierAt(s, to)) {
      startBattle(s, 0, kit.random, wild ? 0 : s.land)
      if (store(s, dir)) { kit.sound('rustle'); kit.fence(); show() }
      return
    }
    if (door === 'town') { s.place = 'town'; s.at = spots(placeOf(s), 'E')[0]; s.face = 'up'; s.cleared = s.cleared.filter(k => !k.startsWith(s.land + ':')); if (store(s, dir)) { kit.fence(); show() } return }
    if (door === 'gate') { s.place = 'world'; s.at = square(s.land, 'T'); s.face = 'down'; if (store(s, dir)) { kit.fence(); show() } return }
    if (door === 'onward' && s.land < 5) return sail(s, dir, 1)
    if (door === 'back' && s.land > 1) return sail(s, dir, -1)
    if (['weapons', 'goods', 'shrine'].includes(door)) {
      if (!store(s, dir)) return
      kit.fence(); show({ shop: { kind: door, index: door === 'shrine' ? Math.max(0, s.team.findIndex(canPromote)) : door === 'weapons' ? Math.max(0, s.team.findIndex(m => nextGear(s, m))) : 0, joy: null } })
      speak({ weapons: 'smith', goods: 'grocer', shrine: s.team.some(canPromote) ? 'promote' : '' }[door]); return
    }
    if ((next === 'a' || next === 'b') && store(g.s, dir)) PRESS.roam(next, copy(g.s))
    const on = next && next !== 'a' && next !== 'b' ? next : kit.down(dir) ? dir : null
    if (on && g.mode === 'roam') stride(on)
    const strode = !!g.walk || g.mode !== 'roam'
    if (!strode) store(g.s, dir)
    return true
  }

  // ---- two players together
  // Both Cubbies play the same battle by the same rules, and only the buttons of whoever has the turn are sent across.
  // The Cubby whose battle it is has the last word: if the two ever differ, it sends the whole battle again.
  let link = null; let dialled = false; let asking = 0 // the open line to the other Cubby
  let out = []; let mail = []; let parts = null // messages to send and to read, and a battle arriving in pieces
  let fights = 0; let era = 0; let told = ''; let sent = 0; let trail = []; let tried = 0
  const near = s => g.pal && g.pal.land === s.land && g.pal.place === s.place
  const post = m => { if (out.length < 200) out.push(m) }
  function hangUp () {
    asking++; link = null; visit = null; party = null; parts = null; out = []; mail = []; told = ''; trail = []
    if (dialled) { dialled = false; kit.multiplayer?.close() }
    if (g) Object.assign(g, { pal: null, duo: null, bye: null, invite: null, come: false, fighting: false })
  }
  function friends () {
    front('friends', { friends: { view: g.pal ? 'linked' : 'opening', cards: [], at: 0, id: null, code: null, digit: 0, yes: false, slow: now() } })
    if (g.pal) return
    const mine = ++asking; const f = g.friends; const here = () => mine === asking
    const fail = () => { if (here()) { hangUp(); if (g.mode === 'friends') g.friends.view = 'broken' } }
    link = null; dialled = true; let coming; try { coming = kit.multiplayer.open() } catch (_) { return fail() }
    Promise.resolve(coming).then(lobby => {
      if (!here()) return
      link = lobby; if (f.view === 'opening') f.view = 'list'
      const on = (name, fn) => lobby.on(name, v => { if (here()) fn(v) })
      on('friends', cards => { f.cards = cards.map(c => ({ id: c.id, slot: c.slot, online: !!c.online, invited: !!c.invited })); f.at = Math.min(f.at, f.cards.length + 1); if (f.view === 'asked' && !f.cards.some(c => c.id === f.id && c.invited)) roster() })
      on('code', v => { if (f.view === 'give') f.code = [...String(v.code)].map(Number) })
      on('invite', c => { if (g.mode === 'friends' && (f.view === 'list' || f.view === 'type')) askedBy(c) })
      on('message', m => { if (mail.length < 400) mail.push(m) })
      on('connected', ({ friend, asHost }) => {
        g.pal = { slot: friend.slot, me: asHost ? 0 : 1, on: true, same: null, land: 0, place: 'world', at: 0, face: 'down', look: 0, busy: false, walk: null, path: [], fight: null, no: 0 }
        told = ''; post({ t: 'hi', v: VERSION }); kit.sound('level')
        if (g.mode === 'friends') list(kit.save.slot, 'game')
      })
      on('status', v => { if (g.pal) g.pal.on = v === 'online' })
      on('declined', () => { if (g.mode === 'friends') kit.sound('nope') })
      on('ended', () => { if (g.pal) return lost(); if (g.mode === 'friends' && !['asked', 'type'].includes(f.view)) { roster(); g.nope = now(); kit.sound('nope') } })
    }).catch(fail)
  }
  const roster = () => { if (g.friends) Object.assign(g.friends, { view: 'list', id: null, code: null, yes: false }) }
  const askedBy = c => { Object.assign(g.friends, { view: 'asked', id: c.id, yes: true }); kit.sound('hop') }
  function lost () { // the friend has gone. Whoever's battle it is carries on alone; a visitor goes back to their own road
    const was = !!visit; const together = !!party; const waiting = g.mode === 'invite' || g.mode === 'joining'
    hangUp(); g.parted = now()
    if (was) { kit.scenes.clear(); steps = []; kit.fence(); show() } else if (together) alone(); else if (waiting) g.mode = 'roam'
  }
  function alone () { party = null; if (g.duo) g.duo = null }
  function home () { // back from a friend's battle
    if (!visit) return
    visit = null; party = null; g.bye = null; kit.scenes.clear(); steps = []; kit.fence(); show()
  }
  function invite () { if (g.s) store(g.s, 'a'); g.invite = { yes: true, i: g.pal.fight.i }; g.pal.no = g.pal.fight.i; g.mode = 'invite'; g.since = now(); kit.sound('level') }
  // The helper's share, in their own game: the coins, and experience for their own team, as from a battle on their own road.
  function reward (won) {
    kit.commit(save => {
      const team = save.team.map(m => ({ id: m.id, lv: m.lv, xp: m.xp })); const land = CONTENT[Math.min(save.won, CONTENT.length - 1)].land
      for (const m of save.team) gain(save, m.id, (won.n ? GROW.story : GROW.wild) * GROW.land[land - 1])
      save.coins += won.coins; save.spoils = { n: 0, coins: won.coins, items: {}, team }
    })
  }
  const place = b => b ? b.round + ':' + b.turn : ''
  function together (who, seed, n) { return { me: g.pal.me, who, seed, era: n, count: 0, key: place(live().battle), log: '', since: now(), queue: [], beat: 0, heard: now(), wait: DUO.wait, roll: rng(seed) } }
  function share (who) { // send the battle across, as it would come back from the save
    const s = repair(copy(kit.save)); if (!s.battle || !store(s, 'a')) return
    const seed = Math.floor(kit.random() * 1e9); const wait = party?.wait
    out = out.filter(m => m.t !== 'p' && m.t !== 's'); era++
    party = together(who, seed, era); if (wait) party.wait = wait
    const list = parcel(kit.save); const h = standing(kit.save)
    list.forEach((d, i) => post({ t: 's', e: era, i, n: list.length, w: who, r: seed, h, d }))
    show()
  }
  function shared (button) { // one button of a battle played together; true if it changed the battle
    party.roll = rng(party.seed + party.count * 7919); wrote = false
    PRESS[g.mode](button, copy(g.s))
    if (!wrote || !party) return false
    party.count++; const b = live().battle; const key = place(b)
    if (key !== party.key) { party.key = key; if (b) party.who = 1 - party.who; party.heard = now() }
    return true
  }
  function flush () { // what this player pressed, and how the battle stands after it
    if (!party?.log) return
    post({ t: 'p', e: party.era, i: party.count - party.log.length, k: party.log, h: standing(live()) }); party.log = ''; party.since = now()
  }
  function byeBye (button) { // a visitor asked to leave: really?
    if (button === 'left' || button === 'right') { if (g.bye.yes === (button === 'right')) return nope(button); g.bye.yes = !g.bye.yes; return }
    if (button !== 'a' && button !== 'b') return nope(button)
    const go = button === 'a' && g.bye.yes; g.bye = null; if (go) { post({ t: 'bye' }); home() }
  }
  function mine (button) { // a press here, in a battle played together
    if (party.who !== party.me) {
      if (button === 'b' && visit) { g.bye = { yes: false }; return }
      if (button !== 'a' || visit || !g.duo?.late) return nope(button)
      if (!g.pal.on) { out = out.filter(m => m.t !== 'p' && m.t !== 's'); post({ t: 'solo' }); alone(); return show() } // the line is down: carry on alone
      party.wait = DUO.again; kit.sound('hop'); return share(party.me)
    }
    if (g.mode !== 'question' || (button === 'a' && g.guard <= 0)) quiet()
    const who = party.who
    if (shared(button) && party) { if (!party.log) party.since = now(); party.log += button[0]; if (party.who !== who || !live().battle || party.log.length > 60) flush() }
  }
  const whole = (n, low, high) => Number.isSafeInteger(n) && n >= low && n <= high
  function read (m) { // anything that does not make sense is left alone
    const pal = g.pal; if (!pal || !m || typeof m !== 'object') return
    if (m.t === 'hi') { pal.same = m.v === VERSION; return }
    if (m.t === 'at') {
      if (!whole(m.l, 1, 5) || !['world', 'town'].includes(m.w)) return
      const f = placeOf({ place: m.w, land: m.l }); const ok = p => whole(p, 0, f.w * f.h - 1)
      if (!ok(m.p) || !SIDES.includes(m.f) || !Array.isArray(m.d) || m.d.length > 30 || !m.d.every(ok)) return
      const here = pal.land === m.l && pal.place === m.w; pal.look = whole(m.k, 0, 4) ? m.k : 0; pal.busy = m.b === 1; pal.last = m.f
      const path = here ? m.d : []; let from = pal.path.at(-1) ?? pal.walk?.to ?? pal.at
      Object.assign(pal, { land: m.l, place: m.w })
      for (const p of path) if (Math.abs(p % f.w - from % f.w) + Math.abs(Math.floor(p / f.w) - Math.floor(from / f.w)) === 1) { pal.path.push(p); from = p }
      if (from !== m.p || !here) Object.assign(pal, { path: [], walk: null, at: m.p })
      if (!pal.walk && !pal.path.length) pal.face = m.f
      return
    }
    if (m.t === 'fight') { if (pal.same && whole(m.i, 1, 1e9) && whole(m.l, 1, 5)) pal.fight = { i: m.i, land: m.l }; return }
    if (m.t === 'over') { if (pal.fight?.i === m.i) pal.fight = null; if (party && visit) party.queue.push({ over: true }); else if (g.mode === 'joining' || g.mode === 'invite') { parts = null; g.invite = null; g.mode = 'roam'; kit.sound('nope') } return }
    if (m.t === 'join') { if (!pal.same || !whole(m.i, 1, 1e9)) return; if (kit.save.battle && !visit && m.i === fights) g.come = true; else post({ t: 'over', i: m.i }); return }
    if (m.t === 'bye') { g.come = false; if (party && !visit) alone(); return }
    if (m.t === 'solo') { pal.no = 0; if (visit) home(); return }
    if (m.t === 'lost') { if (party && !visit && m.e === party.era) g.come = true; return }
    if (m.t === 's') {
      if (!visit && g.mode !== 'joining') return
      if (!whole(m.e, 1, 1e9) || !whole(m.n, 1, 40) || !whole(m.i, 0, m.n - 1) || typeof m.d !== 'string' || !whole(m.w, 0, 1) || !whole(m.r, 0, 1e9)) return
      if (parts?.e !== m.e) parts = { e: m.e, list: [] }
      parts.list[m.i] = m.d
      if (parts.list.filter(d => d !== undefined).length < m.n) return
      const s = unparcel(parts.list, m.h); parts = null
      if (!s) { post({ t: 'bye' }); if (visit) home(); else { g.mode = 'roam'; g.invite = null; kit.sound('nope') } return }
      const go = { s, w: m.w, r: m.r, e: m.e }
      if (visit && party) { party.queue = [go]; party.next = m.e } else arriveAt(go)
      return
    }
    if (m.t === 'p' && party && m.e === (party.next ?? party.era) && typeof m.k === 'string' && /^[udlrab]{1,80}$/.test(m.k)) party.queue.push({ k: m.k, i: m.i, h: m.h })
  }
  function arriveAt ({ s, w, r, e }) { visit = s; g.invite = null; party = together(w, r, e); kit.scenes.clear(); steps = []; kit.fence(); show() }
  const differ = () => { party.queue = []; if (visit) post({ t: 'lost', e: party.era }); else g.come = true }
  function duo (t) {
    const f = g.friends; if (f?.view === 'opening' && t - f.slow > 15000) { hangUp(); f.view = 'broken' }
    if (g.parted && t - g.parted > DUO.gone) g.parted = null
    if (!g.pal || !link) return
    while (mail.length && g.pal) read(mail.shift())
    const pal = g.pal; if (!pal) return
    // the friend's hero, walking here as they walked there
    if (pal.walk && t - pal.walk.start >= pal.walk.ms) { pal.at = pal.walk.to; pal.walk = null }
    if (!pal.walk && pal.path.length) { const to = pal.path.shift(); const by = to - pal.at; pal.face = by === 1 ? 'right' : by === -1 ? 'left' : by < 0 ? 'up' : 'down'; pal.walk = { from: pal.at, to, start: t, ms: pal.path.length > 6 ? PACE / 2 : PACE } }
    if (!pal.walk && !pal.path.length && pal.last) { pal.face = pal.last; pal.last = null }
    // this hero, for the friend
    const s = kit.save; const own = g.s && !visit ? g.s : s; const hero = member(s, 'rowan'); const at = !['saves', 'name', 'level', 'friends'].includes(g.mode)
    if (at && trail.at(-1) !== own.at) { trail.push(own.at); if (trail.length > 30) trail.shift() }
    const what = at ? [own.land, own.place, own.at, own.face, look(hero), s.battle || visit ? 1 : 0].join() : told
    if (what !== told && t - sent >= DUO.at && !out.length && link.send({ t: 'at', l: own.land, w: own.place, p: own.at, f: own.face, k: look(hero), b: s.battle || visit ? 1 : 0, d: trail })) { told = what; sent = t; trail = [own.at] }
    // a battle begins or ends
    const on = !!s.battle && at
    if (on !== !!g.fighting && pal.same !== null) { g.fighting = on; if (on) post({ t: 'fight', i: ++fights, l: s.battle.land }); else { flush(); post({ t: 'over', i: fights }); g.come = false; party = visit ? party : null } }
    if (pal.fight && g.mode === 'roam' && !g.walk && pal.no !== pal.fight.i && t - g.since > 300) invite()
    if (g.mode === 'joining' && t - g.since > DUO.join) { post({ t: 'bye' }); g.mode = 'roam'; g.invite = null; kit.sound('nope') }
    if (g.come && !g.anim && !g.overview && !visit && FIGHT.includes(g.mode)) { g.come = false; if (!party?.queue.length) kit.sound('hop'); share(party ? party.who : pal.me) }
    if (party) replay(t)
    if (out.length && t - tried > 100) { tried = t; while (out.length && link && link.send(out[0])) out.shift() }
  }
  function replay (t) { // the friend's buttons, one at a time, slowly enough to follow
    if (party.log && t - party.since > DUO.send) flush()
    const q = party.queue[0]
    if (g.anim || g.overview) { party.heard = t; if (g.overview && q) g.overview = false; return }
    if (q?.s) { return arriveAt(q) }
    if (q?.over) { if (visit?.battle) { reward({ n: visit.battle.n, coins: visit.battle.coins }); home() } return }
    if (q) {
      party.heard = t; party.wait = DUO.wait; if (g.duo) g.duo.late = false
      if (party.who === party.me || q.i !== party.count || !FIGHT.includes(g.mode)) return differ()
      if (t - party.beat < (q.k[0] === 'a' ? DUO.think : DUO.beat) || (g.mode === 'question' && t - g.since < 900)) return
      party.beat = t; g.guard = 0; remote = true; const ok = shared(KEYS[q.k[0]]); remote = false
      if (!party) return
      if (!ok) return differ()
      q.i++; q.k = q.k.slice(1); if (q.k) return
      party.queue.shift(); if (standing(live()) !== q.h) differ()
      return
    }
    if (g.duo) g.duo.late = !visit && party.who !== party.me && (!g.pal.on || t - party.heard > party.wait)
  }
  function step () {
    const t = now()
    duo(t)
    if (g.mode === 'spoils') {
      const y = g.tally; const old = g.s.spoils.team[y.index]; const m = member(g.s, old.id)
      if (!y.rang && t - y.since >= TALLY.full) { y.rang = true; if (m.lv > old.lv) kit.sound('level') }
      if (t - y.since >= TALLY.next && y.index < g.s.spoils.team.length - 1) g.tally = { index: y.index + 1, since: t, rang: false }
    }
    if (g.guard > 0) g.guard = Math.max(0, (g.mode === 'story' ? 350 : 500) - (t - g.since))
    if (hush !== null && t >= hush) quiet()
    if (g.walk && t - g.walk.start >= PACE) { g.way = t; const { next } = g.walk; if (!arrive() && next) nope(next, true) } else if (g.mode !== 'roam' || g.anim) g.way = t
    const idle = !g.overview && !g.anim && !(g.duo && g.duo.who !== g.duo.me)
    for (const name of Object.keys(HINTS)) {
      kit.situation(name, idle && (name === 'way' ? g.mode === 'roam' && !g.walk : name === 'page' ? ['story', 'spoils', 'talk', 'prize'].includes(g.mode) : name === 'shop' ? ['weapons', 'goods', 'shrine'].includes(g.mode) : name === 'answer' ? g.mode === 'question' : name === g.mode))
    }
  }
  function press (button) {
    if (g.bye) return byeBye(button)
    if (g.overview) { g.overview = false; return }
    if (g.anim) {
      if (button === 'a') { kit.scenes.tick(g.anim.duration); return }
      nope(button, true); return
    }
    if (party && g.duo && FIGHT.includes(g.mode)) return mine(button)
    if (g.mode !== 'story' && (g.mode !== 'question' || (button === 'a' && g.guard <= 0))) quiet()
    PRESS[g.mode](button, copy(g.s))
  }
  return {
    get state () { return g },
    begin () { if (g) hangUp(); g = { nope: null, mode: '', feet: false, hop: null, way: 0 }; steps = []; hush = null; begin() },
    keep (save) { if (g?.mode === 'roam' && !g.s.battle) { save.at = g.s.at; save.face = g.s.face } },
    press, step, release () {}
  }
}
