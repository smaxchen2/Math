// Small convolution kernels for the Go network. No libc.
// Built twice: with -msimd128 and without, from the same source.
typedef float v4 __attribute__((vector_size(16), aligned(4)));
#define EXP(n) __attribute__((export_name(n)))
extern unsigned char __heap_base;
static unsigned long top = 0;
__attribute__((used, no_builtin)) void *memset(void *d, int v, unsigned long n) { unsigned char *p = d; while (n--) *p++ = (unsigned char)v; return d; }
EXP("alloc") void *alloc(unsigned long bytes) {
  if (!top) top = ((unsigned long)&__heap_base + 15) & ~15ul;
  unsigned long p = top; top = (top + bytes + 15) & ~15ul;
  unsigned long need = (top + 65535) >> 16, have = __builtin_wasm_memory_size(0);
  if (need > have && __builtin_wasm_memory_grow(0, need - have) == (unsigned long)-1) return 0;
  return (void *)p;
}
// in: [N*N][ci], out: [N*N][co], w: [k][k][ci][co]; same padding, stride 1. co is a multiple of 4 or 1.
EXP("conv") void conv(const float *in, float *out, const float *w, int N, int k, int ci, int co) {
  int r = k / 2, cv = co / 4;
  for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float *o = out + (y * N + x) * co;
    for (int i = 0; i < co; i++) o[i] = 0;
    for (int dy = -r; dy <= r; dy++) {
      int yy = y + dy; if (yy < 0 || yy >= N) continue;
      for (int dx = -r; dx <= r; dx++) {
        int xx = x + dx; if (xx < 0 || xx >= N) continue;
        const float *a = in + (yy * N + xx) * ci;
        const float *kw = w + ((dy + r) * k + (dx + r)) * ci * co;
        const float *wp[4]; float av[4]; int n = 0;
        for (int c = 0; c < ci; c++) {
          if (a[c] == 0) continue;            // ReLU leaves many zeros
          av[n] = a[c]; wp[n++] = kw + c * co;
          if (n == 4) {
            if (cv) {
              v4 a0 = {av[0],av[0],av[0],av[0]}, a1 = {av[1],av[1],av[1],av[1]}, a2 = {av[2],av[2],av[2],av[2]}, a3 = {av[3],av[3],av[3],av[3]};
              const v4 *p0 = (const v4 *)wp[0], *p1 = (const v4 *)wp[1], *p2 = (const v4 *)wp[2], *p3 = (const v4 *)wp[3];
              v4 *q = (v4 *)o;
              for (int i = 0; i < cv; i++) q[i] += a0 * p0[i] + a1 * p1[i] + a2 * p2[i] + a3 * p3[i];
            } else for (int i = 0; i < co; i++) o[i] += av[0]*wp[0][i] + av[1]*wp[1][i] + av[2]*wp[2][i] + av[3]*wp[3][i];
            n = 0;
          }
        }
        for (int j = 0; j < n; j++) for (int i = 0; i < co; i++) o[i] += av[j] * wp[j][i];
      }
    }
  }
}
// out = relu(in * scale + bias)
EXP("bnrelu") void bnrelu(const float *in, float *out, const float *s, const float *b, int area, int c) {
  for (int p = 0; p < area; p++) for (int i = 0; i < c; i++) {
    float v = in[p * c + i] * s[i] + b[i]; out[p * c + i] = v > 0 ? v : 0;
  }
}
EXP("add") void add(float *a, const float *b, int n) { for (int i = 0; i < n; i++) a[i] += b[i]; }
EXP("addch") void addch(float *a, const float *bias, int area, int c) { for (int p = 0; p < area; p++) for (int i = 0; i < c; i++) a[p * c + i] += bias[i]; }
EXP("matmul") void matmul(const float *v, float *out, const float *w, int ci, int co) {
  for (int i = 0; i < co; i++) out[i] = 0;
  for (int c = 0; c < ci; c++) { float a = v[c]; if (a != 0) for (int i = 0; i < co; i++) out[i] += a * w[c * co + i]; }
}
// kind 0: mean, mean*f1, max    kind 1: mean, mean*f1, mean*f2
EXP("pool") void pool(const float *in, float *out, int area, int c, int kind, float f1, float f2) {
  for (int i = 0; i < c; i++) {
    float s = 0, m = -1e30f;
    for (int p = 0; p < area; p++) { float v = in[p * c + i]; s += v; if (v > m) m = v; }
    s /= area; out[i] = s; out[c + i] = s * f1; out[2 * c + i] = kind ? s * f2 : m;
  }
}
