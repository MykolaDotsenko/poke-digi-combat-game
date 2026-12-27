import { describe, expect, it } from 'vitest';
import { SAGAS, SAGA_IDS, third, type Saga } from '../src/audio/sagas';
import { TUNES } from '../src/audio/tunes';
import { TIMBRES, whittle } from '../src/audio/folk';
import { ARENAS, PLACES } from '../src/lands';

const all = SAGA_IDS.map((id) => [id, SAGAS[id] as Saga] as const);
const verses = all.flatMap(([id, s]) => (['a', 'b'] as const).map((v) => [`${id} ${v}`, s, s.verses[v]] as const));

describe('long songs', () => {
  it('there are six Slavic and three Celtic ones, each with its own name', () => {
    expect(all.filter(([, s]) => s.folk === 'slavic')).toHaveLength(6);
    expect(all.filter(([, s]) => s.folk === 'celtic')).toHaveLength(3);
    expect(new Set(all.map(([, s]) => s.name)).size).toBe(all.length);
    for (const id of SAGA_IDS) expect(id in TUNES).toBe(false);
  });
  it.each(verses)('%s lasts eight bars, without holes and overlaps', (_, s, v) => {
    expect(v.chords).toHaveLength(8);
    let end = 0;
    for (const n of v.notes) {
      expect(n.at).toBeGreaterThanOrEqual(end);
      expect(n.at - end).toBeLessThanOrEqual(s.bar / 2);
      end = n.at + n.long;
    }
    expect(end).toBeLessThanOrEqual(s.bar * 8);
  });
  it.each(verses)('%s keeps to its mode and can be sung', (_, s, v) => {
    const alien = v.notes.filter((n) => !s.scale.includes((((n.n - s.root) % 12) + 12) % 12));
    expect(alien.length).toBeLessThanOrEqual(v.notes.length * 0.08);
    for (const n of v.notes) {
      expect(n.n).toBeGreaterThanOrEqual(60);
      expect(n.n).toBeLessThanOrEqual(81);
    }
    v.notes.slice(1).forEach((n, i) => expect(Math.abs(n.n - v.notes[i].n)).toBeLessThanOrEqual(12));
  });
  it.each(verses)('%s: the melody rests on the chords and ends at home', (_, s, v) => {
    const down = v.notes.filter((n) => n.at % s.bar === 0 || n.long >= s.bar / 2),
      fits = down.filter((n) => v.chords[Math.floor(n.at / s.bar)].includes(n.n % 12));
    expect(fits.length / down.length).toBeGreaterThanOrEqual(0.6);
    expect((v.notes.at(-1)!.n - s.root) % 12).toBe(0);
  });
  it.each(all)('%s grows from a quiet beginning to everybody at once', (_, s) => {
    expect(s.scenes[0].drums).toBeLessThan(2);
    expect(s.scenes.some((x) => x.drums >= 2)).toBe(true);
    expect(s.scenes.filter((x) => x.drums < 2).length).toBeGreaterThanOrEqual(2);
    expect(s.drop).toBeGreaterThan(0);
    expect(s.scenes[s.drop].drums).toBeGreaterThan(s.scenes[0].drums);
    for (const f of s.feet) expect(f).toBeLessThan(s.bar);
  });
  it('the lower voice stays two steps below', () => {
    expect(third(69, SAGAS.solstice.scale, SAGAS.solstice.root)).toBe(65);
    expect(third(76, SAGAS.solstice.scale, SAGAS.solstice.root)).toBe(72);
  });
  it('every arena has songs besides its own theme, and every song has an arena', () => {
    for (const p of PLACES) expect(ARENAS[p].songs.length).toBeGreaterThan(0);
    expect(new Set(PLACES.flatMap((p) => ARENAS[p].songs)).size).toBe(SAGA_IDS.length);
  });
});
describe('the instruments of the songs', () => {
  it.each(TIMBRES)('%s sounds, does not crack and falls silent', (n) => {
    // both ears share one loudness
    const ears = whittle(n, 22050);
    let top = 0;
    for (const ch of ears) for (const v of ch) top = Math.max(top, Math.abs(v));
    expect(top).toBeCloseTo(0.95, 1);
    for (const ch of ears) expect(Math.abs(ch.at(-1)!)).toBeLessThan(0.02);
  });
});
