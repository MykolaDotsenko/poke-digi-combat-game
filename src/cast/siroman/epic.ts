import * as THREE from 'three/webgpu';
import { floor, fract, length, mx_fractal_noise_float, mx_noise_float, positionLocal, smoothstep, uv, vec3 } from 'three/tsl';
import { clock, type N } from '../../render/fx/pool';
import { after, clamp, dial, ease, loft, plate, ramp, sickle, type Epic } from '../../render/epic/kit';

/** He calls, and it is not the pack that answers but the night itself: a head as large as a hill rises behind him, with stars in its hide. */
type P = readonly (readonly [number, number])[];
/** Both halves of the head hang on one hinge at 0, 0; the snout looks ahead. */
const SKULL: P = [[0, 0.06], [0.9, 0.3], [1.9, 0.28], [2.75, 0.14], [3.12, 0.3], [3.2, 0.62], [2.95, 0.84], [2.2, 0.98], [1.62, 1.22], [1.2, 1.62], [0.86, 1.86], [0.72, 2.45], [0.42, 3.25], [0.05, 2.5], [-0.12, 2.12], [-0.42, 2.95], [-0.78, 2.2], [-0.95, 1.85], [-1.75, 2.15], [-1.62, 1.55], [-2.5, 1.5], [-2.05, 0.98], [-2.95, 0.62], [-2.2, 0.3], [-2.8, -0.32], [-1.9, -0.3], [-2.15, -1.0], [-1.25, -0.62], [-0.6, -0.5]], // prettier-ignore
  JAW: P = [[0, -0.02], [0.9, 0.06], [1.9, 0.0], [2.62, 0.1], [2.86, -0.06], [2.6, -0.36], [1.8, -0.52], [1.15, -0.72], [0.72, -1.35], [0.35, -0.86], [-0.15, -1.5], [-0.35, -0.8], [-0.6, -0.5]], // prettier-ignore
  /** where, how long: the upper ones, and those that meet them */ UP = [[2.72, 0.42], [2.36, 0.98], [1.92, 0.36], [1.52, 0.44], [1.14, 0.38], [0.8, 0.28]] as const, // prettier-ignore
  LOW = [[2.56, 0.78], [2.12, 0.3], [1.72, 0.38], [1.34, 0.36], [0.98, 0.28]] as const; // prettier-ignore
export default {
  body: { gather: 'trickW', wind: 'trick', blows: ['trick', 'trick', 'bite'] },
  // He says nothing before and nothing after.
  face: {
    gather: { up: 0.66, low: 0.16, tilt: 0.2, ears: 0.5 },
    shout: { up: 0.2, tilt: 0.8, snarl: 0.5, ears: -0.6, gape: 18 },
    blow: { low: 0.26, tilt: 1, snarl: 1, ears: -1, gape: 6 },
    after: { up: 0.34, low: 0.12, tilt: 0.45, ears: 0.3 },
    meets: 'keen',
  },
  view: { y: 2.75, z: 14.2 },
  make(kit) {
    const group = new THREE.Group(),
      head = new THREE.Group(),
      flash = dial(),
      open = dial(),
      cell: N = positionLocal.mul(3.4),
      seed: N = mx_noise_float(floor(cell).mul(3.7)),
      stars: N = smoothstep(0.2, 0.02, length(fract(cell).sub(0.5)))
        .mul(smoothstep(0.06, 0.24, seed))
        .mul(clock.mul(4).add(seed.mul(40)).sin().mul(0.35).add(0.8))
        .clamp(0, 1),
      // long strokes of a brush, laid back from the snout
      fur: N = smoothstep(
        0.16,
        0.3,
        mx_noise_float(vec3(positionLocal.x.mul(0.9), positionLocal.y.sub(positionLocal.x.mul(0.35)).mul(5.5), 2)),
      ).mul(smoothstep(1.4, -0.4, positionLocal.x)),
      bone = kit.body({ lit: 1, veins: 0.2, scale: 2, flash }, { core: '#ffffff', mid: '#dfe8ff', deep: '#8fa4e8' }),
      night = kit.body(
        { lit: 0.24, veins: 0.35, scale: 0.8, flow: 0.25, mark: stars.max(fur.mul(0.22)), flash },
        { core: '#f4f7ff', mid: '#9db4ff', deep: '#28307a' },
      ),
      make = (out: P, teeth: readonly (readonly [number, number])[], s: 1 | -1, y: number) => {
        const g = new THREE.Group(),
          geo = plate(out, 0.5, 0.09);
        g.add(kit.mesh(geo, night, 1), kit.mesh(geo, kit.halo(0.16, 0.5), 0));
        for (const [x, tall] of teeth) {
          const f = kit.mesh(loft([[0, 0.1], [0.05, -tall * 0.4], [0.02, -tall * 0.75], [-0.1, -tall]], (t) => (0.07 + tall * 0.11) * (1 - t) ** 0.7 + 0.004, 1, 14, 9), bone, 4); // prettier-ignore
          f.position.set(x, y, 0.2);
          f.scale.y = s;
          g.add(f);
        }
        head.add(g);
        return g;
      },
      jaw = make(JAW, LOW, -1, 0.02),
      skull = make(SKULL, UP, 1, 0.24),
      eye = kit.mesh(sickle([1.02, 1.36], [1.62, 1.02], -0.1, 0.3), kit.tear({ grow: open }), 6),
      // the moon hangs behind it all
      p: N = uv().sub(0.5).mul(2),
      r: N = length(p),
      spots: N = smoothstep(-0.1, 0.35, mx_fractal_noise_float(vec3(p.mul(1.9), 4), 4)),
      moon = kit.mesh(new THREE.PlaneGeometry(7.4, 7.4), kit.sheet(smoothstep(0.8, 0.785, r).mul(spots.mul(-0.2).add(0.6)), '#c4d2ff', 1, false), 0), // prettier-ignore
      ring = kit.mesh(new THREE.PlaneGeometry(9.6, 9.6), kit.sheet(smoothstep(1, 0.58, r).pow(2.2).mul(0.3), '#8fa4ff'), -1);
    eye.position.z = 0.42;
    skull.add(eye);
    moon.position.set(0.6, 4.3, -3.2);
    ring.position.set(0.6, 4.3, -3.3);
    head.position.z = -0.95;
    group.add(ring, moon, head);
    return {
      group,
      pose({ n, gap, end, mark, calm, time }) {
        const full = 0.4 + 0.6 * ease(clamp(n < 0 && calm < 1 ? calm * 1.3 : 1));
        moon.scale.setScalar(full);
        ring.scale.setScalar(full);
        const i = Math.max(0, Math.min(2, Math.floor((n + gap * 0.5) / gap))),
          at = i * gap,
          come = ease(ramp(n, -26, 16)),
          wide = n < at ? 1 - ramp(n, at - 4, 4) ** 2 : n > end ? 0 : ease(ramp(n, at + 4, gap * 0.4)),
          bite = n >= at ? after(n, at, 4) : 0,
          size = 1.12 + i * 0.1 + 0.06 * bite;
        head.visible = n > -26;
        head.scale.setScalar(size);
        // it comes up out of the floor, and goes a little further with every bite
        head.position.x = mark - 1.75 * size - 0.7 * (1 - come) + 0.12 * bite;
        head.position.y = 1.35 - 4.6 * (1 - come) + 0.1 * wide;
        head.rotation.z = 0.04 * wide - 0.05 * bite;
        skull.rotation.z = 0.05 + wide * (0.42 + i * 0.05) + 0.015 * Math.sin(time * 21);
        jaw.rotation.z = -0.03 - wide * 0.42;
        open.value = ramp(n, -14, 8);
        flash.value = n >= end ? after(n, end, 3) * 0.45 : 0;
      },
      tick({ n, gap, end, k, fx, x, mx, d, mouth, calm }) {
        if (calm > 0 && calm < 1) {
          const t = Math.round(calm * 78);
          if (t % 13 === 3 && t > 28) fx.howl(x + d * mouth.x, mouth.y + 0.2, d, 3, 1.6);
          fx.dusk(x + (Math.random() - 0.5) * 6, 0.4 + Math.random(), 2, 1.4);
        }
        if (n > -22 && n < end && n % 2 === 0) fx.dusk(mx - d * 3 + (Math.random() - 0.5) * 5, 0.3 + Math.random() * 1.4, 3, 1.6);
        if (n < 0 || n % gap || n > end) return;
        fx.sabres(mx, 1.4, d, 2.2 + n / end, 0.5);
        fx.shock(mx, 1.4, kit.paint.core, 3, 0.3);
        fx.dusk(mx, 1.4, 16, 6);
        k.shake = Math.max(k.shake, 0.26);
        k.punch = Math.max(k.punch, 0.5);
        if (n === end) {
          fx.crash(mx, 'pack');
          fx.dusk(mx, 1.6, 40, 9);
          k.hop(3.2);
        }
      },
    };
  },
} satisfies Epic;
