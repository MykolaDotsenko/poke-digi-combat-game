import * as THREE from 'three/webgpu';
import { smoothstep, uv } from 'three/tsl';
import { after, back, dial, loft, ramp, type Epic } from '../../render/epic/kit';

/** It opens once in a winter: a flower of ice as tall as a house, with somebody for its heart. Then it closes, and there is only snow. */
const PETAL = [
  { n: 9, tall: 1.5, lean: 0.95, w: 0.3 },
  { n: 9, tall: 2.5, lean: 0.62, w: 0.38 },
  { n: 7, tall: 3.5, lean: 0.3, w: 0.42 },
];
export default {
  body: { gather: 'draw', wind: 'riseW', blows: ['surge'], hold: true },
  // With closed eyes, and sorry about it.
  face: {
    gather: { up: 0.86, low: 0.2, tilt: -0.1 },
    shout: { up: 0.12, tilt: 0.45, wide: 0.5, ears: 0.6, gape: 9 },
    blow: { up: 0.3, low: 0.12, tilt: 0.6, ears: 0.4 },
    after: { up: 0.62, low: 0.1, tilt: -0.5 },
    meets: 'awe',
  },
  view: { y: 2.5, z: 13.6 },
  make(kit) {
    const group = new THREE.Group(),
      flower = new THREE.Group(),
      flash = dial(),
      rings = PETAL.map(({ n, tall, lean, w }, i) => {
        const g = loft([[0, 0], [0.12 * tall, tall * 0.3], [0.16 * tall, tall * 0.68], [0.02 * tall, tall]], (t) => w * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.75 * (1 - t * 0.25) + 0.012, 0.3, 14, 6).toNonIndexed(), // prettier-ignore
          mat = kit.body(
            { lit: 0.95, veins: 0.35, scale: 3.4, flow: 0.15, grain: 0.03, mark: smoothstep(0.45, 1.05, uv().y).mul(0.6), flash },
            { core: '#ffffff', mid: '#a8e6ff', deep: '#3f9be6' },
          ),
          petals = Array.from({ length: n }, (_, j) => {
            const pivot = new THREE.Group(),
              m = kit.mesh(g, mat, 4);
            pivot.rotation.y = ((j + i * 0.5) / n) * Math.PI * 2;
            m.position.x = 0.35 + i * 0.05;
            pivot.add(m);
            flower.add(pivot);
            return m;
          });
        g.computeVertexNormals();
        return { petals, lean };
      });
    group.add(flower);
    return {
      group,
      pose({ n, gap, end, mark, time }) {
        flower.position.set(mark, 0, 0);
        flower.rotation.y = time * 0.35;
        const shut = ramp(n, end - 9, 8) ** 2,
          burst = ramp(n, end, 10);
        rings.forEach(({ petals, lean }, i) => {
          const up = back(ramp(n, -7 + i * gap * 2, 11));
          petals.forEach((m, j) => {
            const late = back(ramp(n, -7 + i * gap * 2 + (j % 3) * 2, 11));
            m.visible = late > 0.02 && burst < 1;
            m.scale.setScalar(Math.max(0.01, late) * (1 + burst * 0.8));
            m.rotation.z = -(lean * up * (1 - shut) + 0.05 + burst * 0.9);
          });
        });
        flash.value = Math.max(shut * 0.35, after(n, end, 5));
      },
      tick({ n, gap, end, k, fx, x, mx, calm, hand, d }) {
        if (calm > 0 && calm < 1) {
          fx.powder(x + (Math.random() - 0.5) * 6, 3.4, (Math.random() - 0.5) * 2, 2, 1, '#eaf6ff', true);
          if (Math.random() < 0.3) fx.sky(x + d * hand.x, hand.y, false);
        }
        if (n === -10) fx.omen(mx, 1);
        if (n < -6 || n > end + 2) return;
        if (n % 3 === 0) fx.powder(mx + (Math.random() - 0.5) * 3, 0.5 + Math.random() * 3, 0.6, 3, 1.4);
        if (n >= 0 && n < end && n % gap === 0) {
          fx.splinters(mx, 1 + (n / end) * 1.2, 8, 0, 5);
          k.shake = Math.max(k.shake, 0.09);
        }
        if (n === end) {
          fx.crash(mx, 'frost');
          for (let i = 0; i < 4; i++) fx.splinters(mx + (Math.random() - 0.5) * 2, 0.6 + i * 0.8, 16, 0, 9);
          fx.powder(mx, 1.6, 0.4, 24, 3.4);
        }
      },
    };
  },
} satisfies Epic;
