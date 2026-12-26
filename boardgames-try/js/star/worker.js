import { best } from './mind.js';
onmessage = (e) => { const { id, v, level, ms } = e.data; try { postMessage({ id, r: best(v, level, ms) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
