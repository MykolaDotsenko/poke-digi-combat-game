/* Renders the far world of the storm meadows: golden grass under a dark cloud deck, lit by a low sun behind the viewer.
   gcc -O3 -march=native -ffast-math meadow.c -o meadow -lm -lpthread && ./meadow WIDTH HEIGHT out.f32 [SAMPLES]
   Output: linear RGB floats for a 110 x 44 plane standing at z = -60, seen from the middle of the ring. */
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#define T 128
#define L(p, q, t) ((p) + ((q) - (p)) * (t))
static float n3[T][T][T]; static int W, H, SPP = 1; static float *img; static float SUN[3] = {-.80, .17, .50};
static float nz(float x, float y, float z) {
  x -= T * floorf(x / T); y -= T * floorf(y / T); z -= T * floorf(z / T); int a = x, b = y, c = z; float u = x - a, v = y - b, w = z - c;
  a &= 127; b &= 127; c &= 127; int A = (a + 1) & 127, B = (b + 1) & 127, C = (c + 1) & 127; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  return L(L(L(n3[a][b][c], n3[A][b][c], u), L(n3[a][B][c], n3[A][B][c], u), v), L(L(n3[a][b][C], n3[A][b][C], u), L(n3[a][B][C], n3[A][B][C], u), v), w);
}
static float fbm(float x, float y, float z, int o) { float s = 0, a = .5, t = 0; for (int i = 0; i < o; i++) { s += a * nz(x, y, z); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.2; a *= .5; } return s / t; }
static float puff(float x, float y, float z, int o) { float s = 0, a = .5, t = 0; for (int i = 0; i < o; i++) { float n = fabsf(2 * nz(x, y, z) - 1); s += a * n; t += a; x = x * 2.13 + 7.1; y = y * 2.13 + 13.7; z = z * 2.13 + 3.2; a *= .5; } return s / t; }
static float ss(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }

/* thunderheads: distance to piled-up lumps, on a grid */
#define GX 280
#define GY 84
#define GZ 260
#define CELL 4.f
#define BASE 58.f
static float *sdf, B[900][4]; static int NS;
static float rnd(void) { return rand() / (float)RAND_MAX; }
static void heap(float x, float z, float w, float h, int n) {
  for (int i = 0; i < n && NS < 900; i++) {
    float k = powf(rnd(), .8), a = rnd() * 6.283f, r = w * (1 - k * .55f) * sqrtf(rnd()), R = w * (.42f - .2f * k) * (.7f + .6f * rnd()), *s = B[NS++];
    s[0] = x + cosf(a) * r + k * w * .2f; s[1] = BASE + 12 + k * h; s[2] = z + sinf(a) * r * .7f; s[3] = R;
  }
}
static float cloud(float x, float y, float z, int o) {
  float gx = (x + GX * CELL / 2) / CELL, gy = (y + 10) / CELL, gz = (-z + 20) / CELL; if (gx < 0 || gy < 0 || gz < 0 || gx > GX - 2 || gy > GY - 2 || gz > GZ - 2) return 0;
  int a = gx, b = gy, c = gz; float u = gx - a, v = gy - b, w = gz - c, *g = sdf + ((long)a * GY + b) * GZ + c; long X = (long)GY * GZ, Y = GZ;
  float d = L(L(L(g[0], g[X], u), L(g[Y], g[X + Y], u), v), L(L(g[1], g[X + 1], u), L(g[Y + 1], g[X + Y + 1], u), v), w); if (d > 14) return 0;
  float far = ss(80, 700, -z), f = L(.062f, .027f, far); d += L(12, 34, far) * (.50f - puff(x * f, y * f * 1.15f, z * f, o));
  float base = BASE + 16 * (fbm(x * .02f, 2.2f, z * .02f, 3) - .5f); d = fmaxf(d, (base - y) * .6f);
  return d > 0 ? 0 : d < -L(3, 7, far) ? 1 : -d / L(3, 7, far);
}
static void *grid(void *q) {
  for (long a = (long)q; a < GX; a += 4) for (int b = 0; b < GY; b++) for (int c = 0; c < GZ; c++) {
    float x = a * CELL - GX * CELL / 2, y = b * CELL - 10, z = 20 - c * CELL, e = 0; for (int i = 0; i < NS; i++) { float *s = B[i], u = x - s[0], v = (y - s[1]) * 1.12f, w = z - s[2], D = sqrtf(u * u + v * v + w * w) - s[3]; if (D < 60) e += expf(-D * .16f); }
    sdf[(a * GY + b) * GZ + c] = -logf(e + 1e-12f) / .16f;
  }
  return 0;
}
/* rolling hills; *wood tells how much of the height is tree crowns */
static float land(float x, float z, int o, float *wood) {
  float d = -z, far = ss(60, 900, d), h = -5 + 17 * (fbm(x * .008f + 2, 1.5f, z * .008f, o < 4 ? o : 4) - .5f) * ss(20, 130, d) + far * 34 * fbm(x * .0032f + 9, 6.5f, z * .0032f, 4) + 95 * ss(900, 1700, d) * powf(fbm(x * .0021f + 4, 2.5f, z * .0021f, 5), 1.6f);
  float grove = fbm(x * .013f + 40, 8.5f, z * .013f, 3), g = ss(.56f, .60f, grove + .05f * ss(300, 900, d)) * ss(110, 170, d), w = 0;
  if (g > 0) { float gx = floorf(x / 7), gz = floorf(z / 7), top = 0; for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) { float a = gx + i, b = gz + k, cx = (a + .2f + .6f * nz(a * 3.7f + .5f, 1.5f, b * 5.3f + .5f)) * 7, cz = (b + .2f + .6f * nz(a * 5.1f + .5f, 4.5f, b * 2.9f + .5f)) * 7, R = 4.4f + 2.6f * nz(a * 2.3f, 6.5f, b * 7.1f), q = ((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (R * R), t = q < 1 ? (3 + R * 1.5f * sqrtf(1 - q)) : 0; if (t > top) top = t; } if (o > 5) top += 1.6f * (fbm(x * .8f, 2, z * .8f, 3) - .5f) * (top > 0); w = g * top; }
  if (wood) *wood = w; return h + w;
}
/* Standing grass: rows of blades drawn one by one, the nearest first. Farther away the brush grows, so that a stroke never gets thinner than a point of the picture.
   Answers with the light on the blade: dark at the root, bright at the tip. `ear` = how heavy the tip is. */
static float stems(float x, float z, float hit, const float *d, const float *n, float pxm, float ear) {
  float w = exp2f(ceilf(log2f(fmaxf(.05f, 1.7f * pxm)))), h = w * 11, step = w * 3.2f, R = -(n[0] * d[0] + n[2] * d[2]) / fmaxf(n[1], .2f) - d[1]; if (R < .004f) R = .004f;
  float back = fminf(1.1f * h / R, step * 40 / fabsf(d[2])), zr = floorf((z - d[2] * back) / step) * step; (void)hit;
  for (; zr > z; zr -= step) {
    float s = (zr - z) / -d[2], X = x - d[0] * s, up = s * R, c = floorf(X / (w * 1.6f)), row = zr / step;
    for (int i = -2; i < 3; i++) {
      float a = c + i, q = nz(a * .731f + .3f, row * .617f, 3.3f), k = nz(a * 1.37f + 9.1f, row * .913f, 7.7f), H = h * (.35f + .75f * q); if (up > H) continue;
      float v = up / H, lean = ((k - .5f) * .7f + .16f) * h * v * v, half = w * (.62f * (1 - v * v * .8f) + ear * ss(.62f, .74f, v) * ss(1.f, .9f, v)), m = X - (a + .5f + (k - .5f)) * w * 1.6f - lean;
      if (fabsf(m) < half) return (.42f + .72f * v) * (.78f + .5f * q) * (m > half * .25f ? .84f : 1.06f) + ear * .16f * ss(.62f, .74f, v);
    }
  }
  return .46f;
}
static void deck(const float *d, float X, float Y, float *s) {
  /* The cloud base is a lumpy ceiling; the low sun skims it from below. */
  float up = d[1] < .004f ? .004f : d[1], t = 420 / (up + .055f), x = d[0] * t, z = d[2] * t, k = .0011f, e = 16;
  #define CE(a, b) (150 * (fbm((a) * k + 5, 2.2f, (b) * k, 5) - .5f) + 85 * (1 - puff((a) * k * 1.7f, 7.7f, (b) * k * 1.7f, 5)))
  float h = CE(x, z), gx = (CE(x + e, z) - CE(x - e, z)) / (2 * e), gz = (CE(x, z + e) - CE(x, z - e)) / (2 * e), l = sqrtf(gx * gx + gz * gz + 1), n[3] = {gx / l, -1 / l, gz / l};
  float dif = n[0] * SUN[0] + n[2] * SUN[2] - n[1] * .10f; dif = dif < 0 ? 0 : dif; float thick = ss(-70, 60, h), low = ss(.30f, .0f, d[1]);
  float b[3] = {L(.030f, .058f, thick), L(.040f, .072f, thick), L(.072f, .118f, thick)};
  s[0] = b[0] + dif * (.10f + .22f * low); s[1] = b[1] + dif * (.075f + .14f * low); s[2] = b[2] + dif * (.07f + .06f * low);
  /* bright gap over the horizon, brighter to the left */
  float gap = ss(.135f, .02f, d[1] + .05f * (fbm(X * .05f, Y * .16f, 5.5f, 5) - .5f) * 2.2f) * L(1, .45f, ss(-30, 40, X)); float g[3] = {.98f, .60f, .29f}; for (int m = 0; m < 3; m++) s[m] = L(s[m], g[m], gap * .85f);
  /* curtains of rain */
  float rain = ss(.50f, .72f, fbm(X * .055f + d[1] * 5 + 3, 4.4f, 1, 4)) * ss(.36f, .10f, d[1]) * (.75f + .5f * fbm((X + Y * .22f) * 2.4f, Y * .05f, 2, 3)); float r[3] = {.115f, .135f, .19f}; if (rain > 1) rain = 1; for (int m = 0; m < 3; m++) s[m] = L(s[m], r[m], rain * .78f);
}
static float seg(float px, float py, float ax, float ay, float bx, float by) { float ux = bx - ax, uy = by - ay, t = ((px - ax) * ux + (py - ay) * uy) / (ux * ux + uy * uy); t = t < 0 ? 0 : t > 1 ? 1 : t; float x = px - ax - ux * t, y = py - ay - uy * t; return sqrtf(x * x + y * y); }
/* The forgotten weather network: lattice masts and one great dish. Returns coverage; *lit = brightness. */
static float relic(float x, float y, float px, float *lit) {
  static const float M[6][4] = {{-34, 210, 62, 7}, {-150, 420, 74, 8}, {96, 330, 66, 7}, {215, 560, 80, 9}, {-20, 760, 86, 9}, {330, 900, 88, 9}}; (void)M; float c = 0, base = y; *lit = .5f;
  float w = L(3.6f, .5f, ss(0, 1, base / 60)); if (y < -8 || y > 66) return 0;
  float d = fminf(fabsf(x - w), fabsf(x + w)) - .28f, k = fmodf(y + 80, 6), a = seg(x, k, -w, 0, w, 6), b = seg(x, k, w, 0, -w, 6), e = seg(x, k, -w, 0, w, 0); d = fminf(d, fminf(fminf(a, b), e) - .16f);
  if (y > 50) d = fminf(d, seg(x, y, -6.5f, 52, 6.5f, 52) - .3f); if (y > 40) d = fminf(d, seg(x, y, -4.5f, 44, 4.5f, 44) - .3f); if (y > 58) d = fminf(d, fabsf(x) - .2f);
  if (fabsf(x) > 7) return 0; c = ss(px, -px, d); *lit = x < 0 ? 1 : .55f; return c;
}
static void *run(void *q) {
  static const float M[7][3] = {{-52, -205, 1}, {-190, -430, 1.1f}, {118, -300, 1}, {250, -540, 1.15f}, {-60, -800, 1.2f}, {430, -900, 1.2f}, {24, -520, 1.05f}};
  float len = sqrtf(SUN[0] * SUN[0] + SUN[1] * SUN[1] + SUN[2] * SUN[2]), S[3] = {SUN[0] / len, SUN[1] / len, SUN[2] / len};
  for (long j = (long)q; j < H; j += 4) for (int i = 0; i < W; i++) for (int k0 = 0; k0 < SPP; k0++) {
    float X = (i + (k0 + .5f) / SPP) / W * 110 - 55, Y = 30 - (j + (SPP == 1 ? .5f : fmodf(k0 * .618034f + .31f, 1))) / H * 44, d[3] = {X, Y - 2, -70.4f}, r = sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), s[3]; for (int m = 0; m < 3; m++) d[m] /= r;
    deck(d, X, Y, s); float hz[3]; { float f[3] = {d[0], .03f, d[2]}; (void)f; float b = L(1, .5f, ss(-30, 40, X)); hz[0] = .62f * b; hz[1] = .52f * b; hz[2] = .42f * b; }
    float hit = 1e9f; for (float t = 24, p = 24; t < 2600; p = t, t += .5f + t * .0045f) { float y = 2.3f + d[1] * t; if (y > 170) break; if (y < land(d[0] * t, d[2] * t, 5, 0)) { float a = p, b = t; for (int k = 0; k < 9; k++) { float m = (a + b) / 2; if (2.3f + d[1] * m < land(d[0] * m, d[2] * m, 7, 0)) b = m; else a = m; } hit = b; break; } }
    if (hit < 1e8f) {
      float x = d[0] * hit, z = d[2] * hit, y = 2.3f + d[1] * hit, w, e = .25f + hit * .0016f, hh0 = land(x, z, 7, &w), hx = land(x + e, z, 7, 0) - land(x - e, z, 7, 0), hh = land(x, z + e, 7, 0) - land(x, z - e, 7, 0), l = sqrtf(hx * hx + hh * hh + 4 * e * e), n[3] = {-hx / l, 2 * e / l, -hh / l}; (void)hh0;
      float sh = 1; for (float t = 2; t < 160; t *= 1.4f) { float k = (y + S[1] * t + .5f - land(x + S[0] * t, z + S[2] * t, 5, 0)) / t * 12; if (z + S[2] * t > -22) break; if (k < sh) sh = k; } if (sh < 0) sh = 0;
      /* cloud shadows wander over the fields */
      float cs = ss(.40f, .56f, fbm(x * .0065f + 3, 3.3f, z * .0065f, 3)); sh *= L(.05f, 1, cs);
      float tree = ss(1.5f, 4, w), dif = n[0] * S[0] + n[1] * S[1] + n[2] * S[2]; dif = dif < 0 ? 0 : dif; if (tree < .5f) dif = dif * .55f + .32f;   /* standing grass catches a low sun whatever the slope */
      float wave = fbm(x * .05f + 4 * fbm(x * .02f, 1, z * .02f, 2), 7.7f, z * .11f, 4), streak = tree < .5f ? stems(x, z, hit, d, n, hit / 70.4f * 110 / W, .5f) : .5f, tint = fbm(x * .018f, 5.5f, z * .018f, 4);
      float g[3] = {L(.30f, .62f, wave) * L(.8f, 1.15f, tint), L(.30f, .47f, wave), L(.075f, .13f, wave)}; float dry = ss(.45f, .65f, tint); g[0] = L(g[0] * .62f, g[0], dry); g[2] = L(g[2] * 1.2f, g[2], dry); float f = .55f + .9f * streak; for (int m = 0; m < 3; m++) g[m] *= f;
      float tr[3] = {.075f, .115f, .045f}, v = .45f + .75f * nz(x * .9f, y * .9f, z * .9f) + .5f * ss(.46f, .56f, nz(x * 2.3f, y * 2.9f, z * 2.3f)) * ss(.2f, .9f, n[1] + .3f); for (int m = 0; m < 3; m++) g[m] = L(g[m], tr[m] * v, tree);
      float up = .5f + .5f * n[1]; s[0] = g[0] * (dif * sh * 2.7f + up * .13f); s[1] = g[1] * (dif * sh * 1.72f + up * .17f); s[2] = g[2] * (dif * sh * .95f + up * .32f);
      float a = expf(-hit * .00062f); for (int m = 0; m < 3; m++) s[m] = s[m] * a + hz[m] * (1 - a) * L(.42f, 1, ss(200, 1500, hit));
    }
    { /* thunderheads, lit from the front and dark underneath */
      float tr = 1, col[3] = {0, 0, 0}, jit = rnd(), t = 34, c = d[0] * S[0] + d[1] * S[1] + d[2] * S[2]; 
      for (int n = 0; n < 230 && tr > .015f; n++) {
        float dt = .9f + t * .0085f, tt = t + dt * jit; t += dt; if (tt > hit || tt > 1010) break; float x = d[0] * tt, y = 2.3f + d[1] * tt, z = d[2] * tt; if (y > 320) break; if (y < BASE - 12) continue; float D = cloud(x, y, z, 6); if (D <= 0) continue;
        float od = 0; for (int m = 1; m <= 6; m++) { float u = m * m * 1.9f; od += cloud(x + S[0] * u, y + S[1] * u, z + S[2] * u, m < 4 ? 5 : 2) * (2 * m - 1) * 1.9f; } float ov = 0; for (int m = 1; m <= 3; m++) ov += cloud(x, y + m * m * 5, z, 3) * (2 * m - 1) * 5;
        float li = expf(-od * .15f) * .62f + expf(-od * .03f) * .13f, sky = expf(-ov * .045f), up = ss(BASE, BASE + 90, y); li *= L(.10f, 1, up);
        float cc[3] = {li * 1.95f + sky * .024f + .014f, li * 1.02f + sky * .034f + .020f, li * .44f + sky * .080f + .040f}, A = 1 - expf(-D * dt * .2f), far = expf(-tt * .0006f);
        for (int m = 0; m < 3; m++) col[m] += tr * A * (cc[m] * far + hz[m] * .55f * (1 - far)); tr *= 1 - A;
      }
      for (int m = 0; m < 3; m++) s[m] = s[m] * tr + col[m];
    }
    for (int m = 6; m >= 0; m--) { float dz = -M[m][1], t = dz / -d[2]; if (t > hit) continue; float x = (d[0] * t - M[m][0]) / M[m][2], y = (2.3f + d[1] * t - land(M[m][0], M[m][1], 5, 0)) / M[m][2], lit, c = relic(x, y, t / 70.4f * 110 / W * .8f, &lit), a = expf(-t * .0009f); /* a beacon still burns on every mast */ { float b = expf(-(x * x + (y - 63) * (y - 63)) * .22f) * 1.6f + expf(-(x * x + (y - 63) * (y - 63)) * .02f) * .22f; s[0] += b * .10f; s[1] += b * 1.0f; s[2] += b * .8f; } if (c <= 0) continue; float k[3] = {.36f * lit, .27f * lit, .20f * lit}; for (int u = 0; u < 3; u++) s[u] = L(s[u], k[u] * a + hz[u] * (1 - a) * .7f, c); }
    for (int m = 0; m < 3; m++) img[(j * W + i) * 3L + m] += (s[m] > 6 ? 6 : s[m]) / SPP;
  }
  return 0;
}
int main(int c, char **v) {
  W = atoi(v[1]); H = atoi(v[2]); if (c > 4) SPP = atoi(v[4]); img = calloc(W * (long)H, 12); srand(11); for (int a = 0; a < T; a++) for (int b = 0; b < T; b++) for (int d = 0; d < T; d++) n3[a][b][d] = rand() / (float)RAND_MAX;
  float l = sqrtf(SUN[0] * SUN[0] + SUN[1] * SUN[1] + SUN[2] * SUN[2]); for (int i = 0; i < 3; i++) SUN[i] /= l;
  sdf = malloc(sizeof(float) * GX * GY * GZ);
  heap(150, -640, 150, 200, 110); heap(60, -700, 110, 150, 60); heap(290, -760, 130, 120, 60); heap(-230, -820, 120, 90, 50); heap(-370, -760, 90, 140, 44); heap(-90, -900, 100, 60, 34); heap(420, -640, 90, 60, 30);
  pthread_t t[4]; for (long k = 0; k < 4; k++) pthread_create(t + k, 0, grid, (void *)k); for (int k = 0; k < 4; k++) pthread_join(t[k], 0); for (long k = 0; k < 4; k++) pthread_create(t + k, 0, run, (void *)k); for (int k = 0; k < 4; k++) pthread_join(t[k], 0);
  FILE *f = fopen(v[3], "wb"); fwrite(img, 12, W * (long)H, f); fclose(f);
}
