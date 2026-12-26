/* Renders the far world of the river of fire: smoke, black hills of the other bank with nine tall pines on them, and the river that comes from the horizon.
   gcc -O3 -march=native -ffast-math river.c -o river -lm -lpthread && HOUR=ash|night|dawn ./river WIDTH HEIGHT out.f32
   The same banks three times: under a sun that drowns in smoke, by the light of the river alone, and on the morning when it is water again. */
#include <string.h>
#include "far.h"
static int HOUR;
#define ASH (HOUR == 0)
#define NIGHT (HOUR == 1)
#define DAWN (HOUR == 2)
#define HZ 2.6f /* where the river meets the hills */
static const float LOW[3][3] = {{1.02f, .38f, .17f}, {.62f, .15f, .070f}, {1.55f, .92f, .62f}}, MID[3][3] = {{.40f, .175f, .165f}, {.135f, .048f, .085f}, {.92f, .74f, .86f}}, TOP[3][3] = {{.135f, .085f, .125f}, {.022f, .018f, .058f}, {.22f, .46f, .92f}}, LAMP[3][3] = {{2.3f, .82f, .26f}, {.55f, .62f, .95f}, {2.4f, 1.75f, .95f}}, ROCK[3][3] = {{.085f, .044f, .046f}, {.020f, .011f, .022f}, {.105f, .125f, .13f}};
static const float SX[3] = {-23, 20, -17}, SY[3] = {8.2f, 18.5f, 6.2f};
/* heaps of smoke or cloud: thickness and how much of the light each side catches */
static float cloud(float X, float Y, float *lit) {
  float u = X * .040f, v = Y * .085f, w = fbm(u * .8f, v, 2.1f, 3) - .5f, a = fbm(u + w * 1.4f, v * 1.25f + w, 4.7f, 7), dx = X - SX[HOUR], dy = Y - SY[HOUR], r = 1 / sqrtf(dx * dx + dy * dy + 4), b = fbm(u - dx * r * .11f + w * 1.4f, (v - dy * r * .13f) * 1.25f + w, 4.7f, 7);
  *lit = ss(-.045f, .085f, a - b); return ss(.44f, .62f, a);
}
static void sky(float X, float Y, float *s) {
  float t = (Y - HZ) / 26, dx = X - SX[HOUR], dy = Y - SY[HOUR], r = sqrtf(dx * dx + dy * dy); EACH(m) s[m] = t < .42f ? L(LOW[HOUR][m], MID[HOUR][m], ss(0, .42f, t)) : L(MID[HOUR][m], TOP[HOUR][m], ss(.42f, 1.05f, t));
  if (NIGHT) { float cx = floorf(X * 2.2f), cy = floorf(Y * 2.2f), h = hash(cx, cy); if (h > .93f) { float ux = X * 2.2f - cx - .2f - .6f * hash(cy, cx), uy = Y * 2.2f - cy - .2f - .6f * hash(cx + 3, cy), q = expf(-(ux * ux + uy * uy) * 160) * ss(8, 18, Y); EACH(m) s[m] += q * (.5f + 8 * (h - .93f)); } }
  float disc = ASH ? 2.5f : NIGHT ? 2.1f : 1.7f, d = ss(disc + .10f, disc - .10f, r), g = expf(-r * (NIGHT ? .22f : .105f)); float face = NIGHT ? .72f + .5f * fbm(X * .9f, Y * .9f, 3.3f, 4) - .28f * ss(.1f, 1.6f, dx * .7f - dy * .4f + .4f) : 1;
  EACH(m) s[m] += LAMP[HOUR][m] * (g * (NIGHT ? .20f : .46f) + d * face * (ASH ? .95f : 1.25f));
  float lit, c = cloud(X, Y, &lit), low = expf(-(Y - HZ) * .14f), warm = NIGHT ? .55f * low : 0; EACH(m) { float body = L(TOP[HOUR][m] * (DAWN ? 1.25f : .55f), MID[HOUR][m] * 1.05f, .30f + .4f * low), edge = LAMP[HOUR][m] * (NIGHT ? .22f : .42f) * (.30f + 1.1f * g) + MID[HOUR][m] * .55f; float q = body + edge * lit; q += (m == 0 ? .75f : m == 1 ? .20f : .06f) * warm * (1 - lit); s[m] = L(s[m], q, c * (DAWN ? .72f : .86f)); }
}
static float ridge(int k, float X) { float f = .045f + .03f * (2 - k); return HZ + (k == 0 ? 5.6f : k == 1 ? 3.6f : 1.5f) * (.25f + 1.25f * powf(1 - puff(X * f + k * 9.1f, k * 3.3f, 1.7f, 5), 1.6f)) + (k == 0 ? 3.2f : 1.2f) * ss(16, 48, fabsf(X)); }
/* one pine: a bare trunk and a crown of flat tiers */
static float pine(float x, float y, float h, float seed, float px) {
  if (y < 0 || y > h * 1.06f || fabsf(x) > h * .3f) return 0; float u = y / h, w = h * .014f * (1.25f - u) + .02f, lean = .012f * h * sinf(u * 4 + seed), a = ss(px, -px, fabsf(x - lean) - w);
  for (int i = 0; i < 7; i++) { float c = h * (.50f + .075f * i), r = h * (.155f - .017f * i) * (.8f + .4f * hash(i, seed)), s = (i & 1 ? 1 : -1) * r * .30f, dx = (x - lean - s) / r, dy = (y - c - .18f * r * (1 - dx * dx)) / (h * .024f), q = 1 - dx * dx - dy * dy + 1.3f * (fbm(x * 9 / h * 6, y * 14 / h * 6, seed, 4) - .5f); a = fmaxf(a, ss(-.12f, .12f, q)); }
  return a;
}
static void river(float X, float Y, float *s) {
  float D = 6.6f / fmaxf(.02f, HZ - Y), wx = X * D * .16f, wz = 11 * D * .62f, far = ss(26, 3, D);
  float bend = 2.2f * sinf(wz * .10f + .6f); wx += bend;
  if (DAWN) {
    float rp = fbm(wx * .55f, wz * 2.2f, 3.1f, 5) - .5f, m0[3], yy = HZ + (HZ - Y) * (.95f + .5f * rp) + 1.2f * rp; sky(X + 3 * rp, yy, m0); float dx = X - SX[2] - 2.2f * rp, path = expf(-dx * dx / (6 + 5 * (HZ - Y))) * ss(.50f, .66f, fbm(wx * 1.6f, wz * 6, 7.7f, 4));
    float deep[3] = {.050f, .22f, .30f}; EACH(m) s[m] = L(m0[m] * .80f, deep[m], .12f + .55f * far) + LAMP[2][m] * path * .75f; return;
  }
  /* plates of crust drift on the fire, their seams are the brightest thing in this world */
  float wo = fbm(wx * .5f, wz * .5f, 1.9f, 4) - .5f, a = puff(wx * .85f + wo * 1.7f, wz * .95f + wo * 1.7f, 2.2f, 4), b = fbm(wx * .22f, wz * .55f, 8.8f, 4), open = ss(.40f, .62f, b), seam = ss(.34f, .06f, a), heat = cl(seam * (.45f + .75f * open) + open * .55f * (1 - .5f * a) + .18f);
  float hot[3] = {2.35f, .92f, .17f}, white[3] = {2.5f, 1.85f, .75f}, red[3] = {.78f, .115f, .030f}, crust[3] = {.060f, .024f, .026f}; float rim = expf(-(HZ - Y) * .55f);
  EACH(m) { float q = heat < .5f ? L(crust[m], red[m], ss(.10f, .5f, heat)) : heat < .82f ? L(red[m], hot[m], ss(.5f, .82f, heat)) : L(hot[m], white[m], ss(.82f, 1.15f, heat)); q *= 1.05f + .3f * (fbm(wx * 3, wz * 3, 5.5f, 3) - .5f); s[m] = L(q, hot[m] * .62f + LOW[HOUR][m] * .3f, rim * .62f); }
}
static void see(const float *dd, float X, float Y, float px, float *s) {
  (void)dd; px *= 70; if (Y < HZ) river(X, Y, s); else sky(X, Y, s);
  float glow[3] = {1.25f, .34f, .085f}, green[3] = {.17f, .36f, .080f};
  for (int k = 0; k < 3; k++) {
    float h = ridge(k, X), e = Y - h; if (k == 2) { /* the nine who went down: they stand on the other bank and look over */
      static const float at[9] = {-6.5f, -3.1f, -1.2f, 2.4f, 4.3f, 7.9f, 10.2f, 12.8f, 16.6f}; for (int i = 0; i < 9; i++) { float hh = 6.4f + 3.1f * hash(i, 5), a = pine(X - at[i], Y - ridge(2, at[i]) + .25f, hh, i * 3.7f, px); if (a > 0) { float lit = ss(1.5f, 0, Y - HZ - 1.5f) * (DAWN ? 0 : 1); EACH(m) s[m] = L(s[m], ROCK[HOUR][m] * (DAWN ? .55f : .8f) + (DAWN ? green[m] * .25f : 0) + glow[m] * lit * .22f, a * .97f); } } }
    if (e > px * 2 || Y < HZ - .04f) continue;
    float a = ss(px, -px, e), d = k / 2.f, sd = SX[HOUR] > X ? 1 : -1, slope = ss(-.05f, .08f, fbm(X * .42f + (h - Y) * .35f, Y * .55f, k * 2.2f + 1, 6) - fbm((X + sd * .7f) * .42f + (h - Y - .5f) * .35f, (Y + .5f) * .55f, k * 2.2f + 1, 6) + .02f), up = ss(HZ + 2.6f, HZ, Y), tone = .65f + .7f * fbm(X * 1.4f, Y * 2.1f, k * 3.7f, 5), air[3]; EACH(m) air[m] = L(LOW[HOUR][m], MID[HOUR][m], .45f) * (NIGHT ? .55f : .85f);
    EACH(m) { float q = ROCK[HOUR][m] * tone + LAMP[HOUR][m] * slope * (NIGHT ? .020f : .060f); if (DAWN) q = L(q, green[m] * (.55f + .8f * slope) * tone, .30f + .5f * d); else q += glow[m] * up * (.16f + .34f * d) * tone; s[m] = L(s[m], L(air[m], q, .34f + .60f * d), a); }
  }
  /* mist or heat where the hills stand in the river */
  float q = expf(-fabsf(Y - HZ) * .75f) * (.35f + .4f * fbm(X * .12f, Y * .4f, 6.1f, 4)); EACH(m) s[m] = L(s[m], DAWN ? LOW[2][m] * 1.02f : glow[m] * (NIGHT ? .95f : 1.05f), q);
  /* threads of smoke rise from the river */
  if (!DAWN) for (int i = 0; i < 7; i++) { float x0 = -46 + i * 15.5f + 5 * hash(i, 2), y = Y - HZ + 1; if (y < 0) continue; float w = .35f + y * .085f, x = X - x0 - .05f * y * y * .35f - 1.4f * (fbm(Y * .16f, i * 3.1f, 1.1f, 3) - .5f) * y * .22f, a = expf(-x * x / (w * w)) * ss(.36f, .60f, fbm(X * .55f, Y * .35f - i, i * 2.3f, 5)) * ss(24, 5, y) * .62f; EACH(m) s[m] = L(s[m], TOP[HOUR][m] * .7f + glow[m] * .32f * expf(-y * .22f), a); }
  float v = 1 - .30f * ss(28, 58, fabsf(X)); EACH(m) s[m] *= v;
}
static void setup(void) { const char *q = getenv("HOUR"); HOUR = q && !strcmp(q, "night") ? 1 : q && !strcmp(q, "dawn") ? 2 : 0; }
