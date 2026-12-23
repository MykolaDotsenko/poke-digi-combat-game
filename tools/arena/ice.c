/* The Crystal Mere at first light: a frozen lake under snow peaks, with spires of old ice standing in it. */
#define WIDE 1.75f
#include "far.h"
#define MERE -.9f
static float SUN[3] = {-.40f, .135f, -.90f};
static float land(float x, float z, int o) {
  float s = 0, a = .5f, w = 1, px = x * .0040f + 3.3f, pz = z * .0040f + 6.4f; for (int i = 0; i < o; i++) { float n = 1 - fabsf(2 * nz(px, 9.5f + i * 3.1f, pz) - 1); n *= n; s += a * n * w; w = n * 1.5f > 1 ? 1 : n * 1.5f; float q = px * 1.72f - pz * 1.16f; pz = px * 1.16f + pz * 1.72f + 5.3f; px = q; a *= .5f; }
  float d = -z, m1 = ss(330, 560, d) * L(.42f, 1, ss(40, 330, fabsf(x + 60))), m2 = ss(640, 860, d) * 1.45f, side = ss(120, 330, fabsf(x - 5) - d * .08f) * ss(90, 260, d) * .75f, m = fmaxf(fmaxf(m1, m2), side);
  return -9 + m * (s * 270 - 26) + 5 * (nz(x * .03f, 2, z * .03f) - .4f) * m;
}
/* leaning six-sided crystals: base, height, radius, lean, turn */
typedef struct { float x, z, h, r, ax, az, t; } Spire; static Spire P[90]; static int NP;
static void cluster(float x, float z, float h, int n) {
  for (int i = 0; i < n && NP < 90; i++) { float k = i / (float)n, a = hash(x + i, z) * 6.283f, q = k * h * .42f; Spire *s = P + NP++; s->x = x + cosf(a) * q; s->z = z + sinf(a) * q * .8f; s->h = h * (1 - k * .72f) * (.85f + .3f * hash(z, x + i)); s->r = s->h * (.085f + .05f * hash(i, x)); s->ax = cosf(a) * (.08f + .42f * k); s->az = sinf(a) * (.08f + .3f * k); s->t = hash(i * 3, z) * 1.05f; }
}
static void setup(void) { unit(SUN); cluster(-46, -128, 25, 11); cluster(70, -170, 40, 13); cluster(-118, -240, 44, 12); cluster(18, -300, 26, 9); cluster(150, -330, 58, 12); cluster(-34, -420, 34, 8); cluster(34, -112, 8, 7); cluster(-76, -108, 9, 7); }
/* exact hit of a ray with one crystal: a hexagonal prism that ends in a slanted point */
static float spire(const Spire *s, const float *o, const float *d, float best, float *n) {
  float cx = o[0] + d[0] * (s->z - o[2]) / d[2] - s->x; if (fabsf(cx) > s->h * 1.2f + s->r) return best;
  float U[3] = {s->ax, 1, s->az}; unit(U); float A[3] = {cosf(s->t), 0, sinf(s->t)}, k = dot(A, U); EACH(m) A[m] -= U[m] * k; unit(A); float B[3] = {U[1] * A[2] - U[2] * A[1], U[2] * A[0] - U[0] * A[2], U[0] * A[1] - U[1] * A[0]};
  float in = 0, out = 1e9f, N[3] = {0, 0, 0}, p[3] = {o[0] - s->x, o[1] - (MERE - 3), o[2] - s->z};
  for (int i = 0; i < 12; i++) { float a = (i % 6) * 1.0471976f, c = cosf(a), q = sinf(a), w[3], off = s->r * (i % 2 ? 1 : .86f); EACH(m) w[m] = A[m] * c + B[m] * q; if (i > 5) { float f = i % 2 ? .55f : .95f; EACH(m) w[m] += U[m] * f; off += f * s->h * (.80f + .03f * (i % 3)); }
    float dn = dot(w, d), h = off - dot(w, p); if (fabsf(dn) < 1e-7f) { if (h < 0) return best; continue; } float t = h / dn; if (dn < 0) { if (t > in) { in = t; EACH(m) N[m] = w[m]; } } else if (t < out) out = t; if (in > out) return best; }
  if (in <= 0 || in > best) return best; EACH(m) n[m] = N[m]; unit(n); return in;
}
static void sky(const float *d, float *s) {
  float h = cl(d[1] * 2.3f), c = cl(dot(d, SUN)), a = powf(h, .62f); s[0] = L(1.06f, .050f, a); s[1] = L(.56f, .175f, a); s[2] = L(.50f, .58f, a); { float p = ss(.0f, .16f, h) * ss(.48f, .16f, h); s[0] += p * .22f; s[1] += p * .02f; s[2] += p * .12f; }
  float g = powf(c, 7) * .32f + powf(c, 60) * .9f; s[0] += g * 1.25f; s[1] += g * .78f; s[2] += g * .38f; float disc = ss(.99925f, .99955f, c) * 4; s[0] += disc; s[1] += disc * .9f; s[2] += disc * .7f;
  float up = d[1] + .06f, u = d[0] / up, v = -d[2] / up; /* combed high cloud */
  float wx = fbm(u * .5f, 1, v * .5f, 3) - .5f, n = fbm(u * .42f + v * .22f + wx, 3, v * 1.15f - u * .5f + wx * 1.4f, 6), m = fbm(u * .42f + v * .22f + wx + .05f, 3, v * 1.15f - u * .5f + wx * 1.4f + .06f, 5), den = ss(.44f, .74f, n) * ss(.02f, .10f, d[1]), l = cl((n - m) * 6 + .5f);
  float q[3] = {L(.62f, 1.40f, l), L(.40f, .80f, l), L(.66f, .80f, l)}; EACH(k) s[k] = L(s[k], q[k], den * .55f);
}
static void world(const float *o, const float *d, float px, float *s, int deep) {
  sky(d, s); float hit = 1e9f; for (float t = 90, p = 90; t < 1500; p = t, t += 1 + t * .0036f) { float y = o[1] + d[1] * t; if (y > 400) break; if (y < land(o[0] + d[0] * t, o[2] + d[2] * t, 5)) { float a = p, b = t; for (int k = 0; k < 9; k++) { float m = (a + b) / 2; if (o[1] + d[1] * m < land(o[0] + d[0] * m, o[2] + d[2] * m, 8)) b = m; else a = m; } hit = b; break; } }
  static const float hz[3] = {1.02f, .70f, .66f};
  if (hit < 1e8f) {
    float x = o[0] + d[0] * hit, z = o[2] + d[2] * hit, y = o[1] + d[1] * hit, e = .4f + hit * .0011f, n[3] = {land(x - e, z, 9) - land(x + e, z, 9), 2 * e, land(x, z - e, 9) - land(x, z + e, 9)}; unit(n);
    float sh = 1; for (float t = 4; t < 220; t *= 1.4f) { float k = (y + SUN[1] * t + .8f - land(x + SUN[0] * t, z + SUN[2] * t, 5)) / t * 8; if (k < sh) sh = k; } sh = cl(sh); float df = dot(n, SUN); df = cl(df + .06f) * sh, d[0];
    float snow = ss(.50f, .72f, n[1] + .20f * (fbm(x * .05f, y * .05f, z * .05f, 4) - .5f) + ss(0, 160, y) * .08f), st = .7f + .6f * fbm(x * .02f, y * .2f, z * .02f, 3), up = .5f + .5f * n[1];
    float al[3] = {L(.16f * st, .80f, snow), L(.17f * st, .84f, snow), L(.24f * st, .93f, snow)}; s[0] = al[0] * (df * 3.6f + up * .20f + .07f); s[1] = al[1] * (df * 2.05f + up * .33f + .10f); s[2] = al[2] * (df * 1.35f + up * .62f + .18f);
    float f = expf(-hit * .00060f) * (1 - .75f * expf(-(y + 2) * .035f) * ss(140, 520, hit)); EACH(m) s[m] = s[m] * f + hz[m] * (1 - f) * .92f;
  }
  float n[3], best = hit; for (int i = 0; i < NP; i++) best = spire(P + i, o, d, best, n);
  if (best < hit) {
    float x = o[0] + d[0] * best, y = o[1] + d[1] * best, z = o[2] + d[2] * best, w = fbm(x * .35f, y * .16f, z * .35f, 4) - .5f, v = -dot(n, d), fr = .06f + .94f * powf(1 - cl(v), 4), r[3], bk[3]; n[0] += w * .16f; n[1] += w * .1f; unit(n); float c = 2 * dot(d, n); EACH(m) r[m] = d[m] - n[m] * c; if (r[1] < .01f) r[1] = .01f - r[1] * .3f; unit(r); sky(r, bk);
    float thru = powf(cl(dot(d, SUN)), 5), lum = .5f + .5f * n[0] * SUN[0] + .3f * n[1], fl = ss(.03f, .0f, fabsf(fbm(x * .16f + y * .1f, y * .12f, z * .16f, 3) - .5f)), low = expf(-(y - MERE) * .10f);
    float q[3] = {.03f + .12f * lum + thru * .55f + fl * .10f, .24f + .34f * lum + thru * .36f + fl * .18f, .44f + .40f * lum + thru * .22f + fl * .20f}; q[0] += low * .20f; q[1] += low * .16f; q[2] += low * .12f; EACH(m) s[m] = q[m] * (.62f + .5f * nz(x * .2f, y * .2f, z * .2f)) * (1 - fr) + bk[m] * fr * .95f;
    float f = expf(-best * .0008f); EACH(m) s[m] = s[m] * f + hz[m] * (1 - f);
  }
  if (!deep) { float t = (MERE - o[1]) / d[1]; (void)t; } (void)px;
}
static void see(const float *d, float X, float Y, float px, float *s) {
  float o[3] = {0, 2, 0}, t = d[1] < 0 ? (MERE - 2) / d[1] : 1e9f; (void)X; (void)Y; world(o, d, px, s, 1);
  /* is anything in front of the ice? */
  if (t < 1e8f) {
    float n[3], front = t; int f = 0; for (int i = 0; i < NP; i++) { float b = spire(P + i, o, d, front, n); if (b < front) f = 1, front = b; } if (f) goto mist;
    float x = d[0] * t, z = d[2] * t; for (float q = 90; q < t && q < 1500; q *= 1.02f) if (2 + d[1] * q < land(d[0] * q, d[2] * q, 5)) goto mist;
    float sn = fbm(x * .028f + 4, 5, z * .05f, 5), drift = ss(.53f, .66f, sn), w = fbm(x * .5f, 1, z * .5f, 3) - .5f, N[3] = {w * .010f, 1, (fbm(x * .5f, 6, z * .5f, 3) - .5f) * .010f}; unit(N); float r[3], c = 2 * dot(d, N), p[3] = {x, MERE + .02f, z}, q[3]; EACH(m) r[m] = d[m] - N[m] * c; if (r[1] < .002f) r[1] = .002f; unit(r); world(p, r, px, q, 0);
    float fr = .10f + .90f * powf(1 - cl(-d[1]), 6), cr = 0; { float g = 9, a = x / g + (fbm(x * .06f, 3, z * .06f, 4) - .5f) * 2.4f, b = z / g + (fbm(x * .06f, 9, z * .06f, 4) - .5f) * 2.4f, d1 = 9, d2 = 9; for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) { float ga = floorf(a) + i, gb = floorf(b) + k, u = ga + hash(ga, gb) - a, v = gb + hash(gb + 40, ga) - b, l = sqrtf(u * u + v * v); if (l < d1) d2 = d1, d1 = l; else if (l < d2) d2 = l; } cr = ss(.05f + t * px * .10f, .0f, d2 - d1) * expf(-t * .006f); }
    float dp = fbm(x * .05f, 7, z * .05f, 4), ice[3] = {L(.03f, .14f, dp), L(.20f, .44f, dp), L(.32f, .60f, dp)}; EACH(m) s[m] = L(ice[m] + cr * .5f, q[m], fr * .86f); float df = .9f + .5f * w; float S[3] = {1.02f * df, .86f * df, .96f * df}; EACH(m) s[m] = L(s[m], S[m], drift * .88f);
    float fg = expf(-t * .0013f); static const float hz[3] = {1.02f, .70f, .66f}; EACH(m) s[m] = s[m] * fg + hz[m] * (1 - fg);
  }
mist:
  { float b = expf(-powf((Y - 2.6f) / 1.5f, 2)) * (.35f + .7f * fbm(X * .05f, Y * .2f, 3, 4)); static const float hz[3] = {1.10f, .80f, .74f}; b = cl(b * .75f); EACH(m) s[m] = L(s[m], hz[m], b); }
  { float g = dot(s, (float[3]){.3f, .55f, .15f}); EACH(m) s[m] = fmaxf(0, g + (s[m] - g) * 1.22f) * .84f; }
}
