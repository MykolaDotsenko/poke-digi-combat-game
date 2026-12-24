/* Underice: the lake below the Mere, seen by those who walk on the lower side of the ice. Up and down have changed places:
   daylight comes through the floor, and from the lake bed overhead hangs a drowned town with a great bell in the middle. */
#define WIDE 1.7f
#include "far.h"
#define ICE -.9f
#define BED 132.f
static const float RAY[3] = {.30f, .92f, -.18f}; /* the way light goes once it has passed the ice */
/* how much daylight comes through the ice at a place: snow lies on the other side, cracks and thin spots let it in */
static float glow(float x, float z, int o) {
  float n = fbm(x * .016f + 3, 2, z * .016f, o), s = ss(.40f, .66f, n), q = expf(-(powf((x + 70) / 120, 2) + powf((z + 300) / 170, 2)));
  return .10f + s * .75f + q * (1.0f + s * 1.5f);
}
/* ridges where the ice was pressed together: they hang into the water, so here they stand up like hills of glass */
static float keel(float x, float z, int o) {
  float s = 0, a = .5f, w = 1, px = x * .0068f + 7.7f, pz = z * .0068f + 2.1f; for (int i = 0; i < o; i++) { float n = 1 - fabsf(2 * nz(px, 4.5f + i * 2.7f, pz) - 1); n *= n; s += a * n * w; w = cl(n * 1.6f); float q = px * 1.74f - pz * 1.13f; pz = px * 1.13f + pz * 1.74f + 4.1f; px = q; a *= .5f; }
  float d = -z, m = ss(150, 330, d) * L(.35f, 1, ss(30, 240, fabsf(x - 12))) + ss(60, 210, fabsf(x) - d * .10f) * ss(70, 190, d) * .55f;
  float tooth = fabsf(2 * nz(x * .09f + z * .03f, 8, z * .06f) - 1);
  return ICE + .5f * (nz(x * .05f, 5, z * .05f) - .5f) + m * (fmaxf(0, s - .34f) * 128 + tooth * tooth * 7 * ss(.36f, .6f, s));
}
/* the lake bed overhead */
static float bed(float x, float z, int o) { float a = fbm(x * .0060f + 9, 1, z * .0060f, o), b = 1 - fabsf(2 * fbm(x * .015f, 5, z * .015f, o) - 1); return BED - 62 * ss(.38f, .72f, a) - 15 * b * b - 26 * ss(140, 420, fabsf(x)); }
/* one tower grows down from the bed: a shaft with rings, a swollen bell-shaped roof and a needle */
typedef struct { float x, z, h, r; int big; } Tower; static Tower P[80]; static int NP;
static void setup(void) {
  P[NP++] = (Tower){26, -400, 100, 32, 1};
  for (int i = 0; i < 64; i++) { float a = hash(i, 3), b = hash(i, 9), x = (a - .5f) * 760, z = -300 - b * 520; if (fabsf(x - 26) < 74 && z > -620) x += x > 26 ? 78 : -78; float k = expf(-powf((x - 26) / 230, 2)); P[NP++] = (Tower){x, z, (30 + 44 * hash(i, 5)) * (.55f + .75f * k), 4.2f + 5.5f * hash(i, 7), 0}; }
}
/* distance to a tower; t = way along it from the bed (0) to the tip (1) */
static float tower(const Tower *s, const float *p, float *along) {
  float top = bed(s->x, s->z, 2) + 6, y = top - p[1], h = s->h + 6, k = y / h, q = hypotf(p[0] - s->x, p[2] - s->z), r; *along = k;
  if (s->big) { float u = cl((k - .16f) / .78f); r = k < .16f ? s->r * .34f : s->r * (.42f + .30f * ss(0, .35f, u) + .52f * u * u * u); if (k > .93f) r = s->r * 1.27f; if (k > 1) return hypotf(fmaxf(0, q - s->r * 1.2f), y - h) * .7f; return (q - r) * .72f; }
  if (k < .62f) r = s->r * (.86f - .16f * k) * (1 + .13f * (ss(.05f, .0f, fabsf(k - .30f)) + ss(.04f, .0f, fabsf(k - .58f)))); else if (k < .84f) { float u = (k - .62f) / .22f; r = s->r * 1.22f * sqrtf(fmaxf(.0f, 1 - u * u * .93f)); } else r = s->r * .30f * (1 - (k - .84f) / .16f);
  if (k > 1) return hypotf(q, y - h) * .7f; return (q - r) * .72f;
}
/* what the water itself shows between here and there: haze lit from below, combed into shafts */
#define HAZE .0017f
static float shaft(float x, float z) {
  float g = expf(-(powf((x + 70) / 190, 2) + powf((z + 330) / 240, 2))), a = nz(x * .040f + 11, 1, z * .016f), b = nz(x * .105f, 6, z * .035f); return ss(.60f, .80f, a * .72f + b * .28f + g * .10f) * (.45f + 1.3f * g);
}
static void water(const float *o, const float *d, float far, float clear, float *s) { /* clear < 1 thins the haze but keeps the shafts */
  float D = far > 1000 ? 1000 : far, gx[3] = {0, 0, 0}, seed = hash(d[0] * 991, d[1] * 773) * 5;
  for (float t = 5 + seed; t < D; t += 5) {
    float x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t, h = y - ICE; if (h < 0) break; float bx = x - RAY[0] / RAY[1] * h, bz = z - RAY[2] / RAY[1] * h;
    float w = shaft(bx, bz) * expf(-h * .0115f), up = expf(-h * .034f), k = HAZE * 5 * expf(-t * clear * HAZE) * (.65f + .7f * nz(x * .02f, y * .02f, z * .02f));
    float c = clear * clear; gx[0] += k * (up * .10f * c + w * .50f + .055f * c); gx[1] += k * (up * .92f * c + w * 2.1f + .085f * c); gx[2] += k * (up * 1.10f * c + w * 2.1f + .330f * c);
  }
  float f = expf(-far * clear * HAZE); EACH(m) s[m] = s[m] * f + gx[m];
}
static void ground(const float *p, float t, const float *d, float px, float *s) {
  float e = .25f + t * .0012f, n[3] = {keel(p[0] - e, p[2], 8) - keel(p[0] + e, p[2], 8), 2 * e, keel(p[0], p[2] - e, 8) - keel(p[0], p[2] + e, 8)}; unit(n); float thick = p[1] - ICE, g = glow(p[0], p[2], 6);
  float vein = ss(.030f + px * t * .02f, 0, fabsf(fbm(p[0] * .035f, p[1] * .03f, p[2] * .035f, 4) - .5f)), v = cl(-dot(n, d)), rim = powf(1 - v, 3), thin = expf(-fmaxf(0, thick) * .050f), side = .55f + .45f * n[0] * .8f + .25f * n[2];
  float mottled = .7f + .6f * fbm(p[0] * .12f, p[1] * .12f, p[2] * .12f, 4), lum = g * (.28f + .95f * thin) * mottled * (.55f + .6f * side);
  s[0] = .008f + lum * .16f + lum * lum * .22f; s[1] = .045f + lum * .72f; s[2] = .105f + lum * .82f; EACH(m) s[m] += vein * g * (.20f + .4f * thin) * (m ? 1 : .7f) + rim * (m == 0 ? .10f : m == 1 ? .34f : .46f) * (.4f + g * .5f);
  /* flat silver pools of air caught under the ice */
  if (thick < 1.2f) { float q = nz(p[0] * .11f, 3, p[2] * .16f) + .3f * nz(p[0] * .33f, 6, p[2] * .5f), b = ss(.93f, .97f, q), ed = ss(.90f, .94f, q) - b; EACH(m) s[m] = L(s[m], (m == 0 ? .52f : m == 1 ? .92f : 1.0f) * (.35f + .7f * g), b * .55f) + ed * .28f * g; }
}
static void see(const float *d, float X, float Y, float px, float *s) {
  float o[3] = {0, 2, 0}, hit = 1400; int what = 0; (void)X; (void)Y;
  for (float t = 60, q = 60; t < 1400; q = t, t += .8f + t * .0034f) { float y = o[1] + d[1] * t; if (y > 90) break; if (y < keel(d[0] * t, d[2] * t, 5)) { float a = q, b = t; for (int k = 0; k < 10; k++) { float m = (a + b) / 2; if (o[1] + d[1] * m < keel(d[0] * m, d[2] * m, 8)) b = m; else a = m; } hit = b; what = 1; break; } }
  if (d[1] > .02f) for (float t = 120, q = 120; t < hit; q = t, t += 2 + t * .004f) { float y = o[1] + d[1] * t; if (y > bed(d[0] * t, d[2] * t, 4)) { float a = q, b = t; for (int k = 0; k < 9; k++) { float m = (a + b) / 2; if (o[1] + d[1] * m > bed(d[0] * m, d[2] * m, 7)) b = m; else a = m; } hit = b; what = 2; break; } }
  float along = 0; const Tower *who = 0; for (int i = 0; i < NP; i++) {
    float cx = P[i].x, cz = P[i].z, tm = (cx * d[0] + cz * d[2]) / (d[0] * d[0] + d[2] * d[2]), w = hypotf(d[0] * tm - cx, d[2] * tm - cz), R = P[i].r * 1.4f; if (w > R) continue;
    for (float t = tm - R * 1.2f; t < tm + R * 1.2f && t < hit;) { float p[3] = {d[0] * t, 2 + d[1] * t, d[2] * t}, k, h = tower(P + i, p, &k); if (h < .12f) { hit = t; what = 3; who = P + i; along = k; break; } t += h < .3f ? .3f : h; }
  }
  float p[3] = {o[0] + d[0] * hit, o[1] + d[1] * hit, o[2] + d[2] * hit}; s[0] = .012f; s[1] = .010f; s[2] = .045f;
  if (what == 1) ground(p, hit, d, px, s);
  if (what == 2) { float e = 1.5f, n[3] = {bed(p[0] + e, p[2], 7) - bed(p[0] - e, p[2], 7), -2 * e, bed(p[0], p[2] + e, 7) - bed(p[0], p[2] - e, 7)}; unit(n); float l = cl(-n[1] * .5f + n[2] * .75f + .12f), q = .35f + 1.1f * fbm(p[0] * .07f, 3, p[2] * .07f, 6), low = ss(BED, BED - 78, p[1]); l = l * l * (.35f + 1.5f * low) * q; s[0] = .008f + .05f * l; s[1] = .012f + .13f * l; s[2] = .040f + .25f * l; }
  if (what == 3) {
    float a = atan2f(p[2] - who->z, p[0] - who->x), nx = cosf(a), nzz = sinf(a), side = .5f - .5f * nx * .8f, low = cl(along), q = .6f + .8f * fbm(p[0] * .2f, p[1] * .2f, p[2] * .2f, 4), rim = powf(1 - fabsf(nx * d[0] + nzz * d[2]) / hypotf(d[0], d[2]), 2.5f);
    s[0] = (.010f + .16f * low * low * low) * side * q; s[1] = (.040f + .85f * low * low * low) * side * q; s[2] = (.090f + .98f * low * low * low) * side * q; s[0] += rim * .10f; s[1] += rim * .34f * (.4f + low); s[2] += rim * .44f * (.4f + low);
    float H = who->h; if (who->big) { /* the great bell: engraved bands, and a light that waits inside its mouth */
      float y = along * H, band = ss(1.1f, .5f, fabsf(y - H * .30f)) + ss(1.4f, .6f, fabsf(y - H * .76f)) + ss(.9f, .4f, fabsf(y - H * .81f)), mark = ss(.05f, .0f, fabsf(fabsf(sinf(a * 7)) * .62f - fabsf(y / H - .53f) * 3.4f))  * ss(H * .36f, H * .40f, y) * ss(H * .72f, H * .68f, y); s[0] += band * .62f + mark * .42f; s[1] += band * .38f + mark * .24f; s[2] += band * .52f + mark * .34f; float m = ss(.90f, 1.0f, along); s[0] += m * 1.5f; s[1] += m * .85f; s[2] += m * 1.15f; }
    else { float u = a * who->r / 1.9f, v = along * H / 4.2f, on = hash(floorf(u) + who->x, floorf(v)), fu = u - floorf(u), fv = v - floorf(v), win = ss(.18f, .30f, fu) * ss(.82f, .70f, fu) * ss(.15f, .28f, fv) * ss(.85f, .7f, fv) * (on > .66f) * ss(.62f, .58f, along) * ss(.04f, .08f, along), blur = cl(1.4f - px * hit * .22f); float w = win * (.4f + .6f * blur); s[0] += w * 3.6f; s[1] += w * 1.7f; s[2] += w * 2.5f; if (along > .60f && along < .64f) { s[0] += .5f; s[1] += .32f; s[2] += .42f; } }
  }
  water(o, d, hit, what == 3 ? .60f : what == 2 ? .66f : 1, s); /* the town is kept clearer than the water would allow */
  /* a halo of pearl around the bell; the rings of its knocks move, so the game draws them */
  { float by = bed(26, -400, 2) - 92, u = d[0] / -d[2] * 400 - 26, v = 2 + d[1] / -d[2] * 400 - by, h = expf(-hypotf(u, v * 1.15f) * .030f) * .22f * ss(-.03f, .03f, d[1]); s[0] += h * 1.05f; s[1] += h * .62f; s[2] += h * .92f; }
  { float g = dot(s, (float[3]){.3f, .55f, .15f}); EACH(m) s[m] = fmaxf(0, g + (s[m] - g) * 1.3f); }
}
