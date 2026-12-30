import * as THREE from 'three/webgpu';
import { clamp, ease, loft, out3, ramp, type Epic } from '../../render/epic/kit';
import {
  abs,
  float,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalView,
  positionLocal,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { clock, type N } from '../../render/fx/pool';

/** Eight waves come and go. The ninth is the one the whole lake has been saving for. */
const TALL = 3.7,
  DEEP = 6,
  /** it stands behind the two, and we look at its cut side */ NEAR = -0.55,
  /** the slope behind, the back of the wave, its lip and the hollow under it: how far ahead, how high */ LINE = [
    [-4.2, 0.02],
    [-3.1, 0.3],
    [-2.1, 1.0],
    [-1.3, 1.95],
    [-0.5, 2.85],
    [0.35, 3.45],
    [1.15, 3.62],
    [1.8, 3.35],
    [2.05, 2.85],
    [1.86, 2.55],
    [1.4, 2.85],
    [0.8, 2.75],
    [0.32, 2.2],
    [0.14, 1.4],
    [0.3, 0.6],
    [0.75, 0.0],
  ] as const;
function hill() {
  const line = new THREE.CatmullRomCurve3(LINE.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(72),
    p: number[] = [],
    u: number[] = [],
    ix: number[] = [],
    cols = 26;
  line.forEach((o, i) => {
    for (let j = 0; j <= cols; j++) {
      const z = j / cols - 0.5,
        // lower and later towards its far end
        k = 1 - 0.4 * (0.5 - z) ** 2;
      p.push(o.x - (1 - k) * 2.4 + Math.sin(z * 17) * 0.1 * (o.y / TALL), o.y * k, NEAR - (0.5 - z) * DEEP);
      u.push(j / cols, i / (line.length - 1));
      if (i < line.length - 1 && j < cols) {
        const q = i * (cols + 1) + j;
        ix.push(q, q + cols + 1, q + 1, q + 1, q + cols + 1, q + cols + 2);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** The cut side: what one sees through the glass of an aquarium. */
function side() {
  const line = new THREE.CatmullRomCurve3(LINE.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(90);
  return new THREE.ShapeGeometry(new THREE.Shape(line.map((o) => new THREE.Vector2(o.x, o.y))));
}
export default {
  body: { gather: 'cometW', wind: 'riseW', blows: ['shot'], hold: true },
  // A child with a secret.
  face: {
    gather: { up: 0.55, low: 0.4, smile: 0.7, ears: 0.3 },
    shout: { wide: 1, tilt: 0.5, ears: 0.8, gape: 13 },
    blow: { low: 0.24, tilt: 0.75, wide: 0.3, snarl: 0.3, gape: 6 },
    after: { up: 0.4, low: 0.6, smile: 1, ears: 0.6, gape: 6 },
    meets: 'dread',
  },
  view: { y: 2.5, z: 14, ahead: 0.3 },
  make(kit) {
    const group = new THREE.Group(),
      m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, fog: false }),
      v: N = uv().y,
      p: N = positionLocal,
      n: N = mx_fractal_noise_float(vec3(p.z.mul(1.1), v.mul(13).add(clock.mul(2.6)), p.x.mul(0.4)), 3),
      // long threads of foam are drawn up the slope and into the lip
      thread: N = smoothstep(0.16, 0.02, abs(n)).mul(smoothstep(0.08, 0.3, v)),
      lip: N = smoothstep(0.17, 0.02, abs(v.sub(0.52).add(mx_noise_float(vec3(p.z.mul(3.2), clock.mul(3), 0)).mul(0.06)))),
      foot: N = smoothstep(0.16, 0, v).add(smoothstep(0.93, 1, v)),
      light: N = normalView.y.mul(0.5).add(0.5),
      inside: N = smoothstep(0.55, 0.62, v);
    let c: N = mix(kit.c('#141a5e'), kit.c('#3557c8'), smoothstep(0.35, 0.44, light.add(n.mul(0.12))));
    c = mix(c, kit.c('#6fc4ff'), smoothstep(0.72, 0.8, light.add(n.mul(0.15))).mul(0.8));
    c = mix(c, mix(kit.c('#1c2f9a'), kit.c('#8c6bff', 1.1), smoothstep(0.5, 0.95, light.add(n.mul(0.3)))), inside);
    c = c.add(kit.c(kit.paint.mid, 0.9).mul(thread)).add(kit.c('#ffffff', 1.3).mul(lip.add(foot.mul(n.mul(1.6).add(0.45).clamp(0, 1)))));
    m.colorNode = c;
    m.opacityNode = mix(float(0.94), float(1), lip)
      .mul(smoothstep(0, 0.06, v))
      .mul(kit.fade);
    // Everything in it turns towards the hollow under the lip.
    const cut = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, fog: false }),
      q: N = p.xy.sub(vec2(1.1, 2.55)),
      r: N = length(q.mul(vec2(1, 1.15))),
      // turned the more, the nearer to the middle: that is all a whirl is
      w0: N = r.mul(1.25).add(clock.mul(1.1)),
      turned: N = vec2(q.x.mul(w0.cos()).sub(q.y.mul(w0.sin())), q.x.mul(w0.sin()).add(q.y.mul(w0.cos()))),
      swirl: N = mx_fractal_noise_float(vec3(turned.mul(0.95), clock.mul(0.35)), 3),
      band: N = p.y.mul(0.27).add(swirl.mul(0.4)),
      curl: N = smoothstep(0.075, 0.0, abs(swirl)).mul(smoothstep(4.4, 0.6, r));
    let w: N = mix(kit.c('#10155a'), kit.c('#2a4fc4'), smoothstep(0.2, 0.27, band));
    w = mix(w, kit.c('#4f9df0'), smoothstep(0.5, 0.57, band));
    w = mix(w, kit.c('#a8e4ff'), smoothstep(0.86, 0.92, band));
    cut.colorNode = w.add(kit.c('#e8f6ff', 0.8).mul(curl));
    cut.opacityNode = kit.fade.mul(0.96);
    const wave = new THREE.Group(),
      edge = kit.mesh(loft(LINE.map(([x, y]) => [x, y, 0] as const), (t) => 0.05 + 0.1 * Math.sin(t * Math.PI) ** 2 + 0.035 * Math.sin(t * 70), 1, 150, 8), kit.body({ lit: 1, veins: 0 }, { core: '#ffffff', mid: '#f0faff', deep: '#a8dcff' }), 4), // prettier-ignore
      cap = kit.mesh(side(), cut, 3);
    cap.position.z = edge.position.z = NEAR;
    wave.add(kit.mesh(hill(), m, 2), cap, edge);
    group.add(wave);
    return {
      group,
      pose({ n, end, time }) {
        const up = ease(clamp((n + 14) / 16)),
          down = ramp(n, end + 2, 14);
        wave.visible = n > -14 && down < 1;
        wave.position.set(-0.7 + 0.115 * Math.max(-4, n), -0.12, 0);
        wave.scale.set(
          0.8 + 0.2 * up,
          Math.max(0.02, up * (0.75 + 0.3 * out3(ramp(n, 0, end))) * (1 - down ** 2)) * (1 + 0.02 * Math.sin(time * 9)),
          1,
        );
      },
      tick({ n, end, k, fx, x, d, calm }) {
        if (calm > 0 && calm < 1) {
          if (Math.random() < 0.6) fx.drops(x + (Math.random() - 0.5) * 7, 2, 2.4, 0.4);
          if (Math.round(calm * 78) % 19 === 4) fx.toll(x, 0.05, 2 + calm * 3, 2, true);
        }
        if (n < -8 || n > end + 6) return;
        const at = x + d * (0.6 + 0.115 * Math.max(0, n));
        k.shake = Math.max(k.shake, 0.09);
        if (n % 3 === 0) fx.splash(at, 0.8);
        if (n % 2 === 0) fx.drops(at + d * 0.8, 5, 4, 1.2);
        if (n === end) {
          fx.bell(at, 1.4, 1.6);
          for (let i = -2; i < 3; i++) fx.splash(at + i * 0.9, 1.6);
        }
      },
    };
  },
} satisfies Epic;
