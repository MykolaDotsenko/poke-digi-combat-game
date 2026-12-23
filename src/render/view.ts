import { grip } from '../sim/grip';
import * as THREE from 'three/webgpu';
import { float, fract, length, mix, pass, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { CHARS } from '../sim/chars';
import { CAST, type CharId, type World, type GameEvent } from '../sim/types';
import { BOUND, HUSH, ENTRANCE, STAGE, moveOf, stageOf } from '../sim/world';
import { Cub } from './cub';
import { Fx, PALETTE } from './fx';
import { MM, Rig, forget } from './rig';
import { ASCEND, BREAK, rite } from '../sim/world';
import { kin } from '../cast';
import type { Place } from '../lands';
import { LANDS } from './lands';
import { Peril } from './peril';
import { STILL } from '../sim/finale';
import { inStrip, type Ground } from '../sim/hazard';
import { Stage } from './stage';

export interface ViewOptions { shake: boolean; flash: boolean; /** the menu shares the screen with the fighters */ menu: boolean; /** which growth line the bestiary shows */ dex: CharId | null; /** stage the bestiary looks at on tall screens */ focus: number }

export class View {
  readonly renderer: THREE.WebGPURenderer;
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 16 / 9, .1, 200);
  private root = new THREE.Vector3(); private tip = new THREE.Vector3();
  private stage = new Stage(); private fx = new Fx(); private peril = new Peril(); private rigs: Rig[] = []; private cubs: Cub[] = []; private crown: Rig | null = null;
  private post!: THREE.RenderPipeline; private useBloom = true;
  private look = new THREE.Vector3(0, 1.6, 0); private pos = new THREE.Vector3(0, 2, 11);
  private palm = new THREE.Vector3(); private orbit = 0; private shake = 0; private punch = 0; private drama = 0; private sun: THREE.DirectionalLight; private slow = 0; private ratio = 1;
  private split = uniform(0); private cool = 0; private skies: Partial<Record<Place, THREE.RenderTarget>> = {}; private sky: THREE.HemisphereLight; private rims: THREE.DirectionalLight[];
  readonly ready: Promise<void>;

  constructor(private canvas: HTMLCanvasElement, private opt: ViewOptions) {
    // WebGL 2 is the tested path. Add ?webgpu to the address to try the WebGPU backend.
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: !new URLSearchParams(location.search).has('webgpu') });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.sun = new THREE.DirectionalLight('#ffe4c8', 4.2); this.sun.position.set(-3.5, 8, 7); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .035;
    Object.assign(this.sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -5, near: 1, far: 26 });
    // Cold light from the rift and a hot kicker carve the fighters out of the dark.
    const rift = new THREE.DirectionalLight('#8aa0ff', 2.6), kick = new THREE.DirectionalLight('#ffa055', 4.4);
    const sky = this.sky = new THREE.HemisphereLight('#8a86c8', '#4a2a22', .32); this.rims = [rift, kick]; rift.position.set(5, 5, -7); kick.position.set(-6, 4, -9);
    this.scene.background = new THREE.Color('#120d1c'); this.scene.fog = new THREE.Fog('#3a2338', 13, 40);
    this.scene.add(this.stage.group, this.peril.group, this.fx.group, this.sun, this.sun.target, rift, kick, sky); this.scene.environmentIntensity = .5;
    this.stage.lit([this.sun, sky]); this.stage.onfree = (p) => { this.skies[p]?.dispose(); delete this.skies[p]; };
    this.ready = this.renderer.init().then(() => {
      this.fx.warm();
      this.post = new THREE.RenderPipeline(this.renderer);
      const tex: any = pass(this.scene, this.cam).getTextureNode(), u: any = uv(), off: any = u.sub(.5).mul(this.split);
      // Colour fringes flare on heavy hits; the frame edges stay dark.
      const c: any = vec3(tex.sample(u.add(off)).r, tex.sample(u).g, tex.sample(u.sub(off)).b);
      const vig: any = smoothstep(1.02, .3, length(u.sub(.5).mul(vec2(1.25, 1.1))));
      const sum: any = c.add((bloom(tex, .32, .5, 1) as any).rgb).mul(vig.mul(.75).add(float(.25))), lum: any = sum.dot(vec3(.25, .6, .15));
      // Grade: violet shadows, amber highlights, a little grain against banding.
      const grain: any = fract(sin(u.x.mul(1270).add(u.y.mul(3110)).add(this.stage.time.mul(61))).mul(43758.5)).sub(.5).mul(.014);
      this.post.outputNode = mix(sum.mul(vec3(.93, .92, 1.1)), sum.mul(vec3(1.05, 1, .93)), smoothstep(.02, .5, lum)).mul(grain.add(1)).add(grain.mul(.12));
      this.resize();
    });
  }
  /** Moves the fight to another place: scenery, light and reflections. False if another wish came later. */
  async go(p: Place) { const here = this.stage.place === p, mine = await this.stage.go(p); if (mine && !here) { this.skies[p] ??= this.environment(p, await this.stage.sky(p)); if (this.stage.place === p) this.light(p); } return mine; }
  private light(p: Place) {
    const a = LANDS[p].air, c = (l: THREE.Light, [h, k]: [string, number]) => { l.color.set(h); l.intensity = k; };
    c(this.sun, a.sun); c(this.sky, a.sky); this.sky.groundColor.set(a.ground); c(this.rims[0], a.rift); c(this.rims[1], a.kick); (this.scene.fog as THREE.Fog).color.set(a.fog);
    this.scene.environment = this.skies[p]!.texture;
  }
  /** Reflections for metal and wet hide, painted from the same sky. */
  private environment(p: Place, back: THREE.Texture) {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.renderer);
    const wall = (c: string, k: number, x: number, y: number, z: number, w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#1a1226');
    const u: any = uv(), far = new THREE.Mesh(new THREE.PlaneGeometry(44, 17.6), new THREE.MeshBasicNodeMaterial()); far.material.colorNode = texture(back, u).rgb.pow(vec3(2.2, 2.2, 2.2)).mul(LANDS[p].air.shine); far.position.set(0, 3, -13); s.add(far);
    wall('#58c8ff', 5, 5, 5, -7, 1.6, 7); wall('#ffd8b0', 4.5, -5, 7, 6, 5, 3); wall(LANDS[p].air.warm, 3, -9, 1, 0, 3, 3); wall('#3a2c40', 1, 0, -7, 0, 20, 20);
    const sky = pm.fromScene(s, .03); pm.dispose(); s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); return sky;
  }
  /** 0 = everything, 4 = the plainest picture that still looks right. */
  private level = 0; private auto = true; onslow = (_: number) => {};
  quality(level: number, auto: boolean) { this.level = level; this.auto = auto; this.slow = 0; this.ratio = [1, .8, .64, .52, .45][level]; this.useBloom = level < 3; for (const c of this.cubs) c.fluff(level < 2); this.stage.lush(level < 2 ? 1 : level < 4 ? .55 : .25); this.resize(); }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 2) * this.ratio); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  /** Beasts that have been on screen wait here for a rematch; only the last few, so that a long evening with dozens of them does not fill the memory. */
  private rested = new Map<string, Promise<Rig>>(); private young = new Map<CharId, Promise<Cub>>();
  private rig(c: CharId, alt: boolean, echo: boolean, copy = '') {
    const k = `${c}${alt ? ' alt' : ''}${echo ? ' echo' : ''}${copy}`; let r = this.rested.get(k);
    if (!r) { r = Rig.create(c, alt, echo); r.catch(() => this.rested.delete(k)); } this.rested.delete(k); this.rested.set(k, r); return r;
  }
  private cub(c: CharId) { let r = this.young.get(c); if (!r) { r = Cub.create(c); r.catch(() => this.young.delete(c)); } this.young.delete(c); this.young.set(c, r); return r; }
  /** Fetches everything for a pair of beasts and answers with the act of placing them, so that nothing on screen changes before all of it is here. */
  async fighters(a: CharId, b: CharId, o: { alt: boolean; echo: boolean; dex: boolean; full: boolean }) {
    // Three cubs watch: those of both fighters first, then the next ones in line.
    const seats = o.dex ? [a] : [...new Set([a, b, ...CAST])].slice(0, 3).sort((x, y) => CAST.indexOf(x) - CAST.indexOf(y));
    const [cubs, one, two, three] = await Promise.all([Promise.all(seats.map((c) => this.cub(c))), this.rig(a, false, false), this.rig(b, o.alt && !o.echo, o.echo, a === b && !o.alt ? ' second' : ''), o.dex ? this.rig(a, false, false, ' third') : null]);
    if (o.full || o.dex) await Promise.all([one, two, three].map((r) => r?.full()));
    return () => {
      for (const r of [...this.rigs, this.crown, ...this.cubs]) r?.group.removeFromParent();
      this.rigs = [one, two]; this.crown = three; this.cubs = cubs; for (const c of cubs) c.fluff(this.level < 2);
      for (const r of [one, two, three]) r?.reset(); for (const r of [one, two, three, ...cubs]) if (r) this.scene.add(r.group);
      if (o.dex) { two.show(1); three!.show(2); }   // the bestiary shows one figure for each stage
      this.sweep();
    };
  }
  /** Nanotech bodies of those in the menu are fetched while the player is still choosing. */
  ahead() { for (const r of this.rigs) r.full().catch(() => {}); }
  private sweep() {
    const spare = <K, T extends { char: CharId; dispose(): void }>(m: Map<K, Promise<T>>, most: number, used: (T | null)[]) => {
      for (const [k, q] of [...m]) { if (m.size <= most) return; void q.then((r) => { if (used.includes(r) || !m.has(k) || m.size <= most) return; m.delete(k); r.dispose(); if (r instanceof Rig && ![...m.keys()].some((x) => String(x).split(' ')[0] === r.char)) forget(r.char); }, () => {}); }
    };
    spare(this.rested, 6, [...this.rigs, this.crown]); spare(this.young, 6, this.cubs);
  }
  /** Later stages are prepared before the fight, so that the first evolution does not stutter. */
  warm(ground?: Ground) { this.peril.show(ground); this.peril.warm(true); for (const r of this.rigs) r.reveal(true); if (this.useBloom) this.post.render(); else this.renderer.render(this.scene, this.cam); for (const r of this.rigs) r.reveal(false); this.peril.warm(false); }
  /** Called once for every tick of the simulation, so that a slow screen misses no effect. */
  events(w: World) { this.happen(w); this.play(w); const holy = rite(w); if (holy) this.ascend(w, holy); }
  /** Turns this tick's simulation events into pictures. */
  private happen(w: World) {
    const { fx } = this; this.peril.show(w.hazard?.ground);
    if (w.hazard?.ground === 'mere' && w.tick % 3 === 0) for (const f of w.f) if (f.y === 0 && Math.abs(f.vx) > 9 && ['idle', 'crouch', 'guard', 'hit', 'blockstun', 'down', 'attack', 'back'].includes(f.state) && inStrip(w.hazard, f.x, STAGE)) fx.skid(f.x * MM, f.vx);
    for (const e of w.events) {
      if (e.type === 'hit' && w.f[e.by].move === 'super' && kin(w.f[e.by].char) === 'lynx' && w.f[e.by].state === 'attack') {
        const f = w.f[e.by]; if (e.heavy) { fx.charge(e.x * MM, e.y * MM, true); fx.debris(e.x * MM, 10); this.bolt = 1; } else fx.cut(e.x * MM, f.facing, f.nth, e.y * MM);
      }
      else if (e.type === 'rimed') { fx.shock(e.x * MM, e.y * MM, PALETTE.frost.core, 1.5, .3); fx.splinters(e.x * MM, e.y * MM, 10, 0, 4); }
      else if (e.type === 'bind') { const v = w.f[1 - e.by]; fx.shackle(v.x * MM, v.y * MM, (BOUND + 8) / 60); this.punch = Math.max(this.punch, .7); this.shake = Math.max(this.shake, .18); }
      else if (e.type === 'mirror') { fx.pane(e.x * MM, e.y * MM, w.f[e.by].facing); this.punch = Math.max(this.punch, 1); this.bolt = Math.max(this.bolt, .6); this.shake = Math.max(this.shake, .12); }
      if (e.type === 'hit') {
        const pw = e.heavy ? Math.min(1.25, .55 + e.damage / 160) : .22;
        const v = w.f[1 - e.by], up = (e.y - v.y) / CHARS[v.char].height; const b = this.rigs[1 - e.by].blow; b.zone = w.f[e.by].move === 'throw' ? 3 : up > .54 ? 0 : up > .34 ? 1 : 2; b.hard = e.heavy; b.side = -b.side;
        fx.impact(e.x * MM, e.y * MM, e.element, pw, e.dir); this.rigs[1 - e.by].hitFlash(this.opt.flash ? .5 : .2, e.heavy ? .14 : .07);
        if (e.heavy) for (const c of this.cubs) c.hop();
        this.shake = Math.max(this.shake, pw * .24); if (e.heavy) { this.punch = Math.max(this.punch, pw * .5); if (e.damage > 90) { if (e.element === 'frost') fx.splinters(e.x * MM, e.y * MM, 14, e.dir, 7); else fx.debris(e.x * MM, 9); } }
      } else if (e.type === 'block' || e.type === 'armor') { fx.block(e.x * MM, e.y * MM); this.shake = Math.max(this.shake, .05); }
      else if (e.type === 'parry') { fx.parry(e.x * MM, e.y * MM); this.punch = Math.max(this.punch, .9); this.shake = Math.max(this.shake, .08); }
      else if (e.type === 'break') { fx.shatter(e.x * MM, e.y * MM, '#ff8a4a'); this.shake = .3; this.punch = .7; }
      else if (e.type === 'string') { const q = PALETTE[CHARS[w.f[e.by].char].element]; fx.shatter(e.x * MM, e.y * MM, q.mid); fx.shock(e.x * MM, e.y * MM, q.core, 3.1, .42); fx.shock(e.x * MM, .05, q.mid, 3, .5, true); this.punch = Math.max(this.punch, 1); this.shake = Math.max(this.shake, .26); if (kin(w.f[e.by].char) === 'lynx') this.bolt = Math.max(this.bolt, .7); for (const c of this.cubs) c.hop(2.4); }
      else if (e.type === 'burst') { fx.shatter(e.x * MM, e.y * MM, PALETTE[CHARS[w.f[e.by].char].element].mid); this.shake = .24; this.punch = .6; }
      else if (e.type === 'wall') { const x = e.x * MM; fx.shatter(x, e.y * MM, '#8fd0ff'); fx.debris(x, 14); fx.dust(x, 10); this.shake = .36; this.rigs[e.by].hitFlash(.3, .12); }
      else if (e.type === 'land') { const f = w.f[e.by], x = f.x * MM; if (f.state === 'attack' && f.move === 'dive') { const el = CHARS[f.char].element; fx.crater(x + (el !== 'ember' ? f.facing * .4 : 0), el); this.shake = Math.max(this.shake, el === 'ember' ? .34 : .16); if (el === 'ember') this.punch = Math.max(this.punch, .35); } else if (kin(f.char) === 'drake') { fx.dust(x, 13, 1.5); fx.debris(x, 3); this.shake = Math.max(this.shake, .07); } else fx.dust(x, 6); }
      else if (e.type === 'jump') fx.dust(w.f[e.by].x * MM, kin(w.f[e.by].char) === 'drake' ? 9 : 5, .8);
      else if (e.type === 'dash') fx.dust(w.f[e.by].x * MM, 7, 1.3);
      else if (e.type === 'fall') { const x = w.f[e.by].x * MM, big = kin(w.f[e.by].char) === 'drake'; fx.dust(x, big ? 22 : 12, big ? 2 : 1.4); fx.debris(x, big ? 11 : 4); if (big) fx.shock(x, .05, '#cdb8a6', 1.7, .3, true); this.shake = Math.max(this.shake, big ? .26 : .13); }
      else if (e.type === 'shotEnd') { fx.impact(e.x * MM, e.y * MM, CHARS[w.f[e.by].char].element, .3, 1); if (e.y < 120) { const c = PALETTE[CHARS[w.f[e.by].char].element].mid; fx.shock(e.x * MM, .05, c, 1.5, .3, true); fx.scar(e.x * MM, .1, .9, .2, c, .8); fx.debris(e.x * MM, 4); } }
      else if (e.type === 'surge' && w.f[e.by].form === 2) { this.stage.dramaColor.value.set('#ffd98a'); this.shake = .12; this.told = 0; fx.dust(w.f[e.by].x * MM, 10, 1.4); }
      else if (e.type === 'surge') { this.stage.dramaColor.value.set(w.f[e.by].form === 2 ? '#ffd98a' : PALETTE[CHARS[w.f[e.by].char].element].deep); const f = w.f[e.by], p = PALETTE[CHARS[f.char].element]; this.shake = .2; fx.shock(f.x * MM, .05, p.mid, 4.5, .6, true); fx.shock(f.x * MM, 1.4, p.core, 3, .4); fx.debris(f.x * MM, 16); fx.dust(f.x * MM, 16, 2); }
      else if (e.type === 'roar') { const f = w.f[e.by], p = PALETTE[CHARS[f.char].element]; this.shake = .1; fx.shock(f.x * MM, .06, p.mid, 3.2, .7, true); fx.dust(f.x * MM, 12, 1.6); }
      else if (e.type === 'beat') this.beat(w, e);
      else if (e.type === 'omen' || e.type === 'erupt' || e.type === 'scald') { const q = this.peril.event(e, fx); this.shake = Math.max(this.shake, q.shake); this.punch = Math.max(this.punch, q.punch); this.bolt = Math.max(this.bolt, q.bolt); if (e.type === 'scald' && !e.blocked) this.rigs[e.on].hitFlash(this.opt.flash ? .5 : .2, .12); if (e.type === 'erupt') for (const c of this.cubs) c.hop(2.6); }
      else if (e.type === 'super') { const f = w.f[e.by], q = PALETTE[CHARS[f.char].element]; this.stage.dramaColor.value.set(q.deep); this.shake = Math.max(this.shake, .12); this.punch = Math.max(this.punch, .4); fx.shock(f.x * MM, f.y * MM + 1.2, q.mid, 2.6, .45); if (!f.y) { fx.shock(f.x * MM, .05, q.mid, 3.6, .5, true); fx.dust(f.x * MM, 10, 1.4); } }
      else if (e.type === 'finale') this.stage.dramaColor.value.set(PALETTE[CHARS[w.f[e.by].char].element].deep);
      else if (e.type === 'ko') { for (const c of this.cubs) c.hop(3.6); this.punch = 1; this.shake = .4; }
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i], m = moveOf(f), el = CHARS[f.char].element, x = f.x * MM, y = f.y * MM, heavy = kin(f.char) === 'drake', big = heavy ? 1.3 : 1;
      if (f.state === 'taunt' && f.t > 12 && w.tick % 2 === 0) fx.aura(x, y, 2 * big, el, false);
      if (f.surge > 0 && w.tick % 2 === 0) fx.aura(x, y, 2.2 * big, el, f.state === 'surging');
      if (f.rime && !w.sceneOn && w.tick % (22 - f.rime * 6) === 0) fx.aura(x, y, 1.9, 'frost', f.rime > 2);
      if (kin(f.char) === 'crane' && f.form === 2 && f.state !== 'surging' && w.tick % 3 === 0) fx.sky(x, y, w.tick % 24 === 0);
      if (m?.cost && w.freeze && w.freezeBy === i) {
        // The world is still; only the element moves.
        const r = this.rigs[i]; if (el === 'storm') { if (w.freeze % 5 === 0) fx.charge(x, y + 1.1); if (w.freeze % 2) fx.aura(x, y, 2, el, true); }
        else if (el === 'frost') { if (w.freeze % 2) fx.aura(x, y, 2.5, el, true); fx.gather(r.core, el, (HUSH - w.freeze) / HUSH); if (w.freeze % 6 === 0) fx.shock(x, .05, PALETTE.frost.mid, 2.6, .5, true); }
        else { fx.inhale(r.mouth, r.core, f.facing, .3 + (HUSH - w.freeze) / HUSH * .6); if (w.freeze % 2) fx.aura(x, y, 2.6, el, true); if (m.id === 'super') fx.sun(x + f.facing * .1, 3.3, (HUSH - w.freeze) / HUSH * .5); }
      }
      if (!m || w.hitstop || w.freeze) continue;
      const st = stageOf(m, f.t);
      if (f.t === m.startup && m.heavy && ['heavy', 'lift', 'sweep', 'airHeavy', 'crown', 'hook', 'tail', 'butt', 'wing', 'whirl', 'reply'].includes(m.id)) {
        const [dy, tilt] = m.id === 'sweep' ? [.3, -.3] : m.id === 'lift' ? [1.7, 1] : m.id === 'crown' || m.id === 'butt' ? [1.6, -1.1] : m.id === 'tail' ? [.95, -.12] : m.id === 'hook' ? [1.5, .25] : [1.4, 0];
        fx.arc(x + f.facing * .35 * big, y + dy * big, f.facing, 1.3 * big, tilt, el);
      }
      if (st === 1 && ['rush', 'rise'].includes(m.id) && el !== 'frost') { fx.trail(x, y + 1.2, el); fx.trail(x, y + .8, el); }
      if (el === 'frost') { this.cold(w, i, f, m, st, x, y); if (m.id !== 'finale') continue; }
      if (m.id === 'rush' && kin(f.char) === 'drake') {
        // Claws tear the ground, every stride thumps, a missed charge ploughs to a stop.
        const back = x - f.facing * .7;
        if (f.t === 3 || f.t === 6) { fx.debris(back, 5); fx.dust(back, 6, .8); }
        else if (st === 1 && f.t % 6 === 0) { fx.dust(back, 7, 1.1); fx.debris(back, 3); this.shake = Math.max(this.shake, .09); }
        else if (st === 2 && !f.touched && f.t === m.startup + m.active) { fx.dust(x + f.facing * .5, 14, 1.4); fx.debris(x + f.facing * .5, 8); }
      }
      if (m.id === 'rise' && kin(f.char) === 'drake' && f.t === m.startup) {
        fx.stomp(x + f.facing * .75, f.facing); this.shake = .34; this.punch = Math.max(this.punch, .35);
      }
      if (m.id === 'dive' && f.y > 0) {
        if (kin(f.char) === 'drake') { if (f.t > 5) fx.wheel(x, y + 1.1, f.facing); }
        else if (f.t === m.startup) { fx.shock(x, y + 1, PALETTE.storm.mid, 1.5, .24); fx.spray(x, y + 1, 12, PALETTE.storm.mid, 6, 0, .3); } else if (st === 1 && w.tick % 2 === 0) fx.heel(this.rigs[i].foot, f.facing);
      }
      if (m.id === 'shot' && kin(f.char) === 'drake') {
        const r = this.rigs[i]; if (f.t > 3 && f.t < m.startup - 1) fx.inhale(r.mouth, r.core, f.facing, (f.t / m.startup) * .55);
        else if (f.t === m.startup + 1) { fx.muzzle(r.mouth, f.facing); this.shake = Math.max(this.shake, .1); }
      }
      // Blows of the strings: lightning gathers in two paws, fire in one palm, a foot cracks the floor.
      if (m.id === 'fang') {
        if (f.t < m.startup) { if (f.t % 3 === 1) fx.charge(x - f.facing * .1, y + 1); }
        else if (f.t === m.startup) { const at = x + f.facing * 1.35; fx.shock(at, 1.35, PALETTE.storm.mid, 1.9, .28); fx.spray(at, 1.35, 16, PALETTE.storm.mid, 9, 0, .34); this.bolt = Math.max(this.bolt, .5); }
      }
      if (m.id === 'blast') {
        const r = this.rigs[i], palm = this.palm.set(x + f.facing * 1.45, 1.5, .25);
        if (f.t < m.startup - 1) fx.inhale(this.palm.set(x - f.facing * .75, 1.35, .3), r.core, -f.facing, f.t / m.startup * .5);
        else if (f.t === m.startup) { fx.muzzle(palm, f.facing); fx.shock(palm.x, palm.y, PALETTE.ember.mid, 2.2, .3); fx.dust(x - f.facing * .5, 9, 1.3); this.shake = Math.max(this.shake, .16); }
      }
      if (m.id === 'stamp' && f.t === m.startup) { const at = x + f.facing * .95; fx.dust(at, 9, 1.1); fx.debris(at, 5); fx.shock(at, .05, PALETTE.ember.mid, 1.5, .26, true); this.shake = Math.max(this.shake, .13); }
      if (m.id === 'flick' && f.t >= m.startup - 1 && f.t < m.startup + 3) fx.scrape(this.rigs[i].foot, f.facing, 'storm');
      if (m.id === 'tail' && f.t >= m.startup - 4 && f.t < m.startup + 7 && f.t % 2 === 0) fx.trail(this.tip.x, this.tip.y, el);
      if (m.id === 'sweep' && kin(f.char) === 'lynx' && f.t >= m.startup - 2 && f.t < m.startup + 7) fx.scrape(this.rigs[i].foot, f.facing, 'storm');
      if (m.id === 'sweep' && kin(f.char) === 'drake' && f.t >= m.startup - 4 && f.t < m.startup + 9) { fx.scrape(this.tip, f.facing); if (f.t === m.startup) this.shake = Math.max(this.shake, .1); }
      if (m.id === 'crown' && f.t === m.startup + 1) {
        const at = x + f.facing * 1.2; fx.dust(at, heavy ? 12 : 5, heavy ? 1.4 : .8); if (heavy) { fx.debris(at, 8); fx.shock(at, .05, PALETTE.ember.mid, 2.2, .35, true); this.shake = Math.max(this.shake, .2); }
      }
      if (m.id === 'trick' && !heavy) {
        if (f.t < m.startup) { if (f.t % 3 === 0) fx.charge(x, y + .9); this.stepped = x; }
        else if (f.t === m.startup + m.active) { fx.step(this.stepped, x, 1.1); this.shake = Math.max(this.shake, .1); } else if (st === 1) fx.trail(x, y + 1.1, el);
      }
      if (m.id === 'trick' && heavy) {
        const r = this.rigs[i]; if (f.t < m.startup - 1) fx.inhale(r.mouth, r.core, f.facing, (f.t / m.startup) * .7);
        else if (st === 1) { fx.breath(r.mouth, f.facing, x + f.facing * 2.4, .9); this.shake = Math.max(this.shake, .07); }
      }
      if (m.id === 'lunge') {
        if (!heavy) { if (f.t > 4 && f.t < m.startup + m.active) fx.scrape(this.rigs[i].foot, f.facing, 'storm'); }
        else if (f.t === 2 || f.t === 6) { fx.debris(x - f.facing * .6, 4); fx.dust(x - f.facing * .6, 6, .9); } else if (st === 1 && !f.touched) { fx.trail(x + f.facing * .5, 1.5, el); fx.dust(x - f.facing * .5, 2, 1); }
      }
      if (m.id === 'super' && heavy) {
        const k = f.t / m.startup; if (st === 0) { fx.sun(x + f.facing * (.1 + Math.max(0, k - .8) * 4), 3.3 - Math.max(0, k - .8) * 8, .5 + k * .5); this.shake = Math.max(this.shake, .04 + k * .06); }
        else if (f.t === m.startup) { fx.shock(x + f.facing, 1.4, PALETTE.ember.core, 3, .4); fx.dust(x - f.facing * .5, 16, 2); this.shake = Math.max(this.shake, .3); this.punch = Math.max(this.punch, .5); }
      }
      if (m.id === 'super' && !heavy && st === 1) fx.trail(x, y + 1.1, el);
      if (m.volley && m.volley.some(([t]) => t === f.t)) { fx.shock(x + f.facing * .5, y + 1, PALETTE.storm.mid, 1.4, .22); this.shake = Math.max(this.shake, .06); }
      if (m.id === 'comet' && heavy) {
        if (st === 0) { const r = this.rigs[i]; fx.inhale(r.mouth, r.core, f.facing, f.t / m.startup * .8); } else { fx.wheel(x + f.facing * .4, y + .9, f.facing); fx.trail(x, y + 1.3, el); fx.trail(x - f.facing * .3, y + 1.7, el); }
      }
      if (m.id === 'crater' && f.t === 1) { const at = x + f.facing * .5; fx.crater(at, el); fx.crash(at, el); for (const d of [-1, 1]) fx.stomp(at + d * .6, d); this.shake = .5; this.punch = 1; for (const c of this.cubs) c.hop(3); }
      if (m.id === 'finale' && !w.sceneOn) {
        const n = f.t - m.startup;
        if (st === 1 && kin(f.char) === 'lynx' && !f.touched) { if (n % 3 === 0) fx.cut(x, f.facing, n / 3, 1.1); fx.trail(x, y + 1.1, el); }
        if (st === 1 && kin(f.char) === 'drake' && !f.touched) { fx.fissure(x + f.facing * (1 + n * m.wave! * MM), f.facing, n === 0); this.shake = Math.max(this.shake, n ? .09 : .3); }
        if (st === 2 && f.touched && f.lastHit < f.t && n < 34 && f.t % 3 === 0) fx.aura(x, y, 2.2 * big, el, true);
      }
    }
  }
  /** Everything the ice crane does to the air and the floor. */
  private cold(w: World, i: 0 | 1, f: World['f'][0], m: NonNullable<ReturnType<typeof moveOf>>, st: number, x: number, y: number) {
    const { fx } = this, r = this.rigs[i], d = f.facing, c = PALETTE.frost, n = f.t - m.startup;
    if (m.id === 'rise') {
      const at = f.mark * MM; if (m.seek && f.t > m.startup - m.seek[0] && n < 0) fx.omen(at, 1 - -n / m.seek[0]);
      if (!n) { fx.column(at); this.shake = Math.max(this.shake, .26); this.punch = Math.max(this.punch, .35); }
    } else if (m.id === 'trick') {
      if (st < 2 && f.t % 3 === 0) fx.aura(x, y, 2.4, 'frost', false); if (f.t === 1) { fx.shock(x, .05, c.mid, 1.8, .5, true); fx.breathe(x, .1, 8, 0); }
    } else if (m.id === 'reply') { if (!n) { const at = x + d * 1.4; fx.arc(at - d * .5, 1.5, d, 2.1, .2, 'frost'); fx.line(x, x + d * 2.6, 1.45); this.shake = Math.max(this.shake, .16); } }
    else if (m.id === 'rush' || m.id === 'lunge') {
      if (f.t > 4 && n < m.active) { fx.scrape(r.foot, d, 'frost'); if (st === 1) { fx.scar(x - d * .3, .1, .8, .05, c.core, 1.4); fx.breathe(x - d * .4, .12, 1, -d); } } else if (st === 2 && !f.touched && n === m.active) { fx.skid(x + d * .4, d * 9); fx.breathe(x + d * .4, .15, 8, d); }
    } else if (m.id === 'pierce') { if (st === 0 && f.t % 3 === 0) fx.gather(r.mouth, 'frost', .3); else if (!n) { fx.line(x + d * .3, x + d * 2.3, 1.55); fx.shock(x + d * 2, 1.55, c.core, 1.9, .28); fx.scar(x, .1, 1.6, .06, c.mid, 1.2); this.shake = Math.max(this.shake, .14); } }
    else if (m.id === 'whirl') { if (n > -5 && n < 5) { fx.scrape(r.foot, d, 'frost'); const a = n * .9; fx.breathe(x + Math.cos(a), 1.2, 1, 0); fx.splinters(x + Math.cos(a) * 1.2, 1.4, 2, 0, 4); } if (!n) fx.shock(x, 1.3, c.mid, 2.5, .3); }
    else if (m.id === 'scrape' || m.id === 'sweep') { if (n > -3 && n < 6) { fx.scrape(r.foot, d, 'frost'); if (m.id === 'sweep') fx.scar(x + d * .5, .1, 1.3, .05, c.core, .9, Math.random() - .5); } }
    else if (m.id === 'crown') { if (n === 1) { const at = x + d * 1.3; fx.bloom(at, .8, 7, .3); fx.shock(at, .05, c.mid, 2.1, .34, true); fx.breathe(at, .2, 6, d); this.shake = Math.max(this.shake, .15); } }
    else if (m.id === 'shot') { if (st === 0 && f.t > 3) { fx.gather(r.hand, 'frost', f.t / m.startup * .3); } else if (n === 1) { fx.shock(x + d * .9, 1.4, c.mid, 1.1, .2); fx.splinters(x + d * .9, 1.4, 5, d, 5); } }
    else if (m.id === 'dive') { if (st === 1 && f.y > 0) { fx.trail(r.foot.x, r.foot.y, 'frost'); if (w.tick % 2 === 0) fx.breathe(x - d * .4, y + 1.4, 1, 0); } else if (!n) fx.shock(x, y + 1, c.mid, 1.5, .24); }
    else if (m.id === 'super') {
      if (!n) { fx.line(x, x + d * 3, 1.4); this.shake = Math.max(this.shake, .1); } if (st === 1 && f.t === f.lastHit + 1) { const h = 1.05 + (f.nth * .37 % .8); fx.line(x + d * .3, x + d * 2.4, h); this.bolt = Math.max(this.bolt, .3); }
    } else if (m.volley) { if (st < 2 && f.t % 2 === 0) fx.aura(x, y, 2.2, 'frost', true); if (m.volley.some(([t]) => t === f.t)) { fx.shock(x + d * .5, y + 1.2, c.mid, 1.1, .2); this.shake = Math.max(this.shake, .05); } }
    else if (m.id === 'finale' && st === 1 && !f.touched) { const at = x + d * (1 + n * m.wave! * MM); fx.bloom(at, .7, 3, .3); fx.scar(at, .05, .6, .3, c.core, 1.6, Math.random()); fx.breathe(at, .1, 2, d); this.shake = Math.max(this.shake, n ? .05 : .2); }
  }
  private stepped = 0; private acted = 0; private bolt = 0; private low = 0; private rise = .42;
  /** Pictures for the cues of a finale. */
  private beat(w: World, e: Extract<GameEvent, { type: 'beat' }>) {
    const { fx } = this, x = e.x * MM, y = e.y * MM, a = w.f[e.by], el = CHARS[a.char].element;
    if (e.id === 'leap') { fx.dust(x, 16, 1.7); fx.debris(x, 8); this.shake = Math.max(this.shake, .12); }
    else if (e.id === 'bolt') { fx.charge(x, y + 1.2, true); this.bolt = 1; this.shake = .2; }
    else if (e.id === 'dive') { this.punch = .5; this.bolt = 1; }
    else if (e.id === 'quake') { fx.pillar(x, 34, .8); for (const s of [-.75, -.4, .4, .8]) fx.spike(x + s, s < 0 ? -1 : 1, .75, 0, .5); fx.debris(x, 16); fx.shock(x, .05, PALETTE.ember.mid, 3, .45, true); this.shake = .24; }
    else if (e.id === 'roll') { fx.dust(x, 9, 1.1); this.shake = Math.max(this.shake, .07); }
    else if (e.id === 'hoist') { fx.dust(x, 8, 1); fx.debris(x, 4); this.shake = Math.max(this.shake, .08); }
    else if (e.id === 'slam') { fx.dust(x, 20, 1.9); fx.debris(x, kin(a.char) === 'drake' ? 18 : 9); fx.shock(x, .05, PALETTE[el].mid, kin(a.char) === 'drake' ? 3.4 : 2.6, .45, true); this.shake = kin(a.char) === 'drake' ? .42 : .3; this.punch = Math.max(this.punch, .6); }
    else if (e.id === 'hush') { fx.hush(x); this.shake = .1; }
    else if (e.id === 'pass') { const v = w.f[1 - e.by].x * MM; fx.line(v - w.sceneDir * 1.9, v + w.sceneDir * 1.9, 1.3); this.punch = Math.max(this.punch, .8); this.bolt = 1; }
    else if (e.id === 'crack') { fx.crackle(x, y + (Math.random() - .5) * .9); this.shake = Math.max(this.shake, .05); }
    else if (e.id === 'lift') { fx.breathe(x, y, 12, 0); fx.shock(x, Math.max(.05, y - .9), PALETTE.frost.mid, 1.7, .3, true); for (let i = 0; i < 3; i++) fx.plume(x, y, 'frost', 1.4); }
    else if (e.id === 'crash') { fx.crash(x, el); this.shake = .62; this.punch = 1.2; this.bolt = 1; for (const c of this.cubs) c.hop(3.4); }
  }
  /** Steady effects of a finale, once per tick of its score. */
  private play(w: World) {
    const t = w.sceneOn && w.sceneMove === 'finale' ? w.scene : 0; if (!t || t === this.acted) { if (!t) this.acted = 0; return; }
    this.acted = t; const { fx } = this, a = w.f[w.sceneBy], v = w.f[1 - w.sceneBy], ax = a.x * MM, ay = a.y * MM, vx = v.x * MM, rig = this.rigs[w.sceneBy];
    if (kin(a.char) === 'lynx') {
      const k = [7, 18, 27, 35, 42].indexOf(t); if (k >= 0) { fx.cut(vx, a.facing, k, 1 + (k % 2) * .25); this.bolt = .7; this.punch = Math.max(this.punch, .25); }
      if (t < 46) fx.trail(ax, 1, 'storm');
      if (t > 70 && t < 88 && t % 2) fx.trail(ax, ay + .8, 'storm');
      if (t > 88 && t < 104 && t % 4 === 0) { fx.charge(ax, ay + 1.2); this.bolt = .6; }
      if (t > 104) fx.fall(ax, ay + .4);
      return;
    }
    if (kin(a.char) === 'crane') {
      // Silence is mostly the absence of effects: a thin track, falling snow, one line, and then the ice around the other one.
      if (t < STILL[0] && t > 5) { fx.scar(ax - a.facing * .2, .1, .7, .035, PALETTE.frost.core, 1.8); if (t % 4 === 0) fx.breathe(ax, .1, 1, -a.facing); }
      if (t > STILL[0] && t < 120 && t % 3 === 0) fx.gather(this.palm.set(vx, 1.2, 0), 'frost', 0);
      if (t === 70) fx.shackle(vx, v.y * MM, 54 / 60); if (t === 74 || t === 78) fx.bloom(vx, 1.5 + (t - 74) * .15, 7, (124 - t) / 60);
      if (t === 119) fx.shock(ax, .05, PALETTE.frost.mid, 2.4, .4, true);
      return;
    }
    if (t < 26 && t % 7 === 0) { fx.dust(ax, 7, 1.1); this.shake = Math.max(this.shake, .06); }
    if (t === 40 || t === 58) { fx.arc(ax + a.facing * .9, ay + 1.2, a.facing, 1.9, -.5, 'ember'); fx.debris(vx, 14); fx.shock(vx, .05, PALETTE.ember.mid, 3, .4, true); if (t === 58) fx.pillar(vx, 16, .6); this.shake = Math.max(this.shake, .3); }
    if (t > 84 && t < 100) fx.inhale(rig.mouth, rig.core, a.facing, (t - 84) / 16);
    if (t >= 100 && t < 128) { fx.breath(rig.mouth, a.facing, vx, .9); this.shake = Math.max(this.shake, .08); this.bolt = Math.max(this.bolt, .55); }
    if (t >= 126) { fx.pillar(vx, 5, .3 + (t - 126) * .04); fx.debris(vx, 2); }
  }
  private told = 0;
  /** The ascension, moment by moment. */
  private ascend(w: World, t: number) {
    const { fx } = this, f = w.f[w.freezeBy], rig = this.rigs[w.freezeBy], el = CHARS[f.char].element, storm = el === 'storm', x = f.x * MM;
    if (t < this.told) this.told = 0;
    for (let i = this.told + 1; i <= t; i++) {
      if (i === 24) fx.beam(x, (BREAK - 24) / 60, (ASCEND - BREAK) / 60 * .7, storm ? '#c8ffee' : el === 'frost' ? '#ffd9d0' : '#ffd08a');
      if (i > 4 && i < BREAK - 4) fx.gather(rig.core, el, i / BREAK);
      if (i === 16 || i === 32 || i === 46 || i === 55) { const s = i === 32 ? 1 : i === 46 ? -1.5 : i === 16 ? -1 : 1.4; if (storm) { fx.fall(x + s * 1.1, .1); fx.shock(x + s * 1.1, .05, PALETTE.storm.mid, 1.3, .3, true); } else if (el === 'frost') { fx.bloom(x + s * 1.1, 1.1, 7, 1.1 - i * .012); fx.breathe(x + s * 1.1, .2, 6, 0); } else { fx.pillar(x + s * 1.1, 16, .75); fx.debris(x + s * 1.1, 4); } this.bolt = Math.max(this.bolt, .6); this.shake = Math.max(this.shake, .1); }
      if (i === BREAK) { fx.unfold(x, rig.core.y, el); this.bolt = 1; this.punch = 1.1; this.shake = .4; for (const c of this.cubs) c.hop(3.8); }
      if (i > BREAK && i < ASCEND - 8 && i % 2) fx.plume(x, rig.core.y, el);
      if (i === ASCEND - 3) { fx.shock(x, .05, '#ffd98a', 3.4, .45, true); fx.dust(x, 18, 1.7); this.shake = Math.max(this.shake, el === 'ember' ? .26 : .12); if (el === 'ember') fx.debris(x, 10); }
    }
    this.told = t;
  }
  private col = new THREE.Color();
  frame(w: World, ticks: number, dt: number, time: number, draw = true) {
    const [a, b] = w.f, // Poses keep snapping to the contact frame during hitstop; that is what sells the blow.
      run = w.freeze > 0 ? 0 : ticks;
    const after = w.f.some((f) => f.state === 'attack' && f.move === 'finale' && (!f.touched || f.t < 56)), cinema = w.sceneOn && w.sceneMove === 'finale', cine = w.freeze > 0 ? 1 : cinema ? .86 : after ? .7 : 0;
    this.stage.rays.value += ((w.freeze > 0 ? 1 : cinema || after ? 0 : this.stage.rays.value) - this.stage.rays.value) * Math.min(1, dt * 12);
    const hold = w.sceneOn && w.sceneMove === 'throw' && w.freeze === 0 ? grip(w.f[w.sceneBy].char, w.scene, w.sceneFrom) : undefined;
    const holy = rite(w); if (holy) this.stage.rays.value *= holy < BREAK ? .15 : .55;   // still air first, then the light breaks out
    this.drama += (cine - this.drama) * Math.min(1, dt * 14); this.stage.drama.value = this.drama;
    // The held body moves first, so that the hands can find it.
    for (const i of (hold && w.sceneBy === 0 ? [1, 0] : [0, 1]) as (0 | 1)[]) {
      const f = w.f[i];
      // In the finale freeze only the attacker keeps moving, into its charge pose.
      const own = w.freeze > 0 && w.freezeBy === i;
      this.rigs[i].update(f, own || holy ? ticks : run, time, this.col.set(f.form === 2 ? '#ffd884' : PALETTE[CHARS[f.char].element].mid), w.hitstop > 0, w.f[1 - i], own && holy ? holy : cinema && w.sceneBy === i ? w.scene : 0, hold && { ...hold, t: w.scene, by: w.sceneBy === i, char: w.f[w.sceneBy].char }, this.rigs[1 - i]);
      this.fx.swipe(i, this.rigs[i].blade(this.root, this.tip), this.root, this.tip, CHARS[f.char].element, ticks);
    }
    // A beaten echo goes back to sparks, and the sparks go to the winner.
    const lost = w.winner >= 0 && this.rigs[1 - w.winner].echo && w.f[w.winner].rounds >= w.wins ? 1 - w.winner : -1, fade = lost < 0 ? 0 : w.phase === 'end' ? 1 : w.phase === 'ko' ? Math.max(0, Math.min(1, (w.phaseT - 74) / 70)) : 0;
    if (lost >= 0) { this.rigs[lost].dissolve(fade); if (fade > 0 && fade < 1 && ticks) this.fx.motes(w.f[lost].x * MM, w.f[1 - lost].x * MM, CHARS[w.f[lost].char].element); }
    this.crown?.update({ ...b, x: 4150, form: 2 }, run, time + 1.3, this.col.set('#ffd884'), false);
    this.shake = Math.max(this.shake, this.peril.frame(w.hazard, w.freeze || w.sceneOn ? 0 : ticks, w.freeze ? 0 : dt, time, this.fx));
    this.fx.shots(w.shots); this.fx.update(w.hitstop > 0 ? dt * .35 : dt, time);

    const mid = ((a.x + b.x) / 2) * MM, gap = Math.abs(a.x - b.x) * MM, top = Math.max(a.y, b.y) * MM;
    let tx = Math.max(-4.2, Math.min(4.2, mid)), ty = 1.86 + Math.max(0, top - .5) * .3, tz = Math.max(10.4, 10.4 + (top - 1.6) * .5);
    // Classic framing: fighters under half the screen height, camera distance almost constant.
    tz = Math.max(tz, (gap + 2.3) / (.536 * this.cam.aspect));
    let rate = 6, turn = this.look.x * .018;
    let up = .42;
    if (holy) {
      // Low and close while the beast gathers, back and up with it, then a slow half turn around the open wings.
      const f = w.f[w.freezeBy], d = f.facing, far = Math.max(1, 1.45 / this.cam.aspect); tx = f.x * MM; rate = 7;
      if (holy < 28) { tx += d * .3; ty = 1.15; tz = 5.4 * far; turn = d * -.45; up = -.6; }
      else if (holy < BREAK) { ty = 2.0; tz = 7 * far; turn = d * -.2; up = -1.3; }
      else if (holy < 98) { ty = 2.45; tz = 7.6 * far; turn = d * (.1 + (holy - BREAK) * .009); up = -1.2; rate = 10; }
      else { ty = 1.7; tz = 8.8 * far; turn = d * .2; up = 0; rate = 9; }
    } else if (w.freeze > 0) { const f = w.f[w.freezeBy]; const cat = kin(f.char) === 'lynx' && f.state === 'attack', tall = kin(f.char) === 'crane' ? .25 : 0; tx = f.x * MM + f.facing * (cat ? .7 : .35); ty = (cat ? 1.05 : 1.6 + tall) + f.y * MM; tz = (cat ? 5.6 : 6.4) * (this.cam.aspect < 1 && f.state === 'attack' ? 1.75 : 1); rate = 13; turn = f.facing * -.34; if (f.y > 0) { ty += cat ? .75 : .25; tz *= 1.3; } if (!cat && f.move === 'super') { ty = 2.15; tz *= 1.28; } }
    else if (w.phase === 'ko' && w.winner >= 0 && w.phaseT > 80) { tx = w.f[w.winner].x * MM; ty = 1.5; tz = 7; rate = 3; turn = Math.sin((w.phaseT - 80) * .012) * .3; }
    if (hold) { tx = (a.x + b.x) / 2 * MM; ty = 1.6 + Math.max(0, hold.y - 1400) * MM * .22; tz = 8.4 * Math.max(1, 1.35 / this.cam.aspect); turn = w.sceneDir * -.16; rate = 7; }
    else if (cinema && w.freeze === 0) {
      // Each part of a finale has its own place for the camera; tall screens keep both beasts in the frame.
      const t = w.scene, f = w.f[w.sceneBy], v = w.f[1 - w.sceneBy], d = w.sceneDir, far = Math.max(1, 1.5 / this.cam.aspect), vx = v.x * MM, ax = f.x * MM; rate = 9;
      if (kin(f.char) === 'lynx') {
        if (t < 46) { tx = vx; ty = 1.3; tz = 6.6 * far; turn = d * (.42 - t * .018); up = -.35; }
        else if (t < 70) { tx = vx + d * .2; ty = 1.5 + v.y * MM * .55; tz = 7.6 * far; turn = d * -.3; up = -.7; rate = 8; }
        else if (t < 105) { tx = (ax + vx) / 2; ty = Math.max(1.6, (f.y * .72 + v.y * .28) * MM + 1.75); tz = 7.8 * far; turn = d * (-.3 + (t - 70) * .012); up = -1.3; rate = 12; }
        else { tx = vx; ty = 1.8 + f.y * MM * .62; tz = 9 * far; turn = d * .12; up = -.6; rate = 16; }
      } else if (kin(f.char) === 'crane') {
        // Close and motionless while he waits; far away for the one thing that happens; close again on the frozen one.
        if (t < STILL[0]) { tx = (ax + vx) / 2; ty = 1.7; tz = 7.6 * far; turn = d * -.3; up = -.5; rate = 7; }
        else if (t < STILL[1]) { const k = (t - STILL[0]) / (STILL[1] - STILL[0]); tx = ax + d * (.55 + k * .15); ty = 1.95 + k * .1; tz = (5.4 - k * 1.1) * far; turn = d * -.42; up = -.35; rate = 9; }
        else if (t < 80) { tx = vx; ty = 1.6; tz = 8.6 * far; turn = 0; up = -.3; rate = 24; }
        else if (t < 118) { tx = vx + d * .35; ty = 1.4; tz = (6.4 - (t - 80) * .02) * far; turn = d * (.36 - (t - 80) * .006); up = -.4; rate = 7; }
        else { tx = (ax + vx) / 2; ty = 1.8; tz = 8.4 * far; turn = d * .16; up = -.4; rate = 14; }      } else if (t < 48) { tx = (ax + vx) / 2; ty = 1.55 + v.y * MM * .3; tz = 7.6 * far; turn = d * -.3; up = -.5; }
      else if (t < 70) { tx = vx - d * .35; ty = 1.1; tz = 6 * far; turn = d * (-.3 + (t - 48) * .014); up = .5; }
      else if (t < 86) { tx = (ax + vx) / 2; ty = 1.85; tz = 8.8 * far; turn = d * -.3; up = -.3; }
      else if (t < 100) { tx = ax + d * .5; ty = 1.7; tz = 5.6 * far; turn = d * -.55; up = -.5; }
      else { tx = (ax + vx) / 2; ty = 1.6; tz = 8 * far; turn = d * (-.55 + (t - 100) * .008); up = 0; rate = 7; }
    } else if (after && w.f[w.sceneBy].touched && w.phase === 'fight') { ty = 1.7; tz = Math.max(tz, 9.4); rate = 5; }
    if (this.cam.aspect < 1) up = Math.max(up, w.f[0].y + w.f[1].y > 3000 ? -.4 : .6);   // a tall screen sees too much rock from below
    this.rise += (up - this.rise) * (1 - Math.exp(-8 * dt));
    if (this.opt.menu) { const wide = this.cam.aspect > 1; tz = wide ? 10.4 : 19; ty = wide ? .62 : 1; tx = 0; }
    else if (w.phase === 'intro' && w.round === 1 && w.phaseT < ENTRANCE) {
      // Entrances: low, close, one fighter at a time.
      const f = w.f[w.phaseT < 76 ? 0 : 1], k = (w.phaseT % 70) / 70; tx = f.x * MM + f.facing * (.5 - k * .3); ty = 1.45; tz = (this.cam.aspect < 1 ? 10 : 5.6) - k * .6; rate = 11; turn = f.facing * (-.42 + k * .3);
    } else if (w.phase === 'ko' && w.phaseT < 34 && w.winner >= 0) { const v = w.f[1 - w.winner]; tx = v.x * MM; ty = 1.4 + v.y * MM * .5; tz = this.cam.aspect < 1 ? 11 : 6.4; rate = 12; turn = v.facing * .4; }
    if (this.opt.dex) { const wide = this.cam.aspect > 1; tz = wide ? Math.max(12.6, 22 / this.cam.aspect) : 17; ty = wide ? .62 : 1.6; tx = wide ? .35 : [-4.4, -2.1, .95, 4.1][this.opt.focus]; }
    this.cubs.forEach((c, i) => {
      // The two who are not fighting watch from the back; the third place is by the left edge.
      const show = this.opt.dex === c.char, side = i === 1 ? 1 : -1, x = [-3.05, 3.05, -4.75][i];
      c.group.position.x = show ? -4.3 : x; c.group.position.z = show ? .3 : i === 2 ? -3.5 : -2.9; c.group.rotation.y = show ? -.5 : i === 1 ? -2.2 : -.95;
      c.update(dt, time, show ? 2 : this.look.x * side * -1);
    });
    if (this.opt.menu || this.opt.dex) turn = 0;
    const k = 1 - Math.exp(-rate * dt); this.orbit += (turn - this.orbit) * Math.min(1, k * .7);
    this.look.x += (tx - this.look.x) * k; this.look.y += (ty - this.look.y) * k; this.pos.z += (tz - this.pos.z) * k; this.pos.x = this.look.x; this.pos.y += (Math.max(.22, ty + this.rise) - this.pos.y) * k;
    this.shake *= Math.exp(-dt * 9); this.punch *= Math.exp(-dt * 8);
    const s = this.opt.shake ? this.shake : 0, sx = Math.sin(time * 91) * s, sy = Math.cos(time * 77) * s;
    const far = this.pos.z - (this.opt.shake ? this.punch : 0);
    this.cam.position.set(this.pos.x + Math.sin(this.orbit) * far + sx, this.pos.y + sy, Math.cos(this.orbit) * far); this.cam.lookAt(this.look.x + sx * .6, this.look.y + sy * .6, 0);
    // Tall screens: slide the picture up, clear of the menu, without sinking the camera.
    const tall = this.opt.menu && this.cam.aspect <= 1, asp = this.cam.aspect;
    if (tall) this.cam.setViewOffset(asp, 1, 0, .27, asp, 1); else if (this.cam.view?.enabled) this.cam.clearViewOffset();
    this.sun.position.x = this.look.x - 3.5; this.sun.target.position.set(this.look.x, 0, 0); this.sun.target.updateMatrixWorld();
    // Lightning and furnace light the fighters through the rim lamps, which costs nothing extra.
    this.bolt *= Math.exp(-dt * 7); this.low += ((cinema ? 1 : 0) - this.low) * Math.min(1, dt * 8);
    const air = LANDS[this.stage.place!].air, fire = CHARS[w.f[w.sceneBy].char].element === 'ember', blaze = this.opt.flash ? this.bolt : this.bolt * .35;
    this.sun.intensity = air.sun[1] * (1 - this.low * .5) + blaze * (fire ? 2 : 1.4);
    this.rims[0].intensity = air.rift[1] + this.low * 2.2 + (fire ? 0 : blaze * 9); this.rims[1].intensity = air.kick[1] + (fire ? blaze * 9 + this.low * 2 : 0);
    this.stage.update(time, dt, this.look.x, this.orbit); this.split.value = this.opt.shake ? this.punch * .022 : 0;
    this.cool -= dt;
    if (this.cool < 0) { this.cool = .045; LANDS[this.stage.place!].weather(this.fx, this.look.x); }

    if (!draw) return;
    // Weak devices drop resolution first, then glow.
    this.slow = dt > .024 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 80 && this.auto && this.level < 4 && !navigator.webdriver) { this.slow = 0; this.quality(this.level + 1, true); this.onslow(this.level); }
    if (this.useBloom) this.post.render(); else this.renderer.render(this.scene, this.cam);
  }
}
