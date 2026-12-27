/* Renders the far world of the adventure: rolling steppe with barrows, a slow river, dead masts, and on the horizon the Oak that holds the sky.
   gcc -O3 -march=native -ffast-math steppe.c -o steppe -lm -lpthread && SEASON=frost|noon|spring ./steppe WIDTH HEIGHT out.f32
   The same country three times: nothing but the light, the grass and the clouds differ, so that one picture can melt into another. */
#include <string.h>
#include "far.h"
static int SEASON; static float SUN[3], HZ[3], HB[3];
#define FROST (SEASON == 0)
#define NOON (SEASON == 1)
#define SPRING (SEASON == 2)
static float rnd(void) { return rand() / (float)RAND_MAX; }

/* ---- clouds: heaps of soft lumps on a grid ---- */
#define GX 300
#define GY 70
#define GZ 260
#define CELL 4.f
#define BASE 92.f
static float *sdf, B[1200][4]; static int NS;
static void heap(float x, float z, float w, float h, int n) { for (int i = 0; i < n && NS < 1200; i++) { float k = powf(rnd(), .9f), a = rnd() * 6.283f, r = w * (1 - k * .6f) * sqrtf(rnd()), R = w * (.30f - .15f * k) * (.6f + .8f * rnd()), *s = B[NS++]; s[0] = x + cosf(a) * r; s[1] = BASE + 6 + k * h; s[2] = z + sinf(a) * r * .6f; s[3] = R; } }
static float cloud(float x, float y, float z, int o) {
  float gx = (x + GX * CELL / 2) / CELL, gy = (y - 40) / CELL, gz = (-z + 20) / CELL; if (gx < 0 || gy < 0 || gz < 0 || gx > GX - 2 || gy > GY - 2 || gz > GZ - 2) return 0;
  int a = gx, b = gy, c = gz; float u = gx - a, v = gy - b, w = gz - c, *g = sdf + ((long)a * GY + b) * GZ + c; long X = (long)GY * GZ, Y = GZ;
  float d = L(L(L(g[0], g[X], u), L(g[Y], g[X + Y], u), v), L(L(g[1], g[X + 1], u), L(g[Y + 1], g[X + Y + 1], u), v), w); if (d > 12) return 0;
  float far = ss(120, 800, -z), f = L(.055f, .026f, far); d += L(10, 24, far) * (.56f - puff(x * f, y * f * 1.2f, z * f, o));
  float base = BASE + 9 * (fbm(x * .02f, 2.2f, z * .02f, 3) - .5f); d = fmaxf(d, (base - y) * .7f); return d > 0 ? 0 : d < -L(3, 7, far) ? 1 : -d / L(3, 7, far);
}
static void *grid(void *q) {
  for (long a = (long)q; a < GX; a += 4) for (int b = 0; b < GY; b++) for (int c = 0; c < GZ; c++) {
    float x = a * CELL - GX * CELL / 2, y = b * CELL + 40, z = 20 - c * CELL, e = 0; for (int i = 0; i < NS; i++) { float *s = B[i], u = x - s[0], v = (y - s[1]) * 1.25f, w = z - s[2], D = sqrtf(u * u + v * v + w * w) - s[3]; if (D < 60) e += expf(-D * .16f); }
    sdf[(a * GY + b) * GZ + c] = -logf(e + 1e-12f) / .16f; }
  return 0;
}

/* ---- the land ---- */
static const float KURGAN[9][4] = {{-52, -150, 34, 12}, {104, -190, 44, 15}, {-140, -330, 60, 24}, {-30, -420, 58, 18}, {250, -520, 80, 26}, {-300, -640, 90, 34}, {-20, -860, 100, 36}, {380, -820, 110, 40}, {128, -128, 24, 8}};
static float bed(float z) { return 26 + 74 * sinf(z * .0115f + 2.4f) + 46 * sinf(z * .029f + 1.1f) + z * .10f; }
static float river(float x, float z) { float d = -z; return fabsf(x - bed(z)) - (5 + d * .016f) * (1 + .4f * nz(x * .02f, 3.5f, z * .02f)); }
static float land(float x, float z, int o, float *wood) {
  float d = -z, far = ss(60, 900, d), h = -6 + 15 * (fbm(x * .0072f + 2, 1.5f, z * .0072f, o < 4 ? o : 4) - .5f) * ss(20, 140, d) + far * 26 * fbm(x * .003f + 9, 6.5f, z * .003f, 4) + 60 * ss(900, 1800, d) * powf(fbm(x * .0019f + 4, 2.5f, z * .0019f, 4), 1.5f);
  for (int i = 0; i < 9; i++) { const float *k = KURGAN[i]; float u = (x - k[0]) / k[2], v = (z - k[1]) / k[2], r = u * u + v * v; if (r < 4) h += k[3] * expf(-r * 2.6f); }
  if (d > 40) { float r = river(x, z), b = ss(26 + d * .02f, 0, r); h = L(h, -9 + far * 9, b * .92f); }
  float grove = fbm(x * .012f + 40, 8.5f, z * .012f, 3), g = ss(.60f, .63f, grove) * ss(120, 180, d) * (1 - .9f * ss(190, 60, fabsf(x - .2f * d)) * ss(200, 500, d)) * ss(4, 14, river(x, z)), w = 0;
  if (g > 0) { float gx = floorf(x / 7), gz = floorf(z / 7), top = 0; for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) { float a = gx + i, b = gz + k, cx = (a + .2f + .6f * nz(a * 3.7f + .5f, 1.5f, b * 5.3f + .5f)) * 7, cz = (b + .2f + .6f * nz(a * 5.1f + .5f, 4.5f, b * 2.9f + .5f)) * 7, R = 4.2f + 2.6f * nz(a * 2.3f, 6.5f, b * 7.1f), q = ((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (R * R), t = q < 1 ? (3 + R * 1.6f * sqrtf(1 - q)) : 0; if (t > top) top = t; } if (o > 5) top += 1.6f * (fbm(x * .8f, 2, z * .8f, 3) - .5f) * (top > 0); w = g * top; }
  if (wood) *wood = w; return h + w;
}

/* ---- the Oak: painted on the plane like a mountain, crown of lumps, roots like ridges ---- */
#define OX 14.f
#define BIG 1.36f
#define OY 2.2f
static float O[420][4], BR[60][5]; static int NO, NB;
static void branch(float x, float y, float a, float len, float w, int depth) {
  float X = x + cosf(a) * len, Y = y + sinf(a) * len * .82f; if (NB < 60) { float *b = BR[NB++]; b[0] = x; b[1] = y; b[2] = X; b[3] = Y; b[4] = w; }
  if (depth < 2) { branch(X, Y, a + .42f + .2f * rnd(), len * .72f, w * .60f, depth + 1); branch(X, Y, a - .42f - .2f * rnd(), len * .72f, w * .60f, depth + 1); }
  for (int i = 0; i < (depth == 2 ? 7 : 4) && NO < 420; i++) { float *o = O[NO++], q = rnd() * 6.28f, r = len * (depth == 2 ? .62f : .5f) * sqrtf(rnd()); o[0] = X + cosf(q) * r * 1.25f; o[1] = Y + sinf(q) * r * .72f + .25f; o[2] = (rnd() - .5f) * 3.4f; o[3] = .62f + .72f * rnd(); }
}
/* light and cover of the tree at a point of the plane */
static float oak(float X, float Y, float *s) {
  float x = (X - OX) / BIG, y = (Y - OY) / BIG; if (x < -17 || x > 17 || y < -2 || y > 18.5f) return 0;
  float best = -1e9f, n[3] = {0, 0, 1}, lump = 0, id = 0, wx = x + .55f * (fbm(x * .9f, y * .9f, 3.3f, 4) - .5f), wy = y + .55f * (fbm(x * .9f + 9, y * .9f, 6.1f, 4) - .5f);
  for (int i = 0; i < NO; i++) { float *o = O[i], u = wx - o[0], v = (wy - o[1]) * 1.25f, q = o[3] * o[3] - u * u - v * v; if (q <= 0) continue; float z = o[2] + sqrtf(q); if (z > best) { best = z; n[0] = u / o[3]; n[1] = v / o[3]; n[2] = sqrtf(q) / o[3]; id = i; } }
  float leaf = fbm(x * 5.5f, y * 5.5f, id * .37f, 4), hole = fbm(x * 1.5f + 5, y * 1.5f, 8.8f, 4); lump = best > -1e8f ? ss(.30f, .42f, n[2] + (leaf - .5f) * .7f) * ss(.27f, .33f, hole) : 0;
  float trunk = 1.15f + .55f * expf(-y * .9f) + 1.9f * expf(-(y + .6f) * 1.35f) + .12f * sinf(y * 2.1f), tx = x - .25f * sinf(y * .42f), wd = 0; if (y < 7.6f) wd = ss(.10f, -.10f, fabsf(tx) - trunk * (1 - .035f * y) + .28f * (fbm(x * 2.2f, y * .5f, 1.1f, 3) - .5f)); float bk = tx / trunk;
  for (int i = 0; i < NB; i++) { float *b = BR[i], ux = b[2] - b[0], uy = b[3] - b[1], t = cl(((x - b[0]) * ux + (y - b[1]) * uy) / (ux * ux + uy * uy)), px = x - b[0] - ux * t, py = y - b[1] - uy * t + .22f * sinf(t * 5 + i), w = b[4] * (1 - .38f * t), d = sqrtf(px * px + py * py) - w, c = ss(.05f, -.05f, d); if (c > wd) { wd = c; bk = (px * -uy + py * ux) / (sqrtf(ux * ux + uy * uy) * w + 1e-3f) * -1; } }
  float bark = fbm(x * 4.5f + 2 * nz(y * .6f, x, 1), y * .55f, 4.4f, 5), dif = cl(bk * SUN[0] * 1.1f + .42f), k = .35f + 1.1f * bark; float tr[3] = {.20f, .155f, .125f}, t[3]; EACH(m) t[m] = tr[m] * k * (dif * (NOON ? 2.2f : 1.7f) + .28f);
  float li = cl(n[0] * SUN[0] + n[1] * SUN[1] * 1.1f + n[2] * fmaxf(.15f, SUN[2])), f = .55f + .9f * leaf, hi = ss(-.6f, 1, n[1]); float lv[3];
  if (FROST) { lv[0] = .50f * f * (li * 1.2f + .42f); lv[1] = .50f * f * (li * .86f + .50f); lv[2] = .62f * f * (li * .72f + .66f); }
  else if (NOON) { lv[0] = .56f * f * (li * 1.9f + .24f); lv[1] = .42f * f * (li * 1.7f + .24f); lv[2] = .11f * f * (li + .3f); }
  else { lv[0] = .22f * f * (li * 2.5f + .16f) * (1 + .5f * hi); lv[1] = .40f * f * (li * 1.9f + .24f); lv[2] = .10f * f * (li + .7f); }
  float c = lump > wd ? lump : wd, leafy = lump * (wd > .5f ? (hole > .47f ? 1 : .0f) : 1); EACH(m) s[m] = L(t[m], lv[m], leafy);
  /* the net people wound round it: a few turns of wire that still glow */
  for (int i = 0; i < 6; i++) { float yy = 1.0f + i * .95f + .42f * (x / trunk) * (i % 2 ? 1 : -1) - .30f * (1 - x * x / (trunk * trunk)), d = fabsf(y - yy), on = fabsf(tx) < trunk * .98f ? 1 : 0, g = (expf(-d * d * 420) * 1.3f + expf(-d * d * 22) * .16f) * on * (1 - leafy); s[0] += g * .10f; s[1] += g * .95f; s[2] += g * .85f; }
  return c;
}
static float mast(float x, float y, float px) {
  float w = L(3.2f, .5f, ss(0, 1, y / 46)); if (y < -8 || y > 56 || fabsf(x) > 11) return 0; float d = fminf(fabsf(x - w), fabsf(x + w)) - .30f, k = fmodf(y + 80, 6) / 6, a = fabsf(x - L(-w, w, k)) * .75f - .2f, b = fabsf(x - L(w, -w, k)) * .75f - .2f; if (y > 48) d = 9; d = fminf(d, fminf(a, b)); if (y > 48) d = fabsf(x) - .3f;
  if (fabsf(y - 36) < .4f && fabsf(x) < 9.5f) d = -1; if (fabsf(y - 44) < .4f && fabsf(x) < 7) d = -1; return ss(px, -px, d);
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

static void sky(const float *d, float X, float Y, float *s) {
  float up = d[1], left = ss(35, -45, X), t = 1 / (up + .10f), wisp = fbm(d[0] * t * 1.1f + 3, 4.4f, d[2] * t * 1.9f + .8f * fbm(d[0] * t * .7f, 1, d[2] * t, 3), 5), hi = ss(.50f, .74f, wisp) * ss(.02f, .12f, up);
  float glow = expf(-powf((X + 26) / 26, 2) - powf((Y - 3.5f) / 9, 2)), g2 = expf(-powf((X + 26) / 9, 2) - powf((Y - 4) / 5, 2));
  if (FROST) { float a = ss(0, .30f, up), z[3] = {.17f, .25f, .52f}, m0[3] = {.62f, .50f, .66f}, h[3] = {L(.72f, 1.25f, left), L(.60f, .74f, left), L(.72f, .56f, left)}; EACH(m) { float lo = L(h[m], m0[m], ss(0, .10f, up)); s[m] = L(lo, z[m], a); } s[0] += glow * .85f + g2 * 1.1f + hi * L(.20f, .55f, left); s[1] += glow * .38f + g2 * .8f + hi * L(.16f, .26f, left); s[2] += glow * .12f + g2 * .45f + hi * L(.24f, .22f, left);
    float cur = fbm(X * .10f + Y * .03f + 7, .5f, 2.2f, 4), ray = .5f + .5f * nz(X * 1.6f + cur * 8, 3.3f, Y * .05f), au = ss(.10f, .22f, up) * ss(.40f, .27f, up) * ss(.46f, .60f, cur) * ray * ss(-20, 20, X); s[0] += au * .03f; s[1] += au * .30f; s[2] += au * .24f; }
  else if (NOON) { float a = ss(.0f, .34f, up), z[3] = {.42f, .66f, .92f}, h[3] = {1.30f, 1.10f, .74f}; EACH(m) s[m] = L(h[m], z[m], a); float r = sqrtf((X + 4) * (X + 4) + (Y - 19) * (Y - 19)), disc = ss(2.3f, 2.1f, r), hal = expf(-r * .20f), ring = expf(-powf((r - 8.5f) * 1.5f, 2)) * .22f + expf(-powf((r - 14.5f) * 1.2f, 2)) * .10f; s[0] += disc * 4 + hal * 1.3f + ring * 1.0f + hi * .22f; s[1] += disc * 3.6f + hal * 1.05f + ring * .82f + hi * .2f; s[2] += disc * 2.6f + hal * .6f + ring * .42f + hi * .16f; }
  else { float a = ss(.0f, .36f, up), z[3] = {.09f, .29f, .80f}, m0[3] = {.36f, .66f, 1.0f}, h[3] = {1.02f, .95f, .82f}; EACH(m) { float lo = L(h[m], m0[m], ss(0, .13f, up)); s[m] = L(lo, z[m], a); } s[0] += hi * .42f + glow * .40f; s[1] += hi * .42f + glow * .28f; s[2] += hi * .36f + glow * .08f; }
}
static void see(const float *d, float X, float Y, float px, float *s) {
  static __thread unsigned st = 1; sky(d, X, Y, s); float hz[3], lf = ss(45, -45, X); EACH(m) hz[m] = L(HZ[m], HB[m], lf);
  float hit = 1e9f; for (float t = 24, p = 24; t < 2800; p = t, t += .5f + t * .0045f) { float y = 2.3f + d[1] * t; if (y > 150) break; if (y < land(d[0] * t, d[2] * t, 5, 0)) { float a = p, b = t; for (int k = 0; k < 9; k++) { float m = (a + b) / 2; if (2.3f + d[1] * m < land(d[0] * m, d[2] * m, 7, 0)) b = m; else a = m; } hit = b; break; } }
  if (hit < 1e8f) {
    float x = d[0] * hit, z = d[2] * hit, y = 2.3f + d[1] * hit, w, e = .25f + hit * .0016f; land(x, z, 7, &w); float hx = land(x + e, z, 7, 0) - land(x - e, z, 7, 0), hh = land(x, z + e, 7, 0) - land(x, z - e, 7, 0), l = sqrtf(hx * hx + hh * hh + 4 * e * e), n[3] = {-hx / l, 2 * e / l, -hh / l};
    float sh = 1; for (float t = 2; t < 170; t *= 1.4f) { float k = (y + SUN[1] * t + .5f - land(x + SUN[0] * t, z + SUN[2] * t, 5, 0)) / t * 12; if (z + SUN[2] * t > -22) break; if (k < sh) sh = k; } sh = cl(sh); if (SPRING) sh *= L(.25f, 1, ss(.40f, .52f, fbm(x * .0055f + 3, 3.3f, z * .0055f, 3)));
    float tree = ss(1.5f, 4, w), dif = cl(dot(n, SUN)), up = .5f + .5f * n[1], wave = fbm(x * .05f + 4 * fbm(x * .02f, 1, z * .02f, 2), 7.7f, z * .11f, 4), streak = tree < .5f ? stems(x, z, hit, d, n, px * hit, NOON ? .55f : FROST ? 0 : .15f) : .5f, tint = fbm(x * .016f, 5.5f, z * .016f, 4), v = .45f + .75f * nz(x * .9f, y * .9f, z * .9f) + .5f * ss(.46f, .56f, nz(x * 2.3f, y * 2.9f, z * 2.3f)) * ss(.2f, .9f, n[1] + .3f), g[3];
    float field = nz(floorf(x / 90 + .3f * sinf(z * .01f)) * 3.7f + .5f, 2.5f, floorf(z / 130) * 5.1f + .5f), wind = ss(.5f, .8f, wave);
    if (FROST) { float bare = ss(.50f, .66f, tint + .16f * (streak - .5f)) * .75f; float a[3] = {.80f, .86f, 1.0f}, b[3] = {.36f, .30f, .26f}; EACH(m) g[m] = L(a[m], b[m], bare) * (.80f + .3f * streak + .12f * wind); float tr[3] = {.42f, .42f, .52f}; EACH(m) g[m] = L(g[m], tr[m] * v, tree); }
    else if (NOON) { float a[3] = {.92f, .62f, .17f}, b[3] = {.74f, .60f, .27f}; EACH(m) g[m] = L(a[m], b[m], ss(.4f, .6f, field)) * (.66f + .5f * streak + .22f * wind); float tr[3] = {.30f, .26f, .08f}; EACH(m) g[m] = L(g[m], tr[m] * v, tree); }
    else { float a[3] = {.24f, .46f, .075f}, b[3] = {.38f, .50f, .10f}; EACH(m) g[m] = L(a[m], b[m], ss(.40f, .62f, tint)) * (.62f + .62f * streak + .2f * wind); float ye[3] = {.86f, .66f, .07f}; if (field > .64f && hit > 110) EACH(m) g[m] = L(g[m], ye[m] * (.75f + .4f * streak), .8f); float pop = ss(.60f, .70f, fbm(x * .035f + 30, 2.5f, z * .035f, 3)) * ss(.52f, .60f, nz(x * L(2.4f, .6f, ss(25, 200, hit)), 1.5f, z * .9f)); float re[3] = {.85f, .07f, .045f}; EACH(m) g[m] = L(g[m], re[m], pop * .85f); float tr[3] = {.085f, .20f, .045f}; EACH(m) g[m] = L(g[m], tr[m] * v, tree); }
    if (tree < .5f) dif = dif * .6f + .30f * (NOON ? 1.2f : 1);
    float sc[3] = {FROST ? 1.35f : NOON ? 1.75f : 1.9f, FROST ? .92f : NOON ? 1.55f : 1.62f, FROST ? .66f : NOON ? 1.15f : 1.06f}, am[3] = {FROST ? .34f : NOON ? .42f : .20f, FROST ? .42f : NOON ? .42f : .28f, FROST ? .66f : NOON ? .40f : .42f}; EACH(m) s[m] = g[m] * (dif * sh * sc[m] + up * am[m]);
    float rv = river(x, z); if (rv < 0 && -z > 40) { float r[3] = {d[0], -d[1] + .03f * (nz(x * .5f, 1, z * 2.4f) - .5f), d[2]}, q[3]; sky(r, X, 4 - Y * .5f, q); float ed = ss(0, -2.2f, rv); if (FROST) EACH(m) q[m] = q[m] * .55f + .30f * (m == 2 ? 1.2f : 1); EACH(m) s[m] = L(s[m], q[m] * (SPRING ? .82f : .9f), ed); }
    float a = expf(-hit * (FROST ? .00125f : NOON ? .00115f : .00078f)); EACH(m) s[m] = s[m] * a + hz[m] * (1 - a);
  }
  if (!FROST || 1) { float tr = 1, col[3] = {0, 0, 0}, t = 60; st = st * 1664525u + 1013904223u + (unsigned)(X * 1000); float jit = (st >> 8 & 0xffff) / 65536.f; if (d[1] > .02f) for (int n = 0; n < 200 && tr > .015f; n++) {
      float dt = 1.2f + t * .0095f, tt = t + dt * jit; t += dt; if (tt > hit || tt > 1010) break; float x = d[0] * tt, y = 2.3f + d[1] * tt, z = d[2] * tt; if (y > 310) break; if (y < BASE - 8) continue; float D = cloud(x, y, z, 6); if (D <= 0) continue;
      float od = 0; for (int m = 1; m <= 5; m++) { float u = m * m * 2.4f; od += cloud(x + SUN[0] * u, y + SUN[1] * u, z + SUN[2] * u, m < 4 ? 4 : 2) * (2 * m - 1) * 2.4f; }
      float li = expf(-od * .11f) * .70f + expf(-od * .024f) * .26f, u = ss(BASE - 5, BASE + 70, y), cc[3]; if (FROST) { cc[0] = li * 1.25f + .30f + .06f * u; cc[1] = li * .74f + .27f + .08f * u; cc[2] = li * .58f + .40f + .12f * u; } else if (NOON) { cc[0] = li * 1.2f + .62f; cc[1] = li * 1.1f + .54f; cc[2] = li * .8f + .44f; } else { cc[0] = li * 1.75f + .26f + .12f * u; cc[1] = li * 1.58f + .34f + .14f * u; cc[2] = li * 1.32f + .50f + .14f * u; }
      float A = 1 - expf(-D * dt * .16f), far = expf(-tt * .0009f); EACH(m) col[m] += tr * A * (cc[m] * far + hz[m] * .92f * (1 - far)); tr *= 1 - A; }
    EACH(m) s[m] = s[m] * tr + col[m]; }
  if (hit > 900) { float o[3], c = oak(X, Y, o); if (c > 0) { float a = FROST ? .56f : NOON ? .56f : .74f, veil = ss(.52f, .74f, fbm(X * .10f + 3, Y * .30f, 6.6f, 4)) * .75f; a *= L(.55f, 1, ss(1, 12, Y - OY)) * (1 - veil); float air[3]; EACH(m) air[m] = L(hz[m] * .85f, s[m], .5f); EACH(m) s[m] = L(s[m], o[m] * a + air[m] * (1 - a), c); } }
  static const float M[8][2] = {{-66, -190}, {-128, -330}, {-176, -500}, {-212, -700}, {-236, -940}, {110, -300}, {186, -470}, {300, -720}};
  for (int m = 7; m >= 0; m--) { float t = -M[m][1] / -d[2]; if (t > hit) continue; float x = d[0] * t - M[m][0], y = 2.3f + d[1] * t - land(M[m][0], M[m][1], 5, 0), lean = m == 1 ? .16f : m == 6 ? -.12f : 0, c = mast(x - y * lean, y, t * px * .8f), a = expf(-t * .0016f); float k[3] = {.13f, .12f, .15f}; EACH(q) s[q] = L(s[q], k[q] * a + hz[q] * (1 - a) * .8f, c); }
}
static void setup(void) {
  const char *q = getenv("SEASON"); SEASON = q && !strcmp(q, "noon") ? 1 : q && !strcmp(q, "spring") ? 2 : 0;
  static const float SU[3][3] = {{-.72f, .20f, -.10f}, {-.16f, .95f, .30f}, {-.62f, .52f, .46f}}, A[3][3] = {{.62f, .56f, .74f}, {1.18f, 1.0f, .70f}, {.70f, .82f, .92f}}, C[3][3] = {{1.18f, .74f, .62f}, {1.24f, 1.04f, .68f}, {1.06f, .96f, .78f}}; EACH(m) { SUN[m] = SU[SEASON][m]; HZ[m] = A[SEASON][m]; HB[m] = C[SEASON][m]; } unit(SUN);
  srand(23); branch(0, 6.2f, 1.57f, 3.3f, .92f, 0); branch(-.5f, 5.4f, 2.45f, 4.4f, .78f, 0); branch(.5f, 5.6f, .70f, 4.4f, .78f, 0); branch(-.6f, 4.7f, 2.95f, 5.2f, .62f, 0); branch(.6f, 4.9f, .20f, 5.2f, .62f, 0);
  srand(5); if (SPRING) { heap(-210, -560, 96, 70, 110); heap(-300, -600, 70, 30, 50); heap(60, -860, 130, 60, 110); heap(400, -640, 90, 64, 70); heap(330, -680, 60, 24, 40); heap(-400, -800, 100, 70, 50); heap(-60, -920, 90, 40, 34); heap(20, -380, 40, 26, 26); heap(-110, -300, 34, 20, 20); heap(210, -360, 44, 26, 26); }
  else if (NOON) { heap(-330, -820, 90, 44, 36); heap(330, -860, 100, 46, 40); heap(180, -900, 60, 24, 20); }
  else { heap(-300, -700, 130, 26, 60); heap(60, -800, 150, 22, 60); heap(340, -660, 120, 26, 50); heap(-60, -480, 70, 12, 30); heap(200, -420, 60, 12, 26); }
  sdf = malloc(sizeof(float) * GX * GY * GZ); pthread_t t[4]; for (long k = 0; k < 4; k++) pthread_create(t + k, 0, grid, (void *)k); for (int k = 0; k < 4; k++) pthread_join(t[k], 0);
}
