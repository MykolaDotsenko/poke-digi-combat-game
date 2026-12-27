import * as THREE from 'three/webgpu';
import {
  abs,
  atan,
  cameraPosition,
  float,
  fract,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_float,
  positionWorld,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { far, sheet, type Kit, type N } from '../lands/kit';
import { blow, dial, knocks } from './dials';
import { OAK } from './tree';

/** The sky over the first water, the water itself, and the white stone in it. */

/** The colour of the sky at a point of the painted plane; the sea asks the same question. */
function heaven(k: Kit, night: THREE.Texture, gold: THREE.Texture) {
  const { t, storm } = k;
  return (raw: N, calm = false): N => {
    // above the painting the same sky goes on as in a mirror
    const u: N = vec2(raw.x, raw.y.sub(1).abs().oneMinus());
    const dark: N = far(night, u).mul(2.5),
      warm: N = far(gold, u).mul(2.5);
    let c: N = mix(dark, warm, dial.day);
    if (!calm) {
      const cell: N = mx_worley_noise_float(vec3(u.x.mul(240), u.y.mul(96), 2)),
        wink: N = sin(t.mul(1.9).add(mx_noise_float(vec3(u.x.mul(90), u.y.mul(40), 1)).mul(24)))
          .mul(0.5)
          .add(0.5),
        dim: N = smoothstep(0.36, 0.08, c.dot(vec3(0.3, 0.55, 0.15)));
      c = c.add(
        vec3(0.75, 0.88, 1.15)
          .mul(smoothstep(0.16, 0.02, cell))
          .mul(wink)
          .mul(dim)
          .mul(smoothstep(0.28, 0.4, u.y))
          .mul(1.4),
      );
    }
    // while it dreams, curtains of cold light hang over the crown
    const x: N = u.x.mul(9).add(mx_noise_float(vec3(u.x.mul(5), t.mul(0.1), 0)).mul(1.6)),
      folds: N = mx_noise_float(vec3(x.mul(2.1), u.y.mul(0.7), t.mul(0.16)))
        .mul(0.5)
        .add(0.5),
      hem: N = mx_noise_float(vec3(u.x.mul(6), t.mul(0.08), 5))
        .mul(0.07)
        .add(0.42),
      curtain: N = smoothstep(hem, hem.add(0.03), u.y)
        .mul(smoothstep(hem.add(0.42), hem.add(0.03), u.y))
        .mul(folds.pow(2.2));
    c = c.add(
      mix(vec3(0.04, 1.05, 0.72), vec3(0.24, 0.34, 1.2), smoothstep(hem, hem.add(0.36), u.y))
        .mul(curtain)
        .mul(dial.dream)
        .mul(0.95),
    );
    // a storm puts out the stars and lights the clouds from inside
    const heavy: N = smoothstep(-0.2, 0.45, mx_fractal_noise_float(vec3(u.x.mul(7).sub(t.mul(0.05)), u.y.mul(6), t.mul(0.03)), 4));
    c = mix(c, mix(vec3(0.018, 0.022, 0.045), vec3(0.07, 0.085, 0.15), heavy), dial.storm.mul(0.72).mul(heavy.mul(0.4).add(0.6)));
    c = c.add(vec3(0.7, 0.8, 1.25).mul(storm).mul(dial.storm).mul(heavy.oneMinus().mul(0.7).add(0.15)));
    // the first crack: a jagged line that opens from the top of the crown
    const y: N = raw.y.sub(0.28).div(0.9),
      bend: N = zigzag(y, 2.3)
        .mul(0.034)
        .add(zigzag(y.add(0.31), 5.7).mul(0.016))
        .add(zigzag(y.add(0.17), 14).mul(0.006)),
      off: N = abs(u.x.sub(0.635).sub(bend).sub(y.mul(0.05))),
      open: N = smoothstep(0, 1, dial.crack),
      reach: N = step(y.oneMinus(), open.mul(1.25)).mul(step(0, y)).mul(step(0.001, open)),
      wide: N = open.mul(0.0075).mul(y.mul(1.2).add(0.12)),
      line: N = smoothstep(wide.add(0.0018), wide, off).mul(reach),
      halo: N = smoothstep(0.1, 0, off).pow(2).mul(reach).mul(open);
    return c.add(vec3(1.7, 3, 2.8).mul(line)).add(
      vec3(0.1, 0.75, 0.66)
        .mul(halo)
        .mul(sin(t.mul(9)).mul(0.12).add(0.9)),
    );
  };
}
/** A line that turns sharply, -1..1. */
const zigzag = (y: N, n: number): N =>
  abs(fract(y.mul(n)).sub(0.5))
    .mul(4)
    .sub(1);

export function sky(k: Kit, night: THREE.Texture, gold: THREE.Texture) {
  const m = sheet(),
    at = heaven(k, night, gold);
  m.colorNode = at(uv() as N);
  k.horizon(m, k.g);
  return at;
}

export function sea(k: Kit, at: (u: N, calm?: boolean) => N) {
  const { t } = k,
    m = sheet(),
    p: N = positionWorld,
    q: N = p.xz,
    eye: N = (cameraPosition as N).sub(p),
    away: N = length(eye),
    // long swell, and small ripples that vanish with distance
    small: N = smoothstep(46, 4, away),
    wild: N = dial.storm.mul(1.8).add(1),
    swell: N = mx_fractal_noise_float(vec3(q.x.mul(0.16), q.y.mul(0.42).add(t.mul(0.16)), t.mul(0.1)), 3),
    ripple: N = mx_noise_float(vec3(q.x.mul(1.4), q.y.mul(3.6).add(t.mul(0.5)), t.mul(0.4))).mul(small),
    from: N = length(q.sub(vec2(OAK.x, OAK.z + 14))),
    foot: N = length(q.sub(vec2(OAK.x, OAK.z)).mul(vec2(1, 1.1)));
  // every knock is a ring that runs over the whole sea
  let ring: N = float(0),
    slope: N = float(0);
  knocks.forEach((s, i) => {
    const r: N = s.mul(11 + i * 2.5),
      d: N = from.sub(r),
      life: N = s.mul(-0.62).exp().mul(step(0.001, s));
    ring = ring
      .add(smoothstep(0.9, 0, abs(d)).mul(life))
      .add(
        smoothstep(0.4, 0, abs(d.add(3)))
          .mul(life)
          .mul(0.45),
      )
      .add(
        smoothstep(0.3, 0, abs(d.add(5)))
          .mul(life)
          .mul(0.25),
      );
    slope = slope.add(
      sin(d.mul(1.5))
        .mul(smoothstep(7, 0, abs(d)))
        .mul(life),
    );
  });
  const hammer: N = smoothstep(1.2, 0, abs(foot.sub(blow.mul(26)))).mul(blow.mul(-1.3).exp());
  const n: N = vec3(
      swell.mul(0.1).add(ripple.mul(0.09)).mul(wild),
      1,
      swell.mul(0.12).add(ripple.mul(0.12)).mul(wild).add(slope.mul(0.16)),
    ).normalize(),
    dir: N = eye.normalize().negate(),
    ray: N = dir.reflect(n),
    // where the mirrored ray meets the painted plane
    run: N = float(-60).sub(p.z).div(ray.z.min(-0.05)),
    hit: N = p.add(ray.mul(run)),
    u: N = vec2(hit.x.div(110).add(0.5), hit.y.abs().add(14).div(44).clamp(0, 1.6)),
    graze: N = n.dot(eye.normalize()).clamp(0, 1).oneMinus().pow(3.2).mul(0.8).add(0.16),
    deep: N = mix(vec3(0.004, 0.012, 0.03), vec3(0.09, 0.055, 0.075), dial.day);
  let c: N = mix(deep, at(u, true), graze);
  // glitter where the river of stars, or the sun, falls into the sea
  const path: N = smoothstep(9, 0, abs(p.x.sub(sin(p.z.mul(0.12)).mul(1.2)))).mul(smoothstep(-2, -40, p.z)),
    glint: N = smoothstep(0.34, 0.62, mx_noise_float(vec3(q.x.mul(2.1), q.y.mul(5.2).add(t.mul(0.7)), t.mul(1.1)))).mul(
      small.mul(0.6).add(0.4),
    );
  c = c.add(
    mix(vec3(0.3, 0.48, 0.85), vec3(1.7, 1, 0.42), dial.day)
      .mul(glint)
      .mul(path)
      .mul(0.5)
      .mul(dial.storm.oneMinus().max(0.1)),
  );
  // light of the stone, of the three worlds and of the dream lies on the water round the tree
  const near: N = smoothstep(26, 5, foot);
  c = c.add(vec3(1.5, 1.35, 1).mul(near.pow(2.2)).mul(dial.stone).mul(dial.oak.mul(0.7).oneMinus()).mul(0.4));
  c = c.add(vec3(0.1, 0.13, 0.55).mul(near.pow(1.6)).mul(dial.worlds.clamp(0, 1)).mul(0.55));
  c = c.add(vec3(0.02, 0.5, 0.42).mul(near.pow(1.6)).mul(dial.dream).mul(0.5));
  c = c.add(vec3(0.75, 0.95, 1.35).mul(ring).mul(1.6)).add(vec3(2.4, 1.35, 0.5).mul(hammer));
  // the Border: a cut in the sea, light at the bottom of it, dark water thrown up along both sides
  const cut: N = p.z.add(FURROW).add(mx_noise_float(vec3(q.x.mul(0.16), 3, 1)).mul(0.9)),
    been: N = smoothstep(0, 5, ploughAt(dial.furrow).sub(p.x)).mul(step(0.001, dial.furrow)),
    fresh: N = smoothstep(26, 0, ploughAt(dial.furrow).sub(p.x)).mul(been),
    ember: N = mx_noise_float(vec3(q.x.mul(0.7).add(t.mul(0.5)), q.y.mul(1.6), t.mul(0.5)))
      .mul(0.35)
      .add(0.75);
  c = c.mul(smoothstep(2.6, 1.1, abs(cut)).mul(been).mul(0.75).oneMinus());
  c = c
    .add(
      vec3(3.2, 1.9, 0.62)
        .mul(smoothstep(0.75, 0.15, abs(cut)))
        .mul(been)
        .mul(ember)
        .mul(fresh.mul(1.2).add(0.75)),
    )
    .add(
      vec3(1, 0.5, 0.14)
        .mul(smoothstep(5.5, 0.4, abs(cut)).pow(2))
        .mul(been)
        .mul(fresh.add(0.42))
        .mul(0.6),
    );
  // foam round the roots
  const lace: N = smoothstep(0.1, 0.5, mx_noise_float(vec3(q.x.mul(1.1), q.y.mul(1.5), t.mul(0.3)))),
    shore: N = smoothstep(1.3, 0, abs(foot.sub(8.2).sub(swell.mul(1.4))));
  c = c.add(
    mix(vec3(0.16, 0.24, 0.42), vec3(0.8, 0.6, 0.45), dial.day)
      .mul(lace)
      .mul(shore)
      .mul(dial.stone)
      .mul(0.55),
  );
  m.colorNode = c;
  // half of the picture in the water is the tree itself, hanging upside down below; the sea is a dark glass over it
  m.transparent = true;
  m.opacityNode = mix(
    float(1),
    graze
      .mul(0.4)
      .add(0.36)
      .add(ring.mul(0.4))
      .add(smoothstep(4, 1, abs(cut)).mul(been))
      .clamp(0, 1),
    smoothstep(1.5, 5, p.z.negate()).mul(dial.oak.mul(3).clamp(0, 1)),
  );
  const o = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), m);
  o.position.set(0, -0.62, 39.8);
  o.renderOrder = -2;
  k.g.add(o);
  // below the glass: nothing but dark water
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), sheet());
  (bed.material as THREE.MeshBasicNodeMaterial).colorNode = deep;
  bed.position.set(0, -45.7, -59.6);
  bed.renderOrder = -4;
  k.g.add(bed);
}

/** The Border lies this many metres behind the ring, and the plough goes from one end of the sea to the other. */
export const FURROW = 17;
export const ploughAt = (k: N): N => k.mul(104).sub(52);

/** Alatyr: the stone everything stands on. It comes up white-hot and cools under the roots. */
export function stone(k: Kit) {
  const { t } = k,
    geo = new THREE.IcosahedronGeometry(1, 14),
    at = geo.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    const a = Math.atan2(v.z, v.x),
      b = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7) + 0.05 * Math.sin(v.y * 9 + a * 2);
    at.setXYZ(i, v.x * b, Math.sign(v.y) * Math.abs(v.y) ** 0.8 * b, v.z * b);
  }
  geo.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }),
    p: N = positionWorld,
    seam: N = smoothstep(0.1, 0, abs(mx_fractal_noise_float(p.mul(vec3(0.5, 0.8, 0.5)), 3))),
    hot: N = dial.oak.mul(1.5).oneMinus().clamp(0, 1).max(blow.mul(-0.8).exp()),
    face: N = smoothstep(-0.8, 1.6, p.y),
    rock: N = mix(vec3(0.03, 0.045, 0.1), mix(vec3(0.24, 0.3, 0.46), vec3(0.85, 0.62, 0.45), dial.day), face.mul(0.75)),
    lava: N = mix(vec3(1.5, 0.95, 0.5), vec3(2.6, 2.35, 1.9), face.add(sin(t.mul(2.2)).mul(0.1)));
  m.colorNode = mix(rock, lava, hot.mul(0.86)).add(vec3(2, 1.5, 0.8).mul(seam).mul(hot.mul(0.9).add(0.2)));
  const o = new THREE.Mesh(geo, m);
  k.g.add(o);
  k.live.push(() => {
    const u = dial.stone.value;
    o.visible = u > 0.001;
    o.position.set(OAK.x, -0.62 - 3.6 * (1 - u), OAK.z);
    o.scale.set(6.6, 2.05, 5.6);
  });
}

/** The round place before the tree. Its carved circle comes from the sculpted floor of the arenas; it is only there when somebody has to stand somewhere. */
export function floor(k: Kit) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, fog: false }),
    p: N = positionWorld,
    r: N = length(p.xz),
    a: N = atan(p.z, p.x),
    [ringC] = k.ring,
    c: N = texture(ringC, vec2(p.x.div(18.8).add(0.5), p.z.div(-18.8).add(0.5))).rgb,
    grey: N = c.dot(vec3(0.3, 0.5, 0.2)),
    line = (at: number, w: number): N => smoothstep(w, w * 0.35, abs(r.sub(at))),
    tooth: N = step(0.5, fract(a.mul(24 / 6.2832))),
    sign: N = line(5.2, 0.05)
      .add(line(5.9, 0.05))
      .add(
        smoothstep(0.3, 0.24, abs(r.sub(5.55)))
          .mul(tooth)
          .mul(0.5),
      )
      .add(line(2.6, 0.035)),
    pulse: N = sin(k.t.mul(1.6).sub(r.mul(0.9)))
      .mul(0.25)
      .add(0.75);
  let col: N = mix(vec3(0.045, 0.07, 0.15), vec3(0.42, 0.29, 0.25), dial.day).mul(grey.mul(4.2).add(0.5));
  col = col.add(
    mix(vec3(0.5, 0.8, 1.5), vec3(1.7, 1.05, 0.4), dial.day.max(dial.fire))
      .mul(sign)
      .mul(pulse)
      .mul(0.9),
  );
  col = col.add(
    vec3(1.5, 0.55, 0.12)
      .mul(smoothstep(7, 0.4, length(p.xz.sub(vec2(0, -2.6)))))
      .mul(dial.fire)
      .mul(grey.add(0.25))
      .mul(0.6),
  );
  m.colorNode = col;
  m.opacityNode = dial.floor;
  const o = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.9, 0.62, 72).translate(0, -0.31, 0), m);
  k.g.add(o);
  k.live.push(() => void (o.visible = dial.floor.value > 0.01));
}
