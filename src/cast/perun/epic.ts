import * as THREE from 'three/webgpu';
import { after, dial, ease, loft, plate, ramp, sickle, type Epic } from '../../render/epic/kit';

/** An axe the size of an oak falls out of the thundercloud, stands in the floor, and then the lightning strikes its butt. */
const BLADE = [
  [0.16, 0.42],
  [0.62, 0.5],
  [1.06, 0.98],
  [1.34, 1.32],
  [1.5, 0.72],
  [1.54, 0],
  [1.5, -0.72],
  [1.34, -1.32],
  [1.02, -0.86],
  [0.6, -0.42],
  [0.16, -0.36],
  [-0.2, -0.34],
  [-0.52, -0.26],
  [-0.62, 0],
  [-0.52, 0.3],
  [-0.2, 0.4],
] as const;
export default {
  body: { gather: 'trickW', wind: 'crownW', blows: ['crown', 'roar'] },
  // Anger as clean as lightning.
  face: {
    gather: { up: 0.36, low: 0.3, tilt: 0.95 },
    shout: { up: 0.22, low: 0.2, tilt: 1, snarl: 0.6, gape: 34 },
    blow: { low: 0.24, tilt: 1, wide: 0.25, snarl: 0.8, gape: 9 },
    after: { up: 0.32, low: 0.2, tilt: 0.5, smile: 0.4 },
    meets: 'brace',
  },
  view: { y: 2.9, z: 14.8 },
  make(kit) {
    const group = new THREE.Group(),
      axe = new THREE.Group(),
      flash = dial(),
      iron = kit.body({ lit: 0.5, veins: 1.1, scale: 1.5, flow: 1.2, flash }, { core: '#ffffff', mid: '#ffe27a', deep: '#4d5fae' }),
      wood = kit.body({ lit: 0.3, veins: 0.9, scale: 1.1, flow: 1.6, flash }, { core: '#fff3c8', mid: '#ffc25a', deep: '#8a4a1e' }),
      head = kit.mesh(plate(BLADE, 0.34, 0.09), iron, 4),
      haft = kit.mesh(loft([[0, -0.5], [0.06, 1.2], [-0.04, 2.6], [0.02, 4.1]], (t) => 0.13 + 0.04 * Math.sin(t * 9) ** 2 + (t > 0.95 ? 0.07 : 0)), wood, 4), // prettier-ignore
      edge = kit.mesh(sickle([1.42, 1.36], [1.42, -1.36], 0.2, 0.2), kit.tear({}), 6),
      // the six petals of the thunder sign burn in the cheek of the blade
      sign = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const p = kit.mesh(sickle([0, 0], [0, 0.34], 0, 0.17), kit.tear({}, 1), 6);
      p.rotation.z = (i / 6) * Math.PI * 2;
      sign.add(p);
    }
    sign.position.set(0.72, 0, 0.3);
    axe.add(head, kit.mesh(head.geometry, kit.halo(0.14, 0.5), 3), haft, kit.mesh(haft.geometry, kit.halo(0.09, 0.4), 3), edge, sign);
    // the haft points back at the one who sent it
    axe.scale.x = -1;
    const hang = new THREE.Group();
    hang.add(axe);
    group.add(hang);
    return {
      group,
      pose({ n, mark, gap, end, time }) {
        const fall = ramp(n, -7, 7) ** 2.6,
          deep = after(n, 0, 5);
        hang.visible = n > -22;
        hang.position.set(
          mark + 0.75 - 1.6 * (1 - fall),
          7.6 - 6.35 * fall + (n < -7 ? 0.12 * Math.sin(time * 14) : 0) - 0.14 * (n >= 0 ? deep : 0),
          -0.35,
        );
        // over the head at first; the head of the axe comes down first, the haft stays up
        hang.rotation.z = 0.86 + 1.1 * (1 - ease(ramp(n, -20, 20))) + 0.05 * (n >= 0 ? deep : 0) * Math.sin(n * 1.7);
        hang.scale.setScalar(1.36 + 0.08 * (n >= gap ? after(n, gap, 6) : 0));
        sign.rotation.z = time * 1.4;
        flash.value = Math.max(after(n, 0, 2) * 0.35 * (n >= 0 ? 1 : 0), after(n, gap, 3) * 0.6, n < -7 ? 0.2 : 0);
        void end;
      },
      tick({ n, gap, k, fx, mx, x, calm }) {
        if (calm > 0 && calm < 1) {
          fx.loom(x + (Math.random() - 0.5) * 8, calm);
          if (Math.random() < 0.12 * calm) fx.thunder(x + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3), 0.6);
        }
        if (n < 0 && n > -24 && n % 2 === 0) fx.loom(mx, 1);
        if (n === 0) {
          fx.crater(mx, 'thunder');
          fx.fissure(mx, 1, true);
          fx.fissure(mx, -1, true);
          fx.debris(mx, 26);
          fx.dust(mx, 24, 2.6);
          k.shake = 0.5;
          k.hop(3);
        }
        if (n > 2 && n < gap && n % 5 === 0) fx.jolt(mx + (Math.random() - 0.5) * 2, 0.4, false);
        if (n === gap) {
          for (const s of [-2.6, -1.3, 0, 1.3, 2.6]) fx.thunder(mx + s, s ? 0.9 : 2);
          fx.crash(mx, 'thunder');
          k.bolt = 1;
          k.hop(3.6);
        }
      },
    };
  },
} satisfies Epic;
