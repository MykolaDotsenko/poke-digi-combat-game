import * as THREE from 'three/webgpu';
import { mx_noise_float, mix, smoothstep, texture, uv, vec2, vec3 } from 'three/tsl';
import type { Climate } from './climate';

type N = any;
/**
 * Paintings of one country in different light: they lie exactly on one another, so that the weather can change while one looks.
 * `second` makes the second weather out of the first painting; without it the third one is made out of the second.
 */
export async function heavens(
  clime: Climate,
  names: readonly [string, string, string],
  paint: (name: string) => Promise<THREE.Texture>,
  t: N,
  grade: (all: [N, N, N]) => [first: N, second: N, third: N, last: N],
) {
  const all = await Promise.all(names.map(paint)),
    m = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false }),
    u: N = uv(),
    w = clime.mask(clime.origin.add(clime.here)),
    ground: N = smoothstep(0.36, 0.3, u.y),
    ripple: N = mx_noise_float(vec3(u.x.mul(46).add(t.mul(0.5)), u.y.mul(150), t.mul(0.1))),
    // the sky goes slowly, the country stays where it is
    // whoever climbs high sees more sky than was painted: it goes on as in a mirror
    at: N = vec2(u.x, u.y.sub(1).abs().oneMinus()).add(vec2(ripple.mul(ground).mul(0.0006), ripple.mul(ground).mul(0.0008))),
    lit = all.map((q): N => (texture(q, at).rgb as N).pow(vec3(2.2, 2.2, 2.2)).mul(2.5)) as [N, N, N],
    [first, second, third, last] = grade(lit);
  m.colorNode = mix(mix(mix(second, first, w.first), third, w.third), last, w.last);
  return { m, all };
}
