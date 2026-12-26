/* Renders the far world of the walking forest: rows of trunks one behind another, crowns, ferns, shafts of light, and between them the Oak.
   gcc -O3 -march=native -ffast-math forest.c -o forest -lm -lpthread && HOUR=dusk|deep|dawn ./forest WIDTH HEIGHT out.f32
   The same trees three times: only the light and the air differ, so that one picture can melt into another. */
#include <string.h>
#include "far.h"
static int HOUR;
#define DUSK (HOUR == 0)
#define DEEP (HOUR == 1)
#define DAWN (HOUR == 2)
/* light of the air: low, high, where it comes from, and what the darkest wood keeps */
static const float LOW[3][3] = {{1.10f, .56f, .24f}, {.17f, .44f, .46f}, {1.12f, 1.00f, .58f}}, HIGH[3][3] = {{.52f, .30f, .36f}, {.045f, .15f, .23f}, {.52f, .82f, .66f}}, LAMP[3][3] = {{1.9f, 1.02f, .38f}, {.42f, 1.05f, .86f}, {1.9f, 1.66f, .92f}}, WOOD[3][3] = {{.105f, .050f, .046f}, {.012f, .032f, .044f}, {.095f, .080f, .042f}}, LEAF[3][3] = {{.30f, .15f, .045f}, {.020f, .085f, .075f}, {.17f, .36f, .060f}};
#define LX -20.f
#define LY 9.f
static void air(float X, float Y, float *s) {
  float u = ss(-6, 24, Y), r = sqrtf((X - LX) * (X - LX) * .55f + (Y - LY) * (Y - LY)), g = expf(-r * .085f), c = expf(-r * r * .012f); EACH(m) s[m] = L(LOW[HOUR][m], HIGH[HOUR][m], u) * (.62f + .30f * fbm(X * .05f, Y * .08f, 3.3f, 5)) + LAMP[HOUR][m] * (g * .55f + c * .85f);
}
/* cover of one row of trees: d = how near it is, 0..1; *li = light along the edge that looks at the lamp */
static float row(int k, float d, float X, float Y, float px, float *li, float *leaf) {
  float cell = L(3.0f, 13.5f, d * d), foot = L(1.6f, -5.5f, d) + 1.3f * (fbm(X * .06f, k * 3.7f, 1.5f, 3) - .5f), best = 0; *li = 0; *leaf = 0;
  float c0 = floorf(X / cell);
  for (int i = -1; i < 2; i++) {
    float c = c0 + i, h = hash(c, k * 7.3f + 1), h2 = hash(c * 3.1f, k + 4.4f), h3 = hash(c + 9, k * 2.2f); if (h3 < .16f) continue; if (fabsf((c + .18f + .64f * h) * cell - 13) < L(3.5f, 7.5f, d)) continue;
    float x0 = (c + .18f + .64f * h) * cell, w = L(.17f, 1.25f, d * d) * (.65f + .8f * h2), y = Y - foot, lean = (h - .5f) * .16f, bend = .35f * w * sinf(y * .22f + h * 20);
    float half = w * (1 - .018f * y / (.35f + d)) + w * 1.5f * expf(-fabsf(y) / (w * 1.5f + .1f)) * (.75f + .35f * sinf(h2 * 40 + (X - x0) / w * 3.1f)), q = (X - x0 - lean * y - bend); if (half < w * .25f) half = w * .25f;
    float rough = (fbm(X * 1.5f / (.3f + d), Y * .35f, k * 5.1f, 4) - .5f) * w * .34f, e = fabsf(q + rough) - half, a = ss(px * 1.2f, -px * 1.2f, e) * (Y > foot - 2.5f);
    /* boughs */
    for (int b = 0; b < 5; b++) { float hb = hash(c * 5.7f + b, k * 1.9f), y0 = L(5.5f, 17, (b + hb) / 5) * L(.8f, 1.15f, d) + foot * .4f, s = (b + (int)(h * 9)) % 2 ? 1 : -1, u = (X - x0 - lean * (y0 - foot)) * s; if (u < 0 || u > cell * .75f) continue; float yy = y0 + u * L(.10f, .55f, hb) - .02f * u * u + .25f * sinf(u * 1.3f + hb * 9) * w, ww = w * .30f * (1 - u / (cell * .8f)), eb = fabsf(Y - yy) - ww; a = fmaxf(a, ss(px, -px, eb)); }
    if (a > best) { best = a; *li = ss(.15f, 1, (LX > X ? -q : q) / half); }
  }
  /* crowns above, ferns and young wood below: both are laid on in short dabs, larger ones where the wood is near */
  float f = L(.34f, .12f, d), z = L(.20f, .62f, d), gx = X / z, gy = Y / (z * .62f), dab = 0, tint = 0;
  float top = L(13.5f, 18.5f, d) + 8 * (fbm(X * f * .35f + k * 11, 2.2f, k * 3.1f, 3) - .5f) + (d > .5f ? 5 * ss(16, 3, fabsf(X - 13)) : 3 * ss(14, 3, fabsf(X - 13)));
  float hem = foot + L(.7f, 1.9f, d) * (.3f + 1.5f * fbm(X * f * 1.4f + 40, k * 2.9f, 6.6f, 5));
  if (Y > top - 9 || Y < hem + 2 * z) for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) {
    float cx = floorf(gx) + a, cy = floorf(gy) + b, h = hash(cx + k * 13, cy), h2 = hash(cx * 1.7f, cy * 2.3f + k), px0 = (cx + h) * z, py0 = (cy + h2) * z * .62f, u = (X - px0) / z, v = (Y - py0) / z, an = (h - .5f) * 1.7f + (Y < hem + 1 ? 1.2f : -.35f), uu = u * cosf(an) + v * sinf(an), vv = -u * sinf(an) + v * cosf(an), in = 1 - (uu * uu * .95f + vv * vv * 5.2f);
    float heap = fbm(px0 * f * 1.6f + k * 7, py0 * f * 2.0f, k * 1.7f, 4), there = (py0 - top) * .11f + (heap - .5f) * 3.6f; int up = there > 0, dn = py0 < hem; if (!up && !dn) continue;
    float q = ss(0, .22f, in); if (q > dab || (q > .5f && h2 > tint)) { dab = fmaxf(dab, q); tint = h2; *li = up ? ss(.38f, .74f, fbm(px0 * f * 2.6f + 3, py0 * f * 3.0f - .6f, k * 2.3f, 3) + .16f * (h2 - .5f)) : ss(-1.5f, .2f, py0 - hem) * (.35f + .5f * h2); }
  }
  if (dab > .02f) { if (dab >= best * .6f) *leaf = 1; best = fmaxf(best, dab); }
  return best;
}
static void see(const float *dd, float X, float Y, float px, float *s) {
  (void)dd; px *= .8f; float a0[3]; air(X, Y, a0); EACH(m) s[m] = a0[m];
  /* the Oak stands beyond the last row: a trunk as wide as a hill, wound round with light */
  for (int k = 0; k < 9; k++) {
    if (k == 4){ float x = X - 13, tw = 3.4f + 2.6f * expf(-(Y + 1) * .26f) + .5f * sinf(Y * .5f), e = fabsf(x + .9f * sinf(Y * .16f)) - tw + 1.1f * (fbm(X * .5f, Y * .10f, 9.1f, 4) - .5f), c = ss(.12f, -.12f, e), br = fbm(X * .9f, Y * .09f, 5.5f, 5); float cr = ss(-.4f, .6f, (Y - 14 + 5 * cosf(x * .11f)) * .2f + (fbm(X * .14f, Y * .16f, 2.7f, 6) - .5f) * 5) * ss(30, 20, fabsf(x)); c = fmaxf(c, cr);
    EACH(m) s[m] = L(s[m], (WOOD[HOUR][m] * 1.15f + a0[m] * .13f) * (.55f + .9f * br) + LAMP[HOUR][m] * .10f * ss(-.2f, -1.f, x / tw) * (1 - cr), c * .95f);
    for (int i = 0; i < 5; i++) { float tu = x / tw, yy = 1.2f + i * 2.7f + .62f * x * .3f - 1.5f * sqrtf(fmaxf(0, 1 - tu * tu)) + .25f * sinf(x * 1.7f + i * 2), q = fabsf(Y - yy), g = (expf(-q * q * 90) * .8f + expf(-q * q * 2.2f) * .15f) * (DEEP ? 1 : .6f) * ss(-.05f, -.9f, e) * (1 - cr); s[0] += g * .12f; s[1] += g * 1.15f; s[2] += g * 1.0f; } }
    float d = k / 8.f, li, leaf, c = row(k, d, X, Y, px * L(1, 1.6f, d), &li, &leaf), a[3]; air(X, Y, a);
    /* mist between the rows, thicker near the ground; the light leans through it */
    float t = (X - LX) * .62f + (Y - LY) * .9f, ray = ss(.46f, .74f, fbm(t * .34f + k * 5, k * 1.3f, 4.4f, 3)) * expf(-fabsf(X - LX - (LY - Y) * .55f) * .05f), low = expf(-fmaxf(0, Y + 1 - 2.2f * fbm(X * .09f, k * 2.1f, 7.7f, 4)) * .30f);
    float w[3]; float tone = .75f + .55f * fbm(X * 1.9f, Y * L(1.1f, .4f, d), k * 4.1f, 5), near = powf(d, .72f);
    EACH(m) { float b = leaf > .5f ? LEAF[HOUR][m] * (.45f + 1.5f * li) : WOOD[HOUR][m] * 1.25f; b = b * tone + LAMP[HOUR][m] * li * (leaf > .5f ? .10f : .20f) * expf(-fabsf(X - LX) * .035f); w[m] = L(a[m] * .82f, b, .20f + .72f * near); s[m] = L(s[m], w[m], c); }
    float mist = (low * .34f + ray * .17f) * (1 - .55f * d); EACH(m) s[m] = L(s[m], a[m] * 1.06f + LAMP[HOUR][m] * ray * .10f, mist);
    /* caps that glow in the dark, more of them where nobody goes */
    if (k > 2) for (int j = -1; j < 2; j++) { float cs = L(2.2f, 5, d), c1 = floorf(X / cs) + j, h = hash(c1 * 2.7f, k * 9.1f); if (h > (DEEP ? .42f : .14f)) continue; float x = (c1 + .5f + .3f * sinf(h * 60)) * cs, y = L(2.2f, -4.2f, d) + 2.2f * hash(c1, k + .5f), r = L(.12f, .46f, d) * (.6f + h), u = (X - x) / r, v = (Y - y) / r, cap = ss(1, .9f, u * u + v * v * 2.6f) * (v > -.12f), stem = ss(.24f, .16f, fabsf(u + .1f * v)) * (v < 0) * (v > -1.7f), gl = expf(-(u * u + v * v) * .22f); float p = DEEP ? 1 : .35f; s[0] += gl * p * .03f; s[1] += gl * p * .26f; s[2] += gl * p * .24f; EACH(m) { float col = (m == 0 ? .10f : m == 1 ? .95f : .80f) * (.6f + .5f * v) * (DEEP ? 1.25f : .8f); s[m] = L(s[m], col, fmaxf(cap, stem * .7f) * .92f); } }
  }
  float v = 1 - .32f * ss(26, 58, fabsf(X)); EACH(m) s[m] *= v;
}
static void setup(void) { const char *q = getenv("HOUR"); HOUR = q && !strcmp(q, "deep") ? 1 : q && !strcmp(q, "dawn") ? 2 : 0; }
