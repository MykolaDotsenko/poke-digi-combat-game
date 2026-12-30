import { describe, expect, it } from 'vitest';
import { TONGUES } from '../src/audio/tongues';
import { SAGA } from '../src/tale/saga';
import { REEL } from '../src/tale/reel';
import { SCRIPTS } from '../src/tale/quest/book';
import { ruling, telling, tempo, turns } from '../src/telling';

describe('the teller and those who rule', () => {
  it('gives each head of the serpent its own part of a line', () => {
    const line = 'Жар каже: з’їсти. Дим каже: спершу спитати. А Іскра спить, не буди її.';
    expect(turns(line, 0).map((t) => t.head)).toEqual([0, 1, 0]);
    expect(turns(line, 2).map((t) => t.head)).toEqual([0, 1, 2]);
    expect(turns(line, 0).map((t) => t.text).join('')).toBe(line); // prettier-ignore
    expect(ruling('serpent', line).parts.map((p) => p.by)).toEqual(['heat', 'smoke', 'heat']);
  });
  it('joins the parts into one line whose letters never run backwards', () => {
    const { p, parts } = ruling('serpent', 'Жар каже: не наше. Дим каже: я ж казав. Іскра питає, що сталося.');
    expect(parts).toHaveLength(3);
    p.sounds.slice(1).forEach((s, i) => expect(s.t).toBeGreaterThanOrEqual(p.sounds[i].t + p.sounds[i].dur - 1e-6));
    expect(p.words).toHaveLength(13);
    expect(p.dur).toBeCloseTo(parts[2].at + parts[2].p.dur);
  });
  it('does not read the names of buttons aloud', () => {
    expect(telling('Бий {light} тут').p.sounds).toEqual(telling('Бий  тут').p.sounds);
  });
  it('has a voice for everybody who speaks in a mission, and every line can be said', () => {
    for (const s of SCRIPTS) {
      expect(s.level.boss === 'serpent' || s.level.boss in TONGUES).toBe(true);
      const said = [...Object.values(s.talks).flat(), ...s.peace, ...s.spring].filter(([w]) => w === 'she');
      expect(said.length).toBeGreaterThan(0);
      for (const [, t] of said) expect(ruling(s.level.boss, t).p.sounds.length, t).toBeGreaterThan(0);
      for (const t of [...s.babas, ...s.feathers]) expect(telling(t, 'stone').p.dur, t).toBeGreaterThan(0.5);
    }
  });
  it('slows a film down just as far as its lines need, and every line ends before it is taken away', () => {
    for (const s of [...SAGA, ...REEL]) {
      const k = tempo(s.lines);
      expect(k).toBeGreaterThan(0.6);
      for (const [a, b, t] of s.lines) {
        const room = (b - a) / k - 0.15;
        expect(telling(t, 'teller', room).p.dur, t).toBeLessThanOrEqual(room + 0.01);
      }
    }
  });
});
