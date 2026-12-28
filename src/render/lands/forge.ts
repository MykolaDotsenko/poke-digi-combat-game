import * as THREE from 'three/webgpu';
import {
  exp,
  float,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_vec2,
  normalWorldGeometry,
  positionWorld,
  sin,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ripple } from '../quake';
import { maze } from '../crust';
import { toView, dice, far, sheet, floorOf, lay, setter, lamp, flame, prism, type Land, type N } from './kit';

/** Where fire breaks out of the terraces. */
const VENTS: [number, number, number][] = [
  [-6.35, -0.1, -4.7],
  [6.35, -0.1, -4.7],
];

const MELT = ['#ff8a2a', '#ffd070'] as const;
/** Steps from which ash slides when the ground shakes. */
const LEDGES: [number, number, number][] = [
  [-8.6, 2.4, -6.2],
  [-4.4, 3.4, -7.9],
  [4.2, 3, -8],
  [8.7, 2.5, -6.1],
];

const grow: Land['grow'] = async (k) => {
  const { g, t, storm } = k,
    back = await k.paint('forge'),
    rnd = dice(23);
  {
    const m = sheet(),
      u: N = uv(),
      low: N = smoothstep(0.46, 0.3, u.y),
      w: N = vec2(
        mx_noise_float(vec3(u.x.mul(60), u.y.mul(46).sub(t.mul(1.1)), t.mul(0.3))),
        mx_noise_float(vec3(u.x.mul(60), u.y.mul(46).sub(t.mul(1.1)), 9)),
      );
    let c: N = far(back, u.add(w.mul(low.mul(0.0011).add(0.0001)))).mul(2.6);
    const hot: N = smoothstep(0.5, 1.6, c.r.sub(c.b.mul(1.5)));
    c = c.mul(
      mx_noise_float(vec3(u.x.mul(34), u.y.mul(50), t.mul(0.55)))
        .mul(hot)
        .mul(0.55)
        .add(1),
    );
    // the crater breathes, and lightning runs through its smoke
    const cr: N = length(vec2(u.x.sub(0.428).mul(2.5), u.y.sub(0.592)));
    c = c
      .add(
        vec3(1.3, 0.3, 0.05)
          .mul(exp(cr.mul(-24)))
          .mul(
            sin(t.mul(0.9))
              .mul(0.3)
              .add(sin(t.mul(2.3)).mul(0.15))
              .add(0.5),
          ),
      )
      .add(
        vec3(0.8, 0.6, 1)
          .mul(storm)
          .mul(exp(length(vec2(u.x.sub(0.44).mul(5), u.y.sub(0.68).mul(4))).mul(-7)))
          .mul(0.9),
      );
    m.colorNode = c;
    k.horizon(m, g);
  }
  const heat = (h: N): N => vec3(2.9, h.mul(h).mul(0.9).add(0.34), h.pow(3).mul(0.3).add(0.02)).mul(h);
  {
    const m = new THREE.MeshStandardNodeMaterial(),
      { p, c, r, k: a, k2, hot, grey } = floorOf(k),
      s: N = r.xy.sub(0.5).mul(2).add(a.xy.sub(0.5).mul(0.95)).add(k2.xy.sub(0.5).mul(0.45));
    const gold: N = smoothstep(0.08, 0.22, c.r.sub(c.b.mul(1.6)))
        .mul(smoothstep(0.62, 0.42, r.z))
        .mul(hot.oneMinus()),
      ash: N = smoothstep(
        0.52,
        0.78,
        mx_fractal_noise_float(vec3(p.x.mul(0.55), 2, p.z.mul(0.55)), 4)
          .mul(0.5)
          .add(0.5)
          .add(smoothstep(5, 9, length(p.xz)).mul(0.22)),
      );
    // ash bakes into a crust that shrinks along a labyrinth
    const curl = maze(p.xz, 1.4),
      crusty: N = smoothstep(0.3, 0.6, ash.add(curl.ridge.sub(0.5).mul(0.5)).mul(ash.mul(4).min(1)));
    m.normalNode = toView(vec3(s.x.negate(), 1, s.y.negate()).normalize());
    m.colorNode = mix(
      mix(vec3(0.3, 0.275, 0.31).mul(grey.mul(2.6).add(0.1)), vec3(0.62, 0.31, 0.11).mul(c.r.mul(1.4).add(0.3)), gold),
      vec3(0.13, 0.112, 0.118).mul(curl.ridge.mul(0.9).add(0.5)).mul(curl.lit.mul(0.9).add(1)),
      crusty.mul(0.8).mul(gold.oneMinus()),
    ).mul(a.z.mul(0.8).add(0.55));
    m.roughnessNode = mix(r.z.mul(0.45).add(0.32), float(0.95), ash);
    m.metalnessNode = gold.mul(0.9);
    const run: N = mx_noise_float(vec3(p.x.mul(0.9), p.z.mul(0.9).sub(t.mul(0.25)), t.mul(0.12)))
      .mul(0.5)
      .add(0.5);
    // the fire in the seams surges as the shock runs over them
    const ember: N = curl.ridge
      .oneMinus()
      .pow(4)
      .mul(crusty)
      .mul(smoothstep(0.45, 0.75, run))
      .mul(0.34);
    m.emissiveNode = heat(
      hot.mul(
        run
          .mul(0.75)
          .add(0.42)
          .add(ripple(k.blows, p, 1.5, 0.9).mul(0.75)),
      ),
    )
      .mul(1.5)
      .add(vec3(1, 0.2, 0.03).mul(ember));
    m.envMapIntensity = 0.75;
    lay(k, m);
  }
  {
    // the lake: dark plates drifting on fire
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }),
      p: N = positionWorld,
      q: N = vec3(p.x.mul(0.42).add(t.mul(0.035)), p.z.mul(0.42).add(t.mul(0.02)), 0),
      bend: N = vec2(mx_noise_float(q.mul(1.7)), mx_noise_float(q.mul(1.7).add(5))).mul(0.34),
      w: N = mx_worley_noise_vec2(q.xy.add(bend)),
      cr: N = w.y.sub(w.x),
      open: N = mx_noise_float(vec3(p.x.mul(0.12), p.z.mul(0.12).add(t.mul(0.03)), 3))
        .mul(0.5)
        .add(0.5);
    const fire: N = smoothstep(open.mul(0.34).add(0.05), 0, cr).mul(
        mx_noise_float(vec3(p.x, p.z, t.mul(0.5)))
          .mul(0.3)
          .add(0.85),
      ),
      crust: N = mx_fractal_noise_float(vec3(p.x.mul(2.4), p.z.mul(2.4), 1), 3)
        .mul(0.5)
        .add(0.5);
    const near: N = smoothstep(60, 16, length(p.xz));
    const surge: N = ripple(k.blows, p, 2.6, 1.4).mul(0.55);
    m.colorNode = mix(vec3(0.62, 0.165, 0.06), heat(fire.add(surge.mul(crust))).add(vec3(0.085, 0.034, 0.028).mul(crust.add(0.35))), near);
    const l = new THREE.Mesh(new THREE.RingGeometry(6, 58, 64, 4).rotateX(-Math.PI / 2), m);
    l.position.y = -2.7;
    g.add(l);
  }
  // Everything above the lake takes its glow from below.
  const under = (m: THREE.MeshStandardNodeMaterial, power: number) => {
    const p: N = positionWorld,
      n: N = normalWorldGeometry;
    m.emissiveNode = vec3(1, 0.23, 0.035)
      .mul(exp(p.y.add(2.7).mul(-0.62)))
      .mul(n.y.mul(-0.5).add(0.62))
      .mul(power)
      .mul(sin(t.mul(1.1).add(p.x)).mul(0.12).add(1));
    return m;
  };
  const dust: N = vec3(0.1, 0.085, 0.09),
    stone = under(k.masonry('#5d545e', 0.5, true, 1, dust, { lichen: vec3(0.4, 0.3, 0.08) }), 0.62),
    basalt = under(k.masonry('#4d4650', 0.42, false, 0, dust), 0.62),
    put = setter(k, stone);
  {
    // the steps, each column of its own height
    const list: THREE.BufferGeometry[] = [],
      R = 0.52,
      a = R * Math.sqrt(3),
      falls = [-7.6, 7.6];
    for (let i = -16; i <= 16; i++)
      for (let j = -13; j <= 1; j++) {
        const x = (i + (j & 1) * 0.5) * a,
          z = j * R * 1.5 - 1.2,
          r = Math.hypot(x, z);
        if (r < 9.35 || r > 17.5 || z > 0.6) continue;
        const side = Math.abs(x) - 5.6,
          rise = side > 0 ? side * 0.62 + Math.max(0, r - 9.6) * 0.1 : -0.9 - (r - 9.4) * 0.55,
          h = Math.floor(rise / 0.72) * 0.72 + rnd() * 0.3 + 2.9 - (r < 10.1 ? 0.25 : 0);
        if (h < 0.35 || falls.some((f) => Math.abs(x - f * 1.13) < 0.55 && z < -5.2)) continue;
        list.push(
          prism(R * 0.985, h, 0, 0.985)
            .rotateY(Math.PI / 6 + (rnd() - 0.5) * 0.05)
            .translate(x, -2.95, z),
        );
      }
    const q = new THREE.Mesh(mergeGeometries(list), basalt);
    q.castShadow = q.receiveShadow = true;
    g.add(q);
  }
  const crag = put('crag', 0, 0, 0, 0, 1, under(k.masonry('#4a4048', 0.16, true, 1, dust), 0.8));
  crag.geometry = crag.geometry.clone();
  {
    const p = crag.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), Math.hypot(p.getX(i), p.getZ(i)) < 9.2 ? -0.35 : 0.02));
  }
  put('pillarB', -4.5, -0.05, -8.1, 0.4, 0.95);
  put('pillarC', 4.1, -0.05, -8.2, 1.9, 1);
  const fallen = put('pillarC', -0.6, 0.42, -8.6, 0, 0.74);
  fallen.rotation.set(0, -0.3, Math.PI / 2 - 0.05);
  for (let i = 0; i < 26; i++) {
    const an = Math.PI * (1.05 + rnd() * 0.9),
      r = 8 + rnd() * 1.1,
      q = put(`rock${i % 3}`, Math.cos(an) * r, 0.03, Math.sin(an) * r, rnd() * 6, 0.2 + rnd() ** 2 * 0.8);
    q.rotation.x = rnd() * 3;
  }
  // ---- fire falling between the steps ----
  for (const s of [-1, 1]) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, fog: false }),
      u: N = uv(),
      x: N = u.x.sub(0.5).abs().mul(2),
      n: N = mx_fractal_noise_float(vec3(u.x.mul(7), u.y.mul(3.2).add(t.mul(0.62)), s), 4)
        .mul(0.5)
        .add(0.5),
      str: N = mx_noise_float(vec3(u.x.mul(16), u.y.mul(1.3).add(t.mul(0.8)), 4))
        .mul(0.5)
        .add(0.5),
      h: N = n.mul(0.6).add(str.mul(0.5)).add(x.mul(-0.35)).add(0.12).clamp(0.12, 1.15);
    m.colorNode = heat(h).mul(1.15);
    m.opacityNode = smoothstep(1, 0.82, x.add(n.sub(0.5).mul(0.35)));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 5.4), m);
    f.position.set(s * 8.55, -0.25, -5.9);
    f.rotation.y = -s * 0.62;
    g.add(f);
    // hot spray where it meets the lake
    const b = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    b.colorNode = vec3(1.5, 0.42, 0.08)
      .mul(exp(length(u.sub(0.5)).mul(-9)))
      .mul(sin(t.mul(3).add(s)).mul(0.12).add(0.9))
      .sub(0.016)
      .max(0);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), b);
    q.position.set(s * 8.3, -1.4, -5.5);
    g.add(q);
    lamp(k, '#ff6a26', 34, s * 6.3, 1.3, -4.3, 12);
  }
  return back;
};

/** Kordrak's home: steps of basalt above a lake of fire. */
export const forge: Land = {
  air: {
    sun: ['#ffd2b0', 3.7],
    sky: ['#6a6690', 0.3],
    ground: '#a8381a',
    rift: ['#ff7a3c', 3.4],
    kick: ['#ff8a3a', 5.2],
    fog: '#4a1c14',
    shine: 3.2,
    wet: 0.3,
    warm: '#ff4a18',
    glare: [0, 1.5, 0.4, '#ff8a3c'],
    mist: ['#ff6a2c', 0.4],
    tone: { dark: '#ece2ff', light: '#fff2e0', punch: 1.07, rich: 1.04 },
    cast: { kind: 'net', power: 0.95, size: 5.2, tint: '#ff7a2c', below: true, floor: 0.45, pace: 0.7 },
  },
  ground: { dust: '#7a6c70', crumbs: ['#4a4048', '#2c252b'] },
  wound: { dark: '#120a0a', glow: '#ff5a14', shine: 1, cool: 3.4, heal: 14 },
  lamp: (i, power, time, _, jolt) => power + flame(i, time) * 1.4 + jolt * 16,
  struck: (fx, x, power) => {
    fx.gush(x, 0.08, 0.2, Math.round(power * 9), 2.4 + power * 1.6, MELT);
    if (power < 0.75) return;
    // the lake answers: melt leaps over the edge, ash slides from the steps
    for (const [i, [vx, , z]] of VENTS.entries())
      if (power > 1.2 || x < 0 === (i === 0)) {
        fx.gush(vx * 1.12, -0.5, z - 0.5, Math.round(16 * power), 5.2 + power * 2.2, MELT, 1.1);
        for (let n = 0; n < 5; n++) fx.brazier(vx, 0.1 + n * 0.22, z);
      }
    for (const [ax, ay, az] of LEDGES) if (Math.random() < 0.35 + power * 0.4) fx.powder(ax, ay, az, 5, 1, '#6b5c62', true);
  },
  weather: (fx, at) => {
    for (const [x, y, z] of VENTS) fx.brazier(x, y, z);
    fx.ember(at);
    fx.ember(at);
  },
  grow,
};
