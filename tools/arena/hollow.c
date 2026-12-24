/* The Heartwood: a cave under the bottom of the lake. Every wire of Kodria comes through its ceiling and hangs down like a root;
   in the middle they are braided into one taproot that ends above a gnawed pit. Little current is left: amber in the braid,
   a few sparks on the way down, and cold light of the lake where the ceiling leaks. */
#define WIDE 1.5f
#include "far.h"
#define TX 21.f
#define TZ -300.f
static const float LAMP[3] = {TX, 34, TZ + 30};
static float ridge(float x, float z, float k, int o) { float s = 0, a = .5f, w = 1; x *= k; z *= k; for (int i = 0; i < o; i++) { float n = 1 - fabsf(2 * nz(x, 3.5f + i * 2.1f, z) - 1); n *= n; s += a * n * w; w = cl(n * 1.5f); float q = x * 1.71f - z * 1.17f + 5.3f; z = x * 1.17f + z * 1.71f + 2.9f; x = q; a *= .5f; } return s; }
/* the floor: heaped clay, stumps of old stone, and the pit he has gnawed under the root */
static float low(float x, float z, int o) {
  float d = -z, m = ss(90, 260, d) * L(.35f, 1, ss(40, 230, fabsf(x - TX))) + ss(70, 190, fabsf(x) - d * .10f) * ss(60, 160, d) * .7f, r = hypotf((x - TX) * .9f, z - TZ);
  float h = -1 + 1.6f * (fbm(x * .06f, 2, z * .06f, o) - .5f) + m * (fmaxf(0, ridge(x, z, .0088f, o) - .22f) * 86 + 26 * ss(150, 420, fabsf(x - TX)));
  h += 9 * ss(105, 74, r) * ss(40, 66, r) * (.6f + .8f * nz(x * .05f, 1, z * .05f)) * ss(40, 200, d); return h - 46 * ss(62, 22, r);
}
static float high(float x, float z, int o) {
  float a = fbm(x * .0085f + 4, 7, z * .0085f, o), r = hypotf(x - TX, z - TZ), k = ridge(x + 90, z, .013f, o); return 186 - 58 * ss(.36f, .7f, a) - 44 * fmaxf(0, k - .25f) - 74 * ss(120, 430, fabsf(x - TX * .5f)) - 46 * expf(-r * r / 7000);
}
static void setup(void) {}
/* light that a place gets: the braid is warm, the leaks above are cold */
static void lit(const float *p, const float *n, float wet, const float *d, float *s) {
  float l[3] = {LAMP[0] - p[0], LAMP[1] - p[1], LAMP[2] - p[2]}, q = sqrtf(dot(l, l)); unit(l);
  float w = cl(dot(l, n) * .8f + .2f) * 7600 / (q * q + 4200), leak = .55f * ss(.52f, .80f, fbm(p[0] * .011f + 8, 4, p[2] * .011f, 3)), c = cl(n[1] * .7f + .3f) * (.05f + .62f * leak), v = cl(-dot(n, d)), rim = powf(1 - v, 3.2f);
  float g = .55f + .9f * fbm(p[0] * .11f, p[1] * .11f, p[2] * .11f, 5); g *= g; float h[3] = {l[0] - d[0], l[1] - d[1], l[2] - d[2]}; unit(h); float sp = powf(cl(dot(h, n)), 38) * wet;
  s[0] = .010f + g * (w * .92f + c * .10f) + rim * .030f + sp * w * 1.6f; s[1] = .009f + g * (w * .36f + c * .30f) + rim * .045f + sp * w * .8f; s[2] = .020f + g * (w * .10f + c * .42f) + rim * .085f + sp * w * .25f;
  /* threads of ore that still remember the current */
  float vein = ss(.020f, 0, fabsf(fbm(p[0] * .028f, p[1] * .04f, p[2] * .028f, 4) - .5f)) * ss(230, 30, hypotf(p[0] - TX, p[2] - TZ)); s[0] += vein * .95f; s[1] += vein * .42f; s[2] += vein * .08f;
}
/* one hanging wire in the plane at depth D: x at height y, its width, where it ends */
static void wires(float D, const float *d, float px, float gap, float thick, int seed, float haze, float *s) {
  float t = D / -d[2], x = d[0] * t, y = 2 + d[1] * t, clear = expf(-D * .0021f * haze); int c = (int)floorf(x / gap);
  for (int i = c - 2; i <= c + 2; i++) {
    float a = hash(i, seed), b = hash(i, seed + 7), e = hash(i, seed + 13); if (a < .16f) continue;
    float X = (i + .15f + .7f * b) * gap, near = expf(-powf((X - TX * D / 300) / (D * .22f), 2)), top = high(X, -D, 3), end = top - (top + 4) * (.20f + .66f * e * e) * (1 - .55f * near), w = thick * (.35f + 1.0f * a * a * a), pull = (y - end) / (top - end + .1f);
    if (y <= end || y > top + 8) continue; float at = X + gap * .8f * (nz(y * .021f + i * 9, seed, 2) - .5f) * (1.25f - pull * .5f) + 1.6f * w * sinf(y * .11f + i) * (1 - pull);
    float r = w * (pull < .06f ? sqrtf(cl(pull / .06f)) : 1) * (1 + .35f * ss(.86f, 1, pull)), u = (x - at) / (r + 1e-3f), soft = fminf(.7f, .6f * px * t / (r + 1e-3f)), edge = ss(1 + soft, 1 - soft, fabsf(u)); if (edge <= 0) continue;
    float nx = u > 1 ? 1 : u < -1 ? -1 : u, toward = (TX * D / 300 > at ? 1 : -1), ring = .72f + .28f * ss(-.2f, .5f, sinf(y * 6.28f / (w * 1.9f) + nx * 1.3f)), side = cl(nx * toward * .75f + .25f), dist = hypotf(X - TX, D - 300) * .6f + fabsf(y - 34), warm = side * 3000 / (dist * dist + 2600), cold = cl(.5f - nx * .6f) * .10f * ss(20, 110, y);
    float c3[3] = {(.012f + warm * .80f + cold * .25f) * ring, (.010f + warm * .30f + cold * .8f) * ring, (.022f + warm * .09f + cold * 1.15f) * ring}, rim = powf(fabsf(nx), 5); c3[0] += rim * .05f; c3[1] += rim * .06f; c3[2] += rim * .11f;
    float bead = ss(1.5f, .2f, fabsf(fmodf(y + 200 * b, 46) - 23) / w) * (hash(i + 5, seed + floorf((y + 200 * b) / 46)) > .72f); c3[0] += bead * 1.7f; c3[1] += bead * .8f; c3[2] += bead * .18f; /* a spark on its way */
    float tip = ss(.05f, 0, pull) * (e > .45f); c3[0] += tip * 1.6f; c3[1] += tip * .7f; c3[2] += tip * .14f;
    c3[0] = c3[0] * clear + .030f * (1 - clear); c3[1] = c3[1] * clear + .026f * (1 - clear); c3[2] = c3[2] * clear + .062f * (1 - clear); EACH(m) s[m] = L(s[m], c3[m], edge);
  }
}
/* the taproot: strands wound about each other, thick under the ceiling, frayed where he has bitten it off */
static int braid(const float *d, float hit, float *out) {
  float tm = (TX * d[0] + TZ * d[2]) / (d[0] * d[0] + d[2] * d[2]), w = hypotf(d[0] * tm - TX, d[2] * tm - TZ); if (w > 60) return 0;
  for (float t = tm - 64; t < tm + 40 && t < hit;) {
    float p[3] = {d[0] * t, 2 + d[1] * t, d[2] * t}, y = p[1], k = cl((y - 13) / 118), R = 11 + 9 * k + 36 * k * k * k, best = 1e9f, ba = 0, bs = 0; int who = 0;
    for (int i = 0; i < 30; i++) { float a = i * .209f + y * .024f * (i & 1 ? 1 : -.55f) + hash(i, 1), q = R * (.52f + .34f * hash(i, 2)), r = (1.2f + 1.9f * hash(i, 5) * hash(i, 6)) * (.8f + 1.3f * k), end = 13 + 17 * hash(i, 8), fray = ss(end + 16, end, y) * 6 * (hash(i, 4) - .3f); float cx = TX + cosf(a) * (q + fray), cz = TZ + sinf(a) * (q + fray), h = hypotf(p[0] - cx, p[2] - cz) - r * (y < end + 3 ? sqrtf(cl((y - end) / 3)) : 1); if (y < end) h = hypotf(fmaxf(0, h + r), end - y); if (h < best) { best = h; ba = (p[0] - cx) / r; bs = (p[2] - cz) / r; who = i; } }
    if (best < .10f) {
      float n[3] = {ba, .12f, bs}; unit(n); float turn = sinf(y * 1.5f + who * 2 + atan2f(bs, ba)), deep = cl(1.25f - hypotf(p[0] - TX, p[2] - TZ) / (R * .95f + 1)), pulse = .55f + .45f * sinf(y * .16f + who * 1.7f), key = cl(n[2] * .6f + n[0] * .35f + .2f), rim = powf(1 - cl(-dot(n, d)), 2.6f), q = .6f + .7f * nz(p[0] * .5f, y * .25f, p[2] * .5f);
      out[0] = (.05f + .20f * key) * q * (.8f + .2f * turn) + deep * .55f * pulse + rim * .20f; out[1] = (.035f + .12f * key) * q * (.8f + .2f * turn) + deep * .20f * pulse + rim * .13f; out[2] = (.05f + .11f * key) * q + deep * .03f * pulse + rim * .16f;
      if (who % 5 == 0) { float l = .5f + .5f * ss(-.2f, .8f, sinf(y * .5f - who)); out[0] += .95f * l; out[1] += .42f * l; out[2] += .07f * l; }
      float raw = ss(34, 14, y); out[0] += raw * 1.3f * pulse; out[1] += raw * .62f * pulse; out[2] += raw * .14f * pulse; return 1;
    }
    t += best * .55f < .22f ? .22f : best * .55f;
  }
  return 0;
}
static void see(const float *d, float X, float Y, float px, float *s) {
  (void)X; (void)Y; float hit = 1500; int what = 0;
  for (float t = 50, q = 50; t < 1500; q = t, t += .7f + t * .0036f) {
    float x = d[0] * t, y = 2 + d[1] * t, z = d[2] * t; int f = y < low(x, z, 5), c = !f && y > high(x, z, 4); if (!f && !c) continue;
    float a = q, b = t; for (int k = 0; k < 9; k++) { float m = (a + b) / 2, yy = 2 + d[1] * m; int in = f ? yy < low(d[0] * m, d[2] * m, 7) : yy > high(d[0] * m, d[2] * m, 6); if (in) b = m; else a = m; } hit = b; what = f ? 1 : 2; break;
  }
  float p[3] = {d[0] * hit, 2 + d[1] * hit, d[2] * hit}; s[0] = .020f; s[1] = .018f; s[2] = .045f;
  if (what) { float e = .35f + hit * .0014f, n[3]; if (what == 1) { n[0] = low(p[0] - e, p[2], 7) - low(p[0] + e, p[2], 7); n[1] = 2 * e; n[2] = low(p[0], p[2] - e, 7) - low(p[0], p[2] + e, 7); } else { n[0] = high(p[0] + e, p[2], 7) - high(p[0] - e, p[2], 7); n[1] = -2 * e; n[2] = high(p[0], p[2] + e, 7) - high(p[0], p[2] - e, 7); } unit(n); lit(p, n, what == 1 ? .7f : .25f, d, s);
    float rough = hypotf((p[0] - TX) * .9f, p[2] - TZ); if (what == 1) { float in = ss(58, 26, rough); s[0] = L(s[0], .95f * in + .02f, in * .7f); s[1] = L(s[1], .34f * in + .01f, in * .7f); s[2] = L(s[2], .05f, in * .7f); } }
  { float f = expf(-hit * .0021f); s[0] = s[0] * f + .030f * (1 - f); s[1] = s[1] * f + .026f * (1 - f); s[2] = s[2] * f + .062f * (1 - f); }
  /* everything that hangs, from the back to the front */
  float D[7] = {720, 560, 430, 350, 270, 200, 130}, G[7] = {11, 11, 11, 12, 13, 15, 17}, H[7] = {1.5f, 1.5f, 1.4f, 1.3f, 1.25f, 1.1f, .85f}; int done = 0;
  for (int i = 0; i < 7; i++) { if (!done && D[i] < 300) { float c[3]; if (braid(d, hit, c)) { float f = expf(-300 * .0009f); EACH(m) s[m] = c[m] * f + .02f * (1 - f); } done = 1; } if (D[i] / -d[2] < hit) wires(D[i], d, px, G[i], H[i], 20 + i * 31, 1, s); }
  /* the air is full of fine dust: warm around the braid, cold under the leaks */
  { float u = d[0] / -d[2] * 300 - TX, v = 2 + d[1] / -d[2] * 300 - 30, r = hypotf(u, v * .8f), g = expf(-r * .019f) * .34f + expf(-r * .06f) * .30f, h = nz(u * .03f, v * .012f, 5); s[0] += g * 1.0f; s[1] += g * .40f; s[2] += g * .09f; float q = u * .020f + v * .005f + 40, beam = powf(nz(q, 3, 1) * .7f + nz(q * 3.1f, 8, 1) * .3f, 4) * ss(-20, 110, v) * .55f * (.4f + h); s[0] += beam * .16f; s[1] += beam * .62f; s[2] += beam * .92f; }
  { float g = dot(s, (float[3]){.3f, .55f, .15f}); EACH(m) s[m] = fmaxf(0, g + (s[m] - g) * 1.16f); }
}
