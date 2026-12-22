import * as THREE from 'three/webgpu';
import { atan, color, exp, float, floor, fract, length, mix, mx_fractal_noise_float, mx_noise_float, mx_worley_noise_float, positionGeometry, positionLocal, sin, smoothstep, step, uniform, uv, vec3 } from 'three/tsl';
import { stone, bump } from './skin';

type N = any;
/** Lamp positions; the view hangs flames on them. */
export const FIRES: [number, number, number][] = [[-5.6, 1.75, -3.6], [5.6, 1.75, -3.6]];

/** A ruined ring under a storm, with the sky torn open behind it. */
export class Stage {
  readonly group = new THREE.Group();
  readonly time = uniform(0);
  /** 0..1: the world darkens and speed lines appear during cinematics. */
  readonly drama = uniform(0);
  readonly dramaColor = uniform(new THREE.Color('#4dffc3'));
  /** Brightness of distant lightning. */
  readonly storm = uniform(0);
  private lines: THREE.Mesh; private shards: THREE.InstancedMesh; private seeds: number[][] = [];
  private lamps: THREE.PointLight[] = []; private next = 3; private o = new THREE.Object3D();

  constructor() {
    const g = this.group, t: N = this.time;
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 64), new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false }));
    sky.position.set(0, 12, -60);
    {
      const u: N = uv(), x: N = u.x.mul(2.34), wide: N = vec3(x.mul(2.2).add(t.mul(.012)), u.y.mul(5), t.mul(.02));
      const cl: N = mx_fractal_noise_float(wide, 4).mul(.5).add(.5), lit: N = mx_fractal_noise_float(wide.add(vec3(.05, .16, 0)), 3).mul(.5).add(.5);
      let c: N = mix(color('#ff8a3c'), color('#8a3350'), smoothstep(.34, .47, u.y)); c = mix(c, color('#2a1f4d'), smoothstep(.44, .62, u.y)); c = mix(c, color('#0b0d22'), smoothstep(.6, .95, u.y));
      const edge: N = cl.sub(lit).mul(3.4).clamp(0, 1);
      const cloud: N = mix(color('#0f0c1f'), mix(color('#ff9a58'), color('#7c5aa8'), smoothstep(.42, .66, u.y)), edge.mul(.85));
      c = mix(c, cloud, smoothstep(.42, .62, cl).mul(smoothstep(.36, .5, u.y)).mul(.94));
      // the rift: a jagged tear that lights the clouds around it
      const off: N = mx_noise_float(vec3(u.y.mul(9), 2, t.mul(.12))).mul(.045).add(mx_noise_float(vec3(u.y.mul(38), 7, 0)).mul(.014));
      const d: N = x.sub(1.33).sub(off).abs(), span: N = smoothstep(.36, .5, u.y).mul(smoothstep(.86, .66, u.y));
      c = c.add(color('#6a4dff').mul(exp(d.mul(-9))).mul(span).mul(.62)).add(color('#3fe8d0').mul(exp(d.mul(-34))).mul(span).mul(1.1)).add(color('#f2fffb').mul(step(d, span.mul(.012))).mul(2.4));
      c = c.add(color('#a9b8ff').mul(this.storm).mul(smoothstep(.4, .7, lit)).mul(.75));
      sky.material.colorNode = c;
    }
    g.add(sky);

    // ridge lines fading into haze
    const ridge = (z: number, y: number, h: number, f: number, seed: number, dark: string, haze: string) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(120, h), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }));
      const u: N = uv(), n: N = mx_fractal_noise_float(vec3(u.x.mul(f), seed, 0), 5), top: N = n.mul(.42).add(.56);
      const rock: N = mx_fractal_noise_float(vec3(u.x.mul(f * 4), u.y.mul(7), seed), 3).mul(.5).add(.5);
      m.material.colorNode = mix(color(haze), color(dark).mul(rock.mul(.9).add(.55)), smoothstep(.05, .62, u.y)); m.material.opacityNode = smoothstep(top, top.sub(.012), u.y);
      m.position.set(0, y, z); g.add(m);
    };
    ridge(-52, 1, 22, 9, 1, '#3a2850', '#c8634a'); ridge(-44, -1.4, 17, 11, 5, '#241a38', '#8a4550'); ridge(-34, -3.2, 12, 13, 9, '#130f22', '#54304a');
    for (const [z, y, s] of [[-30, -1.6, 1], [-16, -2.2, 2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 9), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false })), u: N = uv();
      const n: N = mx_fractal_noise_float(vec3(u.x.mul(14).add(t.mul(.06 * s)), u.y.mul(2.6), t.mul(.05).add(s)), 3).mul(.5).add(.5);
      m.material.colorNode = mix(color('#3c2a4e'), color('#d8765a'), n.mul(u.y)); m.material.opacityNode = smoothstep(.3, .75, n).mul(smoothstep(0, .4, u.y)).mul(smoothstep(1, .55, u.y)).mul(.75);
      m.position.set(0, y, z); g.add(m);
    }

    // fragments of the other side drifting out of the rift
    const sm = new THREE.MeshStandardNodeMaterial({ color: '#6b5a80', roughness: .8, flatShading: true }); { const c: N = mx_noise_float(positionGeometry.mul(2.2)).abs(); sm.emissiveNode = color('#3fe8d0').mul(smoothstep(.05, .02, c)).mul(1.3); }
    const shard = new THREE.IcosahedronGeometry(.62, 1), rp = shard.attributes.position;
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = .78 + .2 * Math.sin(x * 7 + z * 5) + .16 * Math.sin(y * 9 - x * 4); rp.setXYZ(i, x * k, y * k * 1.25, z * k * .8); }
    shard.computeVertexNormals();
    this.shards = new THREE.InstancedMesh(shard, sm, 70); this.shards.frustumCulled = false; g.add(this.shards);
    for (let i = 0; i < 70; i++) { const r = (k: number) => ((Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1 + 1) % 1; this.seeds.push([r(1), r(2), r(3), r(4), r(5)]); }

    // ring floor: worn slabs, cracks that glow, bronze inlays
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 8.7, .8, 96, 1), stone('#6f6270', 1, (_p, m) => {
      const p: N = positionGeometry, r: N = length(p.xz), a: N = atan(p.z, p.x).div(Math.PI * 2).add(.5), row: N = floor(r.div(1.45)), k: N = row.mul(6).add(4);
      const cell: N = a.mul(k).add(row.mul(.37)), seamA: N = fract(cell).sub(.5).abs().sub(.5).abs().div(k).mul(r).mul(6.28), seamR: N = fract(r.div(1.45)).sub(.5).abs().sub(.5).abs().mul(1.45);
      const seam: N = smoothstep(.015, .05, seamA.min(seamR)), id: N = fract(sin(floor(cell).mul(12.9).add(row.mul(78.2))).mul(43758.5));
      const n: N = mx_fractal_noise_float(vec3(p.x.mul(1.3), p.z.mul(1.3), 2), 4).mul(.5).add(.5), fine: N = mx_noise_float(vec3(p.x.mul(15), p.z.mul(15), 1)).mul(.5).add(.5);
      const wo: N = mx_worley_noise_float(vec3(p.x.mul(.8), p.z.mul(.8), 3).add(mx_noise_float(vec3(p.x.mul(2.6), p.z.mul(2.6), 9)).mul(.3)));
      const crack: N = smoothstep(.62, .7, wo).mul(smoothstep(.45, .62, n)), ringed: N = smoothstep(.09, .07, r.sub(3.35).abs()).add(smoothstep(.12, .1, r.sub(8.55).abs())).clamp(0, 1);
      m.normalNode = bump(seam.mul(.8).add(n.mul(.7)).add(fine.mul(.14)).sub(crack.mul(.6)), .06);
      const base: N = color('#5d5262').mul(mix(.45, 1.35, n)).mul(id.mul(.4).add(.78)).mul(seam.mul(.75).add(.25)).mul(fine.mul(.3).add(.85));
      m.colorNode = mix(mix(base, color('#a56a34'), ringed), color('#120d14'), crack);
      m.metalnessNode = ringed.mul(.9); m.roughnessNode = mix(mix(.88, .36, smoothstep(.52, .75, n)), float(.34), ringed); // damp patches catch the light
      m.envMapIntensity = .22;
      m.emissiveNode = color('#ff5a1e').mul(crack).mul(sin(t.mul(1.7).add(p.x)).mul(.3).add(.9)).mul(1.1);
    }));
    deck.position.y = -.4; deck.receiveShadow = true; g.add(deck);
    const under = new THREE.Mesh(new THREE.ConeGeometry(8.8, 7, 24, 6), stone('#3a3044', .6)); under.rotation.x = Math.PI; under.position.y = -4.3; g.add(under);

    // broken pillars and hanging war cloth
    const rock = stone('#7b6c78', 1.2), bronze = new THREE.MeshStandardNodeMaterial({ color: '#8a5a2c', metalness: .9, roughness: .42 });
    const add = (o: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, y: number, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.rotation.set(rx, 0, rz); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
    for (const [x, h, whole] of [[-7.7, 5.4, 1], [-3.4, 2.1, 0], [3.2, 2.9, 0], [7.6, 6, 1]] as const) {
      const o = new THREE.Group(); o.position.set(x, 0, -Math.sqrt(76 - x * x) + .6);
      add(o, new THREE.CylinderGeometry(.68, .8, .45, 8), rock, .22); 
      const shaft = new THREE.CylinderGeometry(.44, .54, h, 14, 14), pos = shaft.attributes.position;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), k = 1 + Math.sin(y * 7 + i * 2.1) * .03, cut = !whole && y > h * .32 ? Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * 2 + 1) * .34 * ((y - h * .32) / (h * .18)) : 0; pos.setXYZ(i, pos.getX(i) * k, y + cut, pos.getZ(i) * k); }
      shaft.computeVertexNormals(); add(o, shaft, rock, h / 2 + .4);
      if (whole) {
        add(o, new THREE.CylinderGeometry(.76, .5, .5, 8), rock, h + .6); add(o, new THREE.TorusGeometry(.52, .06, 8, 24), bronze, h * .72, Math.PI / 2);
        const cm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .95 }), p: N = positionLocal, u: N = uv();
        cm.positionNode = p.add(vec3(sin(p.y.mul(2).add(t.mul(1.9))).mul(.07), 0, sin(p.y.mul(2.4).add(p.x.mul(3)).add(t.mul(2.7))).mul(.17)).mul(float(1).sub(u.y)));
        cm.colorNode = color(x < 0 ? '#5a2f8f' : '#a2301f').mul(mx_fractal_noise_float(vec3(u.x.mul(6), u.y.mul(14), 0), 3).mul(.5).add(.85)).mul(mix(1, .35, smoothstep(.4, .02, u.y)));
        cm.maskNode = u.y.greaterThan(mx_noise_float(vec3(u.x.mul(9), x, 0)).mul(.13).add(.12));
        const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3, 8, 18), cm); cl.position.set(0, h * .72 - 1.45, .62); cl.castShadow = true; o.add(cl);
      }
      for (let i = 0; i < 5; i++) { const b = add(o, new THREE.DodecahedronGeometry(.14 + (i % 3) * .1), rock, .1, i, i * 2); b.position.x = Math.cos(i * 1.7 + x) * (1 + i * .13); b.position.z = Math.sin(i * 1.7 + x) * .7 + .5; }
      g.add(o);
    }
    for (const [x, y, z] of FIRES) {
      const o = new THREE.Group(); o.position.set(x, 0, z);
      add(o, new THREE.CylinderGeometry(.09, .16, y - .3, 8), bronze, (y - .3) / 2); add(o, new THREE.CylinderGeometry(.46, .2, .36, 12, 1), bronze, y - .16); add(o, new THREE.CylinderGeometry(.34, .42, .12, 10), bronze, .06);
      const l = new THREE.PointLight('#ff8a3c', 26, 11, 1.7); l.position.set(0, y + .55, .3); o.add(l); this.lamps.push(l); g.add(o);
    }

    const lm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const q: N = uv().sub(.5), ang: N = atan(q.y.mul(.56), q.x).mul(28), rad: N = length(vec3(q.x, q.y.mul(.56), 0));
    const on: N = smoothstep(.4, .52, mx_noise_float(vec3(ang, floor(t.mul(16)).mul(3.1), 0)).add(rad.mul(1.1)));
    lm.colorNode = mix(color('#05040c'), this.dramaColor, on.mul(.8)); lm.opacityNode = this.drama.mul(mix(float(.84), float(.95), on));
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), lm); this.lines.position.set(0, 3, -7.9); this.lines.visible = false; this.lines.renderOrder = 2; g.add(this.lines);
  }

  update(time: number, dt: number, camX: number) {
    this.time.value = time;
    this.next -= dt;
    if (this.next < 0) { this.storm.value = .5 + Math.random() * .5; this.next = Math.random() < .3 ? .14 : 4 + Math.random() * 7; }
    this.storm.value *= Math.exp(-dt * 6);
    this.lamps.forEach((l, i) => { l.intensity = 24 + Math.sin(time * 11 + i * 2) * 3.5 + Math.sin(time * 23.7 + i) * 3; });
    this.seeds.forEach(([a, b, c, d, e], i) => {
      const k = (e + time * (.012 + d * .02)) % 1, s = (.1 + c * c * .75) * Math.sin(k * Math.PI);
      this.o.position.set(-1 + (a - .3) * 16 * (.25 + k), -2 + b * 5 + k * 13, -31 + c * 13); this.o.rotation.set(time * .3 * a + i, time * .25 * b + i * 2, 0); this.o.scale.set(s, s * (d > .6 ? 2.4 : 1), s); this.o.updateMatrix(); this.shards.setMatrixAt(i, this.o.matrix);
    });
    this.shards.instanceMatrix.needsUpdate = true;
    this.lines.visible = this.drama.value > .02; this.lines.position.x = camX;
  }
}
