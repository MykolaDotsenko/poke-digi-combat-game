import { describe, expect, it } from 'vitest';
import { SHUT, lipsAt, utter } from '../src/utter';
import { VOWELS } from '../src/audio/chant';
import { Speech, cryAt } from '../src/render/face/speech';
import { Face } from '../src/render/face';
import { mutter, spell } from '../src/banter';
import { CAST } from '../src/sim/types';

const LINE = 'Мій грім, моя буря. Ти чуєш, побратиме?';

describe('Speech', () => {
  it('gives every letter its time, one after another, and every written word its beginning', () => {
    const p = utter(LINE);
    expect(p.words.length).toBe(LINE.split(' ').length);
    expect(p.asks).toBe(true);
    expect(utter('Чую.').asks).toBe(false);
    p.sounds.reduce((end, s) => {
      expect(s.t).toBeGreaterThanOrEqual(end - 1e-9);
      return s.t + s.dur;
    }, 0);
    p.words.reduce((a, b) => (expect(b).toBeGreaterThan(a), b), -1);
    expect(p.dur).toBeGreaterThan(p.sounds.at(-1)!.t);
    expect(utter('...').sounds).toEqual([]);
    expect(utter('').dur).toBe(0);
  });
  it('opens the mouth on vowels and shuts it on lips', () => {
    const p = utter(LINE);
    for (const { c, t, dur } of p.sounds) {
      const { open } = lipsAt(p, t + dur * 0.5 - 0.03);
      if (c in VOWELS) expect(open, c).toBeGreaterThan(0.22);
      if (SHUT.has(c)) expect(open, c).toBeLessThan(0.08);
    }
    const at = (c: string) => lipsAt(utter(c), 0.05);
    expect(at('а').open).toBeGreaterThan(at('о').open);
    expect(at('о').open).toBeGreaterThan(at('у').open);
    expect(at('у').round).toBeGreaterThan(0.9);
    expect(at('і').round).toBeLessThan(-0.7);
  });
  it('never jumps: lips move, they do not blink', () => {
    const p = utter(LINE, 1.6);
    let was = lipsAt(p, -0.2).open;
    for (let t = -0.2; t < p.dur + 0.3; t += 1 / 240) {
      const { open, round } = lipsAt(p, t);
      expect(Math.abs(open - was)).toBeLessThan(0.3);
      expect(open).toBeGreaterThanOrEqual(0);
      expect(open).toBeLessThanOrEqual(1);
      expect(Math.abs(round)).toBeLessThanOrEqual(1);
      was = open;
    }
    expect(was).toBe(0);
  });
  it('hurries a long line, but only as far as anybody can talk', () => {
    const calm = utter(LINE);
    expect(utter(LINE, calm.dur * 0.8).dur).toBeCloseTo(calm.dur * 0.8, 5);
    expect(utter(LINE, 0.1).dur).toBeCloseTo(calm.dur * 0.6, 5);
    expect(utter(LINE, 99).dur).toBe(calm.dur);
  });
  it('finishes between two rounds before the next one begins', () => {
    for (const c of CAST)
      for (const won of [
        [0, 1],
        [1, 0],
        [1, 1],
      ] as const)
        // prettier-ignore
        for (let i = 0; i < 4; i++) {
          const l = mutter({ c, stage: 1 }, won);
          expect(utter(l, 100 / 60 - 0.22).dur + 0.12, l).toBeLessThan(Math.max(100, spell(l)) / 60 + 0.35);
        }
  });
  it('follows the ear and not the picture, and the picture when there is nothing to hear', () => {
    const p = utter('мама'),
      a = p.sounds[1],
      s = new Speech();
    let heard: number | undefined = a.t + a.dur * 0.5 - 0.03;
    s.say(p, 0, () => heard);
    s.tick(600);
    expect(s.lips.open).toBeGreaterThan(0.6);
    heard = p.sounds[2].t + p.sounds[2].dur * 0.5 - 0.03;
    s.tick(0); // the world stands still, the voice does not
    expect(s.lips.open).toBeLessThan(0.05);
    heard = undefined;
    for (let i = 0; i < 90; i++) s.tick(1);
    expect(s.talks).toBe(false);
    expect(s.lips.open).toBeLessThan(0.01);
  });
  it('tears the jaw open for a call, as long as it is heard, and not a moment longer when it is cut off', () => {
    const cry = { at: 0.2, dur: 0.4, vol: 0.5 };
    expect(cryAt(cry, 0.1)).toBe(0);
    expect(cryAt(cry, 0.35)).toBeGreaterThan(0.7);
    expect(cryAt(cry, 0.62)).toBe(0);
    const f = new Face(0.3);
    f.speech.call(cry);
    for (let i = 0; i < 20; i++) f.play('strike', i / 60, 1);
    expect(f.gape).toBeGreaterThan(12);
    f.speech.call(null);
    f.play('strike', 0.4, 1);
    expect(f.gape).toBeLessThan(3);
  });
});
