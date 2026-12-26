// Una cosa pesada con ruedas que se empuja por un camino derecho hasta donde sirve (un contenedor de basura contra una pared). Se agarra de
// atrás y se empuja con la palanca para adelante; la otra viene a ayudar y entonces va más ligero. Al llegar queda trabada y se puede trepar
// o: { de [x, z], a [x, z], y  altura del piso · hx (medio ancho), hz (medio largo, en la dirección en que va), h · hace(o) la dibuja con obra.js, en
// el origen y yendo hacia +z · texto · puede() · al(qué)  'agarra' | 'suelta' | 'mitad' | 'llega' }
import * as T from 'three';
import { sujetar, soltar } from './sujeto.js';
import { pieza } from './cosas.js';
import { K, codo, dedos, l1, l3, mano, palma, pie } from './posa.js';
import { angDiff, clamp, damp, smooth } from './util.js';
const S = Math.sin, C = Math.cos, V = () => new T.Vector3(), _p = V();
// el cuerpo tirado para adelante, los brazos firmes y las piernas haciendo fuerza. q.r: lo que caminó · q.f: cuánto empuja
function pose(j, P, q) {
  const an = j.an, w = smooth(0, .30, q.t), f = q.f || 0, e = q.e, a = e.s / .92 * 6.283 + (q.fase || 0), b = S(a); l3(P, K.ca, .015 * C(a), -.13 - .05 * f + .012 * S(a * 2), -.10 - .10 * f, w); l3(P, K.gc, .05 * b * f, .22 + .22 * f, 0, w); l3(P, K.co, -.05 * b * f, .22 + .12 * f, 0, w); l1(P, K.cz, 0, w); l1(P, K.cz + 1, -.18 - .22 * f, w);
  for (const [l, s] of [['L', 1], ['R', -1]]) { const u = a + (s > 0 ? 0 : Math.PI), al = Math.max(0, S(u)) * .09 * f; pie(P, l, s * .13, an.tob + al, -.16 - .12 * f - .27 * C(u) * (.35 + .65 * f), (.35 + .30 * C(u)) * f, s * .10, -.25 * f, w); const y = (e.h > 1.05 ? 1.02 : e.h - .02) / j.per.esc, z = .52 / j.per.esc; mano(P, l, s * .20, y, z, w); palma(P, l, [-s * .10, .93, .25], [0, -.25, .96], w); codo(P, l, s * .80, -.45, -.1, w); dedos(P, l, .35, w); } P.v[K.ag] = 0;
}
export class Empuje {
  constructor(c, o) {
    this.c = c; Object.assign(this, { texto: 'Empujar', vel: .62 }, o); const dx = o.a[0] - o.de[0], dz = o.a[1] - o.de[1]; this.L = Math.hypot(dx, dz); this.n = [dx / this.L, dz / this.L]; this.yaw = Math.atan2(dx, dz); this.s = 0; this.v = 0; this.on = false; this.ya = false; this.g = pieza(c.J.scene, o.hace); this.g.rotation.y = this.yaw; this.b = null; this.ay = 0; this.pone(true);
    this.k = c.C.mover({ x: 0, y: o.y + 1.0, z: 0, r: 1.5, texto: this.texto, puede: () => !this.on && !this.ya && !c.J.ali.riesgo && (!this.puede || this.puede()) && this.atras(c.J.jug), usa: () => this.agarra() }); this.lugarK();
  }
  get x() { return this.de[0] + this.n[0] * this.s; } get z() { return this.de[1] + this.n[1] * this.s; }
  // ¿está parado del lado de donde se empuja?
  atras(j) { const x = j.pos.x - this.x, z = j.pos.z - this.z; return x * this.n[0] + z * this.n[1] < -this.hz * .55; }
  lugarK() { const d = this.hz + .1; this.k.p.set(this.x - this.n[0] * d, this.y + 1, this.z - this.n[1] * d); }
  // la caja con la que se choca se mueve con ella
  pone(on) { const F = this.c.M.fis; if (this.b) { F.quitar(this.b); this.b = null; } this.g.position.set(this.x, this.y, this.z); if (on) this.b = F.box(this.x, this.z, this.hx, this.hz, this.y, this.y + this.h, this.yaw, 'chapa', this.on && !this.ya ? { nt: true } : {}); }
  // d: para el costado (m) de la que empuja
  lugar(d) { const h = this.hz + .43; return [this.x - this.n[0] * h + this.n[1] * d, this.z - this.n[1] * h - this.n[0] * d]; }
  agarra() { const c = this.c, J = c.J, j = J.jug; if (this.on || this.ya) return; if (!sujetar(j, 'empuja', { con: false, oculta: true, mez: .25, dura: 1e9, pose, e: this, f: 0 })) return; this.on = true; this.tA = 0; this.tS = 0; this.tE = 0; /* vos del lado que no está ella: así no tiene que pasarte por encima */ const la = (p) => (p.x - this.x) * this.n[1] - (p.z - this.z) * this.n[0], a = J.ali.usada && J.ali.on ? J.ali.cu.pos : null; this.lad = (a && Math.hypot(a.x - j.pos.x, a.z - j.pos.z) < 5 ? la(j.pos) - la(a) : la(j.pos)) > 0 ? .33 : -.33; if (J.ali.usada && J.ali.on && !J.ali.riesgo) J.ali.manda((cu, dt) => this.ella(cu, dt)); if (this.al) this.al('agarra'); }
  ella(cu, dt) { const [x, z] = this.lugar(-this.lad), l = Math.hypot(x - cu.pos.x, z - cu.pos.z); if (!cu.suj) { /* trabada al lado: se acomoda */ if (l < 1.5 && (this.tE += dt) > 1.6) { const k = Math.min(1, dt * 3.4); cu.pos.x += (x - cu.pos.x) * k; cu.pos.z += (z - cu.pos.z) * k; } if (l > .22) { const R = this.c.J.enem.ruta; if (l > 1.4 && !R.recta(cu.pos.x, cu.pos.z, x, z)) this.c.J.ali.va(dt, _p.set(x, cu.pos.y, z).clone(), 1, l > 2.5, .3); else cu.ir(x - cu.pos.x, z - cu.pos.z, clamp(.35 + l * .6, .4, 1), l > 2.5); cu.mirarA(l > .8 ? Math.atan2(x - cu.pos.x, z - cu.pos.z) : this.yaw, 0, 9, dt); } else if (Math.abs(angDiff(this.yaw, cu.yaw)) > .4) { cu.mirarA(this.yaw, 0, 12, dt); cu.yaw += clamp(angDiff(this.yaw, cu.yaw) * 9, -7, 7) * dt; } else sujetar(cu, 'empuja', { con: false, oculta: true, guion: true, mez: .25, dura: 1e9, pose, e: this, f: 0, fase: 1.4 }); } else { const k = 1 - Math.exp(-dt * 14); cu.pos.x += (x - cu.pos.x) * k; cu.pos.z += (z - cu.pos.z) * k; cu.yaw += angDiff(this.yaw, cu.yaw) * k; cu.suj.f = this.f || 0; } }
  suelta() { if (!this.on) return; const c = this.c, J = c.J; this.on = false; this.v = 0; if (J.jug.suj && J.jug.suj.e === this) soltar(J.jug, 0); J.ali.libera(); if (this.al) this.al('suelta'); c.M.atm.sun.shadow.needsUpdate = true; }
  paso(dt) {
    if (!this.on) return; const c = this.c, J = c.J, j = J.jug, q = j.suj; if (!q || q.e !== this) { this.suelta(); return; } this.tA += dt; const E = J.ent.E, f = J.cam.yaw, fx = S(f), fz = C(f), wx = fx * -E.my - fz * E.mx, wz = fz * -E.my + fx * E.mx, em = c.cine.on ? 0 : clamp(wx * this.n[0] + wz * this.n[1], -1, 1), m = Math.hypot(E.mx, E.my); this.tS = m > .6 && em < -.35 ? this.tS + dt : 0; if (!c.cine.on && (this.tS > .30 || E.esquivar || E.usar && this.tA > .4)) { this.suelta(); return; }
    const dos = J.ali.usada && J.ali.cu.suj && J.ali.cu.suj.e === this, ob = this.tA > .35 && em > .2 ? this.vel * (dos ? 1.25 : .62) * smooth(.15, .8, em) : 0; this.v = damp(this.v, ob, ob ? 2.6 : 7, dt); this.f = damp(this.f || 0, em > .2 ? 1 : 0, 6, dt); q.f = this.f; if (this.v < .01) this.v = 0; const s0 = this.s; this.s = Math.min(this.L, this.s + this.v * dt); if (this.s !== s0) { this.pone(true); this.lugarK(); this.tR = (this.tR || 0) - dt; if (this.tR <= 0) { this.tR = .34 + Math.random() * .22; J.son.sonar('tension', .5, .42 + Math.random() * .12, this.g.position, .25); if (Math.random() < .4) J.son.sonar('sarten', .16, .5, this.g.position, .2); J.ruido(this.g.position, 6); } this.tD = (this.tD || 0) - dt; if (this.tD <= 0) { this.tD = .22; J.fx.polvo(_p.set(this.x + this.n[1] * this.hx * .8, this.y, this.z), 1, .35); } if (!this.mit && this.s > this.L * .45) { this.mit = true; if (this.al) this.al('mitad'); } }
    { const [x, z] = this.lugar(this.lad), k = 1 - Math.exp(-dt * 14); j.pos.x += (x - j.pos.x) * k; j.pos.z += (z - j.pos.z) * k; j.yaw += angDiff(this.yaw, j.yaw) * k; }
    if (this.s >= this.L - .06) { this.fija(); J.son.sonar('sarten', .8, .5, this.g.position, .3); J.son.sonar('caeB', .8, .8, this.g.position, .2); J.cam.golpe(.25); J.fx.polvo(this.g.position, 8, .8); this.suelta(); c.M.caminos(); if (this.al) this.al('llega'); }
  }
  // en su lugar definitivo (también cuando se empieza desde un punto de control de más adelante)
  fija() { this.ya = true; this.s = this.L; this.pone(true); this.lugarK(); this.c.M.atm.sun.shadow.needsUpdate = true; }
  tira() { if (this.on) this.suelta(); if (this.b) this.c.M.fis.quitar(this.b); this.b = null; this.c.C.quitar(this.k); this.g.userData.tira(); }
}
