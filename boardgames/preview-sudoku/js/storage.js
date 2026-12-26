// Keeps settings, the game in progress and finished games in this browser. Falls back to memory if storage is blocked.
const mem = {}, K = 'qfds.'; export const load = (k, d) => { try { const v = localStorage.getItem(K + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } };
export const save = (k, v) => { mem[k] = v; try { v == null ? localStorage.removeItem(K + k) : localStorage.setItem(K + k, JSON.stringify(v)); return true; } catch { return false; } };
export const games = () => load('games', []);
export function keep(rec) { const l = games().filter((g) => g.id !== rec.id); l.unshift(rec); save('games', l.slice(0, 300)); }
export const drop = (id) => save('games', games().filter((g) => g.id !== id));
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
