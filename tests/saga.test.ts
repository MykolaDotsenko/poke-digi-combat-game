import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARENAS, COMMON, PLACES } from '../src/lands';
import { CAST } from '../src/sim/types';
import { SAGA } from '../src/tale/saga';
import { LEAVES, MYTHS } from '../src/tale/legend';
import { glide, line } from '../src/tale/shot';
import { DIALS, dial, knock, knocks, setDials, tickDials, turnDial } from '../src/render/saga/dials';
import { grow } from '../src/render/saga/oak';

describe('the legend of the Oak', () => {
  it('takes about two minutes, and every shot can be read', () => {
    const all = SAGA.reduce((n, s) => n + s.long, 0);
    expect(all).toBeGreaterThan(80);
    expect(all).toBeLessThan(125);
    for (const s of SAGA) {
      let end = 0;
      for (const [a, b, text] of s.lines) {
        expect(a, text).toBeGreaterThanOrEqual(end);
        expect(b, text).toBeLessThanOrEqual(s.long);
        // a slow reader manages about nineteen letters a second when there is little else to read
        expect(text.length / (b - a), text).toBeLessThan(20.5);
        end = b;
      }
      for (const [t] of s.cues) expect(t).toBeLessThan(s.long);
      expect(line(s, s.lines[0][0] + 0.1)).toBe(s.lines[0][2]);
    }
  });
  it('knocks three times before anything exists, and names nobody who should stay unnamed', () => {
    expect(SAGA[0].cues.filter(([, w]) => w === 'ring')).toHaveLength(3);
    const told = [...SAGA.flatMap((s) => s.lines.map((l) => l[2])), ...LEAVES.map((l) => l.text), ...Object.values(MYTHS)].join(' ');
    expect(told).not.toMatch(/Чорнобог/);
    expect(told).toMatch(/тринадцяте/);
  });
  it('gives each of the five gods his own beast', () => {
    const vows = SAGA.filter((s) => s.star && s.star !== 'both');
    expect(vows.map((s) => [s.cast![0], s.star])).toEqual([
      ['perun', 'eagle'],
      ['veles', 'bear'],
      ['dazhboh', 'horse'],
      ['mokosha', 'ewe'],
      ['svaroh', 'falcon'],
    ]);
  });
  it('turns only dials that exist, and its last picture is the name of the game', () => {
    for (const s of SAGA) {
      for (const d of Object.keys(s.dials ?? {})) expect(DIALS).toContain(d);
      for (const [, w] of s.cues) if (typeof w === 'object' && 'turn' in w) expect(DIALS).toContain(w.turn);
    }
    expect(SAGA.at(-1)!.cues.some(([, w]) => w === 'title')).toBe(true);
    expect(SAGA.slice(0, -1).some((s) => s.cues.some(([, w]) => w === 'title'))).toBe(false);
  });
  it('lets the song break loose exactly on the name of the game', () => {
    // «Дванадцять вогнів»: two and a half seconds a bar, the drop is at bar 32
    const end = SAGA.at(-1)!,
      [at] = end.cues.find(([, w]) => w === 'title')!;
    expect(end.tune).toBe('twelve');
    expect((32 - end.bar!) * 2.5).toBeCloseTo(at);
  });
  it('keeps the camera above the water', () => {
    for (const s of SAGA)
      for (const k of [0, 0.5, 1])
        for (const wide of [0.46, 1.78]) {
          const p = glide(s, k, wide);
          expect(p.y + p.up).toBeGreaterThan(0.2);
          expect(p.z).toBeGreaterThan(2);
        }
  });
  it('is no arena: nobody can choose it or be sent there', () => {
    expect(PLACES).not.toContain('saga');
    expect(COMMON).not.toContain('saga');
    expect(ARENAS).not.toHaveProperty('saga');
  });
});
describe('the dials', () => {
  it('glide to where they are told, and a new shot sets them at once', () => {
    setDials({ oak: 0.2 });
    turnDial('oak', 1, 1);
    for (let i = 0; i < 30; i++) tickDials();
    expect(dial.oak.value).toBeCloseTo(0.6, 1);
    for (let i = 0; i < 40; i++) tickDials();
    expect(dial.oak.value).toBe(1);
    turnDial('oak', 0, 5);
    knock();
    setDials({ stone: 1 });
    tickDials();
    expect(dial.oak.value).toBe(0);
    expect(dial.stone.value).toBe(1);
    expect(dial.door.value).toBe(-1);
    for (const k of knocks) expect(k.value).toBeGreaterThan(90);
  });
});
describe('the Oak', () => {
  const a = grow();
  it('is the same tree every time, larger than any arena, and not too heavy', () => {
    const b = grow();
    expect(b.tufts).toEqual(a.tufts);
    expect(a.wood.attributes.position.count).toBeLessThan(80_000);
    a.wood.computeBoundingBox();
    const { min, max } = a.wood.boundingBox!;
    expect(max.y).toBeGreaterThan(20);
    expect(max.x - min.x).toBeGreaterThan(24);
  });
  it('grows from the stone upwards: every twig later than the trunk', () => {
    const born = a.wood.attributes.born;
    for (let i = 0; i < born.count; i++) {
      expect(born.getX(i)).toBeGreaterThanOrEqual(0);
      if (born.getX(i) > 1) throw new Error('a branch that never comes');
    }
    expect(Math.min(...a.tufts.map((t) => t.born))).toBeGreaterThan(0.36);
    expect(Math.max(...a.tufts.map((t) => t.born))).toBeLessThan(1);
  });
});
describe('the book', () => {
  it('has a picture and a shot for every leaf, in the order of the film', () => {
    const shots = LEAVES.map((l) => l.shot);
    expect(shots).toEqual([...shots].sort((x, y) => x - y));
    for (const l of LEAVES) {
      expect(SAGA[l.shot], l.id).toBeDefined();
      expect(existsSync(`src/assets/leaves/${l.id}.webp`), l.id).toBe(true);
      expect(l.text.length).toBeGreaterThan(180);
    }
  });
  it('tells something about every hero', () => {
    for (const c of CAST) expect(MYTHS[c]?.length, c).toBeGreaterThan(100);
  });
});
