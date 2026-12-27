import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { CAST, VILLAINS } from '../src/sim/types';
import { CHARS } from '../src/sim/chars';
import { createWorld } from '../src/sim/world';
import { beyond, bladeOf, homeOf, snap } from '../src/render/craft';
import { mannerOf } from '../src/render/manner';
import { Shape, direct } from '../src/render/motion';

const ALL = [...CAST, ...VILLAINS];
/** Every blow of a hand that anybody has. */
const blows = ALL.flatMap((c) =>
  Object.values(CHARS[c].moves).flatMap((m) => {
    const blade = m && bladeOf(mannerOf(c), m.id);
    return m && blade ? [{ c, m, blade }] : [];
  }),
);
const chest = (s: Shape) => {
  const v = new THREE.Vector3(1, 0, 0).applyQuaternion(s.q[0].clone().multiply(s.q[1]).multiply(s.q[2]));
  return (Math.atan2(-v.z, v.x) * 180) / Math.PI;
};
const at = (c: (typeof ALL)[number], id: string, t: number, out = new Shape()) => {
  const f = createWorld(c, 'kordrak').f[0];
  Object.assign(f, { facing: 1, state: 'attack', move: id, t });
  direct(f, 1, out);
  return out;
};

describe('the craft of the hand', () => {
  it('everybody has straight blows of both hands', () => {
    for (const c of ALL) expect(new Set(blows.filter((b) => b.c === c).map((b) => b.m.id)).size, c).toBeGreaterThanOrEqual(2);
  });
  it.each(blows.map((b) => [`${b.c} ${b.m.id}`, b] as const))(
    '%s: out while it can hit, home long before the body',
    (_, { c, m, blade }) => {
      const home = homeOf(mannerOf(c), m);
      expect(snap(blade, m, 0, home)).toBe(0);
      for (let t = m.startup; t < m.startup + m.active; t++) expect(snap(blade, m, t, home)).toBe(1);
      expect(snap(blade, m, m.startup + m.active + m.recovery, home)).toBe(0);
      if (blade === 'thrust') expect(snap(blade, m, m.startup + m.active + m.recovery * 0.8, home)).toBeLessThan(0.05);
    },
  );
  it.each(blows.map((b) => [`${b.c} ${b.m.id}`, b] as const))('%s: the striking shoulder is in front, never the back', (_, { c, m }) => {
    const side = mannerOf(c).limb[m.id] === 'armL' ? -1 : 1,
      turn = chest(at(c, m.id, m.startup + 1)) * side;
    expect(turn).toBeLessThan(80);
  });
  it('a swinging hand goes on through the mark, a straight one does not', () => {
    for (const { m, blade } of blows) {
      const [, down, across] = beyond(blade, m, m.startup + m.active + 4);
      if (blade === 'swing') expect(down + across).toBeGreaterThan(0.6);
      else expect(down + across).toBe(0);
    }
  });
  it('every pose of every blow is a real one', () => {
    for (const { c, m } of blows)
      for (let t = 0; t < m.startup + m.active + m.recovery; t += 2)
        for (const q of at(c, m.id, t).q) expect(Math.abs(q.length() - 1), `${c} ${m.id} ${t}`).toBeLessThan(1e-3);
  });
});
