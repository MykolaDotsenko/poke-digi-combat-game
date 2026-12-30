import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quest } from '../../quest';
import { firm } from '../../quest/land';
import { FLOOD, GATHER } from '../../quest/shadow';
import type { Gate, Level, Plank } from '../../quest/types';
import { houndMat } from '../herd';
import { dice } from '../lands/kit';
import { loose, type Detail } from '../light';
import { MM } from '../units';
import { navaAir } from './climes/nava';
import { Country, type Lent } from './country';
import { lethe, murk, murkstone, rising, wolves, type Wolves } from './gloom';
import { clamp, ease, near, type Company } from './puppets';
import { PACK, Shade, residents, type Light } from './shades';
import { mood, parts, type Mood, type Parts } from './stuff';
import { lineAt, spot } from './terrain';
import { halo } from './works';

/** Nava: pillars of root over still water, little fires in acorns, columns of souls, and a darkness that has learnt to run. */

type N = any;
/** Where the river of forgetting lies, metres of the level, and how high it stands. */
const RIVER = [272, 347] as const,
  WATER = 1.02;
type Pale = ReturnType<typeof rising>;
type Dark = ReturnType<typeof murk>;

export class Roots extends Country {
  protected readonly idol = ['fire', -0.7, 0.92, 0.03] as const;
  protected readonly rock = 'rootway';
  protected readonly power = '#8affea';
  protected readonly frail = 'husk';
  /** told to everybody who is made of shadow */ private light: Light = { lit: 0, freed: -1 };
  /** the fire that comes up for the one who has never had a place by it */ private hearth!: { o: THREE.Mesh; k: Mood };
  private soul = mood('#7af0e0');
  private lanterns: { id: string; k: Mood; shine: N; o: THREE.Mesh; jolt: number; x: number }[] = [];
  private embers: { shine: N; o: THREE.Mesh; x: number }[] = [];
  private columns: { all: Pale[]; x: number; w: number }[] = [];
  private pines: { o: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3 }[] = [];
  private fingers?: THREE.Object3D;
  private wall: Dark[] = [];
  private flood: Dark[] = [];
  private crests: THREE.Mesh[] = [];
  /** how much of the dark planks is there */ private night: { value: number } & N = uniform(1);
  private pack: { o: THREE.Mesh; dial: Record<'gone' | 'hold', { value: number }> }[] = [];
  private answered = 0;
  private key!: THREE.Object3D;
  private bright!: N;
  private bask!: THREE.Mesh;

  static async create(level: Level, lent: Lent) {
    const [things, herd] = await Promise.all([parts('nava'), wolves()]);
    return new Roots(level, lent, things, herd).furnish();
  }
  private constructor(
    level: Level,
    lent: Lent,
    things: Parts,
    private readonly herd: Wolves,
  ) {
    super(level, lent, things, navaAir, { isles: [RIVER] });
  }
  protected people(): Company {
    return residents(this.things, this.paint, this.herd, this.light, this.lent.t);
  }
  protected rare() {
    return [
      this.wall[0].mesh,
      this.crests[0],
      this.pack[0].o,
      this.key,
      this.bask,
      this.columns[0].all[0].mesh,
      ...(this.lanterns[0] ? [this.lanterns[0].o] : []),
    ];
  }
  /** A soft light that belongs to a thing. */
  private lamp(tint: string, x: number, y: number, z: number, size: number) {
    const shine: N = uniform(0),
      o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), halo(tint, shine));
    o.position.set(x, y, z);
    o.renderOrder = 3;
    this.group.add(o);
    return { shine, o, x };
  }
  protected dress() {
    const { level, group, lent } = this;
    const water = lethe(lent.t, this.clime, RIVER[1] - RIVER[0], 52);
    water.position.set((RIVER[0] + RIVER[1]) / 2, WATER, 0);
    group.add(water);
    this.scenery();
    for (const b of level.babas) this.embers.push(this.lamp('#ffb04a', b.x * MM, b.y * MM + 1.05, -1.1, 5));
    for (const row of level.lamps ?? [])
      row.at.forEach((p, i) => {
        const k = mood('#ffb040'),
          x = p.x * MM,
          y = p.y * MM;
        k.glow.value = 0;
        this.put('lamp', this.paint(k), x, y, -0.35, 0, 1.05);
        this.lanterns.push({ id: `${row.sign}${i}`, k, jolt: 0, ...this.lamp('#ffb04a', x, y, -0.2, 7) });
      });
    for (const [i, d] of (level.drafts ?? []).entries()) {
      const x = (d.x + d.w / 2) * MM,
        low = d.y * MM - 0.4,
        tall = d.to * MM - low + 1.6,
        all = [-0.55, 0, 0.5].map((z, j) => {
          const s = rising(lent.t, tall, i * 5 + j);
          s.mesh.scale.set(d.w * MM * (j === 1 ? 1.5 : 1.15), tall, 1);
          s.mesh.position.set(x, low, z);
          group.add(s.mesh);
          return s;
        });
      this.columns.push({ all, x, w: d.w * MM });
    }
    // the dark that runs: a front of smoke, and behind it nothing at all
    for (let i = 0; i < 9; i++) {
      const s = murk(lent.t, 6.4 + (i % 3) * 1.4, 6.6 + ((i * 7) % 5) * 1.1, i + 1);
      s.mesh.visible = false;
      group.add(s.mesh);
      this.wall.push(s);
    }
    for (let i = 0; i < 8; i++) {
      const s = murk(lent.t, 7.5, 3.4 + (i % 3) * 0.8, i + 21);
      s.mesh.visible = false;
      group.add(s.mesh);
      this.flood.push(s);
    }
    const crest = murkstone(lent.t, uniform(1));
    for (let i = 0; i < 6; i++) {
      const o = new THREE.Mesh(this.things.get('crest')!, crest);
      o.visible = false;
      o.castShadow = true;
      group.add(o);
      this.crests.push(o);
    }
    PACK.forEach((_, i) => {
      const m = houndMat(i * 1.9),
        o = loose(new THREE.Mesh(this.herd.run, m));
      o.visible = false;
      o.frustumCulled = false;
      group.add(o);
      this.pack.push({ o, dial: m.userData as Record<'gone' | 'hold', { value: number }> });
    });
    const gold = mood('#ffd070');
    gold.glow.value = 0.45;
    const live = mood('#ffb040');
    live.glow.value = 1.5;
    this.hearth = { o: this.put('fire', this.paint(live), 0, 0, -0.9, -0.7, 0.9), k: live };
    this.hearth.o.visible = false;
    this.key = this.put('key', this.paint(gold), 0, 0, 0.6, 0, 1.7);
    this.key.visible = false;
    const { shine, o } = this.lamp('#ffcf70', 0, 0, 0.45, 4.5);
    this.bright = shine;
    this.bask = o;
    o.visible = false;
  }
  private scenery() {
    const { line } = this.land,
      rnd = dice(143),
      mat = this.paint(this.soul),
      still = (o: THREE.Object3D) => {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
        return o;
      },
      on = (name: string, x: number, z: number, size: number, sink = 0.08, room = 1) => {
        const p = spot(line, x, z, room),
          far: Detail = z < -12 ? 2 : z < -6 ? 1 : 0;
        if (p) still(this.put(name, mat, p.x, p.y - sink, p.z, rnd() * 6.3, size, far));
        return !!p;
      },
      wet = (x: number) => x > RIVER[0] && x < RIVER[1],
      field = (x: number) => x > 434 && x < 468,
      from = line[0][0] + 2,
      to = line.at(-1)![0] - 3;
    // what holds the world up
    for (let x = from; x < to;) {
      const zone = x < 126 ? 0 : x < RIVER[0] ? 1 : 2,
        z = -(field(x) ? 9.5 : 5.2) - rnd() ** 1.2 * 12,
        r = rnd();
      if (wet(x)) {
        // in the river the pillars stand in the water itself
        if (r < 0.5) still(this.put('pillar', mat, x, WATER - 2.4, Math.min(z, -7.5), rnd() * 6.3, 0.75 + rnd() * 0.4, z < -12 ? 2 : 1));
        else still(this.put('arch', mat, x, WATER - 0.5, Math.min(z, -5.6), (rnd() - 0.5) * 0.9, 0.9 + rnd() * 0.7, 1));
      } else if (r < [0.34, 0.56, 0.4][zone]) on('pillar', x, Math.min(z, -6.4), 0.7 + rnd() * 0.5, 0.3, 2.6);
      else if (r < 0.74) on('arch', x, z, 0.75 + rnd() * 0.75, 0.15, 2.6);
      else on('knot', x, z * 0.7, 0.9 + rnd() * 0.8, 0.1, 1.4);
      x += [5.4, 3.7, 5][zone] + rnd() * 3.4;
    }
    // the edge of the world is a thicket: nobody goes back that way
    for (const [name, dx, z, size] of [
      ['pillar', -3.2, -3.4, 1.05],
      ['pillar', -5.6, -6.2, 1.2],
      ['pillar', -1.2, -7.4, 0.95],
      ['arch', -4.2, -2.2, 0.9],
      ['knot', -2.6, -2.4, 1.3],
      ['pillar', -7.4, -3.6, 1.2],
    ] as const)
      for (const [x, s] of [
        [0, 1],
        [to + 3, -1],
      ])
        on(name, x + dx * s, z, size, 0.35, 0);
    // what grows between the roots
    for (let x = from; x < to; x += 0.95 + rnd() * 1.35) {
      const zone = x < 126 ? 0 : x < RIVER[0] ? 1 : 2,
        front = rnd() < 0.16,
        z = front ? 1.9 + rnd() * 1.3 : -1.55 - rnd() ** 1.35 * 8.5,
        k = front ? 0.6 : 1,
        r = rnd();
      if (wet(x)) {
        if (r < 0.7)
          still(this.put('reeds', mat, x, WATER - 0.35, front ? 2.4 + rnd() : -3.6 - rnd() * 5, rnd() * 6.3, 0.75 + rnd() * 0.6, 0));
        else if (r < 0.86) still(this.put('stones', mat, x, WATER - 0.12, front ? 2.6 : -4 - rnd() * 4, rnd() * 6.3, 0.9 + rnd() * 0.7, 1));
      } else if (r < [0.3, 0.44, 0.3][zone]) on('caps', x, z, (0.7 + rnd() * 0.75) * k, 0.03, 0.6);
      else if (r < 0.62) on('curl', x, z, (0.75 + rnd() * 0.7) * k, 0.04, 0.5);
      else if (r < [0.88, 0.76, 0.84][zone]) on('bells', x, z, (0.75 + rnd() * 0.5) * k, 0.03, 0.6);
      else if (r < 0.95) on('stones', x, z, (0.6 + rnd() * 0.7) * k, 0.06, 0.8);
    }
    // and what hangs from where one cannot see
    for (let x = from + 6; x < to; x += 5.5 + rnd() * 6) {
      const low = Math.max(WATER, lineAt(this.way, x)),
        z = -2.6 - rnd() * 6;
      this.put('tress', mat, x, low + 8.4 + rnd() * 1.8, z, rnd() * 0.8, 1.15 + rnd() * 0.6, 1);
    }
  }
  /** Nine pines that wait for somebody; and roots that have folded their fingers. */
  protected bar(g: Gate, o: THREE.Group, m: Mood) {
    const mat = this.paint(m);
    m.hue.value.set(g.sign === 'pines' ? '#8affea' : '#ffb84a');
    if (g.sign !== 'pines') {
      const f = new THREE.Mesh(this.things.get('bars')!, mat);
      f.rotation.y = 0.78;
      f.position.set(0.15, -0.1, 0);
      f.castShadow = f.receiveShadow = true;
      o.add(f);
      this.fingers = f;
      return;
    }
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Mesh(this.things.get('pine')!, mat),
        // three stand across the way, the others behind them in a half circle
        z = i < 3 ? 1 - i * 1.15 : -2.7 - ((i * 1.7) % 3.4),
        x = i < 3 ? (i % 2) * 0.7 - 0.2 : (i - 5.5) * 1.75,
        a = (i * 2.4) % 6.28;
      p.position.set(x, -0.1, z);
      p.rotation.y = i < 3 ? Math.PI + 0.6 : a;
      p.scale.setScalar(0.86 + 0.22 * ((i * 0.37) % 1));
      p.castShadow = p.receiveShadow = true;
      o.add(p);
      const to = p.position.clone();
      if (i < 3) to.set(i === 0 ? -2.2 : i === 1 ? 2.6 : 0.4, -0.1, -4.2 - i * 0.7);
      this.pines.push({ o: p, from: p.position.clone(), to });
    }
  }
  private opened = [0, 0];
  protected fence(q: Quest, time: number, dt: number) {
    this.gates.forEach((g, i) => {
      const open = q.done.has(g.sign);
      this.opened[i] = open ? Math.min(1, this.opened[i] + dt * (g.sign === 'pines' ? 0.55 : 0.7)) : 0;
      const k = ease(this.opened[i]);
      g.m.glow.value = near(g.m.glow.value, open ? 1.6 : 0.7 + 0.4 * Math.sin(time * 1.6), 3, dt);
      if (g.sign === 'pines')
        this.pines.forEach(({ o, from, to }, n) => {
          o.position.lerpVectors(from, to, k);
          o.rotation.z = k > 0 && k < 1 ? 0.05 * Math.sin(time * 8 + n) : 0.012 * Math.sin(time * 0.8 + n);
        });
      else if (this.fingers) {
        this.fingers.position.y = -0.1 + 7.4 * k;
        this.fingers.rotation.z = k > 0 && k < 1 ? 0.03 * Math.sin(time * 14) : 0;
        g.o.visible = k < 1;
      }
    });
  }
  protected branch(p: Plank, x: number, y: number, w: number) {
    if (p.shape === 'shade') {
      const o = this.put('shade', this.inked(), x, y, 0);
      o.scale.set(w / 2.9, 1, 1);
      return { o };
    }
    // a cradle on two cords that go up to where nobody has ever seen their end
    const m = mood(this.power),
      mat = this.paint(m),
      o = new THREE.Group(),
      cot = new THREE.Mesh(this.things.get('cradle')!, mat),
      link = this.things.get('cord')!,
      cords = [-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => link.clone().translate(s * 1.22, i * 1.98, 0))),
      cord = new THREE.Mesh(mergeGeometries(cords)!, mat);
    for (const c of [cot, cord]) c.castShadow = c.receiveShadow = true;
    o.add(cot, cord);
    o.scale.setScalar(w / 2.6);
    o.position.set(x, y, 0);
    this.group.add(o);
    return { o, m };
  }
  private inkstone?: THREE.Material;
  private inked() {
    return (this.inkstone ??= murkstone(this.lent.t, this.night));
  }
  /** Somebody has hit a lamp: it swings. */
  ring(n: number) {
    if (this.lanterns[n]) this.lanterns[n].jolt = 1;
  }
  /** The pack has heard him. */
  reply() {
    this.answered = 2.6;
  }
  /** Where the shadow holds its mouth now, metres of the picture; nothing while nobody sees it. */
  get maw() {
    const p = this.folk.shadow![0] as Shade;
    return p.id < 0 ? null : p.mouth;
  }
  /** A howl is light here: with it everything stands out, without it one sees what one can. */
  gloom(q: Quest) {
    const e = q.foes.find((o) => o.kind === 'shadow'),
      drunk = e?.state === 'inhale' ? clamp(e.t / GATHER) : e?.state === 'blaze' ? 1 - clamp((e.t - FLOOD + 24) / 24) : 0,
      close = q.chase ? clamp(1 - (q.w.f[0].x - q.chase.x) * MM * 0.07) : 0;
    // the last light needs no howl to be bright
    const night = 1 - this.clime.at(q.w.f[0].x * MM).last;
    return (0.2 - 0.55 * clamp(this.echo.value)) * night + Math.max(0.62 * drunk, 0.45 * close);
  }
  protected live(q: Quest, time: number, dt: number, x: number) {
    const { level } = this,
      lit = clamp(this.echo.value as number),
      dawn = this.clime.at(x).last;
    this.light.lit = q.echo > 0 ? 1 : 0;
    if (this.freed >= 0) this.freed += dt;
    this.light.freed = this.freed;
    this.soul.glow.value = near(this.soul.glow.value, 0.75 + 0.2 * Math.sin(time * 1.1) + lit * 0.7, 4, dt);
    this.soul.hue.value.set('#7af0e0').lerp(TINTS.lilac, this.clime.at(x).second).lerp(TINTS.gold, dawn);
    // the dark comes back slower than it goes, but it carries at once: so it is drawn as soon as it carries
    this.night.value = near(this.night.value, q.echo ? 0 : 1, q.echo ? 9 : 16, dt);
    level.planks.forEach((p, i) => {
      const { o, m } = this.planks[i],
        s = q.planks[i];
      if (p.shape === 'shade') {
        o.visible = firm(q, p, s) || this.night.value > 0.03;
        o.position.y = p.y * MM + 0.02 * Math.sin(time * 1.3 + i);
      } else if (p.shape === 'lift') o.position.y += 0.03 * Math.sin(time * 1.7 + i);
      else if (p.shape === 'swing') {
        o.position.set((p.x + p.w / 2 + s.dx) * MM, (p.y + s.dy) * MM, 0);
        o.rotation.z = -s.dx * MM * 0.035;
        m!.glow.value = 0.8;
      }
    });
    this.embers.forEach((e, i) => {
      const on = i <= q.baba;
      e.shine.value = near(e.shine.value, on ? 0.5 + 0.06 * Math.sin(time * 5 + i) + 0.04 * Math.sin(time * 13) : 0.03, 3, dt);
      e.o.visible = Math.abs(e.x - x) < 26;
    });
    for (const l of this.lanterns) {
      const on = q.done.has(l.id);
      l.jolt = Math.max(0, l.jolt - dt * 0.7);
      l.k.glow.value = near(l.k.glow.value, on ? 1.5 + 0.15 * Math.sin(time * 6 + l.x) + l.jolt * 2 : 0.02 + lit * 0.1, 7, dt);
      l.shine.value = near(l.shine.value, on ? 0.55 + l.jolt * 0.5 : 0, 6, dt);
      l.o.visible = l.shine.value > 0.01;
    }
    for (const c of this.columns) {
      const seen = Math.abs(c.x - x) < 26,
        here = Math.abs(q.w.f[0].x * MM - c.x) < c.w * 0.6;
      for (const s of c.all) {
        s.mesh.visible = seen;
        s.k.value = near(s.k.value, here ? 1 : 0.62 + 0.1 * Math.sin(time * 1.4), 5, dt);
      }
    }
    this.run(q, time, dt);
    this.drown(q, time, dt);
    const ridges = q.hazards.filter((h) => h.kind === 'ridge');
    this.crests.forEach((o, i) => {
      const h = ridges[i];
      o.visible = !!h;
      if (!h) return;
      const k = clamp(h.t / 7) * clamp((h.life - h.t) / 10);
      o.position.set(h.x * MM, h.y * MM - 0.05, 0);
      o.rotation.y = h.vx > 0 ? -0.25 : Math.PI + 0.25;
      o.scale.set(1.05, (0.82 + 0.08 * Math.sin(h.t * 0.7)) * k, 1.1);
    });
    this.gather(q, time, dt);
  }
  /** The dark that runs after him. */
  private run(q: Quest, time: number, dt: number) {
    const c = q.chase;
    this.wall.forEach((f, i) => {
      f.k.value = near(f.k.value, c ? 0.94 + 0.08 * Math.sin(time * 3.1 + i * 1.9) : 0, c ? 5 : 2, dt);
      f.mesh.visible = f.k.value > 0.08;
      if (!c || !f.mesh.visible) return;
      const at = c.x * MM - 2.1 - i * 1.7 + 0.3 * Math.sin(time * 2.7 + i * 2.3);
      f.mesh.position.set(at, Math.max(lineAt(this.way, at), -3) - 0.7, [0.8, -0.6, 1.4, -1.3, 0.2][i % 5]);
    });
  }
  /** What the shadow has drunk runs out of it over the whole field, as high as a knee and higher. */
  private drown(q: Quest, time: number, dt: number) {
    const e = q.foes.find((o) => o.kind === 'shadow'),
      on = e?.state === 'blaze';
    this.flood.forEach((f, i) => {
      const side = i % 2 ? 1 : -1,
        far = 2.2 + (i >> 1) * 4.2;
      f.k.value = near(f.k.value, on && e.t > (i >> 1) * 6 ? 0.8 + 0.1 * Math.sin(time * 4 + i) : 0, on ? 8 : 3, dt);
      f.mesh.visible = f.k.value > 0.08;
      if (!on || !e) return;
      const at = e.x * MM + side * far;
      f.mesh.position.set(at, lineAt(this.way, at) - 0.6, i % 3 ? -1.7 : -2.6);
    });
  }
  /** Those who really answer. They stand behind the way and look on; when it is over, they stay, and the old one brings the key. */
  private gather(q: Quest, time: number, dt: number) {
    const e = q.foes.find((o) => o.kind === 'shadow'),
      { freed } = this,
      done = freed >= 0 && !!e,
      [from, to] = this.level.field,
      hero = q.w.f[0].x * MM,
      // the old one comes from the side where nobody stands
      side = done && e.x * MM < hero ? -1 : 1,
      place = done ? Math.max(from * MM + 1.5, Math.min(to * MM - 1.5, e.x * MM + side * 3.6)) : 0;
    this.answered = Math.max(0, this.answered - dt);
    this.pack.forEach(({ o, dial }, i) => {
      const old = i === PACK.length - 1,
        // the leader comes only when nobody wears his shape any more
        here = done ? freed > (old ? 4 : 2.2 + i * 0.25) : !old && this.answered > 0,
        [dx, dz, size] = PACK[i];
      dial.gone.value = near(dial.gone.value, here ? 0 : 1, here ? 2.6 : 2, dt);
      o.visible = dial.gone.value < 0.97;
      if (!o.visible) return;
      const x = old ? place : ((from + to) / 2) * MM + dx,
        way = Math.sign((old && e ? e.x * MM : hero) - x) || 1,
        howls = !done && this.answered > 0;
      o.position.set(x, lineAt(this.way, x), old ? -1.2 : dz);
      o.scale.setScalar(size * 1.05);
      o.rotation.y = (way > 0 ? 0 : Math.PI) - way * 0.45;
      o.geometry = howls ? this.herd.call : this.herd.run;
      dial.hold.value = howls ? 0.12 * (0.5 + 0.5 * Math.sin(time * 2 + i)) : 2;
    });
    const { hearth } = this,
      up = done ? ease(clamp(freed / 1.4)) : 0,
      laid = done ? ease(clamp((freed - 5) / 1)) : 0;
    hearth.o.visible = up > 0;
    this.key.visible = laid > 0;
    this.bask.visible = up > 0;
    if (!done) return;
    // both of them share one light: first the fire has it, then the key
    const fire = e.x * MM - side * 1.5,
      gift = place - side * 1.7,
      low = lineAt(this.way, gift) + 0.75 + 0.06 * Math.sin(time * 2);
    hearth.o.position.set(fire, lineAt(this.way, fire) - 0.04, -0.9);
    hearth.o.scale.setScalar(0.9 * up);
    hearth.k.glow.value = 1.5 + 0.15 * Math.sin(time * 6);
    this.key.position.set(gift, low, 0.5);
    this.key.rotation.y = time * 1.4;
    this.key.scale.setScalar(1.5 * laid);
    this.bask.position.set(laid > 0.02 ? gift : fire, laid > 0.02 ? low : lineAt(this.way, fire) + 1, laid > 0.02 ? 0.3 : -1.3);
    this.bright.value = laid > 0.02 ? 0.3 * laid : 0.45 * up;
  }
}
const TINTS = { lilac: new THREE.Color('#b69aff'), gold: new THREE.Color('#ffd070') };
