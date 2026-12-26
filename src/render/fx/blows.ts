import { Sleep } from './sleep';
import type { Element } from '../../sim/types';
import { PALETTE, hot, type N } from './pool';
import * as THREE from 'three/webgpu';
import { mix, mx_noise_float, positionLocal, smoothstep, vec3 } from 'three/tsl';

/** What a blow looks like where it lands, and what the strongest moves do to the ring. */
export class Blows extends Sleep {
  impact(x: number, y: number, el: Element, power: number, dir: number) {
    const p = PALETTE[el],
      z = 0.75,
      size = 0.36 + power * 0.32;
    x += dir * 0.16; // the flash sits behind the point of contact, so the limb stays in view
    const light = (o: THREE.Object3D, k: number) => {
      o.scale.setScalar(size * 2.1 * (1 + k * 0.3));
      ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.32 * (1 - k) ** 2;
    };
    this.temp(this.disc, hot(p.deep, 0.9), x, y, -0.7, 0.3, light, 'disc');
    const flare = this.temp(
      this.disc,
      hot(p.mid, 1.7),
      x,
      y,
      z + 0.05,
      0.17,
      (o, k) => {
        o.scale.setScalar(size * (0.85 + k * 0.85));
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - k) ** 1.6;
      },
      'flare',
    );
    flare.rotation.z = (Math.random() - 0.5) * 0.5;
    for (let i = 0; i < 2 + power * 4; i++)
      this.puff.add(new THREE.Color('#6a5a64'), {
        x,
        y,
        z: 0.5,
        vx: dir * (0.6 + Math.random() * 2),
        vy: 0.4 + Math.random() * 1.2,
        drag: 0.93,
        life: 0.5 + Math.random() * 0.4,
        size: 0.16 + power * 0.16,
      });
    if (power > 0.95) this.shock(x, y, p.mid, 0.3 + power * 0.7, 0.2);
    if (power > 0.5) this.shock(x, 0.04, p.mid, 1 + power, 0.32, true);
    const n = Math.round(16 + power * 34);
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.7,
        v = 4 + Math.random() * (7 + power * 9);
      const r = size * (0.25 + Math.random() * 0.5); // sparks start on a ring around the contact, not on top of the body
      this.streak.add(hot(i % 3 ? p.mid : p.core, 1.35), {
        x: x + Math.cos(a) * r,
        y: y + Math.sin(a) * r,
        z: z + 0.1,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 1.5,
        g: 9,
        drag: 0.93,
        life: 0.22 + Math.random() * 0.3,
        size: 0.03 + Math.random() * 0.05,
        long: 0.55,
      });
    }
    if (el === 'ember')
      for (let i = 0; i < 5 + power * 9; i++)
        this.flame.add(hot(i % 2 ? p.deep : p.mid, 1.2), {
          x: x + (Math.random() - 0.5) * 0.5,
          y: y + (Math.random() - 0.5) * 0.5,
          z: 0.6,
          vx: (Math.random() - 0.3) * dir * 3,
          vy: 1.5 + Math.random() * 3,
          drag: 0.93,
          life: 0.3 + Math.random() * 0.3,
          size: 0.13 + Math.random() * 0.2,
          rot: (Math.random() - 0.5) * 0.6,
        });
    else if (el === 'frost') {
      this.splinters(x, y, Math.round(5 + power * 14), dir, 3 + power * 5);
      this.breathe(x, y, 2 + power * 4, dir);
    } else if (el === 'hum') {
      if (power > 0.25) this.toll(x, y, 0.5 + power * 1.1, 2 + Math.round(power));
      this.bubbles(x, y, Math.round(2 + power * 7), 0.35, 1.2);
    } else if (el === 'root') {
      this.leaves(x, y, Math.round(3 + power * 11), 3 + power * 4);
      this.spray(x, y, Math.round(4 + power * 8), p.core, 6, 2, 0.3);
    } else if (el === 'sun') {
      this.dawn(x, y, 0.6 + power * 0.9, 0.26 + power * 0.1);
      this.glints(x, y, Math.round(5 + power * 12), 3 + power * 4);
    } else if (el === 'thread') {
      if (power > 0.25) this.stitch(x, y, 0.35 + power * 0.5, 0.28 + power * 0.12);
      this.fluff(x, y, Math.round(4 + power * 12), 3 + power * 4);
    } else if (el === 'hush') {
      this.down(x, y, Math.round(1 + power * 6), 2 + power * 3);
      this.sand(x, y, Math.round(4 + power * 10), 0.9);
    } else if (el === 'forge') {
      this.sparks(x, y, Math.round(8 + power * 20), 4 + power * 5, dir);
      if (power > 0.5) this.spark8(x, y, 0.3 + power * 0.4, 0.2);
    } else
      for (let i = 0; i < 2 + power * 4; i++)
        this.bolt(
          new THREE.Vector3(x, y, 0.7),
          new THREE.Vector3(x + (Math.random() - 0.5) * 2.6, y + (Math.random() - 0.5) * 2.4, 0.7),
          0.011,
          i % 2 ? p.mid : p.core,
          0.16,
        );
  }
  aura(x: number, y: number, h: number, el: Element, strong: boolean) {
    const p = PALETTE[el];
    if (el === 'frost') {
      // Cold does not blaze: mist sinks along the body and flakes turn in it.
      for (let i = 0; i < (strong ? 3 : 1); i++) {
        const a = Math.random() * 6.28,
          r = 0.6 + Math.random() * 0.5;
        if (Math.random() < 0.3)
          this.puff.add(new THREE.Color('#a9d4ee'), {
            x: x + Math.cos(a) * r,
            y: y + h * (0.3 + Math.random() * 0.6),
            z: Math.sin(a) * 0.6 - 0.3,
            vx: -Math.sin(a) * 0.8,
            vy: -0.5 - Math.random() * 0.5,
            drag: 0.97,
            life: 0.6 + Math.random() * 0.4,
            size: 0.12 + Math.random() * 0.12,
          });
        this.streak.add(hot(i % 2 ? p.mid : p.core, 1.4), {
          x: x + Math.cos(a) * r,
          y: y + Math.random() * h,
          z: Math.sin(a) * 0.6,
          vx: -Math.sin(a) * 2.2,
          vy: 0.5 + Math.random() * 1.2,
          drag: 0.98,
          life: 0.5 + Math.random() * 0.4,
          size: 0.014 + Math.random() * 0.022,
          long: 0.12,
        });
      }
      return;
    }
    if (el === 'hum') {
      // Sound is seen on water: beads rise, and now and then a ring goes out around her feet.
      this.bubbles(x, y + Math.random() * h * 0.7, strong ? 2 : Math.random() < 0.5 ? 1 : 0, 0.7, 1.1);
      if (Math.random() < (strong ? 0.12 : 0.03)) this.toll(x, y + 0.05, 1.5, 2, y < 0.1);
      return;
    }
    if (el === 'root') {
      // A wood does not burn: the dark thickens around him, and leaves go up in it.
      this.murk(x, strong ? 2 : 1, 0.7);
      if (Math.random() < (strong ? 0.8 : 0.3)) this.leaves(x + (Math.random() - 0.5) * 0.9, y + Math.random() * h * 0.5, 1, 2.4);
      return;
    }
    if (el === 'sun') return this.warmth(x, y, h, strong);
    if (el === 'thread') return this.spun(x, y, h, strong);
    if (el === 'hush') return this.lulled(x, y, h, strong);
    if (el === 'forge') this.embers(x, y + h * 0.4, strong ? 3 : 1);
    for (let i = 0; i < (strong ? 4 : 1); i++) {
      const s = (Math.random() - 0.5) * 1.3;
      this.flame.add(hot(Math.random() < 0.5 ? p.mid : p.deep, 1.15), {
        x: x + s,
        y: y + Math.random() * h * 0.6,
        z: -0.65 - Math.random() * 0.3,
        vx: -s * 0.8,
        vy: 2.4 + Math.random() * 2.5,
        drag: 0.98,
        life: 0.32 + Math.random() * 0.25,
        size: 0.15 + Math.random() * (strong ? 0.34 : 0.2),
        rot: (Math.random() - 0.5) * 0.3,
      });
    }
    if ((el === 'storm' || el === 'thunder') && Math.random() < (strong ? 0.6 : 0.14)) {
      const a = new THREE.Vector3(x + (Math.random() - 0.5), y + Math.random() * h, 0.55);
      this.bolt(a, a.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 1.1, 0)), 0.009, p.core, 0.1, 1);
    }
  }
  trail(x: number, y: number, el: Element) {
    const p = PALETTE[el];
    if (el === 'ember' || el === 'forge')
      this.flame.add(hot(Math.random() < 0.5 ? p.deep : p.mid, 1.15), {
        x,
        y: y + (Math.random() - 0.5) * 0.4,
        z: -0.1,
        vx: 0,
        vy: 1 + Math.random(),
        drag: 0.96,
        life: 0.35,
        size: 0.16 + Math.random() * 0.16,
        rot: (Math.random() - 0.5) * 0.5,
      });
    else if (el === 'hush') this.sand(x, y, 1, 0.5);
    else
      this.streak.add(hot(p.mid, 1.3), {
        x,
        y: y + (Math.random() - 0.5) * 0.5,
        z: 0.1,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        life: 0.22,
        size: 0.04,
        long: 0.3,
      });
  }
  /** Someone stood in the melt. */
  scorch(x: number, y: number, held: boolean) {
    if (held) {
      this.block(x, y);
      this.pillar(x, 8, 0.4);
      return;
    }
    this.impact(x, y, 'ember', 1, 0);
    this.pillar(x, 22, 0.7);
    this.spray(x, 0.3, 20, '#ffb04a', 7, 6, 0.7);
    this.scar(x, 0.1, 1.5, 0.5, '#ff7a2a', 1);
  }
  /** Someone's feet closed the circuit: threads of light climb the body. */
  jolt(x: number, y: number, held: boolean) {
    if (held) {
      this.block(x, y);
      this.crawl(x, 0.9, 0.03, 1);
      return;
    }
    this.impact(x, y + 0.3, 'storm', 0.55, 0);
    for (let i = 0; i < 6; i++) {
      const s = (i / 5 - 0.5) * 1.1;
      this.bolt(
        new THREE.Vector3(x + s, 0.05, 0.5),
        new THREE.Vector3(x + s * 0.5 + (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 1.3, 0.55),
        0.034,
        i % 2 ? '#4dffe0' : '#b890ff',
        0.22,
        2,
      );
    }
  }
  // ---- stone fangs that burst from the floor ----
  protected fangs: { x: number; z: number; tall: number; lean: number; turn: number; t: number; hold: number }[] = [];
  protected fang = this.stone();
  protected fo = new THREE.Object3D();
  protected nextFang = 0;
  protected stone() {
    // A crooked, faceted tooth, still glowing where it left the ground.
    const g = new THREE.ConeGeometry(0.21, 1, 6, 5),
      p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.5,
        a = Math.atan2(p.getZ(i), p.getX(i)),
        k = 1 + 0.22 * Math.sin(a * 3 + y * 7) + 0.12 * Math.sin(a * 5 - y * 11);
      p.setXYZ(i, p.getX(i) * k + y * y * 0.16, y, p.getZ(i) * k);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    const m = new THREE.MeshStandardNodeMaterial({ color: '#4a3c46', roughness: 0.82 }),
      q: N = positionLocal,
      crack: N = smoothstep(0.1, 0.0, mx_noise_float(q.mul(vec3(9, 5, 9))).abs());
    m.emissiveNode = mix(vec3(2.6, 0.5, 0.06), vec3(1.2, 0.12, 0.01), smoothstep(0, 0.5, q.y)).mul(
      smoothstep(0.55, 0, q.y)
        .mul(0.6)
        .add(crack.mul(smoothstep(1, 0.1, q.y))),
    );
    const mesh = new THREE.InstancedMesh(flat, m, 16);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    this.group.add(mesh);
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < 16; i++) mesh.setMatrixAt(i, o.matrix);
    return mesh;
  }
  spike(x: number, dir: number, tall: number, wait: number, hold = 0.55) {
    this.fangs[this.nextFang] = {
      x,
      z: (Math.random() - 0.5) * 0.3,
      tall: tall * (0.9 + Math.random() * 0.2),
      lean: -dir * (0.2 + Math.random() * 0.16),
      turn: dir > 0 ? Math.random() * 0.5 : Math.PI + Math.random() * 0.5,
      t: -wait,
      hold,
    };
    this.nextFang = (this.nextFang + 1) % 16;
  }
  protected growFangs(dt: number) {
    if (!this.fangs.some(Boolean)) return;
    this.fangs.forEach((f, i) => {
      if (!f) return;
      const was = f.t;
      f.t += dt;
      if (was <= 0 && f.t > 0) {
        this.pillar(f.x, 3, 0.42);
        this.debris(f.x, 5);
        this.scar(f.x, 0.1, 0.6, 0.3, '#ff8a2a', 0.8);
        this.dust(f.x, 4, 0.8);
      }
      const up = Math.max(0, Math.min(1, f.t / 0.07)),
        gone = Math.max(0, (f.t - f.hold) / 0.22),
        h = f.tall * (up * (1 + 0.16 * Math.sin(Math.min(1, f.t / 0.16) * Math.PI))) * Math.max(0, 1 - gone);
      if (gone > 0 && f.t - dt <= f.hold) this.debris(f.x, 5);
      this.fo.position.set(f.x, -0.04, f.z);
      this.fo.rotation.set(0, f.turn, f.lean, 'ZYX');
      this.fo.scale.set(h > 0 ? f.tall : 0, h, h > 0 ? f.tall : 0);
      this.fo.updateMatrix();
      this.fang.setMatrixAt(i, this.fo.matrix);
      if (gone >= 1) delete this.fangs[i];
    });
    this.fang.instanceMatrix.needsUpdate = true;
  }
  /** Kordrak's foot comes down: the floor sinks under it and a row of fangs runs at the opponent. */
  stomp(x: number, dir: number) {
    const p = PALETTE.ember;
    this.shock(x, 0.05, p.mid, 2.6, 0.4, true);
    this.shock(x, 0.06, p.core, 1.3, 0.25, true);
    this.dust(x, 18, 1.9);
    this.debris(x, 10);
    this.spray(x, 0.1, 16, p.mid, 7, 3, 0.45);
    for (let i = 0; i < 5; i++)
      this.scar(x, 0.1, 0.8 + Math.random() * 0.5, 0.06, i % 2 ? p.mid : p.deep, 0.9, i * 0.63 + Math.random() * 0.3);
    [0.5, 0.95, 1.42, 1.9].forEach((d, i) => this.spike(x + dir * d, dir, 0.8 + i * 0.2, i * 0.024));
  }
  /** Stone dust and sparks under a tail that rakes the floor. */
  scrape(tip: THREE.Vector3, dir: number, el: Element = 'ember') {
    const p = PALETTE[el];
    this.puff.add(new THREE.Color('#8d7a80'), {
      x: tip.x,
      y: 0.12,
      z: tip.z + 0.1,
      vx: dir * (Math.random() - 0.3) * 3,
      vy: 0.5 + Math.random(),
      drag: 0.9,
      life: 0.35 + Math.random() * 0.25,
      size: 0.16 + Math.random() * 0.16,
    });
    for (let i = 0; i < 4; i++)
      this.streak.add(hot(i % 2 ? p.mid : p.core, 1.5), {
        x: tip.x,
        y: 0.06,
        z: tip.z,
        vx: (Math.random() - 0.3) * dir * 8,
        vy: 1 + Math.random() * 3.5,
        g: 10,
        life: 0.25 + Math.random() * 0.25,
        size: 0.025 + Math.random() * 0.03,
        long: 0.4,
      });
  }
  /** A body lands like a meteor or like a bolt. */
  crater(x: number, el: Element) {
    const p = PALETTE[el],
      ember = el === 'ember' || el === 'forge';
    if (el === 'frost') {
      this.bloom(x, 0.75, 7, 0.3);
      this.shock(x, 0.05, p.mid, 2.4, 0.4, true);
      this.splinters(x, 0.3, 18, 0, 6);
      this.breathe(x, 0.2, 8, 0);
      for (let i = 0; i < 6; i++)
        this.scar(x, 0.06, 0.9 + Math.random() * 0.8, 0.05, i % 2 ? p.mid : p.core, 1.3, i * 0.52 + Math.random() * 0.3);
      return;
    }
    if (el === 'hum') {
      this.splash(x, 1);
      this.knock(x, 0.8);
      return;
    }
    this.shock(x, 0.05, p.mid, ember ? 3.2 : 2.3, 0.42, true);
    this.shock(x, 0.06, p.core, ember ? 1.7 : 1.2, 0.26, true);
    this.dust(x, ember ? 20 : 10, ember ? 2.1 : 1.4);
    this.debris(x, ember ? 16 : 5);
    this.spray(x, 0.1, ember ? 24 : 16, p.mid, 8, 3, 0.45);
    for (let i = 0; i < 5; i++)
      this.scar(x, 0.06, 0.8 + Math.random() * 0.7, 0.07, i % 2 ? p.mid : p.deep, 1.1, i * 0.63 + Math.random() * 0.3);
    if (ember) this.pillar(x, 10, 0.6);
    else
      for (const s of [-1, 1])
        this.bolt(new THREE.Vector3(x, 0.1, 0.5), new THREE.Vector3(x + s * (1 + Math.random()), 0.08, 0.5), 0.03, p.mid, 0.2, 3);
  }
  /** Lightning hangs on her heel all the way down. */
  heel(tip: THREE.Vector3, dir: number) {
    const p = PALETTE.storm,
      back = new THREE.Vector3(tip.x - dir * (1.5 + Math.random() * 0.5), tip.y + 1.6 + Math.random() * 0.5, 0.1),
      at = new THREE.Vector3(tip.x, tip.y, 0.45);
    this.bolt(back, at, 0.05, p.deep, 0.16, 2);
    this.bolt(back, at, 0.026, '#ffffff', 0.12, 1);
    this.spray(tip.x, tip.y, 3, p.mid, 4, 1, 0.25);
  }
  /** Storm finale: one cut. Lightning marks the whole way she went, and the air stays split for a moment. */
  cut(x: number, dir: number, n: number, y: number) {
    const p = PALETTE.storm,
      v = (dx: number, dy: number) => new THREE.Vector3(x + dx * dir, y + dy, 0.55),
      slope = n % 2 ? 0.5 : -0.45;
    this.bolt(v(-2, -slope), v(2, slope), 0.05, p.deep, 0.26, 3);
    this.bolt(v(-1.9, -slope), v(1.9, slope), 0.034, p.mid, 0.22, 3);
    this.bolt(v(-1.7, -slope), v(1.7, slope), 0.02, '#ffffff', 0.18, 1);
    this.temp(
      this.slash,
      hot(p.mid, 1.4),
      x,
      y,
      0.62,
      0.24,
      (o, k) => {
        o.scale.set(2.1 * dir * (0.8 + k * 0.35), 1.15 * (1 - k * 0.8), 1);
        o.rotation.z = slope * 0.8 * dir;
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 0.8;
      },
      'slash',
    );
    this.scar(x, 0.1, 2.3, 0.1, p.mid, 0.7);
    this.dust(x - dir * 1.7, 5, 0.8);
  }
  /** The sky strikes her, and she keeps it. */
  charge(x: number, y: number, big = false) {
    const p = PALETTE.storm,
      at = new THREE.Vector3(x, y, 0.2);
    for (const s of big ? [-1, -0.4, 0.3, 1] : [Math.random() * 2 - 1]) {
      const top = new THREE.Vector3(x + s * 3.4, y + 5.5, 0.1);
      this.bolt(top, at, big ? 0.07 : 0.036, p.deep, 0.22, 3);
      this.bolt(top, at, big ? 0.045 : 0.022, s > 0 ? p.mid : '#ffffff', 0.18, 3);
    }
    this.shock(x, y, p.mid, big ? 2.6 : 1.1, big ? 0.42 : 0.24);
    this.spray(x, y, big ? 26 : 6, p.mid, big ? 9 : 5, 0, 0.35);
    if (big)
      this.temp(
        this.disc,
        hot(p.mid, 1.7),
        x,
        y,
        -0.5,
        0.5,
        (o, k) => {
          o.scale.setScalar(2 + k * 1.6);
          ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - k) ** 1.4;
        },
        'flare',
      );
  }
  /** Trail of the fall: a rope of lightning from the clouds to her claws. */
  fall(x: number, y: number) {
    const p = PALETTE.storm,
      top = new THREE.Vector3(x - 0.3, y + 5, 0.1),
      at = new THREE.Vector3(x, y, 0.3);
    this.bolt(top, at, 0.09, p.deep, 0.2, 2);
    this.bolt(top, at, 0.06, p.mid, 0.18, 2);
    this.bolt(top, at, 0.035, '#ffffff', 0.16, 1);
    this.spray(x, y, 5, p.mid, 5, 4, 0.3);
  }
  /** The last blow of either finale: the floor opens, light and stone go up together. */
  crash(x: number, el: Element) {
    const p = PALETTE[el],
      storm = el === 'storm' || el === 'thunder';
    this.temp(
      this.disc,
      hot(p.mid, 2),
      x,
      0.9,
      0.7,
      0.42,
      (o, k) => {
        o.scale.setScalar(1.5 + k * 2.2);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.85 * (1 - k) ** 2;
      },
      'flare',
    );
    this.temp(
      this.disc,
      hot(p.deep, 1.2),
      x,
      0.8,
      -0.9,
      0.7,
      (o, k) => {
        o.scale.setScalar(3.6 + k * 1.4);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.42 * (1 - k) ** 2;
      },
      'disc',
    );
    this.shock(x, 0.05, p.mid, 6.5, 0.7, true);
    this.shock(x, 0.06, p.core, 4, 0.45, true);
    this.shock(x, 1, p.mid, 3.4, 0.4);
    for (let i = 0; i < 7; i++)
      this.scar(x, 0, 1.5 + Math.random() * 1.6, 0.09, i % 2 ? p.mid : p.deep, 1.7 + Math.random() * 0.8, i * 0.45 + Math.random() * 0.3);
    this.debris(x, 34);
    this.dust(x, 26, 2.6);
    this.spray(x, 0.2, 70, p.mid, 13, 5, 0.7);
    if (storm)
      for (let i = 0; i < 9; i++) {
        const a = -0.25 + (i / 8) * 3.64,
          r = 2.4 + Math.random() * 2;
        this.bolt(
          new THREE.Vector3(x, 0.15, 0.5),
          new THREE.Vector3(x + Math.cos(a) * r, Math.max(0.06, Math.sin(a) * r * 0.8), 0.5),
          0.035,
          i % 2 ? p.mid : '#ffffff',
          0.3,
          2,
        );
      }
    else if (el === 'frost') {
      this.bloom(x, 2.1, 16, 0.8);
      this.splinters(x, 1, 60, 0, 11);
      this.breathe(x, 0.6, 22, 0);
    } else if (el === 'hum') {
      this.splash(x, 2.4);
      this.bell(x, 1.2, 1.5);
    } else this.pillar(x, 60, 1);
  }
  /** The fissure runs from his fists to the opponent. */
  fissure(x: number, dir: number, first: boolean) {
    const p = PALETTE.ember;
    if (first) {
      this.debris(x, 12);
      this.dust(x, 14, 1.8);
      this.shock(x, 0.05, p.mid, 2.6, 0.4, true);
      this.spray(x, 0.1, 20, p.mid, 8, 3);
    }
    this.scar(x, 0.05 + (Math.random() - 0.5) * 0.16, 0.34, 0.1, '#ff8a2a', 1.6, (Math.random() - 0.5) * 0.7);
    this.pillar(x, 7, 0.5);
    if (Math.random() < 0.6) this.debris(x + dir * 0.1, 3);
  }
}
