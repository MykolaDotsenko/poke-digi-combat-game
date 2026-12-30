import { gleams } from '../gleam';
import { Blows } from './blows';
import type { Shot } from '../../sim/types';
import { Orb, PALETTE, hot, type Kind } from './pool';
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { heap } from '../skin/clay';
import { brine } from './brine';
import { currentSpot, stoneShot } from './den';
import { MM } from '../units';

/** All effects of the game. The upper layer looks after fire that travels: breath, the small sun, missiles; and lets time pass for the rest. */
export class Fx extends Blows {
  protected orbs = new Map<Shot, Orb>();
  /** The burning wheel: fire leaves the rim along the direction it turns. */
  wheel(x: number, y: number, dir: number) {
    const p = PALETTE.ember;
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28,
        c = Math.cos(a),
        s = Math.sin(a);
      this.flame.add(hot(i % 2 ? p.mid : p.deep, 1.25), {
        x: x + c * 0.72,
        y: y + s * 0.72,
        z: i % 2 ? 0.35 : -0.35,
        vx: s * dir * 3.4,
        vy: -c * dir * 3.4 + 2.6,
        drag: 0.93,
        life: 0.22 + Math.random() * 0.2,
        size: 0.16 + Math.random() * 0.2,
        rot: (Math.random() - 0.5) * 0.8,
      });
    }
    this.streak.add(hot(p.core, 1.5), {
      x,
      y: y + 0.7,
      z: 0.5,
      vx: -dir * (2 + Math.random() * 3),
      vy: 4 + Math.random() * 3,
      g: 9,
      life: 0.35,
      size: 0.03,
      long: 0.35,
    });
  }
  /** Fire leaves the jaws. */
  muzzle(m: THREE.Vector3, dir: number) {
    const p = PALETTE.ember,
      x = m.x + dir * 0.3;
    this.temp(
      this.disc,
      hot(p.mid, 1.9),
      x,
      m.y,
      0.6,
      0.2,
      (o, k) => {
        o.scale.setScalar(0.8 + k * 0.9);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.95 * (1 - k) ** 1.4;
      },
      'flare',
    );
    this.shock(x + dir * 0.1, m.y, p.mid, 1.1, 0.24);
    for (let i = 0; i < 18; i++) {
      const a = (Math.random() - 0.5) * 0.9,
        v = 5 + Math.random() * 8;
      this.flame.add(hot(i % 3 ? p.mid : p.core, 1.3), {
        x,
        y: m.y,
        z: 0.3 + Math.random() * 0.2,
        vx: Math.cos(a) * v * dir,
        vy: Math.sin(a) * v + 0.6,
        drag: 0.86,
        life: 0.18 + Math.random() * 0.24,
        size: 0.1 + Math.random() * 0.2,
        rot: Math.random() - 0.5,
      });
    }
    for (let i = 0; i < 6; i++)
      this.puff.add(new THREE.Color('#5b4a50'), {
        x,
        y: m.y + 0.05,
        z: 0.3,
        vx: dir * (0.6 + Math.random() * 1.6),
        vy: 0.7 + Math.random() * 1.1,
        drag: 0.93,
        life: 0.5 + Math.random() * 0.4,
        size: 0.12 + Math.random() * 0.16,
      });
  }
  /** Embers and air are drawn into his chest. */
  inhale(m: THREE.Vector3, core: THREE.Vector3, dir: number, k: number) {
    const p = PALETTE.ember;
    for (let i = 0; i < 4; i++) {
      const a = (Math.random() - 0.5) * 2.6 + (dir > 0 ? 0 : Math.PI),
        r = 1.6 + Math.random() * 1.6,
        t = 0.26;
      this.streak.add(hot(i % 2 ? p.mid : p.deep, 1.5), {
        x: m.x + Math.cos(a) * r,
        y: m.y + Math.sin(a) * r,
        z: 0.3,
        vx: (-Math.cos(a) * r) / t,
        vy: (-Math.sin(a) * r) / t,
        life: t,
        size: 0.025 + k * 0.03,
        long: 0.22,
      });
    }
    this.temp(
      this.disc,
      hot(p.mid, 1.3),
      core.x + dir * 0.28,
      core.y + 0.05,
      0.5,
      0.1,
      (o) => {
        o.scale.setScalar(0.25 + k * 0.5);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.25 + k * 0.5;
      },
      'disc',
    );
  }
  /** Ember finale: a torrent of fire from the mouth. */
  breath(m: THREE.Vector3, dir: number, to: number, floor: number) {
    const p = PALETTE.ember,
      x0 = m.x + dir * 0.3,
      y0 = m.y,
      far = Math.max(1.2, Math.abs(to - x0) + 1),
      drop = (y0 - floor) / far;
    for (let i = 0; i < 9; i++) {
      const heart = i < 3,
        c = heart ? hot('#ffe2a0', 0.85) : i < 6 ? hot('#ff7a1c', 0.8) : hot(p.deep, 0.7),
        v = 14 + Math.random() * 6,
        w = heart ? 0.5 : 1.5,
        life = Math.min(0.55, far / v + 0.06);
      this.flame.add(c, {
        x: x0 + dir * Math.random() * 0.3,
        y: y0,
        z: 0.12 + (8 - i) * 0.04,
        vx: dir * v,
        vy: -drop * v + (Math.random() - 0.5) * w * 2.2,
        drag: 0.99,
        life,
        size: (heart ? 0.2 : 0.3) + Math.random() * 0.3,
        rot: dir * -1.57 + (Math.random() - 0.5) * 0.5,
      });
    }
    this.temp(
      this.disc,
      hot('#ffb04a', 1.7),
      x0,
      y0,
      0.6,
      0.09,
      (o) => {
        o.scale.setScalar(0.5 + Math.random() * 0.25);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.8;
      },
      'flare',
    );
    gleams.hold('breath', to, y0 - drop * Math.abs(to - x0) * 0.6, { c: '#ff8a2c', power: 1, reach: 4.4 });
    this.scar(to - dir * Math.random() * 1.4, 0.1, 0.5, 0.16, p.deep, 0.9, Math.random());
    this.streak.add(hot(p.mid, 1.6), {
      x: to,
      y: floor,
      z: 0.6,
      vx: dir * (2 + Math.random() * 6),
      vy: 2 + Math.random() * 5,
      g: 9,
      life: 0.5,
      size: 0.04,
      long: 0.4,
    });
  }

  /** The sun before it leaves his hands: `k` runs from 0 to 1. */
  sun(x: number, y: number, k: number) {
    const p = PALETTE.ember,
      r = 0.25 + k * 1.05,
      glow = (c: string, b: number, size: number, z: number, o: number, kind: Kind) =>
        this.temp(
          this.disc,
          hot(c, b),
          x,
          y,
          z,
          0.06,
          (m) => {
            m.scale.setScalar(size * (0.95 + Math.random() * 0.1));
            ((m as THREE.Mesh).material as THREE.Material).userData.o.value = o;
          },
          kind,
        );
    glow('#ff6a14', 1.3, r * 1.7, 0.1, 0.7, 'disc');
    glow(p.mid, 1.7, r, 0.2, 0.95, 'flare');
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28,
        d = r * (1.5 + Math.random()),
        t = 0.24;
      this.flame.add(hot(i % 2 ? p.mid : p.deep, 1.2), {
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        z: 0.3,
        vx: ((-Math.cos(a) * d) / t) * 0.8,
        vy: ((-Math.sin(a) * d) / t) * 0.8,
        life: t,
        size: 0.1 + Math.random() * 0.16,
        rot: a + 1.57,
      });
    }
  }
  /** What a great fire does to the floor it passes over. */
  sear(x: number, dir: number, r: number) {
    const p = PALETTE.ember;
    this.scar(x, 0.1, r * 1.5, 0.22, p.deep, 1.1, Math.random());
    for (let i = 0; i < 3; i++)
      this.flame.add(hot(i % 2 ? p.mid : p.deep, 1.1), {
        x: x + (Math.random() - 0.5) * r * 2,
        y: 0.1,
        z: 0.4 - i * 0.4,
        vx: dir * (1 + Math.random() * 2),
        vy: 1.6 + Math.random() * 2.4,
        drag: 0.95,
        life: 0.3 + Math.random() * 0.3,
        size: 0.14 + Math.random() * 0.22,
      });
    if (Math.random() < 0.5) this.debris(x, 2);
  }
  private clod?: THREE.Material;
  private lump = new THREE.IcosahedronGeometry(1, 0);
  /** Not a shot at all: the floor itself rises and runs, slabs on edge with light between them. */
  private earthShot(s: Shot): Orb {
    const o = new Orb(),
      side = Math.sign(s.vx),
      mat = (this.clod ??= heap(float(1.5)));
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(this.lump, mat),
        u = (i % 4) / 3 - 0.35;
      m.position.set(-side * u * 0.62, -s.y * MM, ((i * 0.618) % 1) * 1.5 - 0.75);
      m.scale.set(0.15, 0.5 - Math.abs(u) * 0.34, 0.3);
      m.rotation.set(i * 0.7, i * 1.9, side * -0.5);
      m.castShadow = true;
      o.group.add(m);
    }
    o.glow = { c: PALETTE.amber.mid, power: 0.79, reach: 4.5 };
    let n = 0;
    o.live = () => {
      n++;
      o.group.children.forEach((c, i) => {
        if (i < 7) c.position.y = -s.y * MM + 0.09 * Math.sin(n * 0.7 + i * 2);
      });
    };
    this.group.add(o.group);
    return o;
  }
  protected makeOrb(s: Shot): Orb {
    if (s.element === 'void') {
      const o = brine(s);
      this.group.add(o.group);
      return o;
    }
    if (s.element === 'frost') return this.quillShot(s);
    if (s.element === 'hum') return this.toneShot(s);
    if (s.move === 'thunder') return this.cloudShot(s);
    if (s.element === 'thunder') return this.wheelShot(s);
    if (s.element === 'sun') return this.glintShot(s);
    if (s.element === 'thread') return this.threadShot(s);
    if (s.element === 'forge') return this.shoeShot(s);
    if (s.element === 'pack') return this.houndShot(s);
    if (s.element === 'resin') return this.coneShot(s);
    if (s.element === 'honey') return this.swarmShot(s);
    if (s.element === 'hush') return this.featherShot(s);
    if (s.element === 'root') return this.burrowShot(s);
    if (s.move === 'current' || s.move === 'quake') {
      const o = s.move === 'quake' ? stoneShot(s) : currentSpot(s);
      this.group.add(o.group);
      return o;
    }
    if (s.element === 'amber') return this.earthShot(s);
    const o = new Orb(),
      p = PALETTE[s.element],
      r = s.r * MM,
      layer = (c: string, k: number, size: number, z: number) => {
        const mat = this.take('orb');
        mat.color.copy(hot(c, k));
        mat.userData.o.value = 1;
        const m = new THREE.Mesh(this.disc, mat);
        m.scale.set(Math.sign(s.vx) * size, size, 1);
        m.position.z = z;
        o.group.add(m);
      };
    layer(s.element === 'ember' ? '#ff6a14' : p.deep, 1.3, r * 3.1, 0.1);
    layer(p.mid, 1.6, r * 1.9, 0.2);
    o.glow = { c: p.mid, power: 0.9, reach: 4.5 };
    this.group.add(o.group);
    return o;
  }
  shots(list: Shot[]) {
    for (const o of this.orbs.values()) o.used = false;
    for (const s of list) {
      let o = this.orbs.get(s);
      if (!o) this.orbs.set(s, (o = this.makeOrb(s)));
      o.used = true;
      o.group.position.set(s.x * MM, s.y * MM, 0);
      o.live?.();
      if (o.glow) gleams.hold(s, s.x * MM, s.y * MM, o.glow);
      if (!s.vx) continue;
      if (s.vy) o.group.rotation.z = Math.atan2(-s.vy, Math.abs(s.vx)) * Math.sign(s.vx);
      if (s.element === 'pack' || s.move === 'flock' || s.move === 'ram' || s.element === 'void') continue;
      if (s.r > 500 && Math.abs(s.x) % 3 < 2) this.sear((s.x - Math.sign(s.vx) * 200) * MM, Math.sign(s.vx), s.r * MM);
      if (s.element === 'honey') continue;
      this.trail((s.x - Math.sign(s.vx) * s.r) * MM, s.y * MM, s.element);
      this.trail((s.x - Math.sign(s.vx) * s.r) * MM, s.y * MM, s.element);
    }
    for (const [s, o] of this.orbs)
      if (!o.used) {
        this.dispose(o.group);
        this.orbs.delete(s);
      }
  }
  /** The ground under the hero is always zero: when he climbs, everything in the air goes down instead. */
  lift(dy: number) {
    for (const p of [this.streak, this.puff, this.flame, this.quill, this.rock, this.bubble, this.shard]) p.shift(dy);
    for (const r of this.ribbons) r.shift(dy);
    for (const e of this.timed) e.o.position.y += dy;
    gleams.lift(dy);
    for (const s of this.spires) if (s) s.y += dy;
  }
  update(dt: number, time: number) {
    this.growFangs(dt);
    this.growRoots(dt);
    this.growIce(dt);
    this.slacken(dt);
    this.disperse(dt);
    this.harden(dt);
    this.buzz(dt);
    this.ripen(dt);
    this.shard.update(dt);
    this.time.value = time;
    gleams.update(dt);
    this.streak.update(dt);
    this.puff.update(dt);
    this.flame.update(dt);
    this.rock.update(dt);
    this.quill.update(dt);
    this.timed = this.timed.filter((e) => {
      e.t += dt;
      if (e.t >= e.life) {
        this.dispose(e.o);
        return false;
      }
      e.tick(e.o, e.t / e.life);
      return true;
    });
  }
}
