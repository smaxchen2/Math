// Draws the whole table as one picture that fits the window exactly, so that nothing ever has to be scrolled.
// layout works out the places from the size alone; draw fills them from what `view` shows. Neither changes the game.
import { tile } from './art.js';
import { kindOf, nameOf, countsOf } from './tiles.js';
import { missing } from './hand.js';
import { windOf, unseen } from './game.js';

export const TITLE = "'LXGW WenKai TC', 'Kaiti TC', BiauKai, DFKai-SB, serif", BODY = "'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', system-ui, sans-serif", H = 4 / 3, r1 = (x) => Math.round(x * 10) / 10;
export const wide = (s, size) => [...String(s)].reduce((a, c) => a + (c.charCodeAt(0) > 0x2000 ? 1 : c === ' ' ? 0.3 : 0.58), 0) * size;

// load: what lies on the table now, {sets: [of the three others], tiles: [their discards], mine, from}. Without it the sizes are those that always fit.
export function layout(W, Ht, load = null) {
  const low = Ht < 560, flat = Ht < 400, pad = W < 700 ? 8 : 16, one = (W - 2 * pad) / 17.6 >= 38, u = one ? Math.min((W - 2 * pad) / 17.6, 66, (Ht * 0.2) / H) : Math.min((W - 2 * pad) / 9, 60), tw = u - 2.5, th = tw * H, rows = one ? 1 : 2;
  const actH = flat ? 44 : 52, act = { x: pad, y: Ht - (flat ? 5 : 8) - actH, w: Math.min(W - 2 * pad, 720), h: actH }; act.x = (W - act.w) / 2;
  const handY = act.y - (flat ? 6 : 9) - rows * th - (rows - 1) * 5, span = one ? u * 17.6 : u * 9, hand = { x: (W - span) / 2, y: handY, u, tw, th, rows, w: span };
  const tellH = flat ? 28 : low ? 32 : 38, tell = { x: pad, y: handY - 9 - tellH, w: W - 2 * pad, h: tellH }, meH = flat ? 0 : low ? 34 : 40, me = { x: pad, y: tell.y - 3 - meH, w: W - 2 * pad, h: meH }; if (flat) { me.w = W * 0.36; me.y = tell.y; me.h = tellH; tell.x = pad + me.w + 8; tell.w = W - pad - tell.x; }
  const top = 3, gap = 6, cw = (W - 2 * pad - 2 * gap) / 3, headH = flat ? 32 : 40;
  // Discards and sets of the others: as large as leaves room for twenty discards in each column, one row of my own and the tile that was just thrown.
  const fit = (mRows, most, must) => {
    const perRow = Math.ceil(5 / mRows), mw = Math.min((cw - 4 * (perRow - 1)) / (perRow * 3), 26), meldH = mRows * (mw * H + 3) + 2, space = me.y - 4 - top - headH - meldH;
    for (let n = Math.max(5, Math.ceil(cw / 38)); n <= most; n++) { const w = cw / n, h = w * H + 1.5, mine = flat ? 0 : Math.ceil(18 / Math.floor((W - 2 * pad) / w)) * h + 4, mid = flat ? 0 : Math.max(46, (space - mine) * 0.18), rowsIn = Math.floor((space - mine - mid) / h); if (rowsIn * n >= 18 || (must && n === most)) return { mRows, perRow, mw, meldH, river: { w, h, n, rows: Math.max(2, rowsIn) } }; }
    return null;
  }, small = Math.max(6, Math.floor(cw / 21)), F = (flat ? null : fit(3, small)) || (flat ? null : fit(2, small)) || fit(flat || cw > 330 ? 1 : 2, 16, true), { mw, meldH, river } = F;
  if (load) { // big tiles while there is little on the table; smaller ones when it fills up, and never bigger again in the same hand
    for (let n = Math.max(load.from || 0, Math.ceil(cw / 38), 4); n <= river.n; n++) {
      const w = cw / n, h = w * H + 1.5, perMe = Math.floor((W - 2 * pad) / w), mineRows = flat ? 0 : Math.max(1, Math.ceil(load.mine / perMe)), room = me.y - 4 - top - headH - mineRows * h - (flat ? 0 : 50), sets = Math.max(...load.sets), rows = Math.max(1, ...load.tiles.map((x) => Math.ceil(x / n)));
      for (const per of [1, 2, 3, 5]) { const m = Math.min(w, (cw - 4 * (per - 1)) / (3 * per)), need = Math.ceil(sets / per) * (m * H + 3); if (m >= mw - 0.01 && need + rows * h <= room) return finish({ perRow: per, mw: m, meldH: need + 2, river: { w, h, n, rows: Math.max(rows, Math.floor((room - need) / h)) }, mineRows }); }
    }
  }
  return finish({ perRow: F.perRow, mw, meldH, river, mineRows: flat ? 0 : Math.ceil(18 / Math.floor((W - 2 * pad) / river.w)) });
  function finish({ perRow, mw, meldH, river, mineRows }) {
  const perMe = Math.floor((W - 2 * pad) / river.w), mine = { x: pad, y: me.y - 4 - mineRows * river.h, w: W - 2 * pad, n: perMe, rows: mineRows, h: mineRows * river.h }, colBottom = top + headH + meldH + river.rows * river.h, mid = { x: pad, y: colBottom + 2, w: W - 2 * pad, h: Math.max(0, mine.y - colBottom - 6) };
  const cols = [3, 2, 1].map((off, i) => ({ off, x: pad + i * (cw + gap), y: top, w: cw, headH, mw, perRow, meldH, riverY: top + headH + meldH, riverH: river.rows * river.h }));
  return { W, H: Ht, pad, flat, low, one, act, hand, tell, me, cols, river, mine, mid };
  }
}
const loadOf = (v, over, from) => { const lie = (i) => v.river[i].filter((t) => !t.gone).length, others = [1, 2, 3].map((o) => (v.seat + o) % 4); return { from: over ? 0 : from, sets: others.map((i) => v.melds[i].length), tiles: others.map((i) => (over && v.hands ? v.hands[i].length + 1 : lie(i))), mine: lie(v.seat) }; };
// Where each tile of my own hand area goes: sets on the table first, then the sorted hand, the drawn tile apart at the end.
export function places(L, sets, hand, drawn) {
  const { hand: h } = L, out = [], full = L.one ? 99 : 9, still = hand.filter((t) => t !== drawn); let i = 0; const put = (extra, o) => { const row = i < full ? 0 : 1, col = row ? i - full : i; out.push({ ...o, x: r1(h.x + col * h.u + extra), y: r1(h.y + row * (h.th + 5)) }); i++; };
  sets.forEach((m, s) => { const ids = m.ids.length ? m.ids.map(kindOf) : [null, null, null, null], three = ids.slice(0, 3); three.forEach((k, j) => put(-2 * j, { set: s, k: m.t === 'hid' ? null : k, top: j === 1 && ids.length === 4 ? ids[3] : undefined })); });
  for (const t of still) put(0, { id: t }); if (drawn != null) { if (i < full && !L.one) i = full; put(h.u * 0.5, { id: drawn, drawn: true }); } return out;
}
export const text = (x, y, s, size, { fill = '#fff', anchor = 'start', title = false, weight = title ? 700 : 600, more = '' } = {}) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}" font-family="${title ? TITLE : BODY}"${more}>${s}</text>`;
export const hit = (go, label, more = '') => `data-do="mj" data-go="${go}" ${more} role="button" tabindex="0" aria-label="${label}"`;
// Words and tiles on one line; a part is a string or {k, n}: a tile and how many are left.
function line(parts, x, y, h, size, p, maxW) {
  const wT = Math.min(h * 0.72, 26), width = (q, s, w) => (typeof q === 'string' ? wide(q, s) : w + (q.n == null ? 4 : wide(q.n, s * 0.9) + 9)); let w = wT, s = size, all = parts.reduce((a, q) => a + width(q, s, w), 0); if (all > maxW) { const f = Math.max(0.72, maxW / all); w *= f; s = Math.round(s * f * 10) / 10; }
  let at = x, out = ''; for (const q of parts) { if (typeof q === 'string') { out += text(at, y + h / 2 + s * 0.36, q, s, { fill: p.ink }); } else { out += tile(q.k, r1(at), r1(y + (h - w * H) / 2), r1(w)); if (q.n != null) out += text(at + w + 3, y + h / 2 + s * 0.36, q.n, s * 0.9, { fill: p.main }); } at += width(q, s, w); } return out;
}
/* ---------- the picture ---------- */
// people[seat]: {name, img, face, bg}. ui: {sel, chi, hint, shout: [seat] => words, think}
// A tablet shows the picture of a phone, only larger.
export function draw(v, ui, wide0, high0, people, p) {
  const zoom = Math.max(1, Math.min(2, wide0 / 560, high0 / 700)), W = wide0 / zoom, Ht = high0 / zoom, over = v.phase === 'over' || v.phase === 'done', seatAt = (off) => (v.seat + off) % 4, L = layout(W, Ht, loadOf(v, over, ui.from)), out = []; ui.onSize?.(L.river.n);
  out.push(`<svg class="mj-table" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(W)} ${r1(Ht)}" width="${wide0}" height="${high0}"><defs><radialGradient id="mjfelt" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="${p.felt[0]}"/><stop offset="1" stop-color="${p.felt[1]}"/></radialGradient></defs><rect width="${r1(W)}" height="${r1(Ht)}" fill="url(#mjfelt)"/>`);
  for (const c of L.cols) out.push(column(v, ui, seatAt(c.off), c, L, people, p, over));
  if (L.mid.h >= 34) out.push(middle(v, ui, L, people, p, over)); if (L.mine.rows) out.push(riverOf(v, v.seat, L.mine.x, L.mine.y, L.mine.w, L.mine.rows, L.river, p));
  out.push(strip(v, ui, L, people, p), tellLine(v, ui, L, people, p), hand(v, ui, L, p), actions(v, ui, L, p)); for (const c of L.cols) if (ui.shout?.[seatAt(c.off)]) out.push(bubble(ui.shout[seatAt(c.off)], c.x + c.w / 2, c.y + c.headH + 26, p)); if (ui.shout?.[v.seat]) out.push(bubble(ui.shout[v.seat], W / 2, L.me.y - 14, p));
  return out.join('') + '</svg>';
}
export const plate = (x, y, w, h, p) => `<rect class="mj-plate" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="7" fill="${p.panel}"/>`;
export const bubble = (s, x, y, p) => { const w = wide(s, 26) + 30; return `<g class="mj-shout"><rect x="${r1(x - w / 2)}" y="${r1(y - 22)}" width="${r1(w)}" height="44" rx="22" fill="#fffdf6" stroke="${p.back}" stroke-width="3"/>${text(x, y + 9, s, 26, { fill: p.back2, anchor: 'middle', title: true })}</g>`; };
export const face = (q, id, x, y, d, ring) => `<clipPath id="${id}"><circle cx="${r1(x + d / 2)}" cy="${r1(y + d / 2)}" r="${d / 2}"/></clipPath><g clip-path="url(#${id})"><svg x="${r1(x)}" y="${r1(y)}" width="${d}" height="${d}" viewBox="${q.face}"><rect width="400" height="460" fill="${q.bg}"/><image href="${q.img}" width="400" height="460"/></svg></g><circle cx="${r1(x + d / 2)}" cy="${r1(y + d / 2)}" r="${d / 2}" fill="none" stroke="${ring}" stroke-width="2.5"/>`;
export const badge = (x, y, s, fill, ink, size = 14) => `<rect x="${r1(x)}" y="${r1(y)}" width="${size + 6}" height="${size + 6}" rx="5" fill="${fill}"/>${text(x + size / 2 + 3, y + size + 0.5, s, size, { fill: ink, anchor: 'middle', title: true })}`;
export const pts = (n) => (n < 0 ? '−' + -n : n) + ' 分';
export const windBadge = (v, seat, x, y, p, size) => { const w = windOf(v, seat); return badge(x, y, w ? '東南西北'[w] : '莊', w ? p.panel : p.hot, w ? p.ink : p.onmain, size); };
function column(v, ui, seat, c, L, people, p, over) {
  const q = people[seat], on = !over && (v.turn === seat && v.phase === 'play'), d = c.headH - 8, sz = c.w < 125 ? 14 : 16, x = c.x + d + 9, fl = v.flowers[seat].length; let s = `<g ${hit('who', `${q.name}，${pts(v.scores[seat])}，看他的牌`, `data-v="${seat}"`)}><rect x="${r1(c.x)}" y="${c.y}" width="${r1(c.w)}" height="${c.headH}" rx="10" fill="${p.panel}" stroke="${on ? p.main : 'none'}" stroke-width="2.5"/>`;
  s += face(q, 'mjc' + seat, c.x + 4, c.y + 4, d, on ? p.main : p.line) + text(x, c.y + (L.flat ? 14 : 17), q.name, sz, { fill: p.ink, title: true }) + text(x, c.y + c.headH - (L.flat ? 5 : 7), q.off ? '離線' : pts(v.scores[seat]) + (fl ? `・花${fl}` : ''), 12.5, { fill: p.soft }) + windBadge(v, seat, c.x + d - 10, c.y + d - 11, p, 11) + (v.ready[seat] ? badge(c.x + c.w - 22, c.y + 3, '聽', p.main, p.onmain, 13) : '') + '</g>';
  // sets on the table
  const { perRow } = c; v.melds[seat].forEach((m, i) => { const col = i % perRow, row = Math.floor(i / perRow), x0 = c.x + col * (c.mw * 3 + 4), y0 = c.y + c.headH + 3 + row * (c.mw * H + 3), ks = m.ids.length ? m.ids.map(kindOf) : [null, null, null, null]; [0, 1, 2].forEach((j) => (s += tile(m.t === 'hid' ? null : ks[j], r1(x0 + j * c.mw), r1(y0), r1(c.mw)))); if (ks.length === 4) s += tile(ks[3], r1(x0 + c.mw), r1(y0 - c.mw * 0.3), r1(c.mw)); });
  if (over && v.hands) { const l = v.hands[seat], won = v.result?.winner === seat && v.result.id != null && !v.result.self ? [...l, v.result.id] : l, n = Math.max(L.river.n, Math.ceil(won.length / Math.max(1, Math.floor(c.riverH / L.river.h)))), w = Math.min(c.w / n, L.river.w); won.slice().sort((a, b) => a - b).forEach((t, i) => (s += tile(kindOf(t), r1(c.x + (i % n) * w), r1(c.riverY + Math.floor(i / n) * (w * H + 2)), r1(w - 1)) + (t === v.result?.id && v.result.winner === seat ? ring(c.x + (i % n) * w, c.riverY + Math.floor(i / n) * (w * H + 2), w - 1, p) : ''))); return s; }
  return s + riverOf(v, seat, c.x, c.riverY, c.w, L.river.rows, L.river, p);
}
export const ring = (x, y, w, p) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(w * H)}" rx="3" fill="none" stroke="${p.last}" stroke-width="2.6"/>`;
function riverOf(v, seat, x, y, w, rows, R, p) {
  const l = v.river[seat].filter((t) => !t.gone), n = Math.max(Math.floor(w / R.w + 0.01), Math.ceil(l.length / rows)), step = Math.min(R.w, (w - R.w) / Math.max(1, n - 1)), fresh = v.last && v.phase !== 'over' && v.last.seat === seat ? v.last.id : null;
  return l.map((t, i) => { const tx = r1(x + (i % n) * step), ty = r1(y + Math.floor(i / n) * R.h), tw = r1(R.w - 1.2); return tile(kindOf(t.id), tx, ty, tw) + (t.id === fresh ? ring(tx, ty, tw, p) : ''); }).join('');
}
function middle(v, ui, L, people, p, over) {
  const m = L.mid, h = Math.min(m.h, 84), y = m.y + (m.h - h) / 2, w = Math.min((h - 6) / H, 56), last = v.last && !over && v.phase !== 'play' ? v.last : v.log.at(-1)?.e === 'discard' ? v.last : v.last && v.river[v.last.seat]?.at(-1)?.id === v.last.id && !v.river[v.last.seat].at(-1).gone ? v.last : null; const rest = `還有 ${v.left} 張`, rw = wide(rest, 14); let s = plate(L.W - L.pad - rw - 12, y + h / 2 - 11, rw + 12, 22, p) + text(L.W - L.pad - 6, y + h / 2 + 5, rest, 14, { fill: p.soft, anchor: 'end' });
  if (over) return s + text(L.W / 2, y + h / 2 + 8, v.result.type === 'draw' ? '流局' : `${v.result.winner === v.seat ? '你' : people[v.result.winner].name}胡了`, 24, { fill: p.main, anchor: 'middle', title: true }); if (!last) return s;
  const k = kindOf(last.id), who = last.seat === v.seat ? '你' : people[last.seat].name, says = Math.max(wide(who, 14) + 28, wide(nameOf(k), 18)) + 12, x = Math.min(L.W / 2 - w - 4, L.W - L.pad - rw - 18 - says - w - 4); return s + tile(k, r1(x), r1(y + (h - w * H) / 2), r1(w), ' class="mj-last"') + plate(x + w + 4, y + h / 2 - 18, says, 41, p) + text(x + w + 10, y + h / 2 - 3, who + '打出', 14, { fill: p.soft }) + text(x + w + 10, y + h / 2 + 16, nameOf(k), 18, { fill: p.ink, title: true });
}
export function strip(v, ui, L, people, p) {
  const m = L.me, q = people[v.seat], d = m.h - 4, on = v.turn === v.seat && v.phase === 'play', x = m.x + d + 8, name = '你', fl = v.flowers[v.seat].map(kindOf), sc = pts(v.scores[v.seat]); let s = `<rect x="${r1(m.x)}" y="${r1(m.y)}" width="${r1(m.w)}" height="${m.h}" rx="${m.h / 2}" fill="${p.panel}" stroke="${on ? p.main : 'none'}" stroke-width="2.5"/>` + face(q, 'mjc' + v.seat, m.x + 2, m.y + 2, d, on ? p.main : p.line);
  s += text(x, m.y + m.h / 2 + 6, name, 17, { fill: p.ink, title: true }) + windBadge(v, v.seat, x + 22, m.y + m.h / 2 - 10, p, 14) + (v.ready[v.seat] ? badge(x + 45, m.y + m.h / 2 - 10, '聽', p.main, p.onmain, 14) : ''); const x2 = x + 22 + (v.ready[v.seat] ? 50 : 27); s += text(x2, m.y + m.h / 2 + 5, sc, 14, { fill: p.soft }); const fw = Math.min(23, (m.h - 6) / H), right = m.x + m.w - 12, fx = Math.max(x2 + wide(sc, 14) + 8, right - fl.length * fw), step = fl.length ? Math.min(fw, (right - fx) / fl.length) : 0;
  return s + fl.map((k, i) => tile(k, r1(fx + i * step), r1(m.y + (m.h - fw * H) / 2), r1(fw - 1))).join('');
}
export function advice(v) { // what the hint line knows, from what this player can see
  const n = 5 - v.melds[v.seat].length, rest = unseen(v), of = (w) => w.map((k) => ({ k, n: Math.max(0, rest[k]) })), o = v.legal, c = countsOf(v.hand.map(kindOf)); if (o?.play) return { ready: new Map(o.ready.map((r) => [r.k, of(r.waits)])), far: (k) => { c[k]--; const d = missing(c, n) - 1; c[k]++; return d; }, best: missing(c, n) - 1 };
  if (v.hand.length % 3 !== 1) return null; const d = missing(c, n) - 1, w = []; if (!d) for (let k = 0; k < 34; k++) if (c[k] < 4) { c[k]++; if (!missing(c, n)) w.push(k); c[k]--; } return { waits: of(w), away: d };
}
const count = (l) => l.map(({ k, n }) => ({ k, n: `${n}張` }));
export function tellLine(v, ui, L, people, p) {
  const t = L.tell, a = ui.hint && v.phase !== 'over' && v.phase !== 'done' ? advice(v) : null, o = v.legal; let parts = [], more = false;
  if (v.phase === 'over' || v.phase === 'done') parts = [ui.line || (v.phase === 'done' || v.final ? '這一場打完了。' : '這一局結束了。')];
  else if (ui.gone != null && !o) { parts = [`${ui.goneName}離線了，按這裡處理。`]; more = true; }
  else if (o && !o.play) { parts = [`${people[v.last.seat].name}${v.phase === 'rob' ? '要加槓 ' : '打 '}`, { k: kindOf(v.last.id) }, ui.chi ? '要用哪兩張吃？' : o.win ? '可以胡！' : '你要嗎？']; }
  else if (o?.play) {
    const k = ui.sel == null ? null : kindOf(ui.sel);
    if (o.win) parts = ['你胡了！按「胡」。']; else if (v.ready[v.seat]) parts = ['聽牌中，沒摸到就直接打出去。']; else if (!a) parts = [k == null ? '輪到你，點一張牌。' : `要打${nameOf(k)}嗎？`];
    else if (k != null && a.ready.has(k)) { parts = ['打這張就聽 ', ...count(a.ready.get(k))]; more = true; } else if (k != null) { const d = a.far(k); parts = [d > a.best && a.best > 0 ? `打這張會變遠，還差 ${d} 張才聽牌。` : d > 0 ? `打這張以後，還差 ${d} 張就聽牌。` : a.ready.size ? '打這張就不能聽牌了。' : '打這張。']; }
    else parts = [a.ready.size ? '打有「聽」記號的牌，就聽牌了。' : `輪到你，還差 ${Math.max(1, a.best)} 張聽牌。`];
  } else if (a?.waits?.length) { parts = [v.passed ? '過水，先不能胡別人。聽 ' : '你在聽 ', ...count(a.waits)]; more = true; }
  else parts = [v.phase === 'claim' || v.phase === 'rob' ? '等一下…' : `${people[v.turn].name}在想…`, ...(a?.away ? [`　你還差 ${a.away} 張聽牌。`] : [])];
  const h = t.h, bg = `<rect x="${r1(t.x)}" y="${r1(t.y)}" width="${r1(t.w)}" height="${h}" rx="9" fill="${p.panel}"/>`, body = line(parts, t.x + 10, t.y, h, L.small ? 13.5 : L.flat ? 14 : 16, p, t.w - 20 - (more ? 24 : 0));
  return more ? `<g ${ui.gone != null && !o ? hit('who', '離線的人', `data-v="${ui.gone}"`) : hit('waits', '看聽牌說明')}>${bg}${body}<circle cx="${r1(t.x + t.w - 17)}" cy="${r1(t.y + h / 2)}" r="10" fill="none" stroke="${p.main}" stroke-width="2"/>${text(t.x + t.w - 17, t.y + h / 2 + 5, '?', 14, { fill: p.main, anchor: 'middle' })}</g>` : bg + body;
}
export function hand(v, ui, L, p) {
  const h = L.hand, o = v.legal?.play ? v.legal : null, a = ui.hint && o && !v.ready[v.seat] ? new Set(o.ready.map((r) => r.k)) : new Set(), over = v.phase === 'over', extra = over && v.result?.winner === v.seat && !v.result.self && v.result.id != null ? v.result.id : null, tiles = extra == null ? v.hand : [...v.hand, extra], drawn = extra ?? (v.drawn != null && v.hand.includes(v.drawn) ? v.drawn : null);
  return setMarks(v, L, p) + places(L, v.melds[v.seat], tiles, drawn).map((t) => {
    if (t.set != null) return tile(t.k, t.x, t.y, r1(h.tw), '') + (t.top !== undefined ? tile(t.top, t.x, r1(t.y - h.tw * 0.24), r1(h.tw)) : '');
    const k = kindOf(t.id), up = ui.sel === t.id, y = up ? t.y - 9 : t.y, can = o && (!v.ready[v.seat] || t.drawn); return `<g ${can ? hit('tile', `${nameOf(k)}${t.drawn ? '，剛摸到的' : ''}${a.has(k) ? '，打這張就聽牌' : ''}`, `data-v="${t.id}" aria-pressed="${up}"`) : `role="img" aria-label="${nameOf(k)}"`}><rect x="${r1(t.x - 1.2)}" y="${r1(t.y - 2)}" width="${r1(h.u)}" height="${r1(h.th + 5)}" fill="#000" fill-opacity="0"/>${tile(k, t.x, r1(y), r1(h.tw))}${up || (over && v.result?.winner === v.seat && t.id === v.result.id) ? `<rect x="${t.x}" y="${r1(y)}" width="${r1(h.tw)}" height="${r1(h.th)}" rx="${r1(h.tw * 0.13)}" fill="none" stroke="${p.main}" stroke-width="3.4"/>` : ''}${a.has(k) ? badge(t.x + h.tw - 17, y - 4, '聽', p.back, '#fff', 13) : ''}</g>`;
  }).join('');
}
// A thin line under the sets that are on the table, so that they do not look like tiles one can throw.
function setMarks(v, L, p) { const h = L.hand; return places(L, v.melds[v.seat], [], null).filter((_, i) => i % 3 === 0).map((t) => `<rect x="${t.x}" y="${r1(t.y + h.th + 1)}" width="${r1(h.u * 3 - 7)}" height="3" rx="1.5" fill="${p.main}"/>`).join(''); }
export function buttons(v, ui) {
  const o = v.legal; if (v.phase === 'over') return [{ go: 'result', t: '看算台' }, { go: 'next', t: ui.next || '下一局', main: true, off: ui.waits }]; if (v.phase === 'done') return [{ go: 'menu', t: '回麻將' }, { go: 'begin', t: '再打一場', main: true }]; if (!o) return [];
  if (!o.play) { if (ui.chi) return [{ go: 'nochi', t: '返回' }, ...o.chi.map((f) => ({ go: 'chi', v: f, tiles: [0, 1, 2].map((i) => f + i), main: true, t: '吃' + [0, 1, 2].map((i) => nameOf(f + i)).join('') }))]; return [{ go: 'pass', t: '過' }, ...(o.chi ? [{ go: o.chi.length > 1 ? 'askchi' : 'chi', v: o.chi[0], t: '吃' }] : []), ...(o.pon ? [{ go: 'pon', t: '碰' }] : []), ...(o.kan ? [{ go: 'kan', t: '槓' }] : []), ...(o.win ? [{ go: 'win', t: '胡', main: true }] : [])]; }
  if (v.ready[v.seat] && !o.win && !o.hid.length && !o.add.length) return []; const k = ui.sel == null ? null : kindOf(ui.sel), out = [...o.hid.map((x) => ({ go: 'hid', v: x, t: '槓', k: x })), ...o.add.map((x) => ({ go: 'add', v: x, t: '槓', k: x }))].slice(0, 2);
  if (!v.ready[v.seat] && k != null && o.ready.some((r) => r.k === k)) out.push({ go: 'ready', t: '聽', sub: '宣告聽牌' }); out.push({ go: 'throw', t: k == null ? (v.ready[v.seat] ? '打出去' : '打出') : `打${nameOf(k)}`, main: !o.win, off: k == null && !v.ready[v.seat] }); if (o.win) out.push({ go: 'win', t: '胡', main: true }); return out;
}
export function actions(v, ui, L, p) {
  const l = buttons(v, ui), a = L.act, gap = 10; if (!l.length) return ''; const w = (a.w - gap * (l.length - 1)) / l.length;
  return l.map((b, i) => { const x = r1(a.x + i * (w + gap)), fill = b.main && !b.off ? p.main : p.panel, ink = b.main && !b.off ? p.onmain : p.ink, size = Math.floor(Math.min(b.t.length > 4 ? 18 : 22, (w - 10) / wide(b.t, 1))), cy = a.y + a.h / 2, tileW = 24, label = b.t + (b.k == null ? '' : nameOf(b.k)); let body; if (b.tiles) { const tw3 = Math.min(30, (w - 12) / 3); body = b.tiles.map((k, j) => tile(k, r1(x + w / 2 + (j - 1.5) * tw3), r1(cy - (tw3 * H) / 2), r1(tw3 - 1))).join(''); } else if (b.k != null) body = text(x + w / 2 - 16, cy + 8, b.t, size, { fill: ink, anchor: 'middle', title: true }) + tile(b.k, r1(x + w / 2 + 2), r1(cy - (tileW * H) / 2), tileW); else if (b.sub && w > 84) body = text(x + w / 2, cy + 1, b.t, 21, { fill: ink, anchor: 'middle', title: true }) + text(x + w / 2, cy + 18, b.sub, 12.5, { fill: p.soft, anchor: 'middle' }); else body = text(x + w / 2, cy + size * 0.36, b.t, size, { fill: ink, anchor: 'middle', title: true });
    return `<g ${b.off ? `role="img" aria-label="${label}"` : hit(b.go, label + (b.sub || ''), b.v == null ? '' : `data-v="${b.v}"`)}${b.off ? ' opacity=".5"' : ''}><rect x="${x}" y="${r1(a.y)}" width="${r1(w)}" height="${a.h}" rx="13" fill="${fill}" stroke="${p.line}" stroke-width="2"/>${body}</g>`; }).join('');
}
