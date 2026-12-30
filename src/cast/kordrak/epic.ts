import * as THREE from 'three/webgpu';
import { after, dial, loft, out3, ramp, type Epic } from '../../render/epic/kit';

/** A mountain has one breath, and it lasts from one end of the ring to the other. */
const LONG = 10.5;
export default {
  body: { gather: 'inhale', wind: 'shotW', blows: ['shot'], hold: true },
  // A slow anger, and tired of it afterwards.
  face: {
    gather: { up: 0.5, low: 0.3, tilt: 0.7, ears: -0.3 },
    shout: { low: 0.1, tilt: 1, snarl: 1, ears: -0.8, wide: 0.7, gape: 16 },
    blow: { low: 0.3, tilt: 1, snarl: 0.9, ears: -0.8, gape: 12 },
    after: { up: 0.5, low: 0.14, tilt: 0.3, ears: -0.2, gape: 5 },
    meets: 'brace',
  },
  view: { y: 2.3, z: 13.6, ahead: 0.4 },
  beam: 5.2,
  make(kit) {
    const group = new THREE.Group(),
      jet = new THREE.Group(),
      gone = dial(),
      tube = (r0: number, r1: number) => {
        const g = loft([[0, 0], [LONG * 0.33, 0], [LONG * 0.66, 0], [LONG, 0]], (t) => r0 + (r1 - r0) * Math.min(1, t * 3.2) ** 0.7, 1, 30, 22); // prettier-ignore
        return g;
      },
      layers = [
        kit.mesh(tube(0.5, 1.5), kit.stream({ gone, thin: 0.95, wind: [2.6, 1.3], speed: 8, soft: 0.25 }, { core: '#ffb03a', mid: '#ff5a1a', deep: '#a81a10' }, false), 4), // prettier-ignore
        kit.mesh(tube(0.36, 1.05), kit.stream({ gone, thin: 0.6, wind: [2, 0.9], speed: 10, soft: 0.4 }, { core: '#ffe27a', mid: '#ff9a2a', deep: '#f0501a' }, false), 5), // prettier-ignore
        kit.mesh(tube(0.13, 0.36), kit.stream({ gone, thin: 0.1, wind: [1.2, 0.6], speed: 13, soft: 0.8 }, { core: '#fff6d8', mid: '#ffd86a', deep: '#ff9a2a' }), 6), // prettier-ignore
      ],
      rings = [0, 1, 2, 3].map(() => {
        const r = kit.mesh(new THREE.TorusGeometry(1, 0.07, 8, 40), kit.body({ lit: 1, veins: 0 }), 6);
        r.rotation.y = Math.PI / 2;
        return r;
      });
    jet.add(...layers, ...rings);
    group.add(jet);
    return {
      group,
      pose({ n, mouth, end, time }) {
        const on = out3(ramp(n, -4, 7)),
          off = ramp(n, end + 5, 9),
          wide =
            (1 - off) * (0.75 + 0.45 * ramp(n, 0, end)) * (1 + 0.05 * Math.sin(time * 61)) + 0.5 * after(n, end, 4) * (n >= end ? 1 : 0);
        jet.visible = n > -4 && off < 1;
        jet.position.set(mouth.x + 0.15, Math.max(1.05, mouth.y), 0.35);
        jet.rotation.z = -0.045;
        jet.scale.set(Math.max(0.02, on), wide, wide);
        gone.value = off * 0.9;
        rings.forEach((r, i) => {
          const u = (time * 1.5 + i / 4) % 1;
          r.position.x = 0.4 + u * LONG * 0.9;
          r.scale.setScalar((0.5 + u * 1.25) * (1 - u) ** 0.3);
        });
      },
      tick({ n, end, k, fx, x, d, mouth, hand, calm, fx0, time }) {
        if (calm > 0 && calm < 1)
          fx.inhale(new THREE.Vector3(x + d * mouth.x, mouth.y, 0.3), new THREE.Vector3(x + d * hand.x * 0.3, mouth.y - 0.6, 0.3), d, calm);
        if (n < -2 || n > end + 6) return;
        k.shake = Math.max(k.shake, 0.07);
        if (n === -2) fx.muzzle(new THREE.Vector3(x + d * mouth.x, mouth.y, 0.3), d);
        if (n % 3 === 0) fx.sear(x + d * (1.4 + ((time * 9) % 6)), d, 0.7);
        if (n % 5 === 0) fx.debris(fx0 + d * 0.5, 3);
        if (n === end) {
          fx.crater(fx0, 'ember');
          fx.pillar(fx0 + d * 0.4, 3, 1.4);
        }
      },
    };
  },
} satisfies Epic;
