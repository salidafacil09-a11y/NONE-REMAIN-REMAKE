// Lo que se mueve en la escena 1: puertas y portones, el portón del garaje, la verja de la sacristía, las cajas fuertes y el contenedor
import * as T from 'three';
import { pieza } from '../cosas.js';
import { mul, puerta } from '../piezas.js';
import { smooth } from '../util.js';
// una hoja que gira: puerta o portón. ang: cuánto se abre · caja: lo que se choca cuando está cerrada
export class Hoja {
  constructor(c, f, x, y, z, ang, caja, a = 0) { this.c = c; this.g = pieza(c.J.scene, f); this.g.position.set(x, y, z); this.a = a; this.g.rotation.y = a; this.ang = ang; this.d = caja; this.k = 0; this.q = 0; this.b = null; this.pone(true); }
  pone(on) { const F = this.c.M.fis, d = this.d; if (on && !this.b) this.b = F.box(d[0], d[1], d[2], d[3], d[4], d[5], 0, d[6] || 'madera', { nt: true }); else if (!on && this.b) { F.quitar(this.b); this.b = null; } }
  abrir(on = true, son = true, ve = 1) { if (this.q === +on) return; this.q = +on; this.ve = ve; if (on) this.pone(false); if (son) this.c.J.son.sonar(on ? 'tension' : 'golpeB', on ? .8 : .7, on ? .55 : .8, this.g.position, .25); }
  ya(on) { this.q = this.k = +on; this.pone(!on); this.g.rotation.y = this.a + this.ang * this.k; }
  paso(dt) { if (this.k === this.q) return; const v = this.ve || 1; this.k = this.q > this.k ? Math.min(1, this.k + dt * v / .8) : Math.max(0, this.k - dt * v / .45); this.g.rotation.y = this.a + this.ang * smooth(0, 1, this.k); if (this.k === this.q) { if (!this.q) this.pone(true); this.c.M.atm.sun.shadow.needsUpdate = true; } }
  tira() { this.pone(false); this.g.userData.tira(); }
}
export const deCalle = (c, x, y, z, ang, caja, t, a) => new Hoja(c, (o) => puerta(o, .55, 0, 0, 0, 1.10, 2.06, t, false), x, y, z, ang, caja, a);
// algo que sube derecho (portón, verja). mueve(k): 0 abajo, 1 arriba de todo. La caja con la que se choca sube con él
export class Sube {
  constructor(c, f, x, y, z, a, alto, caja) { this.c = c; this.g = pieza(c.J.scene, f); this.g.rotation.y = a; this.p = [x, y, z]; this.alto = alto; this.d = caja; this.b = null; this.mueve(0); }
  mueve(k) { const F = this.c.M.fis, d = this.d, y = this.alto * k; this.k = k; this.g.position.set(this.p[0], this.p[1] + y, this.p[2]); if (this.b) F.quitar(this.b); this.b = F.box(d[0], d[1], d[2], d[3], d[4] + y, d[5] + y, 0, 'chapa', { nt: true }); }
  tira() { if (this.b) this.c.M.fis.quitar(this.b); this.b = null; this.g.userData.tira(); }
}
export const porton = (c, x, y, z, w, h, sube) => new Sube(c, (o) => { const n = 6; for (let i = 0; i < n; i++) { o.caja('acanalada', 0, i * h / n, 0, w, h / n - .015, .045, { t: [.60 + (i % 2) * .03, .66, .64], ch: false, ab: true }); } for (const s of [-.36, .36]) o.caja('chapa', s * w, 0, .035, .05, h, .02, { t: .45, ch: false, ab: true }); o.caja('lona', 0, -.02, 0, w, .05, .06, { t: .12, ch: false, ab: true }); o.caja('chapa', 0, .30, .045, .22, .05, .05, { t: .5, ch: false, ab: true }); }, x, y, z, 0, sube, [x, z, w / 2, .06, y, y + h]);
export const verja = (c, x, y, z, w, h, sube) => new Sube(c, (o) => { const n = 8; for (let i = 0; i <= n; i++) o.cano('chapa', -w / 2 + i * w / n, 0, 0, -w / 2 + i * w / n, h, 0, .016, .016, { n: 5, t: [.34, .33, .34] }); for (const y1 of [.12, h * .5, h - .12]) o.caja('chapa', 0, y1, 0, w, .05, .035, { t: [.36, .35, .36], ch: false, ab: true }); for (let i = 0; i <= n; i++) o.cano('chapa', -w / 2 + i * w / n, -.06, 0, -w / 2 + i * w / n, 0, 0, .002, .016, { n: 5, t: .3, tapas: false }); }, x, y, z, Math.PI / 2, sube, [x, z, .06, w / 2, y, y + h]);
// una caja fuerte: a, para dónde mira · clave · da(): lo que hay adentro · id: para que quede abierta si ya se abrió
export class Fuerte {
  constructor(c, o) {
    Object.assign(this, o); this.c = c; const t = o.t || [.30, .36, .34]; this.g = pieza(c.J.scene, (q) => { q.caja('pintura', 0, 0, -.30, .74, .92, .04, { t, ch: false }); for (const s of [-1, 1]) q.caja('pintura', s * .345, 0, 0, .05, .92, .62, { t, ch: false }); for (const y of [0, .87]) q.caja('pintura', 0, y, 0, .74, .05, .62, { t, ch: false, ab: true }); q.caja('chapa', 0, .44, -.02, .64, .02, .5, { t: .4, ch: false, ab: true }); }); this.g.position.set(o.x, o.y, o.z); this.g.rotation.y = o.a; const C = Math.cos(o.a), S = Math.sin(o.a);
    this.h = pieza(c.J.scene, (q) => { q.caja('pintura', .31, .05, 0, .62, .82, .05, { t: mul(t, 1.15), ch: false }); q.cano('chapa', .21, .50, .02, .21, .50, .065, .065, .058, { n: 12, t: .9 }); q.cano('chapa', .21, .50, .065, .21, .50, .075, .02, .02, { n: 6, t: .3 }); q.caja('chapa', .44, .43, .03, .035, .15, .05, { t: .9, ch: false }); }); this.h.position.set(o.x - .31 * C + .30 * S, o.y, o.z + .31 * S + .30 * C); this.h.rotation.y = o.a; this.k = this.q = 0; this.b = c.M.fis.box(o.x, o.z, .37, .31, o.y, o.y + .92, o.a, 'chapa', { nt: true }); if (c.tiene.has(o.id)) { this.k = this.q = 1; this.gira(); }
    this.m = c.C.mover({ x: o.x + S * .4, y: o.y + .6, z: o.z + C * .4, r: 1.3, texto: 'Caja fuerte', puede: () => !this.q, usa: () => c.papel.clave({ titulo: o.titulo, clave: o.clave, n: this.n || (this.n = [0, 0, 0]), abre: () => this.abre() }) });
  }
  gira() { this.h.rotation.y = this.a - 1.9 * smooth(0, 1, this.k); }
  abre() { const c = this.c; this.q = 1; c.tiene.add(this.id); c.J.son.sonar('tension', .7, .5, this.g.position, .2); this.da(c, this); c.guardar(); if (this.al) this.al(c); }
  paso(dt) { if (this.k === this.q) return; this.k = Math.min(1, this.k + dt / 1.1); this.gira(); if (this.k === 1) this.c.M.atm.sun.shadow.needsUpdate = true; }
  tira() { this.c.M.fis.quitar(this.b); this.g.userData.tira(); this.h.userData.tira(); }
}
// contenedor de basura con ruedas, yendo hacia +z
export const contenedorB = (o) => { const c = [.24, .40, .31]; for (const [y, w, l, h] of [[.18, 1.04, .86, .46], [.64, 1.14, .94, .50]]) o.caja('pintura', 0, y, 0, w, h, l, { t: c, ch: false, ab: true }); o.caja('pintura', 0, 1.12, 0, 1.26, .08, 1.06, { t: mul(c, .85), ch: false, ab: true }); o.caja('lona', -.30, 1.20, 0, .60, .10, 1.04, { t: .17, ch: false }); o.caja('lona', .30, 1.20, 0, .60, .10, 1.04, { t: .19, ch: false }); o.caja('lona', 0, 1.29, 0, 1.18, .09, .98, { t: .15, ch: false }); for (const s of [-1, 1]) { o.cano('chapa', s * .64, 1.02, -.34, s * .64, 1.02, .34, .025, .025, { n: 6, t: .5 }); for (const z of [-.34, .34]) o.cano('lona', s * .42 - .04, .10, z, s * .42 + .04, .10, z, .10, .10, { n: 9, t: .12 }); } o.caja('yeso', 0, .70, .475, .34, .22, .006, { t: [.86, .84, .76], ch: false }); o.caja('yeso', 0, .70, -.475, .34, .22, .006, { t: [.86, .84, .76], ch: false }); };
void T;
