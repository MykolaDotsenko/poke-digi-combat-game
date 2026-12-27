/* Renders the sky over the first sea, for the legend of the Oak: a river of stars that falls behind the tree, and heaped clouds along the edge of the water.
   gcc -O3 -march=native -ffast-math saga.c -o saga -lm -lpthread && HOUR=night|gold ./saga WIDTH HEIGHT out.f32
   The same sky twice: before anybody had a name, and on the first morning. */
#include <string.h>
#include "far.h"
static int GOLD;
#define HZ 2.0f
#define MX 0.f
static const float LOW[2][3] = {{.085f, .20f, .42f}, {1.55f, .84f, .42f}}, MIDS[2][3] = {{.030f, .062f, .20f}, {.56f, .40f, .56f}}, TOP[2][3] = {{.008f, .013f, .058f}, {.085f, .11f, .34f}};
static const float SUN[2][3] = {{.50f, .78f, 1.35f}, {2.5f, 1.45f, .62f}}, SHADE[2][3] = {{.012f, .026f, .085f}, {.20f, .13f, .26f}};
/* the river of stars: it bends once and comes down in the middle, where the Oak will stand */
static float bank(float X, float Y) { return X - MX - 26 * powf(cl((Y - 3) / 44), 1.35f) * sinf((Y - 3) * .078f) - 5.5f * (fbm(X * .05f, Y * .05f, 2.2f, 4) - .5f) * 2; }
static void sky(float X, float Y, float *s) {
  float t = cl((Y - HZ) / 26), r = sqrtf((X - MX) * (X - MX) * .55f + (Y - HZ) * (Y - HZ));
  EACH(m) { s[m] = L(L(LOW[GOLD][m], MIDS[GOLD][m], ss(0, .40f, t)), TOP[GOLD][m], ss(.26f, 1, t)); s[m] += SUN[GOLD][m] * expf(-r * .105f) * (GOLD ? .42f : .20f); }
  float d = bank(X, Y), wide = 3.6f + .16f * Y, river = expf(-d * d / (wide * wide)), dim = GOLD ? .30f : 1;
  for (int g = 0; g < 4; g++) { /* four sizes of stars, thicker in the river */
    float cs = .40f + .62f * g, cx = floorf(X / cs), cy = floorf(Y / cs), h = hash(cx + g * 41, cy); if (h < .90f - .46f * river) continue;
    float ox = (cx + .2f + .6f * hash(cy, cx + g)) * cs, oy = (cy + .2f + .6f * hash(cx + g, cy)) * cs, q = expf(-((X - ox) * (X - ox) + (Y - oy) * (Y - oy)) / (.0007f + .0020f * g * g)), w = hash(cy + 5, cx);
    EACH(m) s[m] += q * dim * (.42f + 1.7f * h * (g > 1)) * (m == 0 ? .70f + .75f * w : m == 1 ? .92f : 1.35f - .75f * w); }
  /* its dust: bright banks, dark sand between them, a warm heart */
  float a = fbm(X * .10f, Y * .10f, 4, 7), b = fbm(X * .21f + 2 * a, Y * .21f, 8, 7), lane = ss(.47f, .60f, fbm(X * .13f + 3 * b, Y * .17f, 5.5f, 6)) * expf(-d * d / (wide * wide * .5f)), milk = river * (.25f + 1.35f * b * b);
  EACH(m) { float cold = (float[]){.15f, .27f, .62f}[m], warm = (float[]){.85f, .42f, .50f}[m]; s[m] += dim * milk * L(cold, warm, ss(.42f, .72f, a) * river) * .95f; s[m] *= 1 - .62f * lane * (GOLD ? .5f : 1); }
  /* veils far from the river */
  float v1 = ss(.50f, .80f, fbm(X * .045f, Y * .075f, 9.3f, 6)) * (1 - river); EACH(m) s[m] += dim * v1 * (float[]){.030f, .085f, .15f}[m];
  /* high thin clouds drawn with a dry brush */
  float c = ss(.50f, .78f, fbm(X * .050f + .05f * Y, Y * .24f, 3.3f, 6)) * ss(HZ + 4, HZ + 12, Y) * ss(34, 16, Y); EACH(m) s[m] = L(s[m], SUN[GOLD][m] * (GOLD ? .55f : .13f), c * (GOLD ? .46f : .28f));
}
/* rows of heaped clouds: every heap is painted ball by ball from the back to the front, lit from where the river comes down */
static float heap(int k, float X, float Y, float px, float *c) {
  static const float BASE[3] = {2.3f, 1.4f, .2f}, TALL[3] = {6.4f, 6.0f, 4.6f}, WD[3] = {15, 19, 23};
  float w = WD[k], big = .62f + .26f * k, lx = MX - X, side = cl(lx * .05f + .5f) * 2 - 1, near = expf(-fabsf(lx) * .030f), cov = 0, gap = ss(5, 24, fabsf(lx)); /* it stays open in the middle */
  float ux = X + 2.0f * big * (fbm(X * .16f / big, Y * .20f / big, k * 3.1f, 5) - .5f) * 2, uy = Y + 1.5f * big * (fbm(X * .19f / big + 9, Y * .24f / big, k * 2.3f, 5) - .5f) * 2;
  float curl = puff(X * .55f / big, Y * .66f / big, k * 3.7f, 7), i0 = floorf((X + k * 7.3f) / w); c[0] = c[1] = c[2] = 0;
  for (int row = 0; row < 5; row++) for (int o = -1; o <= 1; o++) for (int j = 0; j < 6; j++) {
    float i = i0 + o, h = hash(i * 5 + j, k * 7 + row), h2 = hash(row * 3 + k, i * 3 + j), tall = (.25f + 1.05f * hash(i, k * 5 + 2)) * (.22f + .78f * gap), sp = fabsf(j - 2.5f) / 2.5f, r = w * (.095f + .085f * h) * (1 + .14f * row) * (.55f + .45f * gap), cx = (i + .5f) * w - k * 7.3f + (j - 2.5f + (h2 - .5f)) * w * (.11f + .045f * row), cy = BASE[k] + TALL[k] * tall * (1 - .20f * row) * (1 - .72f * sp * sp) - r * .55f - row * .5f * big, dx = (ux - cx) / r, dy = (uy - cy) / (r * .86f), e = sqrtf(dx * dx + dy * dy) + .36f * (.42f - curl);
    float a = ss(1.0f + px / r, .955f - px / r, e); if (a <= .003f) continue; a *= ss(-.75f, -.05f, dy);
    float z = sqrtf(cl(1 - fminf(e, 1) * fminf(e, 1))), lit = cl(.22f + .48f * dy + .46f * dx * side + .12f * z) * (1.15f - .55f * (1 - curl)), rim = ss(.74f, 1.0f, e) * cl(.30f + .8f * dy + .6f * dx * side);
    lit = (.5f * lit + .5f * ss(.30f, .72f, lit)) * (1.08f - .26f * row / 4.f) * (.72f + .5f * fbm(X * .045f, Y * .11f, k * 4.f, 4));
    EACH(m) { float v = L(SHADE[GOLD][m] * 1.1f, SUN[GOLD][m] * (GOLD ? .50f : .21f), lit * (.45f + .55f * near)) + SUN[GOLD][m] * rim * (.05f + .52f * near); c[m] = L(c[m], v, a); }
    cov = cov + (1 - cov) * a;
  }
  float base = BASE[k] - .3f + 1.1f * (fbm(X * .10f, k * 5.f, 1.3f, 4) - .5f) * 2, m0 = ss(base + 1.4f * big, base - 1.6f * big, Y); if (m0 > 0) { float v[3]; EACH(m) { v[m] = L(SHADE[GOLD][m], LOW[GOLD][m], .22f + .34f * near + .22f * fbm(X * .09f, Y * .3f, k * 2.f, 4)); c[m] = L(cov > .01f ? c[m] : v[m], v[m], m0 * .85f); } cov = fmaxf(cov, m0 * (k == 2 ? 1 : .8f)); }
  EACH(m) c[m] = L(c[m], LOW[GOLD][m] * .72f, (2 - k) * .20f);
  return cov;
}
static void see(const float *dd, float X, float Y, float px, float *s) {
  (void)dd; px *= 70; float c[3]; sky(X, Y, s);
  for (int k = 0; k < 3; k++) { float a = heap(k, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a); }
  /* the sea begins in light */
  float line = expf(-powf((Y - .7f) / 1.1f, 2)) * expf(-fabsf(X - MX) * .034f); EACH(m) s[m] += SUN[GOLD][m] * line * (GOLD ? .34f : .20f);
  float v = 1 - .32f * ss(26, 58, fabsf(X)); EACH(m) s[m] *= v;
}
static void setup(void) { const char *q = getenv("HOUR"); GOLD = q && !strcmp(q, "gold"); }
