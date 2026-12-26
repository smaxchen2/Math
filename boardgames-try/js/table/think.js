// Computer players that need a second to think do it in a worker of their own, so that the screen keeps moving. One worker for each game, started when first asked.
const here = (p) => new URL(p, import.meta.url).href, START = { star: () => new Worker(here('../workers/star.js?v=92325c3b72')) }, made = {};
export function ask(kind, v, level, ms) {
  const m = (made[kind] ??= (() => { const w = START[kind](), wait = new Map(), all = (e) => { for (const [, no] of wait.values()) no(e); wait.clear(); delete made[kind]; }; w.onmessage = ({ data }) => { const p = wait.get(data.id); if (!p) return; wait.delete(data.id); if (data.error) p[1](new Error(data.error)); else p[0](data.r); }; w.onerror = (e) => { e.preventDefault?.(); all(new Error('電腦對手沒有載入成功')); }; return { w, wait, no: 0 }; })());
  return new Promise((ok, no) => { const id = ++m.no; m.wait.set(id, [ok, no]); m.w.postMessage({ id, v, level, ms }); });
}
