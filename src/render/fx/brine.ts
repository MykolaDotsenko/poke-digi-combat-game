import * as THREE from 'three/webgpu';
import { abs, atan, float, length, mix, mx_noise_float, positionGeometry, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Shot } from '../../sim/types';
import type { N } from '../skin/parts';
import { MM } from '../units';
import { Orb } from './pool';

/** What the serpent of the first sea sends and leaves: a place where a head will fall, a drop that eats letters, a scream and a wall of water. */

const glass = (add = true) =>
  new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    ...(add ? { blending: THREE.AdditiveBlending } : {}),
  });

/** A shadow that gathers, with a bright rim that closes in: when the two meet, it is there. */
function shadow(s: Shot, light: readonly [number, number, number], deep: number) {
  const k = uniform(0),
    d: N = length((positionGeometry as N).xy),
    turn: N = atan((positionGeometry as N).y, (positionGeometry as N).x),
    dark = glass(false),
    rim = glass(),
    r = s.r * MM,
    g = new THREE.Group(),
    ring: N = mix(1, 0.36, k);
  dark.colorNode = vec3(0.01, 0.02, 0.05);
  dark.opacityNode = smoothstep(1, 0.45, d)
    .mul((k as N).mul(0.6).add(0.2))
    .mul(deep);
  rim.colorNode = vec3(...light).mul(1.6);
  rim.opacityNode = smoothstep(0.07, 0, abs(d.sub(ring)))
    .add(
      smoothstep(0.05, 0, abs(d.sub(0.95)))
        .mul(sin(turn.mul(12)).mul(0.5).add(0.5))
        .mul(0.6),
    )
    .mul((k as N).mul(0.5).add(0.5));
  for (const [m, y] of [
    [dark, 0.02],
    [rim, 0.035],
  ] as const) {
    const o = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m);
    o.rotation.x = -Math.PI / 2;
    o.position.y = -s.y * MM + y;
    o.scale.set(r, r * 0.62, 1);
    o.renderOrder = 2;
    g.add(o);
  }
  return { g, k };
}

function fallSpot(s: Shot): Orb {
  const o = new Orb(),
    whole = s.wait,
    { g, k } = shadow(s, [0.45, 0.85, 1], 1);
  o.group.add(g);
  o.live = () => {
    k.value = 1 - s.wait / whole;
    g.visible = s.wait > 0;
  };
  return o;
}
function dropSpot(s: Shot): Orb {
  const o = new Orb(),
    whole = s.wait,
    { g, k } = shadow(s, [0.85, 0.7, 1], 0.6),
    m = new THREE.MeshStandardNodeMaterial({ roughness: 0.1, metalness: 0 }),
    n: N = mx_noise_float((positionGeometry as N).mul(3).add(vec3(0, (k as N).mul(6), 0)));
  m.colorNode = mix(vec3(0.3, 0.2, 0.55), vec3(0.86, 0.78, 1), n.mul(0.5).add(0.5));
  m.emissiveNode = vec3(0.3, 0.2, 0.6);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), m);
  drop.castShadow = true;
  o.group.add(g, drop);
  o.live = () => {
    const u = 1 - s.wait / whole,
      fall = Math.max(0, (u - 0.35) / 0.65),
      flat = s.wait ? 0 : 1 - s.life / 7;
    k.value = u;
    drop.visible = u > 0.35;
    drop.position.y = -s.y * MM + (s.wait ? 0.3 + 6.5 * (1 - fall * fall) : 0.12);
    drop.scale.set(
      s.r * MM * (s.wait ? 0.5 : 0.7 + flat),
      s.wait ? 0.32 + 0.16 * fall : 0.2 * (1 - flat),
      s.r * MM * (s.wait ? 0.5 : 0.6 + flat),
    );
  };
  return o;
}
/** A scream one can see: three rings of bent air, one inside of the other, rolling along the floor. */
function screamShot(s: Shot): Orb {
  const o = new Orb(),
    t = uniform(0),
    r = s.r * MM;
  for (let i = 0; i < 3; i++) {
    const m = glass(),
      d: N = length((positionGeometry as N).xy),
      a: N = atan((positionGeometry as N).y, (positionGeometry as N).x);
    m.colorNode = mix(vec3(0.35, 0.8, 1), vec3(1.5, 1.7, 1.8), smoothstep(0.7, 0.95, d));
    m.opacityNode = smoothstep(0.62, 0.9, d)
      .mul(smoothstep(1, 0.95, d))
      .mul(
        sin(a.mul(9).add((t as N).mul(0.9 + i * 0.3)))
          .mul(0.25)
          .add(0.75),
      )
      .mul(0.9 - i * 0.24);
    const q = new THREE.Mesh(new THREE.CircleGeometry(1, 40), m);
    q.position.set(-Math.sign(s.vx) * i * 0.34, 0.06, 0.1);
    q.rotation.y = 0.95 * Math.sign(s.vx);
    q.scale.setScalar(r * (1.7 - i * 0.32));
    o.group.add(q);
  }
  o.live = () => {
    t.value++;
    o.group.children.forEach((c, i) => c.scale.setScalar(r * (1.7 - i * 0.32) * (1 + 0.08 * Math.sin((t.value as number) * 0.6 + i))));
  };
  return o;
}
/** The sea itself, as high as a chest, about to break: a solid crest one sees from the side, and its back running out to the open water. */
function tideShot(s: Shot): Orb {
  const o = new Orb(),
    t = uniform(0),
    dir = Math.sign(s.vx),
    r = s.r * MM,
    tall = 1.86,
    water = (side: boolean) => {
      const m = new THREE.MeshStandardNodeMaterial({ transparent: true, side: THREE.DoubleSide, roughness: 0.12 }),
        q: N = positionGeometry,
        h: N = q.y.div(r * tall),
        run: N = q.x.mul(dir / r),
        lace: N = mx_noise_float(vec3(q.x.mul(3.4), q.y.mul(4).sub((t as N).mul(0.07)), q.z.mul(1.6).add((t as N).mul(0.02)))),
        // streaks climb from the foot to the crest and bend over with it
        streak: N = smoothstep(0.1, 0.6, mx_noise_float(vec3(run.sub(h.mul(h).mul(0.9)).mul(7), h.mul(1.6).sub((t as N).mul(0.05)), 2))),
        foam: N = smoothstep(0.7, 0.92, h.add(lace.mul(0.2))).max(smoothstep(0.16, 0.02, h.add(lace.mul(0.1))).mul(0.8));
      m.colorNode = mix(
        mix(vec3(0.02, 0.13, 0.24), vec3(0.12, 0.56, 0.66), h.add(streak.mul(0.35)).clamp(0, 1)),
        vec3(0.94, 0.98, 1),
        foam,
      );
      m.emissiveNode = mix(vec3(0.01, 0.12, 0.17).mul(h.add(0.4)), vec3(0.32, 0.38, 0.42), foam);
      m.opacityNode = side ? float(0.94) : smoothstep(-5.4, -3, q.z).mul(0.9);
      return m;
    },
    points = [
      [-2.5, 0],
      [-1.7, 0.16],
      [-1, 0.6],
      [-0.45, 1.25],
      [0.05, 1.72],
      [0.6, 1.86],
      [1.1, 1.66],
      [1.32, 1.24],
      [1.02, 1.36],
      [0.66, 1.26],
      [0.4, 0.9],
      [0.42, 0.42],
      [0.8, 0.08],
      [1.1, 0],
    ].map(([x, y]) => new THREE.Vector2(x * r * dir, y * r)),
    edge = new THREE.SplineCurve(points).getPoints(60),
    side = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(edge)), water(true)),
    back = new THREE.PlaneGeometry(1, 1, 60, 14),
    at = back.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const e = edge[Math.round(back.attributes.uv.getX(i) * 60)],
      z = -6 * (1 - back.attributes.uv.getY(i));
    at.setXYZ(i, e.x + dir * 0.03 * z * z, e.y * (1 + 0.03 * z), z);
  }
  back.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(back, water(false)), side);
  g.position.set(0, -s.y * MM, 0.55);
  o.group.add(g);
  o.live = () => {
    t.value++;
    const n = t.value as number;
    g.scale.y = Math.min(1, n / 9) * (1 + 0.05 * Math.sin(n * 0.3));
    g.scale.x = 1 + 0.05 * Math.sin(n * 0.23 + 1);
  };
  return o;
}
export const brine = (s: Shot): Orb =>
  s.move === 'pound' ? fallSpot(s) : s.move === 'gobs' ? dropSpot(s) : s.move === 'tide' ? tideShot(s) : screamShot(s);
