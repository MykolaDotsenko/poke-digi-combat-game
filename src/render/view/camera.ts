import { tame } from '../../sim/giant';
import { wyrmOf } from '../../sim/wyrm';
import { grip } from '../../sim/grip';
import { moveOf } from '../../sim/fighter';
import { Troupe } from './troupe';
import * as THREE from 'three/webgpu';
import { isBoss, type World } from '../../sim/types';
import { MM } from '../units';
import { BREAK, ENTRY, EPIC } from '../../sim/constants';
import { showFor, showOf } from '../show';
import { FACE, calmOf, raging } from '../epic';
import { EPICS } from '../epic/book';
import { clamp, ease } from '../epic/kit';

/** What kind of moment is on the screen. */
export interface Instant {
  /** a finale has been thrown and has not landed yet */ after: boolean;
  /** the scene of a finale */ cinema: boolean;
  /** the marks of a throw */ hold?: ReturnType<typeof grip>;
  /** tick of the ascension, 0 = none */ holy: number;
}
/** Where the camera looks, from how far, turned and raised by how much, and how quickly it gets there. */
import { closeup } from '../triumph';
export interface Aim {
  x: number;
  y: number;
  z: number;
  turn: number;
  up: number;
  rate: number;
}

/** How far the camera keeps from a fight: the beasts take up two fifths of the height, the arena the rest. */
const FAR = 11.8,
  /** what the lens sees from top to bottom, m for every metre of distance */ SPREAD = 0.536;

/** Where the camera stands and how it moves. */
export class Camera extends Troupe {
  protected look = new THREE.Vector3(0, 1.6, 0);
  protected pos = new THREE.Vector3(0, 2, 11);
  shake = 0;
  punch = 0;
  protected rise = 0.42;
  protected orbit = 0;
  /** A cut: the camera is there at once. */
  leap() {
    this.sharp = true;
  }
  private sharp = false;
  /** A push from outside of the fight. */
  jolt(k: number) {
    this.shake = Math.max(this.shake, 0.3 * k);
    this.punch = Math.max(this.punch, k);
  }
  /** the picture shows a face, and the next one will not */ private near = false;
  /** An epic strike: the face while the name is called, the whole body as it gathers, and from below and far away what comes of it. */
  private grand(w: World, i: 0 | 1, tz: number): Aim {
    const f = w.f[i],
      d = f.facing,
      calm = calmOf(w, i),
      tall = this.cam.aspect < 1,
      x = f.x * MM;
    if (calm !== undefined) {
      const { mouth } = this.rigs[i];
      if (calm < FACE) {
        this.near = true;
        return {
          x: mouth.x - d * 0.06,
          y: mouth.y + 0.06,
          // near enough to read it, and from the front rather than from the side
          z: (tall ? 4.6 : 3.3) - calm * 1.5,
          turn: d * 0.62,
          up: -0.12,
          rate: w.freeze > EPIC - 2 ? Infinity : 14,
        };
      }
      const cut = this.near;
      this.near = false;
      if (calm < 0.7)
        return { x: x + d * 0.35, y: 1.5, z: tall ? 9.4 : 6.4, turn: d * (-0.42 + calm * 0.3), up: -0.95, rate: cut ? Infinity : 11 };
      return { x: x + d * 0.5, y: 1.75, z: (tall ? 11 : 7.6) - (calm - 0.7) * 2.6, turn: d * -0.14, up: -1.1, rate: 9 };
    }
    const { y = 2.6, z = 14, ahead = 0 } = EPICS[f.char]?.view ?? {};
    return {
      x: Math.max(-4.2, Math.min(4.2, ((x + w.f[1 - i].x * MM) / 2) * 0.9 + d * ahead)),
      y,
      z: Math.max(tz, z * (tall ? 1.5 : 1)),
      turn: d * 0.1,
      up: -y * 0.42,
      rate: 7,
    };
  }
  /** Where the camera would like to be. */
  protected shot(w: World, { after, cinema, hold, holy }: Instant): Aim {
    // A film knows its own way and has already smoothed it.
    if (this.opt.film) return { ...this.opt.film, rate: this.sharp ? Infinity : 40 };
    const enter = w.entry ?? ENTRY;
    const [a, b] = w.f;
    const mid = ((a.x + b.x) / 2) * MM,
      gap = Math.abs(a.x - b.x) * MM,
      // whoever flies up as something with wings needs room above
      top = Math.max(...w.f.map((f) => f.y * MM + (f.y > 0 && moveOf(f)?.soar ? 1.7 : 0)));
    let tx = Math.max(-4.2, Math.min(4.2, mid)),
      ty = 1.86 + Math.max(0, top - 0.5) * 0.3,
      tz = Math.max(FAR, FAR + (top - 1.6) * 0.5);
    // Classic framing: fighters under half the screen height, camera distance almost constant.
    // Whoever is three metres long needs room behind him, too.
    const snake = wyrmOf(w),
      bulk = w.boss?.kind === 'mole' && w.boss.stage < 3 ? 1.7 : 0;
    if (bulk) tx += Math.sign(b.x - a.x || 1) * bulk * 0.3;
    tz = Math.max(tz + bulk * 0.5, (gap + 2.9 + bulk) / (0.536 * this.cam.aspect));
    if (snake) {
      // The one in the water may be anywhere: the picture stays with the fighter and leaves room for three necks.
      const near = Math.max(-1, Math.min(1, (b.x - a.x) / 5000));
      tx = Math.max(-3.4, Math.min(3.4, a.x * MM * 0.62 + near * 1.5));
      ty = 2.35 + Math.max(0, a.y * MM - 1) * 0.2;
      tz = Math.max(12.6, 7.4 / (0.536 * this.cam.aspect));
    }
    let rate = 6,
      turn = this.look.x * 0.018;
    let up = 0.42;
    const great = holy ? -1 : w.f.findIndex((f, i) => raging(f) && (!w.freeze || w.freezeBy === i));
    if (holy) {
      // Low and close while the beast gathers, back and up with it, then a slow half turn around the open wings.
      const f = w.f[w.freezeBy],
        d = f.facing,
        far = Math.max(1, 1.45 / this.cam.aspect);
      tx = f.x * MM;
      rate = 7;
      if (holy < 28) {
        tx += d * 0.3;
        ty = 1.15;
        tz = 5.4 * far;
        turn = d * -0.45;
        up = -0.6;
      } else if (holy < BREAK) {
        ty = 2.0;
        tz = 7 * far;
        turn = d * -0.2;
        up = -1.3;
      } else if (holy < 98) {
        ty = 2.45;
        tz = 7.6 * far;
        turn = d * (0.1 + (holy - BREAK) * 0.009);
        up = -1.2;
        rate = 10;
      } else {
        ty = 1.7;
        tz = 8.8 * far;
        turn = d * 0.2;
        up = 0;
        rate = 9;
      }
    } else if (great >= 0) {
      ({ x: tx, y: ty, z: tz, turn, up, rate } = this.grand(w, great as 0 | 1, tz));
    } else if (w.freeze > 0) {
      const f = w.f[w.freezeBy];
      const { pause } = showFor(f),
        hits = f.state === 'attack',
        [ahead, high, near] = hits ? pause.attack : pause.form;
      tx = f.x * MM + f.facing * ahead;
      ty = high + f.y * MM;
      tz = near * (this.cam.aspect < 1 && hits ? 1.75 : 1);
      rate = 13;
      turn = f.facing * -0.34;
      if (f.y > 0) {
        ty += pause.air;
        tz *= 1.3;
      }
      if (f.move === 'super' && pause.super) {
        ty = pause.super[0];
        tz *= pause.super[1];
      }
    } else if (w.phase === 'ko' && w.winner >= 0 && w.phaseT > (tame(w) ? 110 : 80)) {
      // First the whole winner, then the face.
      const f = w.f[w.winner],
        near = Math.max(0, Math.min(1, (w.phaseT - 118) / 40)),
        far = Math.max(1, 1.15 / this.cam.aspect),
        { mouth } = this.rigs[w.winner];
      tx = f.x * MM + (mouth.x - f.x * MM) * near * 0.75;
      ty = 1.5 + (mouth.y - 0.1 - 1.5) * near;
      tz = (7 - 3 * near) * far;
      rate = 3;
      turn = Math.sin((w.phaseT - 80) * 0.012) * 0.3;
      up = 0.42 - near * 0.5;
    }
    if (hold) {
      tx = ((a.x + b.x) / 2) * MM;
      ty = 1.6 + Math.max(0, hold.y - 1400) * MM * 0.22;
      tz = 8.4 * Math.max(1, 1.35 / this.cam.aspect);
      turn = w.sceneDir * -0.16;
      rate = 7;
    } else if (cinema && w.freeze === 0) {
      // Each part of a finale has its own place for the camera; tall screens keep both beasts in the frame.
      const f = w.f[w.sceneBy],
        v = w.f[1 - w.sceneBy];
      ({
        x: tx,
        y: ty,
        z: tz,
        turn,
        up,
        rate,
      } = showOf(f.char).film({
        t: w.scene,
        a: f,
        v,
        ax: f.x * MM,
        ay: f.y * MM,
        vx: v.x * MM,
        d: w.sceneDir,
        far: Math.max(1, 1.5 / this.cam.aspect),
      }));
    } else if (after && w.f[w.sceneBy].touched && w.phase === 'fight') {
      ty = 1.7;
      tz = Math.max(tz, 9.4);
      rate = 5;
    }
    if (this.cam.aspect < 1) up = Math.max(up, w.f[0].y + w.f[1].y > 3000 ? -0.4 : 0.6); // a tall screen sees too much rock from below
    if (this.opt.menu) {
      const wide = this.cam.aspect > 1;
      tz = wide ? FAR : 23.5;
      ty = wide ? 0.62 : 1;
      tx = 0;
      if (this.opt.window) {
        // as large as the free part of the page lets them be
        const [top, bottom] = this.opt.window;
        tz = Math.max(2.9 / (SPREAD * (bottom - top)), (wide ? 5.4 : 4.5) / (SPREAD * this.cam.aspect), 7);
        ty = 0.9;
      }
      if (this.staged) {
        // The menu is out of the way: come closer, but keep both of them in the picture.
        const small = w.f[0].form < 0 && w.f[1].form < 0;
        tz = Math.max(small ? 6.6 : 8.4, 9.6 / this.cam.aspect);
        ty = small ? 0.8 : 1.15;
        rate = 1.7;
      }
    } else if (w.phase === 'intro' && w.round === 1 && w.phaseT < enter.t[0] + enter.t[1] + 6) {
      // Entrances: low, close, one fighter at a time.
      const second = w.phaseT >= enter.t[0] + 6,
        f = w.f[second ? 1 - enter.first : enter.first],
        long = enter.t[second ? 1 : 0],
        k = Math.min(1, (w.phaseT - (second ? enter.t[0] : 0)) / long);
      tx = f.x * MM + f.facing * (0.5 - k * 0.3);
      ty = 1.45;
      tz = ((this.cam.aspect < 1 ? 10 : 5.6) - k * 0.6) * (w.boss && f === b ? 1.5 : 1);
      rate = 11;
      turn = f.facing * (-0.42 + k * 0.3);
      const speaker = this.rigs[f === a ? 0 : 1];
      if (speaker.face.speech.told && !(w.boss && f === b)) {
        // First the gesture, then the face that speaks.
        const near = ease(clamp((k - 0.22) / 0.4)),
          { mouth } = speaker;
        tx += (mouth.x + f.facing * 0.12 - tx) * near * 0.85;
        ty += (mouth.y + (f.form < 0 ? 0.02 : -0.27) - ty) * near;
        tz *= 1 - (f.form < 0 ? 0.34 : 0.43) * near;
        turn = f.facing * (-0.42 + k * 0.3 + near * 0.62);
        rate = 11 - 5 * near;
      }
      if (snake && f === b) {
        // out of the sea, all three
        tx = 0;
        ty = 3 + k * 0.5;
        tz = (this.cam.aspect < 1 ? 19 : 12.5) + k * 1.4;
        turn = 0.24 - k * 0.2;
        up = -0.5;
      }
    } else if (w.phase === 'ko' && w.phaseT < (tame(w) ? 110 : 34) && w.winner >= 0) {
      const v = w.f[1 - w.winner];
      tx = v.x * MM;
      ty = 1.4 + v.y * MM * 0.5;
      tz = this.cam.aspect < 1 ? 11 : 6.4;
      if (snake) {
        tx = v.x * MM + v.facing * 0.8;
        ty = 1.3;
        tz = this.cam.aspect < 1 ? 11 : 7.4;
      } else if (w.boss?.stage === 3) {
        // down to the one who has fallen asleep
        ty = 0.55;
        tz = this.cam.aspect < 1 ? 7.4 : 4.6;
      }
      rate = 12;
      turn = v.facing * 0.4;
    }
    const court = this.judged(w);
    if (court) ({ x: tx, y: ty, z: tz, turn, up, rate } = court);
    const rest = this.resting(w);
    if (rest) {
      // Between two rounds: from the one who has to think to the one who does not.
      const f = w.f[rest.who],
        small = f.form < 0,
        tall = this.cam.aspect < 1;
      tx = f.x * MM + f.facing * (small ? 0.16 : 0.34 - rest.k * 0.14);
      ty = small ? 0.4 : f.form === 2 ? 1.6 : 1.46;
      tz = (small ? (tall ? 6.8 : 4.9) : (tall ? 9.8 : 6.5) + (f.form === 2 ? 1 : 0)) - rest.k * 0.5;
      turn = f.facing * (-0.36 + rest.k * 0.2);
      up = 0.24;
      rate = this.jump ? Infinity : 10;
    }
    const { parting } = this;
    if (parting) {
      const small = w.f[0].form < 0 && w.f[1].form < 0;
      tx = parting.middle;
      ty = small ? 0.75 : 1.2;
      tz = Math.max(small ? 5.4 : 7.2, ((parting.apart + (small ? 2 : 3)) * 1.8) / this.cam.aspect);
      turn = 0;
      up = 0.3;
      rate = this.cam.aspect < 1 ? 5 : 2.6;
    }
    if (this.opt.dex) {
      // One beast at a time, as large as its stage allows.
      const wide = this.cam.aspect > 1;
      tx = 0;
      const calm = !this.opt.focus && w.f[0].char === 'nenaid';
      ty = calm ? 1.2 : [0.62, 1.5, 1.55, 1.75][this.opt.focus];
      tz =
        (isBoss(w.f[0].char) ? [4.4, 9.2, 9.6, 10.4] : [4.4, 7.9, 8.2, 9.6])[calm ? 1 : this.opt.focus] *
        (wide ? Math.max(1, 1.62 / this.cam.aspect) : Math.max(1.75, 0.95 / this.cam.aspect));
      rate = 6;
    }
    if (this.opt.menu || this.opt.dex) turn = 0;
    this.pair = !this.opt.menu && !this.opt.dex && tame(w) && (w.phase === 'end' || (w.phase === 'ko' && w.phaseT > 110));
    if (this.pair) {
      // the fighter and the one asleep beside him, together
      tx = ((w.f[0].x + w.f[1].x) / 2) * MM;
      ty = 1.1;
      tz = this.cam.aspect < 1 ? 9.2 : 9.6;
      if (snake) {
        ty = 1.9;
        tz = this.cam.aspect < 1 ? 13 : 10.6;
      }
      turn = 0;
      up = 0.4;
      rate = 3;
    }
    const { boast } = this;
    if (boast) {
      const f = w.f[boast.who];
      this.pair = false;
      return closeup(
        boast.k,
        f.facing,
        f.x * MM,
        this.rigs[boast.who].mouth,
        f.form < 0 ? 0.6 : f.form === 2 ? 1.15 : 1,
        this.cam.aspect < 1,
      );
    }
    return { x: tx, y: ty, z: tz, turn, up, rate };
  }
  /** somebody fell asleep at the feet of the winner: the words must not cover him */ private pair = false;
  private raised = 0;
  /** how far a menu has pushed the picture up, in heights of the screen */ private lifted = 0;
  /** Somebody is being judged: where the camera stands meanwhile. */
  protected judged(_w: World): Aim | null {
    return null;
  }
  /** The winner has the word: who, and how much of his time has gone, 0..1. */
  protected get boast(): { who: 0 | 1; k: number } | null {
    return null;
  }
  /** The match is over and the two have something to settle: where that is, m. */
  protected get parting(): { middle: number; apart: number } | null {
    return null;
  }
  /** The pause between two rounds: who is looked at, and for how long already, 0..1. */
  protected resting(_w: World): { who: 0 | 1; k: number } | null {
    return null;
  }
  /** The next picture is a cut, not a movement. */
  protected jump = false;
  /** Do the two behind the menu play a scene that somebody watches? */
  protected get staged() {
    return false;
  }
  /** Brings the camera there, softly, and shakes it. */
  protected follow({ x: tx, y: ty, z: tz, turn, up, rate }: Aim, dt: number, time: number) {
    const film = !!this.opt.film,
      k = rate === Infinity ? 1 : 1 - Math.exp(-rate * dt);
    const cut = this.jump;
    this.sharp = this.jump = false;
    if (cut) this.shake = this.punch = 0;
    this.rise += (up - this.rise) * (film || cut ? k : 1 - Math.exp(-8 * dt));
    this.orbit += (turn - this.orbit) * (film || cut ? k : k * 0.7);
    this.look.x += (tx - this.look.x) * k;
    this.look.y += (ty - this.look.y) * k;
    this.pos.z += (tz - this.pos.z) * k;
    this.pos.x = this.look.x;
    this.pos.y += (Math.max(0.22, ty + this.rise) - this.pos.y) * k;
    this.shake *= Math.exp(-dt * 9);
    this.punch *= Math.exp(-dt * 8);
    const s = this.opt.shake ? this.shake : 0,
      sx = Math.sin(time * 91) * s,
      sy = Math.cos(time * 77) * s;
    this.raised += ((this.pair && this.cam.aspect > 1 ? 1 : 0) - this.raised) * (1 - Math.exp(-3 * dt));
    const far = this.pos.z - (this.opt.shake ? this.punch : 0),
      deep = this.opt.film?.deep ?? 0;
    this.cam.position.set(this.pos.x + Math.sin(this.orbit) * far + sx, this.pos.y + sy, Math.cos(this.orbit) * far - deep);
    this.cam.lookAt(this.look.x + sx * 0.6, this.look.y + sy * 0.6, -deep);
    // A menu wants the feet of the two on its own upper edge: slide the picture there without sinking the camera.
    const asp = this.cam.aspect,
      free = this.opt.window;
    let lift = 0;
    if (this.opt.menu && !this.staged) lift = free ? 0.5 + ty / (SPREAD * tz) - free[1] + (free[1] - free[0]) * 0.05 : asp <= 1 ? 0.215 : 0;
    this.lifted += (lift - this.lifted) * (1 - Math.exp(-(this.staged ? 1.7 : 6) * dt));
    // The beast of the bestiary stands beside its page, or above it on a tall screen.
    if (this.opt.dex) this.cam.setViewOffset(asp, 1, asp > 1 ? asp * 0.2 : 0, asp > 1 ? 0.045 : 0.2, asp, 1);
    else if (this.raised > 0.002) this.cam.setViewOffset(asp, 1, 0, 0.2 * this.raised, asp, 1);
    else if (this.opt.menu && Math.abs(this.lifted) > 0.001) this.cam.setViewOffset(asp, 1, 0, this.lifted, asp, 1);
    else if (this.cam.view?.enabled) this.cam.clearViewOffset();
  }
}
