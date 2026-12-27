/**
 * The long songs of the game: six in the manner of the Slavs and three in the manner of the Celts. The modes, the metres and the instruments
 * are those of the old village music; every melody here was written for this game and belongs to no other song.
 */

export type Strings = 'gusli' | 'harp' | 'cymbals';
export type Lead = Strings | 'fiddle' | 'lira' | 'sopilka' | 'whistle' | 'pipes' | 'horn' | 'girls' | 'women';
export interface Note {
  /** step within the eight bars */ at: number;
  n: number;
  long: number;
}
export interface Verse {
  notes: readonly Note[];
  /** pitch classes of the chord of each bar, the root first */ chords: readonly (readonly [number, number, number])[];
}
export interface Scene {
  verse: 'a' | 'b';
  /** who sings the melody, all together */ lead: readonly Lead[];
  /** who sings a third below */ under?: Lead;
  /** who breaks the chords */ strings?: Strings;
  /** 0 = none, 1 = a heartbeat, 2 = a dance, 3 = everybody */ drums: 0 | 1 | 2 | 3;
  /** men's voices under it */ men?: boolean;
  drone?: boolean;
  bass?: boolean;
}
export type Dance = 'war' | 'ring' | 'ride' | 'hop' | 'reel' | 'slow' | 'jig' | 'march';
export interface Saga {
  name: string;
  /** one line for whoever wants to know what he hears */ about: string;
  folk: 'slavic' | 'celtic';
  /** steps in a minute */ pace: number;
  /** steps in a bar */ bar: number;
  /** steps on which the foot comes down */ feet: readonly number[];
  dance: Dance;
  scale: readonly number[];
  root: number;
  verses: Record<'a' | 'b', Verse>;
  scenes: readonly Scene[];
  /** the scene a fight begins with; the half scene before it is its build */ drop: number;
}

const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 } as const;
/** `a4:2` = the note and how many steps it lasts, `-` = a rest, `|` = a bar. Sharps `#`, flats `_`. */
export function read(text: string, bar: number): Note[] {
  const out: Note[] = [];
  text.split('|').forEach((b, i) => {
    let at = i * bar;
    for (const w of b.trim().split(/\s+/)) {
      const m = /^(?:([a-g])([#_]?)(\d)|-):(\d+)$/.exec(w);
      if (!m) throw new Error(`«${w}»`);
      const long = Number(m[4]);
      if (m[1])
        out.push({ at, long, n: 12 * (Number(m[3]) + 1) + STEP[m[1] as keyof typeof STEP] + (m[2] === '#' ? 1 : m[2] === '_' ? -1 : 0) });
      at += long;
    }
    if (at !== (i + 1) * bar) throw new Error(`${i + 1}: ${at - i * bar} / ${bar}`);
  });
  return out;
}
const CHORD: Record<string, readonly [number, number]> = { '': [4, 7], m: [3, 7], 5: [7, 12] };
const chord = (w: string): [number, number, number] => {
  const [, l, s, k] = /^([A-G])([#_]?)(.*)$/.exec(w)!,
    r = (STEP[l.toLowerCase() as keyof typeof STEP] + (s === '#' ? 1 : s === '_' ? 11 : 0)) % 12;
  return [r, (r + CHORD[k][0]) % 12, (r + CHORD[k][1]) % 12];
};
const verse = (bar: number, chords: string, text: string): Verse => ({ notes: read(text, bar), chords: chords.split(' ').map(chord) });

const DORIAN = [0, 2, 3, 5, 7, 9, 10],
  AEOLIAN = [0, 2, 3, 5, 7, 8, 10],
  /** minor with a raised fourth, as they play in the Carpathians */ HUTSUL = [0, 2, 3, 6, 7, 9, 10],
  MIXO = [0, 2, 4, 5, 7, 9, 10],
  MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const SAGAS = {
  // ---- the Slavs ----
  twelve: {
    name: 'Дванадцять вогнів',
    about: 'Гуслі, трембіта й жіночий гурт. Пісня про тих, хто сидить довкола одного вогню.',
    folk: 'slavic',
    pace: 384,
    bar: 16,
    feet: [0, 8],
    dance: 'war',
    scale: AEOLIAN,
    root: 38,
    verses: {
      a: verse(
        16,
        'Dm C F Dm F Am B_ Dm',
        'd4:6 e4:2 f4:4 a4:4 | g4:6 f4:2 e4:8 | f4:6 g4:2 a4:4 c5:4 | a4:12 -:4 | c5:6 a4:2 g4:4 f4:4 | g4:4 a4:4 e4:8 | f4:4 g4:2 f4:2 d4:4 e4:4 | d4:12 -:4',
      ),
      b: verse(
        16,
        'Dm Gm F Am B_ F C Dm',
        'a4:4 d5:4 e5:2 f5:2 e5:4 | d5:6 c5:2 b_4:8 | c5:4 d5:2 c5:2 a4:4 f4:4 | e4:4 a4:12 | d5:4 f5:4 e5:2 d5:2 b_4:4 | c5:6 b_4:2 a4:4 f4:4 | g4:4 a4:2 g4:2 e4:4 c4:4 | d4:12 -:4',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['gusli'], strings: 'gusli', drums: 0, drone: true },
      { verse: 'a', lead: ['sopilka'], strings: 'gusli', drums: 1, men: true, bass: true },
      { verse: 'b', lead: ['women'], under: 'women', strings: 'gusli', drums: 1, drone: true, bass: true },
      { verse: 'a', lead: ['horn', 'fiddle'], strings: 'cymbals', drums: 2, men: true, bass: true },
      { verse: 'b', lead: ['girls', 'fiddle'], under: 'women', strings: 'cymbals', drums: 3, men: true, bass: true },
      { verse: 'a', lead: ['girls', 'horn'], under: 'women', strings: 'cymbals', drums: 3, men: true, bass: true },
    ],
    drop: 4,
  },
  thunder: {
    name: 'Перунова дружина',
    about: 'Бойові барабани, колісна ліра й трембіти в карпатському ладі.',
    folk: 'slavic',
    pace: 552,
    bar: 16,
    feet: [0, 4, 8, 12],
    dance: 'war',
    scale: HUTSUL,
    root: 40,
    verses: {
      a: verse(
        16,
        'Em Em Em F# Em F# Em Em',
        'e4:2 e4:2 g4:2 a#4:2 b4:4 a#4:2 g4:2 | f#4:2 g4:2 a#4:2 g4:2 f#4:2 e4:2 e4:4 | e4:2 g4:2 a#4:2 b4:2 d5:4 c#5:2 b4:2 | a#4:2 b4:2 a#4:2 g4:2 f#4:8 | b4:2 b4:2 d5:2 c#5:2 b4:4 a#4:2 g4:2 | a#4:2 b4:2 c#5:2 b4:2 a#4:2 g4:2 f#4:4 | g4:2 a#4:2 g4:2 f#4:2 e4:2 f#4:2 g4:2 f#4:2 | e4:8 e4:4 -:4',
      ),
      b: verse(
        16,
        'Em Em G Bm Em F# F# Em',
        'e5:6 d5:2 b4:8 | c#5:4 d5:4 b4:8 | b4:4 d5:2 e5:2 d5:4 g5:4 | f#5:6 d5:2 b4:8 | g5:4 f#5:4 e5:4 d5:4 | c#5:4 a#4:4 f#4:8 | g4:4 a#4:4 b4:2 a#4:2 g4:2 f#4:2 | e4:12 -:4',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['lira'], drums: 1, drone: true },
      { verse: 'a', lead: ['lira', 'fiddle'], drums: 2, drone: true, bass: true },
      { verse: 'b', lead: ['horn'], strings: 'cymbals', drums: 1, men: true, drone: true },
      { verse: 'a', lead: ['fiddle', 'lira'], strings: 'cymbals', drums: 3, men: true, bass: true },
      { verse: 'b', lead: ['girls', 'horn'], under: 'women', strings: 'cymbals', drums: 3, men: true, bass: true },
      { verse: 'a', lead: ['girls', 'fiddle'], under: 'fiddle', drums: 3, men: true, bass: true },
    ],
    drop: 3,
  },
  solstice: {
    name: 'Купальське коло',
    about: 'Хоровод на сім кроків: дівочі голоси в терцію, бубон і цимбали.',
    folk: 'slavic',
    pace: 520,
    bar: 14,
    feet: [0, 4, 8],
    dance: 'ring',
    scale: AEOLIAN,
    root: 33,
    verses: {
      a: verse(
        14,
        'Am Em Am F Am G Am Am',
        'a4:4 c5:4 b4:2 a4:2 g4:2 | a4:4 e4:4 e4:6 | a4:4 c5:4 d5:2 c5:2 b4:2 | c5:4 a4:4 a4:6 | e5:4 d5:4 c5:2 d5:2 c5:2 | b4:4 g4:4 g4:6 | a4:4 c5:4 b4:2 a4:2 g4:2 | a4:4 a4:4 a4:6',
      ),
      b: verse(
        14,
        'C G Am G Am Dm C Am',
        'e5:4 e5:4 g5:2 f5:2 e5:2 | d5:4 b4:4 b4:6 | c5:4 c5:4 e5:2 d5:2 c5:2 | b4:4 a4:4 g4:6 | a4:4 b4:4 c5:2 d5:2 e5:2 | f5:4 e5:4 d5:6 | c5:4 e5:4 d5:2 b4:2 g4:2 | a4:4 a4:4 a4:6',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['women'], drums: 0, drone: true },
      { verse: 'a', lead: ['girls'], under: 'women', strings: 'gusli', drums: 1, drone: true },
      { verse: 'b', lead: ['sopilka'], strings: 'cymbals', drums: 2, bass: true },
      { verse: 'a', lead: ['girls', 'fiddle'], under: 'women', strings: 'cymbals', drums: 3, bass: true },
      { verse: 'b', lead: ['fiddle', 'sopilka'], under: 'fiddle', strings: 'cymbals', drums: 3, bass: true, men: true },
      { verse: 'a', lead: ['girls'], under: 'women', drums: 2, drone: true, men: true },
    ],
    drop: 3,
  },
  riders: {
    name: 'Вершники степу',
    about: 'Галоп на шість: ліра, баси й чоловічий гурт, що не злазить із сідла.',
    folk: 'slavic',
    pace: 720,
    bar: 12,
    feet: [0, 6],
    dance: 'ride',
    scale: AEOLIAN,
    root: 31,
    verses: {
      a: verse(
        12,
        'Gm Gm B_ Gm B_ Gm F Gm',
        'g4:4 g4:2 b_4:4 a4:2 | g4:4 d4:2 g4:6 | b_4:4 c5:2 d5:4 c5:2 | b_4:4 a4:2 b_4:6 | d5:4 d5:2 f5:4 e_5:2 | d5:4 c5:2 b_4:4 g4:2 | a4:4 b_4:2 c5:4 a4:2 | g4:6 g4:4 -:2',
      ),
      b: verse(
        12,
        'Gm Cm F B_ E_ F D Gm',
        'd5:4 g5:2 f5:4 d5:2 | e_5:4 d5:2 c5:6 | c5:4 f5:2 e_5:4 c5:2 | d5:4 c5:2 b_4:6 | b_4:4 d5:2 c5:4 b_4:2 | a4:4 c5:2 b_4:4 a4:2 | g4:4 a4:2 b_4:4 f#4:2 | g4:6 g4:4 -:2',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['lira'], drums: 1, drone: true },
      { verse: 'a', lead: ['fiddle'], strings: 'gusli', drums: 2, bass: true },
      { verse: 'b', lead: ['sopilka'], strings: 'gusli', drums: 1, drone: true, men: true },
      { verse: 'a', lead: ['fiddle', 'lira'], strings: 'cymbals', drums: 3, bass: true, men: true },
      { verse: 'b', lead: ['horn', 'fiddle'], under: 'fiddle', strings: 'cymbals', drums: 3, bass: true, men: true },
      { verse: 'b', lead: ['girls', 'horn'], under: 'women', drums: 3, bass: true, men: true },
    ],
    drop: 3,
  },
  thaw: {
    name: 'Веснянка',
    about: 'Сопілка гукає весну, гуслі їй відповідають.',
    folk: 'slavic',
    pace: 448,
    bar: 16,
    feet: [0, 8],
    dance: 'hop',
    scale: MIXO,
    root: 43,
    verses: {
      a: verse(
        16,
        'G Em G G G C D G',
        'd5:2 d5:2 b4:2 d5:2 c5:4 a4:4 | b4:2 b4:2 g4:2 b4:2 a4:4 e4:4 | d5:2 d5:2 e5:2 d5:2 c5:2 b4:2 a4:4 | b4:2 a4:2 g4:4 g4:8 | b4:2 c5:2 d5:4 e5:2 f5:2 d5:4 | c5:2 d5:2 e5:4 g5:8 | d5:2 b4:2 c5:2 a4:2 b4:2 g4:2 a4:4 | g4:4 g4:4 g4:4 -:4',
      ),
      b: verse(
        16,
        'C G F G C Am D G',
        'g5:4 e5:4 d5:4 c5:4 | b4:2 c5:2 d5:4 d5:8 | f5:2 e5:2 f5:4 a5:2 g5:2 f5:4 | d5:4 b4:4 g4:8 | e5:2 d5:2 c5:4 e5:2 f5:2 g5:4 | e5:2 d5:2 c5:4 b4:2 c5:2 a4:4 | a4:2 b4:2 c5:2 a4:2 f#4:4 a4:4 | g4:12 -:4',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['sopilka'], strings: 'gusli', drums: 0 },
      { verse: 'a', lead: ['girls'], strings: 'gusli', drums: 1, bass: true },
      { verse: 'b', lead: ['sopilka', 'gusli'], strings: 'gusli', drums: 1, bass: true },
      { verse: 'a', lead: ['fiddle', 'sopilka'], under: 'fiddle', strings: 'cymbals', drums: 2, bass: true },
      { verse: 'b', lead: ['girls', 'sopilka'], under: 'women', strings: 'cymbals', drums: 3, bass: true },
      { verse: 'a', lead: ['girls', 'fiddle'], under: 'women', strings: 'cymbals', drums: 3, bass: true },
    ],
    drop: 4,
  },
  highland: {
    name: 'Гірська ватага',
    about: 'Швидкий танець із полонини: скрипка, цимбали, дримба й трембіта над ними.',
    folk: 'slavic',
    pace: 600,
    bar: 16,
    feet: [0, 4, 8, 12],
    dance: 'reel',
    scale: HUTSUL,
    root: 38,
    verses: {
      a: verse(
        16,
        'Dm E Dm Dm Dm Am E Dm',
        'd5:2 a4:2 g#4:2 a4:2 b4:2 a4:2 g#4:2 f4:2 | e4:2 f4:2 g#4:2 f4:2 e4:4 e4:4 | d4:2 f4:2 a4:2 d5:2 c5:2 b4:2 a4:2 g#4:2 | a4:2 g#4:2 f4:2 e4:2 d4:4 d4:4 | a4:2 d5:2 d5:2 e5:2 f5:2 e5:2 d5:2 c5:2 | b4:2 c5:2 d5:2 b4:2 a4:4 a4:4 | g#4:2 a4:2 b4:2 a4:2 g#4:2 f4:2 e4:2 f4:2 | e4:2 g#4:2 f4:2 e4:2 d4:4 d4:4',
      ),
      b: verse(
        16,
        'Dm Am F E Dm Am E Dm',
        'f5:2 e5:2 d5:4 f5:2 e5:2 d5:4 | e5:2 d5:2 c5:2 b4:2 a4:8 | c5:2 b4:2 a4:4 c5:2 d5:2 c5:4 | b4:2 a4:2 g#4:2 f4:2 e4:8 | d4:2 e4:2 f4:2 g#4:2 a4:4 d5:4 | c5:2 b4:2 a4:2 g#4:2 a4:8 | g#4:2 b4:2 a4:2 g#4:2 f4:2 e4:2 f4:2 e4:2 | d4:4 d4:4 d4:4 -:4',
      ),
    },
    scenes: [
      { verse: 'b', lead: ['horn'], drums: 0, drone: true },
      { verse: 'a', lead: ['fiddle'], drums: 1, drone: true },
      { verse: 'a', lead: ['fiddle'], under: 'fiddle', strings: 'cymbals', drums: 2, bass: true },
      { verse: 'b', lead: ['sopilka', 'fiddle'], strings: 'cymbals', drums: 3, bass: true },
      { verse: 'a', lead: ['fiddle', 'cymbals'], under: 'fiddle', strings: 'cymbals', drums: 3, bass: true, men: true },
      { verse: 'b', lead: ['girls', 'horn'], under: 'women', strings: 'cymbals', drums: 3, bass: true, men: true },
    ],
    drop: 4,
  },
  // ---- the Celts ----
  mist: {
    name: 'Вогник за туманом',
    about: 'Кельтська повільна мелодія: арфа, вісл і море десь унизу.',
    folk: 'celtic',
    pace: 288,
    bar: 12,
    feet: [0],
    dance: 'slow',
    scale: MAJOR,
    root: 38,
    verses: {
      a: verse(
        12,
        'D D A G G D A D',
        'd4:4 f#4:2 a4:4 b4:2 | a4:8 f#4:4 | e4:4 f#4:2 a4:4 c#5:2 | b4:8 a4:4 | d5:4 e5:2 d5:4 b4:2 | a4:4 f#4:4 d4:4 | e4:4 f#4:2 e4:4 c#4:2 | d4:10 -:2',
      ),
      b: verse(
        12,
        'D Bm G A D Bm G D',
        'a4:4 d5:2 f#5:4 e5:2 | d5:6 b4:2 f#4:4 | b4:4 d5:2 g5:4 f#5:2 | e5:12 | f#5:4 a5:2 f#5:4 d5:2 | b4:4 c#5:2 d5:6 | b4:4 a4:2 g4:4 e4:2 | d4:12',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['harp'], strings: 'harp', drums: 0 },
      { verse: 'a', lead: ['whistle'], strings: 'harp', drums: 0, drone: true },
      { verse: 'b', lead: ['whistle'], strings: 'harp', drums: 1, drone: true, bass: true },
      { verse: 'a', lead: ['fiddle'], under: 'fiddle', strings: 'harp', drums: 1, bass: true, men: true },
      { verse: 'b', lead: ['pipes', 'women'], strings: 'harp', drums: 2, bass: true, men: true },
      { verse: 'a', lead: ['pipes', 'whistle'], strings: 'harp', drums: 2, bass: true, men: true },
    ],
    drop: 4,
  },
  winds: {
    name: 'Джига семи вітрів',
    about: 'Кельтський танець на шість: вісл, скрипка, арфа й бойран.',
    folk: 'celtic',
    pace: 700,
    bar: 12,
    feet: [0, 6],
    dance: 'jig',
    scale: DORIAN,
    root: 40,
    verses: {
      a: verse(
        12,
        'Em Em D D Em A D Em',
        'e4:2 b4:2 a4:2 b4:4 d5:2 | b4:2 a4:2 g4:2 e4:2 f#4:2 g4:2 | a4:2 f#4:2 d4:2 a4:4 b4:2 | a4:2 f#4:2 e4:2 d4:2 e4:2 f#4:2 | e4:2 g4:2 b4:2 e5:4 d5:2 | c#5:2 d5:2 b4:2 a4:2 g4:2 e4:2 | f#4:2 a4:2 f#4:2 d4:2 a4:2 f#4:2 | e4:4 g4:2 e4:4 -:2',
      ),
      b: verse(
        12,
        'Em G D A Em Bm G Em',
        'e5:2 d5:2 b4:2 e5:4 f#5:2 | g5:2 f#5:2 e5:2 d5:2 b4:2 g4:2 | f#5:2 e5:2 d5:2 f#5:4 a5:2 | e5:2 c#5:2 e5:2 a4:2 c#5:2 e5:2 | b4:2 e5:2 e5:2 g5:2 f#5:2 e5:2 | d5:2 f#5:2 d5:2 b4:2 a4:2 f#4:2 | g4:2 a4:2 b4:2 d5:2 b4:2 g4:2 | f#4:2 g4:2 f#4:2 e4:4 -:2',
      ),
    },
    scenes: [
      { verse: 'a', lead: ['harp'], drums: 1, drone: true },
      { verse: 'a', lead: ['whistle'], strings: 'harp', drums: 1 },
      { verse: 'b', lead: ['fiddle'], strings: 'harp', drums: 2, bass: true },
      { verse: 'a', lead: ['whistle', 'fiddle'], strings: 'harp', drums: 3, bass: true },
      { verse: 'b', lead: ['pipes', 'fiddle'], strings: 'harp', drums: 3, bass: true, men: true },
      { verse: 'a', lead: ['pipes', 'whistle'], under: 'fiddle', strings: 'harp', drums: 3, bass: true, men: true },
    ],
    drop: 3,
  },
  stones: {
    name: 'Рід із каменю',
    about: 'Кельтський марш: волинка, барабани й хор старих скель.',
    folk: 'celtic',
    pace: 416,
    bar: 16,
    feet: [0, 4, 8, 12],
    dance: 'march',
    scale: MIXO,
    root: 33,
    verses: {
      a: verse(
        16,
        'A G A G A G A A',
        'a4:3 c#5:1 e5:4 e5:3 f#5:1 e5:4 | d5:3 b4:1 g4:4 g4:3 a4:1 b4:4 | a4:3 c#5:1 e5:4 a5:3 g5:1 e5:4 | d5:3 e5:1 d5:2 b4:2 g4:4 b4:4 | c#5:3 d5:1 e5:4 f#5:3 g5:1 a5:4 | g5:3 e5:1 d5:4 b4:3 d5:1 g5:4 | e5:3 f#5:1 e5:2 c#5:2 e5:3 c#5:1 b4:4 | a4:4 a4:4 a4:8',
      ),
      b: verse(
        16,
        'A G D G A G Em A',
        'a5:6 g5:2 e5:8 | g5:3 a5:1 g5:4 d5:8 | f#5:6 g5:2 a5:4 d5:4 | d5:4 b4:4 g4:8 | a4:2 c#5:2 e5:4 f#5:3 e5:1 c#5:4 | d5:4 g5:4 b4:8 | e5:3 f#5:1 g5:4 e5:3 d5:1 b4:4 | a4:12 -:4',
      ),
    },
    scenes: [
      { verse: 'b', lead: ['whistle'], strings: 'harp', drums: 0, drone: true },
      { verse: 'a', lead: ['pipes'], drums: 1, drone: true },
      { verse: 'b', lead: ['fiddle'], under: 'fiddle', strings: 'harp', drums: 2, bass: true },
      { verse: 'a', lead: ['pipes', 'whistle'], drums: 3, bass: true, drone: true },
      { verse: 'b', lead: ['pipes', 'women'], strings: 'harp', drums: 3, bass: true, men: true },
      { verse: 'a', lead: ['pipes', 'fiddle'], under: 'fiddle', drums: 3, bass: true, men: true, drone: true },
    ],
    drop: 3,
  },
} as const satisfies Record<string, Saga>;
export type SagaId = keyof typeof SAGAS;
export const SAGA_IDS = Object.keys(SAGAS) as SagaId[];
export const saga = (id: string): Saga | undefined => (id in SAGAS ? (SAGAS as Record<string, Saga>)[id] : undefined);
/** Two steps of the scale lower. */
export function third(n: number, scale: readonly number[], root: number) {
  let left = 2,
    m = n;
  while (left) if (scale.includes((((--m - root) % 12) + 12) % 12)) left--;
  return m;
}
