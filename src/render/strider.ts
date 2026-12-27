import { CLIPS, bend, sample, twist, type Shape } from './body';
import type { Cue } from './manner';

/** A run on two feet: one captured stride, and on top of it the way this one carries himself. Degrees. */
export interface Gaited {
  /** how far the back leans into the run */ lean: number;
  /** how deep he sits in it, leg lengths */ sink?: number;
  /** rolls from foot to foot */ roll?: number;
  /** nods with every step */ nod?: number;
  /** how the arms go */
  carry?: (out: Shape, beat: number) => void;
}
const STRIDE = CLIPS.run.n - 1;
export const strider =
  ({ lean, sink = 0, roll = 0, nod = 0, carry }: Gaited) =>
  (turns: number, out: Shape): Cue => {
    const u = turns - Math.floor(turns),
      beat = Math.sin(u * 2 * Math.PI),
      step = Math.abs(beat);
    sample('run', u * STRIDE, out);
    out.root.x = out.root.z = 0;
    out.root.y -= sink + 0.03 * step * Math.sign(sink);
    bend(out, 1, -lean * 0.6);
    bend(out, 2, -lean * 0.4, roll * beat);
    bend(out, 3, lean * 0.7 - nod * step, -roll * 0.6 * beat);
    twist(out, 2, roll * 0.5 * beat);
    carry?.(out, beat);
    out.look = 0.3;
    out.jaw = 0;
    out.plant[0] = out.plant[1] = 0;
    return { key: 'run', soft: 4 };
  };
