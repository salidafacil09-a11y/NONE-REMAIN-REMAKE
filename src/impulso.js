// Las paredes que una sola no puede. La otra se pone de costado contra la pared y hace estribo con las manos; la que manejás pisa ahí, la
// levanta y llega al borde. Arriba se agacha, le da la mano y suben las dos
//   juntas   lo de arriba, entero: es el paso de una zona a la otra
//   sola     sube nada más la que manejás (arriba no hay de dónde agarrar a la otra)
//   falla    ni así se llega: prueban, no alcanza y la baja
// o: { x, z  un punto de la cara de la pared · a  para dónde se entra (yaw) · lado  de qué lado se pone la que ayuda (1 izquierda) · alto  a
// qué altura está el borde (y del mundo) · tipo · texto · puede() · al(qué)  'va' | 'arriba' | 'juntas' | 'falla' }
import * as T from 'three';
import { sujetar, soltar } from './sujeto.js';
import { buscar } from './trepar.js';
import { K, codo, dedos, l1, l3, local, mano, palma, pie } from './posa.js';
import { angDiff, clamp, lerp, smooth } from './util.js';
const V = () => new T.Vector3(), _m = V(), _p = V(), PI = Math.PI, S = Math.sin;
const SUBE = 1.02, MANO0 = .50, T1 = .42, T2 = .86, T3 = 1.30; /* cuánto la levanta (m), a qué altura arma el estribo y los tiempos: pisa, sube, suelta */
// la que hace estribo. q.p: el lugar del mundo donde junta las manos · q.u: cuánto levantó (0-1)
function poseEstribo(j, P, q) {
  const an = j.an, w = smooth(0, .30, q.t), u = q.u || 0, e = 1 - (q.sale || 0), k = w * e, r = .006 * S(q.t * 2.1); local(j, q.p.x, q.p.y, q.p.z, _m); const baja = lerp(.40, .05, u); l3(P, K.ca, 0, -baja, lerp(-.10, .02, u), k); l3(P, K.gc, 0, lerp(.24, .04, u), 0, k); l3(P, K.co, 0, lerp(.50, -.06, u) + r, 0, k); l1(P, K.cz, 0, k); l1(P, K.cz + 1, lerp(-.25, -.62, u), k); pie(P, 'L', .19, an.tob, .10, 0, .28, 0, k); pie(P, 'R', -.19, an.tob, -.12, 0, -.28, 0, k);
  mano(P, 'L', _m.x + .035, _m.y, _m.z, k); mano(P, 'R', _m.x - .035, _m.y - .02, _m.z + .015, k); palma(P, 'L', [-.85, -.1, .4], [.05, .98, .1], k); palma(P, 'R', [.85, -.1, .4], [-.05, .98, .1], k); codo(P, 'L', .85, -.45, -.25, k); codo(P, 'R', -.85, -.45, -.25, k); dedos(P, 'L', .75, k); dedos(P, 'R', .75, k); P.v[K.ag] = 0;
}
// la que sube. q.f: cuánto pisó (0-1) · q.u: cuánto la levantaron · q.s: de qué lado está la otra (1 izquierda) · q.p: el estribo · q.w: la pared
function poseSubida(j, P, q) {
  const an = j.an, f = q.f || 0, u = q.u || 0, s = q.s, A = s > 0 ? 'L' : 'R', B = s > 0 ? 'R' : 'L', w = smooth(0, .22, q.t) * (1 - (q.sale || 0)); local(j, q.p.x, q.p.y, q.p.z, _m); const x = s * (_m.x * s * .5 + .05), py = _m.y + .055; l3(P, K.ca, s * .03 * f, lerp(lerp(0, -.05, f), 0, u), lerp(0, .06, f), w); l3(P, K.gc, 0, lerp(.02, .14, f) * (1 - u), 0, w); l3(P, K.co, 0, lerp(0, .16, f) * (1 - u) - .10 * u, 0, w); l1(P, K.cz, 0, w); l1(P, K.cz + 1, -.10 * f - .42 * u, w);
  /* el pie que pisa el estribo y el que queda colgando */ pie(P, A, lerp(s * .10, x, f), lerp(an.tob, py, f), lerp(0, _m.z, f), -.25 * f * (1 - u) + .25 * u, s * .10, 0, w); pie(P, B, -s * .11, an.tob + .03 * u, lerp(0, -.10, f) - .06 * u, .30 * f + .35 * u, -s * .10, -.2 * f, w);
  /* primero se apoya en el hombro de la otra y en la pared; después estira los dos brazos */ const pz = Math.max(.24, q.w / j.per.esc - .03); mano(P, A, lerp(s * .24, s * .19, u), lerp(1.22, 1.98, u), lerp(pz - .10, pz - .02, u), w * f); mano(P, B, -s * .20, lerp(1.30, 1.98, u), pz - .02, w * f); for (const [l, k] of [[A, s], [B, -s]]) { palma(P, l, [0, lerp(.8, .97, u), .3], [-k * .1, -.25, .95], w * f); codo(P, l, k * .75, -.6 + .3 * u, .1, w * f); dedos(P, l, .35, w * f); } P.v[K.ag] = 0;
}
// arriba, agachada contra el borde. q.s: de qué lado queda la otra · q.p: por dónde le agarra la mano · q.k: cuánto tiró (0-1)
function poseTira(j, P, q) {
  const an = j.an, s = q.s, A = s > 0 ? 'L' : 'R', B = s > 0 ? 'R' : 'L', w = smooth(0, .38, q.t) * (1 - (q.sale || 0)), k = q.k || 0; local(j, q.p.x, q.p.y, q.p.z, _m); l3(P, K.ca, 0, lerp(-.50, -.30, k), lerp(-.06, -.20, k), w); l3(P, K.gc, s * .16, lerp(.62, .20, k), s * lerp(.18, .02, k), w); l3(P, K.co, s * .12, lerp(.62, .10, k), s * .10, w); l1(P, K.cz, s * .15, w); l1(P, K.cz + 1, lerp(.18, .20, k), w); pie(P, A, s * .16, an.tob, .16, 0, s * .2, 0, w); pie(P, B, -s * .15, an.tob + .02, -.36, 1.05, -s * .12, -.7, w);
  mano(P, A, _m.x, _m.y, _m.z, w); palma(P, A, [-s * .10, -.80, .55], [s * .25, -.45, -.75], w); codo(P, A, s * .7, .2, -.6, w); dedos(P, A, 1.1, w); mano(P, B, -s * .30, lerp(.10, .42, k), lerp(.30, .16, k), w); palma(P, B, [-s * .2, -.10, .9], [0, -1, -.1], w); codo(P, B, -s * .9, .1, -.3, w); dedos(P, B, .3, w); P.v[K.ag] = 0;
}
export class Impulso {
  constructor(c, o) {
    this.c = c; Object.assign(this, { lado: 1, tipo: 'juntas', texto: 'Impulso' }, o); this.e = 0; this.t = 0; this.n = [S(o.a), Math.cos(o.a)]; this.l = [this.n[1] * this.lado, -this.n[0] * this.lado]; this.y = c.M.fis.piso(o.x - this.n[0] * .8, o.z - this.n[1] * .8, o.y0 ?? c.M.alt(o.x - this.n[0] * .8, o.z - this.n[1] * .8) + .2, .3); const [ex, ez] = this.en(.40, .0); this.est = V().set(ex, this.y + MANO0, ez);
    this.k = c.C.mover({ x: o.x - this.n[0] * .6, y: this.y + 1.1, z: o.z - this.n[1] * .6, r: 1.5, texto: this.texto, impulso: this, puede: () => this.e === 0 && !!c.J.ali.usada && c.J.ali.on && !c.J.ali.riesgo && c.J.jug.pos.y < this.alto - 1 && (!this.puede || this.puede()), usa: () => this.empezar() }); this.ka = null;
  }
  // un lugar visto desde la pared: d metros para afuera, l para el lado de la que ayuda
  en(d, l) { return [this.x - this.n[0] * d + this.l[0] * l, this.z - this.n[1] * d + this.l[1] * l]; }
  empezar() { const c = this.c, J = c.J, A = J.ali; if (this.e) return; this.e = 1; this.t = 0; c.traba = true; this.ti = 0; this.ar = false; if (J.jug.agachado) J.jug.agachado = false; if (this.al) this.al('va'); A.manda((cu, dt) => this.ella(cu, dt)); c.manejo = (E) => this.boton(E); J.son.tocar('ropa', .8); }
  // caminar hasta un lugar, sin camino (son pasos). Devuelve true si ya está ahí y mirando
  static lleva(cu, x, z, yaw, dt, corre) { const dx = x - cu.pos.x, dz = z - cu.pos.z, d = Math.hypot(dx, dz); if (d > .09) { cu.ir(dx, dz, clamp(.38 + d * .5, .42, 1), corre && d > 2.2); if (d > .7) { cu.mirarA(Math.atan2(dx, dz), 0, 9, dt); return false; } } cu.mirarA(yaw, 0, 12, dt); const g = angDiff(yaw, cu.yaw); cu.yaw += clamp(g * 9, -7, 7) * dt; if (d <= .09) { cu.vel.x *= .6; cu.vel.z *= .6; } return d < .14 && Math.abs(g) < .25; }
  // mientras dura, la que manejás va sola a su lugar
  boton(E) { const j = this.c.J.jug, f = this.c.J.cam.yaw, q = { ...E, mx: 0, my: 0, correr: false, apuntar: false, atacar: false, atacarM: false, esquivar: false, saltar: false, agachar: false, recargar: false, x2: false, escuchar: false, usar: false, fijar: false, cambiar: false }; if (this.va) { const dx = this.va[0] - j.pos.x, dz = this.va[1] - j.pos.z, d = Math.hypot(dx, dz); if (d > .10) { const m = clamp(.36 + d * .5, .40, .9), x = dx / d, z = dz / d, s = S(f), k = Math.cos(f); q.my = -(x * s + z * k) * m; q.mx = (-x * k + z * s) * m; } } return q; }
  ella(cu, dt) {
    const J = this.c.J, A = J.ali; if (this.e === 1) { const [x, z] = this.en(.36, .50); this.ti += dt; const l = Math.hypot(x - cu.pos.x, z - cu.pos.z); if (this.ti > 5.5 && l > .3) { cu.poner(x, z, 0); cu.yaw = Math.atan2(-this.l[0], -this.l[1]); } if (l > 1.6 && !J.enem.ruta.recta(cu.pos.x, cu.pos.z, x, z)) A.va(dt, _p.set(x, cu.pos.y, z).clone(), 1, l > 2.5, .3); else this.lista = Impulso.lleva(cu, x, z, Math.atan2(-this.l[0], -this.l[1]), dt, true); if (this.lista && !this.seP) { this.seP = true; } return; }
    if (this.e === 4) { /* se quedó abajo, esperando que le des la mano */ const [x, z] = this.en(1.25, 0), d = Math.hypot(x - cu.pos.x, z - cu.pos.z); this.ti += dt; if (d > .25) { cu.ir(x - cu.pos.x, z - cu.pos.z, .5); } cu.mirar(J.jug.pos, 6, dt, 1); if (this.ti > 7 && !this.dijo) { this.dijo = true; if (this.al) this.al('espera'); } return; }
    if (this.e === 5) { if (!cu.trepa && !this.ar) { const [x, z] = this.en(.62, 0); if (this.t > .30 && Impulso.lleva(cu, x, z, this.a, dt, true) || this.t > 1.6) { this.ar = true; const O = this.borde(cu); if (O) { O.dur = 2.35; cu.trepar(O); } } } return; }
  }
  // el borde, visto desde donde esté parada
  borde(cu) { const F = this.c.M.fis, p = _p.copy(cu.pos), y0 = p.y; p.y = Math.max(y0, this.alto - 2.4); const O = buscar(F, p, this.n[0], this.n[1], .27); if (!O || O.tipo === 'salto') return null; O.y0 = y0; O.tipo = 'borde'; O.h = O.top - y0; return O; }
  paso(dt) {
    if (!this.e) return; const c = this.c, J = c.J, j = J.jug, A = J.ali, cu = A.cu; this.t += dt; const s = this.lado;
    if (!A.usada || j.muerto) { this.corta(); return; }
    if (this.e === 1) { this.va = this.en(.96, 0); const d = Math.hypot(this.va[0] - j.pos.x, this.va[1] - j.pos.z), g = angDiff(this.a, j.yaw); if (d < .3) j.yaw += clamp(g * 7, -6, 6) * dt; if (this.lista && (d < .16 && Math.abs(g) < .3 || this.t > 6.5)) { this.e = 2; this.t = 0; this.va = null; const q = sujetar(cu, 'estribo', { con: false, oculta: true, guion: true, mez: .22, dura: 1e9, pose: poseEstribo, p: this.est, u: 0 }), r = sujetar(j, 'impulso', { con: false, oculta: true, mez: .18, dura: 1e9, pose: poseSubida, p: this.est, w: .5, f: 0, u: 0, s, de0: [j.pos.x, j.pos.z] }); if (!q || !r) { this.corta(); return; } } return; }
    if (this.e === 2) { const q = cu.suj, r = j.suj; if (!q || !r || r.tipo !== 'impulso') { this.corta(); return; } const t = this.t - .30, f = smooth(0, T1, t), u = smooth(T1 + .06, T2, t), [x, z] = this.en(lerp(.72, .44, smooth(.05, T1, t)), 0), k0 = smooth(-.30, .05, t); j.pos.x = lerp(r.de0[0], x, k0); j.pos.z = lerp(r.de0[1], z, k0); j.pos.y = this.y + SUBE * u; this.est.y = this.y + lerp(MANO0, MANO0 + SUBE, u); j.yaw += angDiff(this.a, j.yaw) * Math.min(1, dt * 10); r.f = f; r.u = q.u = u; r.w = lerp(.72, .44, smooth(.05, T1, t)); if (f > .9 && !this.p1) { this.p1 = true; J.son.sonar('ropa', 1.1, .8, cu.pos, .1); J.son.sonar('piso', .5, 1, cu.pos, .1); } if (u > .1 && !this.p2) { this.p2 = true; J.son.voz('herido', cu.pos, .18, cu.per.id === 'eira' ? 1.25 : 1.1); }
      if (this.tipo === 'falla') { if (t > T2 + .15) { this.e = 7; this.t = 0; if (this.al) this.al('noalcanza'); } return; }
      if (t > T2 + .02) { const O = this.borde(j); if (!O) { this.corta(); return; } soltar(j, 0); j.pos.y = this.y + SUBE; O.y0 = j.pos.y; O.dur = 1.35; j.trepar(O); this.e = 3; this.t = 0; } return; }
    if (this.e === 3) { const q = cu.suj; if (q) { q.sale = smooth(.25, .8, this.t); if (this.t > .85) soltar(cu, .1); } if (!j.trepa) { c.manejo = null; this.t = 0; this.ti = 0; if (cu.suj && cu.suj.guion) soltar(cu, .1); if (this.tipo === 'sola') { this.denuevo(); A.libera(); c.traba = false; if (this.al) this.al('arriba'); } else { this.e = 4; const [x, z] = this.en(-.35, 0); this.ka = c.C.mover({ x, y: this.alto + .2, z, r: 1.7, texto: `Darle la mano a ${A.nombre}`, puede: () => this.e === 4 && j.pos.y > this.alto - .4, usa: () => this.tomar() }); if (this.al) this.al('arriba'); } } return; }
    if (this.e === 4) { /* si te fuiste, sube como pueda */ const d = Math.hypot(j.pos.x - this.x, j.pos.z - this.z); if (d > 7 || j.pos.y < this.alto - 1.2) this.sola(); return; }
    if (this.e === 5) { const r = j.suj; if (!r || r.tipo !== 'da la mano') { this.sola(); return; } const O = cu.trepa, [x, z] = this.en(-.40, .52), k = Math.min(1, dt * 9); j.pos.x += (x - j.pos.x) * k; j.pos.z += (z - j.pos.z) * k; j.yaw += angDiff(this.a + PI, j.yaw) * k; const u = O ? O.t : this.ar ? 1 : 0, [mx, mz] = this.en(.03, .20); r.p.set(mx, this.alto + lerp(-.16, .62, smooth(.34, .86, u)), mz); r.k = smooth(.34, .80, u); if (O && O.t > .24 && !this.p3) { this.p3 = true; J.son.sonar('ropa', 1.3, .9, cu.pos, .1); J.son.voz('herido', j.pos, .2, j.per.id === 'eira' ? 1.2 : 1.05); J.cam.golpe(.12); } if (this.ar && !O) { this.tf = (this.tf || 0) + dt; r.sale = smooth(0, .30, this.tf); if (this.tf > .32) { soltar(j, .1); this.termina(); } } if (this.t > 6) { soltar(j, .1); this.sola(); } return; }
    if (this.e === 7) { /* ni así: estira los brazos un rato y baja */ const q = cu.suj, r = j.suj; if (!q || !r) { this.corta(); return; } const u = 1 - smooth(1.5, 1.95, this.t), h = SUBE * u + .05 * S(this.t * 7) * smooth(.1, .3, this.t) * (1 - smooth(1.2, 1.5, this.t)); j.pos.y = this.y + Math.max(0, h); this.est.y = this.y + MANO0 + Math.max(0, h); r.u = q.u = u; if (this.t > 1.9) { r.f = 1 - smooth(1.95, 2.25, this.t); r.sale = smooth(2.1, 2.4, this.t); q.sale = r.sale; } if (this.t > 2.45) { j.pos.y = this.y; soltar(j, 0); soltar(cu, 0); this.e = 6; c.manejo = null; c.traba = false; A.libera(); if (this.al) this.al('falla'); } return; }
  }
  tomar() { const c = this.c, J = c.J, j = J.jug; if (this.e !== 4) return; this.e = 5; this.t = 0; this.tf = 0; this.ar = false; const [x, z] = this.en(.03, .2); if (!sujetar(j, 'da la mano', { con: false, oculta: true, mez: .22, dura: 1e9, pose: poseTira, s: this.lado, p: V().set(x, this.alto - .16, z), k: 0 })) { this.e = 4; } }
  // sin la mano: aparece arriba cuando no mirás
  sola() { const J = this.c.J, cu = J.ali.cu, [x, z] = this.en(-.45, 0); if (cu.suj && cu.suj.guion) soltar(cu, 0); cu.trepa = null; cu.poner(x, z, this.a); cu.pos.y = J.mundo.fis.piso(x, z, this.alto + .2, .4); this.termina(); }
  /* se puede volver a hacer: alguien se cayó, o quiso volver */
  denuevo() { this.e = 0; this.lista = this.seP = this.p1 = this.p2 = this.p3 = this.dijo = this.ar = false; this.va = null; this.est.y = this.y + MANO0; }
  termina() { const c = this.c, A = c.J.ali; this.denuevo(); c.manejo = null; c.traba = false; if (this.ka) { c.C.quitar(this.ka); this.ka = null; } A.libera(); if (this.al) this.al('juntas'); }
  corta() { const c = this.c, J = c.J; c.manejo = null; c.traba = false; if (J.jug.suj && ['impulso', 'da la mano'].includes(J.jug.suj.tipo)) soltar(J.jug, .1); J.ali.libera(); if (this.ka) { c.C.quitar(this.ka); this.ka = null; } this.denuevo(); }
  tira() { if (this.k) this.c.C.quitar(this.k); if (this.ka) this.c.C.quitar(this.ka); this.k = this.ka = null; }
}
void T3;
