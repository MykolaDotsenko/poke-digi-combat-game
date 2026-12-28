import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  exp,
  float,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_vec2,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gale, ripple } from '../quake';
import { rime } from '../crust';
import { birds, perches } from '../flock';
import { toView, dice, far, sheet, floorOf, lay, setter, lamp, prism, type Land, type N } from './kit';

/** Where loose snow lies high. */
const CAPS: [number, number, number][] = [
  [-7.1, 3.4, -4.8],
  [7.5, 3.8, -4.6],
  [-4.8, 2.9, -7.9],
  [3.2, 3, -8.2],
];

const grow: Land['grow'] = async (k) => {
  const { g, t } = k,
    back = await k.paint('mere'),
    rnd = dice(41);
  {
    const m = sheet(),
      u: N = uv();
    let c: N = far(back, u).mul(2.35);
    // morning curtains of light fade over the peaks
    const x: N = u.x.mul(9),
      w: N = mx_noise_float(vec3(x.mul(0.5).add(t.mul(0.03)), 2, t.mul(0.05))).mul(0.09),
      y: N = u.y.sub(0.62).sub(w),
      band: N = smoothstep(0, 0.02, y).mul(exp(y.max(0).mul(-11))),
      ray: N = mx_noise_float(vec3(x.mul(7), y.mul(2), t.mul(0.22)))
        .mul(0.5)
        .add(0.5);
    c = c.add(
      mix(vec3(0.1, 0.95, 0.62), vec3(0.62, 0.26, 0.95), smoothstep(0.02, 0.18, y))
        .mul(band)
        .mul(ray.mul(0.8).add(0.2))
        .mul(smoothstep(0.4, 0.58, u.x))
        .mul(0.3),
    );
    // sun glitter on the ice
    const gl: N = mx_noise_float(vec3(u.x.mul(900), u.y.mul(700), t.mul(1.4)));
    c = c.add(
      vec3(1.3, 0.95, 0.7)
        .mul(smoothstep(0.62, 0.85, gl))
        .mul(smoothstep(0.36, 0.3, u.y))
        .mul(exp(u.x.sub(0.338).abs().mul(-6)))
        .mul(0.8),
    );
    m.colorNode = c;
    k.horizon(m, g);
  }
  const snow: N = vec3(0.8, 0.84, 0.95),
    drift = (p: N): N =>
      mx_fractal_noise_float(vec3(p.x.mul(0.38), p.z.mul(0.62), 6), 4)
        .mul(0.5)
        .add(0.5);
  /** Clear ice: a dark depth, white fractures at two levels, and snow blown over it. */
  const ice = (m: THREE.MeshStandardNodeMaterial, body: N, cover: N, relief: N) => {
    const p: N = positionWorld,
      eye: N = p.sub(cameraPosition).normalize(),
      q: N = p.xz.add(eye.xz.div(eye.y.abs().add(0.25)).mul(0.22)),
      crack = (a: N, s: number, w: number): N => {
        const v: N = mx_worley_noise_vec2(
          a.mul(s).add(vec2(mx_noise_float(vec3(a.x, a.y, 2)), mx_noise_float(vec3(a.x, a.y, 8))).mul(0.35)),
        );
        return smoothstep(w, 0, v.y.sub(v.x));
      };
    const top: N = crack(p.xz, 0.24, 0.016).mul(smoothstep(-0.25, 0.3, mx_noise_float(vec3(p.x.mul(0.5), p.z.mul(0.5), 1)))),
      deep: N = crack(q, 0.42, 0.1).mul(0.16),
      veil: N = mx_fractal_noise_float(vec3(q.x.mul(0.9), q.y.mul(0.9), 4), 3)
        .mul(0.5)
        .add(0.5),
      k1: N = texture(k.rock, p.xz.mul(0.9));
    const col: N = body.mul(veil.mul(0.5).add(0.72)).add(vec3(0.45, 0.68, 0.8).mul(top.mul(0.7).add(deep)));
    // where the wind has bared the ice, stars of hoarfrost grow on it
    const { ice: star, spine } = rime(p.xz, 3.1, smoothstep(0.44, 0.7, veil.mul(0.7).add(cover.mul(0.25)).add(top.mul(0.1))));
    const frosted: N = star.mul(0.62).add(spine.mul(star).mul(0.3));
    m.colorNode = mix(mix(col, vec3(0.62, 0.8, 0.92), frosted), snow.mul(k1.z.mul(0.22).add(0.84)), cover);
    m.roughnessNode = mix(top.mul(0.4).add(veil.mul(0.1)).add(0.07).add(frosted.mul(0.5)), float(0.92), cover);
    m.metalnessNode = float(0);
    m.normalNode = toView(
      vec3(
        relief.x.add(k1.x.sub(0.5).mul(mix(0.05, 0.55, cover))).negate(),
        1,
        relief.y.add(k1.y.sub(0.5).mul(mix(0.05, 0.55, cover))).negate(),
      ).normalize(),
    );
    m.envMapIntensity = 1.5;
    return m;
  };
  {
    const { p, c, r, hot, grey } = floorOf(k),
      gold: N = smoothstep(0.08, 0.22, c.r.sub(c.b.mul(1.6))).mul(hot.oneMinus()),
      rad: N = length(p.xz),
      cover: N = smoothstep(0.56, 0.72, drift(p).add(smoothstep(6, 9.2, rad).mul(0.3))).mul(hot.oneMinus());
    const body: N = mix(vec3(0.09, 0.235, 0.33).mul(grey.mul(3.6).add(0.42)), vec3(0.62, 0.52, 0.3).mul(c.r.add(0.35)), gold.mul(0.8)).add(
      vec3(0.35, 0.75, 0.85).mul(hot),
    );
    const m = ice(new THREE.MeshStandardNodeMaterial(), body, cover, r.xy.sub(0.5).mul(0.22));
    const ring: N = ripple(k.blows, p);
    m.emissiveNode = vec3(0.1, 0.62, 0.85)
      .mul(
        hot
          .mul(sin(t.mul(1.2).add(p.x)).mul(0.25).add(0.75))
          .mul(0.7)
          .add(ring.mul(hot.mul(1.3).add(0.2))),
      )
      .mul(cover.oneMinus());
    lay(k, m);
  }
  {
    // the open lake and the snow heaped around the circle
    const p: N = positionWorld,
      geo = new THREE.RingGeometry(9.2, 46, 120, 26).rotateX(-Math.PI / 2),
      at = geo.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i),
        z = at.getZ(i),
        r = Math.hypot(x, z),
        a = Math.atan2(z, x);
      at.setY(
        i,
        -0.05 +
          Math.exp(-(((r - 11) / 1.3) ** 2)) * (0.34 + 0.26 * Math.sin(a * 9 + 1) + 0.16 * Math.sin(a * 23)) -
          Math.min(0.35, Math.max(0, r - 9.4) * 0.08),
      );
    }
    geo.computeVertexNormals();
    const lift: N = smoothstep(0.02, 0.22, p.y.add(0.12)),
      cover: N = smoothstep(0.5, 0.66, drift(p.mul(0.6)))
        .max(lift)
        .max(smoothstep(10.2, 9.3, length(p.xz)));
    const m = ice(new THREE.MeshStandardNodeMaterial(), vec3(0.075, 0.27, 0.4), cover, vec2(0, 0));
    m.transparent = true;
    m.opacityNode = smoothstep(44, 22, length(p.xz));
    const l = new THREE.Mesh(geo, m);
    l.receiveShadow = true;
    g.add(l); // far out the painted lake takes over
  }
  // ---- crystals grown out of the shore ----
  const cm = new THREE.MeshStandardNodeMaterial({ roughness: 0.08, flatShading: false });
  {
    const p: N = positionWorld,
      n: N = mx_fractal_noise_float(p.mul(vec3(1.4, 0.6, 1.4)), 4)
        .mul(0.5)
        .add(0.5),
      eye: N = cameraPosition.sub(p).normalize(),
      rim: N = eye.dot(normalWorld).clamp(0, 1).oneMinus(),
      flaw: N = smoothstep(0.035, 0, mx_noise_float(p.mul(vec3(2.2, 1.3, 2.2))).abs()),
      root: N = smoothstep(1.1, -0.2, p.y);
    cm.colorNode = mix(mix(vec3(0.1, 0.42, 0.62), vec3(0.5, 0.84, 0.95), n), snow, root.mul(0.8));
    cm.emissiveNode = vec3(0.06, 0.34, 0.5)
      .mul(n.mul(0.7).add(0.25))
      .add(vec3(0.55, 0.8, 0.95).mul(rim.pow(3)).mul(0.75))
      .add(vec3(0.35, 0.7, 0.8).mul(flaw).mul(0.35))
      // the crystals ring: light runs up from the ice as the shock reaches them
      .add(
        vec3(0.3, 0.95, 1.2)
          .mul(ripple(k.blows, vec3(p.x, 0, p.z.add(p.y.mul(0.8))), 2.4, 1.1))
          .mul(flaw.mul(1.2).add(0.4)),
      )
      .mul(root.mul(-0.7).add(1));
    cm.roughnessNode = mix(flaw.mul(0.3).add(0.08), float(0.8), root);
    cm.envMapIntensity = 1.8;
    const grow = (x: number, z: number, h: number, count: number) => {
      const list: THREE.BufferGeometry[] = [];
      for (let i = 0; i < count; i++) {
        const q = i / count,
          a = rnd() * 6.283,
          H = h * (1 - q * 0.68) * (0.85 + rnd() * 0.3),
          r = H * (0.085 + rnd() * 0.04),
          b = q * h * 0.2;
        list.push(
          prism(r, H * 0.8, H * 0.24, 0.93)
            .rotateY(rnd() * 3)
            .applyMatrix4(
              new THREE.Matrix4().makeRotationFromEuler(
                new THREE.Euler(Math.sin(a) * (0.05 + q * 0.55), 0, -Math.cos(a) * (0.05 + q * 0.55)),
              ),
            )
            .translate(x + Math.cos(a) * b, -0.35, z + Math.sin(a) * b),
        );
      }
      const m = new THREE.Mesh(mergeGeometries(list), cm);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };
    grow(-7.3, -5.4, 4.7, 11);
    grow(7.7, -5.2, 5.4, 12);
    grow(-3.2, -10.2, 2.7, 8);
    grow(4.6, -10.6, 3.4, 9);
    grow(-11.5, -9.5, 6, 9);
    grow(12.2, -10, 5.2, 9);
    grow(0.9, -11.8, 1.6, 6);
    grow(-8.9, -1.6, 1.5, 6);
    grow(9.2, -1.5, 1.7, 6);
  }
  const put = setter(k, k.masonry('#8f97a8', 0.5, true, 0.8, snow, { frost: true }));
  const seats = [put('pillarC', -4.9, -0.1, -8.3, 0.5, 1), put('pillarB', 3.2, -0.1, -8.6, 2, 0.92)];
  put('pillarA', -9.6, -0.3, -7.6, 1, 1);
  const down = put('pillarC', -0.9, 0.4, -9, 0, 0.8);
  down.rotation.set(0, 0.3, Math.PI / 2 - 0.05);
  birds(k, [...perches(seats, dice(19), 3), ...perches([down], dice(29), 4)], { back: '#5c6f8c', belly: '#ffffff' }, dice(31));
  for (let i = 0; i < 24; i++) {
    const a = Math.PI * (1.04 + rnd() * 0.92),
      r = 8.7 + rnd() * 1.9,
      q = put(`rock${i % 3}`, Math.cos(a) * r, 0.02, Math.sin(a) * r, rnd() * 6, 0.22 + rnd() ** 2 * 0.9);
    q.rotation.x = rnd() * 0.6;
  }
  lamp(k, '#6fe0ff', 15, -6.1, 1.7, -4.1);
  lamp(k, '#8fd0ff', 15, 6.3, 1.9, -4);
  {
    // slow snow
    const n = 520,
      f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), undefined, n),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }),
      at = new Float32Array(n * 4),
      I = new THREE.Matrix4();
    f.material = m;
    for (let i = 0; i < n; i++) {
      at.set([(rnd() - 0.5) * 26, rnd() * 9, -10 + rnd() * 15, rnd()], i * 4);
      f.setMatrixAt(i, I);
    }
    f.geometry.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    const a: N = attribute('at', 'vec4'),
      q: N = attribute('position', 'vec3'),
      s: N = a.w.mul(a.w).mul(0.034).add(0.014),
      y: N = a.y.sub(t.mul(a.w.mul(0.5).add(0.55))).mod(9),
      x: N = a.x
        .add(t.mul(a.w.mul(0.3).add(0.35)))
        .add(sin(t.mul(0.9).add(a.w.mul(40))).mul(0.4))
        .add(13)
        .mod(26)
        .sub(13);
    const gust: N = gale(k.blows, vec3(x, 0, a.z))
      .mul(smoothstep(3, 0, y))
      .mul(0.7);
    m.positionNode = vec3(
      x.add(q.x.mul(s)).add(gust.x),
      y.add(q.y.mul(s)).add(length(gust).mul(0.5)),
      a.z.add(sin(t.mul(0.7).add(a.w.mul(20))).mul(0.3)),
    );
    m.colorNode = vec3(1.05, 1.02, 1.05);
    m.opacityNode = smoothstep(0.5, 0.12, length(uv().sub(0.5)))
      .mul(smoothstep(0, 0.6, y))
      .mul(0.85);
    f.frustumCulled = false;
    g.add(f);
  }
  return back;
};

/** The lake that never thaws, where the first light of Kodria falls. */
export const mere: Land = {
  air: {
    sun: ['#fff0e2', 4.3],
    sky: ['#a8c4ee', 0.62],
    ground: '#8fb0c8',
    rift: ['#8fd8ff', 3.2],
    kick: ['#ffb890', 4.2],
    fog: '#c9a9ae',
    shine: 2.1,
    wet: 0.75,
    warm: '#ffb08a',
    glare: [-17, 5, 0.8, '#ffd0a8'],
    mist: ['#f0cfd6', 0.6],
    tone: { dark: '#e2e6ff', light: '#fff6ec', punch: 1.05, rich: 1.06 },
    cast: { kind: 'net', power: 0.55, size: 3.6, tint: '#d8f0ff', below: true, floor: 0.4, pace: 0.5 },
  },
  ground: { dust: '#eaf0fb', crumbs: ['#dcecf8', '#9cc4dc'] },
  wound: { dark: '#f6fcff', glow: '#4fd6ff', shine: 1, cool: 0.9, heal: 8 },
  lamp: (i, power, time, _, jolt) => power * (1 + Math.sin(time * 2.1 + i) * 0.18) + jolt * 14,
  struck: (fx, x, power) => {
    fx.powder(x, 0.08, 0.1, Math.round(4 + power * 13), 0.7 + power * 0.4);
    if (power < 0.75) return;
    fx.splinters(x, 0.15, Math.round(power * 9), 0, 4 + power * 2);
    // snow slips from the columns and from the crystals
    for (const [sx, sy, sz] of CAPS) if (Math.random() < 0.35 + power * 0.4) fx.powder(sx, sy, sz, 6, 1, '#f4f8ff', true);
  },
  weather: (fx, at) => {
    fx.mote(at, false);
  },
  grow,
};
