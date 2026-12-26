import { GoNet, floatsFromHalf } from './net';
import { choose, ownership } from './search';
let ready: Promise<GoNet> | null = null;
const url = (f: string) => new URL(f, (self as any).location.href).href;
async function load(): Promise<GoNet> {
  const spec = await (await fetch(url('g170-b6c96.json'))).json();
  const h = new Uint16Array(await (await fetch(url('g170-b6c96.bin'))).arrayBuffer());
  let mod: WebAssembly.WebAssemblyInstantiatedSource;
  try { mod = await WebAssembly.instantiate(await (await fetch(url('net-simd.wasm'))).arrayBuffer(), {}); }
  catch { mod = await WebAssembly.instantiate(await (await fetch(url('net-plain.wasm'))).arrayBuffer(), {}); }
  return new GoNet(spec, mod.instance, floatsFromHalf(h));
}
self.onmessage = async (e: MessageEvent) => {
  const { id, op, q } = e.data;
  try {
    const net = await (ready ??= load());
    (self as any).postMessage({ id, r: op === 'own' ? ownership(net, q) : op === 'load' ? true : choose(net, q, () => performance.now(), Math.random) });
  } catch (err) { if (op === 'load') ready = null; (self as any).postMessage({ id, error: String(err) }); }
};
