import type { HeroId } from '../../quest';
import type { Aside, Script, Way, Words } from '.';

/** One story, and everybody walks it in his own voice: the common words of a mission with the hero's own laid over them. */

/** What a hero says differently from the common script. Whatever is not here is the same for all. */
export interface Telling {
  lost?: string;
  signs?: Record<string, string>;
  beaten?: Aside;
  talks: Record<string, Words>;
  asides: Record<string, Aside>;
  /** by the number of the stone woman */ babas?: Record<number, string>;
  right?: string;
  wrong?: string;
  peace: Words;
  spring?: Words;
  ending?: string;
  next?: string;
  choice?: { ask: string; ways: readonly [Partial<Way>, Partial<Way>] };
}
/** How each of them calls, how the others address him and what rings after the call. The scripts name these in square brackets: [call], [Do]. */
export const TONGUE: Record<HeroId, Record<'call' | 'do' | 'you' | 'ring', string>> = {
  siroman: { call: 'виття', do: 'завий', you: 'вовче', ring: 'Нюх' },
  mys: { call: 'свист', do: 'свисни', you: 'хвостата', ring: 'Відгук' },
  zivra: { call: 'крик', do: 'крикни', you: 'іскро', ring: 'Іскри' },
  perun: { call: 'грім', do: 'гримни', you: 'громовику', ring: 'Луна' },
  kordrak: { call: 'рев', do: 'зареви', you: 'ящере', ring: 'Жар' },
  tykhovii: { call: 'клич', do: 'поклич', you: 'журавлю', ring: 'Тиша' },
  vykhluna: { call: 'стук', do: 'постукай', you: 'сусідко', ring: 'Слух' },
  veles: { call: 'гук', do: 'гукни', you: 'пастуше', ring: 'Гомін' },
  dazhboh: { call: 'сміх', do: 'засмійся', you: 'сонечко', ring: 'Сяйво' },
  mokosha: { call: 'спів', do: 'заспівай', you: 'пряхо', ring: 'Нитка' },
  svaroh: { call: 'дзвін', do: 'задзвони', you: 'ковалю', ring: 'Дзвін' },
  medobir: { call: 'гудіння', do: 'загуди', you: 'ведмедю', ring: 'Гул' },
};
/** A scene of the common script in which only some lines are said differently, by their number. */
export const over = (scene: Words, lines: Record<number, string>): Words => scene.map(([who, text], i) => [who, lines[i] ?? text] as const);
const speech = (hero: HeroId) => {
  const t = TONGUE[hero];
  return (text: string) =>
    text.replace(/\[(\w+)\]/g, (_, k: string) => {
      const w = t[k.toLowerCase() as keyof typeof t];
      return k[0] === k[0].toLowerCase() ? w : w[0].toUpperCase() + w.slice(1);
    });
};
const each = <T, R>(o: Record<string, T>, f: (v: T) => R) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));

/** The script of a mission as this hero lives through it. */
export function tell(s: Script, hero: HeroId, own?: Telling): Script {
  const say = speech(hero),
    words = (w: Words): Words => w.map(([who, t]) => [who, say(t)] as const),
    aside = (a: Aside): Aside => ({ ...a, text: say(a.text) }),
    ways = s.choice?.ways.map((w, i): Way => {
      const all = { ...w, ...own?.choice?.ways[i] };
      return { ...all, note: say(all.note), first: words(all.first), last: words(all.last), ending: say(all.ending) };
    });
  return {
    ...s,
    lost: say(own?.lost ?? s.lost),
    signs: each({ ...s.signs, ...own?.signs }, say),
    beaten: aside(own?.beaten ?? s.beaten),
    talks: each({ ...s.talks, ...own?.talks }, words),
    asides: each({ ...s.asides, ...own?.asides }, aside),
    babas: s.babas.map((b, i) => say(own?.babas?.[i] ?? b)),
    right: own?.right ?? s.right,
    wrong: own?.wrong ?? s.wrong,
    peace: words(own?.peace ?? s.peace),
    spring: words(own?.spring ?? s.spring),
    ending: say(own?.ending ?? s.ending),
    next: say(own?.next ?? s.next),
    choice: s.choice && { ask: own?.choice?.ask ?? s.choice.ask, ways: ways as unknown as readonly [Way, Way] },
  };
}
