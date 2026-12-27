import { CRUMBLE, HOT, MEND, WHITE, left, top, watched } from './land';
import { cloud, flock } from './sky';
import { float } from './tide';
import type { Quest } from './types';

/** Everything one can stand on that does not stay where it is. */
const ease = (u: number) => u * u * (3 - 2 * u);
/** Lifts go to and fro, crumbled planks grow together again. */
export function carry(q: Quest) {
  q.level.planks.forEach((p, i) => {
    const s = q.planks[i];
    if (p.shape === 'lift' || p.shape === 'strider') {
      if (p.sign && !q.done.has(p.sign)) return;
      if (p.shy && q.on !== i && (watched(q, left(p, s) + (p.w >> 1)) || Math.abs(p.x - q.w.f[0].x) > 14000)) return;
      if (p.shy && s.t % 30 === 0) q.events.push({ type: 'tread', x: left(p, s) + (p.w >> 1), y: top(p, s) });
      s.t++;
      const u = (s.t % (p.span * 2)) / p.span,
        k = ease(u < 1 ? u : 2 - u),
        dx = Math.trunc(p.dx * k),
        dy = Math.trunc(p.dy * k);
      if (q.on === i && q.w.f[0].y === 0) q.w.f[0].x += dx - s.dx;
      s.dx = dx;
      s.dy = dy;
    } else if (p.shape === 'cloud') cloud(q, i, p, s);
    else if (p.shape === 'flock') flock(q, i, p, s);
    else if (p.shape === 'float') float(q, i, p, s);
    else if (p.shape === 'swing') {
      s.t++;
      const k = Math.sin((s.t * Math.PI) / p.span),
        dx = Math.trunc(p.dx * k);
      if (q.on === i && q.w.f[0].y === 0) q.w.f[0].x += dx - s.dx;
      s.dx = dx;
      s.dy = Math.trunc(p.dy * k * k);
    } else if (p.shape === 'ember') {
      const under = q.on === i && q.w.f[0].y === 0 && !q.echo;
      s.t = Math.max(0, Math.min(WHITE, s.t + (under ? 2 : -1)));
      s.on = under && s.t >= HOT;
    } else if (p.shape === 'crumb') {
      if (q.on === i && q.w.f[0].y === 0) s.on = true;
      if (!s.on) return;
      if (++s.t === CRUMBLE) q.events.push({ type: 'crumble', x: p.x + (p.w >> 1), y: p.y });
      if (s.t >= CRUMBLE + MEND) {
        s.t = 0;
        s.on = false;
      }
    }
  });
}
