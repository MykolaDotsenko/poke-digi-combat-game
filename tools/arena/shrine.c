/* The Shrine Hill an hour before dawn: a horned moon as large as a house, ridge behind ridge going blue, a lake that holds the light,
   and the oak that grew out of a lightning rod. Painted the way a background painter would: few big shapes, a cold shadow and a silver edge. */
#include "far.h"
static float MOON[3] = {15, 11.6f, -70.4f}, RT[3], UP[3];
#define OX -23.f   /* where the oak stands on the plane */
static void setup(void) { unit(MOON); float r[3] = {-MOON[2], 0, MOON[0]}; unit(r); EACH(m) RT[m] = r[m]; UP[0] = MOON[1] * RT[2] - MOON[2] * RT[1]; UP[1] = MOON[2] * RT[0] - MOON[0] * RT[2]; UP[2] = MOON[0] * RT[1] - MOON[1] * RT[0]; if (UP[1] < 0) EACH(m) UP[m] = -UP[m]; }
/* the line of a ridge against the sky, in sines of the height; `tree` = how ragged its edge is with crowns */
static float ridge(float az, int i, float tree) {
  static const float B[5] = {.088f, .046f, .016f, -.036f, 0}, A[5] = {.120f, .066f, .034f, .030f, 0}, F[5] = {2.3f, 3.7f, 6.1f, 4.3f, 0};
  float h = B[i] + A[i] * (fbm(az * F[i] + i * 7.3f, i * 3.1f + .5f, 1.5f, 5) - .42f);
  if (i == 0) h += .085f * powf(cl(1 - fabsf(az + .50f) * 2.4f), 1.4f) + .06f * powf(cl(1 - fabsf(az - .60f) * 3.0f), 1.4f) + .03f * powf(cl(1 - fabsf(az - .08f) * 5), 1.6f);   /* two peaks one remembers */
  if (i == 3) h += .10f * ss(.42f, .95f, fabsf(az)) + .012f * ss(.2f, .0f, fabsf(az + .30f));
  if (tree > 0) { float f = 140 + i * 70; h += tree * (powf(fabsf(2 * nz(az * f, i * 9.1f, 2.5f) - 1), .7f) * .6f + .4f * nz(az * f * .23f, 4.5f, i * 2.f)) ; }
  return h;
}
static float crown(float X, float Y) {   /* above zero inside the leaves of the oak: seven heaps of them, as an oak carries its crown */
  static const float C[7][4] = {{-10.5f, 11.5f, 6.2f, 4.2f}, {-4.5f, 16, 7, 4.8f}, {4.5f, 16.5f, 7.2f, 4.6f}, {11.5f, 12.5f, 6, 4.2f}, {0, 12, 8.5f, 4.2f}, {-7, 8.8f, 4.6f, 2.6f}, {8, 9.2f, 4.4f, 2.6f}};
  float f = -9; for (int i = 0; i < 7; i++) { float x = (X - OX - C[i][0]) / C[i][2], y = (Y - C[i][1]) / C[i][3], g = 1 - x * x - y * y; f = fmaxf(f, g) + .18f * cl(g) * cl(f); }
  return f + (puff(X * .23f + 3, Y * .23f, 3.5f, 4) - .36f) * .95f + (puff(X * .8f, Y * .8f + 9, 1.5f, 3) - .4f) * .30f;
}
static float seg(float X, float Y, float ax, float ay, float bx, float by, float wa, float wb) {   /* a branch: below zero inside */
  float px = X - ax, py = Y - ay, dx = bx - ax, dy = by - ay, t = cl((px * dx + py * dy) / (dx * dx + dy * dy)), qx = px - dx * t, qy = py - dy * t; return sqrtf(qx * qx + qy * qy) - L(wa, wb, t);
}
static void see(const float *d, float X, float Y, float px, float *s) {
  float az = atan2f(d[0], -d[2]), el = d[1], c = dot(d, MOON), h = cl(el * 2.6f), a = powf(h, .55f); (void)px;
  /* ---- sky: indigo overhead, green-blue low down, and a first rose in the east ---- */
  s[0] = L(.020f, .0035f, a); s[1] = L(.058f, .008f, a); s[2] = L(.112f, .034f, a);
  { float e = expf(-powf((az - 1.0f) / .6f, 2)) * expf(-el * 11); s[0] += e * .105f; s[1] += e * .030f; s[2] += e * .060f; }
  { float band = expf(-powf((el - .30f + az * .34f) / .11f, 2)), m = fbm(az * 5 + 2, el * 9, 6.5f, 5); m = band * (.35f + 1.3f * m * m); s[0] += m * .010f; s[1] += m * .014f; s[2] += m * .028f;   /* the long road of stars */
    float g = 230, u = az * g, v = el * g, gu = floorf(u), gv = floorf(v), st = 0, tint = 0; for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) { float p = gu + i, q = gv + k, r = hash(p, q); if (r > .045f + .10f * band) continue; float sx = p + .15f + .7f * hash(q, p + 7), sy = q + .15f + .7f * hash(p + 3, q), b = powf(hash(p + 11, q + 5), 6) * 1.5f + .035f, w = .075f + .10f * b, D = ((u - sx) * (u - sx) + (v - sy) * (v - sy)) / (w * w); if (D < 9) { st += b * expf(-D * 1.6f); tint = hash(q + 2, p); } }
    st *= ss(.01f, .09f, el) * ss(.9990f, .9950f, c); s[0] += st * L(.9f, 1.25f, tint); s[1] += st * 1.02f; s[2] += st * L(1.35f, .95f, tint); }
  /* ---- the moon, its seas, and the air shining round it ---- */
  { float g = powf(cl(c), 900) * .30f + powf(cl(c), 110) * .10f + powf(cl(c), 14) * .040f + powf(cl(c), 3) * .014f; s[0] += g * .55f; s[1] += g * .80f; s[2] += g * 1.15f;
    float ring = expf(-powf((acosf(cl(c)) - .19f) / .012f, 2)) * .012f; s[0] += ring * .7f; s[1] += ring * .9f; s[2] += ring * 1.1f;
    float R = .060f, ax = dot(d, RT) / R, ay = dot(d, UP) / R, r2 = ax * ax + ay * ay; if (r2 < 1) { float mx = ax * .82f - ay * .57f, my = ax * .57f + ay * .82f, z = sqrtf(1 - r2), sea = ss(.44f, .62f, fbm(ax * 1.5f + 5, ay * 1.5f + 2, 3.5f, 5)) * .42f + ss(.50f, .58f, fbm(ax * 5 + 1, ay * 5, 7.5f, 4)) * .12f, e = ss(1, .94f, sqrtf(r2));
        float day = ss(-.07f, .09f, mx - .30f * sqrtf(fmaxf(0, 1 - my * my))), lit = (.72f + .28f * z) * day, m[3] = {.74f * (1 - sea * 1.2f) * lit + .020f * (1 - sea), .80f * (1 - sea * 1.05f) * lit + .034f * (1 - sea), .95f * (1 - sea * .85f) * lit + .062f * (1 - sea)}; EACH(k) s[k] = L(s[k], fmaxf(m[k], s[k] * .82f), e); } }
  /* ---- long clouds, dark with silver along the side that looks at the moon ---- */
  { float u = az * 2.6f, v = el * 15, wx = fbm(u * .7f, 3.5f, v * .4f, 3) - .5f, n = fbm(u * 1.1f + wx * 1.3f + 4, 2.5f, v * 1.9f + wx, 6), dn = fbm(u * 1.1f + wx * 1.3f + 4 + MOON[0] * .11f, 2.5f, v * 1.9f + wx + .17f, 5), den = ss(.50f, .70f, n) * ss(.035f, .11f, el) * ss(.58f, .26f, el), lit = cl((n - dn) * 7 + .45f), near = .22f + 1.5f * powf(cl(c), 9);
    float q[3] = {L(.008f, .110f * near, lit), L(.014f, .150f * near, lit), L(.034f, .215f * near, lit)}, edge = ss(.50f, .57f, n) * ss(.66f, .57f, n) * powf(cl(c), 16) * .55f; EACH(k) s[k] = L(s[k], q[k], den * .86f) + edge * (k == 2 ? 1.1f : k ? .92f : .75f); }
  /* ---- ridge behind ridge: every nearer one is darker and greener, and mist lies at the foot of each ---- */
  static const float HZ[3] = {.026f, .068f, .118f}, DK[3] = {.0025f, .009f, .015f}; float side = cl(.5f + (az - atan2f(MOON[0], -MOON[2])) * -1.2f);
  float mz = atan2f(MOON[0], -MOON[2]);
  for (int i = 0; i < 3; i++) { float top = ridge(az, i, i == 2 ? .0095f + .012f * ss(.3f, .9f, fabsf(az)) : i == 1 ? .003f : 0); if (el > top) continue; float k = (.34f + .27f * i), dp = top - el, mist = expf(-dp * (30 - i * 6)) * (.30f - .06f * i) + .34f * ss(.03f, .10f, dp) * (i < 2), rim = expf(-dp * 420) * (.09f + .2f * powf(cl(c), 3)) * (i == 0 ? 1.6f : .8f), tex = .82f + .36f * fbm(az * 40 + i * 5, el * 190, 3.5f, 4);
    EACH(m) s[m] = L(HZ[m], DK[m], k) * tex;
    if (i < 2) { float sl = (ridge(az + .012f, i, 0) - ridge(az - .012f, i, 0)) / .024f, rav = puff(az * (38 + i * 20) + el * 30, 2.5f + i, el * 9, 4), face = cl(.5f - sl * (az < mz ? -1 : 1) * 1.6f + (rav - .5f) * 1.5f), snow = i ? 0 : ss(.05f, .13f, el + .05f * (rav - .5f));
      float lt[3] = {L(.030f, .100f, snow), L(.058f, .150f, snow), L(.100f, .235f, snow)}; EACH(m) s[m] = L(s[m] * (1 - .35f * (1 - face)), lt[m] * (i ? .6f : 1), face * (i ? .35f : .62f) * ss(.0f, .02f, dp + .008f)); }
    EACH(m) s[m] = L(s[m], HZ[m] * 1.25f, cl(mist)) + rim * (m == 2 ? .52f : m ? .44f : .30f) * (.6f + .4f * side); }
  /* ---- the lake in the valley: it keeps what the sky gave it ---- */
  float shore = -.0045f, hill = ridge(az, 3, .012f + .05f * ss(.34f, .9f, fabsf(az)));
  if (el < shore && el > hill - .01f) { float dpt = (shore - el), wob = fbm(az * 60, el * 2600, 1.5f, 3) - .5f, path = expf(-powf((az - mz + wob * .035f * (1 + dpt * 60)) / (.030f + dpt * .9f), 2)), gl = ss(.50f, .78f, fbm(az * 420, el * 5200, 4.5f, 3)) , fog = expf(-dpt * 90);
    float w[3] = {.007f, .022f, .044f}; EACH(m) s[m] = w[m] * (.8f + .5f * fbm(az * 14, el * 800, 8.5f, 3)); float back = ss(.0f, .012f, dpt) ; EACH(m) s[m] = L(DK[m] * 1.2f, s[m], back);
    float g = path * (.10f + .75f * gl) * ss(.0f, .004f, dpt); s[0] += g * .78f; s[1] += g * .95f; s[2] += g * 1.18f; EACH(m) s[m] = L(s[m], HZ[m] * 1.3f, fog * .55f); }
  /* ---- the near hill: black firs at both sides, grass that the moon combs ---- */
  if (el < hill) { float dp = ridge(az, 3, 0) + .004f - el, far = expf(-dp * 16), g = fbm(az * 9, el * 60, 5.5f, 4), roll = fbm(az * 3.1f + 4, 1.5f, dp * 22, 4), comb = powf(cl(fbm(az * 24 + roll * 2, dp * 120 + roll * 3, 2.5f, 4) * 1.9f - .66f), 1.3f), lit = (.25f + .75f * ss(.35f, .7f, roll)) * (.45f + .55f * side);
    s[0] = L(.0022f, .0085f, far) * (.7f + .6f * g); s[1] = L(.0070f, .026f, far) * (.7f + .6f * g); s[2] = L(.0105f, .041f, far) * (.7f + .6f * g); s[0] += comb * lit * .016f; s[1] += comb * lit * .042f; s[2] += comb * lit * .052f;
    float rim = expf(-(hill - el) * 300) * .07f * (.4f + .6f * side); s[0] += rim * .4f; s[1] += rim * .6f; s[2] += rim * .7f;
    float low = expf(-powf((Y + 1.0f) / 2.2f, 2)) * (.3f + .7f * fbm(X * .06f, Y * .3f, 6.5f, 4)) * .30f; EACH(m) s[m] = L(s[m], HZ[m] * 1.15f, low); }
  /* ---- the oak: mostly a shape against the sky, with the moon caught along one side of every heap of leaves ---- */
  { float bend = .5f * sinf(Y * .23f), tr = seg(X - bend, Y, OX, -7, OX + .5f, 8.5f, 1.6f, 1.0f) - fminf(1.3f, .9f * expf(-(Y + 4.5f) * .6f)) * ss(3, -4, Y);
    static const float BR[7][6] = {{.2f, 7.5f, -8.5f, 11.5f, 1.0f, .22f}, {.7f, 8, 8.5f, 12.5f, .95f, .22f}, {.5f, 8.5f, -3.5f, 16.5f, .85f, .2f}, {.6f, 8.5f, 4.2f, 17, .8f, .2f}, {-5, 10, -12.5f, 12.5f, .4f, .1f}, {5, 10.6f, 13, 13, .4f, .1f}, {-1.5f, 12, -6.5f, 9, .35f, .1f}};
    for (int i = 0; i < 7; i++) tr = fminf(tr, seg(X, Y, OX + BR[i][0], BR[i][1], OX + BR[i][2], BR[i][3], BR[i][4], BR[i][5]));
    if (tr < 0) { float bark = fbm(X * 2.2f, Y * .32f, 9.5f, 4), rim = ss(-.42f, 0, tr) * ss(.0f, 1, (X - OX) * .5f + .6f), foot = ss(0, .4f, Y + 4.7f - 1.0f * powf(nz(X * 3.1f, 1.5f, 2.5f), 2) - .5f * nz(X * 13, 4.5f, 2.5f)), q[3] = {.0025f + .006f * bark + rim * .050f, .005f + .010f * bark + rim * .085f, .009f + .014f * bark + rim * .110f}; EACH(m) s[m] = L(s[m], q[m], foot); }
    float f = crown(X, Y); if (f > 0) { float e = .7f, g = f - crown(X + .66f * e, Y + .60f * e), lit = cl(g * 1.25f + .12f) * ss(-.1f, .5f, g), hole = ss(.60f, .70f, fbm(X * .9f, Y * .9f, 2.5f, 3)) * ss(.55f, .05f, f), leaf = .65f + .7f * fbm(X * 2.9f, Y * 2.9f, 5.5f, 3), edge = ss(.26f, .0f, f) * cl(g * 2.4f);
        float q[3] = {L(.0022f, .016f, lit) * leaf + edge * .085f, L(.0075f, .050f, lit) * leaf + edge * .135f, L(.011f, .060f, lit) * leaf + edge * .165f}; EACH(m) s[m] = L(q[m], s[m], hole * .6f); }
    /* what it grew from: an iron rod at the very top, and one cold spark on it */
    float rod = seg(X, Y, OX + .8f, 20.5f, OX + .8f, 24.6f, .09f, .04f); if (rod < 0) { s[0] = .012f; s[1] = .018f; s[2] = .028f; } float sp = expf(-((X - OX - .8f) * (X - OX - .8f) + (Y - 24.7f) * (Y - 24.7f)) * 14); s[0] += sp * .45f; s[1] += sp * .75f; s[2] += sp * 1.05f; }
  /* ---- one grade over everything: deeper blues, and the brush left in ---- */
  { float g = dot(s, (float[3]){.3f, .55f, .15f}), br = .94f + .12f * fbm(X * .09f, Y * .09f, 11.5f, 3); EACH(m) s[m] = fmaxf(0, g + (s[m] - g) * 1.16f) * br; }
}
