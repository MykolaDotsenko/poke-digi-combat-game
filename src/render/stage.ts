import * as THREE from 'three/webgpu';
import { color, float, mix, mx_noise_float, positionLocal, sin, smoothstep, step, uniform, uv, vec3, atan, length, floor, fract, hash } from 'three/tsl';
import { toon } from './rig';

/** Floating observatory above a sea of clouds, at golden hour. */
export class Stage {
  readonly group = new THREE.Group();
  readonly time = uniform(0);
  /** 0..1: world dims and speed lines appear during cinematics. */
  readonly drama = uniform(0);
  readonly dramaColor = uniform(new THREE.Color('#4dffc3'));
  private floaters: { o: THREE.Object3D; y: number; p: number }[] = [];
  private banners: THREE.Mesh[] = [];
  private lines: THREE.Mesh;

  constructor() {
    const g = this.group, t = this.time;
    // sky: hard-edged painted clouds over a graded sunset
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 64), new THREE.MeshBasicNodeMaterial({ depthWrite: false }));
    sky.position.set(0, 12, -60);
    const u = uv(), n = mx_noise_float(vec3(u.x.mul(10).add(t.mul(.012)), u.y.mul(17), 1)).add(mx_noise_float(vec3(u.x.mul(26).add(t.mul(.02)), u.y.mul(40), 4)).mul(.38));
    let c = mix(color('#ffcf8a'), color('#f58a72'), smoothstep(.36, .52, u.y));
    c = mix(c, color('#7a63b8'), smoothstep(.5, .72, u.y)); c = mix(c, color('#2f3f86'), smoothstep(.7, .98, u.y));
    const sun = length(vec3(u.x.sub(.6).mul(2.34), u.y.sub(.475), 0));
    c = mix(c, color('#ffe9b8'), step(sun, float(.115)).mul(.75)); c = mix(c, color('#fff8e2'), step(sun, float(.085)));
    c = mix(c, color('#ffb79a'), step(float(.1), n).mul(smoothstep(.42, .56, u.y)).mul(.75));
    c = mix(c, color('#ffe6cf'), step(float(.24), n).mul(smoothstep(.42, .56, u.y)));
    sky.material.colorNode = c; g.add(sky);

    // layered cloud sea
    const sea = (z: number, y: number, col: string, seed: number, amp: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 14, 1, 1), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }));
      const x = uv().x.mul(46).add(t.mul(.05 + seed * .02)).add(seed * 9);
      const bump = sin(x).abs().mul(.5).add(sin(x.mul(2.3).add(1)).abs().mul(.3)).mul(amp).add(.62);
      m.material.colorNode = mix(color(col), color('#fff3df'), smoothstep(bump.sub(.07), bump.sub(.065), uv().y));
      m.material.opacityNode = step(uv().y, bump); m.position.set(0, y, z); g.add(m);
    };
    const peak = (x: number, z: number, h: number, w: number, dark: string, lit: string) => {
      const s = new THREE.Shape([[-w, 0], [-w * .34, h * .55], [-w * .2, h * .5], [0, h], [w * .3, h * .52], [w * .46, h * .58], [w, 0]].map(([a, b]) => new THREE.Vector2(a, b)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicNodeMaterial({ color: dark })); m.position.set(x, -4, z); g.add(m);
      const s2 = new THREE.Shape([[0, h], [w * .3, h * .52], [w * .46, h * .58], [w, 0], [w * .3, 0], [w * .12, h * .4]].map(([a, b]) => new THREE.Vector2(a, b)));
      const l = new THREE.Mesh(new THREE.ShapeGeometry(s2), new THREE.MeshBasicNodeMaterial({ color: lit })); l.position.set(x, -4, z + .05); g.add(l);
    };
    peak(-24, -52, 19, 9, '#8a6fb4', '#c98fb0'); peak(-9, -53, 13, 8, '#9678b8', '#d297ae'); peak(27, -52, 22, 10, '#8a6fb4', '#c98fb0');
    sea(-48, -2.6, '#e59a9a', 0, .3); peak(-34, -44, 15, 8, '#5f549c', '#a5759f'); peak(36, -44, 13, 9, '#5f549c', '#a5759f');
    sea(-40, -3.6, '#f0b19c', 1, .32); sea(-28, -5, '#f7c9a8', 2, .34);

    // drifting islands with trees
    const isle = (x: number, y: number, z: number, s: number) => {
      const o = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.25, .35, 9), toon('#7fb56b')), rock = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.1, 7), toon('#7d5f8f'));
      rock.rotation.x = Math.PI; rock.position.y = -1.2; o.add(top, rock);
      for (const [a, b, h] of [[-.5, .2, 1], [.45, -.1, 1.35], [.05, .5, .8]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, h, 6), toon('#6b4a3a')); tr.position.set(a, h / 2, b);
        const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), toon('#e8745f')); lf.position.set(a, h + .2, b); lf.scale.y = .8; o.add(tr, lf);
      }
      o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); this.floaters.push({ o, y, p: x });
    };
    isle(-13, 4.6, -20, 1.5); isle(14.5, 6.2, -24, 1.9); isle(6, 8.4, -34, 1.5); isle(-5, 7.6, -36, 1.2);

    // arena disc with an inlaid star map
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 8.4, .7, 72), toon('#d9c3b2'));
    const p = positionLocal.xz, r = length(p), a = atan(p.y, p.x).div(Math.PI * 2).add(.5);
    const ringOf = (x: number, w: number) => step(r.sub(x).abs(), float(w));
    const cell = hash(floor(a.mul(24)).add(floor(r.mul(.75)).mul(37)));
    let d = mix(color('#cbb0a8'), color('#dcc4b4'), step(float(.5), cell));
    d = mix(d, color('#a98a94'), step(fract(a.mul(24)).sub(.5).abs(), float(.485)).oneMinus().mul(step(float(3.4), r)));
    d = mix(d, color('#6d5a8a'), ringOf(3.4, .06).add(ringOf(6.6, .05)).clamp(0, 1)); d = mix(d, color('#e9b45c'), ringOf(3.1, .1).add(ringOf(8.5, .12)).clamp(0, 1));
    d = mix(d, color('#e9b45c'), step(r, atan(p.y, p.x).mul(4).cos().mul(.8).add(1.6)).mul(step(float(.5), r)));
    d = mix(d, color('#4c4478'), step(r, float(.5)));
    (deck.material as THREE.MeshToonNodeMaterial).colorNode = d; deck.position.y = -.35; deck.receiveShadow = true; g.add(deck);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(9.15, .12, 8, 90), toon('#b98645')); rim.rotation.x = Math.PI / 2; g.add(rim);
    const under = new THREE.Mesh(new THREE.ConeGeometry(8.4, 6, 11), toon('#6b5688')); under.rotation.x = Math.PI; under.position.y = -3.7; g.add(under);

    // columns, broken arcs and banners at the back
    for (const [x, h, broken] of [[-7.4, 4.6, 0], [-4.3, 2.3, 1], [4.5, 5.2, 0], [7.5, 3.1, 1]] as const) {
      const z = -Math.sqrt(Math.max(0, 74 - x * x)) + .4, o = new THREE.Group();
      const add = (geo: THREE.BufferGeometry, col: string, y: number) => { const m = new THREE.Mesh(geo, toon(col)); m.position.y = y; m.castShadow = true; o.add(m); return m; };
      add(new THREE.CylinderGeometry(.62, .7, .35, 10), '#b98645', .17); add(new THREE.CylinderGeometry(.42, .48, h, 10), '#e4cfc0', h / 2 + .3);
      if (!broken) {
        add(new THREE.CylinderGeometry(.68, .46, .4, 10), '#b98645', h + .5);
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(.36), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color('#8ff5ff').multiplyScalar(1.5) })); lamp.position.y = h + 1.25; o.add(lamp); this.floaters.push({ o: lamp, y: h + 1.25, p: x * 3 });
        const bm = toon(x < 0 ? '#7a4fb0' : '#e0694a'); bm.side = THREE.DoubleSide;
        bm.positionNode = positionLocal.add(vec3(0, 0, sin(positionLocal.y.mul(2.6).add(t.mul(2.4))).mul(.13).mul(positionLocal.y.sub(1.2).abs())));
        const b = new THREE.Mesh(new THREE.PlaneGeometry(.95, 2.4, 1, 12), bm); b.position.set(0, h - 1, .6); o.add(b); this.banners.push(b);
      } else { const cap = add(new THREE.DodecahedronGeometry(.42), '#d3bcb0', h + .35); cap.rotation.set(.4, .3, .2); }
      o.position.set(x, 0, z); g.add(o);
    }

    // full-screen manga speed lines for cinematics (kept behind the fighters)
    const lm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const q = uv().sub(.5), ang = atan(q.y.mul(.56), q.x).mul(28), rad = length(vec3(q.x, q.y.mul(.56), 0));
    const ray = mx_noise_float(vec3(ang, floor(t.mul(16)).mul(3.1), 0)).add(rad.mul(1.1));
    const on = step(float(.44), ray);
    lm.colorNode = mix(color('#140c2c'), this.dramaColor, on.mul(.85)); lm.opacityNode = this.drama.mul(mix(float(.86), float(1), on));
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), lm); this.lines.position.set(0, 3, -7.5); this.lines.visible = false; this.lines.renderOrder = 2; g.add(this.lines);
  }

  update(time: number, camX: number) {
    this.time.value = time;
    for (const { o, y, p } of this.floaters) { o.position.y = y + Math.sin(time * .7 + p) * .16; o.rotation.y = time * .1 + p; }
    this.lines.visible = this.drama.value > .02; this.lines.position.x = camX;
  }
}
