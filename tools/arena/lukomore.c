/* Renders the far world by the sea: heaped clouds, stacks of rock, sand the water has left, and the water when it comes back.
   gcc -O3 -march=native -ffast-math lukomore.c -o lukomore -lm -lpthread && HOUR=strand|isle|ridge ./lukomore WIDTH HEIGHT out.f32
   The same shore three times: a honey-coloured afternoon with no sea in it, a rose and turquoise evening over still water, a storm with one bright gap under it. */
#include <string.h>
#include "far.h"
static int HOUR;
#define STORM (HOUR == 2)
#define HZ 4.2f
static const float SUNX[3] = {-17, 19, 9}, SUNY[3] = {13.5f, 8.2f, 6.6f};
static const float LOW[3][3] = {{1.55f, 1.14f, .70f}, {1.62f, .80f, .56f}, {.96f, .98f, .62f}}, MIDS[3][3] = {{.62f, .95f, 1.05f}, {.70f, .56f, .86f}, {.13f, .27f, .33f}}, TOP[3][3] = {{.12f, .44f, .80f}, {.08f, .24f, .58f}, {.022f, .055f, .105f}};
static const float SUN[3][3] = {{2.4f, 1.75f, .95f}, {2.5f, 1.15f, .62f}, {1.35f, 1.45f, .92f}}, SHADE[3][3] = {{.34f, .44f, .62f}, {.24f, .22f, .48f}, {.035f, .070f, .110f}};
static const float SEA[3][3] = {{.12f, .46f, .56f}, {.04f, .34f, .42f}, {.012f, .085f, .115f}}, SANDY[3][3] = {{.92f, .66f, .38f}, {.62f, .38f, .33f}, {.10f, .13f, .13f}}, ROCK[3][3] = {{.30f, .27f, .29f}, {.17f, .13f, .24f}, {.018f, .034f, .050f}};
static void sky(float X, float Y, float *s) {
  float t = cl((Y - HZ) / 25), dx = X - SUNX[HOUR], dy = Y - SUNY[HOUR], r = sqrtf(dx * dx + dy * dy), rs = sqrtf(dx * dx * (STORM ? .10f : .55f) + dy * dy * (STORM ? 2.4f : 1));
  EACH(m) { s[m] = L(L(LOW[HOUR][m], MIDS[HOUR][m], ss(0, STORM ? .26f : .40f, t)), TOP[HOUR][m], ss(.28f, 1, t)); s[m] += SUN[HOUR][m] * (expf(-rs * .15f) * .36f + (STORM ? 0 : .55f * ss(2.2f, 1.75f, r))); }
  /* thin clouds drawn with a dry brush, all blown one way */
  float w = ss(.50f, .76f, fbm(X * .05f + .35f * Y * .1f, Y * .30f, 3.3f + HOUR, 6)) * ss(HZ + 2, HZ + 9, Y); EACH(m) s[m] = L(s[m], L(SUN[HOUR][m] * .62f, LOW[HOUR][m], .35f) * (STORM ? .22f : 1), w * .46f);
}
/* heaps of cloud, ball by ball from the back to the front */
static float heap(int k, float X, float Y, float px, float *c) {
  static const float WIDE_[4] = {15, 21, 30, 38}, TALL[4] = {3.6f, 6.4f, 9.5f, 9}; float up = HZ - .4f, w = WIDE_[k], big = .55f + .28f * k, lx = SUNX[HOUR] - X, side = cl(lx * .06f + .5f) * 2 - 1, cov = 0;
  float ux = X + 2.2f * big * (fbm(X * .16f / big, Y * .20f / big, k * 3.1f, 5) - .5f) * 2, uy = Y + 1.6f * big * (fbm(X * .19f / big + 9, Y * .24f / big, k * 2.3f, 5) - .5f) * 2, curl = puff(X * .55f / big, Y * .66f / big, k * 3.7f, 6), i0 = floorf((X + k * 7.3f) / w); c[0] = c[1] = c[2] = 0;
  for (int row = 0; row < 4; row++) for (int o = -1; o <= 1; o++) for (int j = 0; j < 5; j++) {
    float i = i0 + o, h = hash(i * 5 + j, k * 7 + row), h2 = hash(row * 3 + k, i * 3 + j), tall = (HOUR == 1 ? .15f : .25f) + 1.0f * hash(i + HOUR * 3, k * 5 + 2), sp = fabsf(j - 2) / 2.f, r = w * (.110f + .080f * h) * (1 + .16f * row), cx = (i + .5f) * w - k * 7.3f + (j - 2 + (h2 - .5f)) * w * (.12f + .055f * row);
    float cy = up + (TALL[k] * tall * (1 - .24f * row) * (1 - .72f * sp * sp) - r * .55f - row * .5f * big), dx = (ux - cx) / r, dy = (uy - cy) / (r * .84f), e = sqrtf(dx * dx + dy * dy) + .36f * (.42f - curl), a = ss(1.0f + px / r, .95f - px / r, e); if (a <= .003f) continue; a *= ss(-.75f, -.05f, dy);
    float z = sqrtf(cl(1 - fminf(e, 1) * fminf(e, 1))), lit = cl(.30f + .60f * dy + .36f * dx * side + .12f * z) * (1.15f - .55f * (1 - curl)), rim = ss(.78f, 1.0f, e) * cl(.35f + .9f * dy + .4f * dx * side);
    lit = (.5f * lit + .5f * ss(.30f, .72f, lit)) * (1.08f - .1f * row) * (.72f + .5f * fbm(X * .045f, Y * .11f, k * 4.f, 4));
    EACH(m) { float v = L(SHADE[HOUR][m] * 1.15f, SUN[HOUR][m] * .60f, lit) + SUN[HOUR][m] * rim * .12f * (.3f + expf(-fabsf(lx) * .035f)); c[m] = L(c[m], v, a); } cov = cov + (1 - cov) * a;
  }
  { float m0 = ss(up + 1.9f * big, up - .6f, Y), v; EACH(m) { v = L(SHADE[HOUR][m], LOW[HOUR][m], .7f); c[m] = L(cov > .01f ? c[m] : v, v, m0 * .9f); } cov = fmaxf(cov, m0 * .9f); }
  EACH(m) c[m] = L(c[m], LOW[HOUR][m] * .8f, (3 - k) / 3.f * .5f);
  return cov;
}
/* the ceiling of a storm: heavy folds seen from below, lit from the gap over the horizon, turning round one quiet place */
static void ceiling(float X, float Y, float *s) {
  float h = Y - HZ, z = 1 / (.055f + .040f * h), wx = (X - SUNX[2]) * z * .11f, wz = z * .62f, tw = .9f * expf(-(wx * wx + wz * wz * .06f) * .16f), x = wx * cosf(tw) - wz * sinf(tw), y = wx * sinf(tw) + wz * cosf(tw), q[2], v[2]; x += .55f * (fbm(x * .8f, y * .8f, 2, 4) - .5f) * 2; y += .55f * (fbm(x * .8f + 7, y * .8f, 5, 4) - .5f) * 2;
  for (int k = 0; k < 2; k++) { float yy = y + k * .10f; q[k] = .60f * fbm(x * .62f, yy * .95f, 1.3f, 7) + .40f * (1 - puff(x * .95f, yy * 1.35f, 6.1f, 6)); } v[0] = cl((q[0] - .30f) * 2.3f); v[1] = cl(.5f + (q[1] - q[0]) * 7.5f);
  float glow = expf(-fabsf(X - SUNX[2]) * .040f) * ss(15, 0, h), t = (.35f * v[0] + .65f * v[1]) * (.35f + 1.1f * glow), low = ss(3.4f + 2.6f * (fbm(X * .12f, 3, 1, 5) - .5f) * 2, 1.2f + 2.2f * (fbm(X * .12f, 3, 1, 5) - .5f) * 2, h);
  EACH(m) { float c = L(SHADE[2][m] * .62f, SHADE[2][m] * 2.6f + SUN[2][m] * .30f * glow, t) + SUN[2][m] * .30f * glow * ss(.55f, .95f, v[1]) * ss(9, 0, h); s[m] = L(c, s[m], low); }
}
/* everything that stands in the sea: k = 0 far .. 2 near; returns cover and leaves the colour in c */
static float cliff(int k, float X, float Y, float px, float *c) {
  static const float AT[3][5] = {{-39, -30, 26, 33, 45}, {-46, -25.5f, 22, 38, 51}, {-52, -41, 40, 49, 56}}, HI[3][5] = {{5.2f, 3.2f, 4.2f, 6.4f, 5.4f}, {9.5f, 5.0f, 4.2f, 9.8f, 12}, {17, 6.8f, 7.6f, 16, 19}}, WD[3][5] = {{5, 2.6f, 2.8f, 3.4f, 6}, {5.6f, 1.7f, 1.6f, 3.0f, 5}, {7, 1.9f, 2.0f, 4.0f, 6}};
  float base = HZ - .5f - 1.5f * k, best = 0, tone = 0, moss = 0; if (Y < base - .5f) return 0;
  for (int j = 0; j < 5; j++) {
    float h = hash(j + 3 * k, HOUR * 0 + 5), cx = AT[k][j], hi = HI[k][j], u = (Y - base) / hi; if (u > 1.25f || fabsf(X - cx) > WD[k][j] * 2.2f) continue;
    float strata = .5f + .5f * sinf(Y * (2.6f - .6f * k) + 2.2f * fbm(X * .22f, Y * .1f, j, 3) + X * .10f), x = X + (fbm(X * .35f, Y * .5f, j * 3.f + k, 5) - .5f) * 1.7f, top = hi * (1 - .10f * powf(fabsf(x - cx) / WD[k][j], 2)) + 1.4f * (fbm(X * .5f, j, k, 4) - .5f), w = WD[k][j] * (.74f + .34f * powf(1 - cl(u), 3) + .20f * cl(u) * (h > .5f) - .10f * strata * strata);
    float a = ss(w + px, w - px, fabsf(x - cx)) * ss(top + px, top - px, Y - base); if (j % 2 && k == 1) { float ex = (x - cx) / (w * .52f), ey = (Y - base) / (hi * .52f); a *= ss(.90f, 1.02f, ex * ex + ey * ey); } /* an arch */
    if (a <= best) continue; best = a; float s = SUNX[HOUR] > cx ? 1 : -1, crack = puff(X * .7f, Y * .22f, j + k * 5.f, 5); tone = cl(.42f + .50f * s * (x - cx) / w + .18f * (strata - .5f)) * (.55f + .75f * crack); moss = ss(top - 1.3f - .6f * h, top - .3f, Y - base) * ss(.32f, .55f, fbm(X * .9f, Y * .9f, j, 4) + .15f);
  }
  if (best <= 0) return 0; float hz = (float[]){.66f, .38f, .10f}[k];
  EACH(m) { float g = (float[]){.42f, .62f, .24f}[m] * (STORM ? .06f : HOUR ? .42f : .85f), v = L(ROCK[HOUR][m], SUN[HOUR][m] * (STORM ? .10f : .34f), ss(.18f, .85f, tone)); v = L(v, g * (.4f + tone), moss * .8f); c[m] = L(v, L(LOW[HOUR][m], MIDS[HOUR][m], STORM ? .85f : .42f) * .86f, hz); }
  return best;
}
/* somebody very large rests on the horizon: in the storm one sees what the island is a part of */
static float whale(float X, float Y, float px, float *c) {
  if (!STORM) return 0; float x = X + 21, y = Y - HZ, back = 3.9f * expf(-powf(x / 12.5f, 2)) + .5f * expf(-powf((x - 13) / 7, 2)) - .3f + .25f * (fbm(X * .4f, 2, 2, 4) - .5f), a = ss(back + px, back - px, y) * (y > -.6f);
  { float u = fabsf(x - 25 + .10f * (y - 3) * (y - 3) * .3f), q = u / 5.6f, stem = .42f + 1.5f * powf(cl(1 - y / 3.6f), 2), lo = 2.9f + 3.5f * powf(q, 1.35f), hi = 4.1f + 2.75f * sinf(fminf(q, 1) * 2.25f) + .12f * sinf(u * 6);
    a = fmaxf(a, ss(stem + px, stem - px, u) * (y > -.4f && y < 4.2f)); a = fmaxf(a, ss(lo - px, lo + px, y) * ss(hi + px, hi - px, y) * ss(5.7f, 5.5f, u)); }
  float tree = 0; for (int i = 0; i < 9; i++) { float h = hash(i, 8), cx = -9 + 2.2f * i + h, r = .35f + .5f * h, yy = 3.9f * expf(-powf(cx / 12.5f, 2)) + r * .6f, d = (x - cx) * (x - cx) + (y - yy) * (y - yy) * 1.4f; tree = fmaxf(tree, ss(r * r * 1.5f, r * r * .8f, d + (fbm(X * 2, Y * 2, i, 3) - .5f) * .5f)); } a = fmaxf(a, tree);
  float rim = ss(back - 1.1f, back, y) * (x < 17) * expf(-fabsf(X - SUNX[2]) * .03f); EACH(m) c[m] = L(L(.02f + .025f * m, LOW[2][m], .10f), SUN[2][m] * .5f, rim * .30f); return a;
}
/* the ground of the world: sand with mirrors in it, then still water, then a sea that stands on end */
static void below(float X, float Y, float px, float *s) {
  float d = (HZ - Y), z = 1 / (.05f + .10f * d), wx = X * z * 1.6f, wz = z * 34, c[3]; (void)px;
  if (HOUR == 0) {
    float pool = ss(.47f, .56f, fbm(wx * .11f, wz * .55f, 2.2f, 6) + .06f * ss(3, 0, d)), rip = .5f + .5f * sinf(wz * 7 + 4 * fbm(wx * .3f, wz * .8f, 1, 4)), sun = expf(-powf((X - SUNX[0]) / (2.4f + 1.1f * d), 2)); float m2[3]; sky(X + .5f * sinf(wz * 9), 2 * HZ - Y + d * .8f, m2);
    EACH(m) { float g = SANDY[0][m] * (.52f + .22f * rip + .34f * fbm(wx * .5f, wz * 1.4f, 5, 5)); c[m] = L(g, m2[m] * .84f, pool * .88f) + SUN[0][m] * sun * (.10f + .5f * pool * ss(.45f, .8f, nz(wx * 2.5f, wz * 6, 3))); }
    EACH(m) s[m] = L(c[m], LOW[0][m] * .84f, ss(3.2f, 0, d) * .72f); float sea = ss(.62f, .50f, d + .1f * sinf(X * .3f)) * ss(.0f, .06f, d); EACH(m) s[m] = L(s[m], L(SEA[0][m] * 1.3f, 1.2f, ss(.44f, .56f, d + .1f * sinf(X * .3f))), sea * .9f);
    return;
  }
  float big = STORM ? 1 : .25f, wave = fbm(wx * .16f + wz * .1f, wz * .9f, 1.7f, 6), w2 = nz(wx * .9f, wz * 4.2f, 3.3f), face = ss(.35f, .72f, wave) * .7f + .3f * w2, up[3]; sky(X + 1.6f * (w2 - .5f) * d, 2 * HZ - Y + d * (.4f + 1.4f * wave), up);
  float glit = expf(-powf((X - SUNX[HOUR]) / (2.2f + (STORM ? 1.7f : 1.1f) * d), 2)) * ss(.54f, .80f, nz(wx * 1.8f, wz * 6.5f, 7)), foam = STORM ? ss(.62f, .72f, wave) * ss(.38f, .62f, fbm(wx * 1.1f, wz * 2.6f, 4, 5)) : 0;
  EACH(m) { float deep = SEA[HOUR][m] * (.55f + (.5f + big) * face); c[m] = L(deep, up[m] * .85f, STORM ? .22f + .16f * w2 : .48f + .20f * w2) + SUN[HOUR][m] * glit * (STORM ? .55f : .8f); c[m] = L(c[m], STORM ? .46f + .08f * m : 1, foam * .55f); s[m] = L(c[m], LOW[HOUR][m] * .80f, ss(2.6f, 0, d) * (STORM ? .40f : .66f)); }
}
static void see(const float *dd, float X, float Y, float px, float *s) {
  (void)dd; px *= 70; float c[3], a; if (Y >= HZ) { sky(X, Y, s); if (STORM) ceiling(X, Y, s); else for (int k = 0; k < 3; k++) { a = heap(k, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a * .94f); } } else below(X, Y, px, s);
  if (STORM && Y > HZ) { float rain = ss(.45f, .85f, nz(X * .7f + Y * .16f, Y * .05f, 6)) * ss(16, 6, Y) * ss(3, 14, fabsf(X - SUNX[2])); EACH(m) s[m] = L(s[m], SHADE[2][m] * 2.2f, rain * .40f); }
  a = whale(X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a);
  for (int k = 0; k < 3; k++) { a = cliff(k, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a);
    if (k < 2) { float b = HZ - .5f - 1.5f * k, d = b - Y; if (d > 0 && d < 7 && HOUR) { a = cliff(k, X + .35f * sinf(Y * 9 + X), b + d * .8f, px, c) * ss(6, 0, d) * (STORM ? .25f : .5f); EACH(m) s[m] = L(s[m], c[m], a); } float f = expf(-powf((Y - b) / .16f, 2)) * .4f * (HOUR != 0); EACH(m) s[m] = L(s[m], LOW[HOUR][m], f); } }
  /* ships: on the dry sand they lie on their sides; on the water they stand */
  for (int g = 0; g < 4 && !STORM; g++) { float cx = (float[]){-9, 4, 14.5f, -20}[g], z = (float[]){1.25f, .75f, 1.5f, .6f}[g], by = HZ - (float[]){1.3f, .55f, 1.9f, .4f}[g], tilt = HOUR ? 0 : (float[]){.5f, -.42f, .36f, .6f}[g], x = (X - cx) / z, y = (Y - by) / z, u = x * cosf(tilt) + y * sinf(tilt), v = -x * sinf(tilt) + y * cosf(tilt), e = px / z, hull = ss(.42f + .2f * u * u + e, .42f + .2f * u * u - e, v) * ss(-.12f + .16f * u * u - e, -.12f + .16f * u * u + e, v) * ss(1.45f + e, 1.45f - e, fabsf(u)), mast = ss(.045f + e, .045f - e, fabsf(u - .1f)) * (v > .3f && v < 2.7f), sail = HOUR ? ss(-e, e, u - .16f) * ss(2.5f - 1.75f * (u - .1f) + e, 2.5f - 1.75f * (u - .1f) - e, v) * (v > .62f) : 0;
    EACH(m) { float dk = L(ROCK[HOUR][m] * .6f, LOW[HOUR][m], .22f); s[m] = L(s[m], dk, cl(hull + mast)); s[m] = L(s[m], L(SUN[HOUR][m] * .5f, 1, .3f), sail); } }
  for (int g = 0; g < 22; g++) { float h = hash(g, 3), t = g / 22.f, bx = -6 + 26 * t + 4 * h - 14 * (HOUR == 1), by = 14 + 4 * sinf(t * 3.1f + HOUR) + 3 * hash(3, g), sz = .22f + .36f * hash(g, g + 2), dx = (X - bx) / sz, dy = (Y - by) / sz, wing = .42f * sinf(g * 1.9f) + .18f; if (STORM || fabsf(dx) > 1.2f || fabsf(dy) > 1.2f) continue; float ln = fabsf(dy - wing * fabsf(dx) * (1.6f - fabsf(dx))) - .12f * (1.05f - fabsf(dx)), q = ss(.05f, -.05f, ln) * (fabsf(dx) < 1.02f); EACH(m) s[m] = L(s[m], L(SHADE[HOUR][m], 1, HOUR ? .1f : .55f), q * .85f); }
  if (HOUR != 1) { float dx = X - SUNX[HOUR], dy = (STORM ? 24 : SUNY[HOUR] + 9) - Y, an = dx / fmaxf(2, dy), ray = ss(.48f, .78f, nz(an * 9, 1.5f, 2.5f) * .65f + .35f * nz(an * 23, 4.5f, 1)) * cl(dy / 9) * expf(-fabsf(dx) * .045f) * ss(HZ - 5, HZ + 3, Y); EACH(m) s[m] += SUN[HOUR][m] * ray * .07f; }
  float v = 1 - .28f * ss(28, 58, fabsf(X)); EACH(m) s[m] *= v;
}
static void setup(void) { const char *q = getenv("HOUR"); HOUR = q && !strcmp(q, "isle") ? 1 : q && !strcmp(q, "ridge") ? 2 : 0; }
