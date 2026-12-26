import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Show } from '../../render/show';
import { HIP } from '../beast';
import { HIGH, HUNG, KNOT, LOOPS, PULLED, SPIN, TURN, WAVES, WOMAN } from './rules';

const P = PALETTE.thread;
const clamp = (u: number) => Math.max(0, Math.min(1, u));
/** How far up the threads come from, metres. */
const LOFT = 7.4;
/** Wool in the air, and there is somebody else in it. */
const change = (k: Desk, x: number, y: number) => {
  k.fx.stitch(x, y, 1.5, 0.5, -0.4);
  k.fx.fluff(x, y, 30, 5);
  k.fx.glints(x, y, 14, 5);
  k.fx.shock(x, 0.05, P.mid, 2.6, 0.45, true);
  k.fx.dust(x, 8, 1.4);
  least(k, 'bolt', 0.4);
};
const hoofs = (k: Desk, x: number, big = 1) => {
  k.fx.dust(x, Math.round(8 * big), 1.4);
  k.fx.debris(x, Math.round(4 * big));
  least(k, 'shake', 0.1 * big);
};

const show: Partial<Show> = {
  size: 1.1,
  jump: 4,
  always({ k, w, f, x, y, d, rig }) {
    if (f.form === 2 && f.state !== 'surging' && w.tick % 10 === 0) k.fx.fluff(x, y + 1.3, 1, 0.8);
    if (!w.sceneOn || w.sceneMove !== 'throw' || w.f[w.sceneBy] !== f) return;
    // The throw is one thread, and he is at the end of it.
    const v = w.f[1 - w.sceneBy],
      t = w.scene,
      vx = v.x / 1000,
      // whoever is thrown hangs by the hips
      vy = (v.y + HIP) / 1000;
    if (t > 5 && t < 45) {
      k.fx.loops('cast', vx, vy - 0.32, 0.72, 0.42, clamp((t - 5) / 5), 5);
      k.fx.strand('line', { ...rig.hand }, { x: vx - d * 0.3, y: vy + 0.1, z: 0.3 }, t > 9 && t < 17 ? 0.02 : 0.12, 0.012, 0.015);
    }
  },
  hush({ k, w, m, x, y, rig }, u) {
    if (w.freeze % 2 === 0) k.fx.gather(rig.core, 'thread', u);
    if (w.freeze % 10 === 0) k.fx.stitch(x, y + 1.3, 0.7 + 1.1 * u, 0.45, -0.6);
    if (m.id === 'comet' && w.freeze % 5 === 0) k.fx.fluff(x, y + 1.6, 4, 3);
  },
  chain(k, e) {
    const x = e.x / 1000;
    k.fx.stitch(x, 1.3, 1.7, 0.45);
    k.fx.fluff(x, 1.2, 30, 7);
    k.fx.shock(x, 1.2, P.core, 2.6, 0.35);
    hoofs(k, x, 2);
    least(k, 'punch', 0.9);
    least(k, 'bolt', 0.3);
    k.hop(2.4);
  },
  moves: {
    heavy({ k, n, x, d }) {
      if (n === -5) k.fx.dust(x - d * 0.3, 4, 0.9);
      if (!n) k.fx.shock(x + d * 2.3, 1.4, P.mid, 0.6, 0.18);
    },
    rush({ k, f, m, st, n, x, y }) {
      if (st !== 1) return;
      // the thread flies round her like a hoop
      k.fx.loops('hoop', x, y + 0.75, 0.75, 1.15, 1, 1.6);
      if (f.t % 2 === 0) k.fx.fluff(x, y + 1.1, 1, 4);
      if (n % 4 === 0) k.fx.dust(x, 4, 1.1);
      if (n === m.active - 1) k.fx.dust(x, 7, 1.2);
    },
    rise({ k, n, st, x, y, d, rig }) {
      if (!n) {
        k.fx.stitch(x, 0.8, 1, 0.4);
        k.fx.shock(x, 0.05, P.mid, 2, 0.4, true);
        least(k, 'shake', 0.12);
      }
      if (n > -4 && n < 16) k.fx.strand('climb', { ...rig.hand }, { x: x + d * 0.3, y: LOFT, z: rig.hand.z }, 0, 0.015, 0.016);
      if (st === 1) {
        k.fx.loops('hoop', x, y + 0.4, 1.5, 0.7, 1, 3);
        k.fx.fluff(x, y + 0.6, 1, 2);
      }
    },
    dive({ k, w, f, st, x, y, d, rig }) {
      if (st === 2 || (st === 1 && f.y === 0)) return;
      k.fx.strand('climb', { ...rig.hand }, { x: x - d * 1.6, y: LOFT, z: rig.hand.z }, 0, 0.012, 0.014);
      if (st === 1 && w.tick % 2 === 0) k.fx.trail(x + d * 0.6, y + 0.4, 'thread');
    },
    shot({ k, m, n, x, y, d, tip }) {
      if (n < -2 && n > -m.startup + 3 && n % 3 === 0) k.fx.fluff(tip.x, tip.y, 1, 0.9);
      if (!n) {
        k.fx.stitch(x + d * 0.9, y + 1.15, 0.42, 0.28);
        k.fx.dust(x + d * 0.4, 4, 0.9);
      }
    },
    trick({ k, f, n, x, d }) {
      if (!n) k.fx.shock(x + d * 2.2, 1.3, P.mid, 0.9, 0.22);
      if (n === 2 && f.touched) {
        k.fx.dust(x - d * 0.3, 6, 1.1);
        least(k, 'shake', 0.08);
      }
    },
    lunge({ k, f, st, x, y, d }) {
      if (st === 1 && f.t % 2 === 0) k.fx.trail(x - d * 0.3, y + 1.3, 'thread');
    },
    sweep({ k, n, d, tip }) {
      if (n >= -3 && n < 7) k.fx.scrape(tip, d, 'thread');
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.9;
      k.fx.dust(at, 9, 1.2);
      k.fx.debris(at, 5);
      k.fx.shock(at, 0.05, P.mid, 1.7, 0.32, true);
      least(k, 'shake', 0.15);
    },
    stamp({ k, n, x, d }) {
      if (n) return;
      k.fx.dust(x + d * 0.9, 7, 1);
      least(k, 'shake', 0.09);
    },
    super({ k, m, n, x, y }) {
      if (n === -5) change(k, x, y + 1.1);
      if (n >= 0 && n < m.active && n % 4 === 0) {
        // the ground knows about them before anybody sees them
        least(k, 'shake', 0.08);
        k.fx.fluff(x, 1.2, 1, 2);
      }
      if (n === m.active + 7) change(k, x, y + 1.1);
    },
    comet({ k, w, st, x, y, rig }) {
      k.fx.strand('climb', { x, y: y + 2.2, z: rig.core.z }, { x, y: LOFT + y, z: rig.core.z }, 0, 0.01, 0.016);
      if (st === 0) {
        k.fx.loops('hoop', x, y + 0.2, 1.8, 0.55, clamp((w.tick % 16) / 12), 7);
        return;
      }
      k.fx.loops('hoop', x, y + 0.1, 1.9, 0.5, 1, 9);
      if (w.tick % 2 === 0) k.fx.fluff(x, y + 1.6, 1, 2);
      k.fx.trail(x, y + 1.6, 'thread');
    },
    crater({ k, f, x, d }) {
      if (f.t !== 1) return;
      const at = x + d * 0.2;
      k.fx.stitch(at, 1.1, 2.1, 0.55);
      k.fx.shock(at, 0.05, P.core, 4.2, 0.5, true);
      k.fx.fluff(at, 0.6, 40, 8);
      hoofs(k, at, 2.6);
      k.bolt = Math.max(k.bolt, 0.5);
      k.punch = 1;
      least(k, 'shake', 0.34);
    },
    finale({ k, f, st, n, x, d }) {
      if (st === 1 && !f.touched) {
        k.fx.dust(x - d * 0.6, 3, 1);
        k.fx.trail(x + d * 0.4, 1.4, 'thread');
        least(k, 'shake', n ? 0.04 : 0.14);
      }
    },
  },
  cues: {
    string(k, x, y) {
      k.fx.stitch(x, y, 1.3, 0.4);
      k.fx.fluff(x, y, 16, 5);
    },
    heave(k, x) {
      k.fx.dust(x, 5, 1);
      least(k, 'shake', 0.05);
    },
    call(k, x, y) {
      k.fx.snap(x, y);
    },
    slam(k, x) {
      k.fx.stitch(x, 0.5, 1.1, 0.4);
      hoofs(k, x, 2);
      k.fx.shock(x, 0.05, P.mid, 2.6, 0.42, true);
      least(k, 'punch', 0.6);
    },
    loop(k, x, y) {
      k.fx.stitch(x, y, 0.8, 0.35);
    },
    spin(k, x) {
      k.fx.dust(x, 12, 1.7);
      least(k, 'shake', 0.12);
      least(k, 'punch', 0.3);
    },
    turn(k, x, y) {
      change(k, x, y);
    },
    flock(k, x) {
      k.fx.fluff(x, 1.1, 14, 6);
      hoofs(k, x, 1.8);
      least(k, 'punch', 0.45);
    },
    woman(k, x, y) {
      change(k, x, y);
    },
    knot(k, x, y) {
      k.fx.stitch(x, y, 1.9, 0.7);
      k.fx.fluff(x, y, 20, 5);
      k.fx.shock(x, y, P.core, 2.6, 0.4);
      k.bolt = Math.max(k.bolt, 0.6);
      least(k, 'punch', 0.5);
    },
    draw(k, x, y) {
      k.fx.glints(x, y, 8, 2);
    },
  },
  finale({ k, t, a, v, ax, vx, rig }) {
    const { fx } = k,
      y = v.y / 1000,
      d = a.facing,
      hand = { ...rig.hand },
      [one, two] = LOOPS,
      wound = t < SPIN ? 0.32 * clamp((t - one) / 5) + 0.3 * clamp((t - two) / 5) : t < TURN + 4 ? 0.62 * (1 - clamp((t - SPIN) / 12)) : 0;
    // two loops, and both are pulled off him at once
    if (wound > 0) {
      fx.loops('wound', vx, y + 0.55, 1.25, 0.58, wound, 6);
      if (t < SPIN + 12) fx.strand('line', hand, { x: vx - d * 0.45, y: y + 0.6 + wound, z: 0.3 }, t < SPIN ? 0.14 : 0.01, 0.02, 0.016);
    }
    if (t > SPIN && t < SPIN + 14) {
      fx.loops('whirl', vx, y + 0.2, 1.7, 0.95, 1, 2.4);
      if (t % 3 === 0) fx.dust(vx, 4, 1.6);
    }
    // The flock: it comes from behind her and has somewhere to go.
    for (const [i, w] of WAVES.entries())
      for (let j = 0; j < 3; j++) {
        const n = t - w + j * 3;
        if (n > -22 && n < 26) fx.sheep(`${i}${j}`, vx + d * n * 0.21, d, [0.5, -0.45, 1.15][j], 0.8 + 0.1 * ((i + j) % 3));
      }
    if (t > WAVES[0] - 16 && t < WAVES[2] + 12 && t % 4 === 0) least(k, 'shake', 0.12);
    if (t < WOMAN) return;
    const up = y + 1.1;
    // Up he goes, on one thread that comes from far above; when it is tied there are eight.
    if (t < PULLED) {
      fx.loops('wound', vx, y + 0.1, 1.9, 0.5, clamp((t - WOMAN) / 18), 11);
      fx.strand('hold', { x: vx, y: y + 1.9, z: 0 }, { x: vx, y: LOFT + 1.5, z: -0.6 }, 0, 0.006, 0.018);
      if (t < KNOT) fx.strand('line', hand, { x: vx, y: LOFT, z: -0.6 }, 0.05, 0.02, 0.014);
    }
    if (t >= KNOT && t < PULLED + 1) {
      const out = clamp((t - KNOT) / 5) * (1 - 0.8 * clamp((t - PULLED + 5) / 5));
      for (let i = 0; i < 7; i++) {
        const q = (i / 7) * Math.PI * 2 + 0.3;
        fx.strand(
          `web${i}`,
          { x: vx, y: up, z: 0 },
          { x: vx + Math.cos(q) * 4.2 * out, y: Math.max(0.05, up + Math.sin(q) * 3.4 * out), z: -0.5 },
          0.02,
          t > HUNG ? 0.02 : 0.005,
          0.013,
        );
      }
      fx.strand(
        'line',
        hand,
        { x: vx - d * 0.3, y: up - 0.3, z: 0.2 },
        t > PULLED - 6 ? 0 : 0.3 * (1 - clamp((t - HUNG) / 8)),
        0.012,
        0.016,
      );
      if (t % 6 === 0) fx.stitch(vx, up, 1.5, 0.35, -0.4);
    }
    if (t === PULLED) {
      fx.stitch(vx, 1, 2.4, 0.6);
      fx.fluff(vx, 1, 44, 9);
    }
  },
  film({ t, v, ax, vx, d, far }) {
    const mid = (ax + vx) / 2;
    if (t < SPIN) return { x: mid, y: 1.35, z: 6.8 * far, turn: d * -0.3, up: -0.4, rate: 9 };
    if (t < TURN) return { x: vx - d * 0.6, y: 1.3, z: 6.2 * far, turn: d * -0.1, up: 0.2, rate: 10 };
    if (t < WAVES[0] - 12) return { x: ax + d * 0.9, y: 1.4, z: 7.2 * far, turn: d * -0.3, up: -0.5, rate: 9 };
    // low, where they run
    if (t < WOMAN) return { x: mid + d * 0.3, y: 1.5, z: 8.8 * far, turn: d * -0.32, up: -0.8, rate: 9 };
    if (t < PULLED - 4) return { x: mid, y: 1.7 + (v.y / HIGH) * 1.05, z: 10.4 * far, turn: d * 0.06, up: -1, rate: 10 };
    return { x: mid, y: 1.6, z: 8.8 * far, turn: d * 0.16, up: -0.5, rate: 14 };
  },
  pause: { attack: [0.3, 1.45, 5.9], form: [0.3, 1.45, 6.1], air: 0.3 },
  rite: {
    light: '#ffb0a8',
    sign(k, x) {
      k.fx.stitch(x, 0.9, 0.9, 0.6);
      k.fx.beam(x, 0.03, 0.4, '#ffc0b0');
      least(k, 'bolt', 0.25);
    },
    down(k, x) {
      k.fx.stitch(x, 1.2, 2.2, 0.6);
      k.fx.fluff(x, 1, 30, 6);
    },
  },
};
export default show;
