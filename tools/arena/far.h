/* Shared by the painters of the far worlds: forge.c, ice.c and rift.c.
   gcc -O3 -march=native -ffast-math NAME.c -o NAME -lm -lpthread && ./NAME WIDTH HEIGHT out.f32 [SAMPLES]
   Output: linear RGB floats for a 110 x 44 plane standing at z = -60, seen from the middle of the ring. */
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#define T 128
#ifndef WIDE   /* above 1 the world is painted smaller around the horizon, so that more of it fits the frame */
#define WIDE 1.f
#endif
#define L(p, q, t) ((p) + ((q) - (p)) * (t))
#define EACH(m) for (int m = 0; m < 3; m++)
static float n3[T][T][T]; static int W, H, SPP = 1, ROW; static float *img;
static float nz(float x, float y, float z) {
  x -= T * floorf(x / T); y -= T * floorf(y / T); z -= T * floorf(z / T); int a = x, b = y, c = z; float u = x - a, v = y - b, w = z - c;
  a &= 127; b &= 127; c &= 127; int A = (a + 1) & 127, B = (b + 1) & 127, C = (c + 1) & 127; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  return L(L(L(n3[a][b][c], n3[A][b][c], u), L(n3[a][B][c], n3[A][B][c], u), v), L(L(n3[a][b][C], n3[A][b][C], u), L(n3[a][B][C], n3[A][B][C], u), v), w);
}
static float fbm(float x, float y, float z, int o) { float s = 0, a = .5f, t = 0; for (int i = 0; i < o; i++) { s += a * nz(x, y, z); t += a; float q = x * 1.62f - z * 1.22f + 17.1f; z = x * 1.22f + z * 1.62f + 9.2f; x = q; y = y * 2.03f + 3.7f; a *= .5f; } return s / t; }
/* rounded lumps with sharp creases between them */
static float puff(float x, float y, float z, int o) { float s = 0, a = .5f, t = 0; for (int i = 0; i < o; i++) { s += a * fabsf(2 * nz(x, y, z) - 1); t += a; float q = x * 1.72f - y * 1.26f + 7.1f; y = x * 1.26f + y * 1.72f + 13.7f; x = q; z = z * 2.13f + 3.2f; a *= .5f; } return s / t; }
static float ss(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
static float cl(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
static float hash(float a, float b) { float s = sinf(a * 127.1f + b * 311.7f) * 43758.547f; return s - floorf(s); }
static float dot(const float *a, const float *b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
static void unit(float *a) { float l = 1 / sqrtf(dot(a, a) + 1e-20f); EACH(m) a[m] *= l; }
/* the colour of the world along a ray that starts at (0, 2, 0); X, Y = point on the plane, px = width of a pixel per metre of distance */
static void see(const float *d, float X, float Y, float px, float *s);
static void *paint(void *q) {
  (void)q; int j; while ((j = __sync_fetch_and_add(&ROW, 1)) < H) for (int i = 0; i < W; i++) {
    float a[3] = {0, 0, 0}; for (int k = 0; k < SPP; k++) {
      float u = SPP == 1 ? .5f : (k + .5f) / SPP, v = SPP == 1 ? .5f : fmodf(k * .618034f + .31f, 1), X = ((i + u) / W * 110 - 55) * WIDE, Y = 2 + (28 - (j + v) / H * 44) * WIDE, d[3] = {X, Y - 2, -70.4f}, s[3] = {0, 0, 0}; unit(d); see(d, X, Y, 110.f * WIDE / W / 70.4f, s);
      EACH(m) a[m] += s[m] < 0 ? 0 : s[m] > 6 ? 6 : s[m]; }
    EACH(m) img[(j * W + i) * 3L + m] = a[m] / SPP;
  }
  return 0;
}
static void setup(void);
int main(int c, char **v) {
  W = atoi(v[1]); H = atoi(v[2]); if (c > 4) SPP = atoi(v[4]); img = malloc(W * (long)H * 12); srand(11); for (int a = 0; a < T; a++) for (int b = 0; b < T; b++) for (int d = 0; d < T; d++) n3[a][b][d] = rand() / (float)RAND_MAX;
  setup(); pthread_t t[4]; for (int k = 0; k < 4; k++) pthread_create(t + k, 0, paint, 0); for (int k = 0; k < 4; k++) pthread_join(t[k], 0);
  FILE *f = fopen(v[3], "wb"); fwrite(img, 12, W * (long)H, f); fclose(f); return 0;
}
