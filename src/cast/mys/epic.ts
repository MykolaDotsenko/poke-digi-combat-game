import * as THREE from 'three/webgpu';
import { clamp, dial, ease, loft, ramp, type Epic } from '../../render/epic/kit';

/** She runs round the tree so fast that the whole autumn runs after her: leaves, cones and amber in one golden whirl. */
const TALL = 5.4,
  N = 110;
const wide = (t: number) => 0.42 + 1.75 * t ** 1.5;
const TINTS = ['#ffb02e', '#ff7a1c', '#ffd75a', '#d8491c', '#fff0b8', '#9fc64a'];
export default {
  body: { gather: 'whisper', wind: 'riseW', blows: ['rise2'], hold: true },
  // Mischief from one ear to the other.
  face: {
    gather: { low: 0.3, tilt: 0.6, smile: 0.9, ears: 1 },
    shout: { wide: 0.9, tilt: 0.7, smile: 0.5, ears: 0.7, gape: 10 },
    blow: { low: 0.3, tilt: 1, snarl: 0.8, ears: -0.6, gape: 5 },
    after: { up: 0.3, low: 0.56, smile: 1, ears: 1, gape: 7 },
    meets: 'dread',
  },
  view: { y: 2.8, z: 14.4, ahead: 0.3 },
  make(kit) {
    const group = new THREE.Group(),
      whirl = new THREE.Group(),
      gone = dial(),
      shells = [
        { r: 1.12, thin: 1, wind: [1.7, 0.6], speed: 3.4, k: { core: '#ffc65a', mid: '#e8861e', deep: '#8a3410' } },
        { r: 0.84, thin: 0.8, wind: [1.4, 0.8], speed: 5, k: { core: '#ffe9a0', mid: '#ffb02e', deep: '#c85a16' } },
        { r: 0.34, thin: 0.55, wind: [1, 0.5], speed: 7, k: { core: '#fff6d8', mid: '#ffd76a', deep: '#f09a2a' } },
      ].map(({ r, thin, wind, speed, k }, i) => {
        const g = loft([[0, 0], [0.12, TALL * 0.33], [-0.1, TALL * 0.66], [0.1, TALL]], (t) => wide(t) * r, 1, 40, 30), // prettier-ignore
          m = kit.mesh(g, kit.stream({ gone, thin, wind: wind as [number, number], speed, soft: 0.15 }, k, false), 4 + i);
        whirl.add(m);
        return m;
      }),
      // one bright band winds round it from the floor to the clouds
      band = kit.mesh(
        loft(
          Array.from({ length: 60 }, (_, i) => {
            const t = i / 59,
              a = t * Math.PI * 9;
            return [Math.cos(a) * wide(t) * 1.02, t * TALL, Math.sin(a) * wide(t) * 1.02] as const;
          }),
          (t) => 0.02 + 0.07 * Math.sin(t * Math.PI),
          1,
          260,
          6,
        ),
        kit.body({ lit: 1, veins: 0, gone }),
        7,
      ),
      shape = new THREE.Shape();
    shape.moveTo(0, -0.17);
    shape.bezierCurveTo(0.15, -0.1, 0.13, 0.08, 0, 0.2);
    shape.bezierCurveTo(-0.13, 0.08, -0.15, -0.1, 0, -0.17);
    const flat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, fog: false });
    flat.opacityNode = kit.fade;
    const leaves = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 6), flat, N),
      o = new THREE.Object3D();
    leaves.frustumCulled = false;
    leaves.renderOrder = 5;
    for (let i = 0; i < N; i++) leaves.setColorAt(i, new THREE.Color(TINTS[i % TINTS.length]).multiplyScalar(1.1));
    whirl.add(band, leaves);
    group.add(whirl);
    return {
      group,
      pose({ n, end, time }) {
        const up = ease(ramp(n, -12, 16)),
          far = 0.6 + 0.09 * Math.max(0, n),
          off = ramp(n, end + 4, 14);
        whirl.visible = n > -12 && off < 1;
        whirl.position.set(far, 0, 0);
        whirl.scale.set(up * (1 + off * 0.7), up * (0.75 + 0.25 * clamp(n / end)) * (1 + off * 0.3), up * (1 + off * 0.7));
        whirl.rotation.z = -0.07 + 0.05 * Math.sin(time * 5);
        gone.value = off;
        shells.forEach((m, i) => (m.rotation.y = -time * (7 + i * 4)));
        band.rotation.y = -time * 11;
        for (let i = 0; i < N; i++) {
          const t = (i * 0.618 + time * (0.35 + (i % 5) * 0.07)) % 1,
            a = i * 2.4 - time * (9 - 3 * t),
            r = wide(t) * (1.08 + 0.3 * Math.sin(i * 7.1)) * (1 + off);
          o.position.set(Math.cos(a) * r, t * TALL, Math.sin(a) * r);
          o.rotation.set(i + time * 6, a, i * 1.3 + time * 5);
          o.scale.setScalar((1 + (i % 4) * 0.3) * Math.sin(t * Math.PI) ** 0.4);
          o.updateMatrix();
          leaves.setMatrixAt(i, o.matrix);
        }
        leaves.instanceMatrix.needsUpdate = true;
      },
      tick({ n, end, k, fx, x, d, calm }) {
        if (calm > 0 && calm < 1) {
          fx.leaves(x + (Math.random() - 0.5) * 4, 0.3, 2, 2 + calm * 2);
          if (Math.random() < 0.3) fx.needles(x, 0.5 + calm * 2, 3, 4);
        }
        if (n < -6 || n > end + 4) return;
        const at = x + d * (0.6 + 0.09 * Math.max(0, n));
        k.shake = Math.max(k.shake, 0.07);
        if (n % 3 === 0) fx.dust(at, 4, 1.8);
        if (n % 4 === 0) fx.needles(at, 0.6 + Math.random() * 3, 5, 6);
        if (n === end) {
          fx.amber(at, 1.6, 40, d, 10);
          fx.leaves(at, 2.4, 40, 7);
          fx.crash(at, 'resin');
          k.hop(3.4);
        }
      },
    };
  },
} satisfies Epic;
