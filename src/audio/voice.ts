import { aspect } from '../cast/aspect';
import { crane } from '../kin/crane/voice';
import { drake } from '../kin/drake/voice';
import { lynx } from '../kin/lynx/voice';
import type { Desk, Surface } from './foley';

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
export const voiceOf = aspect<Voice>({ lynx, drake, crane }, import.meta.glob('../cast/*/voice.ts', { eager: true, import: 'default' }));
