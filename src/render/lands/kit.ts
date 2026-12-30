import * as THREE from 'three/webgpu';
import { cameraViewMatrix, positionWorld, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';
import type { Fx } from '../fx';
import type { Ground } from '../fx/soil';
import type { Wound } from '../quake';
import type { Coat } from '../crust';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* TSL node types are loose, so the shader code of the lands works on `any`. */
export type N = any;
/** What the stage lends to every land it grows. */
export interface Kit {
  g: THREE.Group;
  t: N;
  storm: N;
  rock: THREE.Texture;
  ring: THREE.Texture[];
  parts: Map<string, THREE.Mesh>;
  lamps: THREE.PointLight[];
  paint: (url: string) => Promise<THREE.Texture>;
  masonry: (tint: string, scale: number, baked: boolean, inlay?: number, top?: N, coat?: Coat) => THREE.MeshStandardNodeMaterial;
  horizon: (m: THREE.Material, g: THREE.Group) => void;
  /** grass and the like, thinned on weak devices: 1 = all of it */
  lush: ((share: number) => void)[];
  /** where both fighters stand, in metres: x and height of the first, x and height of the second; it follows them with a slight delay */
  feet: N;
  /** the last heavy blows on the floor, for `ripple` and `gale` of quake.ts */
  blows: N;
  /** tells the ear what the eye has just seen: `x` in metres, `k` = how much */
  sign: (what: 'storm' | 'toll' | 'flock', x: number, k: number) => void;
  /** called at every heavy blow while the land is on screen: its x and strength */
  struck: ((x: number, power: number) => void)[];
  /** called on every frame while the land is on screen; `x` and `orbit` belong to the camera */
  live: ((time: number, x: number, orbit: number) => void)[];
}
/** What breaks the light: `leaves` and `clouds` between the sun and the ground, a `net` from water, crystals or molten stone. */
export type Glint = 'leaves' | 'clouds' | 'net';
export interface Cast {
  kind: Glint;
  /** how much of the light plays, 0..1 */ power: number;
  /** metres until the pattern repeats */ size: number;
  tint: string;
  /** what is left where it does not shine: white = plain shade */ shade?: string;
  /** it comes from under the feet and fades with height */ below?: boolean;
  /** how much of it lies on the ground itself */ floor?: number;
  pace?: number;
}
/** Light and mist of an arena: colour and strength of each lamp, and how strongly the sky shows in metal. */
export interface Air {
  sun: [string, number];
  sky: [string, number];
  ground: string;
  rift: [string, number];
  kick: [string, number];
  fog: string;
  shine: number;
  /** how much of a mirror the floor is: 0 = dry earth, 1 = still water */
  wet: number;
  /** puddles: how much of the floor they cover, 0..1; each of them is a clear mirror */
  pools?: number;
  warm: string;
  /** where the light of the far world comes from: metres on the painted plane, its strength and colour; it breaks into beams around everything in its way */
  glare: [x: number, y: number, power: number, tint: string];
  /** mist lying on the ground behind the fighters: colour and thickness */
  mist: [string, number];
  /** the colours of the finished picture: its darks, its lights, contrast and depth of colour (1 = as it is) */
  tone: { dark: string; light: string; punch: number; rich: number };
  /** the light that plays over the ground and the fighters */
  cast?: Cast;
}
export interface Land {
  air: Air;
  /** What flies up from under the feet here, and how the floor cracks. */
  ground: Ground;
  wound: Wound;
  /** Builds the scenery into `k.g` and answers with the painted sky, which metal reflects. */
  grow: (k: Kit) => Promise<THREE.Texture>;
  /** Strength of lamp `i` at this moment; `jolt` = how much a blow still shakes the place. */
  lamp?: (i: number, power: number, time: number, storm: number, jolt: number) => number;
  /** Small life in the air, about twenty times a second; `x` is where the camera looks. */
  weather: (fx: Fx, x: number) => void;
  /** What a heavy blow at `x` throws up or shakes loose; a landing is about .35, a fall .8, the end of a finale 1.6. */
  struck: (fx: Fx, x: number, power: number) => void;
}

/** Half the width of the sculpted floor map, in metres. */
export const HALF = 9.4;
/** Turns a normal from the world into the eye. */
export const toView = (n: N): N => cameraViewMatrix.mul(vec4(n, 0)).xyz.normalize();
export const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** The far world as light: stored colour, already back in linear light. */
export const far = (back: THREE.Texture, at: N): N => texture(back, at).rgb.pow(vec3(2.2, 2.2, 2.2));
export const sheet = () => new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false });
/** Reads the sculpted circle and the rock detail under the feet. */
export function floorOf({ rock, ring: [ringC, ringR] }: Kit) {
  const p: N = positionWorld,
    at: N = vec2(p.x.div(HALF * 2).add(0.5), p.z.div(HALF * -2).add(0.5)),
    c: N = texture(ringC, at).rgb,
    r: N = texture(ringR, at),
    k: N = texture(rock, p.xz.mul(1.35)),
    k2: N = texture(rock, p.xz.mul(0.42).add(0.3));
  return {
    p,
    c,
    r,
    k,
    k2,
    hot: smoothstep(0.18, 0.6, c.r.sub(c.b.mul(2.2)).sub(c.g.mul(0.7))) as N,
    grey: c.dot(vec3(0.3, 0.5, 0.2)) as N,
  };
}
export function lay({ g }: Kit, m: THREE.Material) {
  const d = new THREE.Mesh(new THREE.CircleGeometry(9.32, 96).rotateX(-Math.PI / 2), m);
  d.receiveShadow = true;
  g.add(d);
}
export function setter({ g, parts }: Kit, m: THREE.Material) {
  return (n: string, x: number, y: number, z: number, turn = 0, s = 1, mat = m) => {
    const q = new THREE.Mesh(parts.get(n)!.geometry, mat);
    q.position.set(x, y, z);
    q.rotation.y = turn;
    q.scale.setScalar(s);
    q.castShadow = q.receiveShadow = true;
    g.add(q);
    return q;
  };
}
/** The flicker of an open flame. */
export const flame = (i: number, time: number) => Math.sin(time * 11 + i * 2) * 3.5 + Math.sin(time * 23.7 + i) * 3;
export function lamp({ g, lamps }: Kit, c: string, power: number, x: number, y: number, z: number, reach = 11) {
  const l = new THREE.PointLight(c, power, reach, 1.7);
  l.position.set(x, y, z);
  l.userData.power = power;
  g.add(l);
  lamps.push(l);
  return l;
}
/** A six-sided column or crystal; tip > 0 ends it in a slanted point. */
export function prism(r: number, h: number, tip: number, top = 1) {
  const a = new THREE.CylinderGeometry(r * top, r, h, 6, 1, tip > 0).translate(0, h / 2, 0),
    parts: THREE.BufferGeometry[] = [a];
  if (tip) {
    const c = new THREE.CylinderGeometry(0, r * top, tip, 6, 1, true).translate(0, h + tip / 2, 0),
      p = c.attributes.position;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > h + tip * 0.9) {
        p.setX(i, r * 0.28);
        p.setZ(i, -r * 0.12);
      }
    parts.push(c);
  }
  const g = mergeGeometries(parts.map((q) => q.toNonIndexed()));
  g.computeVertexNormals();
  return g;
}

/** Low things between the camera and the ring: they slide past quickest and give the picture its depth, but never reach the feet of the fighters. */
export function verge(
  k: Kit,
  put: (name: string, x: number, z: number, turn: number, size: number) => THREE.Mesh | void,
  rnd: () => number,
  /** what grows here, how large, and how often */ kinds: readonly (readonly [name: string, size: number, often: number])[],
  n = 30,
) {
  const all = kinds.reduce((sum, [, , often]) => sum + often, 0),
    beds = new Map<string, THREE.Mesh[]>();
  for (let i = 0; i < n; i++) {
    // on both sides, and the fewest of them in the middle
    const side = i % 2 ? 1 : -1,
      home = 1.7 + ((i * 0.618) % 1) * 6.6,
      x = side * (home + (rnd() - 0.5) * 1.1),
      z = 2.9 + rnd() * 1.3 + (home < 3 ? 0.5 : 0);
    let pick = rnd() * all,
      at = 0;
    while (at < kinds.length - 1 && (pick -= kinds[at][2]) > 0) at++;
    const [name, size] = kinds[at],
      o = put(name, x, z, rnd() * 6.283, size * (0.75 + rnd() * 0.5));
    if (o) beds.set(name, [...(beds.get(name) ?? []), o]);
  }
  // each kind is drawn at once
  for (const list of beds.values()) {
    const [{ geometry, material, parent }] = list,
      bed = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((o, i) => {
      o.updateMatrix();
      bed.setMatrixAt(i, o.matrix);
      o.removeFromParent();
    });
    bed.receiveShadow = true;
    bed.computeBoundingSphere();
    k.lush.push((share) => (bed.count = Math.ceil(list.length * share)));
    parent!.add(bed);
  }
}
