// Game records: SGF for 圍棋, PGN for 西洋棋 and 象棋. Reading is strict: a move the rules refuse stops the import.
import { FishGame, readMove, iccs } from './rules-fish.js';
import { GoGame } from './rules-go.js';
export function newGame(kind, o = {}) { return kind === 'go' ? new GoGame(o.size || 9, o.komi ?? 7.5, o.setup, o.first || 0) : new FishGame(kind, o.fen); }
export function rebuild(rec, upto = rec.moves.length) { const g = newGame(rec.kind, rec.opts); for (const m of rec.moves.slice(0, upto)) if (!g.play(m)) throw new Error('不合規則的棋步：' + m); return g; }
const esc = (s) => String(s ?? '').replace(/([\]\\])/g, '\\$1');
const day = (t) => { const d = new Date(t || Date.now()); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')]; };
const RES = (r) => (!r ? '*' : r.winner === 0 ? '1-0' : r.winner === 1 ? '0-1' : '1/2-1/2');
export function write(rec) {
  const [a, b] = rec.names || ['', ''], r = rec.result;
  if (rec.kind === 'go') {
    const o = rec.opts || {}, re = !r ? '' : r.sgf || (r.winner == null ? '0' : (r.winner ? 'W' : 'B') + '+' + (/時間/.test(r.why) ? 'T' : 'R'));
    const st = (k, l) => (l?.length ? k + l.map((m) => `[${m}]`).join('') : '');
    return `(;GM[1]FF[4]CA[UTF-8]AP[SanguoChess]SZ[${o.size || 9}]KM[${o.komi ?? 7.5}]RU[Chinese]PB[${esc(a)}]PW[${esc(b)}]DT[${day(rec.at).join('-')}]${rec.title ? `GN[${esc(rec.title)}]` : ''}${re ? `RE[${re}]` : ''}${st('AB', o.setup?.b)}${st('AW', o.setup?.w)}${o.first ? 'PL[W]' : ''}\n` +
      rec.moves.map((m, i) => `;${(i + (o.first || 0)) % 2 ? 'W' : 'B'}[${m === 'pass' ? '' : m}]${rec.notes?.[i + 1] ? `C[${esc(rec.notes[i + 1])}]` : ''}`).join('') + ')\n';
  }
  const xq = rec.kind === 'xiangqi', g = newGame(rec.kind, rec.opts), q = (s) => String(s ?? '').replace(/["\\]/g, ''), out = [];
  let head = `[Event "${q(rec.title || '三國棋局')}"]\n[Site "-"]\n[Date "${day(rec.at).join('.')}"]\n[Round "-"]\n[${xq ? 'Red' : 'White'} "${q(a)}"]\n[Black "${q(b)}"]\n[Result "${RES(r)}"]\n`;
  if (xq) head = '[Game "Chinese Chess"]\n' + head + '[Format "ICCS"]\n';
  if (rec.opts?.fen) head += `[SetUp "1"]\n[FEN "${rec.opts.fen}"]\n`;
  let no = 1, w = g.turn === 0; if (!w) out.push('1...');
  rec.moves.forEach((m, i) => { if (w) out.push(no + '.'); out.push(xq ? iccs(m) : g.label(m)); if (rec.notes?.[i + 1]) out.push(`{${q(rec.notes[i + 1]).replace(/[{}]/g, '')}}`); g.play(m); if (!w) no++; w = !w; });
  g.free(); out.push(RES(r)); let line = '', body = '';
  for (const t of out) { if ((line + ' ' + t).length > 78) { body += line + '\n'; line = t; } else line += (line ? ' ' : '') + t; }
  return head + '\n' + body + line + '\n';
}
export function read(text) {
  const t = String(text).replace(/^\uFEFF/, '').trim(); if (!t) throw new Error('沒有內容'); if (t.length > 2e5) throw new Error('檔案太大');
  return /^\(\s*;/.test(t) || /;\s*[BW]\s*\[/.test(t) ? readSgf(t) : readPgn(t);
}
function readSgf(t) {
  const props = [], notes = {}; let i = t.indexOf(';'), depth = 0, cur = null; if (i < 0) throw new Error('看不懂這份圍棋棋譜');
  for (; i < t.length; i++) {
    const c = t[i];
    if (c === ';') { cur = {}; props.push(cur); }
    else if (c === '(') depth++;                      // the first branch is the main line
    else if (c === ')') { break; }
    else if (/[A-Za-z]/.test(c)) {
      let k = ''; while (/[A-Za-z]/.test(t[i])) { if (/[A-Z]/.test(t[i])) k += t[i]; i++; }
      const vals = []; for (;;) { while (/\s/.test(t[i])) i++; if (t[i] !== '[') break; let v = ''; i++; while (i < t.length && t[i] !== ']') { if (t[i] === '\\') i++; v += t[i++]; } i++; vals.push(v); }
      i--; if (cur) cur[k] = (cur[k] || []).concat(vals);
    }
  }
  const h = props[0] || {}, size = +(h.SZ?.[0] || 19); if (h.GM && h.GM[0].trim() !== '1') throw new Error('這不是圍棋棋譜'); if (![9, 13, 19].includes(size)) throw new Error(`目前只支援 9、13、19 路，這份是 ${size} 路`);
  const setup = h.AB || h.AW ? { b: h.AB || [], w: h.AW || [] } : undefined, mv = []; let first = h.PL?.[0]?.[0]?.toUpperCase() === 'W' ? 1 : 0, started = false;
  props.forEach((n) => { for (const [k, c] of [['B', 0], ['W', 1]]) if (n[k]) { if (!started) { first = c; started = true; } mv.push([c, n[k][0].trim()]); if (n.C) notes[mv.length] = n.C[0]; } });
  let komi = parseFloat(h.KM?.[0]); if (!Number.isFinite(komi)) komi = 7.5; if (Math.abs(komi) > 100) komi /= 50;
  const g = new GoGame(size, komi, setup, first), rec = { kind: 'go', opts: { size, komi, ...(setup && { setup }), ...(first && { first }) }, moves: g.moves, names: [h.PB?.[0] || '黑方', h.PW?.[0] || '白方'], title: h.GN?.[0] || h.EV?.[0] || '', notes };
  mv.forEach(([c, m], k) => { const mm = !m || (m === 'tt' && size <= 19) ? 'pass' : m.toLowerCase(); if (g.turn !== c) throw new Error(`第 ${k + 1} 手輪到的一方不對`); if (!g.play(mm)) throw new Error(`第 ${k + 1} 手不合規則：${g.why(mm) || '已經結束'}`); });
  const re = h.RE?.[0] || ''; if (/^[BW]\+/i.test(re)) { const w = /^W/i.test(re) ? 1 : 0, d = parseFloat(re.slice(2)); rec.result = { winner: w, why: d ? `贏 ${d} 目` : /T/i.test(re.slice(2)) ? '對方時間到' : '對方認輸', sgf: re }; } else if (/^(0|draw|jigo)$/i.test(re)) rec.result = { winner: null, why: '平手', sgf: '0' };
  rec.moves = g.moves.slice(); return rec;
}
function readPgn(t) {
  const h = {}; for (const m of t.matchAll(/^\s*\[(\w+)\s+"([^"]*)"\]\s*$/gm)) h[m[1]] ??= m[2];
  let body = t.replace(/^\s*\[\w+\s+"[^"]*"\]\s*$/gm, '\n'); const nx = body.search(/\S[\s\S]*?(?=\n\s*\n\s*\n)/); void nx;
  const xq = /chinese|xiangqi|象棋/i.test(h.Game || h.Variant || '') || h.Red != null || /[炮砲馬马車车兵卒相象仕士帥帅將将][一二三四五六七八九1-9１-９]|[A-I]\d-[A-I]\d/.test(body), kind = xq ? 'xiangqi' : 'chess';
  if (h.Variant && !xq && !/standard|chess|from position/i.test(h.Variant)) throw new Error('目前不支援這種變體：' + h.Variant);
  const g = newGame(kind, { fen: h.FEN }), notes = {}, rec = { kind, opts: h.FEN ? { fen: h.FEN } : {}, names: [h.Red || h.White || (xq ? '紅方' : '白方'), h.Black || '黑方'], title: h.Event && h.Event !== '-' && h.Event !== '?' ? h.Event : '', notes };
  let i = 0, res = h.Result, depth = 0;
  const toks = body.match(/\{[^}]*\}|;[^\n]*|\(|\)|\$\d+|[^\s(){}]+/g) || [];
  for (let k of toks) {
    if (k[0] === '{') { if (!depth && k.length > 2) notes[g.moves.length] = k.slice(1, -1).trim(); continue; }
    if (k[0] === ';' || k[0] === '$') continue; if (k === '(') { depth++; continue; } if (k === ')') { depth--; continue; } if (depth) continue;
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(k)) { res = k; break; }
    k = k.replace(/^\d+\s*\.+/, '').replace(/^\d+[.、]/, ''); if (!k || /^\.+$/.test(k) || /^\d+$/.test(k)) continue;
    const m = readMove(g, k); if (!m) { g.free(); throw new Error(`第 ${i + 1} 步看不懂或不合規則：${k.slice(0, 12)}`); } g.play(m); i++;
  }
  rec.moves = g.moves.slice(); if (!rec.moves.length && !h.FEN) { g.free(); throw new Error('裡面沒有棋步'); }
  const own = g.result(); g.free();
  rec.result = own || (res === '1-0' ? { winner: 0, why: '對方認輸' } : res === '0-1' ? { winner: 1, why: '對方認輸' } : res === '1/2-1/2' ? { winner: null, why: '雙方同意和棋' } : null);
  return rec;
}
