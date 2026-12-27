/* Renders the far world above the clouds: boughs of the Oak with golden crowns on them, a sea of clouds below, and light that falls like water.
   gcc -O3 -march=native -ffast-math vyrii.c -o vyrii -lm -lpthread && HOUR=door|garden|crown ./vyrii WIDTH HEIGHT out.f32
   The same crown three times: a pale morning at the door, a green and golden noon in the garden, a blue night with a green light over the top. */
#include <string.h>
#include "far.h"
static int HOUR;
#define NIGHT (HOUR == 2)
#define HZ 3.4f
static const float SUNX[3] = {15, 11, -9}, SUNY[3] = {11.5f, 22, 19};
static const float LOW[3][3] = {{1.75f, 1.18f, .78f}, {1.35f, 1.30f, .78f}, {.16f, .30f, .52f}}, MIDS[3][3] = {{.78f, .92f, 1.12f}, {.48f, .98f, 1.06f}, {.052f, .105f, .30f}}, TOP[3][3] = {{.18f, .42f, .92f}, {.10f, .46f, .74f}, {.012f, .022f, .095f}};
static const float SUN[3][3] = {{2.3f, 1.55f, .85f}, {2.3f, 1.95f, 1.0f}, {.62f, .86f, 1.35f}}, SHADE[3][3] = {{.30f, .34f, .56f}, {.20f, .40f, .44f}, {.030f, .052f, .16f}};
static const float LEAF[3][3] = {{1.05f, .66f, .20f}, {.92f, .72f, .13f}, {.15f, .24f, .42f}}, DEEP[3][3] = {{.17f, .13f, .16f}, {.06f, .17f, .10f}, {.012f, .024f, .070f}};
static const float CURTAIN[2][3] = {{.10f, 1.05f, .66f}, {.42f, .30f, 1.0f}}, BARK[3] = {.46f, .33f, .22f};
static void sky(float X, float Y, float *s) {
  float t = cl((Y - HZ) / 25), dx = X - SUNX[HOUR], dy = Y - SUNY[HOUR], r = sqrtf(dx * dx + dy * dy);
  EACH(m) { s[m] = L(L(LOW[HOUR][m], MIDS[HOUR][m], ss(0, .42f, t)), TOP[HOUR][m], ss(.3f, 1, t)); s[m] += SUN[HOUR][m] * (expf(-r * .13f) * (NIGHT ? .16f : .34f) + (NIGHT ? 0 : .5f * ss(2.3f, 1.8f, r))); }
  if (NIGHT) { /* stars, each with its own colour, a river of them, and a curtain of green light */
    for (int g = 0; g < 3; g++) { float cs = .62f + .75f * g, cx = floorf(X / cs), cy = floorf(Y / cs), h = hash(cx + g * 41, cy), band = expf(-powf((Y - 15 - .32f * X) / 5.5f, 2)); if (h < .86f - .30f * band) continue;
      float ox = (cx + .2f + .6f * hash(cy, cx + g)) * cs, oy = (cy + .2f + .6f * hash(cx + g, cy)) * cs, q = expf(-((X - ox) * (X - ox) + (Y - oy) * (Y - oy)) / (.0011f + .0026f * g * g)), w = hash(cy + 5, cx); EACH(m) s[m] += q * (.55f + 1.5f * h * (g == 2)) * (m == 0 ? .75f + .4f * w : m == 1 ? .9f : 1.25f - .4f * w); }
    float milk = expf(-powf((Y - 15 - .32f * X + 5 * (fbm(X * .07f, Y * .07f, 1, 5) - .5f)) / 4.2f, 2)) * fbm(X * .22f, Y * .22f, 4, 6); EACH(m) s[m] += milk * (float[]){.13f, .17f, .34f}[m];
    for (int k = 0; k < 2; k++) { float y0 = 10 + 5 * k + 3.2f * sinf(X * .085f + k * 2.4f) + 2.4f * (fbm(X * .05f, k * 3.f, 7, 4) - .5f) * 2, d = Y - y0, ray = .45f + .75f * nz(X * 1.1f + 2 * sinf(Y * .1f), 3.f + k, Y * .03f), a = ss(-.5f, .5f, d) * expf(-fmaxf(d, 0) * .19f) * ray * .30f; EACH(m) s[m] += a * L(CURTAIN[0][m], CURTAIN[1][m], cl(d * .10f)); }
  } else { /* high thin clouds drawn with a dry brush */
    float c = ss(.52f, .78f, fbm(X * .055f + .4f * Y * .1f, Y * .26f, 3.3f, 6)) * ss(HZ + 3, HZ + 11, Y); EACH(m) s[m] = L(s[m], SUN[HOUR][m] * .72f, c * .42f);
  }
}
/* rows of heaped clouds, one before the other: every heap is painted ball by ball from the back to the front, and the brush is ragged */
static float heap(int k, float X, float Y, float px, float *c) {
  static const float BASE[5] = {3.3f, 2.0f, -.2f, -3.6f, -8.4f}, TALL[5] = {4.2f, 4.8f, 5.6f, 6.0f, 6.4f}, WIDE_[5] = {17, 15, 19, 24, 31};
  float w = WIDE_[k], big = .55f + .22f * k, lx = SUNX[HOUR] - X, side = cl(lx * .06f + .5f) * 2 - 1, hz = (4 - k) / 4.f * .52f, near = expf(-fabsf(lx) * .035f), cov = 0;
  /* the brush: large sways and small curls */
  float ux = X + 2.0f * big * (fbm(X * .16f / big, Y * .20f / big, k * 3.1f, 5) - .5f) * 2, uy = Y + 1.5f * big * (fbm(X * .19f / big + 9, Y * .24f / big, k * 2.3f, 5) - .5f) * 2;
  float curl = puff(X * .55f / big, Y * .66f / big, k * 3.7f, 6), i0 = floorf((X + k * 7.3f) / w); c[0] = c[1] = c[2] = 0;
  for (int row = 0; row < 4; row++) for (int o = -1; o <= 1; o++) for (int j = 0; j < 5; j++) {
    float i = i0 + o, h = hash(i * 5 + j, k * 7 + row), h2 = hash(row * 3 + k, i * 3 + j), tall = .35f + .85f * hash(i, k * 5 + 2), sp = fabsf(j - 2) / 2.f, r = w * (.115f + .085f * h) * (1 + .16f * row), cx = (i + .5f) * w - k * 7.3f + (j - 2 + (h2 - .5f)) * w * (.12f + .055f * row), cy = BASE[k] + TALL[k] * tall * (1 - .24f * row) * (1 - .72f * sp * sp) - r * .55f - row * .55f * big, dx = (ux - cx) / r, dy = (uy - cy) / (r * .86f), e = sqrtf(dx * dx + dy * dy) + .34f * (.42f - curl) ;
    float a = ss(1.0f + px / r, .955f - px / r, e); if (a <= .003f) continue; a *= ss(-.75f, -.05f, dy);
    float z = sqrtf(cl(1 - fminf(e, 1) * fminf(e, 1))), lit = cl(.30f + .62f * dy + .34f * dx * side + .12f * z) * (1.15f - .55f * (1 - curl)), rim = ss(.78f, 1.0f, e) * cl(.35f + .9f * dy + .4f * dx * side);
    lit = (.5f * lit + .5f * ss(.30f, .72f, lit)) * (1.08f - .30f * row / 3.f) * (.72f + .5f * fbm(X * .045f, Y * .11f, k * 4.f, 4)); /* two tones that almost meet, like gouache */
    EACH(m) { float v = L(SHADE[HOUR][m] * 1.12f, SUN[HOUR][m] * (NIGHT ? .44f : .64f), lit) + SUN[HOUR][m] * rim * (.08f + .34f * near); c[m] = L(c[m], v, a); }
    cov = cov + (1 - cov) * a;
  }
  /* below the balls the heap melts into its own mist */
  float base = BASE[k] - .3f + 1.4f * (fbm(X * .10f, k * 5.f, 1.3f, 4) - .5f) * 2, m0 = ss(base + 1.6f * big, base - 1.8f * big, Y); if (m0 > 0) { float v[3]; EACH(m) { v[m] = L(SHADE[HOUR][m], SUN[HOUR][m] * .5f, .26f + .30f * fbm(X * .09f, Y * .3f, k * 2.f, 4)); c[m] = L(cov > .01f ? c[m] : v[m], v[m], m0 * .85f); } cov = fmaxf(cov, m0); }
  EACH(m) c[m] = L(c[m], LOW[HOUR][m] * (NIGHT ? .7f : .74f), hz);
  return cov;
}
/* boughs with crowns on them: far ones pale, near ones dark and golden */
static float dabs(float X, float Y, float z) { /* strokes that lie over one another; each has a tone of its own */
  float best = 0, tone = .5f;
  for (int g = 0; g < 3; g++) { float cs = 1 / (1 + .55f * g), x = X / cs + g * 3.7f, y = Y / (cs * .62f) + g * 1.9f, ix = floorf(x), iy = floorf(y);
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { float u = ix + a, v = iy + b, h = hash(u + z * 17, v + g * 31), dx = x - u - .5f - .7f * (h - .5f), dy = y - v - .5f - .7f * (hash(v + 7, u + z * 5) - .5f), sl = .55f * (h - .5f), e = (dx + dy * sl) * (dx + dy * sl) * 1.7f + (dy - dx * sl) * (dy - dx * sl) * 3.2f, w = h + g * .22f; if (e < .62f && w > best) { best = w; tone = hash(u * 3 + 1, v + z) * .8f + .2f - e * .5f; } } }
  return tone;
}
static float crown(int k, float X, float Y, float px, float *c) {
  static const float R[3] = {1.9f, 2.7f, 3.7f}; float best = 0, tone = 0, wood = 0, rx = 0, hue = 0;
  for (int side = -1; side <= 1; side += 2) for (int b = 0; b < 3; b++) {
    /* a limb comes in from the edge, rises and droops at its end */
    float h = hash(b + k * 5, side + 3), h2 = hash(side + 9, b * 3 + k), x0 = side * (58 - 3 * k), len = (34 + 13 * h - 7 * k) * (k == 2 ? .72f : 1), y0 = HZ + 3.0f + b * 7.2f + 3 * h2 - k * 1.6f, u = (x0 - X) * side / len; if (u < -.6f || u > 1.7f) continue;
    float y = y0 + 6.5f * sinf(u * 2.0f) * (.5f + .5f * h) - 3.4f * u * u * h2 + .9f * (fbm(X * .12f, b * 3.f + k, side + 2.f, 4) - .5f) * 2, w = (.95f + .55f * k) * (1.05f - u) * .72f, a = ss(w + px, w - px, fabsf(Y - y));
    if (u > -.2f && u < 1.02f && a > best) { float n = (Y - y) / w; best = a; wood = 1; tone = (.35f + .75f * cl(.4f + .6f * n)) * (.6f + .7f * fbm(X * .5f, (Y - y) * 2.6f, k + b * 2.f, 5)); }
    /* crowns sit on it like flocks */
    for (int j = 0; j < 12; j++) {
      float v = .10f + j * .083f, hj = hash(j + b * 11, k * 3 + side + 1), r = R[k] * (.62f + .62f * hj) * (1.12f - .35f * v), cx = x0 - side * v * len + (hj - .5f) * 3, yy = y0 + 6.5f * sinf(v * 2.0f) * (.5f + .5f * h) - 3.4f * v * v * h2 + r * .42f + (hash(hj, j) - .4f) * r * 1.5f, dx = (X - cx) / (r * 1.38f), dy = (Y - yy) / r, e = dx * dx + dy * dy; if (e > 1.9f) continue;
      float lf = puff(X * 1.25f / (1 + .35f * k), Y * 1.45f / (1 + .35f * k), k * 9 + j * 1.3f, 6), a2 = ss(1.06f, .98f, e + (lf - .42f) * 1.15f - .10f); if (a2 < .02f) continue; if (a2 >= best * .98f) {
        float z = sqrtf(cl(1 - e)), sx = SUNX[HOUR] - cx > 0 ? 1 : -1, q = cl(.34f + .52f * dy + .26f * dx * sx + .16f * z); best = fmaxf(best, a2); wood = 0; tone = q * (1.22f - .7f * lf) * (.62f + .72f * dabs(X * 1.15f / (.55f + .4f * k), Y * 1.15f / (.55f + .4f * k), j + b * 3 + side)); rx = ss(.62f, 1.02f, e) * cl(.5f + .5f * dx * sx + .4f * dy); hue = hj + .5f * (fbm(X * .3f, Y * .3f, j * 2.f, 3) - .5f); } }
  }
  if (best <= 0) return 0; float hz = (float[]){.62f, .36f, .10f}[k], g = expf(-fabsf(X - SUNX[HOUR]) * .03f);
  EACH(m) { float lf = LEAF[HOUR][m] * (m == 0 ? .82f + .5f * hue : m == 1 ? 1.12f - .3f * hue : 1), v = wood ? L(DEEP[HOUR][m] * .8f, BARK[m] * (NIGHT ? .32f : 1), cl(tone)) : L(DEEP[HOUR][m], lf, ss(.06f, .74f, tone)) + SUN[HOUR][m] * rx * .26f * g; c[m] = L(v, L(LOW[HOUR][m], MIDS[HOUR][m], .45f) * .82f, hz); }
  return cl(best);
}
static void see(const float *dd, float X, float Y, float px, float *s) {
  (void)dd; px *= 70; float c[3], a; sky(X, Y, s);
  for (int k = 0; k < 2; k++) { a = heap(k, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a * (k ? 1 : .9f)); }
  a = crown(0, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a);
  /* light that falls from bough to bough like water, and birds on their way through it */
  for (int k = 0; k < 4; k++) { float cx = (float[]){-21, -31, 25, 33}[k], y1 = (float[]){17, 13, 15, 21}[k], w = (float[]){.62f, .4f, .8f, .5f}[k], d = (X - cx - .5f * sinf(Y * .3f + k)) / (w * (1 + .05f * (y1 - Y))); if (Y > y1 || Y < -2) continue; float st = expf(-d * d) * (.45f + .85f * fbm(X * 3.2f, Y * .16f, k * 3.f, 5)) * ss(y1, y1 - 1.2f, Y); EACH(m) s[m] += L(SUN[HOUR][m], 1, .25f) * st * (NIGHT ? .22f : .46f); }
  a = heap(2, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a); a = crown(1, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a);
  for (int g = 0; g < 26; g++) { float h = hash(g, 3), t = g / 26.f, bx = -14 + 24 * t + 3.5f * h, by = 13.5f + 5 * sinf(t * 3.1f) + 3.6f * hash(3, g), sz = .20f + .34f * hash(g, g + 2), dx = (X - bx) / sz, dy = (Y - by) / sz, wing = .42f * sinf(g * 1.9f) + .18f; if (fabsf(dx) > 1.2f || fabsf(dy) > 1.2f) continue; float ln = fabsf(dy - wing * fabsf(dx) * (1.6f - fabsf(dx))) - .13f * (1.05f - fabsf(dx)), q = ss(.05f, -.05f, ln) * (fabsf(dx) < 1.02f); EACH(m) s[m] = L(s[m], NIGHT ? SUN[HOUR][m] * .55f : SHADE[HOUR][m] * .7f, q * .85f); }
  for (int k = 3; k < 5; k++) { if (k == 4) { a = crown(2, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a); } a = heap(k, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a); }
  /* shafts of light */
  if (!NIGHT) { float dx = X - SUNX[HOUR], dy = SUNY[HOUR] + 9 - Y, an = dx / fmaxf(2, dy), ray = ss(.48f, .78f, nz(an * 9, 1.5f, 2.5f) * .65f + .35f * nz(an * 23, 4.5f, 1)) * cl(dy / 9) * expf(-fabsf(dx) * .035f) * ss(-8, 5, Y); EACH(m) s[m] += SUN[HOUR][m] * ray * (HOUR == 1 ? .13f : .08f); }
  float v = 1 - .30f * ss(28, 58, fabsf(X)); EACH(m) s[m] *= v;
}
static void setup(void) { const char *q = getenv("HOUR"); HOUR = q && !strcmp(q, "garden") ? 1 : q && !strcmp(q, "crown") ? 2 : 0; }
