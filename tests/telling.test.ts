import { describe, expect, it } from 'vitest';
import { HEROES, rival } from '../src/quest';
import { OWN, SCRIPTS, script } from '../src/tale/quest/book';
import type { Script, Words } from '../src/tale/quest';

/** Everything that is said on a mission, one line after another. */
function all(s: Script) {
  const out: { at: string; who: string; text: string }[] = [],
    put = (at: string, w: Words) => w.forEach(([who, text]) => out.push({ at, who, text }));
  for (const [k, w] of Object.entries(s.talks)) put(k, w);
  for (const [k, a] of Object.entries(s.asides)) out.push({ at: k, who: a.who ?? '', text: a.text });
  put('peace', s.peace);
  put('spring', s.spring);
  for (const w of s.choice?.ways ?? []) (put(w.id, w.first), put(w.id, w.last), out.push({ at: w.id, who: '', text: w.note + w.ending }));
  out.push({ at: 'beaten', who: s.beaten.who ?? '', text: s.beaten.text });
  for (const t of [...s.babas, ...s.feathers, ...Object.values(s.signs), s.lost, s.ending, s.next, s.choice?.ask ?? '', s.about])
    out.push({ at: 'page', who: '', text: t });
  return out;
}
/** Words that belong to the wolf: addressed to him, about him, or his howl. */
const WOLF = /(?<![а-яіїєґ’])(сіроман\S*|сірий|вовче|пес|завий|завию|завив|вити|вию|вий|виття)(?![а-яіїєґ’])/i;

/** The one question everybody has. */
const ASKED = 'А той, без тіні?';

describe('Кожен проходить місію своїм голосом', () => {
  for (const hero of HEROES)
    SCRIPTS.forEach((base, n) => {
      const s = script(n, hero),
        lines = all(s);
      it(`${base.name}: ${hero}`, () => {
        // every scene of the mission is there, and no word in brackets is left over
        for (const t of base.level.triggers) {
          if (t.talk) expect(s.talks[t.talk], t.talk).toBeTruthy();
          if (t.aside) expect(s.asides[t.aside], t.aside).toBeTruthy();
        }
        for (const l of lines) expect(l.text, l.at).toMatch(/^[^[\]]*$/);
        // nobody meets himself, and whoever stands in the way speaks before and after the fight
        const foe = rival(base.level, hero)!;
        for (const l of lines) expect(l.who, `${l.at}: ${l.text}`).not.toBe(hero);
        expect(foe).not.toBe(hero);
        expect(s.beaten.who).toBe(foe);
        const door = base.level.triggers.find((t) => t.duel)!;
        expect(s.talks[door.talk!].some(([w]) => w === foe)).toBe(true);
        expect(s.talks.peace.some(([w]) => w === foe)).toBe(true);
      });
      if (hero !== 'siroman')
        it(`${base.name}: ${hero} не говорить словами вовка`, () => {
          const his = new Set(
            all(base)
              .filter((l) => l.who === 'me')
              .map((l) => l.text),
          );
          for (const l of lines) if (l.who === 'me' && l.text !== ASKED) expect(his.has(l.text), `${l.at}: ${l.text}`).toBe(false);
          // what is common to all must not speak of the wolf; what is written for this hero may
          const own = JSON.stringify(OWN[hero]![n]);
          for (const l of lines) if (!own.includes(l.text)) expect(WOLF.exec(l.text)?.[0] ?? '', `${l.at}: ${l.text}`).toBe('');
          // no two of them say the same about the same thing
          for (const o of HEROES) {
            if (o === hero || !OWN[o]) continue;
            const theirs = new Set(
              all(script(n, o))
                .filter((l) => l.who === 'me')
                .map((l) => l.text),
            );
            for (const l of lines) if (l.who === 'me' && l.text !== ASKED) expect(theirs.has(l.text), l.text).toBe(false);
          }
        });
    });
});
