// The table as one sits at it: four sides, what was thrown in the middle, my tiles in one row at the bottom. For a window that is wider
// than high, and for an upright phone with the picture turned on its side. Same rule as in table.js: everything is always in view.
import { tile } from './art.js';
import { kindOf, nameOf } from './tiles.js';
import { windOf } from './game.js';
import { text, wide, hit, plate, bubble, face, badge, pts, windBadge, ring, strip, tellLine, hand, actions, buttons } from './table.js';

const H = 4 / 3, r1 = (x) => Math.round(x * 10) / 10, ICON = { back: 'M15 5l-7 7 7 7', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', more: 'M5 12h.01M12 12h.01M19 12h.01' };
// load: { from, sets: [left, across, right], tiles: [left, across, right], mine }. As in table.js, sizes only go down during a hand.
export function layoutWide(W, Ht, load, more = {}) {
  const low = Ht < 360, small = W < 640, pad = 6, u = Math.min((W - 2 * pad) / 17.6, (Ht * 0.175) / H, 78), tw = u - 2, th = tw * H, handY = Ht - 7 - th, hand = { x: (W - u * 17.6) / 2, y: handY, u, tw, th, rows: 1, w: u * 17.6 };
  const rowH = low ? 36 : small ? 38 : 42, rowY = handY - (low ? 7 : 9) - rowH, n = more.buttons || 0, bw = n ? Math.min(n > 2 ? (small ? 60 : 80) : small ? 84 : 104, 104) : 0, act = { w: n * bw + Math.max(0, n - 1) * 10, h: rowH, y: rowY }; act.x = W - pad - act.w;
  const me = { x: pad, y: rowY, w: Math.min(more.me || 150, W * 0.42), h: rowH }, tell = { x: me.x + me.w + 6, y: rowY, h: rowH }; tell.w = (n ? act.x - 8 : W - pad) - tell.x;
  const key = low ? 34 : 38, band = { y: 3, h: key + 2 }, sideW = small ? 72 : 84, headH = low ? 42 : 48, corner = pad + 2 * key + 4, top = band.y + band.h + 4, bottom = rowY - 5, side = { w: sideW, headH, y: top, setY: top + headH + 6, bottom };
  const across = { x: corner + 8, w: W - 2 * (corner + 8), head: small ? 104 : 122 }, backW = Math.min(small ? 8.5 : 11, (across.w - across.head - 10) / 17), stripW = 9, x0 = pad + sideW + 5 + stripW + 6, x1 = W - x0, high = bottom - top;
  const setW = (m, kongs) => Math.min(sideW / 3, (bottom - side.setY - 3 * m) / (Math.max(1, m) * H + 0.3 * kongs)), acrossW = (m, four) => (m ? Math.min((band.h - 1) / (H + (four ? 0.3 : 0)), (across.w - across.head - 10 - (17 - 3 * m) * backW - 5 * m) / (3 * m)) : 0);
  const [L, A, R] = load.tiles, most = small ? 27 : Math.min(38, W / 20); let river = null;
  for (let t = Math.min(most, load.from || most); t >= 8 && !river; t -= 0.5) {
    const h = t * H + 1.5, rows = Math.floor(high / h), cols = Math.max(3, Math.ceil(Math.max(L, R, 1) / rows)), midW = x1 - x0 - 2 * (cols * t + 10), per = Math.floor(midW / t); if (rows < 1 || per < 5) continue;
    const up = Math.max(1, Math.ceil(A / per)), mine = Math.max(1, Math.ceil(load.mine / per)), free = high - (up + mine) * h; if (free < (low ? 50 : 72)) continue; river = { t, h, rows, cols, per, up, mine, free, x: x0 + cols * t + 10, w: midW };
  }
  return { W, H: Ht, pad, flat: true, small, low, one: true, hand, act, me, tell, key, band, side, across, backW, stripW, x0, x1, top, bottom, river, setW, acrossW };
}
const wonTile = (v, seat) => (v.result?.winner === seat && v.result.id != null ? v.result.id : null);
// What lies in front of a seat: its discards, or its whole hand when the hand is over.
function pile(v, seat, over) {
  if (over && v.hands && seat !== v.seat) { const id = wonTile(v, seat), l = v.hands[seat].slice(); if (id != null && !v.result.self) l.push(id); return { ids: l.sort((a, b) => a - b), mark: id }; }
  return { ids: v.river[seat].filter((t) => !t.gone).map((t) => t.id), mark: !over && v.last && v.last.seat === seat && !v.river[seat].at(-1)?.gone ? v.last.id : null };
}
const lay = ({ ids, mark }, x, y, per, t, h, p) => ids.map((id, i) => { const tx = r1(x + (i % per) * t), ty = r1(y + Math.floor(i / per) * h), w = r1(t - 1.2); return tile(kindOf(id), tx, ty, w) + (id === mark ? ring(tx, ty, w, p) : ''); }).join('');
const isKong = (m) => m.t !== 'chi' && m.t !== 'pon';
const setTiles = (m, x, y, w) => { const ks = m.ids.length ? m.ids.map(kindOf) : [null, null, null, null]; return [0, 1, 2].map((j) => tile(m.t === 'hid' ? null : ks[j], r1(x + j * w), r1(y), r1(w - 0.6))).join('') + (ks.length === 4 ? tile(ks[3], r1(x + w), r1(y - w * 0.3), r1(w - 0.6)) : ''); };
const key = (go, label, d, x, y, s, p) => `<g ${go === 'back' ? `data-do="back" role="button" tabindex="0" aria-label="${label}"` : hit(go, label)}><rect x="${r1(x)}" y="${y}" width="${s}" height="${s}" rx="11" fill="${p.panel}"/>${!ICON[d] ? text(x + s / 2, y + s / 2 + 5, d, 14, { fill: p.ink, anchor: 'middle', title: true }) : `<path transform="translate(${r1(x + s / 2 - 11)} ${y + s / 2 - 11}) scale(.917)" d="${ICON[d]}" fill="none" stroke="${p.ink}" stroke-width="${d === 'more' ? 3.4 : 2.2}" stroke-linecap="round" stroke-linejoin="round"/>`}</g>`;
const who = (v, seat, q) => hit('who', `${q.name}，${pts(v.scores[seat])}，看他的牌`, `data-v="${seat}"`);

function sidePlayer(v, seat, left, L, q, p, over) {
  const S = L.side, x = left ? L.pad : L.W - L.pad - S.w, d = L.small ? 27 : 33, on = !over && v.turn === seat && v.phase === 'play', fl = v.flowers[seat].length, sz = L.small ? 12.5 : 14, tx = x + d + 7; let s = `<g ${who(v, seat, q)}><rect x="${r1(x)}" y="${S.y}" width="${S.w}" height="${S.headH}" rx="10" fill="${p.panel}" stroke="${on ? p.main : 'none'}" stroke-width="2.5"/>`;
  s += face(q, 'mjc' + seat, x + 3, S.y + 3, d, on ? p.main : p.line) + windBadge(v, seat, x + 1, S.y + S.headH - 17, p, 10) + text(tx, S.y + (L.low ? 14 : 16), q.name, sz, { fill: p.ink, title: true }) + text(tx, S.y + (L.low ? 26 : 30), q.off ? '離線' : pts(v.scores[seat]), 11.5, { fill: p.soft }) + (fl ? text(tx, S.y + (L.low ? 38 : 43), `花${fl}`, 11.5, { fill: p.soft }) : '') + (v.ready[seat] ? badge(x + S.w - 18, S.y + S.headH - 18, '聽', p.main, p.onmain, 10) : '') + '</g>';
  const sets = v.melds[seat], kongs = sets.filter(isKong).length, w = L.setW(sets.length, kongs); let y = S.setY; for (const m of sets) { if (isKong(m)) y += w * 0.3; s += setTiles(m, left ? x : x + S.w - 3 * w, y, w); y += w * H + 3; }
  if (!over) { const n = v.holds[seat], b = Math.min(13, (L.bottom - L.top) / 17), bx = left ? x + S.w + 5 : x - 5 - L.stripW, by = L.top + (L.bottom - L.top - n * b) / 2; for (let i = 0; i < n; i++) s += `<rect x="${r1(bx)}" y="${r1(by + i * b)}" width="${L.stripW}" height="${r1(b - 1)}" rx="1.6" fill="${p.back}"/><rect x="${r1(left ? bx + L.stripW - 3 : bx)}" y="${r1(by + i * b)}" width="3" height="${r1(b - 1)}" rx="1" fill="#f3efe2"/>`; }
  const R = L.river; return s + lay(pile(v, seat, over), left ? L.x0 : L.x1 - R.cols * R.t, L.top, R.cols, R.t, R.h, p);
}
function acrossPlayer(v, seat, L, q, p, over) {
  const A = L.across, B = L.band, d = B.h - 6, on = !over && v.turn === seat && v.phase === 'play', fl = v.flowers[seat].length, sets = v.melds[seat], w = L.acrossW(sets.length, sets.some(isKong)), backs = over ? 0 : v.holds[seat], setsW = sets.length * (3 * w + 5), whole = A.head + 10 + setsW + backs * L.backW, x = (L.W - whole) / 2, tx = x + d + 9;
  let s = `<g ${who(v, seat, q)}><rect x="${r1(x)}" y="${B.y}" width="${A.head}" height="${B.h}" rx="10" fill="${p.panel}" stroke="${on ? p.main : 'none'}" stroke-width="2.5"/>${face(q, 'mjc' + seat, x + 3, B.y + 3, d, on ? p.main : p.line)}${windBadge(v, seat, x + d - 9, B.y + B.h - 17, p, 10)}${text(tx, B.y + 16, q.name, L.small ? 13 : 15, { fill: p.ink, title: true })}${text(tx, B.y + B.h - 6, q.off ? '離線' : pts(v.scores[seat]) + (fl ? `・花${fl}` : ''), 11.5, { fill: p.soft })}${v.ready[seat] ? badge(x + A.head - 19, B.y + 2, '聽', p.main, p.onmain, 11) : ''}</g>`;
  let at = x + A.head + 10; for (let i = 0; i < backs; i++) s += `<rect x="${r1(at + i * L.backW)}" y="${r1(B.y + B.h - L.backW * 1.7 - 3)}" width="${r1(L.backW - 1)}" height="${r1(L.backW * 1.7)}" rx="1.6" fill="${p.back}"/><rect x="${r1(at + i * L.backW)}" y="${r1(B.y + B.h - 5)}" width="${r1(L.backW - 1)}" height="3.4" rx="1" fill="#f3efe2"/>`; at += backs * L.backW + (backs ? 5 : 0);
  for (const m of sets) { s += setTiles(m, at, B.y + B.h - w * H, w); at += 3 * w + 5; }
  const R = L.river; return s + lay(pile(v, seat, over), L.W / 2 - (R.per * R.t) / 2, L.top, R.per, R.t, R.h, p);
}
// The middle: which seat is which wind, whose turn it is, the round, how many tiles are left, and the last discard once more, large.
function centre(v, L, people, p, over, round) {
  const R = L.river, y = L.top + R.up * R.h, cx = L.W / 2; if (over) return text(cx, y + R.free / 2 + 9, v.result.type === 'draw' ? '流局' : `${v.result.winner === v.seat ? '你' : people[v.result.winner].name}胡了`, 26, { fill: p.main, anchor: 'middle', title: true });
  const beside = (R.w - 60) / 2 >= 74, s = Math.max(44, Math.min(beside ? 104 : 88, R.free - (beside ? 6 : 24))), x = cx - s / 2, y0 = y + (R.free - s - (beside || R.free < 70 ? 0 : 18)) / 2, in0 = s * 0.27, at = [[cx, y0 + s - in0 / 2], [x + s - in0 / 2, y0 + s / 2], [cx, y0 + in0 / 2], [x + in0 / 2, y0 + s / 2]], size = Math.max(11, s * 0.17);
  // Whose turn it is: one yellow side, drawn once at the bottom and turned to where that player sits. Its outer corners follow the rounded frame, its inner ones the dark middle.
  const g = 3, m = y0 + s / 2, half = s / 2, bend = s * 0.16, tip = half - bend + (bend - g) * Math.SQRT1_2, straight = half - bend, deep = half - in0, arc = `A${r1(bend - g)} ${r1(bend - g)} 0 0 0 `;
  const side = (off) => `<path class="mj-turn" transform="rotate(${-90 * off} ${r1(cx)} ${r1(m)})" d="M${r1(cx - deep)} ${r1(m + deep)}L${r1(cx - tip)} ${r1(m + tip)}${arc}${r1(cx - straight)} ${r1(m + half - g)}L${r1(cx + straight)} ${r1(m + half - g)}${arc}${r1(cx + tip)} ${r1(m + tip)}L${r1(cx + deep)} ${r1(m + deep)}Z" fill="${p.main}"/>`;
  let o = `<rect x="${r1(x)}" y="${r1(y0)}" width="${r1(s)}" height="${r1(s)}" rx="${r1(s * 0.16)}" fill="${p.panel}" stroke="${p.line}" stroke-width="1.5"/>`;
  at.forEach(([ax, ay], off) => { const seat = (v.seat + off) % 4, on = v.phase === 'play' && v.turn === seat; if (on) o += side(off); o += text(ax, ay + size * 0.36, '東南西北'[windOf(v, seat)], size, { fill: on ? p.onmain : p.soft, anchor: 'middle', title: true }); });
  o += `<rect x="${r1(x + in0)}" y="${r1(y0 + in0)}" width="${r1(s - 2 * in0)}" height="${r1(s - 2 * in0)}" rx="6" fill="${p.deep}"/>` + text(cx, y0 + s / 2 + s * (s > 66 ? 0.04 : 0.09), v.left, Math.max(14, s * 0.24), { fill: p.ink, anchor: 'middle' }) + (s > 66 ? text(cx, y0 + s / 2 + s * 0.17, '張', s * 0.12, { fill: p.soft, anchor: 'middle' }) : '');
  if (!beside) return o + (R.free >= 70 ? plate(cx - wide(round, 13) / 2 - 6, y0 + s + 2.5, wide(round, 13) + 12, 15.5, p) + text(cx, y0 + s + 14, round, 13, { fill: p.soft, anchor: 'middle', title: true }) : '');
  const mid = y0 + s / 2; o += plate(x - 83, mid - 18, 77, round.length > 4 ? 42 : 26, p) + text(x - 12, mid + 1, round.slice(0, 4), 16, { fill: p.ink, anchor: 'end', title: true }) + (round.length > 4 ? text(x - 12, mid + 18, round.slice(4), 13, { fill: p.main, anchor: 'end', title: true }) : '');
  const l = v.last, live = l && !v.river[l.seat].at(-1)?.gone && v.river[l.seat].at(-1)?.id === l.id ? l : v.phase === 'rob' ? l : null; if (!live) return o; const h = Math.min(R.free - 26, 60), w = h / H, x2 = x + s + 12, says = `${live.seat === v.seat ? '你' : people[live.seat].name}打${nameOf(kindOf(live.id))}`; if (h < 30) return o + plate(x2 - 5, mid - 8.5, wide(says, 12) + 10, 17, p) + text(x2, mid + 4.5, says, 12, { fill: p.soft });
  return o + tile(kindOf(live.id), r1(x2), r1(mid - h / 2 - 10), r1(w), ' class="mj-last"') + plate(x2 - 5, mid + h / 2 - 7, wide(says, 12) + 10, 16.5, p) + text(x2, mid + h / 2 + 5.5, says, 12, { fill: p.soft });
}
export function drawWide(v, ui, W0, H0, people, p, round = '') {
  const zoom = Math.max(1, Math.min(2.4, W0 / 860, H0 / 480)), W = W0 / zoom, Ht = H0 / zoom, over = v.phase === 'over' || v.phase === 'done', at = (off) => (v.seat + off) % 4, n = buttons(v, ui).length, lie = (off) => pile(v, at(off), over).ids.length;
  const meW = (Ht < 360 ? 32 : 38) + 30 + (v.ready[v.seat] ? 50 : 27) + wide(pts(v.scores[v.seat]), 14) + (v.flowers[v.seat].length ? 10 + v.flowers[v.seat].length * (W < 640 && v.flowers[v.seat].length > 3 ? 15 : 22) : 0) + 14;
  const L = layoutWide(W, Ht, { from: over ? 0 : ui.from, tiles: [lie(3), lie(2), lie(1)], mine: lie(0) }, { buttons: n, me: meW }), k = L.key, R = L.river; ui.onSize?.(R.t);
  const out = [`<svg class="mj-table" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(W)} ${r1(Ht)}" width="${W0}" height="${H0}"><defs><radialGradient id="mjfelt" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="${p.felt[0]}"/><stop offset="1" stop-color="${p.felt[1]}"/></radialGradient></defs><rect width="${r1(W)}" height="${r1(Ht)}" fill="url(#mjfelt)"/>`];
  out.push(key('back', '回上一頁', 'back', L.pad, 3, k, p), ui.turn ? key('turn', '換成直的牌桌', '直的', L.pad + k + 4, 3, k, p) : '', key('learn', '教學', 'book', W - L.pad - 2 * k - 4, 3, k, p), key('more', '更多', 'more', W - L.pad - k, 3, k, p));
  out.push(centre(v, L, people, p, over, round), sidePlayer(v, at(3), true, L, people[at(3)], p, over), sidePlayer(v, at(1), false, L, people[at(1)], p, over), acrossPlayer(v, at(2), L, people[at(2)], p, over), lay(pile(v, v.seat, over), W / 2 - (R.per * R.t) / 2, L.bottom - R.mine * R.h, R.per, R.t, R.h, p));
  out.push(strip(v, ui, L, people, p), L.tell.w > 60 ? tellLine(v, ui, L, people, p) : '', hand(v, ui, L, p), actions(v, ui, L, p));
  const spot = [[W / 2, L.me.y - 20], [L.x1 - 40, L.top + 60], [W / 2, L.top + 24], [L.x0 + 40, L.top + 60]]; for (let off = 0; off < 4; off++) if (ui.shout?.[at(off)]) out.push(bubble(ui.shout[at(off)], ...spot[off], p)); return out.join('') + '</svg>';
}
