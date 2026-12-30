import * as THREE from 'three/webgpu';
import { after, dial, out3, ramp, sickle, type Epic } from '../../render/epic/kit';

/** The sky is a hide, too: three times her claws go through it, and what was behind it looks out. */
const CUTS = [
  { a: [-1.9, 5.4], b: [1.7, 0.1], bend: 0.6, w: 0.34 },
  { a: [2.1, 5.2], b: [-1.6, 0.15], bend: -0.6, w: 0.34 },
  { a: [-2.6, 6.2], b: [2.3, -0.2], bend: 0.9, w: 0.62 },
] as const;
export default {
  body: { gather: 'finaleW', wind: 'riseW', blows: ['clawA', 'clawB', 'superE'] },
  // She enjoys it.
  face: {
    gather: { up: 0.3, low: 0.34, tilt: 0.9, smile: 0.4, ears: 0.2 },
    shout: { low: 0.12, tilt: 1, snarl: 1, ears: -1, wide: 0.35, gape: 24 },
    blow: { low: 0.22, tilt: 1, snarl: 1, ears: -1, gape: 7 },
    after: { up: 0.34, low: 0.34, tilt: 0.4, smile: 0.9, ears: 0.6 },
    meets: 'dread',
  },
  view: { y: 2.75, z: 14.4 },
  make(kit) {
    const group = new THREE.Group(),
      sets = CUTS.map((c, i) => {
        const g = new THREE.Group(),
          grow = dial(),
          gone = dial();
        for (let j = -1; j < 2; j++) {
          const o = j * (i > 1 ? 1.15 : 0.72),
            m = kit.mesh(
              sickle([c.a[0] + o, c.a[1] - Math.abs(j) * 0.35], [c.b[0] + o, c.b[1] + Math.abs(j) * 0.3], c.bend, c.w),
              kit.tear({ grow, gone }),
              6,
            ),
            glow = kit.mesh(sickle([c.a[0] + o, c.a[1]], [c.b[0] + o, c.b[1]], c.bend, c.w * 2.1), kit.tear({ grow, gone }, 0.09), 5);
          m.position.z = 0.75 + j * 0.05;
          glow.position.z = 0.6;
          g.add(m, glow);
        }
        group.add(g);
        return { g, grow, gone };
      });
    let struck = -1;
    return {
      group,
      pose({ n, gap, foe }) {
        sets.forEach(({ g, grow, gone }, i) => {
          const at = i * gap;
          g.visible = n > at - 4;
          g.position.x = Math.max(1.2, foe);
          grow.value = out3(ramp(n, at - 3, 5));
          gone.value = ramp(n, at + (i > 1 ? 12 : 7), 9) ** 1.6;
          const k = 1 + 0.25 * after(n, at, 3);
          g.scale.set(1, k, 1);
        });
      },
      tick({ n, gap, k, fx, fx0, x, d, calm }) {
        if (calm > 0 && calm < 1) {
          if (Math.random() < 0.5) fx.loom(x + (Math.random() - 0.5) * 7, calm);
          if (Math.random() < 0.1 + calm * 0.2) fx.thunder(x + (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 3), 0.5);
          struck = -1;
        }
        const i = Math.round(n / gap);
        if (n >= 0 && i > struck && i < 3 && n === i * gap) {
          struck = i;
          fx.scrape(new THREE.Vector3(fx0, 0.3, 0.4), d, 'storm');
          for (let j = -1; j < (i > 1 ? 2 : 1); j++) fx.thunder(fx0 + j * 1.5 + 0.7, i > 1 ? 1.2 : 0.7);
          fx.debris(fx0, 8 + i * 5);
          k.bolt = Math.max(k.bolt, 0.8);
        }
      },
    };
  },
} satisfies Epic;
