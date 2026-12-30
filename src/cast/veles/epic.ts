import * as THREE from 'three/webgpu';
import { after, back, dial, loft, ramp, type Epic } from '../../render/epic/kit';

/** The forest has a crown, and nobody has ever seen all of it: it lies under the ground and lifts its head once in a hundred years. */
type P = readonly [number, number, number?];
const BEAM: P[] = [[0.5, -0.6], [1.35, 0.5], [1.95, 1.7], [1.8, 3], [1.25, 4.2], [1.05, 5.1]], // prettier-ignore
  TINES: { at: P[]; late: number; r: number }[] = [
    { at: [[1.0, 0.1], [0.75, 0.75, 0.55], [0.1, 1.3, 0.75], [-0.15, 1.75, 0.7]], late: 0, r: 0.15 }, // prettier-ignore
    { at: [[1.62, 1.05], [2.45, 1.35, -0.1], [2.95, 2.05, 0], [3.05, 2.7, 0.1]], late: 1, r: 0.15 }, // prettier-ignore
    { at: [[1.94, 2.05], [1.35, 2.5, 0.35], [0.72, 2.75, 0.4], [0.42, 3.15, 0.3]], late: 2, r: 0.14 }, // prettier-ignore
    { at: [[1.8, 2.9], [2.5, 3.5, 0.05], [2.75, 4.2, 0.1], [2.6, 4.8, 0.1]], late: 3, r: 0.13 }, // prettier-ignore
    { at: [[1.35, 3.9], [0.8, 4.3, 0.1], [0.45, 4.85, 0.1]], late: 3.4, r: 0.1 }, // prettier-ignore
  ];
export default {
  body: { gather: 'callW', wind: 'crownW', blows: ['crown'], hold: true },
  // He has known the end of it for a hundred years.
  face: {
    gather: { up: 0.44, low: 0.42, tilt: 0.2, smile: 0.9 },
    shout: { up: 0.12, low: 0.26, tilt: 0.8, wide: 0.12, smile: 0.5, gape: 26 },
    blow: { up: 0.2, low: 0.34, tilt: 0.85, smile: 0.5, gape: 4 },
    after: { up: 0.52, low: 0.5, tilt: 0.1, smile: 1 },
    meets: 'proud',
  },
  view: { y: 2.8, z: 14.6 },
  make(kit) {
    const group = new THREE.Group(),
      crown = new THREE.Group(),
      flash = dial(),
      bark = { core: '#f2ffc8', mid: '#b6ee5c', deep: '#6a4a26' },
      grows: { g: ReturnType<typeof dial>; late: number }[] = [],
      sides = [1, -1].map((s) => {
        const side = new THREE.Group(),
          put = (at: readonly P[], r: number, late: number) => {
            const g = dial(),
              geo = loft(at, (t) => r * (1 - t) ** 0.62 * (1 + 0.16 * Math.sin(t * 23)) + 0.012, 0.85, 34, 9);
            grows.push({ g, late });
            side.add(kit.mesh(geo, kit.body({ grow: g, lit: 0.25, veins: 1.2, scale: 1.7, flow: 0.9, flash }, bark), 4));
            side.add(kit.mesh(geo, kit.halo(0.1, 0.34, { grow: g }), 3));
          };
        put(BEAM, 0.4, 0);
        for (const t of TINES) put(t.at, t.r, t.late);
        side.scale.x = s;
        crown.add(side);
        return side;
      });
    group.add(crown);
    return {
      group,
      pose({ n, gap, end, foe }) {
        crown.position.set(Math.min(4, Math.max(1.6, foe)), 0, 0);
        for (const { g, late } of grows) g.value = back(ramp(n, -6 + late * gap, late ? 9 : 14));
        const grip = ramp(n, end - 8, 8) ** 2,
          toss = after(n, end, 9) * (n >= end ? 1 : 0);
        sides.forEach((s, i) => (s.rotation.z = (i ? 1 : -1) * (0.13 * (1 - grip) - 0.12 * grip + 0.34 * toss)));
        crown.position.y = -0.5 + 0.5 * ramp(n, -6, 10) + 0.5 * toss - 5 * ramp(n, end + 14, 14) ** 2;
        crown.scale.setScalar(0.92 + 0.1 * grip + 0.08 * toss);
        flash.value = after(n, end, 6) * 0.8;
      },
      tick({ n, gap, end, k, fx, x, fx0, calm }) {
        if (calm > 0 && calm < 1) {
          if (Math.random() < 0.4) fx.stir(x + (Math.random() - 0.5) * 7, calm);
          if (Math.random() < 0.5) fx.leaves(x + (Math.random() - 0.5) * 5, 0.4, 2, 2.4);
        }
        if (n < -8 || n > end + 8) return;
        if (n % 2 === 0) fx.leaves(fx0 + (Math.random() - 0.5) * 4, 0.6 + Math.random() * 3.4, 2, 2);
        if (n >= 0 && n <= end && n % gap === 0) {
          fx.thicket(fx0 + (Math.random() - 0.5) * 1.6, 0.4, 0.7);
          fx.debris(fx0, 9);
          fx.dust(fx0, 8, 2);
          k.shake = Math.max(k.shake, 0.2);
        }
        if (n === end) {
          fx.crash(fx0, 'root');
          fx.leaves(fx0, 2, 40, 7);
          k.hop(3.2);
        }
      },
    };
  },
} satisfies Epic;
