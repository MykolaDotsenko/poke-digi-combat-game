import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { CAST, VILLAINS } from '../src/sim/types';
import { CHARS } from '../src/sim/chars';
import { createWorld } from '../src/sim/world';
import { chamber, drive, footOf, past } from '../src/render/kick';
import { mannerOf } from '../src/render/manner';
import { Shape, direct } from '../src/render/motion';

const ALL = [...CAST, ...VILLAINS];
const kicks = ALL.flatMap((c) =>
  Object.values(CHARS[c].moves).flatMap((m) => {
    const foot = m && footOf(mannerOf(c), m.id);
    return m && foot ? [{ c, m, foot }] : [];
  }),
);
const cases = kicks.map((b) => [`${b.c} ${b.m.id}`, b] as const);
const at = (c: (typeof ALL)[number], id: string, t: number, y = 0) => {
  const f = createWorld(c, 'kordrak').f[0],
    out = new Shape();
  Object.assign(f, { facing: 1, state: 'attack', move: id, t, y });
  direct(f, 1, out);
  return out;
};
/** Degrees between the thigh and the shin. */
const knee = (s: Shape, leg: number) => {
  const down = new THREE.Vector3(0, -1, 0);
  return (
    (down
      .clone()
      .applyQuaternion(s.q[leg + 1])
      .angleTo(down) *
      180) /
    Math.PI
  );
};

describe('the craft of the foot', () => {
  it('whoever has legs to kick with, kicks', () => {
    for (const c of ['zivra', 'tykhovii', 'mys'] as const) expect(kicks.filter((k) => k.c === c).length, c).toBeGreaterThan(1);
  });
  it.each(cases)('%s: on the mark while it can hit, called back before the body', (_, { c, m, foot }) => {
    const fold = mannerOf(c).school?.fold;
    expect(drive(foot, m, 0, fold)).toBe(0);
    for (let t = m.startup; t <= m.startup + m.active; t++) expect(drive(foot, m, t, fold)).toBe(1);
    expect(drive(foot, m, m.startup + m.active + m.recovery, fold)).toBe(0);
  });
  it.each(cases.filter(([, k]) => ['whip', 'thrust', 'heel', 'leap'].includes(k.foot)))(
    '%s: the shin is folded again before the foot comes down',
    (_, { c, m, foot }) => {
      const fold = mannerOf(c).school?.fold ?? 5,
        leg = mannerOf(c).limb[m.id] === 'legR' ? 13 : 10;
      expect(knee(at(c, m.id, m.startup + m.active + fold, foot === 'leap' ? 900 : 0), leg)).toBeGreaterThan(60);
      expect(chamber(foot, m, m.startup, fold)[0]).toBe(0);
    },
  );
  it.each(cases.filter(([, k]) => ['whip', 'thrust'].includes(k.foot)))('%s: the knee goes first', (_, { c, m }) => {
    const leg = mannerOf(c).limb[m.id] === 'legR' ? 13 : 10;
    expect(knee(at(c, m.id, Math.round(m.startup * 0.5)), leg)).toBeGreaterThan(knee(at(c, m.id, m.startup), leg));
  });
  it('only a turning heel and a falling one go on beyond the mark', () => {
    for (const { m, foot } of kicks) {
      const [, down, across] = past(foot, m, m.startup + m.active + 4);
      expect(Math.abs(down) + Math.abs(across) > 0.3).toBe(foot === 'heel' || foot === 'axe');
    }
  });
  it('every pose of every kick is a real one', () => {
    for (const { c, m, foot } of kicks)
      for (let t = 0; t < m.startup + m.active + m.recovery; t += 2)
        for (const q of at(c, m.id, t, foot === 'leap' ? 900 : 0).q)
          expect(Math.abs(q.length() - 1), `${c} ${m.id} ${t}`).toBeLessThan(1e-3);
  });
});
