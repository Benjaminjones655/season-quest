import { CONTENT, TEAM, MONSTERS, GOODS, GROW, QUEST, HELP, LEVELS } from './content.js'
import { PLACES, WILDS } from './art.js'
import { CANVAS, CELL, CROSS, DUEL as D, TALK, SHOP, PAGE, HUD } from './layout.js'
import { col, row, distance } from './layout.js'
import { fieldOf, siteOf, PROPS, stats as every, boosts, member, mover, living, look, star, swing, spellsOf, spellTargets, goodUsable, usesLeft, nextGear, canPromote } from './battle.js'
import { PACE, sideOf, TALLY, LETTERS, learned, goodsHere, FACES } from './game.js'
import { games, heroName, placeOf, spots, wildAt, chestAt, storyAt, wildKind, folkAt, heading, carrierAt, boatAt, inBag, canOpen, questItem } from './save.js'

const [W, H] = CANVAS
const titleWobble = new WeakMap()
const arc = p => Math.sin(Math.PI * p)
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const lerp = (a, b, p) => a + (b - a) * p
const middle = { from: 'middle' }
const STATS = { hearts: 'heart', steps: 'ui-feet', power: 'ui-strike', guard: 'ui-shield' } // always these four: heart, feet, swords, shield
const SPELL = { dart: 'ui-dart', starburst: 'pw-starburst', comet: 'ui-comet', chop: 'pw-chop', dig: 'pw-dig', rekindle: 'pw-rekindle', arrows: 'pw-arrows', shell: 'pw-shell', boom: 'pw-boom', heal: 'pw-heal', bolt: 'pw-bolt', gust: 'ui-gust', blaze: 'ui-blaze', frost: 'ui-frost', rocks: 'ui-rocks', storm: 'ui-storm' }

// Everything on screen comes from the sheet or a painting. These are the few ways of putting it there.
function painter (ctx, art) {
  function sprite (name, x, y, w, h, angle = 0) {
    if (!w && !angle) return art.draw(ctx, name, x, y, middle)
    const [sw, sh] = art.size(name)
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (angle) ctx.rotate(angle)
    ctx.scale((w || sw) / sw, (h || sh) / sh); art.draw(ctx, name, 0, 0, middle); ctx.restore()
  }
  // A big picture of somebody on a page, by the middle of the picture rather than the feet, and never wider than most.
  const portrait = (name, x, y, most = 116, tall = 999) => { const [w, h] = art.size(name); const k = Math.min(1, most / w, tall / h); sprite(name, x, y - h * k / 2, w * k, h * k) }
  const stand = (name, x, y, tilt = 0, flip = false) => tilt ? sprite(name, x, y - art.size(name)[1] / 2, null, null, tilt) : art.draw(ctx, name, x, y, { flip })
  const alpha = (value, fn) => { const old = ctx.globalAlpha; ctx.globalAlpha = old * value; fn(); ctx.globalAlpha = old }
  const place = (name, x = 0, y = 0) => { const p = PLACES[name]; art.picture(ctx, p.pic, x - p.at[0], y - p.at[1]) }
  function scene (name) { place(name) }
  // The cream tile, stretched to any size with its corners kept.
  function panel (x, y, w, h, name = 'tile') {
    const [sw, sh] = art.size(name); const c = 8
    const across = [[x, c, 0, c], [x + c, w - 2 * c, c, sw - 2 * c], [x + w - c, c, sw - c, c]]
    const down = [[y, c, 0, c], [y + c, h - 2 * c, c, sh - 2 * c], [y + h - c, c, sh - c, c]]
    for (const [dx, dw, sx, cw] of across) {
      for (const [dy, dh, sy, ch] of down) {
        ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip()
        ctx.translate(dx, dy); ctx.scale(dw / cw, dh / ch); art.draw(ctx, name, -sx, -sy, { from: 'corner' }); ctx.restore()
      }
    }
  }
  function digits (n, x, y, kind = 'n') { // centred on x, y
    const list = [...String(n)].map(c => kind + c); const gap = kind === 'n' ? -1 : 0
    const wide = list.reduce((sum, d) => sum + art.size(d)[0] + gap, -gap); let at = Math.round(x - wide / 2)
    for (const d of list) { const [w, h] = art.size(d); art.draw(ctx, d, at, Math.round(y - h / 2), { from: 'corner' }); at += w + gap }
    return wide
  }
  const SPACE = 6; const span = (text, kind = 'l') => [...text].reduce((sum, c) => sum + (c === ' ' ? SPACE : art.size(kind + c)[0]) + 1, -1)
  function word (text, x, y, kind = 'l', most = 999) { // a name, centred, from the letter sprites, squeezed if it is wider than most
    const list = [...text].map(c => kind + c); const gap = 1; const wide = text ? span(text, kind) : 0
    if (wide > most) { ctx.save(); ctx.translate(x, 0); ctx.scale(most / wide, 1); word(text, 0, y, kind); ctx.restore(); return most }
    let at = Math.round(x - wide / 2)
    for (const d of list) { if (d === kind + ' ') { at += SPACE + gap; continue } const [w, h] = art.size(d); art.draw(ctx, d, at, Math.round(y - h / 2), { from: 'corner' }); at += w + gap }
    return wide
  }
  function tag (icon, n, x, y) { sprite(icon, x, y); return digits(n, x + 15 + String(n).length * 4, y, 'm') }
  function bar (x, y, w, part, name = 'light') { // a filling bar, cut from the lit tile
    alpha(0.45, () => sprite('shade', x + w / 2, y, w + 6, 9))
    if (part > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, y - 2, Math.max(1, Math.round(w * clamp(part))), 4); ctx.clip(); sprite(name, x + w / 2, y, w + 8, 12); ctx.restore() }
  }
  return { ctx, art, sprite, stand, portrait, alpha, place, scene, panel, digits, word, span, tag, bar }
}

const stats = m => { const st = every(m); return { ...st, power: st.might } } // the swords a page shows
const skin = (s, id) => { const m = member(s, id); return `${id}-${m ? look(m) : 0}` }
function figure (paint, base, dir, moving, time, x, y) { // a friend on a map: front, back or side, with a two-frame walk
  const beat = moving && Math.floor(time / 110) % 2 === 0
  const pose = dir === 'up' ? (moving ? (base.startsWith('rowan') ? ['up1', 'back', 'up2', 'back'][Math.floor(time / 90) % 4] : beat ? 'up1' : 'up2') : 'back') : dir === 'down' || !dir ? (beat ? 'step' : 'front') : beat ? 'stride' : 'side'
  paint.alpha(0.5, () => paint.sprite('shade', x, y - 2, 20, 6))
  paint.stand(`${base}-${pose}`, x, y - (base.startsWith('ember') ? 9 + Math.round(Math.sin(time / 260)) : 0), 0, dir === 'left') // the phoenix never touches the ground
}
const facing = (f, from, to) => col(f, to) > col(f, from) ? 'right' : col(f, to) < col(f, from) ? 'left' : row(f, to) < row(f, from) ? 'up' : 'down'
// Where along a path a walker is: x and y in squares, and which way they face.
function along (f, path, p) {
  const t = p * (path.length - 1); const i = Math.min(path.length - 2, Math.floor(t)); const q = t - i; const a = path[i]; const b = path[i + 1]
  return { x: lerp(col(f, a), col(f, b), q), y: lerp(row(f, a), row(f, b), q), dir: facing(f, a, b) }
}
const camera = (x, y, w, h) => [Math.round(clamp(W / 2 - x, W - w, 0)), Math.round(clamp(H / 2 - y, H - h, 0))]

// ---- travelling
const pair = (land, open) => `q-${QUEST[land - 1].item}-${open ? 'open' : 'shut'}`
function roam (frame, paint, shake, eye = null) { // eye: look somewhere else than at the hero, in squares
  const { play: g, time, hint } = frame; const { s } = g; const { sprite, stand, place, alpha } = paint
  const f = placeOf(s); const name = `${s.place === 'town' ? 'town' : 'world'}-${s.land}`
  let x = col(f, s.at); let y = row(f, s.at)
  if (g.walk) { const p = clamp((time - g.walk.start) / PACE); x = lerp(col(f, g.walk.from), col(f, g.walk.to), p); y = lerp(row(f, g.walk.from), row(f, g.walk.to), p) }
  const [cx, cy] = eye ? camera(eye[0] * CELL, eye[1] * CELL, f.w * CELL, f.h * CELL) : camera((x + 0.5) * CELL, (y + 0.5) * CELL, f.w * CELL, f.h * CELL)
  const X = p => cx + (col(f, p) + 0.5) * CELL; const Y = p => cy + (row(f, p) + 1) * CELL - 2
  place(name, cx, cy)
  const list = []; const hop = p => Math.floor(time / 420 + p) % 2 ? 'hop' : 'map'
  if (s.place === 'world') {
    for (const p of spots(f, 'ro')) if (wildAt(s, p)) list.push([Y(p), () => monster(paint, wildKind(s, p), hop(p), X(p), Y(p))])
    for (const p of spots(f, 'k')) {
      if (!carrierAt(s, p)) continue // the thing they are hiding floats over them
      list.push([Y(p), () => { monster(paint, wildKind(s, p), hop(p), X(p), Y(p)); sprite('q-' + QUEST[s.land - 1].item, X(p), Y(p) - 38 + Math.sin(time / 260) * 2) }])
    }
    for (const p of spots(f, 'g')) {
      const open = s.opened.includes(s.land); const low = s.land === 3 || (open && (s.land === 2 || s.land === 4)); const hurt = g.bump?.at === p && time - g.bump.start < 500 ? Math.sin(time / 14) * 2 : 0
      list.push([low ? -1 : Y(p) + (open ? -20 : 0), () => s.land === 3 ? sprite(pair(3, open), X(p) - 10, Y(p) - 8, 78, 34) : stand(pair(s.land, open), X(p) + hurt, Y(p) + 2)])
    }
    if (s.land < 5) { const p = spots(f, 'X')[0]; const sea = boatAt(f); const [dx, dy] = [Math.sign(X(sea) - X(p)), Math.sign(Y(sea) - Y(p))]; stand('ship-moored', X(sea) + dx * 10, Y(sea) + dy * 6 + Math.sin(time / 500) * 1.5); list.push([Y(p) - 20, () => stand('ui-anchor', X(p) - (dx ? 8 : 24), Y(p) - (dx ? 20 : 4))]) }
    for (const p of spots(f, 'C')) list.push([Y(p), () => stand(chestAt(s, p) ? 'ui-chest' : 'ui-chest-open', X(p), Y(p))])
    for (const p of spots(f, '23456789abc')) {
      const n = storyAt(s, p); if (!n) continue
      const plan = CONTENT[n - 1].monsters.at(-1)[2]
      list.push([Y(p), () => { monster(paint, MONSTERS[plan].art, hop(p), X(p), Y(p)); sprite('ui-flag', X(p) + 13, Y(p) - 30 - (Math.floor(time / 300) % 2)) }])
    }
  } else {
    for (const p of spots(f, 'N')) { const who = folkAt(s, p); list.push([Y(p), () => { paint.alpha(0.5, () => sprite('shade', X(p), Y(p) - 2, 20, 6)); stand('folk-' + who[0], X(p), Y(p) - (Math.floor(time / 500 + p) % 4 === 0 ? 1 : 0)); if (distance(f, p, s.at) <= 2) sprite('pw-bubblebox', X(p) + 14, Y(p) - 34) }]) }
  }
  const now = time - (g.bump?.start ?? -1e9)
  if (g.bump?.strong && now < 600) { // the dwarf's best smash bounces off
    const p = now / 600; const bx = lerp(cx + (x + 0.5) * CELL, X(g.bump.at), 0.35); const by = Y(g.bump.at)
    list.push([by + 1, () => { stand(skin(s, 'thimble') + (p < 0.4 ? '-side' : '-stride'), bx, by - arc(p) * 22, 0, false); if (p > 0.4) sprite('impact', X(g.bump.at) - 6, by - 22, 34 * arc(p), 32 * arc(p)) }])
  }
  const px = cx + (x + 0.5) * CELL + (g.walk ? 0 : shake); const py = cy + (y + 1) * CELL - 2
  const lift = g.hop !== null && time - g.hop < 320 ? arc((time - g.hop) / 320) * 9 : 0
  const pal = g.pal // the friend, on the same road
  if (pal && pal.land === s.land && pal.place === s.place) {
    const q = pal.walk ? clamp((time - pal.walk.start) / pal.walk.ms) : 0; const at = pal.walk ? [lerp(X(pal.walk.from), X(pal.walk.to), q), lerp(Y(pal.walk.from), Y(pal.walk.to), q)] : [X(pal.at), Y(pal.at)]
    list.push([at[1] - 1, () => { alpha(pal.on ? 1 : 0.45, () => { sprite('ring-' + (1 - pal.me), at[0], at[1] - 1); figure(paint, (pal.me ? 'rowan-' : 'posy-') + pal.look, pal.face, !!pal.walk, time, ...at) }); sprite(pal.busy ? 'ui-strike' : 'pal-' + (1 - pal.me), at[0], at[1] - 42 + Math.sin(time / 300) * 1.5, ...(pal.busy ? [] : [13, 13])) }])
  }
  if (pal) list.push([py - 0.5, () => sprite('ring-' + pal.me, px, py - 1)])
  list.push([py, () => { if (lift) paint.alpha(0.4, () => sprite('shade', px, py - 2, 18, 5)); figure(paint, pal?.me ? (member(s, 'posy') ? skin(s, 'posy') : 'posy-0') : skin(s, 'rowan'), s.face, !!g.walk, time, px, py - lift) }])
  for (const [, fn] of list.sort((a, b) => a[0] - b[0])) fn()
  if (g.opening && time - g.opening.start < 1100) {
    const p = (time - g.opening.start) / 1100; const q = spots(f, 'g')[0]
    alpha(1 - p, () => { for (let i = 0; i < 12; i++) sprite(i % 2 ? 'ui-sparkle' : 'dust', X(q) + Math.cos(i * 0.52) * (14 + p * 44), Y(q) - 16 + Math.sin(i * 0.52) * (12 + p * 34)) })
    alpha(1 - p * p, () => sprite('q-' + QUEST[g.opening.land - 1].item, X(q), Y(q) - 40 - p * 16))
  }
  if (g.wait) sprite('ui-strike', px, py - 44, null, null, Math.sin(time / 200) * 0.2) // a battle is about to begin
  if (eye) return
  paint.panel(HUD.left - 2, HUD.top - 3, 50, 20); paint.tag('ui-coin', s.coins, HUD.left + 9, HUD.top + 7)
  if (g.pal || g.parted) palChip(frame, paint)
  if (hint?.target === 'way') {
    const dir = heading(s); const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] || [0, 0]; const out = 24 + Math.sin(time / 160) * 3
    if (dir) sprite('arrow', px + dx * out, py - 12 + dy * out, 18, 15, Math.atan2(dy, dx))
    sprite('crosspad', px, py - 42)
  }
}
function monster (paint, kind, pose, x, y) {
  paint.alpha(0.5, () => paint.sprite('shade', x, y - 2, 22, 7)); paint.stand(`${kind}-${pose}`, x, y - (pose === 'hop' ? 2 : 0))
}

// ---- the battlefield
// The part of a painting on show: where it starts, its size, and how many squares of border come before the first square.
function view (site, f) {
  const { at, off } = PLACES[site.from]; if (!site.w) return { at: [0, 0, at[2], at[3]], off: site.flip ? [at[2] / CELL - off[0] - f.w, off[1]] : off }
  const w = Math.max(15, f.w); const h = Math.max(10, f.h); const x = off[0] + site.x; const y = off[1] + site.y
  const vx = clamp(x - Math.floor((w - f.w) / 2), 0, at[2] / CELL - w); const vy = clamp(y, 0, at[3] / CELL - h)
  return { at: [vx * CELL, vy * CELL, w * CELL, h * CELL], off: [site.flip ? w - (x - vx) - f.w : x - vx, y - vy] }
}
function board (frame, paint, shake, bob) {
  const { play: g, time, hint } = frame; const { sprite, stand, alpha, place, ctx } = paint
  const s = g.s; const b = g.v; const f = fieldOf(b); const a = g.anim; const p = a?.progress ?? 0
  const site = siteOf(b); const { at, off } = view(site, f)
  const u = mover(b); const X = q => (off[0] + col(f, q) + 0.5) * CELL; const Y = q => (off[1] + row(f, q) + 1) * CELL - 2
  let focus = a?.kind === 'walk' ? null : a?.kind === 'rock' ? a.at : a?.kind === 'cast' ? b.units.find(v => v.id === a.on[0])?.at : g.mode === 'walk' ? b.cursor : g.mode === 'target' && typeof b.target === 'number' ? b.foes[b.target].at : u?.at
  const moving = a?.kind === 'walk' ? along(f, a.path, p) : null
  const fx = moving ? (off[0] + moving.x + 0.5) * CELL : X(focus ?? 0); const fy = moving ? (off[1] + moving.y + 1) * CELL : Y(focus ?? 0)
  const [cx, cy] = camera(fx, fy, at[2], at[3])
  if (g.overview) paint.panel(0, 0, W, H) // the whole field, like a map on a card
  ctx.save()
  if (g.overview) { const k = Math.min(W / at[2], H / at[3]) * 0.94; ctx.translate((W - at[2] * k) / 2, (H - at[3] * k) / 2); ctx.scale(k, k); ctx.beginPath(); ctx.rect(0, 0, at[2], at[3]); ctx.clip() } else ctx.translate(cx, cy)
  if (site.flip) { ctx.save(); ctx.translate(at[2], 0); ctx.scale(-1, 1) }
  place(site.from, -at[0], -at[1]); if (site.flip) ctx.restore()
  const things = (site.props || []).map(([kind, x, y]) => { const [, w, h] = PROPS[kind]; return [kind, (off[0] + (site.flip ? f.w - x - w : x) + w / 2) * CELL, (off[1] + y + h) * CELL] })
  for (const [kind, x, y] of things) if (kind === 'pool') sprite(`g${b.land}-pool`, x, y - 24); else if (kind === 'snag') sprite(`g${b.land}-snag`, x, y - 10)
  if (g.lit.length) alpha(0.42 + 0.12 * Math.sin(time / 300), () => { for (const q of g.lit) sprite('light', X(q), Y(q) - 10, 22, 22) })
  if (g.range.length) alpha(0.5, () => { for (const q of g.range) sprite('reach', X(q), Y(q) - 10, 22, 22) })
  if (g.mode === 'target') alpha(0.6, () => { for (const t of g.targets) { const q = spotOf(b, t); sprite('chosen', X(q), Y(q) - 10, 24, 24) } })
  const feature = CONTENT[b.n - 1]?.feature
  const list = []
  for (const q of Object.keys(b.rocks).map(Number)) list.push([Y(q), () => stand('ui-rock', X(q) + (a?.kind === 'rock' && a.at === q ? Math.sin(p * 40) * 2 : 0), Y(q))])
  for (const [kind, x, y] of things) if (kind === 'tall' || kind === 'wide') list.push([y - 3, () => stand(`g${b.land}-${kind}`, x, y - 1)])
  const slid = (side, id) => { const m = a?.kind === 'wind' && a.moves.find(m => m.side === side && m.id === id); return m ? (X(m.to) - X(m.from)) * p : 0 }
  for (const m of living(b)) {
    const go = moving && a.side === 'm' && a.id === m.id
    const x = go ? (off[0] + moving.x + 0.5) * CELL : X(m.at) + slid('m', m.id); const y = go ? (off[1] + moving.y + 1) * CELL - 2 : Y(m.at)
    const hidden = feature === 'blizzard' && !b.units.some(v => distance(f, v.at, m.at) <= 4)
    const kind = MONSTERS[m.kind].art
    list.push([y, () => {
      if (hidden) { sprite('ui-eyes', x, y - 12); return }
      monster(paint, kind, go ? (Math.floor(time / 110) % 2 ? 'hop' : 'map') : m.awake && Math.floor(time / 450 + m.id) % 3 === 0 ? 'hop' : 'map', x, y)
      if (!m.awake) sprite('ui-moon', x + 9, y - 24 + Math.sin(time / 400 + m.id) * 2)
      if (m.bubbles) alpha(0.75, () => sprite('ui-bubble', x, y - 17, 44, 44))
      if (m.hp < m.max) paint.bar(x - 10, y + 1, 20, m.hp / m.max)
    }])
  }
  b.units.forEach(v => {
    const go = moving && a.side === 'f' && a.id === v.id
    const x = go ? (off[0] + moving.x + 0.5) * CELL : X(v.at) + slid('f', v.id) + (v === u && !a ? shake : 0); const y = go ? (off[1] + moving.y + 1) * CELL - 2 : Y(v.at)
    const base = skin(s, v.id); const lift = a?.kind === 'cheer' || (a?.kind === 'cast' && a.on.includes(v.id)) ? arc((p * 2) % 1) * 7 : 0
    list.push([y, () => {
      if (v.hp <= 0) { alpha(0.8, () => stand(base + '-front', x, y + 3, 1.35)); for (let i = 0; i < 3; i++) sprite('dust', x + Math.cos(time / 200 + i * 2.1) * 9, y - 14 + Math.sin(time / 200 + i * 2.1) * 3); return }
      if (v === u && g.duo) sprite('ring-' + g.duo.who, x, y - 1)
      figure(paint, base, go ? moving.dir : v === u && g.mode === 'walk' ? 'down' : site.flip ? 'left' : 'right', go || (v === u && !a), go ? time : time / 3, x, y - lift)
      if (v.shell) sprite('pw-shell', x + 9, y - 27, 16, 11)
      if (v.candy) sprite('ui-candy', x - 10, y - 27, ...small(paint, 'ui-candy', 15))
      if (v.hp < v.max) paint.bar(x - 10, y + 1, 20, v.hp / v.max)
      if (a?.kind === 'cast' && a.spell && a.on.includes(v.id)) alpha(arc(p), () => sprite('fx-charge', x, y - 14, 30 + 26 * p, 28 + 24 * p, time / 300))
      if (a?.kind === 'cast' && a.on.includes(v.id)) alpha(1 - p * 0.5, () => sprite(a.good ? GOODS[a.good].art : SPELL[a.spell], x, y - 30 - p * 14))
    }])
  })
  for (const [, fn] of list.sort((m, n) => m[0] - n[0])) fn()
  if (a?.kind === 'rock' && p > 0.4) sprite('impact', X(a.at), Y(a.at) - 12, 20 + 24 * p, 20 + 24 * p)
  if (g.mode === 'walk') sprite('focus', X(b.cursor) + shake, Y(b.cursor) - 10, 27, 27)
  if (g.mode === 'target') { const q = spotOf(b, b.target); const z = 29 + Math.round(Math.sin(time / 160)); sprite('focus', X(q) + shake, Y(q) - 10, z, z); sprite('pointer', X(q) + shake, Y(q) - 36 - bob, 20, 16) }
  ctx.restore()
  if (feature === 'wind' && (b.round % 2 === 0 || a?.kind === 'wind')) { // leaves show the coming wind all round long
    const way = a?.kind === 'wind' ? a.way : b.round % 4 === 2 ? 1 : -1
    for (let i = 0; i < 12; i++) sprite('petal', ((i * 97 + way * time / (a?.kind === 'wind' ? 3 : 12)) % 380 + 380) % 380 - 10, 14 + (i * 53) % 215 + Math.sin(time / 300 + i) * 5, 9, 9, time / 200 + i)
  }
  if (feature === 'blizzard') alpha(0.8, () => { for (let i = 0; i < 26; i++) sprite('dot', ((i * 67 - time / 14) % 370 + 370) % 370, (i * 41 + time / 9) % 246, 3 + i % 3, 3 + i % 3) })
  if (g.overview) return
  if (a?.kind === 'nap') alpha(arc(p) * 0.9, () => { for (let i = 0; i < 5; i++) sprite('ui-moon', 100 + i * 40, 90 + Math.sin(time / 200 + i) * 8, 30, 33) })
  if (a?.kind === 'level') return levelUp(frame, paint)
  // While somebody walks, the turn order and the card stay where they will be when the walk is over.
  const to = a?.kind === 'walk' ? a.path.at(-1) : null; const [ex, ey] = to === null ? [fx, fy] : [X(to), Y(to)]; const [vx, vy] = to === null ? [cx, cy] : camera(ex, ey, at[2], at[3])
  const mx = CROSS.x[fx + cx < W / 2 + 12 ? 1 : 0]; const my = CROSS.y[fy + cy > 168 ? 0 : 1]
  const busy = g.menu && !g.menu.goods && !g.menu.spells?.length ? [[mx, my, 9], ...['up', 'left', 'right', 'down'].map(k => [mx + CROSS[k][0], my + CROSS[k][1], 9])] : []
  const stays = [...b.units.filter(v => !(to !== null && a.side === 'f' && v.id === a.id)), ...living(b).filter(v => !(to !== null && a.side === 'm' && v.id === a.id))]
  const spot = corner(stays.map(v => [X(v.at) + vx, Y(v.at) + vy - 12, 1]).concat(busy, [[ex + vx, ey + vy - 12, 4]]), ex + vx < W / 2, !g.menu && !a)
  turnsAhead(paint, s, b, ...spot)
  if (u && (!a || (a.kind === 'walk' && a.side === 'f' && a.id === u.id))) plate(paint, s, u, ...spot)
  if (g.menu) menu(frame, paint, shake, bob, mx, my)
  if (hint?.target === 'walk') sprite('crosspad', clamp(fx + cx + 34, 30, 330), clamp(fy + cy - 14, 20, 220), 26, 27, Math.sin(time / 190) * 0.13)
  if (hint?.target === 'target') { sprite('back', 164, 226); sprite('arrow', 180, 226); sprite('button', 206, 226) }
}
const spotOf = (b, t) => typeof t === 'number' ? b.foes[t].at : t.startsWith('rock') ? Number(t.slice(4)) : b.units.find(u => u.id === t).at
// The corner where the turn order and plate hide the fewest fighters: [on the right?, at the bottom?]
function corner (busy, right, low) {
  const hides = ([r, b]) => busy.reduce((n, [x, y, weight]) => {
    const dx = r ? HUD.right - x : x - HUD.left; const dy = b ? H - y : y
    return n + (dx > -12 && ((dx < 34 && dy < 112) || (dx < 144 && dy < 48)) ? weight : 0)
  }, 0)
  return [[right, false], [!right, false], ...(low ? [[right, true], [!right, true]] : [])].reduce((best, c) => hides(c) < hides(best) ? c : best)
}
function turnsAhead (paint, s, b, right, low) { // the next few goes, in the top corner away from the action
  const next = []
  for (let i = 0; next.length < 4 && i < b.order.length; i++) {
    const [side, n] = b.order[(b.turn + i) % b.order.length]; const who = side === 'f' ? b.units[n] : b.foes[n]
    if (who && who.hp > 0 && (side === 'f' || who.awake)) next.push([side, who])
  }
  next.forEach(([side, who], i) => {
    const x = right ? HUD.right - 11 : HUD.left + 11; const y = low ? H - 16 - i * 24 : 16 + i * 24
    paint.sprite(i ? 'tile' : 'chosen', x, y, 23, 23)
    if (side === 'f') paint.sprite('face-' + who.id, x, y, 19, 18); else { const n = MONSTERS[who.kind].art + '-map'; const [w, h] = paint.art.size(n); const k = Math.min(1, 18 / Math.max(w, h)); paint.sprite(n, x, y, w * k, h * k) }
  })
}
function plate (paint, s, u, right, low) { // whose go it is: level, swords and shield, hearts and feet
  const m = member(s, u.id); const st = stats(m); const x = right ? HUD.right - 132 : HUD.left + 26; const top = low ? H - 40 : 0
  const put = (icon, n, dx, y) => { paint.sprite(icon, x + dx, top + y, ...small(paint, icon, 13)); paint.digits(n, x + dx + 15, top + y, 'm') }
  paint.panel(x, top + 4, 106, 32); put('ui-xp', m.lv, 11, 13); const might = typeof s.battle.target === 'number' && s.battle.act && !s.battle.act.startsWith('use-') ? swing(s, u, s.battle.act, s.battle.foes[s.battle.target]) : star(s, u); put('m-power', might, might > 99 ? 40 : 46, 13); put('m-guard', st.guard, might > 99 ? 83 : 80, 13)
  put(STATS.hearts, u.hp, 11, 27); paint.bar(x + 39, top + 27, 24, u.hp / u.max); put('m-steps', st.steps, 80, 27)
}
const small = (paint, name, most) => { const [w, h] = paint.art.size(name); const k = Math.min(1, most / Math.max(w, h)); return [w * k, h * k] }
function charges (paint, left, most, x, y) { // how many specials are left in this battle, as little stars
  const wide = most < 6 ? most * 13 + 6 : 32; paint.panel(x - wide / 2, y - 7, wide, 14)
  if (most > 5) { paint.sprite('m-star', x - 7, y); paint.digits(left, x + 6, y, 'm'); return }
  for (let i = 0; i < most; i++) { const at = x + (i - (most - 1) / 2) * 13; if (i < left) paint.sprite('m-star', at, y); else paint.alpha(0.35, () => paint.sprite('dot', at, y, 4, 4)) }
}
function menu (frame, paint, shake, bob, mx, my) {
  const { play: g, hint } = frame; const { sprite, panel, alpha } = paint; const b = g.s.battle; const s = g.s; const u = mover(b); const m = g.menu
  if (m.spells?.length && g.mode === 'spell') { tray(paint, m.spells.map(x => [SPELL[x], null, m.uses > 0 && spellTargets(s, u, x).length > 0]), b.pick, shake, bob, clamp(mx, 90, 270)); return charges(paint, m.uses, stats(member(s, u.id)).uses, clamp(mx, 90, 270), 227) }
  if (m.goods) return tray(paint, m.goods.map(k => [GOODS[k].art, s.bag[k], s.bag[k] > 0 && goodUsable(b, k)]), b.pick, shake, bob)
  const now = sideOf(b, m)
  const spells = spellsOf(member(s, u.id)); const spell = spells[0]
  const icon = { up: 'ui-strike', left: spell ? (spells.length > 1 ? 'ui-magic' : SPELL[spell]) : 'ui-magic', right: 'ui-bag', down: m.go ? 'ui-feet' : 'ui-rest' }
  for (const side of ['up', 'left', 'right', 'down']) {
    if (side === 'left' && !m.spells) continue
    const x = mx + CROSS[side][0]; const y = my + CROSS[side][1]; const on = side === now; const size = CROSS.box + (on ? 6 : 0)
    alpha(m[side] ? 1 : 0.45, () => { panel(x - size / 2 + (on ? shake : 0), y - size / 2 - (on ? bob : 0), size, size, on ? 'chosen' : 'tile'); sprite(icon[side], x + (on ? shake : 0), y - (on ? bob : 0)) })
    if (side === 'left') charges(paint, m.uses, m.most, x, y + 23)
  }
  if (hint?.target === 'menu') sprite('button', mx + CROSS[now][0] + 24, my + CROSS[now][1] + 2 - bob)
}
function tray (paint, items, pick, shake, bob, mid = W / 2) { // a row of icons to choose from
  const w = items.length * 40 + 12; paint.panel(mid - w / 2, 176, w, 52)
  items.forEach(([icon, n, ok], i) => {
    const x = mid + (i - (items.length - 1) / 2) * 40 + (i === pick ? shake : 0)
    if (i === pick) { paint.panel(x - 19, 180, 38, 38, 'chosen'); paint.sprite('pointer', x, 170 - bob) }
    const [iw, ih] = paint.art.size(icon); const k = Math.min(1, 28 / iw)
    paint.alpha(ok ? 1 : 0.35, () => paint.sprite(icon, x, 196, iw * k, ih * k)); if (n !== null) paint.digits(n, x + 11, 212, 'm')
  })
}

// ---- the special attacks, each with its own little show. t runs from 0 to 1 and the blow lands at L.
// behind and over draw below and above the fighters; hero draws the friend too, and says so by returning true.
const part = (t, a, b) => clamp((t - a) / (b - a))
const night = ({ paint, t }, deep = 0.55) => paint.alpha(deep * Math.min(part(t, 0.02, 0.14), 1 - part(t, 0.82, 0.96)), () => paint.sprite('shade', W / 2, H / 2, W * 1.7, H * 2))
const fling = ({ paint, t, L }, name, x, y, n, wide, high, size, long = 0.34) => { // bits thrown up and out that fall back down
  const p = part(t, L, L + long); if (p > 0 && p < 1) for (let i = 0; i < n; i++) { const side = (i - (n - 1) / 2) / n * 2; paint.sprite(name, x + side * wide * p, y - arc(p) * high * (0.5 + ((i * 7) % 5) / 8) + p * 6, size, size * 0.8, p * (i % 2 ? 7 : -7)) }
}
const charge = ({ paint, t, time, hero, foot }, end) => { // the wand gathers its light
  const p = part(t, 0.04, 0.2) * (1 - part(t, end, end + 0.06)); if (!p) return
  paint.sprite('fx-charge', hero + 25, foot - 106, 66 * p, 60 * p, time / 260)
  for (let i = 0; i < 5; i++) { const q = (time / 700 + i / 5) % 1; paint.alpha(p * q, () => paint.sprite('ui-sparkle', hero + 25 + Math.cos(i * 1.3) * 62 * (1 - q), foot - 106 + Math.sin(i * 1.3) * 50 * (1 - q), 9, 9)) }
}
// Ember rises, flaps twice, and the tornado she whips up runs across and carries the monster off its feet.
const twister = (kind, size, extra = {}) => ({
  toss: 34 * size, quake: kind === 'rocks' || kind === 'storm',
  rise: t => 5 * Math.min(part(t, 0, 0.12), 1 - part(t, 0.84, 0.98)),
  pose: (t, L) => t < 0.05 || t > 0.86 ? 'ready' : t < L - 0.04 ? (Math.floor(t / 0.075) % 2 ? 'flap' : 'lift') : t < L + 0.12 ? 'flap' : 'lift',
  over (st) {
    const { paint, t, L, hero, foe, foot, farFoot, time } = st; const p = part(t, 0.2, L); if (!p || t > 0.9) return
    const fade = 1 - part(t, 0.74, 0.9); const q = p * p * (3 - 2 * p); const x = lerp(hero + 58, foe, q); const y = lerp(foot, farFoot, q) + 4; const z = size * (0.35 + 0.65 * p) * (1 + 0.15 * part(t, L, 0.9))
    const name = `tw-${kind}${Math.floor(time / 90) % 2 ? '-b' : ''}`; const [w, h] = paint.art.size(name)
    paint.alpha(0.4 * fade, () => paint.sprite('shade', x, y - 2, 60 * z, 11 * z))
    paint.alpha(fade * (t > L ? 0.86 : 1), () => paint.sprite(name, x + Math.sin(time / 70) * 3, y - h * z / 2, w * z, h * z))
    for (let i = 0; i < 6; i++) { const a = time / 130 + i * 1.05; paint.alpha(fade * 0.9, () => paint.sprite(extra.bit || 'dust', x + Math.cos(a) * (18 + i * 6) * z, y - (12 + i * 15) * z + Math.sin(a) * 4, 10, 9)) } // bits caught in the spin
    extra.over?.(st)
  },
  ...(extra.behind ? { behind: extra.behind } : {})
})
const SHOW = {
  flap: twister('gust', 0.62, { bit: 'petal' }),
  gust: twister('gust', 1, { bit: 'petal' }),
  blaze: twister('blaze', 1.06, { bit: 'ui-sparkle', behind: st => night(st, 0.3), over: st => { const { paint, t, L, foe, farFoot } = st; const z = part(t, L, L + 0.24); if (z > 0 && z < 1) paint.alpha(1 - z, () => paint.sprite('ui-boom', foe, farFoot - 40, 50 + 90 * z, 44 + 76 * z)) } }),
  frost: twister('frost', 1.06, { bit: 'dust', over: st => fling(st, 'pw-crack', st.foe, st.farFoot - 30, 7, 120, 70, 17) }),
  rocks: twister('rocks', 1.12, { bit: 'fx-chunk', over: st => fling(st, 'fx-chunk', st.foe, st.farFoot - 20, 10, 140, 90, 19) }),
  storm: twister('storm', 1.12, { bit: 'ui-sparkle', behind: st => night(st, 0.75), over: st => { const { paint, t, L, foe, farFoot } = st; for (const [at, dx] of [[0, 0], [0.1, -34], [0.17, 30]]) { const z = part(t, L - 0.02 + at, L + 0.1 + at); if (z > 0 && z < 1) paint.alpha(1 - z * z, () => paint.sprite('fx-lightning', foe + dx, farFoot / 2 - 8, dx ? 90 : 132, farFoot + 26)) } } }),
  // Thimble leaps, comes down with the whole axe, and the ground cracks.
  chop: {
    quake: true, toss: 26,
    behind ({ paint, t, L, foe, farFoot }) { const p = part(t, L, L + 0.07); if (p) paint.alpha(1 - part(t, 0.88, 1), () => paint.sprite('fx-crack', foe - 14, farFoot + 10, 170 * p, 34)) },
    hero (st) {
      const { paint, t, L, base, hero, foe, foot } = st; const x = foe - 74
      if (t < 0.08) { paint.stand(base + '-ready', hero, foot + part(t, 0, 0.08) * 4); return true }
      if (t < L) { const p = part(t, 0.08, L); const q = p * p * (3 - 2 * p); paint.alpha(0.4, () => paint.sprite('shade', lerp(hero, x, q), foot - 1, 74 - arc(p) * 40, 12 - arc(p) * 5)); paint.stand(base + '-leap', lerp(hero, x, q), foot - arc(p) * 30, p * 0.35 - 0.12); return true }
      if (t < 0.84) { paint.alpha(0.45, () => paint.sprite('shade', x, foot - 1, 84, 13)); paint.stand(base + '-slam', x, foot); return true }
      const p = part(t, 0.84, 1); paint.stand(base + '-ready', lerp(x, hero, p), foot - arc(p) * 26); return true
    },
    over (st) { const { paint, t, L, foe, foot } = st; const p = part(t, L, L + 0.26); if (p > 0 && p < 1) paint.alpha(1 - p, () => paint.sprite('fx-wave', foe - 16, foot - 14, 70 + 190 * p, 34 + 20 * p)); fling(st, 'fx-chunk', foe - 14, foot - 8, 9, 120, 90, 19) }
  },
  // Bristle dives into the ground, a mound of earth runs across, and he bursts out from underneath.
  dig: {
    quake: true, toss: 52,
    behind ({ paint, t, hero, foot }) { if (t > 0.08) paint.alpha(1 - part(t, 0.9, 1), () => paint.sprite('fx-hole', hero, foot - 4, 62, 26)) },
    hero ({ paint, t, L, base, hero, foe, foot, time }) {
      const x = foe - 30
      if (t < 0.06) { paint.stand(base + '-ready', hero, foot); return true }
      if (t < 0.24) { const p = part(t, 0.06, 0.24); const { ctx } = paint; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, foot + 3); ctx.clip(); paint.stand(base + '-dive', hero, foot + p * p * 88 - arc(part(t, 0.06, 0.12)) * 22); ctx.restore(); for (let i = 0; i < 6; i++) paint.sprite('fx-chunk', hero + Math.cos(i * 1.1 + time / 90) * 34, foot - 12 - Math.abs(Math.sin(i + time / 70)) * 30, 9, 7); return true }
      if (t < L) { const p = part(t, 0.26, L - 0.06); const at = lerp(hero + 26, x + 26, p); for (let i = 1; i < 6; i++) if (at - i * 22 > hero + 20) paint.alpha(0.8 - i * 0.12, () => paint.sprite('fx-mound', at - i * 22, foot - 3, 26 - i * 2, 9)); paint.sprite('fx-mound', at + (p === 1 ? Math.sin(time / 16) * 3 : 0), foot - 12 + Math.sin(time / 40) * 2, 66 + (p === 1 ? 12 : 0), 28 + (p === 1 ? 8 : 0)); return true }
      const p = part(t, L, L + 0.12); if (t < 0.8) { paint.stand(base + '-burst', x, foot + 2 + (1 - p) * 40 - arc(part(t, L, L + 0.2)) * 14); return true }
      const q = part(t, 0.8, 0.95); paint.stand(base + '-ready', lerp(x, hero, q), foot - arc(q) * 30); return true // and one hop back home
    },
    over (st) { const { paint, t, L, foe, foot } = st; const p = part(t, L, L + 0.3); if (p > 0 && p < 1) paint.alpha(1 - p * p, () => paint.sprite('fx-fountain', foe - 6, foot - 58 * arc(Math.min(0.5, p * 2)) - 6, 118, 116 * arc(Math.min(0.5, p * 2)) + 8)); fling(st, 'fx-chunk', foe - 10, foot - 20, 8, 110, 80, 14, 0.36) }
  },
  // Posy's three spells: a quick star, a shower of stars, and a comet out of the night sky.
  dart: {
    pose: t => t > 0.05 && t < 0.6 ? 'cast' : 'ready',
    over (st) {
      const { paint, t, L, hero, foe, foot, farFoot } = st; charge(st, 0.28)
      const p = part(t, 0.32, L); if (p > 0 && p < 1) { for (let i = 6; i >= 0; i--) { const q = p - i * 0.07; if (q > 0) paint.alpha(1 - i * 0.13, () => { const x = lerp(hero + 25, foe - 6, q); const y = lerp(foot - 106, farFoot - 46, q * q); if (i) paint.sprite('ui-sparkle', x, y + Math.sin(i * 2) * 5, 12 - i, 12 - i); else paint.sprite('fx-dart', x, y, 56, 33, 0.22) }) } }
      const z = part(t, L, L + 0.2); if (z > 0 && z < 1) paint.alpha(1 - z, () => paint.sprite('fx-burst', foe, farFoot - 46, 40 + 60 * z, 34 + 50 * z))
    }
  },
  starburst: {
    pose: t => t > 0.05 && t < 0.72 ? 'cast' : 'ready',
    behind: st => night(st, 0.3),
    over (st) {
      const { paint, t, L, hero, foe, foot, farFoot, time } = st; charge(st, 0.32)
      const rise = part(t, 0.3, 0.44); if (rise > 0 && rise < 1) for (let i = 0; i < 5; i++) paint.sprite('fx-star', hero + 25 + (i - 2) * 16 * rise, foot - 106 - rise * (60 + i % 3 * 16), 22, 15, time / 90)
      for (let i = 0; i < 11; i++) { const from = 0.4 + (i * 5 % 11) * 0.022; const p = part(t, from, from + 0.13); if (p > 0 && p < 1) { const x = foe + (i - 5) * 13; for (let k = 1; k < 4; k++) paint.alpha(0.5 / k, () => paint.sprite('ui-sparkle', x - 30 + 30 * p - k * 5, lerp(-24, farFoot - 24, p) - k * 11, 10, 10)); paint.sprite('fx-star', x - 30 + 30 * p, lerp(-24, farFoot - 24, p), 32, 22, p * 5 + i) } }
      const z = part(t, L, L + 0.26); if (z > 0 && z < 1) paint.alpha(1 - z * z, () => paint.sprite('fx-burst', foe, farFoot - 42, 60 + 120 * z, 50 + 100 * z, z * 0.6))
    }
  },
  comet: {
    quake: true, toss: 20,
    pose: t => t > 0.05 && t < 0.76 ? 'cast' : 'ready',
    behind (st) { night(st, 0.8); const { paint, t, time } = st; const seen = Math.min(part(t, 0.06, 0.2), 1 - part(t, 0.8, 0.94)); for (let i = 0; i < 16; i++) paint.alpha(seen * (0.5 + 0.5 * Math.sin(time / 180 + i * 2)), () => paint.sprite('ui-sparkle', 24 + (i * 73) % 316, 30 + (i * 29) % 44, 7, 7)) },
    over (st) {
      const { paint, t, L, foe, farFoot } = st; charge(st, 0.4)
      const p = part(t, 0.28, L); if (p > 0 && p < 1) { const q = p * p; const x = lerp(foe - 210, foe, q); const y = lerp(-60, farFoot - 40, q); const z = 0.45 + q * 0.9; for (let i = 1; i < 6; i++) paint.alpha(0.6 - i * 0.1, () => paint.sprite('dust', x - i * 20 * z - 22, y - i * 15 * z - 16, 13, 13)); paint.sprite('fx-comet', x - 26 * z, y - 22 * z, 101 * z, 82 * z) }
      const z = part(t, L, L + 0.28); if (z > 0 && z < 1) { paint.alpha(1 - z * z, () => paint.sprite('fx-blast', foe, farFoot - 40, 80 + 130 * Math.sqrt(z), 62 + 100 * Math.sqrt(z))); paint.alpha(1 - z, () => paint.sprite('fx-wave', foe, farFoot + 2, 100 + 190 * z, 30)) }
      fling(st, 'fx-star', foe, farFoot - 30, 8, 130, 74, 16)
    }
  },
  // Linnet's volley goes up out of sight and comes down like rain.
  arrows: {
    pose: t => t > 0.1 && t < 0.5 ? 'attack' : 'ready',
    over ({ paint, t, hero, foe, foot, farFoot }) {
      for (let i = 0; i < 5; i++) { const p = part(t, 0.16 + i * 0.045, 0.3 + i * 0.045); if (p > 0 && p < 1) paint.sprite('fx-arrow', hero + 34 + p * 60, foot - 62 - p * 120, 38, 28, -1.85) }
      for (let i = 0; i < 9; i++) { const from = 0.4 + (i * 4 % 9) * 0.024; const p = part(t, from, from + 0.1); const x = foe + (i - 4) * 14; if (p > 0 && p < 1) paint.sprite('fx-arrow', x - 40 + 40 * p, lerp(-20, farFoot - 16, p), 36, 27, 0.35); else if (p === 1 && t < 0.86) paint.alpha(1 - part(t, 0.74, 0.86), () => paint.sprite('fx-arrow', x, farFoot - 9 + (i % 3) * 5, 24, 18, 0.5)) }
    }
  },
  // Crank's cabbage goes up, and up, and comes down with a bang.
  boom: {
    quake: true, toss: 30,
    pose: t => t > 0.08 && t < 0.4 ? 'attack' : 'ready',
    over (st) {
      const { paint, t, L, hero, foe, foot, farFoot } = st
      const puff = part(t, 0.12, 0.34); if (puff > 0 && puff < 1) paint.alpha(1 - puff, () => paint.sprite('ui-boom', hero + 54, foot - 74, 30 + 40 * puff, 26 + 34 * puff))
      const p = part(t, 0.14, L); if (p > 0 && p < 1) paint.sprite('fx-cabbage', lerp(hero + 50, foe, p), lerp(foot - 72, farFoot - 36, p) - arc(p) * 78, 26 + 22 * p, 23 + 20 * p, p * 12)
      const z = part(t, L, L + 0.3); if (z > 0 && z < 1) paint.alpha(1 - z * z, () => paint.sprite('fx-leafboom', foe, farFoot - 42, 70 + 130 * Math.sqrt(z), 52 + 96 * Math.sqrt(z), z * 0.3))
      fling(st, 'petal', foe, farFoot - 34, 10, 150, 80, 12, 0.42)
    }
  },
  // The hero's sword calls one great bolt down.
  bolt: {
    quake: true,
    pose: t => t > 0.08 && t < 0.72 ? 'cheer' : 'ready',
    behind: st => night(st, 0.75),
    over ({ paint, t, L, time, hero, foe, foot, farFoot }) {
      const g = part(t, 0.1, 0.3) * (1 - part(t, L, L + 0.06)); if (g) paint.sprite('fx-charge', hero + 18, foot - 112, 56 * g, 50 * g, time / 200)
      const z = part(t, L - 0.03, L + 0.22); if (z > 0 && z < 1) { paint.alpha(1 - z * z, () => paint.sprite('fx-lightning', foe, farFoot / 2 - 8, 132, farFoot + 26)); paint.alpha(1 - z, () => paint.sprite('fx-wave', foe, farFoot, 60 + 150 * z, 28)) }
    }
  }
}

// ---- the close-up
function duel (frame, paint, shake, bob) {
  const { play: g, time, hint } = frame; const { sprite, stand, alpha, scene, digits } = paint
  const { s, v: b, anim: a } = g; const t = a?.progress ?? 0; const bonk = a?.kind === 'bonk'
  const u = bonk || a?.kind === 'hit' ? b.units.find(x => x.id === a.unit) : mover(b); const m = b.foes[bonk ? a.foe : a?.kind === 'hit' ? a.hits[0].id : b.target]
  const kind = MONSTERS[m.kind].art; const base = skin(s, u.id); const d = TEAM[u.id]; const hit = a?.kind === 'hit'; const miss = a?.kind === 'miss'
  scene(['hillside', 'duel-2', 'duel-3', 'duel-4', 'duel-5'][b.land - 1])
  // fighters
  const act = hit ? a.act : b.act; const show = hit ? SHOW[act === 'strike' && u.id === 'ember' ? 'flap' : act] : null; const L = hit ? a.strike : 0.44 // L: when the blow lands
  const main = hit ? a.hits[0] : null; const popped = hit && (main.pop || main.bubble) && t > L + 0.18
  const knock = hit && t > L && t < L + 0.18 ? arc((t - L) / 0.18) : 0
  const lunge = bonk ? (t < 0.44 ? clamp((t - 0.15) / 0.29) : clamp(1 - (t - 0.5) / 0.35)) : 0
  const magic = ['dart', 'starburst', 'comet'].includes(act); const shot = magic ? 'ui-dart' : d.shot; const far = !!(shot && (hit || miss))
  const dash = (hit || miss) && !far && !show ? (t < 0.44 ? clamp((t - 0.12) / 0.32) : clamp(1 - (t - 0.6) / 0.3)) : 0
  const stage = { paint, t, L, time, base, foe: D.foe, foot: D.foot, farFoot: D.farFoot, hero: D.hero }
  const quake = show?.quake && t > L && t < L + 0.2 ? Math.sin(t * 160) * 4 * (1 - (t - L) / 0.2) : 0
  show?.behind?.(stage)
  const up = show?.toss ? show.toss * arc(clamp((t - L) / 0.2)) : 0
  const mx = D.foe + 10 * knock - lunge * 118 + (bonk ? 0 : Math.sin(time / 500) * 1.5); const my = D.farFoot + lunge * 14 - arc(lunge) * 16 - up + quake
  const hx = D.hero + dash * (miss ? 60 : 104) - (bonk && t > 0.44 && t < 0.7 ? arc((t - 0.44) / 0.26) * 14 : 0); const hy = D.foot - arc(dash) * 24 + quake - (show?.rise ? show.rise(t) : 0)
  alpha(0.45, () => { sprite('shade', D.foe + 10 * knock - lunge * 118, D.farFoot - 1 + lunge * 14, 92, 14); if (!show?.hero) sprite('shade', hx, D.foot - 1, 82 - arc(dash) * 20, 13) })
  if (popped) {
    const p = (t - L - 0.18) / (0.82 - L)
    alpha(1 - p, () => sprite('ui-boom', D.foe, D.farFoot - 38, 60 + 70 * p, 50 + 58 * p))
    for (let i = 0; i < 10; i++) sprite(['petal', 'dust', 'petal', 'dust', 'dust'][b.land - 1], D.foe + Math.cos(i * 2.4) * p * 70, D.farFoot - 34 + Math.sin(i * 2.4) * p * 48 - arc(p) * 24)
    if (main.pop && p > 0.2) sprite('ui-coin', D.foe, D.farFoot - 40 - arc(p) * 34)
    if (main.bubble) alpha(p, () => stand(kind + '-ready', D.foe, D.farFoot))
  } else {
    const flicker = knock && Math.floor(time / 45) % 2
    alpha(flicker ? 0.55 : 1, () => stand(`${kind}-${bonk && t > 0.15 && t < 0.62 ? 'bonk' : 'ready'}`, mx, my))
    if (m.bubbles) alpha(0.6, () => sprite('ui-bubble', D.foe, D.farFoot - 50, 126, 126))
  }
  const hurtNow = bonk && t > 0.44
  const cheer = (hit && t > Math.max(0.72, L + 0.24) && popped) || a?.kind === 'smile'
  const swing = (hit || miss) && t > 0.16 && t < 0.6
  const pose = cheer ? 'cheer' : show?.pose ? show.pose(t, L) : swing ? (u.id === 'posy' ? (magic ? 'cast' : 'bonk') : 'attack') : 'ready'
  if (show?.hero && show.hero(stage)) { /* it has drawn the friend itself */ } else if (hurtNow && a.dizzy && t > 0.7) stand(base + '-ready', hx - 10, D.foot + 6, -1.2)
  else if (u.id === 'rowan' && base.endsWith('-0') && !bonk && !show && (hit || miss) && t < 0.92) stand(t < 0.13 ? 'coil' : t < 0.26 ? 'rise' : t < 0.38 ? 'crest' : t < 0.52 ? 'cut' : t < 0.66 ? 'land' : 'crest', hx, hy, miss && swing ? arc((t - 0.16) / 0.44) * 0.5 : 0)
  else alpha(hurtNow && t < 0.68 && Math.floor(time / 45) % 2 ? 0.5 : 1, () => stand(`${base}-${pose}`, hx, hy - (cheer ? Math.abs(Math.sin(time / 120)) * 6 : 0), miss && swing ? arc((t - 0.16) / 0.44) * 0.4 : 0))
  if (far && !show && t > 0.2 && t < (miss ? 0.75 : 0.46)) {
    const p = (t - 0.2) / 0.26; const y = lerp(D.foot - 56, D.farFoot - 42, p) - arc(clamp(p)) * 16 - (miss ? p * 26 : 0)
    sprite(shot, lerp(D.hero + 44, D.foe - 16, p), y, ...(u.id === 'ember' ? [30, 40, 0] : u.id === 'linnet' ? [34, 25, -0.7] : magic ? [34, 21, 0] : [30, 27, p * 5]))
  }
  show?.over?.(stage)
  if ((hit || (bonk && a.loss)) && t >= L && t < L + 0.18) { const p = (t - L) / 0.18; const z = 26 + 42 * arc(p); sprite('impact', bonk ? hx + 14 : D.foe - 10, (bonk ? D.foot : D.farFoot) - 42 - up, z, z) }
  // hearts: the monster's over its head, the friend's in the near corner
  const lost = clamp((t - L) / 0.18); const foeHp = main ? (popped && main.bubble ? m.max : Math.round(main.before - main.loss * lost)) : m.hp
  const own = bonk ? Math.round(a.before - a.loss * lost) : u.hp
  paint.panel(214, 3, 110, 21); sprite('heart', 226, 13); digits(foeHp, m.max > 99 ? 247 : 243, 13, 'm'); paint.bar(m.max > 99 ? 264 : 256, 13, m.max > 99 ? 52 : 60, foeHp / m.max)
  paint.panel(36, 3, 96, 21); sprite('heart', 48, 13); digits(own, 64, 13, 'm'); paint.bar(78, 13, 46, own / u.max)
  if (hit && t > L) { const n = String(a.value).length * (a.value > 99 ? 17 : 13); paint.panel(D.foe - n / 2 - 21, 29 - lost * 3, n + 34, 25); sprite('subtract', D.foe - n / 2 - 9, 42 - lost * 3, 10, 5); digits(a.value, D.foe + 6 + (a.value > 99 ? 2 : 0), 42 - lost * 3) }
  if (hit && a.hits.length > 1 && t > L + 0.06) a.hits.slice(1, 5).forEach((h, i) => { const k = MONSTERS[b.foes[h.id].kind].art; stand(`${k}-${h.pop && t > L + 0.24 ? 'hop' : 'map'}`, 178 + i * 30, 84); sprite('impact', 178 + i * 30, 72, 24, 22) })
  if (bonk) return
  // the sum, each number under the one it belongs to
  const q = g.s.battle && !a ? g.s.battle.q : b.q; if (!q) return
  sprite('sumstrip', W / 2, D.strip, 310, 34)
  const behind = (name, x) => { const [w, h] = paint.art.size(name); const k = 31 / Math.max(w, h); alpha(0.32, () => sprite(name, x, D.strip, w * k, h * k)) } // faint, under its number
  if (!q.second) behind(member(s, u.id).weapon ? `${d.gear}-${member(s, u.id).weapon}` : 'blade', D.a)
  behind(q.op === '+' ? 'buckler' : q.op === '-' ? 'pw-shield' : q.op === '/' ? 'pw-split' : 'pw-crack', D.b)
  digits(q.a, D.a, D.strip); const sign = { '+': 'add', '-': 'subtract', x: 'multiply', '/': 'divide' }[q.op]; const [sw, sh] = paint.art.size(sign); const z = g.heard ? 1 + 0.45 * arc(clamp((time - g.heard) / 450)) : 1; sprite(sign, D.op, D.strip, sw * z, sh * z); digits(q.b, D.b, D.strip)
  sprite('equals', D.equals, D.strip); sprite('answerline', D.result, D.strip + 13, 34, 3)
  if (a && !miss) digits(a.value, D.result, D.strip - 1); else if (q.preview || miss) digits(miss ? a.value : q.tiles[q.index], D.result, D.strip - 1)
  if (hit || a?.kind === 'smile') return
  count(paint, q)
  const broad = q.tiles.some(v => v > 99); const wide = broad ? 68 : 46; const tall = 28 // three figures need a wider tile
  if (miss) { const y = D.row + t * 34; alpha(1 - t, () => { paint.panel(W / 2 - wide / 2, y - tall / 2, wide, tall); digits(a.value, W / 2, y) }); return }
  q.tiles.forEach((value, i) => {
    const on = i === q.index; const x = (q.tiles.length === 3 ? (broad ? D.broad : D.tiles) : broad ? D.pairs : D.pair)[i] + shake
    paint.panel(x - wide / 2, D.row - tall / 2, wide, tall, on ? 'chosen' : 'tile'); digits(value, x, D.row)
    if (on) sprite('pointer', x - wide / 2 - 8 - bob, D.row, 12, 9, -Math.PI / 2)
  })
  if (hint?.target === 'answer') { if (!broad) { sprite('back', 56, D.row); sprite('arrow', 73, D.row) } sprite('button', broad ? 322 : 300, D.row) }
}
// ---- the sum as things to count: single blocks in rows of five, two rows to a ten. Bigger numbers use plates marked 10 and 100.
const CUBES = [[17, ''], [14, '-m'], [11, '-s'], [9, '-xs']]
const broadOf = n => Math.floor(n / 10) * 5 + Math.min(5, n % 10) // how many blocks wide a number is
const spanOf = (n, z) => broadOf(n) * z + (Math.ceil(n / 10) - 1) * 5
const sizeFor = (room, list, gaps) => CUBES.find(([z]) => list.reduce((w, n) => w + spanOf(n, z), gaps) <= room)
function cubes (paint, n, x, y, [z, tag], kind, gone = 0) { // from the left edge, the last few crossed out
  for (let i = 0; i < n; i++) { const ten = Math.floor(i / 10); paint.sprite(`cube-${i >= n - gone ? 'x' : kind}${tag}`, x + ten * (5 * z + 5) + (i % 5 + 0.5) * z, y + (Math.floor(i % 10 / 5) - (n > 5 ? 0.5 : 0)) * z, z, z) }
  return spanOf(n, z)
}
const plateWide = { 100: 37, 10: 27 }
const split = n => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10]
const piecesWide = ([h, t, o]) => Math.ceil(h / 2) * 37 + (h && t + o ? 4 : 0) + Math.ceil(t / 2) * 27 + (t && o ? 5 : 0) + (o ? spanOf(o, 14) : 0)
function pieces (paint, [h, t, o], x, y, kind, less = 0, gone = 0) { // hundreds, tens and ones, from the left edge; the last few tens and ones crossed out
  for (const [size, many, rest] of [[100, h, t + o], [10, t, o]]) {
    const w = plateWide[size]
    for (let i = 0; i < many; i++) { const px = x + Math.floor(i / 2) * w + w / 2; const py = y + (many > 1 ? (i % 2 ? 9 : -9) : 0); if (size === 10 && i >= many - less) paint.sprite('cube-x', px, py, w - 1, 17); else { paint.sprite('plate-' + size, px, py, w - 1, 17); paint.digits(size, px, py, 'm') } }
    x += Math.ceil(many / 2) * w + (many && rest ? size === 100 ? 4 : 5 : 0)
  }
  if (o) cubes(paint, o, x, y, CUBES[1], kind, gone)
}
export function count (paint, { a, op, b }) {
  const [px, py, pw, ph] = D.count; const { ctx, sprite, digits, panel } = paint; const y = py + ph / 2; const room = pw - 18; panel(px, py, pw, ph)
  const fit = (wide, draw) => { const k = Math.min(1, room / wide); ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k); draw(-wide / 2); ctx.restore() }
  if (op === '/') { // easy rows of the same number to start from
    const rows = [2, 3, 5, 10, 20, 50].filter(k => k <= a / b).slice(-3)
    rows.forEach((k, i) => { const x = W / 2 + (i - (rows.length - 1) / 2) * 99; panel(x - 48, y - 14, 96, 28); digits(k, x - 33, y, 'm'); sprite('multiply', x - 18, y, 9, 9); digits(b, x - 6, y, 'm'); sprite('equals', x + 9, y, 9, 6); digits(k * b, x + 30, y, 'm') }); return
  }
  if (op === 'x') { // so many groups of the same number, one color and then the other
    const parts = split(a); const each = piecesWide(parts); const all = each * b + (b - 1) * 14
    if (a > 9 && all <= room * 1.1) return fit(all, at => { for (let i = 0; i < b; i++) pieces(paint, parts, at + i * (each + 14), 0, i % 2 ? 'b' : 'a') })
    const gap = b < 5 ? 11 : 6; const gaps = (b - 1) * gap; const size = a < 10 && b < 6 && sizeFor(room + 4, Array(b).fill(a), gaps)
    if (size) { let x = W / 2 - (b * spanOf(a, size[0]) + gaps) / 2; for (let i = 0; i < b; i++) x += cubes(paint, a, x, y, size, i % 2 ? 'b' : 'a') + gap; return }
    const top = b > 5 ? Math.ceil(b / 2) : b; for (let i = 0; i < b; i++) { const line = i < top ? top : b - top; const x = W / 2 + (i % top - (line - 1) / 2) * 56; const at = y + (b > 5 ? (i < top ? -9.5 : 9.5) : 0); if (b > 5) sprite('plate-n', x, at, 50, 18); else panel(x - 25, y - 15, 50, 30); digits(a, x, at, b > 5 ? 'm' : 'n') } return
  }
  if (op === '-') {
    const size = sizeFor(room, [a], 0); if (size && size[0] > 13) { cubes(paint, a, W / 2 - spanOf(a, size[0]) / 2, y, size, 'a', b); return }
    if (a < 100) { // tens and ones, with a ten opened into single blocks when there are not enough to take away
      const [, t, o] = split(a); const [, tens, ones] = split(b); const open = o < ones ? 1 : 0; const parts = [0, t - open, o + open * 10]
      return fit(piecesWide(parts), at => pieces(paint, parts, at, 0, 'a', tens, ones))
    }
  }
  if (a > 99 || b > 99) { // hundreds, tens and ones, one number above the other
    sprite(op === '-' ? 'subtract' : 'add', px + 20, y, 15, op === '-' ? 6 : 15)
    ;[a, b].forEach((n, i) => { const [h, t, o] = split(n); const at = y + (i ? 9.5 : -9.5); if (h) { sprite('plate-100', px + 64, at, 52, 18); digits(h * 100, px + 64, at, 'm') } if (t) { sprite('plate-10', px + 118, at, 42, 18); digits(t * 10, px + 118, at, 'm') } for (let k = 0; k < o; k++) sprite(`cube-${i ? 'b' : 'a'}-m`, px + 157 + k * 14 + (k > 4 ? 6 : 0), at, 14, 14) }); return
  }
  const size = op === '+' && sizeFor(room, [a, b], 34); const small = size && size[0] > 13; const [p, q] = [split(a), split(b)]
  const wa = small ? spanOf(a, size[0]) : piecesWide(p); const wb = small ? spanOf(b, size[0]) : piecesWide(q)
  fit(wa + wb + 28, at => {
    if (small) { cubes(paint, a, at, 0, size, 'a'); cubes(paint, b, at + wa + 28, 0, size, 'b') } else { pieces(paint, p, at, 0, 'a'); pieces(paint, q, at + wa + 28, 0, 'b') }
    sprite(op === '-' ? 'subtract' : 'add', at + wa + 14, 0, 15, op === '-' ? 6 : 15)
  })
}

// ---- screens
function levelUp (frame, paint) {
  const { play: g } = frame; const { s, anim: a } = g; const p = a.progress; const m = member(s, a.id)
  paint.panel(82, 58, 196, 122)
  const base = skin(s, a.id); paint.portrait(base + '-cheer', 136, 174 - arc((p * 2) % 1) * 6, 98)
  paint.sprite('ui-xp', 202, 86, 26, 21); paint.digits(p > 0.35 ? a.to : a.from, 238, 86)
  const now = stats(m); const then = stats({ ...m, lv: a.from })
  Object.entries(STATS).forEach(([key, icon], i) => {
    const x = 196 + (i % 2) * 42; const y = 122 + Math.floor(i / 2) * 32; const more = now[key] > then[key]; const z = 14 + arc(p) * 6
    paint.sprite(icon, x, y - 6, ...small(paint, icon, 17)); paint.digits(now[key], x + 18, y - 6, 'm'); if (more) paint.sprite('ui-sparkle', x + 18, y - 20, z, z)
  })
  for (let i = 0; i < 10; i++) paint.sprite('dust', 180 + Math.cos(i * 0.63) * (70 + p * 60), 118 + Math.sin(i * 0.63) * (50 + p * 40))
}
function spoils (frame, paint, shake, bob) { // one friend's page at a time, and what went into the bag
  const { play: g, time } = frame; const { s, tally } = g; const { sprite, digits, alpha } = paint
  const list = s.spoils.team; const old = list[tally.index]; const m = member(s, old.id); const t = time - tally.since
  const got = learned(old, m); const p = clamp((t - TALLY.from) / (TALLY.full - TALLY.from)); const so = Math.round(got * p)
  const lv = Math.min(m.lv, old.lv + Math.floor((old.xp + so) / GROW.level)); const grew = m.lv > old.lv && p === 1
  const pop = clamp((t - TALLY.full) / 500); const calm = clamp((t - TALLY.full - 900) / 500) // the rise lands, then its number fades back
  paint.scene('victory'); paint.panel(22, 4, 316, 138)
  paint.portrait(`${skin(s, m.id)}-${grew ? 'cheer' : 'ready'}`, 83, 134 - (grew ? Math.abs(Math.sin(time / 170)) * 4 : 0), 116, 107)
  paint.word(called(s, m.id), 84, 15, 's', 112)
  // level, and the bar filling
  sprite('ui-xp', 156, 25, 22, 18); digits(lv, 190, 25); if (canPromote(m) && p === 1) sprite('crown', 226, 24)
  sprite('ui-sparkle', 262, 25, 15, 15); sprite('add', 278, 25, 10, 10); digits(so, 302, 25, 'm')
  paint.bar(146, 48, 176, m.lv >= GROW.top && lv === m.lv ? 1 : ((old.xp + so) % GROW.level) / GROW.level)
  // stats, before and after
  const then = stats({ ...m, lv: old.lv }); const now = stats(m);
  for (const [key, x, y] of [['hearts', 156, 80], ['power', 260, 80], ['steps', 156, 114], ['guard', 260, 114]]) {
    const icon = STATS[key]
    const up = grew ? now[key] - then[key] : 0
    if (key === 'hearts') sprite(icon, x, y, 18, 16); else sprite(icon, x, y)
    digits(up ? now[key] : then[key], x + 32, y - (up ? arc(pop) * 7 : 0))
    if (up) { alpha(1 - 0.55 * calm, () => { sprite('add', x + 56, y + 1, 9, 9); digits(up, x + 66, y + 1, 'm') }); alpha(1 - calm, () => sprite('ui-sparkle', x + 32, y - 14 - pop * 6, 14, 14)) }
  }
  if (grew && calm < 1) for (let i = 0; i < 10; i++) alpha(1 - calm, () => sprite('dust', 82 + Math.cos(i * 0.63) * (34 + pop * 30), 78 + Math.sin(i * 0.63) * (34 + pop * 28)))
  // whose page this is
  if (list.length > 1) list.forEach((f, i) => { const x = W / 2 + (i - (list.length - 1) / 2) * 24 + (i === tally.index ? shake : 0); sprite(i === tally.index ? 'chosen' : 'tile', x, 155, 23, 23); alpha(i > tally.index ? 0.55 : 1, () => sprite('face-' + f.id, x, 155, 19, 18)) })
  // the bag
  paint.panel(62, 170, s.spoils.quest ? 246 : 236, 64); sprite('ui-bag', 94, 202, 44, 38)
  sprite('coin-big', 138, 202); digits(tally.index ? s.spoils.coins : Math.round(s.spoils.coins * p), 172, 202)
  if (s.spoils.quest) { const it = 'q-' + QUEST[s.spoils.quest - 1].item; const [w, h] = paint.art.size(it); const z = 1.5 + arc(p) * 0.4; for (let i = 0; i < 6; i++) sprite('ui-sparkle', 218 + Math.cos(time / 400 + i) * 26, 202 + Math.sin(time / 400 + i) * 22, 9, 9); sprite(it, 218, 202, w * z, h * z) }
  Object.entries(s.spoils.items || {}).slice(0, s.spoils.quest ? 1 : 2).forEach(([k, n], i) => { if (s.spoils.quest) i = 1
     const q = tally.index ? 1 : p; alpha(q, () => { const [w, h] = paint.art.size(GOODS[k].art); const z = 30 / Math.max(w, h); sprite(GOODS[k].art, 222 + i * 40, 202 - arc(q) * 12, w * z, h * z); sprite('add', 246 + i * 40, 208, 9, 9); digits(n, 258 + i * 40, 208, 'm') })
  })
  turner(paint, g, PAGE[0] + shake, PAGE[1] - bob)
}
function story (frame, paint, shake, bob) {
  const { play: g, time } = frame; const { s, page } = g
  if (page.sail) voyage(frame, paint, s, page, time - g.since)
  else if (page.gift) freed(frame, paint, page.gift)
  else if (page.view) { const p = clamp((time - g.since - 500) / 5200); const q = p * p * (3 - 2 * p); const f = placeOf(s); const [x, s0] = [spots(f, 'X')[0], spots(f, 'S')[0]]; roam({ ...frame, hint: null }, paint, 0, [lerp(col(f, x), col(f, s0), q), lerp(row(f, x), row(f, s0), q)]) } else if (page.pic) { paint.scene(page.pic); if (page.named) nameplate(paint, s, W / 2, 218) }
  else {
    const n = s.scene.n; const { at } = PLACES[`battle-${n}`]; paint.place(`battle-${n}`, Math.round(-(at[2] - W) * (0.5 + 0.5 * Math.sin(time / 4000))), Math.round((H - at[3]) / 2))
    speech(paint, page.face, page.shows, time)
  }
  turner(paint, g, PAGE[0] + shake, (page.face ? 156 : PAGE[1]) - bob)
}
const FREE = [3, 5, 8, 10] // the battles that free the four season sprites
const spriteHome = [[-62, -58], [34, -76], [-108, -26], [78, -48]] // where each flies beside the boat
function voyage (frame, paint, s, page, t) { // across the sea, with every sprite freed so far flying alongside
  const { time } = frame; const long = page.long ? 9500 : 4200
  const p = clamp(t / long); const q = page.back ? 1 - p : p; const x = lerp(84, 626, q * q * (3 - 2 * q) * 0.35 + q * 0.65); const cx = Math.round(clamp(W / 2 - x, -W, 0))
  paint.place('sail-' + page.sail, cx, 0)
  const y = 196 + Math.sin(time / 420) * 3; const way = page.back ? -1 : 1
  FREE.forEach((n, i) => {
    if (s.won < n) return
    const fx = cx + x + spriteHome[i][0] * way + Math.sin(time / 700 + i * 2) * 14; const fy = y + spriteHome[i][1] - 26 + Math.sin(time / 380 + i * 1.7) * 9
    for (let k = 1; k < 5; k++) paint.alpha(0.7 - k * 0.14, () => paint.sprite(['petal', 'dust', 'petal', 'dot'][i], fx - way * (16 + k * 10), fy + Math.sin(time / 200 + k + i) * 5, 8 - k, 8 - k))
    paint.stand('sprite-' + (i + 1), fx, fy + 18, 0, !!page.back)
  })
  for (let k = 0; k < 5; k++) paint.alpha(0.5 - k * 0.09, () => paint.sprite('dot', cx + x - way * (46 + k * 13), y - 3 + Math.sin(time / 160 + k) * 2, 7, 4))
  paint.stand('ship', cx + x, y, 0, !!page.back)
}
function freed (frame, paint, n) { // one more sprite free: the four of them, and how this one helps from now on
  const { play: g, time } = frame; const { sprite, stand, alpha, digits } = paint; const at = FREE.indexOf(n); const t = time - g.since; const p = clamp(t / 1300)
  paint.scene('victory')
  FREE.forEach((_, i) => {
    const x = 68 + i * 75; paint.panel(x - 33, 8, 66, 62, i === at ? 'chosen' : 'tile')
    if (i < at) stand('sprite-' + (i + 1), x, 58 + Math.sin(time / 380 + i) * 3); else if (i > at) alpha(0.35, () => sprite('ui-bubble', x, 39, 44, 44)) // still in its globe
  })
  const home = 68 + at * 75; const a = p * 7; const wide = (1 - p) * 90 // round and round, and up to its own place
  for (let i = 0; i < 12; i++) alpha(1 - p * 0.4, () => sprite(i % 2 ? 'ui-sparkle' : 'dust', lerp(180, home, p) + Math.cos(i * 0.53 + time / 500) * (24 + 16 * p), lerp(130, 40, p) + Math.sin(i * 0.53 + time / 500) * (20 + 12 * p), 9, 9))
  stand('sprite-' + (at + 1), lerp(180, home, p) + Math.sin(a) * wide, lerp(150, 58, p) + Math.cos(a) * wide * 0.4 + (p === 1 ? Math.sin(time / 300) * 3 : 0))
  if (p < 1) return
  paint.panel(60, 92, 240, 92); const y = 138; const help = HELP[at + 1]; const gift = LEVELS[g.s.level]?.[at + 1].gift
  sprite('sprite-' + (at + 1), 98, y, 60, 50); sprite('arrow', 142, y); sprite(STATS.power, 178, y, ...paint.art.size(STATS.power).map(v => v * 1.6))
  if (gift) { sprite(gift[0], 214, y, 18, 18); digits(gift[1], 254, y) } else if (help) { sprite('add', 214, y, 18, 18); digits(help, 250, y) } else if (at === 2) { sprite('multiply', 214, y); digits(3, 250, y) } else { sprite('multiply', 208, y); sprite('pw-crack', 236, y); sprite('ui-sparkle', 268, y, 22, 22) }
}
export const called = (s, id) => id === 'rowan' ? heroName(s) : id === 'crank' ? 'OLD CRANK' : id.toUpperCase() // what a friend's page says at the top
function nameplate (paint, s, x, y) { const name = heroName(s); const w = paint.span(name) + 27; paint.panel(x - w / 2, y - 16, w, 32); paint.word(name, x, y) }
// ---- before a game
function naming (frame, paint, shake) {
  const { play: g, time } = frame; const { text, at } = g.naming; const { sprite, panel, word } = paint
  paint.scene('hillside'); panel(70, 6, 220, 36); word(text, W / 2, 24)
  if (time % 900 < 560 && text.length < 10) { const w = text ? paint.span(text) : 0; sprite('answerline', W / 2 + w / 2 + 9, 33, 13, 3) }
  for (let i = 0; i < LETTERS.length + 2; i++) {
    const on = i === at; const x = 63 + (i % 7) * 39 + (on ? shake : 0); const y = 70 + Math.floor(i / 7) * 45
    panel(x - 18, y - 19, 36, 39, on ? 'chosen' : 'tile')
    if (i < LETTERS.length) word(LETTERS[i], x, y); else sprite(i === LETTERS.length ? 'ui-erase' : 'ui-tick', x, y)
  }
  sprite('button', 326, 216)
}
// How big should the numbers be? Three signs, each with sums from its own first and later lands.
const TASTE = [[[3, 'add', 2], [7, 'subtract', 4]], [[8, 'add', 7], [47, 'subtract', 18]], [[36, 'add', 48], [9, 'multiply', 7]]]
function levels (frame, paint, shake, bob) {
  const { play: g, time } = frame; const { at } = g.choice; const { sprite, stand, panel, digits } = paint
  paint.scene('hillside')
  TASTE.forEach((sums, i) => {
    const on = i === at; const x = 74 + i * 106 + (on ? shake : 0); panel(x - 49, 26, 98, 178, on ? 'chosen' : 'tile')
    stand('lv-' + (i + 1), x, 106 - (on ? Math.abs(Math.sin(time / 260)) * 5 : 0))
    sums.forEach(([a, sign, b], r) => { const y = 136 + r * 36; panel(x - 41, y - 15, 82, 30); const [w, h] = paint.art.size(sign); digits(a, x - 24, y, 'm'); sprite(sign, x, y, w * 0.72, h * 0.72); digits(b, x + 24, y, 'm') })
    if (on) { sprite('pointer', x, 16 - bob, 13, 10); sprite('button', x + 38, 206) }
  })
}
function saves (frame, paint, shake, bob) {
  const { play: g, time } = frame; const { s, pick: p } = g; const { sprite, panel, digits, alpha } = paint; const all = games(s)
  paint.scene('hillside')
  const on = p.row === 'name'; panel(82, 5, 196, 34, on ? 'chosen' : 'tile'); paint.word(heroName(s), 170 + (on ? shake : 0), 22); sprite('ui-quill', 262, 21 - (on ? bob : 0))
  if (g.pairs) { const lit = p.row === 'friends'; panel(288, 3, 48, 38, lit ? 'chosen' : 'tile'); if (g.pal) { buddy(paint, g.pal.slot, 310 + (lit ? shake : 0), 22, 28); sprite('pal-' + (1 - g.pal.me), 325, 32, 14, 14) } else sprite(g.parted ? 'ui-offline' : 'ui-friends', 312 + (lit ? shake : 0), 22 - (lit ? bob : 0)) }
  all.forEach((game, i) => {
    const here = i === p.at; const lit = here && p.row === 'game'; const x = 74 + i * 106 + (lit ? shake : 0); const y = 114
    panel(x - 49, y - 62, 98, 124, lit ? 'chosen' : 'tile')
    if (!game) { sprite('ui-new', x, y - (lit ? bob : 0)); return }
    const { ctx } = paint; ctx.save(); ctx.beginPath(); ctx.rect(x - 41, y - 54, 82, 55); ctx.clip(); paint.place('town-' + game.land, x - 41 - 210, y - 54 - 60); ctx.restore()
    sprite('face-rowan', x, y - 22 - (lit ? bob : 0))
    const hero = game.team[0]; sprite('ui-xp', x - 24, y + 17); digits(hero.lv, x + 8, y + 17)
    sprite('ui-coin', x - 24, y + 44); digits(game.coins, x + 6, y + 44, 'm')
    if (game.won >= CONTENT.length) sprite('crown', x + 34, y + 17)
    sprite('lv-' + (game.level + 1), x + 32, y - 14, ...small(paint, 'lv-' + (game.level + 1), 24))
    const bin = here && p.row === 'bin'; panel(x - 18, 184, 36, 38, bin ? 'chosen' : 'tile'); alpha(bin ? 1 : 0.6, () => sprite('ui-bin', x + (bin ? shake : 0), 203 - (bin ? bob : 0)))
  })
  if (!p.ask) return sprite('button', PAGE[0] + 8, PAGE[1] - bob)
  alpha(0.55, () => sprite('shade', W / 2, H / 2, W * 1.6, H * 1.8)); panel(80, 62, 200, 116)
  for (const yes of [false, true]) {
    const x = yes ? 230 : 130; const lit = p.yes === yes; panel(x - 38, 78, 76, 84, lit ? 'chosen' : 'tile'); sprite(yes ? 'ui-bin' : 'face-rowan', x + (lit ? shake : 0), 120 - (lit ? bob : 0), yes ? 48 : null, yes ? 52 : null)
    if (lit) sprite('button', x + 34, 160)
  }
}
function speech (paint, who, shows, time) {
  const [x, y, w, h] = TALK.bubble; const [fx, fy] = TALK.face
  paint.panel(fx - 32, fy - 28, 64, 56); paint.sprite('face-' + who, fx, fy, null, null, Math.sin(time / 300) * 0.03)
  paint.panel(x, y, w, h)
  shows.forEach((name, i) => { const [iw, ih] = PLACES[name] ? [66, 44] : paint.art.size(name); const cx = x + w / 2 + (i - (shows.length - 1) / 2) * 62; const cy = y + h / 2 + Math.sin(time / 260 + i) * 2
    if (PLACES[name]) { paint.ctx.save(); paint.ctx.beginPath(); paint.ctx.rect(cx - 33, y + 6, 66, 44); paint.ctx.clip(); paint.ctx.translate(cx - 33, y + 6); paint.ctx.scale(66 / 360, 44 / 240); paint.place(name); paint.ctx.restore() } else { const k = Math.min(1.5, 44 / ih, 58 / iw); paint.sprite(name, cx, cy, iw * k, ih * k) } })
}
function roster (paint, s, index, y, mark, shake) { // the friends in a row, for shops, the shrine and the team page
  const n = s.team.length; const gap = Math.min(40, 304 / n)
  s.team.forEach((m, i) => {
    const x = W / 2 + (i - (n - 1) / 2) * gap + (i === index ? shake : 0); paint.panel(x - 17, y - 17, 34, 38, i === index ? 'chosen' : 'tile')
    paint.alpha(mark && !mark(m) ? 0.45 : 1, () => paint.stand(skin(s, m.id) + '-front', x, y + 15))
    if (mark && mark(m)) paint.sprite('ui-sparkle', x + 11, y - 13, 13, 13)
  })
  return W / 2 + (index - (n - 1) / 2) * gap
}
function purse (paint, s) { paint.panel(266, 4, 66, 24); paint.sprite('ui-coin', 280, 16); paint.digits(s.coins, 306, 16, 'm') }
function price (paint, s, cost, x, y) { paint.alpha(s.coins >= cost ? 1 : 0.4, () => { paint.sprite('ui-coin', x - 12, y); paint.digits(cost, x + 8, y, 'm') }) }
const PLAIN = { ...STATS, reach: 'ui-target' }
export function perk (paint, m, n, x, y) { // what a promotion brings, in pictures
  const gain = m.path.length ? TEAM[m.id].second[n] : TEAM[m.id].first[n]; const [key, by] = Object.entries(gain)[0]
  const spell = SPELL[TEAM[m.id].spells.at(-1)]
  if (TEAM[m.id].twists) { const t = SPELL[TEAM[m.id].twists[m.path.length + 1][n]]; paint.sprite(t, x - 36, y); paint.sprite('add', x - 14, y, 11, 11); if (PLAIN[key]) { paint.sprite(PLAIN[key], x + 10, y, ...small(paint, PLAIN[key], 20)); paint.sprite('add', x + 28, y, 9, 9); paint.digits(by, x + 42, y, 'm') } else { paint.sprite(spell, x + 12, y); paint.sprite(key === 'far' ? 'arrow' : 'pw-team', x + 38, y, ...small(paint, key === 'far' ? 'arrow' : 'pw-team', 20)) } return }
  if (key === 'bonus' || key === 'uses') { paint.sprite(spell, x - 38, y, ...small(paint, spell, 24)); paint.sprite(key === 'uses' ? 'ui-sparkle' : STATS.power, x - 8, y); paint.sprite('add', x + 16, y); paint.digits(by, x + 36, y); return }
  if (PLAIN[key]) { paint.sprite(PLAIN[key], x - 28, y, ...(key === 'hearts' ? [22, 20] : small(paint, PLAIN[key], 24))); paint.sprite('add', x + 4, y); paint.digits(by, x + 28, y); return }
  const more = { soothe: 'heart', many: spell, wide: spell, all: 'pw-team', around: 'ui-boom', behind: 'ui-boom', far: 'arrow' }[key]
  paint.sprite(spell, x - 26, y, ...small(paint, spell, 26)); paint.sprite(key === 'far' ? 'arrow' : 'add', x + 2, y); paint.sprite(more, x + 28, y, key === 'far' ? null : 22, key === 'far' ? null : 22)
}
function shops (frame, paint, shake, bob) {
  const { play: g, time, hint } = frame; const { s, shop } = g; const joy = shop.joy != null && time - shop.joy < 900 ? (time - shop.joy) / 900 : 0
  paint.scene({ weapons: 'shop-weapon', goods: 'shop-item', shrine: 'shrine' }[shop.kind]); purse(paint, s)
  if (shop.kind === 'weapons') {
    const m = s.team[shop.index]; const deal = nextGear(s, m); const gear = TEAM[m.id].gear; const st = stats(m)
    paint.panel(84, 112, 192, 46)
    paint.sprite(m.weapon ? `${gear}-${m.weapon}` : 'blade', 102, 135); paint.sprite(STATS.power, deal ? 170 : 170, 135); paint.digits(st.power, 190, 135)
    if (deal) { paint.sprite('arrow', 124, 135); paint.sprite(`${gear}-${deal.tier}`, 146, 135); paint.sprite('add', 206, 136, 9, 9); paint.digits(1, 216, 136, 'm'); price(paint, s, deal.price, 252, 135) } else paint.sprite('crown', 236, 135)
    paint.sprite('pointer', roster(paint, s, shop.index, 190, m => !!nextGear(s, m) && s.coins >= nextGear(s, m).price, shake), 166 - bob)
  } else if (shop.kind === 'goods') {
    if (shop.wear) {
      const good = GOODS[shop.wear]; paint.panel(130, 112, 100, 46); paint.sprite(good.art, 156, 135); price(paint, s, good.price, 200, 135)
      paint.sprite('pointer', roster(paint, s, shop.who, 190, m => m.worn !== shop.wear, shake), 166 - bob)
    } else {
      const list = goodsHere(s.land); const name = list[shop.index]; const good = GOODS[name]
      paint.panel(96, 110, 168, 50) // what it does, as a little picture sum
      paint.sprite(good.art, 122, 135); paint.sprite('arrow', 152, 135)
      if (good.heal) { paint.sprite('add', 178, 135); for (let i = 0; i < (good.heal > 9 ? 6 : 4); i++) paint.sprite('heart', 198 + (i % 3) * 13, 130 + Math.floor(i / 3) * 11) }
      if (good.wake) { paint.stand('rowan-0-front', 192, 148, 1.3); paint.sprite('arrow', 212, 135); paint.stand('rowan-0-front', 238, 148) }
      if (good.power) { paint.sprite('ui-strike', 180, 135); paint.sprite('add', 206, 135); paint.digits(good.power, 228, 135) }
      if (good.steps) { paint.sprite(STATS.steps, 184, 135); paint.sprite('add', 208, 135); paint.digits(1, 228, 135) }
      if (good.guard) { paint.sprite(STATS.guard, 184, 135); paint.sprite('add', 208, 135); paint.digits(1, 228, 135) }
      const n = list.length
      list.forEach((k, i) => {
        const x = W / 2 + (i - (n - 1) / 2) * 49 + (i === shop.index ? shake : 0); paint.panel(x - 23, 172, 46, 56, i === shop.index ? 'chosen' : 'tile')
        const [iw, ih] = paint.art.size(GOODS[k].art); const z = Math.min(1, 30 / iw); paint.sprite(GOODS[k].art, x, 188, iw * z, ih * z); price(paint, s, GOODS[k].price, x, 214)
        if (!GOODS[k].worn && s.bag[k]) paint.digits(s.bag[k], x + 14, 180, 'm')
        if (i === shop.index) paint.sprite('pointer', x, 165 - bob)
      })
    }
  } else if (shop.choosing) {
    const m = s.team[shop.index]
    for (const n of [0, 1]) paint.panel(n ? 184 : 52, 34, 124, 172, shop.choice === n ? 'chosen' : 'tile')
    for (const n of [0, 1]) {
      const next = { ...m, path: [...m.path, n] }; const x = n ? 240 : 108; const on = shop.choice === n
      paint.portrait(`${m.id}-${look(next)}-${on ? 'cheer' : 'ready'}`, n ? 246 : 114, 156 - (on ? Math.abs(Math.sin(time / 170)) * 5 : 0))
      perk(paint, m, n, x, 184)
    }
    paint.sprite('back', 172 + shake, 118); paint.sprite('arrow', 188 + shake, 118)
  } else {
    const m = s.team[shop.index]; paint.panel(100, 112, 160, 46); paint.sprite('ui-xp', 120, 135, 20, 16); paint.digits(m.lv, 148, 135); paint.bar(172, 135, 56, m.lv / GROW.top); paint.alpha(canPromote(m) ? 1 : 0.35, () => paint.sprite('crown', 244, 135))
    paint.sprite('pointer', roster(paint, s, shop.index, 190, canPromote, shake), 166 - bob)
  }
  if (joy) for (let i = 0; i < 9; i++) paint.alpha(1 - joy, () => paint.sprite('ui-sparkle', W / 2 + Math.cos(i * 0.7) * (30 + joy * 100), 135 + Math.sin(i * 0.7) * (20 + joy * 60)))
  if (hint?.target === 'shop') { paint.sprite('back', 34, 150); paint.sprite('arrow', 50, 150); paint.sprite('button', 316, 150) }
}
function sources (paint, base, from, x, y) { // the plain number, then what each thing adds and a picture of the thing
  const wide = n => String(n).length * 9; const all = wide(base) + from.reduce((w, [, n]) => w + 11 + wide(Math.abs(n)) + 16, 0) ; const k = Math.min(1, 94 / all); const { ctx } = paint
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); let at = 0
  paint.digits(base, at + wide(base) / 2, 0, 'm'); at += wide(base)
  for (const [art, n] of from) { paint.sprite(n > 0 ? 'add' : 'subtract', at + 6, 0, 7, n > 0 ? 7 : 3); at += 11; paint.digits(Math.abs(n), at + wide(Math.abs(n)) / 2, 0, 'm'); at += wide(Math.abs(n)); paint.sprite(art, at + 8, 0, ...small(paint, art, 14)); at += 16 }
  ctx.restore()
}
function team (frame, paint, shake, bob) { // the friends, and the travelling bag
  const { play: g, time } = frame; const { s, team: y } = g; const { sprite, digits, panel, alpha } = paint; const m = s.team[y.index]; const things = inBag(s); const name = y.row === 'team' ? null : things[y.pick]
  paint.scene('victory'); panel(24, 4, 312, 120)
  if (y.row === 'bag' && name) about(paint, s, name, time)
  else {
    const st = stats(m); const has = boosts(m); const good = y.row === 'who' ? GOODS[name] : null
    const then = !good ? has : boosts(good.worn ? { ...m, worn: name } : good.grow ? { ...m, berries: Math.min(20, m.berries + 1) } : m.treat ? m : { ...m, treat: name })
    paint.portrait(skin(s, m.id) + '-ready', 86, 118, 116, 95); paint.word(called(s, m.id), 84, 15, 's', 112)
    sprite('ui-xp', 160, 17, 20, 16); digits(m.lv, 190, 17); paint.bar(216, 17, 72, m.lv >= GROW.top ? 1 : m.xp / GROW.level)
    for (const [key, x, at] of [['hearts', 160, 40], ['power', 248, 40], ['steps', 160, 76], ['guard', 248, 76]]) {
      const { base, now, from } = has[key]; const more = then[key].now - now
      sprite(STATS[key], x, at, ...(key === 'hearts' ? [18, 16] : small(paint, STATS[key], 20))); digits(now, x + 30, at)
      if (more) { sprite(more > 0 ? 'add' : 'subtract', x + 50, at, 9, more > 0 ? 9 : 4); digits(Math.abs(more), x + 62, at, 'm') }
      if (from.length) sources(paint, base, from, x - 9, at + 17)
    }
    const spells = spellsOf(m); spells.forEach((x, i) => sprite(SPELL[x], 160 + i * (spells.length > 2 ? 24 : 30), 109, ...small(paint, SPELL[x], 21))); if (spells.length) charges(paint, st.uses, st.uses, spells.length > 2 ? 250 : 178 + spells.length * 30, 109)
    const gear = [m.weapon ? `${TEAM[m.id].gear}-${m.weapon}` : 'blade', ...(m.worn ? [GOODS[m.worn].art] : [])]; gear.forEach((k, i) => sprite(k, 318 - i * 24, 109, ...small(paint, k, 20)))
  }
  const px = roster(paint, s, y.row === 'bag' ? -1 : y.index, 149, null, y.row === 'bag' ? 0 : shake)
  s.team.forEach((f, i) => { if (f.treat) sprite(GOODS[f.treat].art, W / 2 + (i - (s.team.length - 1) / 2) * Math.min(40, 304 / s.team.length) + 11, 139, 14, 13) }) // already had a treat
  if (y.row === 'who') { const art = GOODS[name].art; sprite(art, px, 122 - bob, ...small(paint, art, 24)) }
  panel(24, 174, 312, 62); sprite('ui-bag', 46, 205, 34, 30); sprite('ui-coin', 300, 186); digits(s.coins, 318, 186, 'm')
  const gap = Math.min(36, 230 / Math.max(1, things.length))
  things.forEach((k, i) => {
    const x = 88 + i * gap; const on = y.row !== 'team' && i === y.pick; const art = GOODS[k]?.art || k
    if (on) panel(x - 17, 186, 34, 38, 'chosen')
    alpha(k === 'bell' ? 0.6 : 1, () => sprite(art, x + (on && y.row === 'bag' ? shake : 0), 205, ...small(paint, art, 26))); if (s.bag[k] > 1) digits(s.bag[k], x + 11, 220, 'm')
    if (on && y.row === 'bag') sprite('pointer', x, 178 - bob)
  })
  const joy = y.joy != null && time - y.joy < 900 ? (time - y.joy) / 900 : 0
  const jx = W / 2 + (y.index - (s.team.length - 1) / 2) * Math.min(40, 304 / s.team.length)
  if (joy) for (let i = 0; i < 9; i++) alpha(1 - joy, () => sprite('ui-sparkle', jx + Math.cos(i * 0.7) * (16 + joy * 40), 149 + Math.sin(i * 0.7) * (14 + joy * 30)))
  if (y.row === 'team') { if (things.length) sprite('button', 326, 214) } else sprite('button', y.row === 'who' ? px + 26 : 326, y.row === 'who' ? 160 : 214 - bob)
}
function about (paint, s, name, time) { // what a thing in the bag does, as a picture sum
  const { sprite, digits, panel, stand } = paint; const y = 64; const art = GOODS[name]?.art || name; const good = GOODS[name]
  const big = (k, x, most, up = 0) => { const [w, h] = paint.art.size(k); const z = most / Math.max(w, h); sprite(k, x, y - up, w * z, h * z) }
  big(art, 80, 52, Math.abs(Math.sin(time / 300)) * 4); sprite('arrow', 130, y)
  if (!good) { // a key and its gate
    const q = questItem(s); const half = Math.floor(time / 900) % 2; big(pair(q.land, half), 216, 84); if (canOpen(s)) sprite('button', 290, y); return
  }
  if (good.meal) { sprite('add', 164, y); digits(good.meal, 190, y); big('heart', 224, 26); sprite('ui-flag', 272, y, 26, 26) }
  if (good.wake) { stand('rowan-0-front', 176, y + 12, 1.3); sprite('arrow', 206, y); stand('rowan-0-front', 236, y + 14); sprite('ui-flag', 278, y, 26, 26) }
  if (good.power) { sprite('add', 164, y); digits(good.power, 190, y); big(STATS.power, 224, 26); sprite('ui-flag', 272, y, 26, 26) }
  if (good.grow) { sprite('add', 176, y); digits(1, 200, y); big('heart', 234, 30) }
  if (good.steps || good.guard) { sprite('add', 176, y); digits(1, 200, y); big(good.steps ? STATS.steps : STATS.guard, 234, 28) }
}
function prize (frame, paint) {
  const { play: g, time } = frame; const { prize: it } = g; const hop = Math.abs(Math.sin(time / 200)) * 5
  roam({ ...frame, hint: null }, paint, 0); paint.panel(108, 70, 144, 96)
  paint.sprite('ui-chest-open', 180, 140, 40, 42); paint.sprite(it.coins ? 'coin-big' : it.berry ? 'ui-berry' : GOODS[it.good].art, 160, 98 - hop)
  paint.digits(it.coins || it.berry || it.n, 204, 98)
}

// ---- two players together. Blue is whoever gave the ticket, orange whoever joined, on both screens.
const say = (paint, text, x, y, k = 0.6) => { const { ctx } = paint; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); let at = -text.split(' ').reduce((n, w) => n + paint.span(w) + 12, -12) / 2; for (const w of text.split(' ')) { const wide = paint.span(w); paint.word(w, at + wide / 2, 0); at += wide + 12 } ctx.restore() }
const turner = (paint, g, x, y) => g.pal?.me ? paint.sprite('ui-wait', x, y, 22, 27) : paint.sprite('button', x, y) // whoever owns the game turns the pages
const buddy = (paint, slot, x, y, most = 34) => { const name = 'face-' + FACES[slot % FACES.length]; paint.sprite(name, x, y, ...small(paint, name, most)) }
function choose (paint, yes, y, shake, bob, icons = ['ui-yes', 'ui-no'], xs = [128, 232]) { // yes on the left, no on the right, and the hand on one of them
  icons.forEach((icon, i) => { const lit = yes === !i; const x = xs[i] + (lit ? shake : 0); paint.panel(x - 26, y - 24, 52, 48, lit ? 'chosen' : 'tile'); paint.sprite(icon, x, y - (lit ? bob : 0)); if (lit) paint.sprite('button', x + 24, y + 20) })
}
function friendsPage (frame, paint, shake, bob) {
  const { play: g, time } = frame; const f = g.friends; const { sprite, panel, digits, alpha } = paint
  paint.scene('hillside'); const spin = Math.sin(time / 300) * 0.35
  if (f.view === 'list') {
    panel(24, 8, 312, 44); sprite('ui-friends', 58, 30 - bob); say(paint, 'FRIENDS', 180, 30, 1)
    for (let i = 0; i < f.cards.length + 2; i++) {
      const on = i === f.at; const x = 50 + (i % 6) * 52 + (on ? shake : 0); const y = 86 + Math.floor(i / 6) * 52; const c = f.cards[i]
      panel(x - 24, y - 24, 48, 48, on ? 'chosen' : 'tile')
      if (!c) { sprite(i === f.cards.length ? 'ui-give' : 'ui-type', x, y - (on ? bob : 0), 40, 33); continue }
      alpha(c.online ? 1 : 0.4, () => buddy(paint, c.slot, x, y)); if (c.online) sprite('ui-yes', x + 16, y + 16, 13, 13); if (c.invited) sprite('ui-friends', x - 14, y - 16 - bob, 22, 18)
    }
    sprite('button', PAGE[0], PAGE[1] - bob); return
  }
  if (f.view === 'give' || f.view === 'type') {
    sprite(f.view === 'give' ? 'ui-give' : 'ui-type', 180, 46 - bob, 78, 64); panel(30, 88, 300, 76)
    for (let i = 0; i < 6; i++) {
      const x = 62 + i * 47; const on = f.view === 'type' && i === f.digit; panel(x - 20 + (on ? shake : 0), 100, 40, 52, on ? 'chosen' : 'tile')
      if (f.code) digits(f.code[i], x + (on ? shake : 0), 126); else sprite('dot', x, 126, 5, 5)
      if (on) { sprite('arrow', x, 92 - bob, null, null, -Math.PI / 2); sprite('arrow', x, 160 + bob, null, null, Math.PI / 2) }
    }
    if (f.view === 'give') sprite('ui-wait', 180, 196, 26, 32, spin); else sprite('button', 180, 200 - bob)
    sprite('back', 40, 216); return
  }
  if (f.view === 'broken') { panel(110, 50, 140, 120); sprite('ui-offline', 180 + shake, 104, 66, 68); sprite('button', 180, 200 - bob); sprite('back', 40, 216); return }
  panel(80, 30, 200, 116); const card = f.cards.find(c => c.id === f.id)
  if (f.view === 'linked') { sprite('ui-friends', 180, 60 - bob); buddy(paint, g.pal.slot, 180, 108, 56); sprite('pal-' + (1 - g.pal.me), 212, 126); return choose(paint, !f.yes, 186, shake, bob, ['ui-friends', 'ui-part']) }
  if (card) buddy(paint, card.slot, 180, 96, 64); else sprite('ui-friends', 180, 96, 60, 50)
  if (f.view === 'asked') { sprite('ui-friends', 180, 50 - bob); return choose(paint, f.yes, 186, shake, bob) }
  sprite('ui-wait', 180, 186, 34, 42, spin); sprite('back', 40, 216)
}
function waiting (frame, paint) { // a guest, until the friend has opened a game
  const { play: g, time } = frame; const { sprite } = paint; paint.scene('hillside'); paint.panel(60, 30, 240, 124)
  buddy(paint, g.pal.slot, 112, 88, 56); sprite('pal-0', 140, 112); sprite('arrow', 180, 92, null, null, Math.PI); sprite('face-posy', 246, 88, ...paint.art.size('face-posy').map(v => v * 1.8)); sprite('pal-1', 272, 112)
  sprite('ui-wait', 180, 190, 34, 42, Math.sin(time / 300) * 0.35); sprite('back', 40, 216)
}
function duoSigns (frame, paint, shake, bob) { // whose go it is: the colour of the frame, the badge at the top, and a banner as the turn begins
  const { play: g, time } = frame; const { sprite, panel, art, ctx } = paint; const { who, me, late, since } = g.duo; const mine = who === me; const name = 'corner-' + who
  for (const [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { ctx.save(); ctx.translate(fx < 0 ? W : 0, fy < 0 ? H : 0); ctx.scale(fx * 0.62, fy * 0.62); art.draw(ctx, name, 0, 0, { from: 'corner' }); ctx.restore() }
  panel(155, 2, 50, 40, mine ? 'chosen' : 'tile'); sprite('pal-' + who, 171, 18, 26, 26); sprite(mine ? 'ui-mine' : 'ui-wait', 190 + (mine ? 0 : shake), 27 - (mine ? bob * 0.6 : 0), mine ? 25 : 16, mine ? 20 : 20)
  if (late) { panel(155, 42, 50, 28); sprite('ui-mine', 169, 56, 21, 17); sprite('button', 191, 56 - bob * 0.6, 19, 19) }
  const t = time - since; if (g.anim || t > 1500 || g.mode === 'question') return
  const u = g.s.battle && mover(g.s.battle); if (!u) return
  paint.alpha(Math.min(1, t / 160, (1500 - t) / 250), () => {
    panel(76, 74, 208, 48, 'chosen'); sprite('pal-' + who, 98, 98, 24, 24); const face = 'face-' + u.id; sprite(face, 258, 98, ...small(paint, face, 36)); say(paint, mine ? 'YOUR TURN' : 'FRIEND', 176, 98, 0.72)
  })
}
function goodbye (frame, paint, shake, bob) { paint.alpha(0.6, () => paint.sprite('shade', W / 2, H / 2, W * 1.7, H * 2)); paint.panel(80, 40, 200, 150); paint.sprite('ui-duo', 180, 84, 80, 62); choose(paint, !frame.play.bye.yes, 154, shake, bob, ['ui-friends', 'ui-part']) }
function palChip (frame, paint) { // where the friend is, when they are somewhere else
  const { play: g, time } = frame; const { sprite, panel, alpha, ctx } = paint; const pal = g.pal
  if (!pal) { panel(296, 3, 40, 34); sprite('ui-offline', 316, 20); return }
  const here = pal.land === g.s.land && pal.place === g.s.place; if (here && pal.on) return
  panel(270, 3, 66, 34); sprite(pal.me ? 'face-rowan' : 'face-posy', 286, 20, 24, 23); sprite('pal-' + (1 - pal.me), 294, 29, 12, 12)
  if (!pal.on) return sprite('ui-offline', 318, 20)
  if (pal.land) { ctx.save(); ctx.beginPath(); ctx.rect(302, 10, 28, 20); ctx.clip(); ctx.translate(302, 10); ctx.scale(0.16, 0.16); paint.place((pal.place === 'town' ? 'town-' : 'world-') + pal.land, -80, -60); ctx.restore() } else alpha(0.6, () => sprite('ui-wait', 316, 20))
}
export function draw (ctx, frame) {
  scenery(ctx, frame); const g = frame.play; if (frame.screen === 'title' || !g || g.overview) return
  const signs = g.duo && g.s.battle; if (!signs && !g.bye) return
  const paint = painter(ctx, frame.art); const bob = Math.round(1.6 + Math.sin(frame.time / 165) * 1.6); const gone = frame.time - g.nope; const shake = g.nope !== null && gone < 180 ? Math.round(Math.sin(gone / 18) * 3) : 0
  if (signs) duoSigns(frame, paint, shake, bob)
  if (g.bye) goodbye(frame, paint, shake, bob)
}
function scenery (ctx, frame) {
  const paint = painter(ctx, frame.art); const g = frame.play; const bob = Math.round(1.6 + Math.sin(frame.time / 165) * 1.6)
  if (frame.screen === 'title') {
    const n = frame.save?.crossing
    if (n) { voyage(frame, paint, frame.save, { sail: n, long: true }, frame.time); if (frame.time > 1500) paint.sprite('button', PAGE[0], PAGE[1] - 13 - bob); return }
    paint.art.picture(ctx, 'title')
    if (frame.events.some(e => e.t === 'nope')) titleWobble.set(frame.art, frame.time)
    const gone = frame.time - titleWobble.get(frame.art)
    paint.sprite('button', PAGE[0] + (gone < 180 ? Math.round(Math.sin(gone / 18) * 3) : 0), PAGE[1] - 13 - bob); return
  }
  const gone = frame.time - g.nope; const shake = g.nope !== null && gone < 180 ? Math.round(Math.sin(gone / 18) * 3) : 0
  const a = g.anim
  if (a) return ['hit', 'miss', 'bonk', 'smile'].includes(a.kind) ? duel(frame, paint, 0, bob) : board(frame, paint, 0, bob)
  if (g.mode === 'guest') return waiting(frame, paint)
  if (g.mode === 'name') return naming(frame, paint, shake)
  if (g.mode === 'level') return levels(frame, paint, shake, bob)
  if (g.mode === 'friends') return friendsPage(frame, paint, shake, bob)
  if (g.mode === 'saves') return saves(frame, paint, shake, bob)
  if (g.mode === 'spoils') return spoils(frame, paint, shake, bob)
  if (g.mode === 'story') return story(frame, paint, shake, bob)
  if (g.mode === 'team') return team(frame, paint, shake, bob)
  if (g.mode === 'prize') return prize(frame, paint)
  if (g.shop) return shops(frame, paint, shake, bob)
  if (g.mode === 'question') return duel(frame, paint, shake, bob)
  if (g.s.battle) return board(frame, paint, shake, bob)
  roam(frame, paint, shake)
  if (g.mode === 'talk' && !(g.bump?.strong && frame.time - g.bump.start < 600)) {
    const lost = g.talk.lost; speech(paint, g.talk.who, lost ? [wildKind(g.s, spots(placeOf(g.s), 'k')[0]) + '-map', 'q-' + QUEST[lost - 1].item] : [g.talk.shows], frame.time); paint.sprite('button', PAGE[0] + shake, 156 - bob)
  }
}
