import { best } from './mind.js';
onmessage = (e) => { const { id, op, q } = e.data; try { postMessage({ id, r: op === 'load' ? true : best(q) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
