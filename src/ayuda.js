// Quedar en el piso y que te levanten: las tres poses. La caída está sentada, apoyada atrás en una mano y con la otra en las costillas; la
// que ayuda se agacha, le da la mano izquierda y tira. Las dos manos se encuentran en el mismo punto del mundo
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { LEVANTA, poseCaido } from './sujeto.js';
import { lerp, smooth } from './util.js';
const V = () => new T.Vector3(), _a = V(), _b = V(), _m = V(), _q = new T.Quaternion(), S = Math.sin;
const l3 = (P, k, x, y, z, w = 1) => { const v = P.v; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); }, l1 = (P, k, x, w = 1) => { P.v[k] = lerp(P.v[k], x, w); };
const palma = (P, l, b, e, w = 1) => { giroMano(_q, _a.set(b[0], b[1], b[2]), _b.set(e[0], e[1], e[2])); P[l].slerp(_q, w); };
// dónde se dan la mano: a mitad de camino, y sube a medida que se para. En el cuerpo de j
function mano(j, o, t, r) { const h = lerp(.66, 1.06, smooth(.55, 1.15, t)), x = lerp(j.pos.x, o.pos.x, .5), z = lerp(j.pos.z, o.pos.z, .5), c = Math.cos(j.yaw), s = Math.sin(j.yaw), e = j.per.esc, X = (x - j.pos.x) / e, Z = (z - j.pos.z) / e; return r.set(X * c - Z * s, (Math.max(j.pos.y, o.pos.y) + h - j.pos.y) / e, X * s + Z * c); }
const sentada = { t: 0, yace: 0, boca: -1 };
export function poseCaida(j, P, q) {
  const t = q.t, b = S(t * 3.1), v = P.v; P.arma = j.A.clase === 'cuerpo'; sentada.t = .42 * LEVANTA; poseCaido(sentada, P); v[K.ca + 1] += .012 * b; l3(P, K.gc, .10, -.34, .05); l3(P, K.co, .12, .50 + .045 * b, .10); l1(P, K.cz, -.10 + .08 * S(t * .7)); l1(P, K.cz + 1, .02 - .05 * b); l3(P, K.pR, -.17, .085, .66); l1(P, K.gR, -.75); l1(P, K.gR + 1, -.35); l3(P, K.pL, .15, .085, .34); l1(P, K.gL, 0);
  l3(P, K.mL, .055, .40 + .012 * b, .105); palma(P, 'L', [-.85, -.10, .15], [-.1, -.2, -1]); l3(P, K.eL, .95, -.25, .15); l1(P, K.dL, .7); l3(P, K.mR, -.34, .05, -.14); P.v[K.ag] = 0;
}
export function poseSube(j, P, q) {
  const t = q.t, w = smooth(.10, .45, t) * (1 - smooth(1.20, 1.55, t)); P.arma = j.A.clase === 'cuerpo'; const u = lerp(.42, 1, smooth(.42, 1.62, t)); sentada.t = u * LEVANTA; if (u < .999) poseCaido(sentada, P); const n = 1 - smooth(.05, .40, t); if (n > 0) { l3(P, K.pR, -.17, .085, .66, n); l3(P, K.pL, .15, .085, .34, n); }
  mano(j, q.a, t, _m); l3(P, K.mL, _m.x, _m.y, _m.z, w); palma(P, 'L', [.1, .35, .9], [-.95, .1, .1], w); l3(P, K.eL, .8, -.45, -.3, w); l1(P, K.dL, 1.15, w); l1(P, K.cz + 1, -.12, w); P.v[K.ag] *= 1 - w;
}
export function poseAyuda(j, P, q) {
  const t = q.t, an = j.an, v = P.v, w = smooth(0, .34, t) * (1 - smooth(1.18, 1.58, t)), ti = smooth(.50, 1.05, t); l3(P, K.ca, 0, lerp(-.26, -.10, ti), lerp(.02, -.13, ti), w); l3(P, K.gc, -.10, lerp(.16, .02, ti), 0, w); l3(P, K.co, -.16, lerp(.52, .04, ti), 0, w); l1(P, K.cz, .10, w); l1(P, K.cz + 1, lerp(.10, .12, ti), w); l3(P, K.pL, .13, an.tob, .24, w); l3(P, K.pR, -.13, an.tob, -.24, w); l1(P, K.gL, 0, w); l1(P, K.gR, .30, w); l1(P, K.gR + 1, -.3, w);
  mano(j, q.a.cu, t, _m); l3(P, K.mL, _m.x, _m.y, _m.z, w); palma(P, 'L', [.1, -.25, .95], [-.95, -.1, .1], w); l3(P, K.eL, .85, -.4, -.35, w); l1(P, K.dL, 1.15, w); v[K.ag] *= 1 - w;
  /* el arma, baja y al costado */ l3(P, K.mR, -.30, .70 - .10 * (1 - ti), -.02, w); palma(P, 'R', [.05, -.45, .9], [0, -.95, -.35], w); l3(P, K.eR, -.8, -.1, -.6, w); l1(P, K.dR, 1.4, w);
}
