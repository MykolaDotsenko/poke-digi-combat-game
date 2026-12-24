import * as THREE from 'three/webgpu';
import { atan, float, fract, length, mix, mx_noise_float, positionGeometry, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Shot } from '../../sim/types';
import type { N } from '../skin/parts';
import { heap } from '../skin/clay';
import { MM } from '../units';
import { Orb } from './pool';

/**
 * What the giant leaves for a moment before it strikes: a place in the floor where current gathers, and a stone on its way
 * down with its shadow under it. Both show how much time is left, and how wide they are is how wide they hurt.
 */

/** A round sign on the floor: a rim that is there at once, and a filling that closes towards it. */
function sign(r: number, light: readonly [number, number, number], spark: boolean) {
  const k = uniform(0),
    hit = uniform(0),
    m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    p: N = positionGeometry,
    d: N = length(p.xy),
    rim: N = smoothstep(0.84, 0.92, d).mul(smoothstep(1, 0.95, d)),
    fill: N = smoothstep((k as N).add(0.02), (k as N).sub(0.12), d).mul(smoothstep(1, 0.94, d)),
    angle: N = atan(p.y, p.x),
    vein: N = spark
      ? smoothstep(0.09, 0, mx_noise_float(vec3(p.x.mul(4.2), p.y.mul(4.2), (k as N).mul(5))).abs())
      : smoothstep(0.5, 0.56, fract(angle.mul(1.91)));
  m.colorNode = mix(vec3(...light).mul(1.7), vec3(1.8, 1.5, 1), (hit as N).mul(0.7));
  m.opacityNode = rim
    .add(fill.mul(vein.mul(0.6).add(0.3)))
    .add((hit as N).mul(smoothstep(1, 0.2, d)))
    .mul(
      sin((k as N).mul(40))
        .mul(0.12)
        .add(0.9),
    )
    .clamp(0, 1);
  const o = new THREE.Group(),
    floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m),
    // The camera looks along the floor, so light also stands up from the rim, higher as the moment comes.
    c = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    high: N = p.y;
  c.colorNode = vec3(...light).mul(1.5);
  c.opacityNode = smoothstep(1, 0, high)
    .pow(1.8)
    .mul(sin(atan(p.z, p.x).mul(22)).mul(0.22).add(0.6))
    .mul((k as N).mul(0.6).add(0.3).add(hit));
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0), c);
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(r, r * 0.62, 1);
  wall.scale.set(r, 0.62, r * 0.62);
  floor.renderOrder = wall.renderOrder = 2;
  o.add(floor, wall);
  return { o, k, hit };
}

export function currentSpot(s: Shot): Orb {
  const o = new Orb(),
    whole = s.wait,
    { o: disc, k, hit } = sign(s.r * MM, [1, 0.52, 0.1], true),
    m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    p: N = positionGeometry,
    on = uniform(0),
    lot = uniform(0),
    wave: N = mx_noise_float(vec3(p.y.mul(5), (lot as N).mul(9), p.z)).mul(0.32),
    core: N = smoothstep(0.16, 0, p.x.sub(wave).abs());
  // the stroke itself: two crossed sheets with one jagged thread in them
  m.colorNode = mix(vec3(1.3, 0.55, 0.1), vec3(1.6, 1.4, 1), core);
  m.opacityNode = core
    .add(smoothstep(0.5, 0, p.x.abs()).mul(0.25))
    .mul(on)
    .mul(smoothstep(0.5, 0.2, p.y.abs()).mul(0.4).add(0.6))
    .clamp(0, 1);
  disc.position.y = -s.y * MM + 0.03;
  o.group.add(disc);
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    b.scale.set(s.r * MM * 1.9, 2.3, 1);
    b.position.set(0, -s.y * MM + 1.15, i * 0.1);
    b.rotation.y = i ? 1 : -0.4;
    o.group.add(b);
  }
  o.live = () => {
    k.value = 1 - s.wait / whole;
    const strikes = s.wait ? 0 : Math.max(0, s.life / 7);
    hit.value = on.value = strikes;
    lot.value = s.life * 0.37;
  };
  return o;
}
let clod: THREE.Material | undefined;
export function stoneShot(s: Shot): Orb {
  const o = new Orb(),
    whole = s.wait,
    { o: disc, k, hit } = sign(s.r * MM, [1, 0.42, 0.12], false),
    dark = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: '#000000' }),
    shade = new THREE.Mesh(new THREE.CircleGeometry(1, 32), dark),
    rock = new THREE.Group(),
    near = uniform(0);
  dark.opacityNode = smoothstep(1, 0.35, length((positionGeometry as N).xy))
    .mul(near)
    .mul(float(0.75));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -s.y * MM + 0.02;
  disc.position.y = -s.y * MM + 0.03;
  clod ??= heap(float(0.9));
  for (let i = 0; i < 4; i++) {
    const g = new THREE.IcosahedronGeometry(1, i ? 1 : 2),
      q = g.attributes.position;
    for (let j = 0; j < q.count; j++) {
      const [x, y, z] = [q.getX(j), q.getY(j), q.getZ(j)],
        n = 1 + 0.17 * Math.sin(x * 5 + i * 3) * Math.cos(z * 6 + i) + 0.09 * Math.sin(y * 9 + x * 4);
      q.setXYZ(j, x * n, y * n, z * n);
    }
    const c = new THREE.Mesh(g, clod.clone());
    c.scale.setScalar(i ? 0.13 + i * 0.03 : s.r * MM * 0.82);
    if (i) c.position.set(Math.sin(i * 2.4) * 0.6, 0.7 + i * 0.3, Math.cos(i * 2.4) * 0.3);
    c.castShadow = true;
    rock.add(c);
  }
  o.group.add(shade, disc, rock);
  let n = 0;
  o.live = () => {
    n++;
    const u = 1 - s.wait / whole,
      fall = Math.max(0, (u - 0.42) / 0.58);
    k.value = u;
    hit.value = s.wait ? 0 : s.life / 9;
    near.value = 0.25 + 0.75 * fall;
    shade.scale.set(s.r * MM * (0.5 + 0.6 * fall), s.r * MM * 0.62 * (0.5 + 0.6 * fall), 1);
    rock.visible = u > 0.4 && s.wait > 0;
    rock.position.y = -s.y * MM + 0.4 + 11 * (1 - fall * fall);
    rock.rotation.set(n * 0.05, 0, n * 0.03);
  };
  return o;
}
