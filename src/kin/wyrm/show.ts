import * as THREE from 'three/webgpu';
import { PALETTE } from '../../render/fx/pool';
import { least, type Desk } from '../../render/desk';
import type { Show } from '../../render/show';
import type { Deed } from '../../sim/giant';

const P = PALETTE.void,
  GOLD = '#ffc860',
  LILAC = '#d9c8ff',
  spot = new THREE.Vector3();
const LIGHTS = [P.mid, LILAC, GOLD] as const;
/** The sea comes over the edge where something large strikes the stone. */
const spray = (k: Desk, x: number, n: number) => {
  k.fx.shock(x, 0.05, '#bfeaff', 1.6 + n / 9, 0.5, true);
  k.fx.wisp({ x, y: 0.3 }, Math.round(n / 3), '#dff2ff', 0, 1.4, 0.5);
  k.fx.spray(x, 0.3, n, '#d8f4ff', 5, 6, 0.7);
  k.fx.debris(x, Math.round(n / 2));
};

export const wyrm: Show = {
  size: 1.6,
  jump: 0,
  land: ({ fx }, x) => fx.dust(x, 10, 1.5),
  fall(k, x) {
    spray(k, x, 12);
    least(k, 'shake', 0.3);
  },
  hush() {},
  always({ k, w, f }) {
    if (w.boss?.kind !== 'wyrm' || w.freeze) return;
    if (w.boss.dark) least(k, 'night', 0.95);
    for (const s of w.shots) {
      if (s.owner !== 1) continue;
      const x = s.x / 1000;
      if (s.wait > 0) {
        // a place that is about to be struck: a dark ring closes, bright drops fall into it
        const big = s.move === 'pound';
        if (s.wait % 6 === 0) k.fx.shock(x, 0.04, big ? P.mid : LILAC, 0.6 + s.wait / (big ? 24 : 40), 0.3, true);
        if (s.wait % 3 === 0) k.fx.spray(x + (Math.random() - 0.5) * s.r * 0.0014, 3.6, 1, big ? '#bfeaff' : LILAC, 0.2, -3, 0.5);
      } else if (s.vx) {
        const at = x + Math.sign(s.vx) * 0.2;
        if (s.move === 'tide') {
          if (w.tick % 2 === 0) k.fx.spray(at, 0.4, 4, '#e8fbff', 2, 4, 0.5);
          if (w.tick % 4 === 0) spray(k, at, 5);
        } else if (w.tick % 4 === 0) k.fx.shock(x, s.y / 1000, P.core, 0.75, 0.26);
      }
    }
    if (f.state === 'ko' && f.t % 40 === 10)
      k.fx.wisp({ x: f.x / 1000 + f.facing * 1.4, y: 0.7 }, 2, '#d8f0ff', f.facing * 0.3, 0.35, 0.14);
  },
  moves: {
    lunge({ k, f, n, rig, d }) {
      if (f.t > 8 && f.t < 34 && f.t % 3 === 0) k.fx.gather(rig.mouth, 'void', f.t / 34);
      if (f.t === 27) k.fx.shock(rig.mouth.x, rig.mouth.y, P.core, 1.3, 0.3);
      if (n >= -2 && n < 4) k.fx.dust(rig.hand.x, 4, 1.1);
      if (!n) {
        k.fx.shock(rig.hand.x + d * 0.4, 0.8, P.core, 1.8, 0.24);
        least(k, 'shake', 0.16);
      }
    },
    slam({ k, f, rig }) {
      if (f.t > 40 && f.t < 56 && f.t % 2 === 0) k.fx.gather(rig.mouth, 'void', 0.8);
      if (f.t > 42 && f.t < 60 && f.t % 5 === 0) k.fx.shock(rig.mouth.x, 0.04, P.mid, 0.8 + (60 - f.t) / 14, 0.26, true);
    },
    stuck({ k, f, rig }) {
      if (f.t % 34 === 14) {
        k.fx.debris(rig.hand.x, 4);
        least(k, 'shake', 0.05);
      }
    },
    sweep({ k, f, st, rig, d }) {
      if (st === 0 && f.t > 20 && f.t % 4 === 0) k.fx.dust(rig.hand.x, 3, 0.9);
      if (st === 1) {
        k.fx.spray(rig.hand.x, 0.3, 3, '#d8f4ff', 3, 4, 0.5);
        if (f.t % 3 === 0) k.fx.dust(rig.hand.x - d * 0.6, 4, 1.6);
        least(k, 'shake', 0.07);
      }
    },
    gasp({ k, f, st, n, rig, d }) {
      if (st === 0 && f.t > 12) {
        // sound made visible: rings that run the wrong way, home into the throat
        if (f.t % 7 === 0) k.fx.shock(rig.mouth.x + d * 1.2, rig.mouth.y, P.mid, 2.6 - f.t / 48, 0.3);
        k.fx.wisp({ x: rig.mouth.x + d * (3 + Math.random() * 3), y: 0.4 + Math.random() * 2 }, 1, '#dff6ff', -d * 7, 0.2, 0.09);
        if (f.t % 2 === 0) k.fx.gather(rig.mouth, 'void', f.t / 90);
      }
      if (n >= 0 && n % 27 === 0 && n < 82) {
        k.fx.shock(rig.mouth.x, rig.mouth.y, P.core, 2.8, 0.36);
        least(k, 'shake', 0.18);
        least(k, 'punch', 0.4);
      }
    },
    lick({ k, f, n, rig, d }) {
      if (f.t > 6 && f.t < 36 && f.t % 5 === 0) k.fx.spray(rig.mouth.x, rig.mouth.y - 0.2, 2, LILAC, 1, 0.5, 0.5);
      if (n >= 0 && n < 7)
        k.fx.beamlet(rig.mouth.x, rig.mouth.x + d * 3.9 * Math.min(1, (n + 2) / 5), rig.mouth.y - 0.1, '#ff8fb4', 0.2, 0.07);
    },
    gobs({ k, f, rig }) {
      if (f.t > 6 && f.t < 24 && f.t % 3 === 0) k.fx.gather(rig.mouth, 'hush', 0.7);
      if (f.t >= 24 && f.t < 44 && f.t % 5 === 4) {
        k.fx.spray(rig.mouth.x, rig.mouth.y, 9, LILAC, 4, 6, 0.7);
        k.fx.shock(rig.mouth.x, rig.mouth.y, LILAC, 0.9, 0.2);
      }
    },
    dusk({ k, f, st, n, rig }) {
      if (st === 0 && f.t > 14) {
        const u = f.t / 84;
        if (f.t % 2 === 0) k.fx.gather(rig.mouth, 'sun', u);
        if (f.t % 9 === 0) k.fx.shock(rig.mouth.x, rig.mouth.y + 0.8, GOLD, 2.8 - u * 1.6, 0.35);
        least(k, 'night', u * 0.9);
      }
      if (!n) least(k, 'shake', 0.14);
    },
    ray({ k, f, st, n, rig, d }) {
      if (st === 0 && f.t > 10) {
        if (f.t % 2 === 0) k.fx.gather(rig.mouth, 'sun', f.t / 50);
        // the line it will take, thin as a hair
        if (f.t > 24 && f.t % 3 === 0) k.fx.beamlet(rig.mouth.x, rig.mouth.x + d * 14, rig.mouth.y, GOLD, 0.08, 0.012);
      }
      if (st === 1) {
        k.fx.beamlet(rig.mouth.x, rig.mouth.x + d * 14, rig.mouth.y, '#fff0c0', 0.09, 0.2 + 0.04 * Math.sin(f.t * 2));
        least(k, 'shake', 0.08);
        least(k, 'bolt', 0.35);
      }
      if (!n) least(k, 'punch', 0.6);
    },
    twin: (x) => wyrm.moves.lunge(x),
    tide({ k, f, st, x }) {
      if (st === 0 && f.t % 3 === 0) k.fx.spray(x, 0.2, 4, '#e8fbff', 3, 5, 0.6);
    },
    yank({ k, f, rig }) {
      if (f.t % 37 === 20) {
        k.fx.sparks(rig.core.x, rig.core.y, 8, 4);
        least(k, 'shake', 0.08);
      }
    },
    bound({ k, f, rig }) {
      if (f.t > 24 && f.t < 70 && f.t % 5 === 0) k.fx.sparks(rig.core.x, rig.core.y, 5, 3);
    },
    unname({ k, f, rig }) {
      if (f.t < 58 && f.t % 6 === 0) k.fx.gather(rig.mouth, 'sun', 0.4);
      if (f.t > 62 && f.t % 5 === 0) k.fx.firefly(rig.mouth.x + (Math.random() - 0.5) * 5);
    },
  },
  cues: {},
  finale() {},
  film: ({ ax, vx, far }) => ({ x: (ax + vx) / 2, y: 2, z: 11 * far, turn: 0, up: 0, rate: 7 }),
  pause: { attack: [0.6, 1.6, 9], form: [0.6, 1.6, 9], air: 0 },
  rite: { light: P.mid, sign() {}, down() {} },
};

/** What his mind reports, as pictures: `x`, `y` in metres. */
export const deeds: Partial<Record<Deed, (k: Desk, x: number, y: number, much: number) => void>> = {
  scale({ fx }, x, y) {
    fx.block(x, y);
    fx.fleck({ x, y }, 5, '#bfe6ff', 3, 6, 0.03);
  },
  shrug({ fx }, x, y) {
    fx.block(x, y);
    fx.shock(x, y, P.mid, 1.2, 0.24);
  },
  choke(k, x, y, much) {
    k.fx.shatter(x, y, LIGHTS[much | 0]);
    k.fx.shock(x, y, P.core, 3.4, 0.4);
    least(k, 'shake', 0.3);
    least(k, 'punch', 0.9);
    k.hop(3);
  },
  come(k, x) {
    spray(k, Math.max(-6, Math.min(6, x)), 10);
    least(k, 'shake', 0.1);
  },
  bound(k, x, y) {
    k.fx.clang(x, y, 1.6);
    k.fx.shock(x, y, '#ffb060', 3.6, 0.5);
    least(k, 'shake', 0.4);
    least(k, 'punch', 1);
    least(k, 'bolt', 0.8);
    k.hop(3.2);
  },
  mute({ fx }, x, y) {
    fx.shock(x, y, P.core, 6.5, 0.7);
  },
  song({ fx }, x, y) {
    fx.shock(x, y, '#bfeaff', 2.6, 0.5);
  },
  nibble({ fx }, x, y) {
    fx.shatter(x, y, LILAC);
  },
  letter({ fx }, x, y) {
    fx.shock(x, y, '#fff2c4', 1.6, 0.4);
    fx.gather(spot.set(x, y, 0.2), 'sun', 0.8);
  },
  nameless(k, x, y) {
    k.fx.shatter(x, y, LILAC);
    k.fx.shock(x, y, LILAC, 3.2, 0.6);
    least(k, 'night', 0.6);
  },
  dusk(k, x, y) {
    k.fx.shock(x, y, GOLD, 5, 0.6);
    least(k, 'night', 1);
    least(k, 'shake', 0.2);
  },
  dawn(k, x) {
    k.fx.dawn(x, 3, 4, 0.8);
    least(k, 'bolt', 0.5);
  },
  shade({ fx }, x) {
    fx.scar(x, 0, 1.2, 0.5, '#0a1420', 0.8);
  },
  land(k, x) {
    spray(k, x, 16);
    k.fx.shock(x, 0.05, P.mid, 3.4, 0.4, true);
    least(k, 'shake', 0.34);
    least(k, 'punch', 0.4);
  },
  pound(k, x) {
    spray(k, x, 14);
    k.fx.shock(x, 0.05, P.mid, 3, 0.4, true);
    least(k, 'shake', 0.28);
  },
  crash(k, x) {
    k.fx.debris(x, 20);
    k.fx.dust(x, 16, 2.2);
    k.fx.scar(x, 0, 1.6, 0.2, '#1a2a38', 1.8, 0.6);
    least(k, 'shake', 0.46);
    k.hop(2.8);
  },
  flee(k, x) {
    spray(k, Math.max(-6, Math.min(6, x)), 18);
  },
  held(k, x, y) {
    k.fx.clang(x, y + 0.8, 1.5);
    least(k, 'shake', 0.4);
    least(k, 'punch', 0.9);
    k.hop(3);
  },
  yield(k, x, y) {
    k.fx.shock(x, y, P.core, 5, 0.7);
    k.fx.shock(x, 0.05, P.mid, 6, 0.8, true);
    least(k, 'shake', 0.4);
    least(k, 'bolt', 0.8);
  },
  // two letters less, and there is light in the sea again
  unname(k, x, y) {
    k.fx.shatter(x, y, '#fff2c4');
    for (const r of [2, 4, 7]) k.fx.shock(x, y, '#ffe2a0', r, 0.4 + r * 0.1);
    k.fx.dawn(x, y + 0.6, 5, 1.4);
    least(k, 'punch', 0.8);
    least(k, 'bolt', 1.1);
    k.hop(3);
  },
  doze({ fx }, x, y) {
    fx.shock(x, y, '#ffe2a0', 1.6, 1);
  },
};
