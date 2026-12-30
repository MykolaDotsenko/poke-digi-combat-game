import { gleams, heads } from '../gleam';
import { shades } from '../shades';
import { fine } from '../crust';
import * as THREE from 'three/webgpu';
import { Scenery } from './scenery';
import { Rig } from '../rig';
import { Cub } from '../cub';
import { Pup } from '../pup';
import { Brute, type Actor } from '../brute';
import { Hydra } from '../hydra';
import { CAST, isBoss, type CharId, type Form } from '../../sim/types';
import { forget } from '../sculpt';
import type { Mood } from '../face/mood';
import type { Cry, Speech } from '../face/speech';
import type { Ground } from '../../sim/hazard';
import type { Stage } from '../stage';

/** Who is on the set: the fighters, the young, those who wait for a rematch. */
export class Troupe extends Scenery {
  protected rigs: Actor[] = [];
  protected cubs: Cub[] = [];
  protected crown: Actor | null = null;
  protected slow = 0;
  protected auto = true;
  onslow = (_: number) => {};
  /** What happens on the set and makes a noise: see Stage. */
  set onsign(f: Stage['onsign']) {
    this.stage.onsign = f;
  }
  /** `level` = -1 (larger than the screen), 0 (everything) … 4 (the plainest). `auto` = it may change by itself. */
  quality(level: number, auto: boolean) {
    this.level = level;
    this.auto = auto;
    this.slow = 0;
    // Only the last step makes the canvas itself coarser; before that a smaller picture is enlarged along its edges.
    this.ratio = level < 4 ? 1 : 0.55;
    this.useBloom = level < 4;
    this.trim();
    this.stage.lush(level < 2 ? 1 : level < 4 ? 0.55 : 0.25);
    fine.value = level < 3 ? 1 : 0;
    this.resize();
    this.focusLens();
  }
  resize() {
    super.resize();
    if (this.level < 0) this.focusLens();
  }
  private focusLens() {
    if (this.level < 0) this.lens.use('peak', this.spare());
    else this.lens.use((['whole', 'rich', 'plain', 'fair', 'bare'] as const)[this.level], [1, 0.8, 0.66, 0.53, 0.82][this.level]);
  }
  protected dex = false;
  /** stage of growth the bestiary shows now */
  protected shown = -1;
  /** The bestiary shows everything there is; in a fight the young sit far away and need less. */
  protected trim() {
    const weak = this.level > 1;
    for (const c of this.cubs) c.detail(this.dex && !weak ? 0 : weak ? 2 : 1);
    for (const r of [...this.rigs, this.crown]) r?.thin(weak ? 2 : this.level > 0 ? 1 : 0);
  }
  /** Lets one of the two say something: `wait` seconds from now, or as `clock` tells. `null` = be quiet. */
  speak(by: number, ...line: Parameters<Speech['say']>) {
    this.rigs[by]?.face.speech.say(...line);
  }
  /** One of the two calls out. */
  cry(by: number, cry: Cry | null) {
    this.rigs[by]?.face.speech.call(cry);
  }
  /** Asks everybody on the set, or one of the two, for a certain face; null = back to what they feel. */
  mood(m: Mood | null, by?: 0 | 1 | 2) {
    for (const r of by === undefined ? [...this.rigs, this.crown, ...this.cubs] : [by > 1 ? this.crown : this.rigs[by]])
      if (r) r.face.pose = m;
  }
  /** Whether somebody on the set stands ready to fight or simply stands. */
  repose(on: boolean, by: 0 | 1 | 2) {
    const r = by > 1 ? this.crown : this.rigs[by];
    if (r instanceof Rig) {
      r.calm = on;
      r.free = false;
    }
  }
  /** One of the two steps off the set. */
  vanish(by: 0 | 1) {
    if (this.rigs[by]) this.rigs[by].group.visible = false;
  }
  /** Beasts that have been on screen wait here for a rematch; only the last few, so that a long evening with dozens of them does not fill the memory. */
  protected rested = new Map<string, Promise<Actor>>();
  protected young = new Map<string, Promise<Cub>>();
  protected rig(c: CharId, alt: boolean, echo: boolean, copy = '') {
    const k = `${c}${alt ? ' alt' : ''}${echo ? ' echo' : ''}${copy}`;
    let r: Promise<Actor> | undefined = this.rested.get(k);
    if (!r) {
      r = c === 'nenaid' ? Hydra.create(c) : isBoss(c) ? Brute.create(c) : Rig.create(c, alt, echo);
      r.catch(() => this.rested.delete(k));
    }
    this.rested.delete(k);
    this.rested.set(k, r);
    return r;
  }
  /** `alone` = on a page of its own, where it does more than watch. */
  protected cub(c: CharId, alone = false) {
    const k = alone && !isBoss(c) ? `${c} alone` : c;
    let r = this.young.get(k);
    if (!r) {
      r = k === c ? Cub.create(c) : Pup.fighter(c, false, false);
      r.catch(() => this.young.delete(k));
    }
    this.young.delete(k);
    this.young.set(k, r);
    return r;
  }
  /** Fetches everything for a pair of beasts and answers with the act of placing them, so that nothing on screen changes before all of it is here. */
  async fighters(
    a: CharId,
    b: CharId,
    o: { alt: boolean; echo: boolean; dex: boolean; full: boolean; forms?: [Form, Form]; guest?: CharId; seats?: CharId[]; third?: CharId },
  ) {
    // Three cubs watch: those of both fighters first, then the next ones in line.
    // Whoever fights as a cub cannot sit there too.
    const busy = [a, b].filter((_, i) => o.forms && o.forms[i] < 0),
      seats = o.seats
        ? [...o.seats]
        : o.dex
          ? a === 'nenaid'
            ? [] // his full self is one of the three necks
            : [a]
          : [...new Set([a, b, ...CAST])]
              .filter((c) => !busy.includes(c) && !isBoss(c))
              .slice(0, 3)
              .sort((x, y) => CAST.indexOf(x) - CAST.indexOf(y));
    // somebody who was a guest under the floor once, and now comes to look
    if (!o.dex && o.guest && ![a, b].includes(o.guest)) seats.push(o.guest);
    const [cubs, one, two, three] = await Promise.all([
      Promise.all(seats.map((c) => this.cub(c, o.dex))),
      this.rig(a, false, false),
      this.rig(b, o.alt && !o.echo, o.echo, a === b && !o.alt ? ' second' : ''),
      o.dex ? this.rig(a, false, false, ' third') : o.third ? this.rig(o.third, false, false) : null,
    ]);
    // What is inside of the last shape has to be ready before the shell bursts.
    await Promise.all(
      [one, two, three].map((r, i) => {
        const form = o.dex ? i : (o.forms?.[i] ?? 0);
        return r instanceof Brute && r.wear(form === 2 && !o.dex ? [2, -1] : [form]);
      }),
    );
    await Promise.all([one, two].map((r, i) => (o.forms?.[i] ?? 0) < 0 && r.brood()));
    if (o.full || o.dex) await Promise.all([one, two, three].map((r) => r?.full()));
    return () => {
      for (const r of [...this.rigs, this.crown, ...this.cubs]) r?.group.removeFromParent();
      this.rigs = [one, two];
      this.crown = three;
      this.cubs = cubs;
      this.mood(null);
      this.dex = o.dex;
      this.trim();
      for (const r of [one, two, three]) r?.reset();
      if (o.third) three!.young(false);
      for (const c of cubs) if (c instanceof Pup) c.rest();
      this.stage.mend();
      // those who come fully grown step out of light
      [one, two].forEach((r, i) => {
        const form = o.forms?.[i] ?? 0;
        r.young(form < 0);
        if (form > 0 && r instanceof Rig) r.show(form as 1 | 2);
        if (!form) return;
        r.greet();
      });
      for (const r of [one, two, three, ...cubs])
        if (r) {
          r.group.visible = true; // the bestiary may have hidden it
          r.group.rotation.y = 0;
          this.scene.add(r.group);
        }
      this.shown = -1;
      if (o.dex) {
        two.show(1);
        three!.show(2);
      } // the bestiary shows one figure for each stage
      this.sweep();
    };
  }
  /** Nanotech bodies of those in the menu are fetched while the player is still choosing. */
  ahead() {
    for (const r of this.rigs) r.full().catch(() => {});
  }
  protected sweep() {
    const spare = <K, T extends { char: CharId; dispose(): void }>(m: Map<K, Promise<T>>, most: number, used: (T | null)[]) => {
      for (const [k, q] of [...m]) {
        if (m.size <= most) return;
        void q.then(
          (r) => {
            if (used.includes(r) || !m.has(k) || m.size <= most) return;
            m.delete(k);
            r.dispose();
            if (r instanceof Rig && ![...m.keys()].some((x) => String(x).split(' ')[0] === r.char)) forget(r.char);
          },
          () => {},
        );
      }
    };
    spare(this.rested, 6, [...this.rigs, this.crown]);
    spare(this.young, 6, this.cubs);
  }
  private sole = new THREE.Vector3();
  /** Finds out where everybody touches the ground, whatever moved them there. */
  protected paint() {
    const { soles, sole } = this;
    soles.power.value = this.level < 2 ? 0.6 : 1;
    soles.begin();
    for (const r of [...this.rigs, this.crown]) {
      if (!r?.group.visible || !r.group.parent) continue;
      if (r instanceof Rig) r.tread((s) => soles.add(s));
      else {
        r.group.getWorldPosition(sole);
        soles.add({ x: sole.x, z: sole.z, high: 0, wide: 1.5, dark: 0.6 });
      }
    }
    if (gleams.any.value) [...this.rigs, this.crown].forEach((r, i) => r instanceof Rig && i < heads.length && r.visage(heads[i].value));
    shades.begin();
    if (gleams.any.value) for (const r of this.rigs) if (r.group.visible && r.group.parent) r.limbs(shades.add, this.level < 3);
    if (gleams.any.value && this.crown?.group.visible && this.crown.group.parent) this.crown.limbs(shades.add, false);
    if (this.rigs.length > 1) shades.part(this.rigs[0].core.x, this.rigs[1].core.x, !(this.rigs[1] instanceof Rig));
    shades.end();
    for (const { group } of this.cubs)
      if (group.visible) soles.add({ x: group.position.x, z: group.position.z, high: group.position.y, wide: 0.44, dark: 0.7 });
    soles.end();
    super.paint();
  }
  /** Later stages are prepared before the fight, so that the first evolution does not stutter. */
  async warm(ground?: Ground) {
    const { rigs } = this,
      all = (on: boolean) => {
        this.peril.warm(on);
        this.epics.reveal(on);
        for (const r of rigs) r.reveal(on);
        if (this.opt.third) this.crown?.reveal(on);
      };
    this.peril.show(ground);
    if (!this.opt.dex) this.epics.cast(rigs.map((r) => r.char));
    const first = this.settle();
    all(true);
    // The driver compiles on its own threads while the page stays alive.
    const job = this.useBloom ? this.pass.compileAsync(this.renderer) : this.renderer.compileAsync(this.scene, this.cam);
    all(false);
    await job.catch(() => {});
    // Shadows and a few others are only made inside a real picture. The first time there are many of them:
    // one small group at a time, off the screen, with a breath after each.
    if (first)
      for (const g of [
        this.stage.group,
        this.peril.group,
        this.epics.group,
        this.fx.group,
        ...[...rigs, ...(this.opt.third && this.crown ? [this.crown] : []), ...this.cubs].map((r) => r.group),
      ]) {
        if (rigs !== this.rigs) return;
        all(true);
        this.rehearse(g);
        all(false);
        await new Promise((r) => setTimeout(r));
      }
    if (rigs !== this.rigs) return;
    all(true);
    this.paint();
    all(false);
  }
}
