import type { CharId } from '../../sim/types';
import * as THREE from 'three/webgpu';
import { Stage } from '../stage';
import { Fx } from '../fx';
import { Peril } from '../peril';
import { float, fract, length, mix, pass, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { Place } from '../../lands';
import { reveal } from '../light';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { LANDS } from '../lands';

export interface ViewOptions {
  shake: boolean;
  flash: boolean;
  /** the menu shares the screen with the fighters */ menu: boolean;
  /** which growth line the bestiary shows */ dex: CharId | null;
  /** stage the bestiary looks at on tall screens */ focus: number;
}

/** The set: renderer, lamps, reflections, the arena, and how rich the picture may be on this device. */
export class Scenery {
  readonly renderer: THREE.WebGPURenderer;
  protected scene = new THREE.Scene();
  protected cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);
  protected stage = new Stage();
  readonly fx = new Fx();
  protected peril = new Peril();
  protected post!: THREE.RenderPipeline;
  protected pass!: ReturnType<typeof pass>;
  protected useBloom = true;
  protected sun: THREE.DirectionalLight;
  protected ratio = 1;
  protected split = uniform(0);
  protected skies: Partial<Record<Place, THREE.RenderTarget>> = {};
  protected sky: THREE.HemisphereLight;
  protected rims: THREE.DirectionalLight[];
  readonly ready: Promise<void>;

  /** 0 = everything, 4 = the plainest picture that still looks right. */
  protected level = 0;

  constructor(
    protected canvas: HTMLCanvasElement,
    protected opt: ViewOptions,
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
  protected light(p: Place) {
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
  protected environment(p: Place, back: THREE.Texture) {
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
  resize() {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 2) * this.ratio);
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  private settled = false;
  /**
   * The first shadow ever drawn changes the lamps, and three.js throws away every program made before that.
   * So one small stone is drawn alone, and only then everything else is prepared.
   * Answers whether this was the first time.
   */
  protected settle() {
    if (this.settled || !this.useBloom) return false;
    this.settled = true;
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardNodeMaterial());
    stone.castShadow = stone.receiveShadow = true;
    this.scene.add(stone);
    this.rehearse(stone);
    this.scene.remove(stone);
    stone.geometry.dispose();
    stone.material.dispose();
    return true;
  }
  /** Draws one thing alone the way the fight will, but not onto the screen. The lamps of all others stay lit: they are part of every program. */
  protected rehearse(only: THREE.Object3D) {
    const { renderer, scene } = this,
      off: [THREE.Object3D, number][] = [];
    scene.traverse((o) => {
      if (!(o as THREE.Light).isLight) off.push([o, o.layers.mask]);
    });
    for (const [o] of off) o.layers.mask = 0;
    const kept = new Map(off);
    only.traverse((o) => (o.layers.mask = kept.get(o) ?? o.layers.mask));
    const target = this.pass.renderTarget,
      whole = target.viewport.clone();
    target.viewport.set(0, 0, 8, 8); // the programs are the same for a few points as for all of them
    renderer.setRenderTarget(target);
    renderer.render(scene, this.cam);
    renderer.setRenderTarget(null);
    target.viewport.copy(whole);
    for (const [o, mask] of off) o.layers.mask = mask;
  }
  /** What the picture is drawn with; the meter in the pause shows it. */
  device() {
    const gl = (this.renderer.backend as unknown as { gl?: WebGL2RenderingContext }).gl,
      about = gl?.getExtension('WEBGL_debug_renderer_info'),
      name = about ? String(gl!.getParameter(about.UNMASKED_RENDERER_WEBGL)) : '';
    return {
      width: this.canvas.width,
      height: this.canvas.height,
      level: this.level,
      // “ANGLE (Vendor, Card Direct3D11 …, driver)” → “Card”
      card: (name.match(/^ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?([^,]*)/)?.[1] ?? name)
        .replace(/ (Direct3D|OpenGL|\().*$/, '')
        .slice(0, 44),
    };
  }
  protected paint() {
    if (this.useBloom) this.post.render();
    else this.renderer.render(this.scene, this.cam);
  }
}
