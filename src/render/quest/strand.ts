import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Quest } from '../../quest';
import { ground } from '../../quest/land';
import { gushing } from '../../quest/tide';
import type { Gate, Level, Plank } from '../../quest/types';
import { dice } from '../lands/kit';
import type { Detail } from '../light';
import { MM } from '../units';
import { breaker, jet, palm, sheet } from './brine';
import { strandAir } from './climes/lukomore';
import { Country, type Lent } from './country';
import { Falls } from './falls';
import { Flight } from './heights';
import { clamp, ease, near, type Company } from './puppets';
import { Ripple, type Shore } from './ripple';
import { shorefolk } from './shorefolk';
import { mood, parts, type Mood, type Parts } from './stuff';
import { lineAt, spot } from './terrain';
import { gull } from './gull';
import { halo } from './works';

/** The shore at the end of the world: sand the sea has left, an island that breathes, and the back of the one who carries it. */

type N = any;
type Dial = { value: number } & N;
/** Where the island begins, and where the back of the Fish does; before that the shore goes on to the horizon. */
const ISLE = 140,
  RIDGE = 301;
/** How far the whole sea comes up when it is called, metres. */
const RISE = 0.75;
/** Her head: seen from the shallows, and once more from the other end, for she lies in a ring. */
const HEADS = [
  { x: 335, z: -9.6, y: 3.9, size: 1.5 },
  { x: 487.5, z: -13, y: 6.2, size: 1.9 },
] as const;

export class Strand extends Country {
  protected readonly idol = ['beacon', 0.5, 0.95, 0.05] as const;
  protected readonly rock = 'deck';
  protected readonly frail = 'rotten';
  protected readonly power = '#ffd45a';
  private soul = mood('#ffcf8a');
  private shore: Shore = { freed: -1, end: '' };
  private host!: Ripple;
  private sea!: THREE.Mesh;
  private tide = 0;
  private flames: { shine: N; o: THREE.Mesh; x: number }[] = [];
  private moors: { id: string; k: Mood; o: THREE.Mesh; shine: N; h: THREE.Mesh; fell: number }[] = [];
  private shells: { o: THREE.Mesh; k: Mood; jolt: number }[] = [];
  private palms: { o: THREE.Mesh; i: number }[] = [];
  private jets: { high: ReturnType<typeof jet>; low: ReturnType<typeof jet>; i: number; x: number }[] = [];
  private wall: ReturnType<typeof breaker>[] = [];
  private surge!: ReturnType<typeof breaker>;
  private ripples: ReturnType<typeof breaker>[] = [];
  private lumps!: Falls;
  private spray: THREE.Mesh[] = [];
  private heads: { lid: THREE.Mesh; eye: THREE.Mesh; k: Mood; look: Mood; open: number }[] = [];
  private iron = mood('#8fe0ff');
  private chain: THREE.Object3D[] = [];
  private gulls!: Flight;
  private door?: THREE.Mesh;
  private ribs: { o: THREE.Object3D; side: number; i: number }[] = [];
  private opened = [0, 0];

  static async create(level: Level, lent: Lent) {
    return new Strand(level, lent, await parts('lukomore')).furnish();
  }
  private constructor(level: Level, lent: Lent, things: Parts) {
    super(level, lent, things, strandAir, { isles: [[ISLE + 1, 1e3]], open: [-7.6, -10.6] });
  }
  protected people(): Company {
    this.host = new Ripple(this.things, this.paint, this.lent.t, this.shore);
    return { ...shorefolk(this.things, this.paint, this.lent.t), vyr: [this.host] };
  }
  protected rare() {
    return [
      this.jets[0].high.mesh,
      this.jets[0].low.mesh,
      this.wall[0].mesh,
      this.surge.mesh,
      this.ripples[0].mesh,
      this.spray[0],
      ...this.lumps.first,
      ...this.palms.slice(0, 1).map((p) => p.o),
      ...this.moors.slice(0, 1).map((m) => m.h),
    ];
  }
  /** A soft light that belongs to a thing. */
  private lamp(tint: string, x: number, y: number, z: number, size: number) {
    const shine: Dial = uniform(0),
      o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), halo(tint, shine));
    o.position.set(x, y, z);
    o.renderOrder = 3;
    this.group.add(o);
    return { shine, o, x };
  }
  protected dress() {
    const { level, group, lent } = this,
      { t } = lent;
    this.sea = sheet(t, strandAir);
    group.add(this.sea);
    this.scenery();
    for (const b of level.babas) this.flames.push(this.lamp('#ffc860', b.x * MM, b.y * MM + 2.1, -1.1, 4.6));
    for (const row of level.lamps ?? [])
      row.at.forEach((p, i) => {
        const k = mood('#ffc45a'),
          x = p.x * MM,
          o = this.put('moor', this.paint(k), x, lineAt(this.way, x) - 0.05, -0.45, 0.4, 1.25);
        const l = this.lamp('#ffc45a', x, p.y * MM, -0.2, 3.4);
        this.moors.push({ id: `${row.sign}${i}`, k, o, shine: l.shine, h: l.o, fell: 0 });
      });
    for (const c of level.choirs)
      for (const x of c.x) {
        const k = mood('#ffd9b0');
        this.shells.push({ o: this.put('shell', this.paint(k), x * MM, c.y * MM - 0.06, -0.6, 0.25, 1.35), k, jolt: 0 });
      }
    for (const [i, d] of (level.drafts ?? []).entries()) {
      const w = d.w * MM,
        x = d.x * MM + w / 2,
        high = jet(t, w * 1.35, (d.to - d.y) * MM + 0.7, i * 3.7 + 1),
        low = jet(t, w * 1.7, 1.9, i * 5.1 + 2, true);
      high.mesh.position.set(x, d.y * MM - 0.1, 0.1);
      low.mesh.position.set(x, d.y * MM - 0.1, 0.5);
      group.add(high.mesh, low.mesh);
      this.jets.push({ high, low, i, x });
    }
    const wave = (wide: number, seed: number) => {
      const b = breaker(t, wide, seed);
      b.mesh.visible = false;
      group.add(b.mesh);
      return b;
    };
    this.wall = [wave(9, 1), wave(8, 4), wave(8, 7)];
    this.surge = wave(7, 12);
    this.ripples = Array.from({ length: 4 }, (_, i) => wave(4, 20 + i * 3));
    const wet = this.paint(this.iron);
    this.lumps = new Falls(10, () => this.put('gout', wet, 0, 0, 0), group, '#06222c');
    for (let i = 0; i < 6; i++) {
      const o = this.put('drop', wet, 0, 0, 0, 0, 1.4);
      o.visible = false;
      this.spray.push(o);
    }
    this.gulls = new Flight(gull(), t, 22, 0.3);
    group.add(this.gulls.mesh);
    this.leviathan();
  }
  /** The one under everybody: a head like a cape, an eye like a house, and the chain on her fin. */
  private leviathan() {
    for (const h of HEADS) {
      const g = new THREE.Group(),
        k = mood('#ffe0a0'),
        look = mood('#9af4e0'),
        mesh = (name: string, on = k) => {
          const o = new THREE.Mesh(this.things.get(name)!, this.paint(on));
          o.receiveShadow = true;
          g.add(o);
          return o;
        };
      mesh('head');
      const eye = mesh('eye', look),
        lid = mesh('lid');
      for (const o of [eye, lid]) o.position.set(1.35, 1.75, 1.62);
      eye.scale.setScalar(0.95);
      lid.scale.setScalar(1.02);
      g.position.set(h.x, h.y, h.z);
      g.scale.setScalar(h.size);
      this.group.add(g);
      this.heads.push({ lid, eye, k, look, open: 0 });
    }
    // from her fin the chain comes over the edge and runs along the whole field to where he sits
    const { size, x, y, z } = HEADS[1],
      [from, to] = this.level.field.map((v) => v * MM),
      low = lineAt(this.way, x),
      path = new THREE.CatmullRomCurve3(
        [
          [x - 6 * size, y + 1.2 * size, z + 3],
          [from + 3, low + 0.5, -7],
          [from + 9, low + 0.12, -4.6],
          [from + 17, low + 0.12, -5.4],
          [from + 25, low + 0.12, -4.2],
          [to - 6, low + 0.12, -5.2],
          [to + 1, low + 0.4, -3.4],
          [to + 4.5, low + 1.6, -5],
        ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
      ),
      n = Math.round(path.getLength() / 0.92),
      mat = this.paint(this.iron),
      along = new THREE.Vector3(),
      ahead = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < n; i++) {
      const p = path.getPointAt((i + 0.5) / n),
        o = this.put('link', mat, p.x, p.y, p.z, 0, 1.55);
      path.getTangentAt((i + 0.5) / n, along);
      o.quaternion.setFromUnitVectors(ahead, along).multiply(new THREE.Quaternion().setFromAxisAngle(ahead, i % 2 ? 1.35 : 0.2));
      this.chain.push(o);
    }
  }
  private scenery() {
    const { line } = this.land,
      rnd = dice(613),
      mat = this.paint(this.soul),
      still = (o: THREE.Object3D) => {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
      },
      on = (name: string, x: number, z: number, size: number, sink = 0.08, room = 1, turn = rnd() * 6.3) => {
        const p = spot(line, x, z, room),
          far: Detail = z < -12 ? 2 : z < -5.5 ? 1 : 0;
        if (p) still(this.put(name, mat, p.x, p.y - sink, p.z, turn, size, far));
        return !!p;
      },
      from = line[0][0] + 2,
      to = line.at(-1)![0] - 3,
      [a, b] = this.level.field.map((v) => v * MM),
      field = (x: number) => x > a - 2 && x < b + 2,
      // where her head lies nothing stands before it
      clear = (x: number) => HEADS.some((h) => Math.abs(h.x - x) < 9 * h.size),
      either = () => (rnd() < 0.5 ? 0 : Math.PI);
    // rocks in the sea: near the island and far from it
    for (let x = from + 8; x < to; x += 13 + rnd() * 17) {
      const z = x < ISLE ? -17 - rnd() * 13 : -14 - rnd() * 16;
      if (!clear(x)) still(this.put('stack', mat, x, -2 - rnd() * 1.2, z, rnd() * 6.3, 0.75 + rnd() * 0.75, 1));
    }
    // what makes each place what it is
    for (let x = from + 3; x < to;) {
      const zone = x < ISLE ? 0 : x < RIDGE ? 1 : 2,
        r = rnd(),
        z = -4.4 - rnd() * 2.2;
      if (zone === 0) {
        if (r < 0.32) on('wreck', x, z - 4 - rnd() * 4, 1 + rnd() * 0.35, 0.25, 1.6, either() + (rnd() - 0.5) * 0.8);
        else if (r < 0.62) on('net', x, z + 0.6, 1 + rnd() * 0.25, 0.05, 1.2, (rnd() - 0.5) * 0.7);
        else if (r < 0.78) on('hut', x, z - 2.4, 1 + rnd() * 0.15, 0.1, 1.8, (rnd() - 0.5) * 0.9);
        else on('boulder', x, z, 1 + rnd() * 1.1, 0.2, 1.2);
      } else if (zone === 1) {
        if (r < 0.42) on('pear', x, z, 0.95 + rnd() * 0.4, 0.1, 1.4);
        else if (r < 0.7) on('hut', x, z - 0.9, 0.95 + rnd() * 0.15, 0.1, 1.8, (rnd() - 0.5) * 0.9);
        else if (r < 0.82) on('net', x, z + 0.8, 1, 0.05, 1.2, (rnd() - 0.5) * 0.7);
        else on('coral', x, z, 1 + rnd() * 0.7, 0.1, 1);
      } else if (!clear(x)) {
        if (r < 0.62) on('fin', x, z, 1 + rnd() * 0.55, 0.25, 1.2, either() + (rnd() - 0.5) * 0.4);
        else if (r < 0.8) on('pear', x, z, 0.75 + rnd() * 0.3, 0.1, 1.2);
        else on('coral', x, z, 1.2 + rnd() * 0.8, 0.1, 1);
      }
      x += [6.4, 5.2, 5.4][zone] + rnd() * 4.4;
    }
    for (let x = from; x < to; x += 0.9 + rnd() * 1.5) {
      const zone = x < ISLE ? 0 : x < RIDGE ? 1 : 2,
        front = rnd() < 0.12,
        z = front ? 2 + rnd() * 1.2 : -1.7 - rnd() ** 1.3 * 6,
        k = front ? 0.55 : 1,
        r = rnd();
      if (field(x) && !front && z > -6.2) continue;
      if (r < [0.18, 0.14, 0.12][zone]) on('boulder', x, z, (0.35 + rnd() * 0.5) * k, 0.1, 0.7);
      else if (r < [0.36, 0.3, 0.4][zone]) on('coral', x, z, (0.5 + rnd() * 0.5) * k, 0.05, 0.6);
      else if (r < [0.6, 0.64, 0.56][zone]) on('reed', x, z, (0.8 + rnd() * 0.5) * k, 0.05, 0.6);
      else if (r < [0.86, 0.8, 0.62][zone]) on('trinket', x, z, (0.9 + rnd() * 0.7) * k, 0.02, 0.5);
      else if (zone === 2 && r < 0.9) on('scute', x, z, (0.9 + rnd() * 0.8) * k, 0.12, 0.8, either() + (rnd() - 0.5) * 0.5);
    }
    // where the way ends the rocks begin
    for (const [x, s] of [
      [line[0][0], 1],
      [to + 3, -1],
    ])
      for (const [name, dx, z, size] of [
        ['stack', 2.4, -3.6, 0.95],
        ['boulder', 4.8, -2, 1.8],
        ['stack', 6, -7, 1.2],
      ] as const)
        on(name, x + dx * s, z, size, 0.4, 0);
  }
  /** The old water gate that keeps the raft; and the ribs of somebody who was large once, or of somebody who still is. */
  protected bar(g: Gate, o: THREE.Group, m: Mood) {
    const mat = this.paint(m),
      mesh = (name: string, on: THREE.Object3D) => {
        const q = new THREE.Mesh(this.things.get(name)!, mat);
        q.castShadow = q.receiveShadow = true;
        on.add(q);
        return q;
      };
    m.hue.value.set('#ffc45a');
    if (g.sign === 'ropes') {
      const frame = new THREE.Group();
      frame.rotation.y = 0.75;
      frame.position.y = -0.1;
      o.add(frame);
      mesh('sluice', frame);
      this.door = mesh('sluice_door', frame);
      return;
    }
    for (const side of [1, -1])
      for (let i = 0; i < 3; i++) {
        const hinge = new THREE.Group(),
          rib = mesh('rib', hinge);
        rib.scale.set(0.92, 0.92, 0.92 * side);
        hinge.position.set((i - 1) * 0.95, -0.35, side * -2.3);
        hinge.rotation.y = 0.5;
        o.add(hinge);
        this.ribs.push({ o: hinge, side, i });
      }
  }
  protected fence(q: Quest, time: number, dt: number) {
    this.gates.forEach((g, i) => {
      const open = q.done.has(g.sign);
      this.opened[i] = open ? Math.min(1, this.opened[i] + dt * 0.5) : 0;
      const k = ease(this.opened[i]);
      g.m.glow.value = near(g.m.glow.value, open ? 1.8 - 1.2 * k : 0.55 + 0.3 * Math.sin(time * 1.4), 3, dt);
      if (g.sign === 'ropes') this.door!.position.y = 3.9 * k + (k > 0 && k < 1 ? 0.03 * Math.sin(time * 40) : 0);
      else
        for (const r of this.ribs) {
          const u = ease(clamp(this.opened[i] * 1.6 - r.i * 0.2)),
            // it is a chest, after all
            breath = 0.025 * Math.sin(time * 1.1 + r.i * 0.4);
          r.o.rotation.x = r.side * -(0.95 * u + breath);
        }
    });
  }
  /** Boats of those who live here, each on its own hump of water. */
  protected branch(p: Plank, x: number, y: number, w: number) {
    const m = mood(this.power),
      o = this.put('boat', this.paint(m), x, y, 0, 0, w / 3.35),
      hump = palm(this.lent.t, strandAir);
    hump.position.set(x, 0, -0.3);
    this.group.add(hump);
    this.palms.push({ o: hump, i: this.planks.length });
    return { o, m };
  }
  ring(n: number, hard: boolean) {
    const x = this.clime.here.value as number;
    if (x < 180 && this.moors[n]) this.moors[n].k.flash.value = 1;
    else if (this.shells[n]) this.shells[n].jolt = hard ? 1 : 0.6;
  }
  get maw() {
    const { group } = this.host;
    return this.host.id < 0 ? null : group.position.clone().setY(group.position.y + 0.8);
  }
  /** When he draws the sea up, it stands before the light. */
  gloom(q: Quest) {
    const e = q.foes.find((o) => o.kind === 'vyr'),
      up = e?.state === 'lift' ? clamp(e.t / 70) : e?.state === 'rise' ? 1 : e?.state === 'inhale' ? 0.6 * clamp(e.t / 90) : 0;
    this.shade += (up - this.shade) * 0.08;
    return 0.34 * this.shade + (q.chase ? 0.12 : 0);
  }
  private shade = 0;
  protected live(q: Quest, time: number, dt: number, x: number) {
    const { level } = this,
      lit = clamp(this.echo.value as number),
      flow = q.echo > 0 ? 1 : 0,
      sky = this.clime.at(x);
    if (this.freed >= 0) this.freed += dt;
    Object.assign(this.shore, { freed: this.freed, end: this.end });
    this.soul.glow.value = 0.9 + 0.12 * Math.sin(time * 1.2) + 0.3 * lit;
    this.iron.glow.value = 0.8 + 0.3 * Math.sin(time * 3) + 0.8 * lit;
    // the sea breathes in when it is called; at the end of all it comes home
    this.tide = near(this.tide, this.freed >= 0 ? 1.3 : flow, flow ? 2 : 0.9, dt);
    this.sea.position.set(x, level.sea! * MM + RISE * this.tide, 0);
    this.flames.forEach((e, i) => {
      e.shine.value = near(e.shine.value, i <= q.baba ? 0.5 + 0.07 * Math.sin(time * 2 + i) : 0.02, 3, dt);
      e.o.visible = Math.abs(e.x - x) < 26;
    });
    for (const m of this.moors) {
      const cut = q.done.has(m.id);
      m.fell = cut ? Math.min(1, m.fell + dt * 1.6) : 0;
      m.k.flash.value = Math.max(0, m.k.flash.value - dt * 3);
      m.k.glow.value = near(m.k.glow.value, cut ? 0.06 : 0.9 + 0.35 * Math.sin(time * 2.4), 6, dt);
      m.shine.value = near(m.shine.value, cut ? 0 : 0.3 + 0.06 * Math.sin(time * 2.4), 5, dt);
      m.o.rotation.z = -0.34 * ease(m.fell);
      m.h.visible = m.shine.value > 0.01;
    }
    this.shells.forEach((s, i) => {
      s.jolt = Math.max(0, s.jolt - dt * 0.9);
      s.o.scale.setScalar(1.35 * (1 + 0.08 * s.jolt * Math.sin(time * 34)));
      s.o.rotation.z = 0.03 * Math.sin(time * 1.1 + i);
      s.k.glow.value = near(s.k.glow.value, 0.4 + s.jolt * 3, 9, dt);
    });
    this.boats(q, time);
    for (const j of this.jets) {
      const seen = Math.abs(j.x - x) < 26,
        k = seen ? gushing(q, level.drafts![j.i]) : 0;
      j.high.k.value = near(j.high.k.value, k === 2 ? 1 : 0, k === 2 ? 9 : 5, dt);
      j.low.k.value = near(j.low.k.value, k === 2 ? 1 : k * 0.8, 9, dt);
      j.high.mesh.visible = seen && j.high.k.value > 0.03;
      j.low.mesh.visible = seen && j.low.k.value > 0.03;
    }
    this.gulls.wheel(time * 0.7, x + 3, Math.max(0, lineAt(this.way, x)) + 5.6, -16, 16, 1.25);
    this.gulls.mesh.visible = sky.third < 0.6;
    this.run(q, time, dt);
    this.storm(q, time);
    this.fish(q, time, dt);
  }
  private boats(q: Quest, time: number) {
    for (const { o, i } of this.palms) {
      const p = this.level.planks[i],
        s = q.planks[i],
        boat = this.planks[i].o,
        y = (p.y + s.dy) * MM,
        sea = this.sea.position.y,
        high = Math.max(0.05, y - 0.4 - sea),
        up = clamp((s.dy / p.dy) * 1.4);
      boat.position.y = y;
      o.visible = true;
      // aground it lies on its side; afloat it sits up and nods
      boat.rotation.set(0.2 * (1 - up) + 0.03 * up * Math.sin(time * 1.3 + i), 0, 0.025 * Math.sin(time * 1.6 + i * 2) * (0.3 + up));
      this.planks[i].m!.glow.value = 0.5 + 0.8 * up;
      o.position.y = sea - 0.06;
      o.scale.set((p.w * MM) / 2 + 0.55 + high * 0.35, high, 2.1 + high * 0.4);
    }
  }
  /** The wave that comes after him over her back. */
  private run(q: Quest, time: number, dt: number) {
    const c = q.chase;
    this.wall.forEach((b, i) => {
      b.k.value = near(b.k.value, c ? 1 : 0, c ? 4 : 1.6, dt);
      b.mesh.visible = b.k.value > 0.03;
      if (!b.mesh.visible) return;
      if (c) b.mesh.position.x = c.x * MM - 1.2 - i * 3.4;
      const x = b.mesh.position.x,
        tall = [3.5, 4.3, 5][i] * (0.35 + 0.65 * b.k.value) * (1 + 0.05 * Math.sin(time * 3.1 + i * 2));
      // over a cleft it does not fall in: it is much too heavy for that
      b.mesh.position.y = Math.max(lineAt(this.way, x), lineAt(this.way, x + 2.6), lineAt(this.way, x - 3.4)) - 0.5;
      b.mesh.position.z = [0, -0.8, -1.8][i];
      b.mesh.scale.set(tall * 1.15, tall, 1.15);
    });
  }
  /** Whatever he throws. */
  private storm(q: Quest, time: number) {
    this.lumps.show(q.hazards, (x) => ground(this.level, x / MM) * MM, 0, 1.3);
    const of = (kind: string) => q.hazards.filter((h) => h.kind === kind),
      great = of('surge')[0],
      small = of('ridge'),
      { mesh, k } = this.surge;
    mesh.visible = !!great;
    if (great) {
      const up = clamp(great.t / 16),
        way = Math.sign(great.vx) || 1;
      k.value = up;
      mesh.position.set(great.x * MM - way * 0.35, great.y * MM - 0.05, 0);
      mesh.scale.set(way * 2, (2.05 + 0.08 * Math.sin(time * 5)) * ease(up), 1.1);
    }
    this.ripples.forEach((b, i) => {
      const h = small[i];
      b.mesh.visible = !!h;
      if (!h) return;
      const way = Math.sign(h.vx) || 1;
      b.k.value = clamp(h.t / 6) * clamp((h.life - h.t) / 14);
      b.mesh.position.set(h.x * MM, h.y * MM - 0.03, 0);
      b.mesh.scale.set(way * 0.85, 0.8 * b.k.value + 0.02, 0.9);
    });
    const drops = of('drop');
    this.spray.forEach((o, i) => {
      const h = drops[i];
      o.visible = !!h;
      if (!h) return;
      o.position.set(h.x * MM, h.y * MM, 0);
      o.rotation.set(h.t * 0.2, 0, Math.atan2((h as { vy?: number }).vy ?? 0, h.vx) + i);
    });
  }
  /** She opens an eye when somebody speaks of her, and shuts it when somebody hums. */
  private fish(q: Quest, time: number, dt: number) {
    const e = q.foes.find((o) => o.kind === 'vyr'),
      hears = q.echo > 0,
      seen = q.done.has('eye'),
      blink = (i: number) => (Math.sin(time * 0.63 + i) > 0.992 ? 0 : 1),
      want = [
        seen ? 1 : hears ? 0.12 : 0,
        this.freed >= 0 ? (this.end === 'lull' ? 0 : this.end === 'wake' ? 1 : 0.55) : e?.state === 'choke' ? 0.7 : hears ? 0.3 : 0.06,
      ];
    this.heads.forEach((h, i) => {
      h.open = near(h.open, want[i] * blink(i), want[i] < h.open ? 2.4 : 1.5, dt);
      h.lid.rotation.x = -1.9 * h.open;
      h.eye.rotation.set(0.05 * Math.sin(time * 0.5), 0.12 * Math.sin(time * 0.37 + i), 0);
      h.look.glow.value = 0.12 + 0.2 * h.open;
      h.k.glow.value = 0.55 + 1.1 * h.open + 0.5 * clamp(this.echo.value as number);
    });
    // what held her falls link by link
    const off = this.freed;
    this.chain.forEach((o, i) => {
      o.visible = off < 0 || off < 0.8 + i * 0.045;
      if (off >= 0 && o.visible) o.position.y -= dt * Math.max(0, off - 0.4 - i * 0.045) * 2;
    });
  }
}
