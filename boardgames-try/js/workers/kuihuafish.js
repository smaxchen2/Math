// Loads KuihuaFish (a modified Pikafish) with its CC0 network and speaks UCI lines like Stockfish does.
const at = (f) => new URL('../../vendor/kuihuafish/' + f, location.href).href, NET = '/xiangqi-c07e94a5c7cb.nnue';
const simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
const name = simd ? 'kuihuafish' : 'kuihuafish-nosimd', waiting = []; let engine = null;
importScripts(at(name + '.js'));
onmessage = (e) => (engine ? engine.postMessage(e.data) : waiting.push(e.data));
const get = async (f) => { const r = await fetch(at(f)); if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); };
(async () => {
  const [wasm, packed] = await Promise.all([get(name + '.wasm'), get('xiangqi-net.data')]); let net = new Uint8Array(packed);
  if (net[0] === 0x1f && net[1] === 0x8b) net = new Uint8Array(await new Response(new Blob([net]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const m = await KuihuaFish({
    instantiateWasm(imports, done) { WebAssembly.instantiate(wasm, imports).then((r) => done(r.instance, r.module)).catch((x) => postMessage('fatal ' + x)); return {}; },
    preRun: [(x) => x.FS.writeFile(NET, net)], print() {}, printErr() {},
  });
  m.addMessageListener((l) => postMessage(String(l))); m.postMessage('uci'); m.postMessage('setoption name EvalFile value ' + NET);
  engine = m; waiting.forEach((w) => m.postMessage(w));
})().catch((x) => postMessage('fatal ' + (x?.message || x)));
