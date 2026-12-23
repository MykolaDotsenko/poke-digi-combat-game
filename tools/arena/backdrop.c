/* Renders the far world behind the arena: a sea of cloud at sunset, thunderheads and mountain ranges.
   gcc -O3 -march=native -ffast-math backdrop.c -o backdrop -lm -lpthread && ./backdrop WIDTH HEIGHT out.f32
   Output: linear RGB floats for a 110 x 44 plane standing at z = -60, seen from the middle of the ring. */
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#define T 128
#define L(p, q, t) ((p) + ((q) - (p)) * (t))
typedef struct { float x, y, z; } V;
static float n3[T][T][T]; static int W, H; static float *img;
/* distance to the piled-up cloud bodies, on a grid */
#define GX 280
#define GY 84
#define GZ 260
#define CELL 4.f
static float *sdf; static float S[900][4]; static int NS;
static float SUN[3] = {-.285, .072, -.955};

static float nz(float x, float y, float z) {
  x -= T * floorf(x / T); y -= T * floorf(y / T); z -= T * floorf(z / T); int a = x, b = y, c = z; float u = x - a, v = y - b, w = z - c;
  a &= 127; b &= 127; c &= 127; int A = (a + 1) & 127, B = (b + 1) & 127, C = (c + 1) & 127; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  return L(L(L(n3[a][b][c], n3[A][b][c], u), L(n3[a][B][c], n3[A][B][c], u), v), L(L(n3[a][b][C], n3[A][b][C], u), L(n3[a][B][C], n3[A][B][C], u), v), w);
}
static float fbm(float x, float y, float z, int o) { float s = 0, a = .5, t = 0; for (int i = 0; i < o; i++) { s += a * nz(x, y, z); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.2; a *= .5; } return s / t; }
/* puffy noise: rounded lumps with sharp creases between them */
static float puff(float x, float y, float z, int o) { float s = 0, a = .5, t = 0; for (int i = 0; i < o; i++) { float n = fabsf(2 * nz(x, y, z) - 1); s += a * n; t += a; x = x * 2.13 + 7.1; y = y * 2.13 + 13.7; z = z * 2.13 + 3.2; a *= .5; } return s / t; }
static float ss(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
static float rnd(void) { return rand() / (float)RAND_MAX; }

static void heap(float x, float z, float w, float h, int n) {
  for (int i = 0; i < n && NS < 900; i++) {
    float k = powf(rnd(), .8), a = rnd() * 6.283f, r = w * (1 - k * .62f) * sqrtf(rnd()), R = w * (.42f - .2f * k) * (.7f + .6f * rnd());
    float *s = S[NS++]; s[0] = x + cosf(a) * r + k * w * .12f; s[1] = -34 + k * h; s[2] = z + sinf(a) * r * .7f; s[3] = R;
  }
}
static float cloud(float x, float y, float z, int o) {
  float gx = (x + GX * CELL / 2) / CELL, gy = (y + 70) / CELL, gz = (-z + 20) / CELL; if (gx < 0 || gy < 0 || gz < 0 || gx > GX - 2 || gy > GY - 2 || gz > GZ - 2) return 0;
  int a = gx, b = gy, c = gz; float u = gx - a, v = gy - b, w = gz - c; float *g = sdf + ((long)a * GY + b) * GZ + c; long X = (long)GY * GZ, Y = GZ;
  float d = L(L(L(g[0], g[X], u), L(g[Y], g[X + Y], u), v), L(L(g[1], g[X + 1], u), L(g[Y + 1], g[X + Y + 1], u), v), w);
  if (d > 14) return 0;
  float far = ss(80, 700, -z), f = L(.062f, .027f, far), amp = L(12, 34, far);
  d += amp * ((.50f) - puff(x * f, y * f * 1.15f, z * f, o)) ;
  return d > 0 ? 0 : d < -L(3, 7, far) ? 1 : -d / L(3, 7, far);
}
static float land(float x, float z, int o) { /* sharp eroded ranges standing in the cloud sea */
  float s = 0, a = .5, w = 1, px = x * .0052f + 3.3f, pz = z * .0052f + 1.9f; for (int i = 0; i < o; i++) { float n = 1 - fabsf(2 * nz(px, 9.5f + i * 3.1f, pz) - 1); n *= n; s += a * n * w; w = n * 1.5f > 1 ? 1 : n * 1.5f; float q = px * 1.72f - pz * 1.16f; pz = px * 1.16f + pz * 1.72f + 5.3f; px = q; a *= .5f; }
  float r1 = expf(-powf((z + 330) / 85, 2)) * L(.35f, 1, ss(20, 190, fabsf(x - 15))), r2 = expf(-powf((z + 640) / 130, 2)) * 1.25f;
  return -95 + s * 235 * (r1 > r2 ? r1 : r2);
}
static float phase(float c, float g) { return (1 - g * g) / powf(1 + g * g - 2 * g * c, 1.5f) * .0796f; }
static void clear(const float *d, float X, float Y, float *s) {
  float h = d[1] < 0 ? 0 : d[1], c = d[0] * SUN[0] + d[1] * SUN[1] + d[2] * SUN[2]; if (c < 0) c = 0;
  float a = ss(0, .10, h), b = ss(.05, .24, h), e = ss(.17, .42, h);
  s[0] = L(L(L(1.05, .56, a), .13, b), .012, e); s[1] = L(L(L(.36, .115, a), .032, b), .010, e); s[2] = L(L(L(.095, .095, a), .105, b), .048, e);
  float g = powf(c, 10) * .10f + powf(c, 90) * .55f; s[0] += g * 1.5f; s[1] += g * .72f; s[2] += g * .26f;
  float disc = ss(.99955f, .99975f, c) * 9; s[0] += disc * 1.3f; s[1] += disc * .85f; s[2] += disc * .4f;
  if (e > .1f) { float q = nz(X * 8.3f + 50, Y * 8.3f, 3.3f); if (q > .92f) for (int m = 0; m < 3; m++) s[m] += (q - .92f) * 9 * e; }
}
static void *run(void *q) {
  for (long j = (long)q; j < H; j += 4) for (int i = 0; i < W; i++) {
    float X = (i + .5f) / W * 110 - 55, Y = 30 - (j + .5f) / H * 44, d[3] = {X, Y - 2, -70.4f}, r = sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), s[3]; for (int m = 0; m < 3; m++) d[m] /= r;
    float c = d[0] * SUN[0] + d[1] * SUN[1] + d[2] * SUN[2], hz[3] = {.33f, .098f, .092f}; { float g = powf(c > 0 ? c : 0, 14); hz[0] += g * .75f; hz[1] += g * .27f; hz[2] += g * .05f; }
    clear(d, X, Y, s);
    /* mountains */
    float hit = 1e9f; for (float t = 110, p = 110; t < 900; p = t, t += 1.2f + t * .0035f) { float x = d[0] * t, z = d[2] * t, y = 2 + d[1] * t; if (y > 190) break; if (y < land(x, z, 6)) { float a = p, b = t; for (int k = 0; k < 9; k++) { float m = (a + b) / 2; if (2 + d[1] * m < land(d[0] * m, d[2] * m, 9)) b = m; else a = m; } hit = b; break; } }
    if (hit < 1e8f) {
      float x = d[0] * hit, z = d[2] * hit, y = 2 + d[1] * hit, e = .35f + hit * .0009f, hx = land(x + e, z, 10) - land(x - e, z, 10), hh = land(x, z + e, 10) - land(x, z - e, 10), l = sqrtf(hx * hx + hh * hh + 4 * e * e), n[3] = {-hx / l, 2 * e / l, -hh / l};
      float sh = 1; for (float t = 3; t < 150; t *= 1.35f) { float k = (y + SUN[1] * t + .6f - land(x + SUN[0] * t, z + SUN[2] * t, 6)) / t * 9; if (k < sh) sh = k; } if (sh < 0) sh = 0;
      float dif = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]; dif = dif < 0 ? 0 : dif * sh; float side = n[0] > 0 ? n[0] : 0;
      float snow = ss(.52f, .74f, n[1] + .16f * (fbm(x * .06f, y * .06f, z * .06f, 4) - .5f) + ss(20, 100, y) * .16f), str = .75f + .5f * fbm(x * .02f, y * .22f + 3 * fbm(x * .03f, y * .02f, z * .03f, 2), z * .02f, 3);
      float al[3] = {L(.115f * str, .72f, snow), L(.085f * str, .70f, snow), L(.095f * str, .80f, snow)}, up = .5f + .5f * n[1];
      s[0] = al[0] * (dif * 5.4f + up * .20f + side * .10f + .06f); s[1] = al[1] * (dif * 2.2f + up * .13f + side * .10f + .05f); s[2] = al[2] * (dif * .72f + up * .33f + side * .34f + .10f);
      float f = expf(-hit * .00095f) * (1 - .35f * ss(30, -30, y)); for (int m = 0; m < 3; m++) s[m] = s[m] * f + hz[m] * (1 - f);
    }
    float tr = 1, col[3] = {0, 0, 0}, jit = rnd(), t = 34; int N = 230;
    for (int n = 0; n < N && tr > .015f; n++) {
      float dt = .9f + t * .0085f, tt = t + dt * jit; t += dt; if (tt > hit || tt > 1010) break;
      float x = d[0] * tt, y = 2 + d[1] * tt, z = d[2] * tt; if (y > 250 && d[1] > 0) break; float D = cloud(x, y, z, 6); if (D <= 0) continue;
      float od = 0; for (int m = 1; m <= 6; m++) { float u = m * m * 1.9f; od += cloud(x + SUN[0] * u, y + SUN[1] * u + .12f * u, z + SUN[2] * u, m < 4 ? 5 : 2) * (2 * m - 1) * 1.9f; }
      float ov = 0; for (int m = 1; m <= 3; m++) ov += cloud(x, y + m * m * 4, z, 3) * (2 * m - 1) * 4;
      float li = expf(-od * .17f) * (.55f + phase(c, .66f) * 1.7f) + expf(-od * .028f) * .10f, sky = expf(-ov * .05f), up = ss(-30, 160, y);
      float cc[3] = {li * 1.9f + sky * L(.050f, .035f, up) + .016f, li * .60f + sky * .030f + .007f, li * .17f + sky * L(.085f, .12f, up) + .022f};
      float A = 1 - expf(-D * dt * .2f), far = expf(-tt * .00085f); for (int m = 0; m < 3; m++) col[m] += tr * A * (cc[m] * far + hz[m] * (1 - far)); tr *= 1 - A;
    }
    for (int m = 0; m < 3; m++) img[(j * W + i) * 3L + m] = s[m] * tr + col[m];
  }
  return 0;
}
static void *grid(void *q) {
  for (long a = (long)q; a < GX; a += 4) for (int b = 0; b < GY; b++) for (int c = 0; c < GZ; c++) {
    float x = a * CELL - GX * CELL / 2, y = b * CELL - 70, z = 20 - c * CELL, e = 0; for (int i = 0; i < NS; i++) { float *s = S[i], u = x - s[0], v = (y - s[1]) * 1.12f, w = z - s[2], D = sqrtf(u * u + v * v + w * w) - s[3]; if (D < 60) e += expf(-D * .16f); }
    float sea = y - (-33 + 15 * (fbm(x * .013f, 4.4f, z * .013f, 3) - .5f)); e += expf(-(sea < -200 ? -200 : sea) * .16f); sdf[(a * GY + b) * GZ + c] = -logf(e + 1e-12f) / .16f;
  }
  return 0;
}
static void all(void *(*f)(void *)) { pthread_t t[4]; for (long k = 0; k < 4; k++) pthread_create(t + k, 0, f, (void *)k); for (int k = 0; k < 4; k++) pthread_join(t[k], 0); }
int main(int c, char **v) {
  W = atoi(v[1]); H = atoi(v[2]); img = malloc(W * H * 12L); sdf = malloc(sizeof(float) * GX * GY * GZ); srand(7); for (int a = 0; a < T; a++) for (int b = 0; b < T; b++) for (int d = 0; d < T; d++) n3[a][b][d] = rnd();
  float l = sqrtf(SUN[0] * SUN[0] + SUN[1] * SUN[1] + SUN[2] * SUN[2]); for (int i = 0; i < 3; i++) SUN[i] /= l;
  heap(300, -760, 110, 250, 90); heap(200, -820, 90, 205, 70); heap(120, -900, 80, 130, 36); heap(-395, -800, 120, 215, 60); heap(-300, -900, 90, 120, 34); heap(0, -950, 110, 80, 30);
  heap(120, -440, 60, 58, 40); heap(-200, -440, 62, 56, 40); heap(70, -250, 44, 12, 26); heap(-110, -235, 44, 12, 26); heap(-30, -520, 80, 40, 40);
  all(grid); all(run); FILE *f = fopen(v[3], "wb"); fwrite(img, 12, W * (long)H, f); fclose(f);
}
