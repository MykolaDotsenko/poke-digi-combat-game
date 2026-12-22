import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { CHARS } from '../sim/chars';
import type { CharId, World } from '../sim/types';
import { moveOf, stageOf } from '../sim/world';
import { Fx, PALETTE } from './fx';
import { MM, Rig } from './rig';
import { Stage } from './stage';

export interface ViewOptions { shake: boolean; flash: boolean; /** share of the width covered by the menu */ covered: number }

export class View {
  readonly renderer: THREE.WebGPURenderer;
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 16 / 9, .1, 200);
  private stage = new Stage(); private fx = new Fx(); private rigs: Rig[] = [];
  private post!: THREE.RenderPipeline; private useBloom = true;
  private look = new THREE.Vector3(0, 1.6, 0); private pos = new THREE.Vector3(0, 2, 11);
  private shake = 0; private punch = 0; private drama = 0; private sun: THREE.DirectionalLight; private slow = 0; private ratio = 1;
  readonly ready: Promise<void>;

  constructor(private canvas: HTMLCanvasElement, private opt: ViewOptions) {
    // WebGL 2 is the tested path. Add ?webgpu to the address to try the WebGPU backend.
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: !new URLSearchParams(location.search).has('webgpu') });
    this.renderer.shadowMap.enabled = true;
    this.sun = new THREE.DirectionalLight('#fff0d8', 2.7); this.sun.position.set(-3.5, 9, 6.5); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.bias = -.0015; this.sun.shadow.normalBias = .03;
    Object.assign(this.sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -5, near: 1, far: 26 });
    this.scene.add(this.stage.group, this.fx.group, this.sun, new THREE.AmbientLight('#c3b2ff', 1.25));
    this.ready = this.renderer.init().then(() => {
      this.post = new THREE.RenderPipeline(this.renderer);
      const c = pass(this.scene, this.cam).getTextureNode();
      this.post.outputNode = c.add(bloom(c, .32, .35, 1));
      this.resize();
    });
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.ratio); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  async fighters(a: CharId, b: CharId) {
    for (const r of this.rigs) this.scene.remove(r.group);
    this.rigs = await Promise.all([Rig.create(a, false), Rig.create(b, a === b)]);
    for (const r of this.rigs) this.scene.add(r.group);
  }
  /** Turns this tick's simulation events into pictures. */
  events(w: World) {
    const { fx } = this;
    for (const e of w.events) {
      if (e.type === 'hit') {
        const pw = e.heavy ? Math.min(1.25, .55 + e.damage / 160) : .22;
        fx.impact(e.x * MM, e.y * MM, e.element, pw, e.dir); this.rigs[1 - e.by].hitFlash(this.opt.flash ? .7 : .25);
        this.shake = Math.max(this.shake, pw * .24); if (e.heavy) { this.punch = Math.max(this.punch, pw * .5); if (e.damage > 90) fx.debris(e.x * MM, 9); }
      } else if (e.type === 'block' || e.type === 'armor') { fx.block(e.x * MM, e.y * MM); this.shake = Math.max(this.shake, .05); }
      else if (e.type === 'land') fx.dust(w.f[e.by].x * MM, 6);
      else if (e.type === 'jump') fx.dust(w.f[e.by].x * MM, 5, .7);
      else if (e.type === 'dash') fx.dust(w.f[e.by].x * MM, 7, 1.3);
      else if (e.type === 'fall') { fx.dust(w.f[e.by].x * MM, 14, 1.6); fx.debris(w.f[e.by].x * MM, 6); this.shake = Math.max(this.shake, .16); }
      else if (e.type === 'shotEnd') fx.impact(e.x * MM, e.y * MM, CHARS[w.f[e.by].char].element, .3, 1);
      else if (e.type === 'surge') { const f = w.f[e.by], p = PALETTE[CHARS[f.char].element]; this.shake = .2; fx.shock(f.x * MM, .05, p.mid, 4.5, .6, true); fx.shock(f.x * MM, 1.4, p.core, 3, .4); fx.debris(f.x * MM, 16); fx.dust(f.x * MM, 16, 2); }
      else if (e.type === 'finale') this.stage.dramaColor.value.set(PALETTE[CHARS[w.f[e.by].char].element].deep);
      else if (e.type === 'ko') { this.punch = 1; this.shake = .4; }
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i], m = moveOf(f), el = CHARS[f.char].element, x = f.x * MM, y = f.y * MM, big = f.char === 'kordrak' ? 1.3 : 1;
      if (f.surge > 0 && w.tick % 2 === 0) fx.aura(x, y, 2.2 * big, el, f.state === 'surging');
      if (!m || w.hitstop || w.freeze) continue;
      const st = stageOf(m, f.t);
      if (f.t === m.startup && m.heavy && ['heavy', 'lift', 'sweep', 'airHeavy'].includes(m.id)) {
        const [dy, tilt] = m.id === 'sweep' ? [.3, -.3] : m.id === 'lift' ? [1.7, 1] : [1.4, 0];
        fx.arc(x + f.facing * .35 * big, y + dy * big, f.facing, 1.3 * big, tilt, el);
      }
      if (st === 1 && ['rush', 'rise', 'dive'].includes(m.id)) { fx.trail(x, y + 1.2, el); fx.trail(x, y + .8, el); }
      if (m.id === 'rise' && f.char === 'kordrak' && f.t === m.startup) {
        for (let k = 0; k < 4; k++) { const gx = x + f.facing * (.8 + k * .6); fx.impact(gx, .3, el, .35, f.facing); fx.debris(gx, 6); }
        this.shake = .22;
      }
      if (m.id === 'finale' && st === 1) {
        if (f.char === 'zivra') { if (f.t % 3 === 0) fx.storm(x + f.facing * (.8 + ((f.t * 7) % 24) / 10), 1); }
        else fx.breath(this.rigs[i].mouth, f.facing);
        this.shake = Math.max(this.shake, .07);
      }
    }
  }
  private col = new THREE.Color();
  frame(w: World, ticks: number, dt: number, time: number, draw = true) {
    const [a, b] = w.f, // Poses keep snapping to the contact frame during hitstop; that is what sells the blow.
      run = w.freeze > 0 ? 0 : ticks;
    const cine = w.freeze > 0 || (w.f.some((f) => f.state === 'attack' && f.move === 'finale' && f.t < 60));
    this.drama += ((cine ? 1 : 0) - this.drama) * Math.min(1, dt * 14); this.stage.drama.value = this.drama;
    [a, b].forEach((f, i) => {
      // In the finale freeze only the attacker keeps moving, into its charge pose.
      const own = w.freeze > 0 && w.freezeBy === i;
      this.rigs[i].update(f, own ? ticks : run, time, this.col.set(PALETTE[CHARS[f.char].element].mid), w.hitstop > 0);
      this.rigs[i].setOutline(.0135 + this.pos.z * .00035);
    });
    this.fx.shots(w.shots); this.fx.update(w.hitstop > 0 ? dt * .35 : dt, time);

    const mid = ((a.x + b.x) / 2) * MM, gap = Math.abs(a.x - b.x) * MM, top = Math.max(a.y, b.y) * MM;
    let tx = Math.max(-4.2, Math.min(4.2, mid)), ty = 1.42 + top * .5, tz = Math.max(7.4, 4.6 + gap * .86, 6.6 + top * 1.15);
    if (this.cam.aspect < 1.6) tz *= 1.6 / this.cam.aspect;
    let rate = 6;
    if (w.freeze > 0) { const f = w.f[w.freezeBy]; tx = f.x * MM + f.facing * .35; ty = 1.62; tz = 5; rate = 13; }
    else if (w.phase === 'ko' && w.winner >= 0 && w.phaseT > 80) { tx = w.f[w.winner].x * MM; ty = 1.4; tz = 6; rate = 3; }
    else if (w.phase === 'intro' && w.phaseT < 100) { tz *= 1.22 - w.phaseT * .0022; ty += .25; }
    if (this.opt.covered && this.cam.aspect > 1.1) { tz *= 1.35; tx -= tz * .268 * this.cam.aspect * this.opt.covered; }
    const k = 1 - Math.exp(-rate * dt);
    this.look.x += (tx - this.look.x) * k; this.look.y += (ty - this.look.y) * k; this.pos.z += (tz - this.pos.z) * k; this.pos.x = this.look.x; this.pos.y += (ty + .42 - this.pos.y) * k;
    this.shake *= Math.exp(-dt * 9); this.punch *= Math.exp(-dt * 8);
    const s = this.opt.shake ? this.shake : 0, sx = Math.sin(time * 91) * s, sy = Math.cos(time * 77) * s;
    this.cam.position.set(this.pos.x + sx, this.pos.y + sy, this.pos.z - (this.opt.shake ? this.punch : 0)); this.cam.lookAt(this.look.x + sx * .6, this.look.y + sy * .6, 0);
    this.sun.position.x = this.look.x - 3.5; this.sun.target.position.set(this.look.x, 0, 0); this.sun.target.updateMatrixWorld();
    this.stage.update(time, this.look.x);

    if (!draw) return;
    // Weak devices drop resolution first, then glow.
    this.slow = dt > .024 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 80 && !navigator.webdriver) { this.slow = 0; if (this.ratio > .55) { this.ratio *= .78; this.resize(); } else this.useBloom = false; }
    if (this.useBloom) this.post.render(); else this.renderer.render(this.scene, this.cam);
  }
}
