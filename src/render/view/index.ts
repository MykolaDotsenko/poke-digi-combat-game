import { gleams } from '../gleam';
import { border } from '../saga/border';
import { MORNING } from '../lands/mezha';
import { maxHp } from '../../sim/fighter';
import { Report } from './report';
import * as THREE from 'three/webgpu';
import type { Fighter, World } from '../../sim/types';
import { Rig } from '../rig';
import { Pup } from '../pup';
import type { Fuss, Habit, Leisure, Whim } from '../habit';
import type { Who } from '../../audio/voice';
import { Hydra } from '../hydra';
import { Brute } from '../brute';
import { Breather } from '../breather';
import { BREAK, ENTRY } from '../../sim/constants';
import { LANDS } from '../lands';
import type { Instant } from './camera';
import { grip } from '../../sim/grip';
import { rite } from '../../sim/scene';
import { PALETTE } from '../fx/pool';
import { CHARS } from '../../sim/chars';
import { MM } from '../units';
import { Coda } from '../coda';
import { Triumph } from '../triumph';
import { Judge } from '../doom';
import { Duo, type Player } from '../duet';
import { FACE, calmOf } from '../epic';
import type { Blow } from '../motion';

/** The whole picture, frame by frame. */
export class View extends Report {
  protected low = 0;
  protected drama = 0;
  protected cool = 0;
  private solo = false;
  protected col = new THREE.Color();
  frame(w: World, ticks: number, dt: number, time: number, draw = true) {
    const m = this.moment(w);
    this.steps = ticks;
    this.stage.rays.value +=
      ((w.freeze > 0 ? 1 : m.cinema || m.after || w.doom?.stage === 'play' || w.f[1].char === 'nenaid' ? 0 : this.stage.rays.value) -
        this.stage.rays.value) *
      Math.min(1, dt * 12);
    if (m.holy) this.stage.rays.value *= m.holy < BREAK ? 0.15 : 0.55; // still air first, then the light breaks out
    this.drama +=
      ((w.freeze > 0
        ? 1
        : m.cinema
          ? 0.86
          : w.doom?.stage === 'play'
            ? Math.max(0.12, this.night * 0.85)
            : m.after
              ? 0.7
              : this.night * 0.8) -
        this.drama) *
      Math.min(1, dt * 14);
    // an epic strike brings an air of its own
    this.stage.drama.value = this.drama * (1 - this.epics.shade);
    this.night = Math.max(0, this.night - dt * 2.4);
    this.figures(w, m, ticks, dt, time);
    this.watch(dt, time);
    this.follow(this.shot(w, m), dt, time);
    this.lamps(w, m, dt);
    const [p, q] = w.f;
    // no shadow under somebody who is not there
    const [m0, m1] = ([p, q] as const).map((f, i) => (this.judge.gone(w, i as 0 | 1) ? 60 : f.y * MM));
    this.stage.update(time, dt, this.look.x, this.orbit, [p.x * MM, m0, q.x * MM, m1]);
    this.lens.aim(this.cam, this.stage.slide);
    this.lens.split.value = this.opt.shake ? this.punch * 0.009 : 0;
    this.lens.frame(this.cam.aspect, this.pos.z, 1, LANDS[this.stage.place!].air.wet);
    this.cool -= dt;
    if (this.cool < 0) {
      this.cool = 0.045;
      LANDS[this.stage.place!].weather(this.fx, this.look.x);
    }

    if (!draw) return;
    this.pace(dt);
    this.paint();
  }
  /** What kind of moment this is; the figures, the camera and the lamps all ask. */
  protected moment(w: World): Instant {
    return {
      after: w.f.some((f) => f.state === 'attack' && f.move === 'finale' && (!f.touched || f.t < 56)),
      cinema: w.sceneOn && w.sceneMove === 'finale',
      hold: w.sceneOn && w.sceneMove === 'throw' && w.freeze === 0 ? grip(w.f[w.sceneBy], w.scene, w.sceneFrom) : undefined,
      holy: rite(w),
    };
  }
  /** Moves both fighters, whatever flies between them, and all effects. */
  protected figures(w: World, { cinema, hold, holy }: Instant, ticks: number, dt: number, time: number) {
    this.triumph.tick(w, ticks);
    if (ticks) this.glory(w);
    if (this.breather.direct(w, this.rigs.map((r) => (r instanceof Rig ? r : null)) as [Rig | null, Rig | null])) this.jump = true;
    const cast = (this.cast = this.direct(w, ticks)),
      b = w.f[1], // Poses keep snapping to the contact frame during hitstop; that is what sells the blow.
      run = w.freeze > 0 ? 0 : ticks;
    // The held body moves first, so that the hands can find it.
    for (const i of (hold && w.sceneBy === 0 ? [1, 0] : [0, 1]) as (0 | 1)[]) {
      const f = cast[i];
      // In the finale freeze only the attacker keeps moving, into its charge pose.
      const own = w.freeze > 0 && w.freezeBy === i;
      const r = this.rigs[i];
      if (r instanceof Brute) r.boss = w.boss?.kind === 'mole' ? w.boss : undefined;
      else if (r instanceof Hydra) {
        r.boss = w.boss?.kind === 'wyrm' ? w.boss : undefined;
        r.shots = w.shots;
        this.shore(w);
      } else if (!this.opt.film) {
        (r as Rig).lounge(this.idle(w, i), i);
        const { parley, face } = r as Rig,
          { boast } = this;
        parley.on = this.speaks(w, i);
        parley.aside = boast?.who === i ? 15 : 0;
        // open eyes while he speaks; the proud wink comes after the last word
        const small = w.f[i].form < 0;
        if (boast) face.meets = boast.who === i && boast.k < 0.84 ? (small ? 'calm' : 'keen') : null;
        else if (small && w.phase === 'intro') face.meets = parley.on ? 'calm' : null;
      }
      if (!this.judge.lives(w, i)) {
        this.judge.shape(w, i);
        continue;
      }
      r.group.rotation.y = 0;
      (r.blow as Blow).calm = calmOf(w, i);
      r.update(
        f,
        own || holy ? ticks : run,
        time,
        this.col.set(f.form === 2 ? '#ffd884' : PALETTE[CHARS[f.char].element].mid),
        w.hitstop > 0,
        cast[1 - i],
        own && holy ? holy : cinema && w.sceneBy === i ? w.scene : 0,
        hold && { ...hold, t: w.scene, by: w.sceneBy === i, char: w.f[w.sceneBy].char },
        this.rigs[1 - i] as Rig,
      );
      this.judge.shape(w, i);
      const blow = this.rigs[i].blade(this.root, this.tip);
      this.fx.swipe(i, blow, this.root, this.tip, CHARS[f.char].element, ticks);
      if (ticks) this.trace(i, blow && run > 0 && w.hitstop === 0);
    }
    this.sparks();
    // A beaten echo goes back to sparks, and the sparks go to the winner.
    const lost =
        w.winner >= 0 && !this.judge.on(w) && w.doom?.stage !== 'fall' && this.rigs[1 - w.winner].echo && w.f[w.winner].rounds >= w.wins
          ? 1 - w.winner
          : -1,
      fade = lost < 0 ? 0 : w.phase === 'end' ? 1 : w.phase === 'ko' ? Math.max(0, Math.min(1, (w.phaseT - 74) / 70)) : 0;
    if (lost >= 0) {
      this.rigs[lost].dissolve(fade);
      if (fade > 0 && fade < 1 && ticks) this.fx.motes(w.f[lost].x * MM, w.f[1 - lost].x * MM, CHARS[w.f[lost].char].element);
    }
    if (this.crown) this.crown.group.rotation.y = 0;
    if (this.opt.dex && this.crown instanceof Rig) this.crown.lounge(true);
    const { third } = this.opt;
    if (third && this.crown) {
      this.crown.update(third.f, run, time + 0.7, this.col.set(PALETTE[CHARS[third.f.char].element].mid), false);
      this.crown.group.position.z = third.z;
    } else this.crown?.update({ ...b, form: 2 }, run, time + 1.3, this.col.set('#ffd884'), false);
    // the face of the one who calls: everybody else is out of the picture for that moment
    const caller = ([0, 1] as const).find((i) => (calmOf(w, i) ?? 1) < FACE);
    if (caller !== undefined || this.solo) {
      this.rigs[caller === undefined ? 0 : 1 - caller].group.visible = this.rigs[caller ?? 1].group.visible = caller === undefined;
      if (caller !== undefined) this.rigs[caller].group.visible = true;
      for (const c of this.cubs) c.group.visible = caller === undefined;
      this.solo = caller !== undefined;
    }
    this.epics.frame(w, this.rigs, run || w.freeze ? ticks : 0, dt, time, this.look.x, this.opt.flash);
    if (this.opt.dex) this.display();
    this.fidget(w);
    this.judge.show(w, this);
    this.shake = Math.max(this.shake, this.peril.frame(w.hazard, w.freeze || w.sceneOn ? 0 : ticks, w.freeze ? 0 : dt, time, this.fx));
    this.rigs.forEach((r, i) => (this.fx.herds[i] = r instanceof Rig ? r.herd : undefined));
    this.fx.shots(w.shots);
    gleams.limit = this.opt.flash ? 1 : 0.4;
    this.fx.update(w.hitstop > 0 ? dt * 0.35 : dt, time);
  }
  /** The arena at the Border follows the serpent: a deeper furrow, no light, and at the end a morning. */
  private shore(w: World) {
    const b = w.boss;
    if (b?.kind !== 'wyrm') return;
    const f = w.f[1],
      left = b.stage ? f.hp / maxHp(f) : 1,
      fed = b.stage === 2 && (f.state === 'ko' || (f.state === 'attack' && f.t >= 60));
    border.cut = b.stage ? 1 - left * 0.4 : b.heads.filter((h) => h.held).length * 0.18;
    border.dark = b.dark ? 1 : 0;
    if (fed && !border.dawn) this.daylight('mezha', MORNING);
    border.dawn = fed ? 1 : 0;
  }
  /** In the menu the two of them play little scenes; then they are not where the rules left them. */
  private direct(w: World, ticks: number) {
    const { menu, dex, film } = this.opt,
      [a, b] = this.rigs;
    if (this.judge.on(w)) return this.judge.direct(w, this.rigs as unknown as [Rig, Rig]);
    if (this.coda.on(w)) return this.coda.direct(w, this.rigs as unknown as [Player, Player], ticks);
    return this.duo.direct(
      w,
      a instanceof Rig && b instanceof Rig ? ([a, b] as [Player, Player]) : null,
      ticks,
      menu && !dex && !film && w.phase === 'fight',
      this.opt.quiet,
    );
  }
  readonly duo = new Duo();
  private readonly breather = new Breather();
  protected resting(w: World) {
    return this.breather.on(w) ? this.breather.turn(w) : null;
  }
  private readonly judge = new Judge();
  protected judged(w: World) {
    return this.judge.film(w, this.cam.aspect);
  }
  private readonly triumph = new Triumph();
  protected get boast() {
    return this.triumph.now;
  }
  /** The match is over and the winner has something to say for so many ticks; 0 = he has finished. Answers whether there is a face to say it. */
  acclaim(w: World, ticks: number) {
    this.triumph.over();
    for (const r of this.rigs) if (r instanceof Rig) r.face.meets = null;
    if (!ticks || w.winner < 0 || !(this.rigs[w.winner] instanceof Rig)) return false;
    this.triumph.begin(w, ticks);
    return true;
  }
  /** Sparks of his element rise round him with the first words. */
  private glory(w: World) {
    const { at } = this.triumph;
    if (at < 0 || at > 46 || at % 3) return;
    const f = w.f[w.winner];
    this.fx.aura(f.x * MM, f.y * MM, f.form < 0 ? 1.1 : f.form === 2 ? 2.6 : 2, CHARS[f.char].element, false);
  }
  private readonly coda = new Coda();
  /** The match is over: plays what happens between the two, if they have something to play, and answers with its length in ticks. */
  epilogue(w: World) {
    if (w.winner < 0 || w.boss || w.doom?.stage === 'done' || this.rigs.some((r) => !(r instanceof Rig) || r.echo)) return 0;
    return this.coda.begin(w, this.rigs as unknown as [Player, Player]);
  }
  /** The name of the scene that is being played now. */
  get playing() {
    return this.coda.now?.name ?? this.duo.now?.name ?? '';
  }
  protected get staged() {
    return this.opt.quiet && !!this.duo.now;
  }
  protected get parting() {
    return this.coda.now ? this.coda.spot : null;
  }
  private cast!: readonly [Fighter, Fighter];
  /** Begins the scene of this pair now; for the checks. */
  playlet(w: World) {
    return this.duo.play(w, this.rigs as unknown as [Player, Player]);
  }
  /** Nobody asks anything of this one: the menu, the bestiary, and the entrance of the other. */
  private idle(w: World, i: 0 | 1) {
    if (this.opt.menu || this.opt.dex || this.coda.now || this.breather.on(w)) return true;
    if (this.judge.idle(w, i)) return true;
    const { first, t } = w.entry ?? ENTRY;
    return w.phase === 'intro' && w.round === 1 && w.phaseT < 10 + (i === first ? 0 : t[0]);
  }
  /** Its entrance, and it has something to say. */
  private speaks(w: World, i: 0 | 1) {
    if (this.boast) return this.boast.who === i;
    const { first, t } = w.entry ?? ENTRY,
      from = i === first ? 0 : t[0];
    return (
      w.phase === 'intro' &&
      w.round === 1 &&
      this.rigs[i].face.speech.told &&
      w.phaseT >= from + 10 &&
      w.phaseT < from + t[i === first ? 0 : 1]
    );
  }
  /** Light, dust and noises of the habits. */
  private fidget(w: World) {
    if (this.opt.film) return;
    const { focus, dex } = this.opt;
    ([0, 1, 2] as const).forEach((i) => {
      const r = i > 1 ? this.crown : this.rigs[i];
      if (!(r instanceof Rig) || !r.group.visible) return;
      const at = this.part(i ? 1 : 0, r),
        mate = (this.duo.now || this.coda.now) && i < 2 ? this.part(i ? 0 : 1, this.rigs[1 - i] as Rig) : undefined;
      this.fuss(r.idler, { ...at, mate }, !dex && at.size < 1 ? `${r.char} cub` : r.char);
    });
    const [c] = this.cubs;
    if (dex && !focus && c instanceof Pup) this.fuss(c.leisure, { ...c.spots(), t: 0, x: 0, d: 1, size: 0.45 }, `${dex} cub`);
  }
  /** Where one of the two is and where light and dust begin on it. */
  private part(i: 0 | 1, r: Rig): Fuss {
    const f = this.cast[i];
    return { t: 0, x: f.x * MM, d: f.facing, size: f.form < 0 && !this.opt.dex ? 0.6 : 1, mouth: r.mouth, hand: r.hand, core: r.core };
  }
  private fuss(l: Leisure<Habit> | Leisure<Whim>, at: Fuss, who: Who) {
    (l as Leisure<Habit>).each((t, h) => {
      at.t = t;
      h.show?.(this, at);
      for (const [when, what] of h.sounds) if (when === t) this.onhabit(who, what, at.x);
    });
  }
  onhabit = (_who: Who, _what: string, _x: number) => {};
  /** The one on the page shows its next habit; answers with what it is and how long it takes. */
  habit(n?: number) {
    const at = this.opt.focus,
      r = at ? [this.rigs[0], this.rigs[1], this.crown][at - 1] : this.cubs[0];
    return (r instanceof Rig ? r.idler : r instanceof Pup ? r.leisure : null)?.ask(n);
  }
  /** Tells the lens how far the striking limb has come since the last tick. */
  private trace(i: 0 | 1, blow: boolean) {
    const was = this.struck[i],
      now = this.tip.clone().project(this.cam),
      at = new THREE.Vector2(now.x * 0.5 + 0.5, 0.5 - now.y * 0.5);
    const way = was && at.clone().sub(was),
      far = way ? way.length() : 0;
    // a leap of the limb between two pictures is a change of pose, not a movement
    this.lens.smear(
      i,
      blow && way && far > 0.006 && far < 0.3 ? { tip: at, way: way.clampLength(0, 0.07), wide: 0.62 / this.pos.z } : null,
    );
    this.struck[i] = blow ? at : null;
  }
  private struck: (THREE.Vector2 | null)[] = [null, null];
  /** The bestiary shows one stage at a time; the new one steps out of light. */
  private display() {
    const at = this.opt.focus,
      all = [this.cubs[0], this.rigs[0], this.rigs[1], this.crown];
    // the serpent has no young: what it is without its hunger is its first neck, asleep
    if (!at && !all[0]) [all[0], all[1]] = [all[1], all[0]] as unknown as typeof all;
    if (at !== this.shown) {
      if (this.shown >= 0 && at) (all[at] as Rig).greet();
      if (this.rigs[0] instanceof Hydra) this.rigs[0].quiet(!at);
      this.shown = at;
      this.turned = 0;
    }
    this.turned += (this.opt.spin - this.turned) * 0.22;
    all.forEach((r, i) => {
      if (!r) return;
      r.group.visible = i === at;
      if (i) r.group.rotation.y = -0.3 + this.turned;
    });
  }
  private turned = 0;
  private steps = 0;
  /** The young at the edge of the ring. */
  protected watch(dt: number, time: number) {
    this.cubs.forEach((c, i) => {
      // The two who are not fighting watch from the back; the third place is by the left edge.
      const show = this.opt.dex === c.char,
        side = i % 2 ? 1 : -1,
        x = [-3.05, 3.05, -4.75, 4.6][i];
      c.group.position.x = show ? 0 : x;
      c.group.position.z = show ? 0 : i > 1 ? -3.5 : -2.9;
      if (c instanceof Pup) {
        c.alone(this.steps, time);
        c.group.rotation.y = -0.18 + this.turned;
        return;
      }
      c.group.rotation.y = show ? -0.6 + this.turned : i % 2 ? -2.2 : -0.95;
      c.update(dt, time, show ? 2 : this.look.x * side * -1);
    });
  }
  protected lamps(w: World, { cinema }: Instant, dt: number) {
    this.sun.position.x = this.look.x - 3.5;
    this.sun.target.position.set(this.look.x, 0, 0);
    this.sun.target.updateMatrixWorld();
    // Lightning and furnace light the fighters through the rim lamps, which costs nothing extra.
    this.bolt *= Math.exp(-dt * 7);
    this.low += ((cinema ? 1 : 0) - this.low) * Math.min(1, dt * 8);
    const air = this.air(this.stage.place!),
      fire = CHARS[w.f[w.sceneBy].char].element === 'ember',
      blaze = this.opt.flash ? this.bolt : this.bolt * 0.35;
    this.sun.intensity = air.sun[1] * (1 - this.low * 0.5) + blaze * (fire ? 2 : 1.4);
    this.rims[0].intensity = air.rift[1] + this.low * 2.2 + (fire ? 0 : blaze * 9);
    this.rims[1].intensity = air.kick[1] + (fire ? blaze * 9 + this.low * 2 : 0);
  }
  /** Lightning of a film: the sky and the edges of the beasts light up together. */
  lightning(k: number) {
    this.stage.storm.value = k;
    this.bolt = Math.max(this.bolt, k);
  }
  private ease = 0;
  private tried = false;
  /** Weak devices drop what costs most first: size that can be won back, then shadows of contact and beams, then the line and the glow. */
  protected pace(dt: number) {
    this.slow = dt > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (!this.auto || navigator.webdriver) return;
    // A device that has kept up for ten seconds is given the finest picture once; if that was too much, it never is again.
    this.ease = dt < 0.0185 && this.level === 0 ? this.ease + 1 : 0;
    if (this.ease > 600 && !this.tried && this.spare() > 1.1) {
      this.tried = true;
      this.quality(-1, true);
    } else if (this.level < 0 && this.slow > 24) this.quality(0, true);
    if (this.slow > 80 && this.level < 4) {
      this.slow = 0;
      this.quality(this.level + 1, true);
      this.onslow(this.level);
    }
  }
}
