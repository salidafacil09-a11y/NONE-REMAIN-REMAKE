// Lo que usan todas las poses hechas a mano: mezclar puntos del cuerpo, girar una palma, apoyar un pie, y pasar un lugar del mundo a las
// medidas del cuerpo (así una mano agarra de verdad la cosa que tiene adelante)
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { lerp } from './util.js';
const _a = new T.Vector3(), _b = new T.Vector3(), _q = new T.Quaternion();
export const l3 = (P, k, x, y, z, w = 1) => { const v = P.v; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); };
export const l1 = (P, k, x, w = 1) => { P.v[k] = lerp(P.v[k], x, w); };
// f: hacia dónde van los dedos · m: hacia dónde mira la palma (el pulgar sale solo)
export const palma = (P, l, f, m, w = 1) => { const s = l === 'R' ? 1 : -1; giroMano(_q, _a.set(f[1] * m[2] - f[2] * m[1], f[2] * m[0] - f[0] * m[2], f[0] * m[1] - f[1] * m[0]).multiplyScalar(s), _b.set(f[0], f[1], f[2])); P[l].slerp(_q, w); };
export const mano = (P, l, x, y, z, w = 1) => l3(P, l === 'L' ? K.mL : K.mR, x, y, z, w);
export const codo = (P, l, x, y, z, w = 1) => l3(P, l === 'L' ? K.eL : K.eR, x, y, z, w);
export const dedos = (P, l, k, w = 1) => l1(P, l === 'L' ? K.dL : K.dR, k, w);
export const pie = (P, l, x, y, z, g = 0, gy = 0, t = 0, w = 1) => { const s = l === 'L'; l3(P, s ? K.pL : K.pR, x, y, z, w); l1(P, s ? K.gL : K.gR, g, w); l1(P, (s ? K.gL : K.gR) + 1, gy, w); l1(P, s ? K.tL : K.tR, t, w); };
// (x, y, z) del mundo visto desde el cuerpo de j
export function local(j, x, y, z, o) { const c = Math.cos(j.yaw), s = Math.sin(j.yaw), e = j.per.esc, X = (x - j.pos.x) / e, Z = (z - j.pos.z) / e; return o.set(X * c - Z * s, (y - j.pos.y) / e, X * s + Z * c); }
// una rodilla en el piso (l: cuál)
export function rodilla(P, an, l, w = 1, ade = 0) { const s = l === 'R' ? 1 : -1, o = l === 'R' ? 'L' : 'R'; l3(P, K.ca, 0, -.42, .02 + ade, w); pie(P, o, s * .14, an.tob, .26, 0, s * .16, 0, w); pie(P, l, -s * .12, an.tob + .02, -.36, 1.05, -s * .10, -.7, w); }
export { K };
