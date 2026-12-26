// Algo que se levanta dándole vueltas a una manivela: el portón de un garaje, la verja de una iglesia. Cada toque sube un poco; si parás,
// baja solo. Arriba del todo hay que sostenerlo: la que quedó ahí aguanta mientras manejás a la otra
// o: { x, y, z  el eje, en el mundo · a  para dónde mira la que le da vueltas · radio · texto · toque  cuánto sube cada uno · cae  cuánto
// baja por segundo · vueltas · mueve(k)  lo que se levanta (0-1) · puede() · al(qué)  'agarra' | 'arriba' | 'suelta' | 'firme' (quiso soltarla y no se puede) · no(j)  esta no la agarra · clavo: arriba queda trabada un rato }
import * as T from 'three';
import { sujetar, soltar } from './sujeto.js';
import { pieza } from './cosas.js';
import { K, codo, dedos, l1, l3, local, mano, palma, pie } from './posa.js';
import { angDiff, clamp, damp, smooth } from './util.js';
const V = () => new T.Vector3(), _m = V(), S = Math.sin, C = Math.cos;
// q.m: la manivela. Las dos manos en la empuñadura, que gira adelante del cuerpo
function pose(j, P, q) {
  const an = j.an, M = q.m, w = smooth(0, .28, q.t), f = q.fza || 0, p = M.mango(_m); local(j, p.x, p.y, p.z, _m); const u = clamp((_m.y - .98) / .2, -1, 1), t = .006 * S(q.t * 23) * M.k; l3(P, K.ca, .02 * u, -.09 + .05 * u - .05 * f, -.04, w); l3(P, K.gc, -.10 * _m.x * 4, .10 + .08 * f, 0, w); l3(P, K.co, _m.x * .9, .30 - .16 * u + .06 * f + t, 0, w); l1(P, K.cz, 0, w); l1(P, K.cz + 1, .04 - .10 * M.k, w); pie(P, 'L', .17, an.tob, .16, 0, .16, 0, w); pie(P, 'R', -.17, an.tob, -.20, .18, -.30, -.1, w);
  mano(P, 'R', _m.x - .02, _m.y - .02 + t, _m.z - .02, w); mano(P, 'L', _m.x + .06, _m.y + .02 + t, _m.z - .02, w); palma(P, 'R', [.80, -.20, .50], [-.12, -.95, -.10], w); palma(P, 'L', [-.80, -.20, .50], [.12, -.95, -.10], w); codo(P, 'R', -.85, -.35, -.2, w); codo(P, 'L', .85, -.35, -.2, w); dedos(P, 'L', 1.35, w); dedos(P, 'R', 1.35, w); P.v[K.ag] = 0;
}
export class Manivela {
  constructor(c, o) {
    this.c = c; Object.assign(this, { radio: .15, texto: 'Manivela', toque: .05, cae: .20, vueltas: 3, sirve: true }, o); this.k = 0; this.quien = null; this.rota = false; this.fza = 0; this.n = [S(o.a), C(o.a)];
    // el volante con su empuñadura; el eje sale de la pared
    const r = this.radio; this.g = pieza(c.J.scene, (q) => { q.cano('chapa', 0, 0, .02, 0, 0, -.14, .022, .022, { n: 7, t: [.42, .44, .44] }); q.cano('chapa', 0, 0, -.02, 0, 0, .015, .05, .05, { n: 10, t: [.50, .46, .42] }); q.caja('chapa', r / 2, -.014, .02, r, .028, .016, { t: [.62, .30, .22], ch: false, ab: true }); q.cano('madera', r, 0, .02, r, 0, .13, .017, .015, { n: 7, t: [.62, .46, .34] }); }); this.g.position.set(o.x, o.y, o.z); this.g.rotation.order = 'YXZ'; this.g.rotation.y = o.a + Math.PI; this.pinta();
    this.kc = c.C.mover({ x: o.x - this.n[0] * .3, y: o.y, z: o.z - this.n[1] * .3, r: 1.35, texto: this.texto, puede: () => this.sirve && !this.rota && !this.quien && (!this.puede || this.puede()), usa: () => { if (!this.no || !this.no(c.J.jug)) this.agarra(c.J.jug); } });
  }
  get ang() { return -this.k * this.vueltas * 2 * Math.PI + .9; }
  // dónde está la empuñadura ahora, en el mundo (al medio de la mano)
  mango(o) { const a = this.ang, r = this.radio, yaw = this.a + Math.PI, x = C(a) * r, y = S(a) * r, z = .08; return o.set(this.x + x * C(yaw) + z * S(yaw), this.y + y, this.z - x * S(yaw) + z * C(yaw)); }
  pinta() { this.g.rotation.z = this.ang; if (this.mueve) this.mueve(this.k); }
  lugar() { return [this.x - this.n[0] * .47, this.z - this.n[1] * .47]; }
  // la agarra la que manejás
  agarra(j) { const c = this.c; if (this.quien || this.rota) return; this.quien = j; this.tS = 0; sujetar(j, 'manivela', { con: false, oculta: true, guion: true, mez: .22, dura: 1e9, pose, m: this, fza: 0 }); c.mano = this; c.J.son.sonar('ropa', .8, 1, j.pos, .1); if (this.al) this.al('agarra'); }
  // un toque
  da() { const J = this.c.J; if (!this.quien || this.lleno) return; this.debe = Math.min(.16, (this.debe || 0) + this.toque); this.tT = 0; this.fza = 1; if (this.quien.suj) this.quien.suj.fza = 1; J.son.sonar('cerrojo', .55, .62 + this.k * .25 + Math.random() * .06, this.g.position, .15); if (Math.random() < .5) J.son.sonar('tension', .35, .6 + this.k * .3, this.g.position, .2); if (J.op.vibra && navigator.vibrate) navigator.vibrate(12); J.ruido(this.g.position, 5); }
  // queda la otra sosteniendo: b deja de ser la que manejás
  sigue(cu, dt) { const [x, z] = this.lugar(), k = 1 - Math.exp(-dt * 12); cu.pos.x += (x - cu.pos.x) * k; cu.pos.z += (z - cu.pos.z) * k; cu.yaw += angDiff(this.a, cu.yaw) * k; cu.mirarA(this.a, 0, 10, dt); if (!cu.suj) sujetar(cu, 'manivela', { con: false, oculta: true, guion: true, mez: .12, dura: 1e9, pose, m: this, fza: .4 }); }
  // volviste a la que la estaba sosteniendo: sigue ahí hasta que la muevas
  retoma(j) { this.quien = j; this.tS = -.25; sujetar(j, 'manivela', { con: false, oculta: true, guion: true, mez: .10, dura: 1e9, pose, m: this, fza: .4 }); this.c.mano = this; }
  suelta() { const q = this.quien, c = this.c; if (!q) return; this.quien = null; this.lleno = false; if (c.mano === this) c.mano = null; if (q.suj && q.suj.m === this) soltar(q, 0); if (this.al) this.al('suelta'); }
  paso(dt) {
    const c = this.c, J = c.J, j = J.jug, q = this.quien; this.fza = Math.max(0, this.fza - dt * 3.2); if (q && q.suj) q.suj.fza = Math.max(q === j ? 0 : .35, q.suj.fza - dt * 3.2); const k0 = this.k;
    if (q === j) { /* la que manejás: a su lugar, y se va si empuja la palanca un rato o rueda */ if (!j.suj || j.suj.m !== this) { this.quien = null; this.lleno = false; if (c.mano === this) c.mano = null; if (this.al) this.al('suelta'); } else { const [x, z] = this.lugar(), k = 1 - Math.exp(-dt * 12); j.pos.x += (x - j.pos.x) * k; j.pos.z += (z - j.pos.z) * k; j.yaw += angDiff(this.a, j.yaw) * k; const E = J.ent.E; if (E.atacar && !c.cine.on) this.da(); const m = Math.hypot(E.mx, E.my); this.tS = m > .6 ? (this.tS || 0) + dt : 0; if (!c.cine.on && (this.tS > .45 || E.esquivar)) { if (!this.firme) this.suelta(); else { this.tS = -1.2; if (this.al) this.al('firme'); } } } }
    if (this.rota) { this.k = damp(this.k, 0, 3, dt); } else if (this.quien) { if (this.quien === j && !this.lleno) { /* lo que pediste con los toques entra de a poco; si dejás de darle, se viene para abajo */ this.tT = (this.tT ?? 9) + dt; const s = Math.min(this.debe || 0, dt * .62); this.debe = (this.debe || 0) - s; this.k = clamp(this.k + s - (this.tT > .5 ? this.cae * dt * Math.min(1, (this.tT - .5) * 2) : 0), 0, 1); if (this.k >= 1) { this.lleno = true; this.k = 1; J.son.sonar('cerrojo', 1, .5, this.g.position, .2); if (this.al) this.al('arriba'); } } }
    else if (this.k > 0) { /* nadie la tiene: se viene abajo */ this.vc = Math.min(3.2, (this.vc || 0) + dt * 5); this.k = Math.max(0, this.k - this.vc * dt); if (this.k === 0) { this.golpazo(); this.vc = 0; } } if (this.quien) this.vc = 0;
    if (this.k !== k0) { this.pinta(); this.mov = true; } else if (this.mov) { this.mov = false; c.M.atm.sun.shadow.needsUpdate = true; }
  }
  golpazo() { const J = this.c.J, p = this.cae0 || this.g.position; J.son.sonar('sarten', .9, .42, p, .3); J.son.sonar('caeB', 1.1, .6, p, .3); J.fx.polvo(p, 14, 1.2); J.ruido(p, 16); this.c.M.atm.sun.shadow.needsUpdate = true; }
  // se parte: la empuñadura cae al piso y ya no sirve
  rompe() { this.rota = true; this.sirve = false; const q = this.quien; this.suelta(); void q; this.g.position.y = this.c.M.fis.piso(this.x - this.n[0] * .35, this.z - this.n[1] * .35, this.y, .3) + .05; this.g.position.x -= this.n[0] * .42; this.g.position.z -= this.n[1] * .42; this.g.rotation.set(1.45, this.a + 2.2, .4); this.c.J.son.sonar('cerrojo', 1.2, .42, this.g.position, .2); }
  tira() { if (this.quien) this.suelta(); this.c.C.quitar(this.kc); this.g.userData.tira(); }
}
