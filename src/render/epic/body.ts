import type { Fighter } from '../../sim/types';
import { moveOf } from '../../sim/fighter';
import { bend, blend, clamp, ease, grounded, layer, tmp, under, type Shape } from '../body';
import type { Cue, Manner } from '../manner';
import { footed } from '../moves';
import type { Poses } from '../poses';
import { EPICS } from './book';
import { CALL } from './kit';

/** The epic strike: a deep breath while its name is called, then one pose for every blow, held as long as the blow lasts. */
export function epic(f: Fighter, p: Poses, k: Manner, stance: () => void, calm: number | undefined, time: number, out: Shape): Cue {
  const m = moveOf(f)!,
    { gather, wind, blows, hold } = EPICS[f.char]!.body,
    { call } = EPICS[f.char]!.face,
    [times, gap] = m.multi ?? [1, 1],
    n = f.t - m.startup;
  if (calm !== undefined || n < 0) {
    const c = calm ?? 1,
      into = ease(clamp(c * 2.6));
    stance();
    under.copy(out);
    if (c < 1) {
      blend(under, grounded(p[gather]), into, out);
      // the breath goes deeper, and what is gathered shakes the arms that hold it
      bend(out, 2, -5 * into * Math.sin(c * Math.PI));
      for (const i of [4, 5, 7, 8]) bend(out, i, 2.2 * c * c * Math.sin(time * 63 + i * 1.9));
      out.root.y -= 0.05 * into;
      // a jaw that hangs is below nought; how wide it opens beyond that is up to the face
      out.jaw = -9 * clamp((c - (call ?? CALL)) * 6);
    } else {
      blend(grounded(p[gather]), grounded(p[wind]), ease(clamp((f.t / m.startup) * 2)), out);
      if (n > -6) {
        tmp.copy(out);
        blend(tmp, grounded(p[blows[0]]), clamp((n + 6) / 6) ** 2.2, out);
      }
      out.jaw = -9;
    }
    footed(k.feet, out);
    out.look = 0.4;
    return { key: 'epic:calm', soft: 9 };
  }
  const i = Math.min(times - 1, Math.floor(n / gap)),
    at = n - i * gap,
    of = (j: number) => grounded(p[blows[Math.min(j, blows.length - 1)]]),
    over = clamp((n - (times - 1) * gap - 10) / (m.active + m.recovery - (times - 1) * gap - 10));
  if (hold || i === times - 1) {
    out.copy(of(hold ? 0 : i));
    const w = Math.exp(-at / 5);
    bend(out, 1, 5 * w);
    bend(out, 2, 7 * w);
    for (const j of [4, 7]) bend(out, j, 1.5 * Math.sin(time * 58 + j));
    out.root.x += 0.05 * w;
  } else {
    // back for the next one, and into it at the very end
    const u = at / gap;
    blend(of(i), grounded(p[wind]), ease(clamp((u - 0.3) / 0.35)) * 0.8, out);
    if (u > 0.68) {
      tmp.copy(out);
      blend(tmp, of(i + 1), clamp((u - 0.68) / 0.32) ** 2, out);
    }
  }
  out.jaw = -10 * (1 - over);
  if (over) {
    layer.copy(out);
    stance();
    under.copy(out);
    blend(layer, under, ease(over), out);
  }
  footed(k.feet, out);
  out.look = 0.3 + 0.7 * over;
  return { key: hold ? 'epic:blow' : `epic:${i}`, soft: 2.4 };
}
