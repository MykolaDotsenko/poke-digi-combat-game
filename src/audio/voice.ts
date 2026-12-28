import { aspect } from '../cast/aspect';
import { crane } from '../kin/crane/voice';
import { desman } from '../kin/desman/voice';
import { god } from '../kin/god/voice';
import { drake } from '../kin/drake/voice';
import { lynx } from '../kin/lynx/voice';
import { wolf } from '../kin/wolf/voice';
import { squirrel } from '../kin/squirrel/voice';
import { bear } from '../kin/bear/voice';
import { mole } from '../kin/mole/voice';
import { wyrm } from '../kin/wyrm/voice';
import type { Desk, Surface } from './foley';
import type { CharId, Fighter } from '../sim/types';

/**
 * How a beast sounds: its throat, the air its blows cut, what they land with, and what the floor answers.
 * A kin fills in all of it; a single beast may replace any sound in its own src/cast/<name>/voice.ts.
 * For a small difference CharDef.throat (1 = as the kin) is enough.
 */
export interface Voice {
  /** growl: a rough buzz through moving resonances; call: a reed and a long windpipe. */
  throat: { kind: 'growl' | 'call'; pitch: number; length: number; breath: number };
  /** Note of the chord that rewards a finished string (MIDI), and the loudness of its swings. */
  root: number;
  loud: number;
  swings: Record<string, (d: Desk, h: number) => void>;
  /** What a blow lands with; `plain` for moves without an entry. `gain` for light and heavy ones. */
  blows: Record<string, Surface>;
  plain: Surface;
  gain: readonly [light: number, heavy: number];
  /** Where its rising strike breaks the floor: ahead of the body, or at the marked place. */
  stomp?: 'front' | 'mark';
  /** Being hit into the guard (`k` = how heavy) and through it (`k` 0..1 = how much it hurt). */
  guarded(d: Desk, k: number): void;
  pain(d: Desk, k: number): void;
  /**
   * Its own noises by name: jump, land, dash, backdash, fall, throw, shot, shatter (a shot breaks), bolt (volley), sun (super shot),
   * rise, dive, crater, ascend, and every cue of its throw and finale.
   */
  sounds: Record<string, (d: Desk) => void>;
  /** Cues whose sound goes by another name, and cues that push the music back: how far, for how many seconds. */
  on?: Record<string, string>;
  dips?: Record<string, readonly [number, number]>;
}
const grown = aspect<Voice>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god, mole, wyrm },
  import.meta.glob('../cast/*/voice.ts', { eager: true, import: 'default' }),
);

/** Whose throat: a beast, or the cub it once was. */
export type Who = CharId | `${CharId} cub`;
export const whoIs = (f: Pick<Fighter, 'char' | 'form'>): Who => (f.form < 0 ? `${f.char} cub` : f.char);
const young = new Map<Who, Voice>();
export function voiceOf(who: Who): Voice {
  const c = who.split(' ')[0] as CharId,
    v = grown(c);
  if (c === who) return v;
  let y = young.get(who);
  // The same throat, short and thin; small paws cut less air, and nothing in the floor breaks under them.
  if (!y)
    young.set(
      who,
      (y = {
        ...v,
        throat: { ...v.throat, length: v.throat.length * 0.56, breath: v.throat.breath * 0.7 },
        root: v.root + 12,
        loud: v.loud * 0.72,
        gain: [v.gain[0] * 0.8, v.gain[1] * 0.78],
        stomp: undefined,
      }),
    );
  return y;
}
