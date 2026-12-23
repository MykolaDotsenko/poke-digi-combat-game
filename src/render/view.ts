import * as THREE from 'three/webgpu';
import { float, fract, length, mix, pass, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { CHARS } from '../sim/chars';
import type { CharId, World } from '../sim/types';
import { ENTRANCE, moveOf, stageOf } from '../sim/world';
import { Cub } from './cub';
import { Fx, PALETTE } from './fx';
import { MM, Rig, statue } from './rig';
import type { Place } from '../journey';
import { FIRES, RODS, Stage } from './stage';

export interface ViewOptions { shake: boolean; flash: boolean; /** the menu shares the screen with the fighters */ menu: boolean; /** which growth line the bestiary shows */ dex: CharId | null; /** stage the bestiary looks at on tall screens */ focus: number }

export class View {
  readonly renderer: THREE.WebGPURenderer;
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 16 / 9, .1, 200);
  private root = new THREE.Vector3(); private tip = new THREE.Vector3();
  private stage = new Stage(); private fx = new Fx(); private rigs: Rig[] = []; private cubs: Cub[] = []; private crown: Rig | null = null;
  private post!: THREE.RenderPipeline; private useBloom = true;
  private look = new THREE.Vector3(0, 1.6, 0); private pos = new THREE.Vector3(0, 2, 11);
  private orbit = 0; private shake = 0; private punch = 0; private drama = 0; private sun: THREE.DirectionalLight; private slow = 0; private ratio = 1;
  private split = uniform(0); private cool = 0; private skies: Partial<Record<Place, THREE.Texture>> = {}; private sky: THREE.HemisphereLight; private rims: THREE.DirectionalLight[];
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
    this.scene.add(this.stage.group, this.fx.group, this.sun, this.sun.target, rift, kick, sky); this.scene.environmentIntensity = .5;
    this.ready = Promise.all([this.renderer.init(), this.stage.ready, statue('zivra'), statue('kordrak')]).then(([, , z, k]) => {
      this.stage.guardians([z, k]); this.stage.lit([this.sun, sky]); this.fx.warm(); this.light('temple');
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
  /** Moves the fight to another place: scenery, light and reflections. */
  async go(p: Place) { if (this.stage.place === p) return; await this.stage.go(p); this.light(p); }
  private light(p: Place) {
    const m = p === 'meadow', c = (l: THREE.Light, h: string, k: number) => { l.color.set(h); l.intensity = k; };
    c(this.sun, m ? '#ffd9a0' : '#ffe4c8', m ? 4.6 : 4.2); c(this.sky, m ? '#a9b8dc' : '#8a86c8', m ? .5 : .32); this.sky.groundColor.set(m ? '#4a4420' : '#4a2a22');
    c(this.rims[0], m ? '#9fc0ff' : '#8aa0ff', m ? 2.8 : 2.6); c(this.rims[1], m ? '#ffc66a' : '#ffa055', m ? 3.6 : 4.4); (this.scene.fog as THREE.Fog).color.set(m ? '#7c7466' : '#3a2338');
    this.scene.environment = this.skies[p] ??= this.environment(p);
  }
  /** Reflections for metal and wet hide, painted from the same sky. */
  private environment(p: Place) {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.renderer);
    const wall = (c: string, k: number, x: number, y: number, z: number, w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#1a1226');
    const u: any = uv(), far = new THREE.Mesh(new THREE.PlaneGeometry(44, 17.6), new THREE.MeshBasicNodeMaterial()); far.material.colorNode = texture(this.stage.backdrop[p], u).rgb.pow(vec3(2.2, 2.2, 2.2)).mul(3.4); far.position.set(0, 3, -13); s.add(far);
    wall('#58c8ff', 5, 5, 5, -7, 1.6, 7); wall('#ffd8b0', 4.5, -5, 7, 6, 5, 3); wall('#ff5a28', 3, -9, 1, 0, 3, 3); wall('#3a2c40', 1, 0, -7, 0, 20, 20);
    return pm.fromScene(s, .03).texture;
  }
  /** 0 = everything, 4 = the plainest picture that still looks right. */
  private level = 0; private auto = true; onslow = (_: number) => {};
  quality(level: number, auto: boolean) { this.level = level; this.auto = auto; this.slow = 0; this.ratio = [1, .8, .64, .52, .45][level]; this.useBloom = level < 3; for (const c of this.cubs) c.fluff(level < 2); this.stage.lush(level < 2 ? 1 : level < 4 ? .55 : .25); this.resize(); }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 2) * this.ratio); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  async fighters(a: CharId, b: CharId, alt = a === b, echo = false) {
    if (!this.cubs.length) { this.cubs = await Promise.all([Cub.create('zivra'), Cub.create('kordrak')]); for (const c of this.cubs) { this.scene.add(c.group); c.fluff(this.level < 2); } }
    for (const r of this.rigs) this.scene.remove(r.group);
    this.rigs = await Promise.all([Rig.create(a, false), Rig.create(b, alt && !echo, echo)]);
    for (const r of this.rigs) this.scene.add(r.group);
    // The bestiary needs a third figure for the divine stage.
    if (this.crown) this.scene.remove(this.crown.group);
    this.crown = null;
    if (this.opt.dex) { const [, two] = this.rigs, three = await Rig.create(a, false); two.show(1); three.show(2); this.crown = three; this.scene.add(three.group); }
  }
  /** Turns this tick's simulation events into pictures. */
  events(w: World) {
    const { fx } = this;
    for (const e of w.events) {
      if (e.type === 'hit') {
        const pw = e.heavy ? Math.min(1.25, .55 + e.damage / 160) : .22;
        const v = w.f[1 - e.by], up = (e.y - v.y) / CHARS[v.char].height; this.rigs[1 - e.by].struck = up > .54 ? 0 : up > .34 ? 1 : 2;
        fx.impact(e.x * MM, e.y * MM, e.element, pw, e.dir); this.rigs[1 - e.by].hitFlash(this.opt.flash ? .5 : .2, e.heavy ? .14 : .07);
        if (e.heavy) for (const c of this.cubs) c.hop();
        this.shake = Math.max(this.shake, pw * .24); if (e.heavy) { this.punch = Math.max(this.punch, pw * .5); if (e.damage > 90) fx.debris(e.x * MM, 9); }
      } else if (e.type === 'block' || e.type === 'armor') { fx.block(e.x * MM, e.y * MM); this.shake = Math.max(this.shake, .05); }
      else if (e.type === 'parry') { fx.parry(e.x * MM, e.y * MM); this.punch = Math.max(this.punch, .9); this.shake = Math.max(this.shake, .08); }
      else if (e.type === 'break') { fx.shatter(e.x * MM, e.y * MM, '#ff8a4a'); this.shake = .3; this.punch = .7; }
      else if (e.type === 'burst') { fx.shatter(e.x * MM, e.y * MM, PALETTE[CHARS[w.f[e.by].char].element].mid); this.shake = .24; this.punch = .6; }
      else if (e.type === 'wall') { const x = e.x * MM; fx.shatter(x, e.y * MM, '#8fd0ff'); fx.debris(x, 14); fx.dust(x, 10); this.shake = .36; this.rigs[e.by].hitFlash(.3, .12); }
      else if (e.type === 'land') fx.dust(w.f[e.by].x * MM, 6);
      else if (e.type === 'jump') fx.dust(w.f[e.by].x * MM, 5, .7);
      else if (e.type === 'dash') fx.dust(w.f[e.by].x * MM, 7, 1.3);
      else if (e.type === 'fall') { fx.dust(w.f[e.by].x * MM, 14, 1.6); fx.debris(w.f[e.by].x * MM, 6); this.shake = Math.max(this.shake, .16); }
      else if (e.type === 'shotEnd') fx.impact(e.x * MM, e.y * MM, CHARS[w.f[e.by].char].element, .3, 1);
      else if (e.type === 'surge') { this.stage.dramaColor.value.set(w.f[e.by].form === 2 ? '#ffd98a' : PALETTE[CHARS[w.f[e.by].char].element].deep); const f = w.f[e.by], p = PALETTE[CHARS[f.char].element]; this.shake = .2; fx.shock(f.x * MM, .05, p.mid, 4.5, .6, true); fx.shock(f.x * MM, 1.4, p.core, 3, .4); fx.debris(f.x * MM, 16); fx.dust(f.x * MM, 16, 2); }
      else if (e.type === 'roar') { const f = w.f[e.by], p = PALETTE[CHARS[f.char].element]; this.shake = .1; fx.shock(f.x * MM, .06, p.mid, 3.2, .7, true); fx.dust(f.x * MM, 12, 1.6); }
      else if (e.type === 'finale') this.stage.dramaColor.value.set(PALETTE[CHARS[w.f[e.by].char].element].deep);
      else if (e.type === 'ko') { for (const c of this.cubs) c.hop(3.6); this.punch = 1; this.shake = .4; }
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i], m = moveOf(f), el = CHARS[f.char].element, x = f.x * MM, y = f.y * MM, big = f.char === 'kordrak' ? 1.3 : 1;
      if (f.state === 'taunt' && f.t > 12 && w.tick % 2 === 0) fx.aura(x, y, 2 * big, el, false);
      if (f.surge > 0 && w.tick % 2 === 0) fx.aura(x, y, 2.2 * big, el, f.state === 'surging');
      if (!m || w.hitstop || w.freeze) continue;
      const st = stageOf(m, f.t);
      if (f.t === m.startup && m.heavy && ['heavy', 'lift', 'sweep', 'airHeavy'].includes(m.id)) {
        const [dy, tilt] = m.id === 'sweep' ? [.3, -.3] : m.id === 'lift' ? [1.7, 1] : [1.4, 0];
        fx.arc(x + f.facing * .35 * big, y + dy * big, f.facing, 1.3 * big, tilt, el);
      }
      if (st === 1 && ['rush', 'rise', 'dive'].includes(m.id)) { fx.trail(x, y + 1.2, el); fx.trail(x, y + .8, el); }
      if (m.id === 'rush' && f.char === 'kordrak') {
        // Claws tear the ground, every stride thumps, a missed charge ploughs to a stop.
        const back = x - f.facing * .7;
        if (f.t === 3 || f.t === 6) { fx.debris(back, 5); fx.dust(back, 6, .8); }
        else if (st === 1 && f.t % 6 === 0) { fx.dust(back, 7, 1.1); fx.debris(back, 3); this.shake = Math.max(this.shake, .09); }
        else if (st === 2 && !f.touched && f.t === m.startup + m.active) { fx.dust(x + f.facing * .5, 14, 1.4); fx.debris(x + f.facing * .5, 8); }
      }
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
      this.rigs[i].update(f, own ? ticks : run, time, this.col.set(f.form === 2 ? '#ffd884' : PALETTE[CHARS[f.char].element].mid), w.hitstop > 0, w.f[1 - i]);
      if (i < 2) this.fx.swipe(i, this.rigs[i].blade(this.root, this.tip), this.root, this.tip, CHARS[f.char].element, ticks);
    });
    // A beaten echo goes back to sparks, and the sparks go to the winner.
    const lost = w.winner >= 0 && this.rigs[1 - w.winner].echo && w.f[w.winner].rounds >= w.wins ? 1 - w.winner : -1, fade = lost < 0 ? 0 : w.phase === 'end' ? 1 : w.phase === 'ko' ? Math.max(0, Math.min(1, (w.phaseT - 74) / 70)) : 0;
    if (lost >= 0) { this.rigs[lost].dissolve(fade); if (fade > 0 && fade < 1 && ticks) this.fx.motes(w.f[lost].x * MM, w.f[1 - lost].x * MM, CHARS[w.f[lost].char].element); }
    this.crown?.update({ ...b, x: 4150, form: 2 }, run, time + 1.3, this.col.set('#ffd884'), false);
    this.fx.shots(w.shots); this.fx.update(w.hitstop > 0 ? dt * .35 : dt, time);

    const mid = ((a.x + b.x) / 2) * MM, gap = Math.abs(a.x - b.x) * MM, top = Math.max(a.y, b.y) * MM;
    let tx = Math.max(-4.2, Math.min(4.2, mid)), ty = 1.86 + Math.max(0, top - .5) * .3, tz = Math.max(10.4, 10.4 + (top - 1.6) * .5);
    // Classic framing: fighters under half the screen height, camera distance almost constant.
    tz = Math.max(tz, (gap + 2.3) / (.536 * this.cam.aspect));
    let rate = 6, turn = this.look.x * .018;
    if (w.freeze > 0) { const f = w.f[w.freezeBy]; tx = f.x * MM + f.facing * .35; ty = 1.6; tz = 6; rate = 13; turn = f.facing * -.34; }
    else if (w.phase === 'ko' && w.winner >= 0 && w.phaseT > 80) { tx = w.f[w.winner].x * MM; ty = 1.5; tz = 7; rate = 3; turn = Math.sin((w.phaseT - 80) * .012) * .3; }
    
    if (this.opt.menu) { const wide = this.cam.aspect > 1; tz = wide ? 10.4 : 19; ty = wide ? .62 : 1; tx = 0; }
    else if (w.phase === 'intro' && w.round === 1 && w.phaseT < ENTRANCE) {
      // Entrances: low, close, one fighter at a time.
      const f = w.f[w.phaseT < 76 ? 0 : 1], k = (w.phaseT % 70) / 70; tx = f.x * MM + f.facing * (.5 - k * .3); ty = 1.45; tz = (this.cam.aspect < 1 ? 10 : 5.6) - k * .6; rate = 11; turn = f.facing * (-.42 + k * .3);
    } else if (w.phase === 'ko' && w.phaseT < 34 && w.winner >= 0) { const v = w.f[1 - w.winner]; tx = v.x * MM; ty = 1.4 + v.y * MM * .5; tz = this.cam.aspect < 1 ? 11 : 6.4; rate = 12; turn = v.facing * .4; }
    if (this.opt.dex) { const wide = this.cam.aspect > 1; tz = wide ? Math.max(12.6, 22 / this.cam.aspect) : 17; ty = wide ? .62 : 1.6; tx = wide ? .35 : [-4.4, -2.1, .95, 4.1][this.opt.focus]; }
    this.cubs.forEach((c, i) => {
      const show = this.opt.dex === c.char; c.group.visible = !this.opt.dex || show; const side = i ? 1 : -1;
      c.group.position.x = show ? -4.3 : side * 3.05; c.group.position.z = show ? .3 : -2.9; c.group.rotation.y = show ? -.5 : i ? -2.2 : -.95;
      c.update(dt, time, show ? 2 : this.look.x * side * -1);
    });
    if (this.opt.menu || this.opt.dex) turn = 0;
    const k = 1 - Math.exp(-rate * dt); this.orbit += (turn - this.orbit) * Math.min(1, k * .7);
    this.look.x += (tx - this.look.x) * k; this.look.y += (ty - this.look.y) * k; this.pos.z += (tz - this.pos.z) * k; this.pos.x = this.look.x; this.pos.y += (ty + .42 - this.pos.y) * k;
    this.shake *= Math.exp(-dt * 9); this.punch *= Math.exp(-dt * 8);
    const s = this.opt.shake ? this.shake : 0, sx = Math.sin(time * 91) * s, sy = Math.cos(time * 77) * s;
    const far = this.pos.z - (this.opt.shake ? this.punch : 0);
    this.cam.position.set(this.pos.x + Math.sin(this.orbit) * far + sx, this.pos.y + sy, Math.cos(this.orbit) * far); this.cam.lookAt(this.look.x + sx * .6, this.look.y + sy * .6, 0);
    // Tall screens: slide the picture up, clear of the menu, without sinking the camera.
    const tall = this.opt.menu && this.cam.aspect <= 1, asp = this.cam.aspect;
    if (tall) this.cam.setViewOffset(asp, 1, 0, .27, asp, 1); else if (this.cam.view?.enabled) this.cam.clearViewOffset();
    this.sun.position.x = this.look.x - 3.5; this.sun.target.position.set(this.look.x, 0, 0); this.sun.target.updateMatrixWorld();
    this.stage.update(time, dt, this.look.x, this.orbit); this.split.value = this.opt.shake ? this.punch * .022 : 0;
    this.cool -= dt;
    if (this.cool < 0) { this.cool = .045; if (this.stage.place === 'temple') { for (const [x, y, z] of FIRES) this.fx.brazier(x, y, z); this.fx.ember(this.look.x); } else { if (Math.random() < .16) { const [x, y, z] = RODS[Math.random() < .5 ? 0 : 1]; this.fx.spark(x, y, z); } this.fx.firefly(this.look.x); } }

    if (!draw) return;
    // Weak devices drop resolution first, then glow.
    this.slow = dt > .024 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 80 && this.auto && this.level < 4 && !navigator.webdriver) { this.slow = 0; this.quality(this.level + 1, true); this.onslow(this.level); }
    if (this.useBloom) this.post.render(); else this.renderer.render(this.scene, this.cam);
  }
}
