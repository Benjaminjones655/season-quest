import { CONTENT, TEAM, MONSTERS, GOODS, GROW } from './content.js'
import { PLACES } from './places.js'
import { CANVAS, CELL, CROSS, DUEL as D, TALK, SHOP, PAGE, HUD } from './layout.js'
import { col, row, distance } from './field.js'
import { fieldOf, stats, member, mover, living, look, star, spellsOf, spellTargets, goodUsable, nextGear, canPromote } from './battle.js'
import { placeOf, spots, wildAt, chestAt, storyAt, wildKind, folkAt, heading } from './journey.js'
import { PACE, sideOf, TALLY, LETTERS, learned, goodsHere } from './game.js'
import { games, heroName } from './save.js'

const [W, H] = CANVAS
const titleWobble = new WeakMap()
const arc = p => Math.sin(Math.PI * p)
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const lerp = (a, b, p) => a + (b - a) * p
const middle = { from: 'middle' }
const SPELL = { starburst: 'pw-starburst', chop: 'pw-chop', dig: 'pw-dig', rekindle: 'pw-rekindle', arrows: 'pw-arrows', shell: 'pw-shell', boom: 'pw-boom', heal: 'pw-heal', bolt: 'pw-bolt' }

// Everything on screen comes from the sheet or a painting. These are the few ways of putting it there.
function painter (ctx, art) {
  function sprite (name, x, y, w, h, angle = 0) {
    if (!w && !angle) return art.draw(ctx, name, x, y, middle)
    const [sw, sh] = art.size(name)
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (angle) ctx.rotate(angle)
    ctx.scale((w || sw) / sw, (h || sh) / sh); art.draw(ctx, name, 0, 0, middle); ctx.restore()
  }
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
  const span = (text, kind = 'l') => [...text].reduce((sum, c) => sum + art.size(kind + c)[0] + 1, -1)
  function word (text, x, y, kind = 'l', most = 999) { // a name, centred, from the letter sprites, squeezed if it is wider than most
    const list = [...text].map(c => kind + c); const gap = 1; const wide = text ? span(text, kind) : 0
    if (wide > most) { ctx.save(); ctx.translate(x, 0); ctx.scale(most / wide, 1); word(text, 0, y, kind); ctx.restore(); return most }
    let at = Math.round(x - wide / 2)
    for (const d of list) { const [w, h] = art.size(d); art.draw(ctx, d, at, Math.round(y - h / 2), { from: 'corner' }); at += w + gap }
    return wide
  }
  function tag (icon, n, x, y) { sprite(icon, x, y); return digits(n, x + 15 + String(n).length * 4, y, 'm') }
  function bar (x, y, w, part, name = 'light') { // a filling bar, cut from the lit tile
    alpha(0.45, () => sprite('shade', x + w / 2, y, w + 6, 9))
    if (part > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, y - 2, Math.max(1, Math.round(w * clamp(part))), 4); ctx.clip(); sprite(name, x + w / 2, y, w + 8, 12); ctx.restore() }
  }
  return { ctx, art, sprite, stand, alpha, place, scene, panel, digits, word, span, tag, bar }
}

const skin = (s, id) => { const m = member(s, id); return `${id}-${m ? look(m) : 0}` }
function figure (paint, base, dir, moving, time, x, y) { // a friend on a map: front, back or side, with a two-frame walk
  const beat = moving && Math.floor(time / 110) % 2 === 0
  const pose = dir === 'up' ? 'back' : dir === 'down' || !dir ? (beat ? 'step' : 'front') : beat ? 'stride' : 'side'
  paint.alpha(0.5, () => paint.sprite('shade', x, y - 2, 20, 6))
  paint.stand(`${base}-${pose}`, x, y - (dir === 'up' && beat ? 1 : 0), 0, dir === 'left')
}
const facing = (f, from, to) => col(f, to) > col(f, from) ? 'right' : col(f, to) < col(f, from) ? 'left' : row(f, to) < row(f, from) ? 'up' : 'down'
// Where along a path a walker is: x and y in squares, and which way they face.
function along (f, path, p) {
  const t = p * (path.length - 1); const i = Math.min(path.length - 2, Math.floor(t)); const q = t - i; const a = path[i]; const b = path[i + 1]
  return { x: lerp(col(f, a), col(f, b), q), y: lerp(row(f, a), row(f, b), q), dir: facing(f, a, b) }
}
const camera = (x, y, w, h) => [Math.round(clamp(W / 2 - x, W - w, 0)), Math.round(clamp(H / 2 - y, H - h, 0))]

// ---- travelling
function roam (frame, paint, shake) {
  const { play: g, time, hint } = frame; const { s } = g; const { sprite, stand, place } = paint
  const f = placeOf(s); const name = `${s.place === 'town' ? 'town' : 'world'}-${s.land}`
  let x = col(f, s.at); let y = row(f, s.at)
  if (g.walk) { const p = clamp((time - g.walk.start) / PACE); x = lerp(col(f, g.walk.from), col(f, g.walk.to), p); y = lerp(row(f, g.walk.from), row(f, g.walk.to), p) }
  const [cx, cy] = camera((x + 0.5) * CELL, (y + 0.5) * CELL, f.w * CELL, f.h * CELL)
  const X = p => cx + (col(f, p) + 0.5) * CELL; const Y = p => cy + (row(f, p) + 1) * CELL - 2
  place(name, cx, cy)
  const list = []; const hop = p => Math.floor(time / 420 + p) % 2 ? 'hop' : 'map'
  if (s.place === 'world') {
    for (const p of spots(f, 'ro')) if (wildAt(s, p)) list.push([Y(p), () => monster(paint, wildKind(s, p), hop(p), X(p), Y(p))])
    for (const p of spots(f, 'C')) list.push([Y(p), () => stand(chestAt(s, p) ? 'ui-chest' : 'ui-chest-open', X(p), Y(p))])
    for (const p of spots(f, '23456789abc')) {
      const n = storyAt(s, p); if (!n) continue
      const plan = CONTENT[n - 1].monsters.at(-1)[2]
      list.push([Y(p), () => { monster(paint, MONSTERS[plan].art, hop(p), X(p), Y(p)); sprite('ui-flag', X(p) + 13, Y(p) - 30 - (Math.floor(time / 300) % 2)) }])
    }
  } else {
    for (const p of spots(f, 'N')) { const who = folkAt(s, p); list.push([Y(p), () => { paint.alpha(0.5, () => sprite('shade', X(p), Y(p) - 2, 20, 6)); stand('folk-' + who[0], X(p), Y(p) - (Math.floor(time / 500 + p) % 4 === 0 ? 1 : 0)); if (distance(f, p, s.at) <= 2) sprite('pw-bubblebox', X(p) + 14, Y(p) - 34) }]) }
  }
  const px = cx + (x + 0.5) * CELL + (g.walk ? 0 : shake); const py = cy + (y + 1) * CELL - 2
  const lift = g.hop !== null && time - g.hop < 320 ? arc((time - g.hop) / 320) * 9 : 0
  list.push([py, () => { if (lift) paint.alpha(0.4, () => sprite('shade', px, py - 2, 18, 5)); figure(paint, skin(s, 'rowan'), s.face, !!g.walk, time, px, py - lift) }])
  for (const [, fn] of list.sort((a, b) => a[0] - b[0])) fn()
  paint.panel(HUD.left - 2, HUD.top - 3, 50, 20); paint.tag('ui-coin', s.coins, HUD.left + 9, HUD.top + 7)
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
function board (frame, paint, shake, bob) {
  const { play: g, time, hint } = frame; const { sprite, stand, alpha, place, ctx } = paint
  const s = g.s; const b = g.v; const f = fieldOf(b); const a = g.anim; const p = a?.progress ?? 0
  const name = b.n ? `battle-${b.n}` : `wild-${b.land}`; const { at, off } = PLACES[name]
  const u = mover(b); const X = q => (off[0] + col(f, q) + 0.5) * CELL; const Y = q => (off[1] + row(f, q) + 1) * CELL - 2
  let focus = a?.kind === 'walk' ? null : a?.kind === 'rock' ? a.at : a?.kind === 'cast' ? b.units.find(v => v.id === a.on[0])?.at : g.mode === 'walk' ? b.cursor : g.mode === 'target' && typeof b.target === 'number' ? b.foes[b.target].at : u?.at
  const moving = a?.kind === 'walk' ? along(f, a.path, p) : null
  const fx = moving ? (off[0] + moving.x + 0.5) * CELL : X(focus ?? 0); const fy = moving ? (off[1] + moving.y + 1) * CELL : Y(focus ?? 0)
  const [cx, cy] = camera(fx, fy, at[2], at[3])
  ctx.save()
  if (g.overview) { const k = Math.min(W / at[2], H / at[3]) * 0.94; ctx.translate((W - at[2] * k) / 2, (H - at[3] * k) / 2); ctx.scale(k, k); ctx.beginPath(); ctx.rect(0, 0, at[2], at[3]); ctx.clip() } else ctx.translate(cx, cy)
  place(name)
  if (g.lit.length) alpha(0.42 + 0.12 * Math.sin(time / 300), () => { for (const q of g.lit) sprite('light', X(q), Y(q) - 10, 22, 22) })
  if (g.range.length) alpha(0.5, () => { for (const q of g.range) sprite('reach', X(q), Y(q) - 10, 22, 22) })
  if (g.mode === 'target') alpha(0.6, () => { for (const t of g.targets) { const q = spotOf(b, t); sprite('chosen', X(q), Y(q) - 10, 24, 24) } })
  const feature = CONTENT[b.n - 1]?.feature
  const list = []
  for (const q of Object.keys(b.rocks).map(Number)) list.push([Y(q), () => stand('ui-rock', X(q) + (a?.kind === 'rock' && a.at === q ? Math.sin(p * 40) * 2 : 0), Y(q))])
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
      figure(paint, base, go ? moving.dir : v === u && g.mode === 'walk' ? 'down' : 'right', go || (v === u && !a), go ? time : time / 3, x, y - lift)
      if (v.shell) sprite('pw-shell', x + 9, y - 27, 16, 11)
      if (v.candy) sprite('ui-sparkle', x - 9, y - 26, 13, 13)
      if (v.hp < v.max) paint.bar(x - 10, y + 1, 20, v.hp / v.max)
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
  const mx = CROSS.x[fx + cx < W / 2 + 12 ? 1 : 0]; const my = CROSS.y[fy + cy > 168 ? 0 : 1]
  const busy = g.menu && !g.menu.goods && !g.menu.spells?.length ? [[mx, my, 9], ...['up', 'left', 'right', 'down'].map(k => [mx + CROSS[k][0], my + CROSS[k][1], 9])] : []
  const spot = corner([...busy, ...b.units, ...living(b)].map(v => [X(v.at) + cx, Y(v.at) + cy - 12, 1]).concat([[fx + cx, fy + cy - 12, 4]]), fx + cx < W / 2, !g.menu)
  turnsAhead(paint, s, b, ...spot)
  if (u && !a) plate(paint, s, u, ...spot)
  if (g.menu) menu(frame, paint, shake, bob, mx, my)
  if (hint?.target === 'walk') sprite('crosspad', clamp(fx + cx + 34, 30, 330), clamp(fy + cy - 14, 20, 220), 26, 27, Math.sin(time / 190) * 0.13)
  if (hint?.target === 'target') { sprite('back', 164, 226); sprite('arrow', 180, 226); sprite('button', 206, 226) }
}
const spotOf = (b, t) => typeof t === 'number' ? b.foes[t].at : t.startsWith('rock') ? Number(t.slice(4)) : b.units.find(u => u.id === t).at
// The corner where the turn order and plate hide the fewest fighters: [on the right?, at the bottom?]
function corner (busy, right, low) {
  const hides = ([r, b]) => busy.reduce((n, [x, y, weight]) => {
    const dx = r ? HUD.right - x : x - HUD.left; const dy = b ? H - y : y
    return n + (dx > -12 && ((dx < 34 && dy < 112) || (dx < 128 && dy < 48)) ? weight : 0)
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
function plate (paint, s, u, right, low) { // whose go it is: level, hearts and power
  const m = member(s, u.id); const x = right ? HUD.right - 116 : HUD.left + 26; const top = low ? H - 40 : 0
  paint.panel(x, top + 4, 88, 32); paint.sprite('ui-xp', x + 11, top + 13); paint.digits(m.lv, x + 27, top + 13, 'm')
  const gear = m.weapon ? `${TEAM[u.id].gear}-${m.weapon}` : 'blade'; paint.sprite(gear, x + 52, top + 13, 13, 15); paint.digits(star(s, u), x + 70, top + 13, 'm')
  paint.sprite('heart', x + 11, top + 27); paint.digits(u.hp, x + 27, top + 27, 'm'); paint.bar(x + 42, top + 27, 38, u.hp / u.max)
}
function menu (frame, paint, shake, bob, mx, my) {
  const { play: g, hint } = frame; const { sprite, panel, alpha } = paint; const b = g.s.battle; const s = g.s; const u = mover(b); const m = g.menu
  if (m.spells?.length && g.mode === 'spell') return tray(paint, m.spells.map(x => [SPELL[x], null, spellTargets(s, u, x).length > 0]), b.pick, shake, bob, mx)
  if (m.goods) return tray(paint, m.goods.map(k => [GOODS[k].art, s.bag[k], s.bag[k] > 0 && goodUsable(b, k)]), b.pick, shake, bob)
  const now = sideOf(b, m)
  const spell = spellsOf(s, member(s, u.id))[0]
  const icon = { up: 'ui-strike', left: spell ? (spellsOf(s, member(s, u.id)).length > 1 ? 'ui-magic' : SPELL[spell]) : 'ui-magic', right: 'ui-bag', down: m.go ? 'ui-go' : 'ui-rest' }
  for (const side of ['up', 'left', 'right', 'down']) {
    if (side === 'left' && !m.spells) continue
    const x = mx + CROSS[side][0]; const y = my + CROSS[side][1]; const on = side === now; const size = CROSS.box + (on ? 6 : 0)
    alpha(m[side] ? 1 : 0.45, () => { panel(x - size / 2 + (on ? shake : 0), y - size / 2 - (on ? bob : 0), size, size, on ? 'chosen' : 'tile'); sprite(icon[side], x + (on ? shake : 0), y - (on ? bob : 0)) })
    if (side === 'left' && m.cool) for (let i = 0; i < m.cool; i++) sprite('ui-moon', x - 6 + i * 11, y + 22)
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

// ---- the close-up
function duel (frame, paint, shake, bob) {
  const { play: g, time, hint } = frame; const { sprite, stand, alpha, scene, digits } = paint
  const { s, v: b, anim: a } = g; const t = a?.progress ?? 0; const bonk = a?.kind === 'bonk'
  const u = bonk || a?.kind === 'hit' ? b.units.find(x => x.id === a.unit) : mover(b); const m = b.foes[bonk ? a.foe : a?.kind === 'hit' ? a.hits[0].id : b.target]
  const kind = MONSTERS[m.kind].art; const base = skin(s, u.id); const d = TEAM[u.id]; const hit = a?.kind === 'hit'; const miss = a?.kind === 'miss'
  scene(['hillside', 'duel-2', 'duel-3', 'duel-4', 'duel-5'][b.land - 1])
  // fighters
  const main = hit ? a.hits[0] : null; const popped = hit && (main.pop || main.bubble) && t > 0.62
  const knock = hit && t > 0.44 && t < 0.62 ? arc((t - 0.44) / 0.18) : 0
  const lunge = bonk ? (t < 0.44 ? clamp((t - 0.15) / 0.29) : clamp(1 - (t - 0.5) / 0.35)) : 0
  const mx = D.foe + 10 * knock - lunge * 118 + (bonk ? 0 : Math.sin(time / 500) * 1.5); const my = D.farFoot + lunge * 14 - arc(lunge) * 16
  const shot = d.shot || (hit && a.act === 'bolt' ? 'pw-bolt' : null); const far = !!(shot && (hit || miss))
  const dash = (hit || miss) && !far ? (t < 0.44 ? clamp((t - 0.12) / 0.32) : clamp(1 - (t - 0.6) / 0.3)) : 0
  const hx = D.hero + dash * (miss ? 60 : 104) - (bonk && t > 0.44 && t < 0.7 ? arc((t - 0.44) / 0.26) * 14 : 0); const hy = D.foot - arc(dash) * 24
  alpha(0.45, () => { sprite('shade', D.foe + 10 * knock - lunge * 118, D.farFoot - 1 + lunge * 14, 92, 14); sprite('shade', hx, D.foot - 1, 82 - arc(dash) * 20, 13) })
  if (popped) {
    const p = (t - 0.62) / 0.38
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
  const cheer = (hit && t > 0.72 && popped) || a?.kind === 'smile'
  const swing = (hit || miss) && t > 0.16 && t < 0.6
  if (hurtNow && a.dizzy && t > 0.7) stand(base + '-ready', hx - 10, D.foot + 6, -1.2)
  else if (u.id === 'rowan' && base.endsWith('-0') && !bonk && (hit || miss) && t < 0.92) stand(t < 0.13 ? 'coil' : t < 0.26 ? 'rise' : t < 0.38 ? 'crest' : t < 0.52 ? 'cut' : t < 0.66 ? 'land' : 'crest', hx, hy, miss && swing ? arc((t - 0.16) / 0.44) * 0.5 : 0)
  else alpha(hurtNow && t < 0.68 && Math.floor(time / 45) % 2 ? 0.5 : 1, () => stand(`${base}-${cheer ? 'cheer' : swing ? 'attack' : 'ready'}`, hx, hy - (cheer ? Math.abs(Math.sin(time / 120)) * 6 : 0), miss && swing ? arc((t - 0.16) / 0.44) * 0.4 : 0))
  if (far && t > 0.2 && t < (miss ? 0.75 : 0.46)) {
    const p = (t - 0.2) / 0.26; const y = lerp(D.foot - 56, D.farFoot - 42, p) - arc(clamp(p)) * 16 - (miss ? p * 26 : 0)
    if (a.act === 'bolt') sprite('pw-bolt', D.foe, lerp(-20, D.farFoot - 40, p), 44, 54); else sprite(shot, lerp(D.hero + 44, D.foe - 16, p), y, 34, 30, u.id === 'linnet' ? 0 : p * 5)
  }
  if ((hit || (bonk && a.loss)) && t >= 0.44 && t < 0.62) { const p = (t - 0.44) / 0.18; const z = 26 + 42 * arc(p); sprite('impact', bonk ? hx + 14 : D.foe - 10, (bonk ? D.foot : D.farFoot) - 42, z, z) }
  // hearts: the monster's over its head, the friend's in the near corner
  const lost = clamp((t - 0.44) / 0.18); const foeHp = main ? (popped && main.bubble ? m.max : Math.round(main.before - main.loss * lost)) : m.hp
  const own = bonk ? Math.round(a.before - a.loss * lost) : u.hp
  paint.panel(214, 3, 110, 21); sprite('heart', 226, 13); digits(foeHp, 243, 13, 'm'); paint.bar(256, 13, 60, foeHp / m.max)
  paint.panel(36, 3, 96, 21); sprite('heart', 48, 13); digits(own, 64, 13, 'm'); paint.bar(78, 13, 46, own / u.max)
  if (hit && t > 0.44) { paint.sprite('subtract', D.foe - 26, 42 - lost * 8, 12, 5); digits(a.value, D.foe, 42 - lost * 8) }
  if (hit && a.hits.length > 1 && t > 0.5) a.hits.slice(1, 5).forEach((h, i) => { const k = MONSTERS[b.foes[h.id].kind].art; stand(`${k}-${h.pop && t > 0.7 ? 'hop' : 'map'}`, 178 + i * 30, 84); sprite('impact', 178 + i * 30, 72, 24, 22) })
  if (bonk) return
  // the sum, each number under the one it belongs to
  const q = g.s.battle && !a ? g.s.battle.q : b.q; if (!q) return
  sprite('sumstrip', W / 2, D.strip, 310, 42)
  const behind = (name, x) => { const [w, h] = paint.art.size(name); const k = 37 / Math.max(w, h); alpha(0.32, () => sprite(name, x, D.strip, w * k, h * k)) } // faint, under its number
  if (!q.second) behind(member(s, u.id).weapon ? `${d.gear}-${member(s, u.id).weapon}` : 'blade', D.a)
  behind(q.op === '+' ? 'buckler' : q.op === '-' ? 'pw-shield' : 'pw-crack', D.b)
  digits(q.a, D.a, D.strip); const sign = { '+': 'add', '-': 'subtract', x: 'multiply' }[q.op]; const [sw, sh] = paint.art.size(sign); const z = g.heard ? 1 + 0.45 * arc(clamp((time - g.heard) / 450)) : 1; sprite(sign, D.op, D.strip, sw * z, sh * z); digits(q.b, D.b, D.strip)
  sprite('equals', D.equals, D.strip); sprite('answerline', D.result, D.strip + 13, 34, 3)
  if (a && !miss) digits(a.value, D.result, D.strip - 1); else if (q.preview || miss) digits(miss ? a.value : q.tiles[q.index], D.result, D.strip - 1)
  if (hit || a?.kind === 'smile') return
  if (q.tiles.length === 2 || g.heard || b.land === 1 || !s.asked.includes(q.op)) dots(paint, q)
  if (miss) { const y = D.row + t * 34; alpha(1 - t, () => { sprite('tile', W / 2, y); digits(a.value, W / 2, y) }); return }
  q.tiles.forEach((value, i) => {
    const on = i === q.index; const x = (q.tiles.length === 3 ? D.tiles : D.pair)[i] + shake
    sprite(on ? 'chosen' : 'tile', x, D.row); digits(value, x, D.row)
    if (on) sprite('pointer', x - 29 - bob, D.row, 12, 9, -Math.PI / 2)
  })
  if (hint?.target === 'answer') { sprite('back', 56, D.row); sprite('arrow', 73, D.row); sprite('button', 300, D.row) }
}
function dots (paint, { a, op, b }) { // the sum as things to count
  const put = (x, y, z, cross) => { paint.alpha(cross ? 0.3 : 1, () => paint.sprite('dot', x, y, z, z)); if (cross) paint.sprite('subtract', x, y, z + 1, 3, -0.8) }
  if (op === '+') { for (const [n, x, z] of [[a, D.a + 10, 0], [b, D.b, 0]]) for (let i = 0; i < n; i++) put(x + (i - (n - 1) / 2) * Math.min(12, 130 / n) + z, D.dots, Math.min(9, 120 / n)); return }
  if (op === '-') { const two = a > 20; const per = two ? Math.ceil(a / 2) : a; const gap = Math.min(13, 250 / per); for (let i = 0; i < a; i++) put(W / 2 + (i % per - (per - 1) / 2) * gap, D.dots - (two ? 3 : 0) + Math.floor(i / per) * 7, two ? 6 : 9, i >= a - b); return }
  for (let r = 0; r < b; r++) for (let i = 0; i < a; i++) put(W / 2 + (i - (a - 1) / 2) * 10, D.dots - (b - 1) * 3 + r * 6, 6)
}

// ---- screens
function levelUp (frame, paint) {
  const { play: g } = frame; const { s, anim: a } = g; const p = a.progress; const m = member(s, a.id)
  paint.panel(82, 58, 196, 122)
  const base = skin(s, a.id); paint.ctx.save(); paint.ctx.beginPath(); paint.ctx.rect(88, 62, 92, 112); paint.ctx.clip(); paint.stand(base + '-cheer', 132, 172 - arc((p * 2) % 1) * 8); paint.ctx.restore()
  paint.sprite('ui-xp', 200, 88, 26, 21); paint.digits(p > 0.35 ? a.to : a.from, 238, 88)
  const now = stats(m); const then = stats({ ...m, lv: a.from })
  paint.sprite('heart', 200, 122, 15, 13); paint.digits(now.hearts, 236, 122, 'm'); if (now.hearts > then.hearts) paint.sprite('ui-sparkle', 258, 122, 15 + arc(p) * 6, 15 + arc(p) * 6)
  paint.sprite('ui-strike', 200, 148); paint.digits(now.power, 236, 148, 'm'); if (now.power > then.power) paint.sprite('ui-sparkle', 258, 148, 15 + arc(p) * 6, 15 + arc(p) * 6)
  for (let i = 0; i < 10; i++) paint.sprite('dust', 180 + Math.cos(i * 0.63) * (70 + p * 60), 118 + Math.sin(i * 0.63) * (50 + p * 40))
}
function spoils (frame, paint, shake, bob) { // one friend's page at a time, and what went into the bag
  const { play: g, time } = frame; const { s, tally } = g; const { sprite, digits, alpha } = paint
  const list = s.spoils.team; const old = list[tally.index]; const m = member(s, old.id); const t = time - tally.since
  const got = learned(old, m); const p = clamp((t - TALLY.from) / (TALLY.full - TALLY.from)); const so = Math.round(got * p)
  const lv = Math.min(m.lv, old.lv + Math.floor((old.xp + so) / GROW.level)); const grew = m.lv > old.lv && p === 1
  const pop = clamp((t - TALLY.full) / 500); const calm = clamp((t - TALLY.full - 900) / 500) // the rise lands, then its number fades back
  paint.scene('victory'); paint.panel(22, 4, 316, 138)
  paint.stand(`${skin(s, m.id)}-${grew ? 'cheer' : 'ready'}`, 82, 134 - (grew ? Math.abs(Math.sin(time / 170)) * 4 : 0))
  if (m.id === 'rowan') paint.word(heroName(s), 84, 15, 's', 112)
  // level, and the bar filling
  sprite('ui-xp', 156, 25, 22, 18); digits(lv, 190, 25); if (canPromote(m) && p === 1) sprite('crown', 226, 24)
  sprite('ui-sparkle', 262, 25, 15, 15); sprite('add', 278, 25, 10, 10); digits(so, 302, 25, 'm')
  paint.bar(146, 48, 176, m.lv >= GROW.top && lv === m.lv ? 1 : ((old.xp + so) % GROW.level) / GROW.level)
  // stats, before and after
  const then = stats({ ...m, lv: old.lv }); const now = stats(m); const gear = m.weapon ? `${TEAM[m.id].gear}-${m.weapon}` : 'blade'
  for (const [key, icon, x, y] of [['hearts', 'heart', 156, 80], ['power', gear, 260, 80], ['steps', 'ui-go', 156, 114], ['reach', 'pw-arrows', 260, 114]]) {
    const up = grew ? now[key] - then[key] : 0
    if (key === 'hearts') sprite(icon, x, y, 18, 16); else sprite(icon, x, y)
    digits(up ? now[key] : then[key], x + 32, y - (up ? arc(pop) * 7 : 0))
    if (up) { alpha(1 - 0.55 * calm, () => { sprite('add', x + 56, y + 1, 9, 9); digits(up, x + 66, y + 1, 'm') }); alpha(1 - calm, () => sprite('ui-sparkle', x + 32, y - 14 - pop * 6, 14, 14)) }
  }
  if (grew && calm < 1) for (let i = 0; i < 10; i++) alpha(1 - calm, () => sprite('dust', 82 + Math.cos(i * 0.63) * (34 + pop * 30), 78 + Math.sin(i * 0.63) * (34 + pop * 28)))
  // whose page this is
  if (list.length > 1) list.forEach((f, i) => { const x = W / 2 + (i - (list.length - 1) / 2) * 24 + (i === tally.index ? shake : 0); sprite(i === tally.index ? 'chosen' : 'tile', x, 155, 23, 23); alpha(i > tally.index ? 0.55 : 1, () => sprite('face-' + f.id, x, 155, 19, 18)) })
  // the bag
  paint.panel(62, 170, 236, 64); sprite('ui-bag', 94, 202, 44, 38)
  sprite('coin-big', 138, 202); digits(tally.index ? s.spoils.coins : Math.round(s.spoils.coins * p), 172, 202)
  Object.entries(s.spoils.items || {}).forEach(([k, n], i) => { const q = tally.index ? 1 : p; alpha(q, () => { const [w, h] = paint.art.size(GOODS[k].art); const z = 30 / Math.max(w, h); sprite(GOODS[k].art, 222 + i * 40, 202 - arc(q) * 12, w * z, h * z); sprite('add', 246 + i * 40, 208, 9, 9); digits(n, 258 + i * 40, 208, 'm') }) })
  sprite('button', PAGE[0] + shake, PAGE[1] - bob)
}
function story (frame, paint, shake, bob) {
  const { play: g, time } = frame; const { s, page } = g
  if (page.pic) { paint.scene(page.pic); if (page.named) nameplate(paint, s, W / 2, 218) }
  else {
    const n = s.scene.n; const { at } = PLACES[`battle-${n}`]; paint.place(`battle-${n}`, Math.round(-(at[2] - W) * (0.5 + 0.5 * Math.sin(time / 4000))), Math.round((H - at[3]) / 2))
    speech(paint, page.face, page.shows, time)
  }
  paint.sprite('button', PAGE[0] + shake, (page.pic ? PAGE[1] : 156) - bob)
}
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
function saves (frame, paint, shake, bob) {
  const { play: g, time } = frame; const { s, pick: p } = g; const { sprite, panel, digits, alpha } = paint; const all = games(s)
  paint.scene('hillside')
  const on = p.row === 'name'; panel(82, 5, 196, 34, on ? 'chosen' : 'tile'); paint.word(heroName(s), 170 + (on ? shake : 0), 22); sprite('ui-quill', 262, 21 - (on ? bob : 0))
  all.forEach((game, i) => {
    const here = i === p.at; const lit = here && p.row === 'game'; const x = 74 + i * 106 + (lit ? shake : 0); const y = 114
    panel(x - 49, y - 62, 98, 124, lit ? 'chosen' : 'tile')
    if (!game) { sprite('ui-new', x, y - (lit ? bob : 0)); return }
    const { ctx } = paint; ctx.save(); ctx.beginPath(); ctx.rect(x - 41, y - 54, 82, 55); ctx.clip(); paint.place('town-' + game.land, x - 41 - 210, y - 54 - 60); ctx.restore()
    sprite('face-rowan', x, y - 22 - (lit ? bob : 0))
    const hero = game.team[0]; sprite('ui-xp', x - 24, y + 17); digits(hero.lv, x + 8, y + 17)
    sprite('ui-coin', x - 24, y + 44); digits(game.coins, x + 6, y + 44, 'm')
    if (game.won >= CONTENT.length) sprite('crown', x + 34, y + 17)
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
const PLAIN = { power: 'ui-strike', hearts: 'heart', steps: 'ui-go', reach: 'pw-arrows' }
function perk (paint, m, n, x, y) { // what a promotion brings, in pictures
  const gain = m.path.length ? TEAM[m.id].second[n] : TEAM[m.id].first[n]; const [key, by] = Object.entries(gain)[0]
  const spell = SPELL[TEAM[m.id].spells.at(-1)]
  if (PLAIN[key] || key === 'bonus') { paint.sprite(PLAIN[key] || spell, x - 28, y); paint.sprite('add', x + 4, y); paint.digits(by, x + 28, y); return }
  const more = { soothe: 'heart', many: spell, wide: spell, all: 'pw-team', around: 'ui-boom', behind: 'impact', far: 'arrow' }[key]
  paint.sprite(spell, x - 26, y); paint.sprite(key === 'far' ? 'arrow' : 'add', x + 2, y); paint.sprite(more, x + 28, y, key === 'far' ? null : 22, key === 'far' ? null : 22)
}
function shops (frame, paint, shake, bob) {
  const { play: g, time, hint } = frame; const { s, shop } = g; const joy = shop.joy != null && time - shop.joy < 900 ? (time - shop.joy) / 900 : 0
  paint.scene({ weapons: 'shop-weapon', goods: 'shop-item', shrine: 'shrine' }[shop.kind]); purse(paint, s)
  if (shop.kind === 'weapons') {
    const m = s.team[shop.index]; const deal = nextGear(s, m); const gear = TEAM[m.id].gear; const st = stats(m)
    paint.panel(84, 112, 192, 46)
    paint.sprite(m.weapon ? `${gear}-${m.weapon}` : 'blade', 106, 135); paint.digits(st.power, 134, 135)
    if (deal) { paint.sprite('arrow', 162, 135); paint.sprite(`${gear}-${deal.tier}`, 186, 135); paint.digits(st.power + 1, 214, 135); price(paint, s, deal.price, 250, 135) } else paint.sprite('crown', 200, 135)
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
      if (good.steps) { paint.sprite('crosspad', 184, 135); paint.sprite('add', 208, 135); paint.digits(1, 228, 135) }
      if (good.guard) { paint.sprite('ui-boom', 184, 135, 28, 24); paint.sprite('subtract', 208, 135); paint.digits(1, 228, 135) }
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
      paint.stand(`${m.id}-${look(next)}-${on ? 'cheer' : 'ready'}`, x, 156 - (on ? Math.abs(Math.sin(time / 170)) * 5 : 0))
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
function team (frame, paint, shake) {
  const { play: g, time } = frame; const { s } = g; const m = s.team[g.team.index]; const st = stats(m); const base = skin(s, m.id)
  paint.scene('victory'); purse(paint, s); paint.panel(28, 32, 304, 130)
  paint.stand(base + '-ready', 88, 152); if (m.id === 'rowan') { paint.panel(28, 6, 120, 24); paint.word(heroName(s), 88, 18, 's', 106) }
  paint.sprite('ui-xp', 164, 54, 22, 18); paint.digits(m.lv, 196, 54); paint.bar(224, 54, 90, m.lv >= GROW.top ? 1 : m.xp / GROW.level)
  paint.sprite('heart', 164, 82, 18, 16); paint.digits(st.hearts, 196, 82)
  paint.sprite(m.weapon ? `${TEAM[m.id].gear}-${m.weapon}` : 'blade', 246, 84); paint.digits(st.power, 280, 82)
  paint.sprite('ui-go', 164, 112); paint.digits(st.steps, 196, 112); paint.sprite('pw-arrows', 246, 112); paint.digits(st.reach, 280, 112)
  TEAM[m.id].spells.filter((x, i) => x && (m.id !== 'rowan' || i <= m.path.length)).forEach((x, i) => paint.sprite(SPELL[x], 172 + i * 34, 142)); if (m.worn) paint.sprite(GOODS[m.worn].art, 262, 142)
  roster(paint, s, g.team.index, 184, null, shake)
  Object.keys(s.bag).forEach((k, i) => { const x = 96 + i * 56; paint.sprite(GOODS[k].art, x, 224, 18, 16); paint.digits(s.bag[k], x + 17, 224, 'm') })
}
function prize (frame, paint) {
  const { play: g, time } = frame; const { s, prize: it } = g; const hop = Math.abs(Math.sin(time / 200)) * 5
  roam({ ...frame, hint: null }, paint, 0); paint.panel(108, 70, 144, 96)
  paint.sprite('ui-chest-open', 180, 140, 40, 42); paint.sprite(it.coins ? 'coin-big' : it.berry ? 'ui-berry' : GOODS[it.good].art, 160, 98 - hop)
  if (it.berry) { paint.sprite('arrow', 186, 98); paint.stand(skin(s, it.who) + '-front', 214, 112) } else paint.digits(it.coins || it.n, 204, 98)
}

export function draw (ctx, frame) {
  const paint = painter(ctx, frame.art); const g = frame.play; const bob = Math.round(1.6 + Math.sin(frame.time / 165) * 1.6)
  if (frame.screen === 'title') {
    paint.art.picture(ctx, 'title')
    if (frame.events.some(e => e.t === 'nope')) titleWobble.set(frame.art, frame.time)
    const gone = frame.time - titleWobble.get(frame.art)
    paint.sprite('button', PAGE[0] + (gone < 180 ? Math.round(Math.sin(gone / 18) * 3) : 0), PAGE[1] - 13 - bob); return
  }
  const gone = frame.time - g.nope; const shake = g.nope !== null && gone < 180 ? Math.round(Math.sin(gone / 18) * 3) : 0
  const a = g.anim
  if (a) return ['hit', 'miss', 'bonk', 'smile'].includes(a.kind) ? duel(frame, paint, 0, bob) : board(frame, paint, 0, bob)
  if (g.mode === 'name') return naming(frame, paint, shake)
  if (g.mode === 'saves') return saves(frame, paint, shake, bob)
  if (g.mode === 'spoils') return spoils(frame, paint, shake, bob)
  if (g.mode === 'story') return story(frame, paint, shake, bob)
  if (g.mode === 'team') return team(frame, paint, shake)
  if (g.mode === 'prize') return prize(frame, paint)
  if (g.shop) return shops(frame, paint, shake, bob)
  if (g.mode === 'question') return duel(frame, paint, shake, bob)
  if (g.s.battle) return board(frame, paint, shake, bob)
  roam(frame, paint, shake)
  if (g.mode === 'talk') { speech(paint, g.talk.who, [g.talk.shows], frame.time); paint.sprite('button', PAGE[0] + shake, 156 - bob) }
}
