import { describe, expect, it } from 'vitest';
import { chant, letters, stress } from '../src/audio/chant';
import { CAST } from '../src/sim/types';
import { DEX } from '../src/story';

const held = (n: string) => {
  const l = letters(n);
  return stress(l);
};
describe('the herald', () => {
  it('holds the vowel that people hold', () => {
    for (const [name, vowel, nth] of [
      ['Зівра', 'і', 0],
      ['Кордрак', 'а', 0],
      ['Тиховій', 'і', 0],
      ['Вихлуна', 'у', 0],
      ['Іврик', 'і', 0],
      ['Жарик', 'а', 0],
      ['Хлюпка', 'у', 0],
      ['Вулкордрак', 'а', 0],
      ['Перлуна', 'у', 0],
    ] as const) {
      const l = letters(name),
        at = l.flatMap((c, i) => (c === vowel ? [i] : []))[nth];
      expect([name, held(name)]).toEqual([name, at]);
    }
  });
  it.each(CAST.flatMap((c) => DEX[c].stages.map((s) => s.name)))('can call %s', (name) => {
    const p = chant(name)!;
    expect(p.dur).toBeGreaterThan(0.5);
    expect(p.dur).toBeLessThan(1.7); // a call, not a song
    for (const line of [p.mouth, p.level, p.pitch]) {
      expect(line.length).toBeGreaterThan(1);
      line.forEach(({ t }, i) => {
        expect(t).toBeGreaterThanOrEqual(i ? line[i - 1].t : 0); // time never runs back
        expect(t).toBeLessThanOrEqual(p.dur);
      });
    }
    expect(p.level.at(-1)!.v).toBe(0);
    expect(p.peak[1] - p.peak[0]).toBeGreaterThan(0.4);
  });
  it('no two beasts of the same age sound alike', () => {
    for (let i = 0; i < 4; i++) {
      const all = CAST.map((c) => JSON.stringify(chant(DEX[c].stages[i].name)!.mouth));
      expect(new Set(all).size).toBe(CAST.length);
    }
  });
  it('is silent when there is nothing to sing, and brief when there is too much', () => {
    expect(chant('')).toBeUndefined();
    expect(chant('123 — !')).toBeUndefined();
    expect(chant('Найдовше Ім’я Якого Ніхто Ніколи Не Мав')!.dur).toBeLessThan(3);
  });
});
