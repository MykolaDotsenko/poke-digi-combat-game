import type { Fate, Hour } from '../../render/doom';
import { least } from '../../render/desk';
import { bend } from '../../render/body';
import { mix } from '../../render/poses';

/** He lets the bees out. They wall up whoever has not calmed down, cell by cell; and he knocks on the lid to hear if it is spring. */
export default {
  matter: 'wax',
  when: [64, 146],
  away: 170,
  winner: (g) => {
    const lid = mix(g.heed, { hips: [-10, 0, 28], head: [-6, 0, -8], armN: [8, 16], foreN: [86] }),
      hush = mix(g.ease, { head: [18, 0, -12], armN: [70, 6], foreN: [128], handN: [10] }),
      wait = mix(g.ease, { head: [24, 0, -10], armN: [20, 22], foreN: [50], armF: [28, 20], foreF: [46] }),
      knock = mix(g.heed, { hips: [-14, 0, 22], armN: [84, 4], foreN: [44], head: [2, 0, -6] }),
      wide = mix(g.lift, { head: [34, 0, -8], jaw: [-24] });
    return {
      mood: [
        [0, 'calm'],
        [40, 'keen'],
        [120, 'glad'],
        [168, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [18, 'knockknock'],
        [36, 'swarm'],
        [150, 'knockknock'],
      ],
      keys: [
        [0, g.ease],
        [22, lid],
        [40, lid],
        [60, hush],
        [92, hush],
        [112, wait],
        [138, wait],
        [150, knock],
        [168, knock],
        [184, wide],
        [240, wide],
        [272, g.ease],
      ],
      move(t, out) {
        if (t > 148 && t < 168) bend(out, 5, 12 * Math.max(0, Math.sin((t - 148) * 0.63)));
      },
      gaze: (t) => (t > 40 && t < 176 ? 1 : 0),
    };
  },
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [44, 'dread'],
      [100, 'glad'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [46, mix(g.jolt, { head: [20, 0, 24] })],
      [74, mix(g.jolt, { head: [10, 0, -30] })],
      // it is warm in there, after all
      [
        104,
        mix(g.ease, { chest: [-6, 0, 10], head: [-14, 0, -6], armN: [40, -10], foreN: [110], armF: [46, -8], foreF: [104] }, { squint: 1 }),
      ],
      [
        1e6,
        mix(g.ease, { chest: [-6, 0, 10], head: [-14, 0, -6], armN: [40, -10], foreN: [110], armF: [46, -8], foreF: [104] }, { squint: 1 }),
      ],
    ],
  }),
  show(h: Hour) {
    const { k, t, hand, vx, high } = h,
      { fx } = k,
      up = Math.max(0, Math.min(1, (t - 62) / 84));
    if (t > 40 && t < 176) least(k, 'night', 0.4);
    if (t === 36) fx.swarm(hand.x, hand.y, 70, 0.5, 2.2);
    if (t > 48 && t < 150) {
      fx.beckon(vx, high * (0.15 + 0.8 * up), 1.05, 0.4);
      if (t % 6 === 0) fx.swarm(vx, high * up, 4, 0.9, 0.8);
      if (t % 5 === 0) fx.cell(vx + (Math.random() - 0.5) * 0.7, high * up * (0.7 + Math.random() * 0.4), 0.17, 0.6);
      if (t % 4 === 0) fx.spill(vx, high * up, 2, 0.6);
    }
    if (t === 168) least(k, 'punch', 0.5);
    if (t === 170) {
      for (const y of [0.25, 0.55, 0.85]) {
        fx.cell(vx, high * y, 0.4, 0.7, true);
        fx.bloom(vx, high * y, 22, 4.4);
        fx.wax(vx, high * y, 12, 0, 6);
      }
      fx.shock(vx, high * 0.5, '#ffe2a0', 2.8, 0.55);
      least(k, 'shake', 0.2);
    }
    if (t > 176 && t < 250 && t % 8 === 0) fx.bloom(vx + (Math.random() - 0.5) * 2, 0.3, 3, 1.8);
  },
} satisfies Fate;
