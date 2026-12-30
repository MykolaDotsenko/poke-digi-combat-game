import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quest } from '../../quest';
import { ground } from '../../quest/land';
import { SOFT, TINDER, blowing } from '../../quest/sky';
import type { Gate, Level, Plank } from '../../quest/types';
import { dice } from '../lands/kit';
import type { Detail } from '../light';
import { MM } from '../units';
import { vyriiAir } from './climes/vyrii';
import { Country, type Lent } from './country';
import { Falls } from './falls';
import { Flight, billow, cloudland, gale, gather, nightly, shaft, type Dial } from './heights';
import { Nobody, type Company13 } from './nobody';
import { clamp, ease, near, type Company } from './puppets';
import { tongue } from './river';
import { mood, parts, type Mood, type Parts } from './stuff';
import { lineAt, spot } from './terrain';
import { winterers } from './winterers';
import { halo } from './works';

/** Vyrii: boughs as wide as roads, clouds instead of water, birds that carry, and one great hearth with twelve places round it. */

type N = any;
/** How many birds make one raft. */
const RAFT = 46;
/** Where the hearth stands behind the way, and how far from it they sit. */
const FIRE = -2.1,
  TABLE = [5.2, 3.6] as const;

/** Where a bough ends behind the way. */
export const SHORE = [-7.4, -10.4] as const;

export class Crown extends Country {
  protected readonly idol = ['nest', 0.4, 1.15, 0.05] as const;
  protected readonly rock = 'limb';
  protected readonly frail = 'twig';
  protected readonly power = '#ffd45a';
  private soul = mood('#ffc860');
  private table!: Company13;
  private host!: Nobody;
  private lamps: { id: string; k: Mood; shine: N; o: THREE.Mesh; jolt: number }[] = [];
  private bells: { o: THREE.Mesh; k: Mood; jolt: number; x: number }[] = [];
  private embers: { shine: N; o: THREE.Mesh; x: number }[] = [];
  private clouds: { k: Dial; i: number; o: THREE.Mesh }[] = [];
  private rafts: { birds: Flight; near: number; p: Plank; i: number; seat: THREE.Object3D }[] = [];
  private winds: { all: ReturnType<typeof gale>[]; x: number; w: number }[] = [];
  private far!: Flight;
  private fire: { mesh: THREE.Mesh; k: Dial }[] = [];
  private flare!: { shine: N; o: THREE.Mesh };
  private coals = mood('#ff8a3a');
  private warmth = 1;
  private spark = 0;
  private stars!: Falls;
  private darts: THREE.Mesh[] = [];
  private waves: THREE.Mesh[] = [];
  private night!: ReturnType<typeof nightly>;
  private sprout!: { o: THREE.Mesh; k: Mood };
  private doors: { o: THREE.Object3D; side: number }[] = [];
  private bough?: THREE.Mesh;
  private floor!: THREE.Mesh;
  private opened = [0, 0];

  static async create(level: Level, lent: Lent) {
    return new Crown(level, lent, await parts('vyrii')).furnish();
  }
  private constructor(level: Level, lent: Lent, things: Parts) {
    super(level, lent, things, vyriiAir, { isles: [[-1e3, 1e3]], open: SHORE });
  }
  private get hearth() {
    const h = this.level.hearth!;
    return [h.x * MM, h.y * MM] as const;
  }
  protected people(): Company {
    const [x, y] = this.hearth;
    this.table = { fire: [x, y, FIRE], freed: -1, end: '' };
    this.host = new Nobody(this.things, this.paint, this.lent.t, this.table);
    this.group.add(this.host.giant);
    return { ...winterers(this.things, this.paint, this.lent.t), cloak: [this.host] };
  }
  protected rare() {
    return [
      this.host.giant,
      ...this.stars.first,
      this.darts[0],
      this.waves[0],
      this.sprout.o,
      ...this.rafts.slice(0, 1).map((r) => r.birds.mesh),
      ...this.lamps.slice(0, 1).map((l) => l.o),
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
    const { level, group, lent, things } = this,
      t = lent.t;
    this.scenery();
    for (const b of level.babas) this.embers.push(this.lamp('#ffd070', b.x * MM, b.y * MM + 1.2, -1.1, 4.4));
    for (const row of level.lamps ?? [])
      row.at.forEach((p, i) => {
        const k = mood('#ffc45a'),
          x = p.x * MM,
          y = p.y * MM;
        k.glow.value = 0;
        // an old iron fruit on a root of its own
        this.put('lock', this.paint(k), x, y - 1.32, -0.5, 0.75, 1.02);
        this.lamps.push({ id: `${row.sign}${i}`, k, jolt: 0, ...this.lamp('#ffc45a', x, y, -0.2, 5) });
      });
    for (const c of level.choirs)
      for (const x of c.x) {
        const k = mood('#ffe08a'),
          low = c.y * MM;
        // each golden apple hangs from a bough that bends over for it
        const o = this.put('apple', this.paint(k), x * MM, low + 3.4, -0.75, 0, 1.06);
        // it swings from where its stem is fastened
        o.geometry = o.geometry.clone().translate(0, -3.4, 0);
        this.put('arch', this.paint(this.soul), x * MM, low - 0.1, -1.25, 0.12, 1.95);
        this.bells.push({ o, k, jolt: 0, x: x * MM });
      }
    for (const [i, w] of (level.winds ?? []).entries()) {
      const x = (w.x + w.w / 2) * MM,
        low = Math.max(lineAt(this.way, w.x * MM - 1), 0) - 2,
        all = [-2.4, 1.1].map((z, j) => {
          const s = gale(t, w.w * MM + 6, 8.5, i * 5 + j * 2.3);
          s.mesh.position.set(x, low, z);
          group.add(s.mesh);
          return s;
        });
      this.winds.push({ all, x, w: w.w * MM });
    }
    // those who are not in a hurry
    this.far = new Flight(things.get('bird')!, t, 34, 0.18);
    group.add(this.far.mesh);
    this.feast();
    this.stars = new Falls(9, () => this.put('star', this.paint(this.cold), 0, 0, 0), group, '#0a1230');
    for (let i = 0; i < 6; i++) {
      const o = this.put('quill', this.paint(this.soul), 0, 0, 0, i, 1.1);
      o.visible = false;
      this.darts.push(o);
    }
    this.night = nightly(t);
    for (let i = 0; i < 6; i++) {
      const o = this.put('cloud', this.night.m, 0, 0, 0);
      o.visible = false;
      this.waves.push(o);
    }
  }
  private cold = mood('#7a9aff');
  /** The great hearth and its twelve places. Between two of them there is room, and nobody has ever said for whom. */
  private feast() {
    const [x, y] = this.hearth,
      { t } = this.lent;
    this.put('hearth', this.paint(this.coals), x, y - 0.05, FIRE, 0.4, 1.12);
    this.fire = [
      [-0.42, 2.3, 3.4, -0.25],
      [0.44, 2.1, 3.0, 0.2],
      [0.02, 2.7, 4.3, -0.5],
      [0.05, 1.7, 2.2, 0.55],
    ].map(([dx, w, h, dz], i) => {
      const f = tongue(t, w, h, 31 + i * 4, { wild: 0.8, gold: true });
      f.mesh.position.set(x + dx, y + 0.28, FIRE + dz);
      this.group.add(f.mesh);
      return f as { mesh: THREE.Mesh; k: Dial };
    });
    this.flare = this.lamp('#ffa040', x, y + 1.5, FIRE - 0.7, 15);
    const gold = mood('#ffcf70');
    gold.glow.value = 1.1;
    const mat = this.paint(gold);
    for (let i = 0; i < 12; i++) {
      // half a circle behind the fire, open to whoever comes; the gap is on the right side
      const a = Math.PI * (1.03 + 0.94 * ((i + (i > 8 ? 0.6 : 0)) / 11.6)),
        sx = x + Math.cos(a) * TABLE[0],
        sz = FIRE + Math.sin(a) * TABLE[1];
      this.put('seat', mat, sx, y - 0.05, sz, Math.atan2(sz - FIRE, x - sx), 1.05);
    }
    const k = mood('#b8ff8a');
    this.sprout = { o: this.put('sprout', this.paint(k), x + 1.75, y - 0.04, -0.75, 0.3, 1), k };
    this.sprout.o.visible = false;
  }
  private scenery() {
    const { line } = this.land,
      rnd = dice(271),
      mat = this.paint(this.soul),
      still = (o: THREE.Object3D) => {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
        return o;
      },
      on = (name: string, x: number, z: number, size: number, sink = 0.08, room = 1, turn = rnd() * 6.3) => {
        const p = spot(line, x, z, room),
          far: Detail = z < -12 ? 2 : z < -5.5 ? 1 : 0;
        if (p) still(this.put(name, mat, p.x, p.y - sink, p.z, turn, size, far));
        return !!p;
      },
      [hx] = this.hearth,
      feast = (x: number) => Math.abs(x - hx) < 11,
      zoneOf = (x: number) => (x < 128 ? 0 : x < 287 ? 1 : 2),
      from = line[0][0] + 2,
      to = line.at(-1)![0] - 3;
    for (let x = from; x < to;) {
      const zone = zoneOf(x),
        z = -(feast(x) ? 10 : 4.8) - rnd() ** 1.2 * 11,
        r = rnd();
      // the great boughs rise out of the clouds behind the way
      if (r < [0.3, 0.34, 0.4][zone])
        still(
          this.put(
            'trunk',
            mat,
            x,
            Math.max(0, lineAt(this.way, x)) - 7.5,
            Math.min(z, -11) - rnd() * 5,
            rnd() * 6.3,
            1.6 + rnd() * 0.5,
            1,
          ),
        );
      else if (z > -7.6 && r < [0.7, 0.8, 0.6][zone]) on('tree', x, Math.min(z, -5.4), 0.9 + rnd() * 0.7, 0.1, 1.8);
      else on('arch', x, Math.max(z, -7), 0.8 + rnd() * 0.7, 0.12, 2.6, (rnd() - 0.5) * 1.6);
      x += [4.4, 3.4, 5.2][zone] + rnd() * 3;
    }
    // where the crown ends nobody goes any farther
    for (const [x, s] of [
      [line[0][0], 1],
      [to + 3, -1],
    ])
      for (const [name, dx, z, size] of [
        ['trunk', 3, -4.2, 1.1],
        ['trunk', 5.4, -7.4, 1.2],
        ['tree', 2, -2.6, 1.3],
        ['arch', 4.4, -2.4, 1.1],
      ] as const)
        on(name, x + dx * s, z, size, 0.35, 0);
    for (let x = from; x < to; x += 0.95 + rnd() * 1.3) {
      const zone = zoneOf(x),
        front = rnd() < 0.14,
        z = front ? 2 + rnd() * 1.3 : -1.6 - rnd() ** 1.35 * 8,
        k = front ? 0.55 : 1,
        r = rnd();
      if (feast(x) && !front && z > -8) continue;
      if (r < [0.36, 0.42, 0.26][zone]) on('bush', x, z, (0.75 + rnd() * 0.7) * k, 0.04, 0.7);
      else if (r < [0.84, 0.88, 0.7][zone]) on('fern', x, z, (0.75 + rnd() * 0.6) * k, 0.03, 0.6);
      else if (r < 0.92 && !front) on('nest', x, Math.min(z, -3), 0.7 + rnd() * 0.3, 0.05, 0.7);
    }
    for (let x = from + 5; x < to; x += 6 + rnd() * 6) {
      const low = Math.max(0, lineAt(this.way, x));
      if (!feast(x)) this.put('tress', mat, x, low + 8.6 + rnd() * 1.8, -2.8 - rnd() * 5, rnd() * 0.8, 1.2 + rnd() * 0.6, 1);
    }
    // a sea of clouds washes round every bough
    const sea = billow(this.lent.t),
      all = Math.ceil((to - from) / 2.6),
      row = 14,
      o = new THREE.Object3D();
    // cut into short rows, so that only those on the screen are drawn
    let heap!: THREE.InstancedMesh;
    for (let i = 0; i < all; i++) {
      if (i % row === 0) heap = new THREE.InstancedMesh(this.things.get('cloud')!, sea.m, Math.min(row, all - i));
      const z = -6 - rnd() * 15;
      o.position.set(from + i * 2.6 + rnd() * 3, -5.6 + rnd() * 2 + z * 0.06, z);
      o.rotation.set(0, rnd() * 6.3, 0);
      o.scale.set(2.6 + rnd() * 2.4, 2.4 + rnd() * 1.6, 2.4 + rnd() * 1.6);
      o.updateMatrix();
      heap.setMatrixAt(i % row, o.matrix);
      if (i % row === heap.count - 1) {
        heap.computeBoundingSphere();
        heap.boundingSphere!.radius += 1;
        this.group.add(heap);
      }
    }
    this.floor = cloudland(this.lent.t, vyriiAir);
    this.group.add(this.floor);
    // between the leaves the light falls in shafts, and it only does so in the garden
    for (let x = 130; x < 286; x += 11 + rnd() * 9) {
      const o = shaft(this.lent.t, 2.6 + rnd() * 2.4, 13, '#ffdf9a', x);
      o.position.set(x, Math.max(0, lineAt(this.way, x)) - 0.4, -3.4 - rnd() * 4);
      this.group.add(o);
    }
  }
  /** Two leaves of oak in a frame that still grows; and a bough that has lain down across the way. */
  protected bar(g: Gate, o: THREE.Group, m: Mood) {
    const mat = this.paint(m),
      mesh = (name: string, on: THREE.Object3D) => {
        const q = new THREE.Mesh(this.things.get(name)!, mat);
        q.castShadow = q.receiveShadow = true;
        on.add(q);
        return q;
      };
    m.hue.value.set('#ffc45a');
    if (g.sign !== 'locks') {
      this.bough = mesh('bough', o);
      this.bough.rotation.y = 0.85;
      this.bough.position.y = -0.1;
      return;
    }
    // it stands a little askew, so that whoever looks from the side sees what is carved into it
    const frame = new THREE.Group();
    frame.rotation.y = 0.95;
    frame.position.y = -0.12;
    o.add(frame);
    mesh('frame', frame);
    for (const side of [1, -1]) {
      const hinge = new THREE.Group(),
        leaf = mesh('door', hinge);
      leaf.scale.z = side;
      hinge.position.z = side * 2.05;
      frame.add(hinge);
      this.doors.push({ o: hinge, side });
    }
  }
  protected fence(q: Quest, time: number, dt: number) {
    this.gates.forEach((g, i) => {
      const open = q.done.has(g.sign),
        door = g.sign === 'locks';
      this.opened[i] = open ? Math.min(1, this.opened[i] + dt * (door ? 0.42 : 0.6)) : 0;
      const k = ease(this.opened[i]);
      g.m.glow.value = near(g.m.glow.value, open ? 2 - 1.2 * k : 0.55 + 0.3 * Math.sin(time * 1.4), 3, dt);
      if (door) for (const { o, side } of this.doors) o.rotation.y = side * -2.2 * k;
      else if (this.bough) {
        this.bough.position.y = -0.1 + 5.6 * k;
        this.bough.rotation.x = -0.5 * k;
        this.bough.rotation.z = k > 0 && k < 1 ? 0.03 * Math.sin(time * 15) : 0;
      }
    });
  }
  protected branch(p: Plank, x: number, y: number, w: number) {
    if (p.shape === 'cloud') {
      const { m, k } = billow(this.lent.t),
        o = this.put('cloud', m, x, y, 0, 0);
      o.scale.set(w / 2.9, 1.1, 1.1);
      o.castShadow = false;
      o.renderOrder = 2;
      this.clouds.push({ k, o, i: this.planks.length });
      return { o };
    }
    if (p.shape === 'flock') {
      const birds = new Flight(this.things.get('bird')!, this.lent.t, RAFT, 0.34),
        seat = new THREE.Object3D();
      seat.position.set(x, y, 0);
      birds.mesh.visible = false;
      this.group.add(birds.mesh);
      this.rafts.push({ birds, near: 0, p, i: this.planks.length, seat });
      return { o: seat };
    }
    // a cradle for somebody very small, on two cords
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
  /** Somebody has hit a lock (or a bell); for the hearth `n` counts the sparks. */
  ring(n: number, hard: boolean) {
    const x = this.clime.here.value as number;
    if (x < 60 && this.lamps[n]) this.lamps[n].jolt = 1;
    else if (this.bells[n]) this.bells[n].jolt = hard ? 1 : 0.5;
  }
  /** Sparks fly from the great hearth. */
  kindle(n: number) {
    this.spark = n / TINDER;
  }
  get maw() {
    return this.host.id < 0 ? null : this.host.mouth;
  }
  /** Without the great fire the top is as dark as it was before there were stars. */
  gloom(q: Quest) {
    const [x] = this.hearth,
      close = clamp(1.4 - Math.abs(q.w.f[0].x * MM - x) / 22),
      night = 1 - this.clime.at(q.w.f[0].x * MM).last;
    return 0.62 * (1 - this.warmth) * close * night - 0.1 * this.warmth * close;
  }
  protected live(q: Quest, time: number, dt: number, x: number) {
    const { level } = this,
      lit = clamp(this.echo.value as number),
      sky = this.clime.at(x);
    if (this.freed >= 0) this.freed += dt;
    Object.assign(this.table, { freed: this.freed, end: this.end });
    this.soul.glow.value = 0.95 + 0.12 * Math.sin(time * 1.2) + 0.3 * lit;
    this.cold.glow.value = 1.5 + 0.5 * Math.sin(time * 7);
    this.floor.position.x = x;
    this.embers.forEach((e, i) => {
      e.shine.value = near(e.shine.value, i <= q.baba ? 0.42 + 0.05 * Math.sin(time * 2 + i) : 0.02, 3, dt);
      e.o.visible = Math.abs(e.x - x) < 26;
    });
    for (const l of this.lamps) {
      const on = q.done.has(l.id);
      l.jolt = Math.max(0, l.jolt - dt * 0.9);
      l.k.glow.value = near(l.k.glow.value, on ? 1.5 + l.jolt * 2 : 0.12 + 0.08 * Math.sin(time * 2), 7, dt);
      l.shine.value = near(l.shine.value, on ? 0.45 + l.jolt * 0.5 : 0, 6, dt);
      l.o.visible = l.shine.value > 0.01;
    }
    for (const b of this.bells) {
      b.jolt = Math.max(0, b.jolt - dt * 0.55);
      b.o.rotation.z = 0.42 * b.jolt * Math.sin(time * 6.5) + 0.03 * Math.sin(time * 1.3 + b.x);
      b.k.glow.value = near(b.k.glow.value, 0.5 + b.jolt * 2.6, 8, dt);
    }
    for (const c of this.clouds) {
      const p = level.planks[c.i],
        s = q.planks[c.i];
      c.o.position.y = (p.y + s.dy) * MM + 0.03 * Math.sin(time * 1.1 + c.i);
      c.k.value = near(c.k.value, s.on ? 0 : 1 - 0.62 * clamp(s.t / SOFT), 9, dt);
      c.o.visible = Math.abs(p.x * MM - x) < 30 && c.k.value > 0.02;
    }
    for (const r of this.rafts) this.raft(r, q, time, dt, x);
    level.planks.forEach((p, i) => {
      const { o, m } = this.planks[i],
        s = q.planks[i];
      if (p.shape === 'lift') o.position.y += 0.02 * Math.sin(time * 1.7 + i);
      else if (p.shape === 'swing') {
        o.position.set((p.x + p.w / 2 + s.dx) * MM, (p.y + s.dy) * MM, 0);
        o.rotation.z = -s.dx * MM * 0.035;
        m!.glow.value = 0.8;
      }
    });
    this.winds.forEach(({ all, x: at, w }, i) => {
      const seen = Math.abs(at - x) < 24 + w / 2,
        push = seen ? blowing(q, level.winds![i]) : 0;
      for (const s of all) {
        s.mesh.visible = seen;
        s.k.value = near(s.k.value, 0.04 + Math.abs(push) / 62, 6, dt);
        if (push) s.way.value = Math.sign(push);
      }
    });
    this.far.wheel(time, x + 2, Math.max(0, lineAt(this.way, x)) + 6.4, -15, 15, 1.1);
    this.far.mesh.visible = sky.last < 0.5 || this.end === 'seat';
    this.blaze(q, time, dt);
    this.fall(q, time);
    this.sprout.o.visible = this.end === 'seat' && this.freed > 2.2;
    if (this.sprout.o.visible) {
      const u = ease(clamp((this.freed - 2.2) / 3));
      this.sprout.o.scale.setScalar(0.35 + 1.05 * u);
      this.sprout.k.glow.value = 1.2 + 0.4 * Math.sin(time * 2);
    }
  }
  /** Birds gather under his feet when they are called; when nobody calls they fly apart. */
  private raft(r: Crown['rafts'][number], q: Quest, time: number, dt: number, x: number) {
    const s = q.planks[r.i],
      { birds, p, seat } = r,
      cx = (p.x + p.w / 2 + s.dx) * MM,
      cy = (p.y + s.dy) * MM;
    seat.position.set(cx, cy, 0);
    r.near = near(r.near, s.on ? 1 : 0, s.on ? 6 : 2.2, dt);
    birds.mesh.visible = r.near > 0.02 && Math.abs(cx - x) < 34;
    if (!birds.mesh.visible) return;
    gather(birds, cx, cy, p.w * MM, ease(clamp(r.near)), time);
  }
  /** The great hearth: it burns, it is blown out, it is lit again. */
  private blaze(q: Quest, time: number, dt: number) {
    const h = q.hearth,
      e = q.foes.find((o) => o.kind === 'cloak'),
      on = h?.lit ? 1 : 0,
      // whoever leans over it draws the light out of it
      drawn = e?.state === 'lift' ? clamp(e.t / 78) : e?.state === 'inhale' ? clamp(e.t / 118) : 0;
    this.warmth = near(this.warmth, on * (1 - 0.7 * drawn), on ? 4 : 9, dt);
    this.spark = Math.max(h && !h.lit ? (h.n / TINDER) * 0.35 : 0, this.spark - dt * 0.8);
    const k = Math.max(this.warmth, this.spark * 0.5);
    this.fire.forEach((f, i) => {
      f.k.value = k * (0.84 + 0.1 * Math.sin(time * 3.4 + i * 1.7) + 0.05 * Math.sin(time * 9 + i));
      f.mesh.visible = f.k.value > 0.03;
      // under a breath it lies down
      f.mesh.rotation.z = drawn ? 0.3 * drawn * Math.sign((e?.x ?? 0) * -MM + this.hearth[0]) : 0;
    });
    this.flare.shine.value = k * (0.5 + 0.04 * Math.sin(time * 7) + 0.03 * Math.sin(time * 17));
    this.coals.glow.value = 0.12 + 1.5 * k;
  }
  private fall(q: Quest, time: number) {
    this.stars.show(q.hazards, (x) => ground(this.level, x / MM) * MM, 0, 1.7);
    const quills = q.hazards.filter((h) => h.kind === 'quill');
    this.darts.forEach((o, i) => {
      const h = quills[i];
      o.visible = !!h;
      if (!h) return;
      o.position.set(h.x * MM, h.y * MM, 0);
      o.rotation.set(0, h.t * 0.2 + i, 0.06 * Math.sin(h.t * 0.5));
    });
    // the dark runs along the ground like a wave
    const ridges = q.hazards.filter((h) => h.kind === 'ridge');
    this.waves.forEach((o, i) => {
      const h = ridges[i];
      o.visible = !!h;
      if (!h) return;
      const k = clamp(h.t / 7) * clamp((h.life - h.t) / 10),
        way = Math.sign(h.vx) || 1;
      o.position.set(h.x * MM, h.y * MM + 0.72 * k, 0);
      o.rotation.z = way * (-0.5 + 0.12 * Math.sin(h.t * 0.5));
      o.scale.set(0.42, 1.35 * k + 0.02, 1.25);
    });
    this.night.warm.value = 0;
    this.night.flash.value = 0.16 + 0.08 * Math.sin(time * 9);
  }
}
