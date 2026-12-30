import * as THREE from 'three/webgpu';
import { after, dial, loft, ramp, sickle, type Epic } from '../../render/epic/kit';

/** The wheel of his chariot comes off the sky for a moment and rolls through the ring, and it is noon wherever it has been. */
const R = 1.85;
export default {
  body: { gather: 'cometW', wind: 'shotW', blows: ['shot'], hold: true },
  // Joy, as if he gave a present.
  face: {
    gather: { up: 0.5, low: 0.4, tilt: -0.1, smile: 1 },
    shout: { low: 0.14, tilt: 0.3, wide: 0.2, smile: 1, gape: 28 },
    // the shield goes up first: there is a smile behind it
    call: 0.31,
    blow: { up: 0.14, low: 0.26, tilt: 0.7, smile: 0.5, gape: 7 },
    after: { up: 0.34, low: 0.5, smile: 1, gape: 8 },
    meets: 'awe',
  },
  view: { y: 2.6, z: 14, ahead: 0.3 },
  make(kit) {
    const group = new THREE.Group(),
      wheel = new THREE.Group(),
      flash = dial(),
      gold = kit.body({ lit: 0.85, veins: 0.7, scale: 1.8, flow: 0.8, flash }),
      hoop = new THREE.TorusGeometry(R, 0.2, 12, 72),
      inner = new THREE.TorusGeometry(R * 0.62, 0.09, 10, 56),
      hub = new THREE.SphereGeometry(0.42, 24, 16);
    wheel.add(kit.mesh(hoop, gold, 4), kit.mesh(hoop, kit.halo(0.22, 0.5), 3), kit.mesh(inner, gold, 4), kit.mesh(hub, gold, 5));
    const spoke = loft([[0.3, 0], [0.8, 0.2], [1.3, -0.12], [R, 0]], (t) => 0.11 - 0.04 * Math.sin(t * Math.PI), 0.8, 18, 8), // prettier-ignore
      ray = sickle([R + 0.25, 0], [R + 1.35, 0.35], 0.16, 0.34),
      small = sickle([R + 0.25, 0], [R + 0.8, 0.2], 0.1, 0.24),
      fire = kit.tear({}, 0.95);
    for (let i = 0; i < 8; i++) {
      const s = kit.mesh(spoke, gold, 4);
      s.rotation.z = (i / 8) * Math.PI * 2;
      wheel.add(s);
    }
    const rays = new THREE.Group();
    for (let i = 0; i < 24; i++) {
      const s = kit.mesh(i % 2 ? small : ray, fire, 3);
      s.rotation.z = (i / 24) * Math.PI * 2;
      rays.add(s);
    }
    wheel.add(rays);
    const tilt = new THREE.Group();
    tilt.add(wheel);
    group.add(tilt);
    return {
      group,
      pose({ n, end, time }) {
        // it rises over his shoulder, waits, and rolls
        const up = ramp(n, -20, 13),
          far = 0.128 * Math.max(0, n),
          gone = ramp(n, end + 5, 12);
        tilt.visible = n > -20 && gone < 1;
        tilt.position.set(
          -0.9 + 1.1 * ramp(n, -7, 7) + far,
          1.1 + 2.5 * Math.sin(up * 1.5) - (1.55 - 0) * ramp(n, -6, 6) ** 2 + 0.06 * after(n, 0, 6),
          0.05,
        );
        tilt.rotation.y = 0.5 - 0.22 * ramp(n, 0, end);
        wheel.rotation.z = -far / R - (n < 0 ? time * 2.4 : 0) * 1;
        tilt.scale.setScalar(Math.max(0.01, (0.25 + 0.75 * up) * (1 + 0.5 * gone)));
        rays.scale.setScalar(1 + 0.05 * Math.sin(time * 23) + 0.1 * after(n, end, 5));
        flash.value = Math.max(after(n, end, 5), n < 0 ? 0.2 : 0);
      },
      tick({ n, end, k, fx, x, d, calm, hand }) {
        if (calm > 0 && calm < 1) {
          fx.glints(x + (Math.random() - 0.5) * 6, 1 + Math.random() * 3, 2, 2);
          if (Math.round(calm * 78) % 26 === 6) fx.dawn(x + d * (hand.x + 0.2), hand.y + 1, 1.9 + calm * 1.5, 0.7, -1.9);
        }
        if (n < 0 || n > end + 6) return;
        const at = x + d * (0.2 + 0.128 * n);
        k.shake = Math.max(k.shake, 0.08);
        if (n % 3 === 0) fx.hoof(at, d, 1.4);
        if (n % 4 === 0) fx.glints(at, 1.8, 6, 6);
        if (n === end) {
          fx.crash(at, 'sun');
          fx.dawn(at, 2, 5, 0.8, -0.4);
          fx.noon(at, 1.5, 0.8);
          fx.bow(at, 5, 1.6);
          k.hop(3.4);
        }
      },
    };
  },
} satisfies Epic;
