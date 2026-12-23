/* The Ember Terraces at night: basalt columns stepping down to a lake of lava, and the mountain that feeds it. */
#define WIDE 1.9f
#include "far.h"
#define LAKE -11.f
#define CELL 2.7f
static const float PEAK[3] = {-150, 0, -720};
static void setup(void) {}
/* nearest column of a hexagonal field: centre in c */
static void hexa(float x, float z, float *c) {
  float a = CELL * 1.7320508f, b = CELL * 3; float x1 = roundf(x / a) * a, z1 = roundf(z / b) * b, x2 = (roundf(x / a - .5f) + .5f) * a, z2 = (roundf(z / b - .5f) + .5f) * b;
  float p = (x - x1) * (x - x1) + (z - z1) * (z - z1), q = (x - x2) * (x - x2) + (z - z2) * (z - z2); if (p < q) c[0] = x1, c[1] = z1; else c[0] = x2, c[1] = z2;
}
/* height of the stepped banks; *run = how much lava pours over this column */
static float bank(float cx, float cz, float *run) {
  float d = -cz, e = fbm(cx * .011f + 3, 1.5f, cz * .011f, 3) - .5f, side = fabsf(cx + 6) - (34 + d * .20f) - e * 90, h = side * .62f; *run = 0;
  if (h > 0) h *= ss(560, 330, d) * ss(60, 130, d); if (h < -9 || d < 74) return -40;
  if (h > 62) h = 62 + (h - 62) * .25f; float st = 7.5f, k = floorf(h / st), r = hash(cx * .37f, cz * .71f); h = k * st + r * 2.6f + (r > .95f ? 3.5f : 0) - 6;
  float v = fabsf(cx - (-92 + 13 * sinf(cz * .045f))), w = fabsf(cx - (118 + 15 * sinf(cz * .03f + 2))); if (v < 6 || w < 7) { *run = 1; h = k * st - 5.5f; } return h;
}
static float mountain(float x, float z, int o) {
  float u = x - PEAK[0], v = z - PEAK[2], r = sqrtf(u * u + v * v), a = atan2f(v, u), rib = fbm(a * 3.2f + 20, r * .004f, 3, o < 5 ? o : 5) - .5f, k = 1 - r / 520; float h = k > 0 ? 330 * powf(k, 2.15f) : 0;
  h += rib * 60 * ss(20, 170, r) * ss(560, 200, r) + (fbm(x * .02f, 7.5f, z * .02f, o) - .5f) * 26 * ss(20, 90, r); float rim = 246 + 14 * (fbm(a * 2 + 5, 3, 1, 3) - .5f); if (h > rim) h = rim - (h - rim) * .5f;
  float far = 1 - fabsf(2 * fbm(x * .0036f + 7, 3.5f, z * .0036f, o) - 1); float ridge = (far * far * 260 - 105) * expf(-powf((z + 860) / 190, 2)); float low = -44 + 60 * fbm(x * .006f + 1, 9.5f, z * .006f, o) * ss(330, 620, -z);
  return fmaxf(fmaxf(h - 24, ridge), low);
}
/* rivers of fire on the mountain */
static float river(float x, float z) {
  float u = x - PEAK[0], v = z - PEAK[2], r = sqrtf(u * u + v * v), a = atan2f(v, u), s = 0; static const float A[6] = {1.30f, 1.72f, .72f, 2.35f, 1.02f, .25f}, E[6] = {430, 250, 330, 210, 170, 260};
  for (int i = 0; i < 6; i++) { float b = A[i] + .34f * (fbm(r * .011f, i * 7.3f, 2, 4) - .5f) * ss(30, 160, r) * 2, w = (3.4f + 5 * nz(r * .03f, i, 4)) * L(1, .5f, r / E[i]), g = fabsf(a - b) * r / w; s = fmaxf(s, ss(1.25f, .35f, g) * ss(E[i], E[i] * .55f, r)); }
  return s;
}
static void heat(float k, float *s) { s[0] = 2.5f * k; s[1] = (.42f + .75f * k * k) * k; s[2] = (.03f + .26f * k * k * k) * k; }
static void sky(const float *d, float X, float Y, float *s) {
  float h = cl(d[1] * 2.6f), g = expf(-powf((X + 15) / 34, 2)); s[0] = L(.34f, .016f, powf(h, .55f)) + .20f * g * (1 - h) * (1 - h); s[1] = L(.085f, .014f, powf(h, .5f)) + .045f * g * (1 - h) * (1 - h); s[2] = L(.06f, .036f, powf(h, .5f));
  { float q = floorf(X * 5.5f), r = floorf(Y * 5.5f), p = hash(q, r); if (p > .972f) { float u = X * 5.5f - q - .3f - .4f * hash(q, r + 9), v = Y * 5.5f - r - .3f - .4f * hash(r, q); float b = expf(-(u * u + v * v) * 190) * (p - .972f) * 60 * ss(.16f, .32f, d[1]); s[0] += b; s[1] += b * .93f; s[2] += b * .9f; } }
  /* torn ash clouds, lit from below by the lake */
  float u = X * .035f, v = Y * .10f, wx = fbm(u * 2, v * 2, 5, 3) - .5f, n = fbm(u + wx * .7f, v, 1.7f, 6), m = fbm(u + wx * .7f, v - .045f, 1.7f, 6), den = ss(.47f, .68f, n) * ss(.05f, .16f, d[1]), lit = cl((n - m) * 9 + .35f);
  float c[3] = {.055f + lit * .34f * (1 - h * .7f), .030f + lit * .085f * (1 - h * .7f), .042f + lit * .055f}; EACH(k) s[k] = L(s[k], c[k], den * .85f);
}
/* the column of smoke over the crater */
static float smoke(float x, float y, int o) {
  float t = (y - 21.2f) / 12, bend = 2.6f * t * t + (fbm(y * .1f, 3, 8, 3) - .5f) * 3 * cl(t); if (t < -.1f) return 0; float w = 1.7f + 3.0f * powf(cl(t + .1f), .8f) + 2.4f * cl(t - .5f), k = (x + 15 - bend) / w; return 1.12f - k * k - 1.35f * puff(x * .16f + 3, y * .16f - 2, 4.4f, o) * (.7f + .5f * cl(t));
}
static void shade(float x, float y, float z, float hit, const float *n, const float *al, float glow, float *s) {
  static const float MOON[3] = {.52f, .66f, .54f}; float up = expf(-(y - LAKE) * .042f), dm = dot(n, MOON); if (dm < 0) dm = 0; float to[3] = {PEAK[0] - x, 230 - y, PEAK[2] - z}; unit(to); float dc = dot(n, to); if (dc < 0) dc = 0; float lk = .55f - .45f * n[1] + .25f * n[2];
  s[0] = al[0] * (dm * .55f + dc * .42f + up * lk * 3.8f + .03f) + glow; s[1] = al[1] * (dm * .74f + dc * .12f + up * lk * .72f + .06f); s[2] = al[2] * (dm * 1.25f + dc * .05f + up * lk * .12f + .10f);
  float f = expf(-hit * .00062f) * (1 - .38f * expf(-(y - LAKE) * .045f) * ss(120, 620, hit)); static const float hz[3] = {.21f, .052f, .042f}; EACH(m) s[m] = s[m] * f + hz[m] * (1 - f);
}
static void see(const float *d, float X, float Y, float px, float *s) {
  sky(d, X, Y, s); float k = smoke(X, Y, 6); if (k > 0) { float a = cl(k * 3.2f), l = cl((k - smoke(X + .5f, Y + .5f, 5)) * 1.5f + .3f), b = cl((k - smoke(X, Y - .7f, 5)) * 1.3f + .25f), low = expf(-(Y - 21) * .22f); float c[3] = {.030f + l * .075f + b * low * 1.1f, .028f + l * .075f + b * low * .25f, .044f + l * .10f + b * low * .05f}; EACH(m) s[m] = L(s[m], c[m], a); }
  { float u = (X + 15), v = Y - 20.6f, g = expf(-(u * u * .03f + v * v * .07f)); s[0] += g * .85f; s[1] += g * .20f; s[2] += g * .04f; }
  float hit = 1e9f, lake = d[1] < 0 ? (LAKE - 2) / d[1] : 1e9f; int kind = 0; float c[2] = {0, 0}, pc[2], run = 0, hh = 0;
  for (float t = 44, p = 44; t < 560; p = t) { t += .35f + t * .0032f; float y = 2 + d[1] * t; if (y > 80) break; float r; hexa(d[0] * t, d[2] * t, c); if (y < bank(c[0], c[1], &r)) { float a = p, b = t; for (int i = 0; i < 10; i++) { float m = (a + b) / 2; hexa(d[0] * m, d[2] * m, c); if (2 + d[1] * m < bank(c[0], c[1], &r)) b = m; else a = m; } hit = b; hexa(d[0] * b, d[2] * b, c); hh = bank(c[0], c[1], &run); hexa(d[0] * a, d[2] * a, pc); kind = 1; break; } }
  if (!kind) for (float t = 320, p = 320; t < 1300; p = t, t += .8f + t * .003f) { float y = 2 + d[1] * t; if (y > 320) break; if (y < mountain(d[0] * t, d[2] * t, 5)) { float a = p, b = t; for (int i = 0; i < 9; i++) { float m = (a + b) / 2; if (2 + d[1] * m < mountain(d[0] * m, d[2] * m, 8)) b = m; else a = m; } hit = b; kind = 2; break; } }
  if (lake < hit) {
    float x = d[0] * lake, z = d[2] * lake, q = 7.5f, gx = floorf(x / q), gz = floorf(z / q), d1 = 9, d2 = 9, id = 0, wx = x / q + (fbm(x * .11f, 2, z * .11f, 3) - .5f) * 1.3f, wz = z / q + (fbm(x * .11f, 8, z * .11f, 3) - .5f) * 1.3f; gx = floorf(wx); gz = floorf(wz);
    for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { float a = gx + i, b = gz + j, u = a + hash(a, b) - wx, v = b + hash(b + 40, a) - wz, r = sqrtf(u * u + v * v); if (r < d1) d2 = d1, d1 = r, id = hash(a + 3, b + 5); else if (r < d2) d2 = r; }
    float open = fbm(x * .02f + 4, 6, z * .02f, 3), cr = d2 - d1, wide = L(.05f, .30f, ss(.42f, .62f, open)) + lake * px * .12f, k2 = ss(wide, wide * .2f, cr), hot = k2 * L(.62f, 1.12f, nz(x * .2f, 4, z * .2f)) + ss(.6f, .74f, open) * .6f, plate = .35f + .5f * id, fr = powf(1 - cl(-d[1] * 3.5f), 3);
    float e[3]; heat(cl(hot * 1.05f), e); float crust = fbm(x * .5f, 3, z * .5f, 4); s[0] = e[0] + .034f * plate + crust * .05f + fr * .26f; s[1] = e[1] + .022f * plate + crust * .02f + fr * .07f; s[2] = e[2] + .024f * plate + crust * .02f + fr * .05f;
    float f = expf(-lake * .0016f); static const float hz[3] = {.62f, .165f, .06f}; EACH(m) s[m] = s[m] * f + hz[m] * (1 - f);
  } else if (kind == 1) {
    float x = d[0] * hit, z = d[2] * hit, y = 2 + d[1] * hit, n[3] = {0, 1, 0}, e = 0; int top = y > hh - .22f - hit * px * .8f && d[1] < 0;
    float u = x - c[0], v = z - c[1], m1 = 0; for (int i = 0; i < 6; i++) { float a = i * 1.0471976f, q = u * cosf(a) + v * sinf(a); if (q > m1) { m1 = q; if (!top) n[0] = cosf(a), n[1] = 0, n[2] = sinf(a); } }
    float gr = fbm(x * .7f, y * .10f, z * .7f, 4), id = hash(c[0], c[1] + 3), edge = m1 / (CELL * 1.5f); float ring = top ? 1 : .72f + .5f * ss(.28f, .6f, nz(id * 50, y * .33f, 2)); float al = (.036f + .062f * gr + .028f * id) * ring; if (top) al *= .75f + .7f * ss(.82f, .97f, edge);
    { float w = nz(x * 1.3f, y * 1.3f, z * 1.3f) - .5f; n[0] += w * .35f; n[1] += (gr - .5f) * .5f; n[2] += w * .3f; unit(n); } float A[3] = {al, al * .93f, al * 1.05f}; shade(x, y, z, hit, n, A, 0, s);
    /* fire falls over the marked columns and lights its neighbours */
    if (run > 0) { float k = top ? .8f : .62f + .5f * fbm(x * 1.1f, y * .07f, z * 1.1f, 4) - .3f * ss(.35f, .7f, nz(x * 2.2f, y * .05f, 7)), q[3]; heat(cl(k + .12f), q); e = expf(-hit * .0009f); EACH(m) s[m] = L(s[m], q[m], e); }
    else { float v1 = fabsf(x - (-92 + 13 * sinf(z * .045f))), w1 = fabsf(x - (118 + 15 * sinf(z * .03f + 2))), g = expf(-fminf(v1, w1) * .11f) * (top ? .5f : 1) * expf(-hit * .001f); s[0] += g * .62f * al * 9; s[1] += g * .13f * al * 9; s[2] += g * .02f * al * 9; }
  } else if (kind == 2) {
    float x = d[0] * hit, z = d[2] * hit, y = 2 + d[1] * hit, e = .4f + hit * .0012f, hx = mountain(x + e, z, 9) - mountain(x - e, z, 9), hz2 = mountain(x, z + e, 9) - mountain(x, z - e, 9), n[3] = {-hx, 2 * e, -hz2}; unit(n);
    float al = .085f + .06f * fbm(x * .05f, y * .05f, z * .05f, 4), A[3] = {al, al * .9f, al}; shade(x, y, z, hit, n, A, 0, s); float r = river(x, z), q[3], g = 0; heat(cl(r * (.7f + .5f * nz(x * .1f, y * .1f, z * .1f))), q); float f = expf(-hit * .00035f); EACH(m) s[m] += q[m] * f * r;
    for (int i = 0; i < 4; i++) { float a = i * 1.5708f + .4f; g += river(x + cosf(a) * 13, z + sinf(a) * 13); } s[0] += g * .055f; s[1] += g * .011f;
  }
  /* haze rising from the lake */
  { float b = expf(-powf((Y + 1.0f) / 3.6f, 2)) * (.55f + .6f * fbm(X * .07f, Y * .16f, 3, 4)); s[0] += b * .16f; s[1] += b * .036f; s[2] += b * .012f; }
}
