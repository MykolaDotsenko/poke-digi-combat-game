import { grip } from '../sim/grip';
import * as THREE from 'three/webgpu';
import { float, fract, length, mix, pass, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { CHARS } from '../sim/chars';
import { CAST, type CharId, type World } from '../sim/types';
import { BOUND, HUSH, ENTRANCE, STAGE } from '../sim/constants';
import { moveOf, stageOf } from '../sim/fighter';
import { Cub } from './cub';
import { Fx } from './fx';
import { PALETTE } from './fx/pool';
import { MM } from './units';
import { Rig } from './rig';
import { forget } from './sculpt';
import { ASCEND, BREAK } from '../sim/constants';
import { rite } from '../sim/scene';
import type { Place } from '../lands';
import { LANDS } from './lands';
import { reveal } from './light';
import { Peril } from './peril';
import { showOf, type Beat } from './show';
import { type Desk } from './desk';
import { inStrip, type Ground } from '../sim/hazard';
import { Stage } from './stage';

export interface ViewOptions {
  shake: boolean;
  flash: boolean;
  /** the menu shares the screen with the fighters */ menu: boolean;
  /** which growth line the bestiary shows */ dex: CharId | null;
  /** stage the bestiary looks at on tall screens */ focus: number;
}

/** Height and tilt of the light that a heavy blow leaves in the air. */
const ARCS: Record<string, readonly [number, number]> = {
  heavy: [1.4, 0],
  airHeavy: [1.4, 0],
  wing: [1.4, 0],
  whirl: [1.4, 0],
  reply: [1.4, 0],
  sweep: [0.3, -0.3],
  lift: [1.7, 1],
  crown: [1.6, -1.1],
  butt: [1.6, -1.1],
  tail: [0.95, -0.12],
  hook: [1.5, 0.25],
};

export class View implements Desk {
  readonly renderer: THREE.WebGPURenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);
  private root = new THREE.Vector3();
  private tip = new THREE.Vector3();
  private stage = new Stage();
  readonly fx = new Fx();
  private peril = new Peril();
  private rigs: Rig[] = [];
  private cubs: Cub[] = [];
  private crown: Rig | null = null;
  private post!: THREE.RenderPipeline;
  private pass!: ReturnType<typeof pass>;
  private useBloom = true;
  private look = new THREE.Vector3(0, 1.6, 0);
  private pos = new THREE.Vector3(0, 2, 11);
  shake = 0;
  punch = 0;
  bolt = 0;
  private memo = [{ x: 0 }, { x: 0 }];
  private acted = 0;
  private low = 0;
  private rise = 0.42;
  private orbit = 0;
  private drama = 0;
  private sun: THREE.DirectionalLight;
  private slow = 0;
  private ratio = 1;
  private split = uniform(0);
  private cool = 0;
  private skies: Partial<Record<Place, THREE.RenderTarget>> = {};
  private sky: THREE.HemisphereLight;
  private rims: THREE.DirectionalLight[];
  readonly ready: Promise<void>;

  constructor(
    private canvas: HTMLCanvasElement,
    private opt: ViewOptions,
  ) {
    // WebGL 2 is the tested path. Add ?webgpu to the address to try the WebGPU backend.
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: !new URLSearchParams(location.search).has('webgpu') });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.sun = new THREE.DirectionalLight('#ffe4c8', 4.2);
    this.sun.position.set(-3.5, 8, 7);
    this.sun.castShadow = true;
    reveal(this.sun);
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.bias = -0.0012;
    this.sun.shadow.normalBias = 0.035;
    Object.assign(this.sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -5, near: 1, far: 26 });
    // Cold light from the rift and a hot kicker carve the fighters out of the dark.
    const rift = new THREE.DirectionalLight('#8aa0ff', 2.6),
      kick = new THREE.DirectionalLight('#ffa055', 4.4);
    const sky = (this.sky = new THREE.HemisphereLight('#8a86c8', '#4a2a22', 0.32));
    this.rims = [rift, kick];
    rift.position.set(5, 5, -7);
    kick.position.set(-6, 4, -9);
    this.scene.background = new THREE.Color('#120d1c');
    this.scene.fog = new THREE.Fog('#3a2338', 13, 40);
    this.scene.add(this.stage.group, this.peril.group, this.fx.group, this.sun, this.sun.target, rift, kick, sky);
    this.scene.environmentIntensity = 0.5;
    this.stage.lit([this.sun, sky]);
    this.stage.onfree = (p) => {
      this.skies[p]?.dispose();
      delete this.skies[p];
    };
    this.ready = this.renderer.init().then(() => {
      this.fx.warm();
      this.post = new THREE.RenderPipeline(this.renderer);
      this.pass = pass(this.scene, this.cam);
      const tex: any = this.pass.getTextureNode(),
        u: any = uv(),
        off: any = u.sub(0.5).mul(this.split);
      // Colour fringes flare on heavy hits; the frame edges stay dark.
      const c: any = vec3(tex.sample(u.add(off)).r, tex.sample(u).g, tex.sample(u.sub(off)).b);
      const vig: any = smoothstep(1.02, 0.3, length(u.sub(0.5).mul(vec2(1.25, 1.1))));
      const sum: any = c.add((bloom(tex, 0.32, 0.5, 1) as any).rgb).mul(vig.mul(0.75).add(float(0.25))),
        lum: any = sum.dot(vec3(0.25, 0.6, 0.15));
      // Grade: violet shadows, amber highlights, a little grain against banding.
      const grain: any = fract(sin(u.x.mul(1270).add(u.y.mul(3110)).add(this.stage.time.mul(61))).mul(43758.5))
        .sub(0.5)
        .mul(0.014);
      this.post.outputNode = mix(sum.mul(vec3(0.93, 0.92, 1.1)), sum.mul(vec3(1.05, 1, 0.93)), smoothstep(0.02, 0.5, lum))
        .mul(grain.add(1))
        .add(grain.mul(0.12));
      this.resize();
    });
  }
  /** Moves the fight to another place: scenery, light and reflections. False if another wish came later. */
  async go(p: Place) {
    const here = this.stage.place === p,
      mine = await this.stage.go(p);
    if (mine && !here) {
      this.skies[p] ??= this.environment(p, await this.stage.sky(p));
      if (this.stage.place === p) this.light(p);
    }
    return mine;
  }
  private light(p: Place) {
    const a = LANDS[p].air,
      c = (l: THREE.Light, [h, k]: [string, number]) => {
        l.color.set(h);
        l.intensity = k;
      };
    c(this.sun, a.sun);
    c(this.sky, a.sky);
    this.sky.groundColor.set(a.ground);
    c(this.rims[0], a.rift);
    c(this.rims[1], a.kick);
    (this.scene.fog as THREE.Fog).color.set(a.fog);
    this.scene.environment = this.skies[p]!.texture;
  }
  /** Reflections for metal and wet hide, painted from the same sky. */
  private environment(p: Place, back: THREE.Texture) {
    const s = new THREE.Scene(),
      pm = new THREE.PMREMGenerator(this.renderer);
    const wall = (c: string, k: number, x: number, y: number, z: number, w: number, h: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    s.background = new THREE.Color('#1a1226');
    const u: any = uv(),
      far = new THREE.Mesh(new THREE.PlaneGeometry(44, 17.6), new THREE.MeshBasicNodeMaterial());
    far.material.colorNode = texture(back, u)
      .rgb.pow(vec3(2.2, 2.2, 2.2))
      .mul(LANDS[p].air.shine);
    far.position.set(0, 3, -13);
    s.add(far);
    wall('#58c8ff', 5, 5, 5, -7, 1.6, 7);
    wall('#ffd8b0', 4.5, -5, 7, 6, 5, 3);
    wall(LANDS[p].air.warm, 3, -9, 1, 0, 3, 3);
    wall('#3a2c40', 1, 0, -7, 0, 20, 20);
    const sky = pm.fromScene(s, 0.03);
    pm.dispose();
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    return sky;
  }
  /** 0 = everything, 4 = the plainest picture that still looks right. */
  private level = 0;
  private auto = true;
  onslow = (_: number) => {};
  quality(level: number, auto: boolean) {
    this.level = level;
    this.auto = auto;
    this.slow = 0;
    this.ratio = [1, 0.8, 0.64, 0.52, 0.45][level];
    this.useBloom = level < 3;
    this.trim();
    this.stage.lush(level < 2 ? 1 : level < 4 ? 0.55 : 0.25);
    this.resize();
  }
  private dex = false;
  /** The bestiary shows everything there is; in a fight the young sit far away and need less. */
  private trim() {
    const weak = this.level > 1;
    for (const c of this.cubs) c.detail(this.dex && !weak ? 0 : weak ? 2 : 1);
    for (const r of [...this.rigs, this.crown]) r?.thin(weak);
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 2) * this.ratio);
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  /** Beasts that have been on screen wait here for a rematch; only the last few, so that a long evening with dozens of them does not fill the memory. */
  private rested = new Map<string, Promise<Rig>>();
  private young = new Map<CharId, Promise<Cub>>();
  private rig(c: CharId, alt: boolean, echo: boolean, copy = '') {
    const k = `${c}${alt ? ' alt' : ''}${echo ? ' echo' : ''}${copy}`;
    let r = this.rested.get(k);
    if (!r) {
      r = Rig.create(c, alt, echo);
      r.catch(() => this.rested.delete(k));
    }
    this.rested.delete(k);
    this.rested.set(k, r);
    return r;
  }
  private cub(c: CharId) {
    let r = this.young.get(c);
    if (!r) {
      r = Cub.create(c);
      r.catch(() => this.young.delete(c));
    }
    this.young.delete(c);
    this.young.set(c, r);
    return r;
  }
  /** Fetches everything for a pair of beasts and answers with the act of placing them, so that nothing on screen changes before all of it is here. */
  async fighters(a: CharId, b: CharId, o: { alt: boolean; echo: boolean; dex: boolean; full: boolean }) {
    // Three cubs watch: those of both fighters first, then the next ones in line.
    const seats = o.dex ? [a] : [...new Set([a, b, ...CAST])].slice(0, 3).sort((x, y) => CAST.indexOf(x) - CAST.indexOf(y));
    const [cubs, one, two, three] = await Promise.all([
      Promise.all(seats.map((c) => this.cub(c))),
      this.rig(a, false, false),
      this.rig(b, o.alt && !o.echo, o.echo, a === b && !o.alt ? ' second' : ''),
      o.dex ? this.rig(a, false, false, ' third') : null,
    ]);
    if (o.full || o.dex) await Promise.all([one, two, three].map((r) => r?.full()));
    return () => {
      for (const r of [...this.rigs, this.crown, ...this.cubs]) r?.group.removeFromParent();
      this.rigs = [one, two];
      this.crown = three;
      this.cubs = cubs;
      this.dex = o.dex;
      this.trim();
      for (const r of [one, two, three]) r?.reset();
      for (const r of [one, two, three, ...cubs]) if (r) this.scene.add(r.group);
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
  private sweep() {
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
  /** Later stages are prepared before the fight, so that the first evolution does not stutter. */
  async warm(ground?: Ground) {
    const { rigs } = this,
      all = (on: boolean) => {
        this.peril.warm(on);
        for (const r of rigs) r.reveal(on);
      };
    this.peril.show(ground);
    all(true);
    // The driver compiles on its own threads while the page stays alive; what is left takes one quick picture.
    const job = this.useBloom ? this.pass.compileAsync(this.renderer) : this.renderer.compileAsync(this.scene, this.cam);
    all(false);
    await job.catch(() => {});
    if (rigs !== this.rigs) return;
    all(true);
    this.paint();
    all(false);
  }
  private paint() {
    if (this.useBloom) this.post.render();
    else this.renderer.render(this.scene, this.cam);
  }
  /** Called once for every tick of the simulation, so that a slow screen misses no effect. */
  events(w: World) {
    this.happen(w);
    this.play(w);
    const holy = rite(w);
    if (holy) this.ascend(w, holy);
  }
  /** Turns this tick's simulation events into pictures. */
  private happen(w: World) {
    const { fx } = this;
    this.peril.show(w.hazard?.ground);
    if (w.hazard?.ground === 'mere' && w.tick % 3 === 0)
      for (const f of w.f)
        if (
          f.y === 0 &&
          Math.abs(f.vx) > 9 &&
          ['idle', 'crouch', 'guard', 'hit', 'blockstun', 'down', 'attack', 'back'].includes(f.state) &&
          inStrip(w.hazard, f.x, STAGE)
        )
          fx.skid(f.x * MM, f.vx);
    for (const e of w.events) {
      if (e.type === 'hit' && w.f[e.by].move === 'super' && w.f[e.by].state === 'attack')
        showOf(w.f[e.by].char).chain?.(this, e, w.f[e.by]);
      else if (e.type === 'rimed') {
        fx.shock(e.x * MM, e.y * MM, PALETTE.frost.core, 1.5, 0.3);
        fx.splinters(e.x * MM, e.y * MM, 10, 0, 4);
      } else if (e.type === 'bind') {
        const v = w.f[1 - e.by];
        fx.shackle(v.x * MM, v.y * MM, (BOUND + 8) / 60);
        this.punch = Math.max(this.punch, 0.7);
        this.shake = Math.max(this.shake, 0.18);
      } else if (e.type === 'mirror') {
        fx.pane(e.x * MM, e.y * MM, w.f[e.by].facing);
        this.punch = Math.max(this.punch, 1);
        this.bolt = Math.max(this.bolt, 0.6);
        this.shake = Math.max(this.shake, 0.12);
      }
      if (e.type === 'hit') {
        const pw = e.heavy ? Math.min(1.25, 0.55 + e.damage / 160) : 0.22;
        const v = w.f[1 - e.by],
          up = (e.y - v.y) / CHARS[v.char].height;
        const b = this.rigs[1 - e.by].blow;
        b.zone = w.f[e.by].move === 'throw' ? 3 : up > 0.54 ? 0 : up > 0.34 ? 1 : 2;
        b.hard = e.heavy;
        b.side = -b.side;
        fx.impact(e.x * MM, e.y * MM, e.element, pw, e.dir);
        this.rigs[1 - e.by].hitFlash(this.opt.flash ? 0.5 : 0.2, e.heavy ? 0.14 : 0.07);
        if (e.heavy) this.hop();
        this.shake = Math.max(this.shake, pw * 0.24);
        if (e.heavy) {
          this.punch = Math.max(this.punch, pw * 0.5);
          if (e.damage > 90) {
            if (e.element === 'frost') fx.splinters(e.x * MM, e.y * MM, 14, e.dir, 7);
            else fx.debris(e.x * MM, 9);
          }
        }
      } else if (e.type === 'block' || e.type === 'armor') {
        fx.block(e.x * MM, e.y * MM);
        this.shake = Math.max(this.shake, 0.05);
      } else if (e.type === 'parry') {
        fx.parry(e.x * MM, e.y * MM);
        this.punch = Math.max(this.punch, 0.9);
        this.shake = Math.max(this.shake, 0.08);
      } else if (e.type === 'break') {
        fx.shatter(e.x * MM, e.y * MM, '#ff8a4a');
        this.shake = 0.3;
        this.punch = 0.7;
      } else if (e.type === 'string') {
        const q = PALETTE[CHARS[w.f[e.by].char].element];
        fx.shatter(e.x * MM, e.y * MM, q.mid);
        fx.shock(e.x * MM, e.y * MM, q.core, 3.1, 0.42);
        fx.shock(e.x * MM, 0.05, q.mid, 3, 0.5, true);
        this.punch = Math.max(this.punch, 1);
        this.shake = Math.max(this.shake, 0.26);
        showOf(w.f[e.by].char).cues.string?.(this, e.x * MM, e.y * MM, w, { ...e, type: 'beat', id: 'string' });
        this.hop(2.4);
      } else if (e.type === 'burst') {
        fx.shatter(e.x * MM, e.y * MM, PALETTE[CHARS[w.f[e.by].char].element].mid);
        this.shake = 0.24;
        this.punch = 0.6;
      } else if (e.type === 'wall') {
        const x = e.x * MM;
        fx.shatter(x, e.y * MM, '#8fd0ff');
        fx.debris(x, 14);
        fx.dust(x, 10);
        this.shake = 0.36;
        this.rigs[e.by].hitFlash(0.3, 0.12);
      } else if (e.type === 'land') {
        const f = w.f[e.by],
          x = f.x * MM;
        if (f.state === 'attack' && f.move === 'dive') {
          const el = CHARS[f.char].element;
          fx.crater(x + (el !== 'ember' ? f.facing * 0.4 : 0), el);
          this.shake = Math.max(this.shake, el === 'ember' ? 0.34 : 0.16);
          if (el === 'ember') this.punch = Math.max(this.punch, 0.35);
        } else showOf(f.char).land(this, x);
      } else if (e.type === 'jump') fx.dust(w.f[e.by].x * MM, showOf(w.f[e.by].char).jump, 0.8);
      else if (e.type === 'dash') fx.dust(w.f[e.by].x * MM, 7, 1.3);
      else if (e.type === 'fall') showOf(w.f[e.by].char).fall(this, w.f[e.by].x * MM);
      else if (e.type === 'shotEnd') {
        fx.impact(e.x * MM, e.y * MM, CHARS[w.f[e.by].char].element, 0.3, 1);
        if (e.y < 120) {
          const c = PALETTE[CHARS[w.f[e.by].char].element].mid;
          fx.shock(e.x * MM, 0.05, c, 1.5, 0.3, true);
          fx.scar(e.x * MM, 0.1, 0.9, 0.2, c, 0.8);
          fx.debris(e.x * MM, 4);
        }
      } else if (e.type === 'surge' && w.f[e.by].form === 2) {
        this.stage.dramaColor.value.set('#ffd98a');
        this.shake = 0.12;
        this.told = 0;
        fx.dust(w.f[e.by].x * MM, 10, 1.4);
      } else if (e.type === 'surge') {
        this.stage.dramaColor.value.set(w.f[e.by].form === 2 ? '#ffd98a' : PALETTE[CHARS[w.f[e.by].char].element].deep);
        const f = w.f[e.by],
          p = PALETTE[CHARS[f.char].element];
        this.shake = 0.2;
        fx.shock(f.x * MM, 0.05, p.mid, 4.5, 0.6, true);
        fx.shock(f.x * MM, 1.4, p.core, 3, 0.4);
        fx.debris(f.x * MM, 16);
        fx.dust(f.x * MM, 16, 2);
      } else if (e.type === 'roar') {
        const f = w.f[e.by],
          p = PALETTE[CHARS[f.char].element];
        this.shake = 0.1;
        fx.shock(f.x * MM, 0.06, p.mid, 3.2, 0.7, true);
        fx.dust(f.x * MM, 12, 1.6);
      } else if (e.type === 'beat') this.beat(w, e);
      else if (e.type === 'omen' || e.type === 'erupt' || e.type === 'scald') {
        const q = this.peril.event(e, fx);
        this.shake = Math.max(this.shake, q.shake);
        this.punch = Math.max(this.punch, q.punch);
        this.bolt = Math.max(this.bolt, q.bolt);
        if (e.type === 'scald' && !e.blocked) this.rigs[e.on].hitFlash(this.opt.flash ? 0.5 : 0.2, 0.12);
        if (e.type === 'erupt') this.hop(2.6);
      } else if (e.type === 'super') {
        const f = w.f[e.by],
          q = PALETTE[CHARS[f.char].element];
        this.stage.dramaColor.value.set(q.deep);
        this.shake = Math.max(this.shake, 0.12);
        this.punch = Math.max(this.punch, 0.4);
        fx.shock(f.x * MM, f.y * MM + 1.2, q.mid, 2.6, 0.45);
        if (!f.y) {
          fx.shock(f.x * MM, 0.05, q.mid, 3.6, 0.5, true);
          fx.dust(f.x * MM, 10, 1.4);
        }
      } else if (e.type === 'finale') this.stage.dramaColor.value.set(PALETTE[CHARS[w.f[e.by].char].element].deep);
      else if (e.type === 'ko') {
        this.hop(3.6);
        this.punch = 1;
        this.shake = 0.4;
      }
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i],
        m = moveOf(f),
        el = CHARS[f.char].element,
        x = f.x * MM,
        y = f.y * MM,
        d = f.facing,
        show = showOf(f.char),
        big = show.size;
      if (f.state === 'taunt' && f.t > 12 && w.tick % 2 === 0) fx.aura(x, y, 2 * big, el, false);
      if (f.surge > 0 && w.tick % 2 === 0) fx.aura(x, y, 2.2 * big, el, f.state === 'surging');
      if (f.rime && !w.sceneOn && w.tick % (22 - f.rime * 6) === 0) fx.aura(x, y, 1.9, 'frost', f.rime > 2);
      const still = { k: this, w, f, x, y, d, rig: this.rigs[i], tip: this.tip, memo: this.memo[i] };
      show.always?.(still);
      if (!m) continue;
      const act = { ...still, m, st: stageOf(m, f.t), n: f.t - m.startup };
      // The world is still before a super strike; only the element moves.
      if (m.cost && w.freeze && w.freezeBy === i) show.hush(act, (HUSH - w.freeze) / HUSH);
      if (w.hitstop || w.freeze) continue;
      const arc = m.heavy && f.t === m.startup && ARCS[m.id];
      if (arc) fx.arc(x + d * 0.35 * big, y + arc[0] * big, d, 1.3 * big, arc[1], el);
      if (m.id !== 'finale' || !w.sceneOn) show.moves[m.id]?.(act);
    }
  }
  hop(v?: number) {
    for (const c of this.cubs) c.hop(v);
  }
  /** Pictures for the cues of a throw or a finale. */
  private beat(w: World, e: Beat) {
    const x = e.x * MM,
      { char } = w.f[e.by];
    showOf(char).cues[e.id]?.(this, x, e.y * MM, w, e);
    if (e.id === 'crash') {
      this.fx.crash(x, CHARS[char].element);
      this.shake = 0.62;
      this.punch = 1.2;
      this.bolt = 1;
      this.hop(3.4);
    }
  }
  /** Steady effects of a finale, once per tick of its score. */
  private play(w: World) {
    const t = w.sceneOn && w.sceneMove === 'finale' ? w.scene : 0;
    if (!t || t === this.acted) {
      if (!t) this.acted = 0;
      return;
    }
    this.acted = t;
    const a = w.f[w.sceneBy],
      v = w.f[1 - w.sceneBy];
    showOf(a.char).finale({ k: this, t, a, v, ax: a.x * MM, ay: a.y * MM, vx: v.x * MM, rig: this.rigs[w.sceneBy] });
  }
  private told = 0;
  /** The ascension, moment by moment. */
  private ascend(w: World, t: number) {
    const { fx } = this,
      f = w.f[w.freezeBy],
      rig = this.rigs[w.freezeBy],
      el = CHARS[f.char].element,
      { rite } = showOf(f.char),
      x = f.x * MM;
    if (t < this.told) this.told = 0;
    for (let i = this.told + 1; i <= t; i++) {
      if (i === 24) fx.beam(x, (BREAK - 24) / 60, ((ASCEND - BREAK) / 60) * 0.7, rite.light);
      if (i > 4 && i < BREAK - 4) fx.gather(rig.core, el, i / BREAK);
      if (i === 16 || i === 32 || i === 46 || i === 55) {
        const s = i === 32 ? 1 : i === 46 ? -1.5 : i === 16 ? -1 : 1.4;
        rite.sign(this, x + s * 1.1, i);
        this.bolt = Math.max(this.bolt, 0.6);
        this.shake = Math.max(this.shake, 0.1);
      }
      if (i === BREAK) {
        fx.unfold(x, rig.core.y, el);
        this.bolt = 1;
        this.punch = 1.1;
        this.shake = 0.4;
        this.hop(3.8);
      }
      if (i > BREAK && i < ASCEND - 8 && i % 2) fx.plume(x, rig.core.y, el);
      if (i === ASCEND - 3) {
        fx.shock(x, 0.05, '#ffd98a', 3.4, 0.45, true);
        rite.down(this, x);
      }
    }
    this.told = t;
  }
  private col = new THREE.Color();
  frame(w: World, ticks: number, dt: number, time: number, draw = true) {
    const [a, b] = w.f, // Poses keep snapping to the contact frame during hitstop; that is what sells the blow.
      run = w.freeze > 0 ? 0 : ticks;
    const after = w.f.some((f) => f.state === 'attack' && f.move === 'finale' && (!f.touched || f.t < 56)),
      cinema = w.sceneOn && w.sceneMove === 'finale',
      cine = w.freeze > 0 ? 1 : cinema ? 0.86 : after ? 0.7 : 0;
    this.stage.rays.value +=
      ((w.freeze > 0 ? 1 : cinema || after ? 0 : this.stage.rays.value) - this.stage.rays.value) * Math.min(1, dt * 12);
    const hold = w.sceneOn && w.sceneMove === 'throw' && w.freeze === 0 ? grip(w.f[w.sceneBy].char, w.scene, w.sceneFrom) : undefined;
    const holy = rite(w);
    if (holy) this.stage.rays.value *= holy < BREAK ? 0.15 : 0.55; // still air first, then the light breaks out
    this.drama += (cine - this.drama) * Math.min(1, dt * 14);
    this.stage.drama.value = this.drama;
    // The held body moves first, so that the hands can find it.
    for (const i of (hold && w.sceneBy === 0 ? [1, 0] : [0, 1]) as (0 | 1)[]) {
      const f = w.f[i];
      // In the finale freeze only the attacker keeps moving, into its charge pose.
      const own = w.freeze > 0 && w.freezeBy === i;
      this.rigs[i].update(
        f,
        own || holy ? ticks : run,
        time,
        this.col.set(f.form === 2 ? '#ffd884' : PALETTE[CHARS[f.char].element].mid),
        w.hitstop > 0,
        w.f[1 - i],
        own && holy ? holy : cinema && w.sceneBy === i ? w.scene : 0,
        hold && { ...hold, t: w.scene, by: w.sceneBy === i, char: w.f[w.sceneBy].char },
        this.rigs[1 - i],
      );
      this.fx.swipe(i, this.rigs[i].blade(this.root, this.tip), this.root, this.tip, CHARS[f.char].element, ticks);
    }
    // A beaten echo goes back to sparks, and the sparks go to the winner.
    const lost = w.winner >= 0 && this.rigs[1 - w.winner].echo && w.f[w.winner].rounds >= w.wins ? 1 - w.winner : -1,
      fade = lost < 0 ? 0 : w.phase === 'end' ? 1 : w.phase === 'ko' ? Math.max(0, Math.min(1, (w.phaseT - 74) / 70)) : 0;
    if (lost >= 0) {
      this.rigs[lost].dissolve(fade);
      if (fade > 0 && fade < 1 && ticks) this.fx.motes(w.f[lost].x * MM, w.f[1 - lost].x * MM, CHARS[w.f[lost].char].element);
    }
    this.crown?.update({ ...b, x: 4150, form: 2 }, run, time + 1.3, this.col.set('#ffd884'), false);
    this.shake = Math.max(this.shake, this.peril.frame(w.hazard, w.freeze || w.sceneOn ? 0 : ticks, w.freeze ? 0 : dt, time, this.fx));
    this.fx.shots(w.shots);
    this.fx.update(w.hitstop > 0 ? dt * 0.35 : dt, time);

    const mid = ((a.x + b.x) / 2) * MM,
      gap = Math.abs(a.x - b.x) * MM,
      top = Math.max(a.y, b.y) * MM;
    let tx = Math.max(-4.2, Math.min(4.2, mid)),
      ty = 1.86 + Math.max(0, top - 0.5) * 0.3,
      tz = Math.max(10.4, 10.4 + (top - 1.6) * 0.5);
    // Classic framing: fighters under half the screen height, camera distance almost constant.
    tz = Math.max(tz, (gap + 2.3) / (0.536 * this.cam.aspect));
    let rate = 6,
      turn = this.look.x * 0.018;
    let up = 0.42;
    if (holy) {
      // Low and close while the beast gathers, back and up with it, then a slow half turn around the open wings.
      const f = w.f[w.freezeBy],
        d = f.facing,
        far = Math.max(1, 1.45 / this.cam.aspect);
      tx = f.x * MM;
      rate = 7;
      if (holy < 28) {
        tx += d * 0.3;
        ty = 1.15;
        tz = 5.4 * far;
        turn = d * -0.45;
        up = -0.6;
      } else if (holy < BREAK) {
        ty = 2.0;
        tz = 7 * far;
        turn = d * -0.2;
        up = -1.3;
      } else if (holy < 98) {
        ty = 2.45;
        tz = 7.6 * far;
        turn = d * (0.1 + (holy - BREAK) * 0.009);
        up = -1.2;
        rate = 10;
      } else {
        ty = 1.7;
        tz = 8.8 * far;
        turn = d * 0.2;
        up = 0;
        rate = 9;
      }
    } else if (w.freeze > 0) {
      const f = w.f[w.freezeBy];
      const { pause } = showOf(f.char),
        hits = f.state === 'attack',
        [ahead, high, near] = hits ? pause.attack : pause.form;
      tx = f.x * MM + f.facing * ahead;
      ty = high + f.y * MM;
      tz = near * (this.cam.aspect < 1 && hits ? 1.75 : 1);
      rate = 13;
      turn = f.facing * -0.34;
      if (f.y > 0) {
        ty += pause.air;
        tz *= 1.3;
      }
      if (f.move === 'super' && pause.super) {
        ty = pause.super[0];
        tz *= pause.super[1];
      }
    } else if (w.phase === 'ko' && w.winner >= 0 && w.phaseT > 80) {
      tx = w.f[w.winner].x * MM;
      ty = 1.5;
      tz = 7;
      rate = 3;
      turn = Math.sin((w.phaseT - 80) * 0.012) * 0.3;
    }
    if (hold) {
      tx = ((a.x + b.x) / 2) * MM;
      ty = 1.6 + Math.max(0, hold.y - 1400) * MM * 0.22;
      tz = 8.4 * Math.max(1, 1.35 / this.cam.aspect);
      turn = w.sceneDir * -0.16;
      rate = 7;
    } else if (cinema && w.freeze === 0) {
      // Each part of a finale has its own place for the camera; tall screens keep both beasts in the frame.
      const f = w.f[w.sceneBy],
        v = w.f[1 - w.sceneBy];
      ({
        x: tx,
        y: ty,
        z: tz,
        turn,
        up,
        rate,
      } = showOf(f.char).film({
        t: w.scene,
        a: f,
        v,
        ax: f.x * MM,
        ay: f.y * MM,
        vx: v.x * MM,
        d: w.sceneDir,
        far: Math.max(1, 1.5 / this.cam.aspect),
      }));
    } else if (after && w.f[w.sceneBy].touched && w.phase === 'fight') {
      ty = 1.7;
      tz = Math.max(tz, 9.4);
      rate = 5;
    }
    if (this.cam.aspect < 1) up = Math.max(up, w.f[0].y + w.f[1].y > 3000 ? -0.4 : 0.6); // a tall screen sees too much rock from below
    this.rise += (up - this.rise) * (1 - Math.exp(-8 * dt));
    if (this.opt.menu) {
      const wide = this.cam.aspect > 1;
      tz = wide ? 10.4 : 19;
      ty = wide ? 0.62 : 1;
      tx = 0;
    } else if (w.phase === 'intro' && w.round === 1 && w.phaseT < ENTRANCE) {
      // Entrances: low, close, one fighter at a time.
      const f = w.f[w.phaseT < 76 ? 0 : 1],
        k = (w.phaseT % 70) / 70;
      tx = f.x * MM + f.facing * (0.5 - k * 0.3);
      ty = 1.45;
      tz = (this.cam.aspect < 1 ? 10 : 5.6) - k * 0.6;
      rate = 11;
      turn = f.facing * (-0.42 + k * 0.3);
    } else if (w.phase === 'ko' && w.phaseT < 34 && w.winner >= 0) {
      const v = w.f[1 - w.winner];
      tx = v.x * MM;
      ty = 1.4 + v.y * MM * 0.5;
      tz = this.cam.aspect < 1 ? 11 : 6.4;
      rate = 12;
      turn = v.facing * 0.4;
    }
    if (this.opt.dex) {
      const wide = this.cam.aspect > 1;
      tz = wide ? Math.max(12.6, 22 / this.cam.aspect) : 17;
      ty = wide ? 0.62 : 1.6;
      tx = wide ? 0.35 : [-4.4, -2.1, 0.95, 4.1][this.opt.focus];
    }
    this.cubs.forEach((c, i) => {
      // The two who are not fighting watch from the back; the third place is by the left edge.
      const show = this.opt.dex === c.char,
        side = i === 1 ? 1 : -1,
        x = [-3.05, 3.05, -4.75][i];
      c.group.position.x = show ? -4.3 : x;
      c.group.position.z = show ? 0.3 : i === 2 ? -3.5 : -2.9;
      c.group.rotation.y = show ? -0.5 : i === 1 ? -2.2 : -0.95;
      c.update(dt, time, show ? 2 : this.look.x * side * -1);
    });
    if (this.opt.menu || this.opt.dex) turn = 0;
    const k = 1 - Math.exp(-rate * dt);
    this.orbit += (turn - this.orbit) * Math.min(1, k * 0.7);
    this.look.x += (tx - this.look.x) * k;
    this.look.y += (ty - this.look.y) * k;
    this.pos.z += (tz - this.pos.z) * k;
    this.pos.x = this.look.x;
    this.pos.y += (Math.max(0.22, ty + this.rise) - this.pos.y) * k;
    this.shake *= Math.exp(-dt * 9);
    this.punch *= Math.exp(-dt * 8);
    const s = this.opt.shake ? this.shake : 0,
      sx = Math.sin(time * 91) * s,
      sy = Math.cos(time * 77) * s;
    const far = this.pos.z - (this.opt.shake ? this.punch : 0);
    this.cam.position.set(this.pos.x + Math.sin(this.orbit) * far + sx, this.pos.y + sy, Math.cos(this.orbit) * far);
    this.cam.lookAt(this.look.x + sx * 0.6, this.look.y + sy * 0.6, 0);
    // Tall screens: slide the picture up, clear of the menu, without sinking the camera.
    const tall = this.opt.menu && this.cam.aspect <= 1,
      asp = this.cam.aspect;
    if (tall) this.cam.setViewOffset(asp, 1, 0, 0.27, asp, 1);
    else if (this.cam.view?.enabled) this.cam.clearViewOffset();
    this.sun.position.x = this.look.x - 3.5;
    this.sun.target.position.set(this.look.x, 0, 0);
    this.sun.target.updateMatrixWorld();
    // Lightning and furnace light the fighters through the rim lamps, which costs nothing extra.
    this.bolt *= Math.exp(-dt * 7);
    this.low += ((cinema ? 1 : 0) - this.low) * Math.min(1, dt * 8);
    const air = LANDS[this.stage.place!].air,
      fire = CHARS[w.f[w.sceneBy].char].element === 'ember',
      blaze = this.opt.flash ? this.bolt : this.bolt * 0.35;
    this.sun.intensity = air.sun[1] * (1 - this.low * 0.5) + blaze * (fire ? 2 : 1.4);
    this.rims[0].intensity = air.rift[1] + this.low * 2.2 + (fire ? 0 : blaze * 9);
    this.rims[1].intensity = air.kick[1] + (fire ? blaze * 9 + this.low * 2 : 0);
    this.stage.update(time, dt, this.look.x, this.orbit);
    this.split.value = this.opt.shake ? this.punch * 0.022 : 0;
    this.cool -= dt;
    if (this.cool < 0) {
      this.cool = 0.045;
      LANDS[this.stage.place!].weather(this.fx, this.look.x);
    }

    if (!draw) return;
    // Weak devices drop resolution first, then glow.
    this.slow = dt > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 80 && this.auto && this.level < 4 && !navigator.webdriver) {
      this.slow = 0;
      this.quality(this.level + 1, true);
      this.onslow(this.level);
    }
    this.paint();
  }
}
