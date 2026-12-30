import * as THREE from 'three/webgpu';
import { after, dial, loft, plate, ramp, sickle, type Epic } from '../../render/epic/kit';

/** The hammer that made the sky. Three blows, and the ring is its anvil: whoever stands on the floor is on the anvil, too. */
const HEAD = [
  // a smith's hammer: one flat face, and a wedge at the other end
  [-1.95, -0.16],
  [-2.0, 0],
  [-1.95, 0.16],
  [-1.0, 0.56],
  [-0.45, 0.62],
  [0.4, 0.62],
  [0.62, 0.5],
  [0.95, 0.5],
  [1.0, 0.72],
  [1.42, 0.72],
  [1.5, 0.6],
  [1.5, -0.6],
  [1.42, -0.72],
  [1.0, -0.72],
  [0.95, -0.5],
  [0.62, -0.5],
  [0.4, -0.62],
  [-0.45, -0.62],
  [-1.0, -0.56],
] as const;
export default {
  body: { gather: 'trickW', wind: 'crownW', blows: ['crown', 'crown', 'pound'] },
  // A smith who watches the colour of the iron.
  face: {
    gather: { up: 0.3, low: 0.36, tilt: 0.8 },
    shout: { up: 0.2, low: 0.24, tilt: 1, snarl: 0.5, gape: 32 },
    blow: { up: 0.16, low: 0.34, tilt: 1, snarl: 0.8, gape: 5 },
    after: { up: 0.44, low: 0.3, tilt: 0.2, smile: 0.6, gape: 4 },
    meets: 'brace',
  },
  view: { y: 2.9, z: 14.8 },
  make(kit) {
    const group = new THREE.Group(),
      hang = new THREE.Group(),
      flash = dial(),
      glow = dial(),
      iron = kit.body({ lit: 0.34, veins: 1.6, scale: 1.7, flow: 0.4, flash }, { core: '#ffe9a8', mid: '#ff8526', deep: '#5e2a22' }),
      wood = kit.body({ lit: 0.24, veins: 0.4, scale: 1.2, flash }, { core: '#fff0c8', mid: '#ffb066', deep: '#6a3a22' }),
      head = kit.mesh(plate(HEAD, 1.15, 0.1), iron, 4),
      haft = kit.mesh(loft([[0, 0.5], [0, 1.8], [0, 3.2], [0, 4.6]], (t) => 0.17 + (t > 0.94 ? 0.06 : 0)), wood, 4), // prettier-ignore
      sign = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const p = kit.mesh(sickle([0.1, 0], [0.5, 0.12], 0.06, 0.13), kit.tear({ grow: glow }, 1), 6);
      p.rotation.z = (i / 8) * Math.PI * 2;
      sign.add(p);
    }
    sign.position.z = 0.7;
    hang.add(head, kit.mesh(head.geometry, kit.halo(0.16, 0.5), 3), haft, sign);
    group.add(hang);
    return {
      group,
      pose({ n, gap, end, foe }) {
        const i = Math.max(0, Math.min(2, Math.floor((n + gap * 0.62) / gap))),
          at = i * gap,
          // up in a circle, and straight down
          lift = n < at ? 1 - ramp(n, at - 6, 6) ** 2.4 : n > end ? ramp(n, end + 16, 16) : ramp(n, at + 4, gap * 0.4) * 0,
          up = n < 0 ? 5.4 : 2.8 + i * 0.7,
          jump = n >= at ? 0.28 * Math.sin(Math.min(1, (n - at) / 7) * Math.PI) : 0,
          x = [1.1, Math.max(1.4, foe * 0.8), Math.max(1.6, foe)][i];
        hang.visible = n > -26 && n < end + 32;
        hang.position.set(x - 0.1, 1.62 + lift * up + jump, -0.85);
        hang.rotation.z = Math.PI / 2 - 0.12 + lift * 0.5 - jump * 0.25;
        hang.rotation.y = -0.3;
        hang.scale.set(-1.05 - i * 0.14, 1.05 + i * 0.14, 1.05 + i * 0.14);
        glow.value = (i + 1) / 3;
        flash.value = Math.max(after(n, at, 3) * (n >= at ? 0.3 : 0), i * 0.08);
      },
      tick({ n, gap, k, fx, x, d, calm, foe }) {
        if (calm > 0 && calm < 1) {
          fx.embers(x + (Math.random() - 0.5) * 6, 0.3, 2, 1.4);
        }
        if (n < 0 || n % gap || n > 2 * gap) return;
        const i = n / gap,
          at = x + d * [1.1, Math.max(1.4, foe * 0.8), Math.max(1.6, foe)][i];
        fx.clang(at, 0.4, 1.4 + i * 0.6);
        fx.sparks(at, 0.3, 26 + i * 14, 11 + i * 3);
        for (let r = 1; r < 4; r++) fx.shock(at, 0.05, r % 2 ? kit.paint.mid : kit.paint.core, 3.4 * r, 0.3 + r * 0.14, true);
        for (let s = -4; s < 5; s++) if (s) fx.dust(at + s * 1.2, 3, 1);
        fx.debris(at, 12 + i * 6);
        k.shake = Math.max(k.shake, 0.32 + i * 0.12);
        k.hop(2.4 + i * 0.6);
        if (i > 1) {
          fx.crash(at, 'forge');
          fx.pillar(at, 4, 1.5);
        }
      },
    };
  },
} satisfies Epic;
