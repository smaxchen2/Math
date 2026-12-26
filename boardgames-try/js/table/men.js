// Pieces that keep their place in the picture between two drawings, so that a move slides instead of blinking.
const NS = 'http://www.w3.org/2000/svg';
// want: Map key -> {x, y, art, id, k}. move: {from, to, path} tells which piece went where. Returns nothing; the layer remembers its pieces.
export function men(layer, want, move, still) {
  const had = (layer._men ??= new Map()), next = new Map(); if (move && had.has(move.from) && want.has(move.to) && had.get(move.from).id === want.get(move.to).id) { const o = had.get(move.from); had.get(move.to)?.g.remove(); had.delete(move.from); had.delete(move.to); layer.append(o.g); next.set(move.to, o); o.slid = true; }
  for (const [k, w] of want) { let o = next.get(k); if (!o && had.has(k)) { const h = had.get(k); if (h.id === w.id) { o = h; had.delete(k); } } if (!o) { o = { g: document.createElementNS(NS, 'g'), id: w.id }; o.g.innerHTML = `<g class="man">${w.art}</g>`; const old = had.get(k); o.g.setAttribute('class', 'cell' + (still ? '' : old ? ' turned' : ' fresh')); layer.append(o.g); } next.set(k, o); const at = `translate(${w.x}px,${w.y}px)`; o.g.setAttribute('transform', `translate(${w.x} ${w.y})`); o.g.style.transform = at; if (o.slid) { o.slid = false; if (move.path?.length > 2 && o.g.animate && !still) o.g.animate(move.path.map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), { duration: Math.min(1100, 190 * (move.path.length - 1)), easing: 'ease-in-out' }); } o.g.style.opacity = w.dim ? 0.45 : ''; }
  for (const o of had.values()) if (![...next.values()].includes(o)) o.g.remove(); layer._men = next;
}
// Where a tap landed, in the units of the picture.
export function spot(svg, e) { const r = svg.getBoundingClientRect(), [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number); return r.width ? [x + ((e.clientX - r.left) / r.width) * w, y + ((e.clientY - r.top) / r.height) * h] : null; }
