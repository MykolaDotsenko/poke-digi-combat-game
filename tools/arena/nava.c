/* Renders the far world under the Oak: a hall whose vault and pillars are roots, still water on its floor, and souls that go up to one warm light.
   gcc -O3 -march=native -ffast-math nava.c -o nava -lm -lpthread && HOUR=shore|roots|dawn ./nava WIDTH HEIGHT out.f32
   The same hall three times: blue at the far bank, violet and amber under the roots, and golden when light has found its way down. */
#include <string.h>
#include "far.h"
static int HOUR;
#define DAWN (HOUR == 2)
#define HZ 2.6f
static const float FAR_[3][3] = {{.13f, .40f, .52f}, {.34f, .17f, .46f}, {1.45f, 1.12f, .56f}}, HIGH[3][3] = {{.020f, .055f, .115f}, {.050f, .028f, .105f}, {.16f, .34f, .30f}}, WOOD[3][3] = {{.036f, .060f, .100f}, {.075f, .042f, .085f}, {.17f, .135f, .070f}}, SOUL[3][3] = {{.62f, 1.45f, 1.55f}, {.95f, .85f, 1.75f}, {2.2f, 1.75f, .95f}}, WARM[3] = {2.3f, 1.25f, .38f};
#define AX 16.5f
#define AY 17.5f /* where the acorn hangs */
static void back(float X, float Y, float *s) {
  float t = cl((Y - HZ) / 26), r = sqrtf((X - AX) * (X - AX) * .6f + (Y - AY) * (Y - AY)), mist = fbm(X * .05f, Y * .09f, 2.2f, 6);
  EACH(m) s[m] = L(FAR_[HOUR][m], HIGH[HOUR][m], ss(0, .8f, t + .25f * (mist - .5f))) * (.75f + .5f * mist) + WARM[m] * expf(-r * (DAWN ? .11f : .24f)) * (DAWN ? .55f : .26f);
}
/* one row of pillars that open into a vault: how much of it covers this point, and its light */
static float hall(int k, float X, float Y, float px, float *c) {
  static const float STEP[4] = {11, 15, 22, 34}, WIDTH[4] = {.55f, .95f, 1.7f, 3.0f}, CROWN[4] = {15.5f, 18, 21, 25}, SHIFT[4] = {3, -5, 6.5f, 17};
  float st = STEP[k], q = (X + SHIFT[k]) / st, i0 = floorf(q), best = 0, tone = 0, side = 0, warm = 0;
  for (int o = -1; o <= 1; o++) {
    float i = i0 + o, h = hash(i, k * 7.f + 1), h2 = hash(k * 3.f + 2, i), x0 = (i + .5f + .34f * (h - .5f)) * st - SHIFT[k], y = Y - HZ, top = CROWN[k] * (.85f + .3f * h2), u = y / top;
    /* two or three strands wind round each other */
    for (int j = 0; j < 3; j++) {
      float ph = j * 2.1f + h * 6, tw = sinf(y * .20f + ph) * WIDTH[k] * (.75f - .35f * ss(0, .7f, u)), foot = powf(cl(1 - y / (4.4f + k)), 2) * WIDTH[k] * 2.3f * (j - 1 + .25f), open = powf(cl(u), 3.2f) * st * .34f * (j - 1), xc = x0 + tw + foot + open + .5f * (fbm(y * .13f, i * 2.7f + j, k * 1.9f, 3) - .5f) * WIDTH[k] * 2, w = WIDTH[k] * (.50f + .28f * hash(j, i + k) + .5f * powf(cl(u), 3) + .34f * powf(cl(1 - y / 3.f), 2));
      float rough = (fbm(X * .9f + i, Y * .35f, k * 3.1f + j, 4) - .5f) * w * .35f, n = (X - xc) / w, a = ss(px / w, -px / w, fabsf(n) - 1 + rough / w); if (a <= best * .999f) continue;
      float gr = fbm(n * 3.1f + 1.6f * sinf(y * .33f + ph), Y * .22f, k * 5.1f + j * 1.7f + i, 5), nx = cl(1 - n * n); best = a; tone = (.45f + .9f * gr) * (.45f + .75f * sqrtf(nx)); side = ss(-.2f, 1.0f, n * (2 * ss(-9, 9, AX - X) - 1)) * (.4f + 1.1f * gr); warm = expf(-sqrtf((X - AX) * (X - AX) + (Y - AY) * (Y - AY)) * .10f);
    }
  }
  /* the vault over them: a tangle that grows denser upwards */
  float mid = (q - i0 - .5f) * 2, arch = HZ + CROWN[k] * (.70f + .30f * sqrtf(cl(1 - mid * mid * .92f))) + 2.2f * (fbm(X * .13f, k * 4.f, 3.f, 4) - .5f), v = Y - arch;
  if (v > -4) {
    float tang = 1 - puff(X * .16f / (1 + .3f * k) + .06f * Y, Y * .10f + k * 3.f, k * 2.2f, 5), a = ss(-.10f, .10f, v * .10f + (tang - .66f) * 1.3f); /* loose ends hang out of it */
    if (a > best) { best = a; tone = .35f + 1.0f * tang * tang; side = ss(.72f, .95f, tang); warm = expf(-sqrtf((X - AX) * (X - AX) + (Y - AY) * (Y - AY)) * .10f); }
  }
  for (int j = 0; j < 7; j++) { float hx = (i0 + (j + .5f) / 7) * st - SHIFT[k] + .9f * hash(j, i0 + k), len = (3 + 7 * hash(i0 + 3, j + k)) * (.6f + .15f * k), y = arch + 1 - Y, x = X - hx - .25f * sinf(y * .7f + j * 2); if (y < 0 || y > len) continue; float w = (.035f + .025f * k) * (1.2f - y / len), a = ss(w + px, w - px, fabsf(x)) * .9f; if (a > best) { best = a; tone = .5f; side = .3f; warm = .1f; } }
  if (k == 3 && fabsf(X - AX) < 12) best *= ss(6, 12, fabsf(X - AX) + .6f * (Y - AY > 0 ? Y - AY : 0));
  float d = k / 3.f, haze = (1 - d) * .74f, fr[3]; back(X, Y, fr);
  EACH(m) { float q2 = WOOD[HOUR][m] * tone * (DAWN ? 1.25f : 1) + (FAR_[HOUR][m] * .30f + SOUL[HOUR][m] * .05f) * side * (.55f + .3f * d) + WARM[m] * warm * side * (DAWN ? .42f : .20f); c[m] = L(q2, fr[m] * .82f, haze); }
  return best;
}
static void world(float X, float Y, float px, float *s) {
  back(X, Y, s);
  /* the acorn, small and far, with a crack that shines */
  float ax = X - AX, ay = Y - AY, sz = DAWN ? 1.75f : 1.25f, body = 1 - ss(.94f, 1.02f, sqrtf(ax * ax / (.62f * sz * sz) + powf((ay + .15f * sz) / (1.05f * sz), 2))), cup = (1 - ss(.94f, 1.03f, sqrtf(ax * ax / (.92f * sz * sz) + powf((ay - .55f * sz) / (.55f * sz), 2)))) * (ay > .35f * sz), cr = ss(.12f, .02f, fabsf(ax - .13f * sinf(ay * 5)) / sz) * body;
  for (int k = 0; k < 4; k++) {
    float c[3], a = hall(k, X, Y, px, c); EACH(m) s[m] = L(s[m], c[m], a);
    /* mist between the rows, thicker at the floor */
    float q = expf(-(Y - HZ) * (.20f + .06f * k)) * (.30f + .5f * fbm(X * .07f + k * 5, Y * .22f, k * 1.7f, 4)) * (.62f - .14f * k); EACH(m) s[m] = L(s[m], FAR_[HOUR][m] * (DAWN ? .95f : .80f), cl(q));
    if (k == 2) { EACH(m) { s[m] = L(s[m], WARM[m] * (.62f + .5f * ss(1, -1, ay)), body); s[m] = L(s[m], WARM[m] * .20f * (.6f + .8f * fabsf(sinf(ax * 9 + ay * 9))), cup); s[m] += cr * WARM[m] * 1.5f; } /* souls go up to it in a stream that sways */
      float y = Y - HZ, u = cl(y / (AY - HZ)), sx = AX - 9 * powf(1 - u, 1.5f) + 1.6f * sinf(y * .34f), w = 2.6f * (1 - u) + .35f, d = (X - sx) / w, st = expf(-d * d) * (.35f + .9f * fbm(X * .5f, Y * .22f, 4.4f, 4)) * (Y < AY ? 1 : 0); EACH(m) s[m] += SOUL[HOUR][m] * st * (DAWN ? .20f : .30f); }
    for (int g = 0; g < 2; g++) { float cs = 1.7f + 1.5f * k + g, cx = floorf(X / cs), cy = floorf(Y / cs), h = hash(cx + k * 31 + g * 7, cy), near = expf(-fabsf(X + 2) * .045f); if (h < .90f - .12f * near) continue; float ox = (.25f + .5f * hash(cy, cx + k)) * cs, oy = (.25f + .5f * hash(cx, cy + g)) * cs, dx = X - cx * cs - ox, dy = Y - cy * cs - oy, r = .035f + .022f * k, e = expf(-(dx * dx + dy * dy * (dy < 0 ? .22f : 1)) / (r * r)), hl = expf(-(dx * dx + dy * dy) / (r * r * 26)); EACH(m) s[m] += SOUL[HOUR][m] * (e * 1.25f + hl * .16f); }
  }
}
static void see(const float *dd, float X, float Y, float px, float *s) {
  (void)dd; px *= 70;
  if (Y >= HZ) world(X, Y, px, s);
  else { /* water that keeps what it is given */
    float d = HZ - Y, D = 6.6f / fmaxf(.05f, d), r = fbm(X * D * .22f, D * 1.9f, 3.1f, 5) - .5f, r2 = fbm(X * D * .9f, D * 6, 6.1f, 3) - .5f, m0[3]; world(X + (.9f * r + .4f * r2) * cl(d * .8f), HZ + d * (1.15f + .5f * r) + .9f * fabsf(r2) * cl(d), px, m0); float gl = ss(.13f, .26f, r + .4f * r2) * expf(-fabsf(X + 3) * .035f);
    EACH(m) s[m] = L(m0[m] * .72f, HIGH[HOUR][m] * .9f, .18f + .45f * cl(d / 12)) + SOUL[HOUR][m] * gl * .10f;
  }
  float q = expf(-fabsf(Y - HZ) * .9f) * (.5f + .4f * fbm(X * .10f, Y * .5f, 6.1f, 4)), v = 1 - .34f * ss(26, 58, fabsf(X)); EACH(m) s[m] = L(s[m], FAR_[HOUR][m] * 1.12f, q) * v;
}
static void setup(void) { const char *q = getenv("HOUR"); HOUR = q && !strcmp(q, "roots") ? 1 : q && !strcmp(q, "dawn") ? 2 : 0; }
