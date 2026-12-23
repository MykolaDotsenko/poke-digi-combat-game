/* The Heart of the Rift: islands torn out of every land drift around a Core that has never cooled. */
#define WIDE 2.f
#include "far.h"
static const float CORE[3] = {-46, 74, -300};
typedef struct { float x, y, z, r, h, k; } Isle; static Isle I[40]; static int NI;
static void add(float x, float y, float z, float r, float h) { I[NI] = (Isle){x, y, z, r, h, NI * 7.7f}; NI++; }
static void setup(void) {
  add(86, 22, -190, 30, 40); add(-104, 8, -210, 26, 34); add(150, 78, -330, 34, 46); add(-190, 92, -400, 40, 60); add(20, 6, -330, 24, 30); add(-46, -16, -160, 18, 24); add(52, -20, -140, 13, 18);
  add(210, 14, -420, 52, 70); add(-150, 150, -470, 30, 44); add(80, 150, -460, 26, 40); add(-260, 20, -500, 60, 70); add(40, 110, -560, 30, 40); add(-66, 38, -400, 12, 16); add(8, 52, -250, 6, 9); add(-88, 58, -260, 6, 9); add(30, 92, -300, 7, 10); add(-10, 120, -330, 8, 12); add(-110, 104, -320, 7, 10); add(120, 50, -250, 7, 10); add(-60, 20, -240, 5, 8);
  add(-250, 60, -300, 32, 46); add(-330, 130, -420, 38, 56); add(290, 90, -360, 36, 54); add(250, 10, -240, 26, 36); add(-200, -10, -190, 22, 30); add(330, 170, -520, 34, 50); add(130, 190, -440, 14, 22); add(-230, 210, -520, 22, 34); add(170, 40, -210, 9, 13); add(-150, 50, -230, 9, 13);
}
static float isle(const Isle *s, float x, float y, float z, int o, float *top) {
  float u = x - s->x, v = y - s->y, w = z - s->z, r = sqrtf(u * u + w * w), a = atan2f(w, u), f = 2.6f / s->r, lob = 1 + .5f * (fbm(cosf(a) * 1.4f + s->k, 1, sinf(a) * 1.4f, 3) - .5f), dn = cl(-v / s->h), R = s->r * lob * powf(1 - dn, .62f + .25f * nz(a * 2, s->k, 1));
  float n = fbm(u * f + s->k, v * f * .45f, w * f, o) - .5f, side = (r - R) + n * s->r * .62f * (.35f + dn), hill = s->r * .09f * (fbm(u * f * .8f, s->k, w * f * .8f, 3) - .5f) * 2; *top = v - hill; return fmaxf(side * .6f, fmaxf(v - hill, -v - s->h) * .9f);
}
static float scene(float x, float y, float z, int o, int *id, float *top) {
  float d = 1e9f; for (int i = 0; i < NI; i++) { Isle *s = I + i; float u = x - s->x, v = y - s->y + s->h * .4f, w = z - s->z, q = sqrtf(u * u + v * v + w * w) - s->r * 1.5f - s->h * .5f; if (q > d) continue; if (q > 6) { d = fminf(d, q); continue; } float t, e = isle(s, x, y, z, o, &t); if (e < d) d = e, *id = i, *top = t; } return d;
}
static void nebula(const float *d, float X, float Y, float *s) {
  float cx = X + 10.8f, cy = Y - 18.8f, r = sqrtf(cx * cx + cy * cy * 1.1f), a = atan2f(cy, cx), sw = a + 9 / (r + 5), u = cosf(sw) * r * .06f, v = sinf(sw) * r * .06f, w = fbm(u * 1.4f + 9, 2, v * 1.4f, 4) - .5f, n = fbm(u + w * .9f, 4, v + w * 1.2f, 7), m = fbm(u * 2.2f - w, 8, v * 2.2f + w, 6), g = expf(-r * .055f); (void)d;
  s[0] = .030f; s[1] = .018f; s[2] = .085f; float A = ss(.36f, .92f, n), B = ss(.42f, .90f, m); s[0] += A * (.13f + g * .55f) + B * g * .10f; s[1] += A * (.045f + g * .16f) + B * (.055f + g * .75f); s[2] += A * (.30f + g * .55f) + B * (.10f + g * .70f); { float k = ss(.56f, .36f, n); EACH(q) s[q] *= 1 - .45f * k; }
  for (int l = 0; l < 2; l++) { float f = l ? 3.4f : 6.8f, q = floorf(X * f), p = floorf(Y * f), h = hash(q + l * 31, p); if (h > .968f) { float x = X * f - q - .3f - .4f * hash(q, p + 9), y = Y * f - p - .3f - .4f * hash(p, q); float b = expf(-(x * x + y * y) * (l ? 260 : 150)) * (h - .968f) * 80; s[0] += b * .85f; s[1] += b * .95f; s[2] += b * 1.1f; } }
  /* the tear itself: a seam of white light through the Core */
  float e = fbm(Y * .13f, 3, 5, 4) - .5f, f = fbm(Y * .7f, 6, 5, 3) - .5f, x = fabsf(cx - e * 4.5f * ss(1, 12, fabsf(cy)) - f * .8f), wd = .34f * expf(-fabsf(cy) * .045f) + .05f, b = expf(-x / wd) * 2.4f + expf(-x * .55f) * .30f * expf(-fabsf(cy) * .03f); s[0] += b * .55f; s[1] += b * .95f; s[2] += b * 1.05f;
}
static float step_(float x) { return x > .5f; }
static float seg(float px, float py, float ax, float ay, float bx, float by) { float ux = bx - ax, uy = by - ay, t = cl(((px - ax) * ux + (py - ay) * uy) / (ux * ux + uy * uy)), x = px - ax - ux * t, y = py - ay - uy * t; return sqrtf(x * x + y * y); }
/* broken rings that once held the Core, each on its own axis; in front = 1 draws the near halves */
static void rings(float X, float Y, int near, float px, float *s) {
  static const float R[4][5] = {{6.4f, .44f, .30f, .55f, 1}, {9.2f, .50f, -.62f, .34f, 2}, {13.4f, .66f, .18f, .20f, 3}, {18.5f, .46f, -.25f, .46f, 4}};
  for (int i = 3; i >= 0; i--) { float c = cosf(R[i][2]), q = sinf(R[i][2]), x = X + 10.8f, y = Y - 18.8f, u = x * c + y * q, v = (-x * q + y * c) / R[i][3], r = sqrtf(u * u + v * v), a = atan2f(v, u); if ((v < 0) != near) continue;
    float gap = nz(a * 1.6f + 40, R[i][4] * 9, 2); if (gap > .66f) continue; float sq = sqrtf(u * u + v * v * R[i][3] * R[i][3]) / r, w = R[i][1], k = (r - R[i][0]) * sq, e = 110.f * WIDE / W * .7f, cv = ss(w + e, w - e, fabsf(k)) * ss(.66f, .64f, gap); (void)px; if (cv <= 0) continue;
    float t = k / w, sg = a * R[i][0] * 1.6f, cell = sg - floorf(sg), run = ss(.10f, .05f, fabsf(t)) + ss(.42f, .36f, fabsf(cell - .5f)) * ss(.5f, .42f, fabsf(t)) * step_(hash(floorf(sg), R[i][4])), edge = ss(.72f, .95f, fabsf(t)), in = t < 0 ? 1 : .35f; float m[3] = {.11f + edge * .42f * in, .09f + edge * .40f * in, .13f + edge * .42f * in}; m[0] += run * .25f; m[1] += run * 1.25f; m[2] += run * 1.05f; EACH(z) s[z] = L(s[z], m[z] * (near ? .8f : 1.15f), cv); }
}
static void see(const float *d, float X, float Y, float px, float *s) {
  nebula(d, X, Y, s); rings(X, Y, 0, px, s); float cx = X + 10.8f, cy = Y - 18.8f, r = sqrtf(cx * cx + cy * cy);
  { /* the Core: a cracked shell around a small sun */ float R = 3.9f; if (r < R) { float z = sqrtf(R * R - r * r) / R, x = cx / R, y = cy / R, n = fabsf(fbm(x * 1.9f + 5, y * 1.9f, z * 1.9f, 5) - .5f), k = ss(.075f, .0f, n), f = powf(1 - z, 2.2f), p = ss(.35f, .7f, fbm(x * 3, y * 3, z * 3 + 7, 4)); s[0] = .16f + p * .16f + k * 1.9f + f * 1.0f; s[1] = .44f + p * .45f + k * 2.3f + f * 1.7f; s[2] = .46f + p * .40f + k * 2.2f + f * 1.6f; } float g = expf(-fmaxf(r - R, 0) * .42f) * .85f + expf(-r * .13f) * .28f; s[0] += g * .42f; s[1] += g * .95f; s[2] += g * .90f; }
  rings(X, Y, 1, px, s);
  float t = 70, top = 0; int id = -1, hit = 0; for (int i = 0; i < 260 && t < 760; i++) { float q = scene(d[0] * t, 2 + d[1] * t, d[2] * t, 4, &id, &top); if (q < t * px * .6f) { hit = 1; break; } t += fmaxf(q * .7f, t * px * .4f); }
  if (hit) {
    float x = d[0] * t, y = 2 + d[1] * t, z = d[2] * t, e = t * px * 1.1f, tp; int k; scene(x, y, z, 6, &id, &top); float n[3] = {scene(x + e, y, z, 7, &k, &tp) - scene(x - e, y, z, 7, &k, &tp), scene(x, y + e, z, 7, &k, &tp) - scene(x, y - e, z, 7, &k, &tp), scene(x, y, z + e, 7, &k, &tp) - scene(x, y, z - e, 7, &k, &tp)}; unit(n);
    float l[3] = {CORE[0] - x, CORE[1] - y, CORE[2] - z}, D = sqrtf(dot(l, l)); unit(l); float sh = 1; for (float q = 3; q < 60; q *= 1.5f) sh = fminf(sh, scene(x + l[0] * q, y + l[1] * q, z + l[2] * q, 4, &k, &tp) / q * 5); sh = cl(sh); float df = cl(dot(n, l) * .8f + .2f) * sh * (.35f + 1.9f * expf(-D * .008f)), rim = powf(1 - cl(-dot(n, d)), 3), gr = ss(-I[id].r * .10f, -.0f, top) * ss(.25f, .6f, n[1]), st = .6f + .8f * fbm(x * .12f, y * .4f, z * .12f, 4), vein = ss(.022f, .0f, fabsf(fbm(x * .09f, y * .07f, z * .09f, 4) - .5f)) * ss(0, -I[id].h * .25f, top);
    float al[3] = {L(.13f * st, .16f, gr), L(.10f * st, .34f, gr), L(.17f * st, .30f, gr)}; s[0] = al[0] * (df * 1.9f + .22f + .20f * n[0]) + rim * .055f; s[1] = al[1] * (df * 3.2f + .12f) + rim * .05f; s[2] = al[2] * (df * 3.0f + .42f + .22f * n[0]) + rim * .14f; s[0] += vein * .08f; s[1] += vein * .75f; s[2] += vein * .62f;
    float f = expf(-(t - 100) * .0019f), hz[3] = {.13f, .07f, .24f}; if (f > 1) f = 1; EACH(m) s[m] = s[m] * f + hz[m] * (1 - f);
  } else t = 760;
  /* threads of light run from the islands into the Core, and splinters swim along them */
  for (int i = 0; i < 9; i++) { float q = -70.4f / I[i].z, ax = I[i].x * q, ay = 2 + (I[i].y - 2) * q, bx = -10.8f, by = 18.8f, mx = (ax + bx) / 2 + (hash(i, 3) - .5f) * 9, my = (ay + by) / 2 - 3 - 3 * hash(i, 5), m = 1e9f, at = 0; if (fabsf(I[i].z) - 40 > t) continue; float lx = ax, ly = ay; for (int k = 1; k <= 14; k++) { float w = k / 14.f, nx = (1 - w) * (1 - w) * ax + 2 * w * (1 - w) * mx + w * w * bx, ny = (1 - w) * (1 - w) * ay + 2 * w * (1 - w) * my + w * w * by, g = seg(X, Y, lx, ly, nx, ny); if (g < m) m = g, at = w; lx = nx; ly = ny; } float b = (expf(-m * 16) * .55f + expf(-m * 2.2f) * .07f) * (.35f + .65f * at) * ss(.2f, .5f, nz(at * 26, i * 5.1f, 3)); s[0] += b * .35f; s[1] += b * 1.0f; s[2] += b * .92f; }
  /* a slow whirlpool of cloud far below */
  if (d[1] < 0) { float q = -92 / d[1]; if (q < t) { float x = d[0] * q - CORE[0] * .8f, z = d[2] * q + 380, R = sqrtf(x * x + z * z), a = atan2f(z, x) + 260 / (R + 90), u = cosf(a) * R * .011f, v = sinf(a) * R * .011f, w = fbm(u * 2, 3, v * 2, 3) - .5f, n = fbm(u + w * .6f, 1, v + w * .6f, 6), m = fbm(u + w * .6f - .06f * cosf(a), 1, v + w * .6f - .06f * sinf(a), 6), den = ss(.36f, .62f, n), li = cl((n - m) * 6 + .4f), g = expf(-R * .0045f), f = expf(-q * .0011f); float c[3] = {.07f + li * (.16f + g * .30f), .035f + li * (.07f + g * .75f), .17f + li * (.26f + g * .70f)}; EACH(k) s[k] = L(s[k], L(.10f + .08f * k, c[k], f), den * .9f * ss(0, -.05f, d[1])); } }
}
