// Runs the g170-b6c96 network with the kernels in net.c.
export type NetOut = { policy: Float32Array; pass: number; win: number; loss: number; lead: number; own: Float32Array };
type Conv = { k: number; i: number; o: number; w: number };
type Bn = { c: number; s: number; b: number };
type Mm = { i: number; o: number; w: number };

export function floatsFromHalf(h: Uint16Array): Float32Array {
  const out = new Float32Array(h.length);
  for (let n = 0; n < h.length; n++) {
    const b = h[n], s = b & 0x8000 ? -1 : 1, e = (b >> 10) & 31, m = b & 1023;
    out[n] = e === 0 ? s * m * 2 ** -24 : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  return out;
}

export class GoNet {
  private x: any; private W = 0; private buf: Record<string, number> = {}; private A = 0;
  constructor(private spec: any, instance: WebAssembly.Instance, weights: Float32Array) {
    this.x = instance.exports;
    this.W = this.x.alloc(weights.length * 4);
    this.f(this.W, weights.length).set(weights);
    for (const [k, n] of Object.entries({ sp: 361 * 22, gl: 19, t: 361 * 96, a: 361 * 96, b: 361 * 96, c: 361 * 96, d: 361 * 96, p3: 288, g: 96, z: 361 * 4, v: 192 })) this.buf[k] = this.x.alloc(n * 4);
  }
  private f(ptr: number, n: number) { return new Float32Array(this.x.memory.buffer, ptr, n); }
  private wp(o: number) { return this.W + o * 4; }
  private conv(from: string, to: string, c: Conv, N: number) { this.x.conv(this.buf[from], this.buf[to], this.wp(c.w), N, c.k, c.i, c.o); }
  private bn(from: string, to: string, b: Bn) { this.x.bnrelu(this.buf[from], this.buf[to], this.wp(b.s), this.wp(b.b), this.A, b.c); }
  private mm(from: string, to: string, m: Mm) { this.x.matmul(this.buf[from], this.buf[to], this.wp(m.w), m.i, m.o); }

  run(spatial: Float32Array, global: Float32Array, N: number): NetOut {
    const s = this.spec, B = this.buf, A = (this.A = N * N), f1 = (N - 14) * 0.1, f2 = (N - 14) * (N - 14) * 0.01 - 0.1;
    this.f(B.sp, A * 22).set(spatial); this.f(B.gl, 19).set(global);
    this.conv('sp', 't', s.conv1, N); this.mm('gl', 'g', s.ginput); this.x.addch(B.t, B.g, A, 96);
    for (const b of s.blocks) {
      this.bn('t', 'a', b.pre);
      if (b.t === 'o') this.conv('a', 'b', b.w1, N);
      else {
        this.conv('a', 'b', b.w1a, N); this.conv('a', 'c', b.w1b, N); this.bn('c', 'd', b.gbn);
        this.x.pool(B.d, B.p3, A, b.gbn.c, 0, f1, 0); this.mm('p3', 'g', b.w1r); this.x.addch(B.b, B.g, A, b.w1a.o);
      }
      this.bn('b', 'c', b.mid); this.conv('c', 'd', b.w2, N); this.x.add(B.t, B.d, A * 96);
    }
    this.bn('t', 'a', s.tip);
    this.conv('a', 'b', s.p1, N); this.conv('a', 'c', s.g1, N); this.bn('c', 'd', s.g1bn);
    this.x.pool(B.d, B.p3, A, s.g1bn.c, 0, f1, 0); this.mm('p3', 'g', s.g2b); this.x.addch(B.b, B.g, A, s.p1.o);
    this.bn('b', 'c', s.p1bn); this.conv('c', 'z', s.p2, N); this.mm('p3', 'v', s.pass);
    const policy = this.f(B.z, A).slice(), pass = this.f(B.v, 1)[0];
    this.conv('a', 'b', s.v1, N); this.bn('b', 'c', s.v1bn); this.conv('c', 'z', s.own, N);
    const own = this.f(B.z, A).map(Math.tanh);
    this.x.pool(B.c, B.p3, A, s.v1bn.c, 1, f1, f2); this.mm('p3', 'v', s.v2);
    const v = this.f(B.v, s.v2.o), bias = this.f(this.wp(s.v2b), s.v2.o);
    for (let i = 0; i < v.length; i++) v[i] = Math.max(0, v[i] + bias[i]);
    this.mm('v', 'g', s.v3); const val = this.f(B.g, 3).slice(), b3 = this.f(this.wp(s.v3b), 3);
    this.mm('v', 'g', s.sv3); const sv = this.f(B.g, 4).slice(), bs = this.f(this.wp(s.sv3b), 4);
    const w = val[0] + b3[0], l = val[1] + b3[1], m = Math.max(w, l), ew = Math.exp(w - m), el = Math.exp(l - m);
    return { policy, pass, win: ew / (ew + el), loss: el / (ew + el), lead: (sv[2] + bs[2]) * 20, own };
  }
}
