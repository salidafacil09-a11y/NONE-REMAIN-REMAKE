// La flecha sale de la espalda. Cada vez que se levanta un arco sin tener una calzada, o recién se tiró, la mano derecha va al carcaj, agarra
// una de las plumas, la saca por arriba del hombro, la da vuelta al costado de la cabeza y la calza en la cuerda. Es pura animación: corre
// encima del tiempo que ya llevaba subir el arco, recargar y tensar. Si el tiro puede salir antes, la mano se apura para llegar
//   j.fle   { ok hay una calzada · va está yendo a buscarla · u por dónde va (0 a 1) · k cuánto de la cuerda ya tiene en los dedos }
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { B } from './esqueleto.js';
import { lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
// dónde asoman las plumas y para dónde apunta la punta adentro del carcaj (con el cuerpo quieto y derecho). DUR: cuánto tarda, en segundos
const SACA = { eira: { p: V(-.195, 1.562, -.158), d: V(.351, -.934, .07) }, otro: { p: V(-.105, 1.475, -.190), d: V(-.10, -.995, 0) } }, DUR = .54, AGARRA = .34, SALE = .42, PLUMA = .045; // PLUMA: a cuánto del culatín la agarra
const _n = V(), _d = V(), _a = V(), _b = V(), _c = V(), _e = V(), _f = V(), _z = V(0, 0, 1), _v = V(-.62, -.22, .75).normalize(), q0 = Q(), qv = Q(), qa = Q(), _i = Q();
// de la espalda quieta a como está la espalda ahora
const punto = (j, p, o) => o.copy(p).sub(j.esp.pos[B.chest]).applyQuaternion(j.an.qT).add(j.an.pT);
export const enLaMano = (j) => !!j.fle && (j.fle.ok || j.fle.va && j.fle.u > .38);
// decide si hay que ir a buscar una y mueve la mano. Devuelve cuánto de la cuerda puede tirar (0: todavía no la calzó)
export function tomaFlecha(j, P, dt, ap) {
  const q = j.fle || (j.fle = { ok: false, va: false, t: 0, u: 0, k: 0, n: j.nTiro }), A = j.A, an = j.an, v = P.v, ag = j.agacha.x, quiere = j.apu || j.apF; if (q.n !== j.nTiro) { q.n = j.nTiro; q.ok = q.va = false; q.k = 0; } if (!quiere && ap < .25) q.ok = q.va = false;
  // recién tirada, si solo tocaste el botón baja el arco: va a buscar otra cuando vuelva a hacer falta
  else if (!q.ok && !q.va && quiere && (j.balas > 0 || j.reserva > 0) && j.tTiro > .05 && (j.apunta || j.tAtk || j.tTiro > .26)) { q.va = true; q.t = 0; q.son = 0; }
  q.k = q.ok ? Math.min(1, q.k + dt / .10) : 0; if (!q.va) { q.u = q.ok ? 1 : 0; return smooth(0, 1, q.k); }
  const falta = Math.max(0, j.recarga) + Math.max(0, (A.minT || .35) - j.tensa) * (A.tensar || .8) + Math.max(0, .82 - j.wAp.x) * .20; q.t += dt * Math.max(1, (DUR - q.t) / Math.max(.03, falta)); const u = q.u = sat(q.t / DUR), r2 = an.r2, C = j.per.id === 'eira' ? SACA.eira : SACA.otro;
  if (q.son < 1 && u > .36) { q.son = 1; j.J.son.tocar('tomar', .75, 1.15); } if (q.son < 2 && u > .92) { q.son = 2; j.J.son.tocar('cartucho', .20, 1.8); }
  // ida: por afuera del hombro hasta las plumas. Vuelta: tira derecho para arriba y la pasa por al lado de la cabeza
  punto(j, C.p, _n); _d.copy(C.d).applyQuaternion(an.qT); _n.addScaledVector(_d, PLUMA); giroMano(r2.q, _a.set(.10, -.97, .20), _b.set(.14, -.18, -.97)); r2.q.premultiply(an.qT); _n.sub(_e.copy(_b).applyQuaternion(an.qT).multiplyScalar(.050));
  if (u < SALE) { _a.set(-.25, 1.42 - ag * .30, .03 + ag * .10); r2.pb.lerpVectors(_a, _n, smooth(.04, AGARRA, u)); } else { const s = smooth(SALE - .06, .88, u), w = 1 - s; _c.copy(_n); _c.y += .20; _c.x -= .20; _c.z += .06; _e.set(-.22, 1.46 - ag * .30, .13 + ag * .08); r2.pb.set(0, 0, 0).addScaledVector(_n, w * w).addScaledVector(_c, 2 * s * w).addScaledVector(_e, s * s); }
  r2.b = smooth(0, .24, u) * (1 - smooth(.72, 1, u)); r2.bq = smooth(.02, .26, u) * (1 - smooth(.46, .90, u));
  // para llegar a la espalda se destuerce un poco, abre el hombro y levanta el codo; después gira otra vez con la flecha
  const w = smooth(0, .28, u) * (1 - smooth(.50, .86, u)), g = smooth(0, .24, u) * (1 - smooth(.44, .92, u)) * ap; an.fw.R *= 1 - r2.b; v[K.co] += .40 * g; v[K.gc] += .22 * g; v[K.co + 1] -= .06 * w; v[K.co + 2] += .05 * w; v[K.eR] = lerp(v[K.eR], -.62, w); v[K.eR + 1] = lerp(v[K.eR + 1], .72, w); v[K.eR + 2] = lerp(v[K.eR + 2], .30, w);
  if (u >= 1) { q.va = false; q.ok = true; } return 0;
}
// los dedos: abiertos al ir, cerrados desde que la agarra
export const dedosFlecha = (j) => (j.fle.va ? lerp(.30, 1.30, smooth(AGARRA - .06, AGARRA + .03, j.fle.u)) : null);
// después de resolver los brazos: mientras no está calzada, la flecha viaja en la punta de los dedos
export function llevaFlecha(j) {
  const U = j.objArma && j.objArma.userData, f = U && U.flecha, q = j.fle, an = j.an; if (!f || !q || !q.va || q.u < .30) return; const u = q.u; _f.set(.026, -an.palma - .050, 0).applyQuaternion(an.qM).add(an.pM); _i.copy(an.qA).invert();
  _d.copy((j.per.id === 'eira' ? SACA.eira : SACA.otro).d).applyQuaternion(an.qT); q0.setFromUnitVectors(_z, _d); qv.setFromUnitVectors(_z, _v); qa.copy(q0).slerp(qv, smooth(.46, .68, u)).slerp(an.qA, smooth(.62, .94, u));
  _a.copy(f.position); f.position.copy(_f).addScaledVector(_d.set(0, 0, 1).applyQuaternion(qa), -PLUMA).sub(an.pA).applyQuaternion(_i).lerp(_a, smooth(.88, 1, u)); f.quaternion.copy(_i).multiply(qa); /* lo que todavía está adentro de la mochila no se ve */ f.scale.set(1, 1, lerp(.32, 1, smooth(.40, .62, u)));
}
