import * as THREE from 'three/webgpu';
import { floor, fract, length, mx_noise_float, positionLocal, smoothstep, uv, vec3 } from 'three/tsl';
import { clock, type N } from '../../render/fx/pool';
import { after, back, clamp, dial, ease, loft, ramp, type Epic } from '../../render/epic/kit';

/** Seven stars that every beekeeper knows. When he hums to them they come down, and it turns out how large the one is they belong to. */
const STARS: readonly (readonly [number, number, number])[] = [
    [-3.6, 5.5, 0.9],
    [-2.5, 6.0, 0.75],
    [-1.5, 5.7, 0.8],
    [-0.5, 5.5, 0.7],
    [-0.2, 4.55, 0.85],
    [1.25, 4.6, 0.95],
    [1.35, 5.75, 1.1],
  ],
  LINKS = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 3],
  ] as const;
export default {
  body: { gather: 'roar', wind: 'superW', blows: ['pound', 'stamp'] },
  // He hums, and then he does not.
  face: {
    gather: { up: 0.6, low: 0.4, smile: 0.6, ears: 0.4 },
    shout: { tilt: 0.9, snarl: 0.9, wide: 0.5, ears: -0.7, gape: 17 },
    blow: { low: 0.3, tilt: 0.95, snarl: 0.9, ears: -0.8, gape: 10 },
    after: { up: 0.46, low: 0.44, smile: 0.7, ears: 0.4, gape: 4 },
    meets: 'dread',
  },
  view: { y: 3.0, z: 15.2 },
  make(kit) {
    const group = new THREE.Group(),
      sky = new THREE.Group(),
      flash = dial(),
      q: N = uv().sub(0.5).mul(2),
      r: N = length(q),
      // eight thin rays, and a heart
      star = kit.sheet(
        smoothstep(0.16, 0, r)
          .mul(1.6)
          .add(smoothstep(0.05, 0, q.x.abs()).mul(smoothstep(1, 0, q.y.abs()).pow(2)))
          .add(smoothstep(0.05, 0, q.y.abs()).mul(smoothstep(1, 0, q.x.abs()).pow(2)))
          .add(smoothstep(0.7, 0, r).pow(3).mul(0.5)),
        '#ffe9a8',
      ),
      lamps = STARS.map(([x, y, s]) => {
        const m = kit.mesh(new THREE.PlaneGeometry(1.5 * s, 1.5 * s), star, 2);
        m.position.set(x, y, -2);
        sky.add(m);
        return m;
      }),
      lines = LINKS.map(([a, b]) => {
        const grow = dial(),
          p = STARS[a],
          s = STARS[b],
          m = kit.mesh(loft([[p[0], p[1], -2.05], [(p[0] + s[0]) / 2, (p[1] + s[1]) / 2, -2.05], [s[0], s[1], -2.05]], () => 0.022, 1, 6, 5), kit.body({ grow, lit: 1, veins: 0 }), 1); // prettier-ignore
        sky.add(m);
        return grow;
      });
    // The paw is cut out of the night: stars stand in it, and honey runs along its edges.
    const cell: N = positionLocal.mul(5.5),
      seed: N = mx_noise_float(floor(cell).mul(3.7)),
      dot: N = smoothstep(0.24, 0.02, length(fract(cell).sub(0.5))).mul(smoothstep(0.08, 0.26, seed)).mul(clock.mul(5).add(seed.mul(40)).sin().mul(0.3).add(0.9)), // prettier-ignore
      fur: N = smoothstep(0.14, 0.3, mx_noise_float(vec3(positionLocal.x.mul(5), positionLocal.y.mul(1.1), positionLocal.z.mul(5)))).mul(smoothstep(1.1, 2, positionLocal.y)), // prettier-ignore
      night = kit.body(
        { lit: 0.32, veins: 0, scale: 0.9, flow: 0.3, grain: 0.05, mark: dot.max(fur.mul(0.25)).clamp(0, 1), flash },
        { core: '#fff6d0', mid: '#ffc23a', deep: '#2c2a80' },
      ),
      horn = kit.body({ lit: 1, veins: 0.2, flash }, { core: '#fffdf0', mid: '#ffd86a', deep: '#d88a1e' }),
      paw = new THREE.Group(),
      ball = new THREE.SphereGeometry(1, 28, 20),
      put = (x: number, y: number, z: number, a: number, b: number, c: number) => {
        const m = kit.mesh(ball, night, 3);
        m.position.set(x, y, z);
        m.scale.set(a, b, c);
        paw.add(m);
      };
    put(0, 0.62, 0, 1.18, 0.66, 0.95);
    paw.add(kit.mesh(loft([[0, 0.7, -0.05], [-0.25, 1.9, -0.25], [-0.75, 3.4, -0.6], [-1.4, 5.4, -1.1], [-2.6, 9, -2]], (t) => 0.86 + 0.6 * t, 0.9, 30, 18), night, 3)); // prettier-ignore
    for (let i = 0; i < 5; i++) {
      const u = i / 4 - 0.5,
        x = u * 2.3,
        z = 0.62 - Math.abs(u) * 0.5;
      put(x, 0.42 - Math.abs(u) * 0.06, z, 0.36, 0.38, 0.46);
      const claw = kit.mesh(loft([[0, 0.16, 0], [0, 0.12, 0.34], [0, -0.12, 0.62], [0, -0.42, 0.74]], (t) => 0.125 * (1 - t) ** 0.7 + 0.004, 1, 14, 9), horn, 5); // prettier-ignore
      claw.position.set(x, 0.42, z + 0.24);
      claw.rotation.y = u * 0.7;
      paw.add(claw);
    }
    paw.rotation.y = 0.35;
    group.add(sky, paw);
    return {
      group,
      pose({ n, gap, end, mark, calm, time }) {
        const lit = n < 0 && calm < 1 ? calm : 1;
        lamps.forEach((m, i) =>
          m.scale.setScalar(Math.max(0.001, back(clamp((lit - 0.12 - i * 0.09) * 7)) * (1 + 0.16 * Math.sin(time * 5 + i * 2)))),
        );
        lines.forEach((g, i) => (g.value = ease(clamp((lit - 0.18 - i * 0.09) * 9))));
        sky.position.y = 0.6 - 0.25 * after(n, 0, 6);
        const second = n > gap * 0.4,
          at = second ? gap : 0,
          up = n < at ? 1 - ramp(n, at - 6, 6) ** 2.5 : n > end + 12 ? ramp(n, end + 12, 16) : 0,
          rise = !second && n > 0 ? ease(ramp(n, 3, gap * 0.37)) : 0,
          h = Math.max(up * (second ? 3.1 : 6.4), rise * 3.1);
        paw.visible = n > -13;
        paw.position.set(mark, h - 0.02, 0.15);
        paw.scale.setScalar((second ? 1.14 : 1) * (1 + 0.05 * after(n, at, 4)));
        paw.rotation.x = -0.25 * Math.min(1, h);
        flash.value = Math.max(after(n, 0, 2) * 0.35 * (n >= 0 ? 1 : 0), after(n, end, 3) * 0.55 * (n >= end ? 1 : 0));
      },
      tick({ n, gap, end, k, fx, x, mx, calm }) {
        if (calm > 0 && calm < 1) {
          const t = Math.round(calm * 78);
          if (t % 7 === 2 && calm < 0.85) fx.glints(x + (Math.random() - 0.5) * 5, 4.6 + Math.random(), 6, 2);
          fx.swarm(x, 1.8, 1, 1.4, 0.6);
        }
        if (n !== 0 && n !== gap) return;
        const big = n === end;
        fx.crater(mx, 'honey');
        fx.dust(mx, 26, 3);
        fx.debris(mx, big ? 30 : 18);
        fx.wax(mx, 0.6, big ? 40 : 18, 0, big ? 10 : 7);
        fx.shock(mx, 0.05, kit.paint.mid, big ? 8 : 5, 0.6, true);
        k.shake = big ? 0.6 : 0.4;
        k.punch = Math.max(k.punch, 0.8);
        k.hop(big ? 3.8 : 2.8);
        if (big) {
          fx.crash(mx, 'honey');
          fx.glints(mx, 2, 50, 9);
        }
      },
    };
  },
} satisfies Epic;
