import * as THREE from 'three/webgpu';
import { PALETTE } from '../../render/fx/pool';
import { least, type Desk } from '../../render/desk';
import type { Show } from '../../render/show';
import type { Deed } from '../../sim/boss';

const P = PALETTE.amber,
  spot = new THREE.Vector3();
/** Earth thrown up where something large goes through the floor. */
const burst = (k: Desk, x: number, n: number) => {
  k.fx.debris(x, n);
  k.fx.debris(x - 0.8, Math.round(n / 2));
  k.fx.debris(x + 0.8, Math.round(n / 2));
  k.fx.dust(x, n, 2.2);
};

export const mole: Show = {
  size: 1.5,
  jump: 0,
  land: ({ fx }, x) => fx.dust(x, 12, 1.6),
  fall(k, x) {
    burst(k, x, 12);
    least(k, 'shake', 0.3);
  },
  hush() {},
  always({ k, w, f, x }) {
    // Every step of his is a small landslide.
    if (f.state === 'walk' && f.t % 22 === 8) {
      k.fx.dust(x + f.facing * 0.7, 5, 1.1);
      least(k, 'shake', 0.045);
    }
    for (const s of w.shots)
      if (s.owner === 1 && s.element === 'amber' && w.tick % 2 === 0 && !w.freeze) {
        const at = s.x / 1000;
        k.fx.gush(at, 0.1, 0.1, 2, 3.2, [P.mid, P.deep], 0.5);
        if (w.tick % 6 === 0) {
          k.fx.debris(at, 2);
          k.fx.scar(at, 0.1, 0.9, 0.12, P.deep, 0.7, Math.random() - 0.5);
        }
      }
  },
  moves: {
    bite({ k, f, st, n, x, d, rig }) {
      // the light rises into his throat: that is the sign
      if (st === 0 && f.t > 6 && f.t % 2 === 0) k.fx.gather(rig.mouth, 'amber', f.t / 32);
      if (st === 0 && f.t === 8) k.fx.shock(rig.core.x, rig.core.y, P.mid, 1.7, 0.5);
      if (!n) {
        k.fx.shock(x + d * 2.1, 0.9, P.core, 1.5, 0.22);
        least(k, 'shake', 0.12);
      }
    },
    swipe({ k, n, x, d }) {
      if (n >= -2 && n < 4) k.fx.dust(x + d * (1 + n * 0.3), 4, 1.2);
      if (!n) k.fx.scar(x + d * 1.5, 0.12, 1.5, 0.09, P.deep, 0.9, 0.2);
    },
    kick({ k, n, x, d }) {
      if (!n) {
        k.fx.debris(x - d * 1.6, 8);
        k.fx.dust(x - d * 1.6, 9, 1.5);
        least(k, 'shake', 0.1);
      }
    },
    wave({ k, f, st, n, x, d }) {
      if (st === 0 && f.t === 26) k.fx.dust(x, 8, 1.3);
      if (!n) {
        burst(k, x + d * 1.2, 10);
        k.fx.shock(x + d * 1.2, 0.05, P.mid, 3, 0.4, true);
        least(k, 'shake', 0.34);
        least(k, 'punch', 0.4);
      }
    },
    rush({ k, f, st, x, d, rig }) {
      if (st === 0 && f.t % 8 === 0) k.fx.dust(rig.hand.x, 5, 1.2);
      if (st === 0 && f.t === 12) k.fx.shock(rig.mouth.x, rig.mouth.y, P.mid, 1.3, 0.4);
      if (st === 1) {
        if (f.t % 2 === 0) k.fx.dust(x - d * 0.6, 4, 1.8);
        if (f.t % 3 === 0) k.fx.debris(x - d * 0.3, 3);
        least(k, 'shake', 0.07);
      }
    },
    stuck({ k, f, rig }) {
      if (f.t % 37 === 12) {
        k.fx.debris(rig.mouth.x, 4);
        least(k, 'shake', 0.05);
      }
    },
    sink({ k, f, m, x }) {
      if (f.t > 6 && f.t < m.startup && f.t % 4 === 0) k.fx.debris(x + f.facing * 0.7, 4);
      if (f.t >= m.startup && f.t % 3 === 0) {
        k.fx.debris(x, 2);
        k.fx.dust(x, 3, 0.8);
        least(k, 'shake', 0.04);
      }
    },
    surface({ k, f, m, n, x }) {
      if (n < 0) {
        // the floor swells and glows under the place he has chosen
        const u = f.t / m.startup;
        if (f.t % 3 === 0) {
          k.fx.scar(x, 0.1, 0.8 + u * 1.4, 0.1 + u * 0.1, P.mid, 0.5, Math.random() * 3);
          k.fx.gush(x, 0.05, 0.1, 2, 1.5 + u * 3, [P.mid, P.deep], 1.4);
        }
        if (f.t % 9 === 0) k.fx.shock(x, 0.05, P.mid, 1.6 + u, 0.35, true);
        least(k, 'shake', 0.05 + u * 0.08);
      }
    },
    gorge({ k, f, rig }) {
      if (f.t > 24 && f.t % 5 === 0) k.fx.gather(rig.core, 'amber', 0.5);
      if (f.t > 24 && f.t % 24 === 0) k.fx.shock(rig.core.x, rig.core.y, P.mid, 1.4, 0.5);
    },
    belch({ k, n, f, rig }) {
      if (n < 0 && f.t % 2 === 0) k.fx.gather(rig.core, 'amber', 0.9);
    },
  },
  cues: {},
  finale() {},
  film: ({ ax, vx, far }) => ({ x: (ax + vx) / 2, y: 1.8, z: 10 * far, turn: 0, up: 0, rate: 7 }),
  pause: { attack: [0.6, 1.4, 8], form: [0.6, 1.4, 8], air: 0 },
  rite: { light: P.mid, sign() {}, down() {} },
};

/** What his mind reports, as pictures: `x`, `y` in metres. */
export const deeds: Partial<Record<Deed, (k: Desk, x: number, y: number, much: number) => void>> = {
  // where a step has been heard, a ring in the dust: the player learns what gives him away
  hear: ({ fx }, x, _, much) => {
    if (much > 0.7) fx.shock(x, 0.04, P.deep, 1.1, 0.35, true);
  },
  gulp({ fx }, x, y, much) {
    fx.motes(x, x + (Math.random() - 0.5), 'amber');
    fx.shock(x, y, P.mid, 0.5 + much * 0.9, 0.24);
  },
  grow(k, x, y) {
    k.fx.shock(x, y, P.mid, 3, 0.7);
    k.fx.shock(x, 0.05, P.deep, 4, 0.8, true);
    k.fx.dust(x, 14, 1.8);
    least(k, 'shake', 0.2);
  },
  glut(k, x, y) {
    k.fx.shatter(x, y, P.mid);
    k.fx.shock(x, y, P.core, 3.4, 0.5);
    k.fx.shock(x, 0.05, P.mid, 4, 0.6, true);
    least(k, 'shake', 0.3);
    least(k, 'punch', 0.9);
    least(k, 'bolt', 0.7);
    k.hop(3);
  },
  hiccup({ fx }, x, y) {
    fx.shock(x, y + 0.5, P.mid, 0.9, 0.3);
    fx.gush(x, y + 0.4, 0.4, 5, 2.4, [P.core, P.mid], 0.4);
  },
  belch(k, x, y) {
    k.fx.shock(x, y, P.core, 5.4, 0.5);
    k.fx.shock(x, 0.05, P.mid, 6.4, 0.7, true);
    for (const s of [-1, 1]) k.fx.gush(x + s, y * 0.5, 0.2, 14, 6, [P.core, P.mid], 1);
    k.fx.dust(x, 22, 2.8);
    least(k, 'shake', 0.42);
    least(k, 'punch', 0.7);
    least(k, 'bolt', 0.8);
  },
  shrug({ fx }, x, y) {
    fx.block(x, y);
    fx.dust(x, 5);
  },
  drain({ fx }, x, y) {
    fx.gather(spot.set(x, y, 0.2), 'amber', 1);
    fx.motes(x, x, 'amber');
    fx.shock(x, y, P.mid, 1.4, 0.34);
  },
  rap(k, x, _, much) {
    k.fx.shock(x, 0.05, P.mid, 1.4 + much * 2.4, 0.5, true);
    k.fx.debris(x, Math.round(3 + much * 6));
    least(k, 'shake', 0.1 + much * 0.16);
    if (much > 0.9) least(k, 'bolt', 0.4);
  },
  crash(k, x, y) {
    k.fx.shatter(x, y, '#c9a27a');
    burst(k, x, 14);
    least(k, 'shake', 0.55);
    least(k, 'punch', 0.9);
    least(k, 'bolt', 0.8);
    k.hop(3.2);
  },
  sink(k, x) {
    burst(k, x, 12);
    least(k, 'shake', 0.16);
  },
  surface(k, x) {
    burst(k, x, 22);
    k.fx.shock(x, 0.05, P.mid, 4.4, 0.5, true);
    k.fx.gush(x, 0.1, 0.1, 22, 7, [P.mid, P.deep], 1.8);
    least(k, 'shake', 0.45);
    least(k, 'punch', 0.7);
    least(k, 'bolt', 0.6);
    k.hop(3);
  },
};
