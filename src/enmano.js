// Un arma que anda sola por una escena: cuelga de alguien, está tirada en el piso o pasa de una mano a otra. En cada momento la tiene alguien
// y, cuando cambia, va del lugar en el que estaba al nuevo sin saltar. Mientras dura, no es de nadie: la escena después la guarda en el
// inventario del que se la quedó, justo cuando está en su lugar
//   mano(cu, 'R', o)   en esa mano. o.pt: por dónde la agarra (medidas del arma; si no, de la empuñadura) · o.q: cómo queda girada respecto de la
//                      mano · o.cuerpo: respecto del cuerpo (una q o una función que la devuelve)
//   sitio(cu, r)       guardada en ese lugar del cuerpo (espalda.js)
//   piso(x, y, z, q)   quieta en el mundo
import * as T from 'three';
import { modelo } from './armas.js';
import { descartar } from './modelos.js';
import { B } from './esqueleto.js';
import { giroMano } from './animacion.js';
import { codo, dedos, mano } from './posa.js';
import { smooth } from './util.js';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), _p = V(), _q = Q(), _s = V(), _a = V(), _m = new T.Matrix4();
// de la mano a un arma empuñada: el caño sigue a los dedos y la mira al pulgar
export const PUNO = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, -1, 0)));
// giro de un arma dicho con dos direcciones: para dónde va el caño y para dónde la mira
export const giroArma = (z, y) => { const Z = new T.Vector3(...z).normalize(), X = new T.Vector3(...y).cross(Z).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X, V().crossVectors(Z, X), Z)); };
export class Arma {
  // de: un cuerpo que la tiene en la mano (sale exactamente de ahí)
  constructor(J, id, de) { this.J = J; this.id = id; const m = this.m = modelo(id); m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); J.din.add(m); this.f = null; this.p = V(); this.q = Q(); this.e = 1; this.p0 = V(); this.q0 = Q(); this.t = this.d = 0; if (de && de.objArma) { de.objArma.updateWorldMatrix(true, false); de.objArma.matrixWorld.decompose(this.p, this.q, _s); this.e = _s.x; this.listo = true; } }
  va(f, d) { if (!this.m) return this; if (this.f || this.listo) { this.p0.copy(this.p); this.q0.copy(this.q); this.d = d; } else this.d = 0; this.f = f; this.t = 0; this.paso(0); return this; }
  // el centro de esa palma, en el mundo
  static palma(cu, l, o, q) { const h = cu.per.H[l === 'L' ? B.handL : B.handR]; h.matrixWorld.decompose(_a, q, _s); return o.set(l === 'L' ? -.026 : .026, -cu.an.palma, 0).applyMatrix4(h.matrixWorld); }
  mano(cu, l, o = {}, d = .16) { return this.va((p, q) => { Arma.palma(cu, l, p, q); if (o.cuerpo) { q.copy(cu.per.root.quaternion).multiply(typeof o.cuerpo === 'function' ? o.cuerpo() : o.cuerpo); } else q.multiply(o.q || PUNO); if (o.pt) p.addScaledVector(_a.fromArray(o.pt).applyQuaternion(q), -cu.per.esc); return cu.per.esc; }, d); }
  sitio(cu, r, d = .12) { return this.va((p, q) => { const S = cu.esp.sitio(r, this.id), h = cu.per.H[S.h]; p.copy(S.p).sub(cu.esp.pos[S.h]).applyMatrix4(h.matrixWorld); h.matrixWorld.decompose(_a, q, _s); q.multiply(S.q); return cu.per.esc; }, d); }
  piso(x, y, z, g, d = 0) { return this.va((p, q) => { p.set(x, y, z); q.copy(g); return 1.07; }, d); }
  // después de que los cuerpos ya tomaron su pose
  paso(dt) { if (!this.f) return; this.t += dt; const e = this.f(_p, _q), u = this.d > 0 ? smooth(0, 1, this.t / this.d) : 1; if (u >= 1) { this.p.copy(_p); this.q.copy(_q); } else { this.p.lerpVectors(this.p0, _p, u); this.q.copy(this.q0).slerp(_q, u); } this.e += (e - this.e) * u; this.m.position.copy(this.p); this.m.quaternion.copy(this.q); this.m.scale.setScalar(this.e); }
  // dónde está, visto desde el cuerpo de cu (para dársela a jugador.mez cuando la empuña de verdad)
  desde(cu) { const R = cu.per.root; R.updateMatrixWorld(true); _m.copy(R.matrixWorld).invert(); const p = this.p.clone().applyMatrix4(_m), q = R.quaternion.clone().invert().multiply(this.q); return { p, q }; }
  quitar() { if (this.m) { descartar(this.m); this.m = this.f = null; } }
}
// ---------- el recorrido de una mano ----------
// K: paradas. { a: cuándo llega · b: cuándo se va · p: dónde (medidas del cuerpo) · q: cómo queda girada · d: cuánto cierra los dedos · c: para dónde
// va el codo · alza: cuánto se arquea al venir }. p y q pueden ser funciones, para seguir a algo que se mueve. Antes de la primera sale de donde
// esté (tarda entra) y después de la última vuelve (tarda sale)
const _u = V(), _w = V(), _g = Q(), _h = Q(), val = (x) => (typeof x === 'function' ? x() : x), CODO = { R: [-.75, -.55, -.35], L: [.75, -.55, -.35] };
export function recorre(P, l, s, K, entra = .45, sale = .55) {
  const n = K.length, F = K[0], U = K[n - 1]; let w = 1, A = F, B_ = F, u = 0; if (s < F.a) w = smooth(F.a - entra, F.a, s); else if (s > U.b) { w = 1 - smooth(U.b, U.b + sale, s); A = B_ = U; } else { let i = 0; while (i < n - 1 && s >= K[i + 1].a) i++; A = B_ = K[i]; if (i < n - 1 && s > A.b) { B_ = K[i + 1]; u = smooth(A.b, B_.a, s); } } if (w <= 0) return 0;
  const a = val(A.p), b = val(B_.p), x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u + (B_.alza || 0) * 4 * u * (1 - u); mano(P, l, x, y, z, w); _g.copy(val(A.q)); if (u > 0) _g.slerp(val(B_.q), u); P[l].slerp(_g, w); dedos(P, l, A.d + (B_.d - A.d) * u, w); const c = A.c || CODO[l], d = B_.c || CODO[l]; codo(P, l, c[0] + (d[0] - c[0]) * u, c[1] + (d[1] - c[1]) * u, c[2] + (d[2] - c[2]) * u, w); return w;
}
// giro de una mano dicho con dos direcciones: para dónde van los dedos y para dónde mira la palma
export const qPalma = (l, f, m) => { const F = new T.Vector3(...f).normalize(), M = new T.Vector3(...m), b = V().crossVectors(F, M).multiplyScalar(l === 'R' ? 1 : -1); return giroMano(Q(), b, F); };
// un lugar del mundo, en las medidas del cuerpo de cu
export const enCuerpo = (cu, p) => { const c = Math.cos(cu.yaw), s = Math.sin(cu.yaw), e = cu.per.esc, x = (p.x - cu.pos.x) / e, z = (p.z - cu.pos.z) / e; return [x * c - z * s, (p.y - cu.pos.y) / e, x * s + z * c]; };
// cómo tiene que estar la mano de cu para empuñar esa arma ahí donde está
const PU_ = PUNO.clone().invert();
export const empuna = (cu, ar) => _h.setFromAxisAngle(_w.set(0, 1, 0), -cu.yaw).multiply(ar.q).multiply(PU_).clone();
// un punto del arma, en las medidas del cuerpo de cu
export const parte = (cu, ar, x, y, z) => enCuerpo(cu, _u.set(x, y, z).multiplyScalar(ar.e).applyQuaternion(ar.q).add(ar.p));
// el lugar del cuerpo donde se guarda esa arma: dónde va la mano
export const alSitio = (cu, r, id) => { const S = cu.esp.sitio(r, id), p = cu.enCuerpo(S.h, _u.copy(S.mano).sub(cu.esp.pos[S.h])); return [p.x, p.y, p.z]; };
