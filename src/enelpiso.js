// Estar en el piso, visto por el jugador: rodar para salir de ahí y lo que hacen los demás cuando te ven tirado (vienen a rematarte)
//   rodar       el botón de esquivar, estando en el piso, hace dar una vuelta de costado y pararse enseguida
//   Caido       el jugador como víctima de una escena de remates.js. El que remata avisa con todo el cuerpo: hasta el instante del golpe se
//               puede salir rodando. El arma queda clavada en la tierra y el que pegó, vendido. Si se sale justo, se le rompe la postura
//   queLeToca   de los que están cerca, quién se anima (uno solo, y no siempre)
import * as T from 'three';
import { K } from './animacion.js';
import { empezar, lista, poseVictima, primero } from './remates.js';
import { poseCaido, sujetar, soltar } from './sujeto.js';
import { rompe } from './postura.js';
import { vibra } from './tacto.js';
import { angDiff, clamp, damp, lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _a = V();
export const VUELTA = .42; // cuánto tarda en dar la vuelta (s)
const JUSTO = .24, ESPERA = 11; // último instante que cuenta como justo · cuánto pasa entre un remate y otro (s)
// ---------- rodar en el piso ----------
// lado: 1 para la izquierda del cuerpo, -1 para la derecha
export function rodarPiso(j, lado, rap = 1.9) {
  const s = j.suj, boca = s && s.boca || -1, q = sujetar(j, 'gira', { con: true, mez: .06, lado, boca, rap }); if (!q) return; j.J.son.tocar('esquive', .9, .85); j.J.son.sonar('ropa', 1.1, .8, j.pos, .05); vibra(j.J, 14); return q;
}
// para qué lado: el de la palanca; si no se está tocando, el que se aleja de ese lugar
export function ladoDe(j, E, cam, de) { const m = Math.hypot(E.mx, E.my), c = Math.cos(j.yaw), s = Math.sin(j.yaw); let x, z; if (m > .25) { const f = cam.yaw, a = Math.sin(f), b = Math.cos(f); x = a * -E.my - b * E.mx; z = b * -E.my + a * E.mx; } else if (de) { x = j.pos.x - de.x; z = j.pos.z - de.z; } else return Math.random() < .5 ? 1 : -1; return x * c - z * s >= 0 ? 1 : -1; }
export function girando(j, dt) {
  const q = j.suj, u = clamp(q.t / VUELTA, 0, 1), v = 3.0 * (1 - .55 * u) * (u < 1 ? 1 : 0), c = Math.cos(j.yaw), s = Math.sin(j.yaw), F = j.J.mundo.fis; F.mover(j.pos, c * q.lado * v * dt, -s * q.lado * v * dt, .25, .9, .3); j.pos.y = damp(j.pos.y, F.piso(j.pos.x, j.pos.z, j.pos.y + .2, .3), 18, dt); j.tInv = Math.max(j.tInv, .15); j.tumbo = -q.lado * 6.2832 * smooth(-.08, 1, u);
  if (!q.po && u > .35) { q.po = true; j.J.fx.polvo(j.pos, 8, .8); j.J.son.sonar('caeB', .3, 1.4, j.pos, .1); } if (u >= 1) { j.tumbo = 0; const w = sujetar(j, 'piso', { con: true, mez: .05, yace: .01, boca: q.boca, rap: q.rap, ya: true }); if (w) w.son = false; }
}
// tirado, con los brazos pegados al cuerpo y las piernas juntas
export function poseGira(q, P) { poseCaido({ t: 0, yace: 1, boca: q.boca }, P); const v = P.v, b = q.boca, w = smooth(0, .10, q.t) * (1 - smooth(VUELTA - .10, VUELTA, q.t)), f = (k, x, y, z) => { v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); }; f(K.mR, -.10, b < 0 ? .30 : .06, b < 0 ? -.34 : .30); f(K.mL, .10, b < 0 ? .30 : .06, b < 0 ? -.36 : .32); f(K.pR, -.07, .10, v[K.pR + 2] * .92); f(K.pL, .08, .10, v[K.pL + 2] * .92); v[K.cz + 1] = lerp(v[K.cz + 1], b < 0 ? -.75 : .9, w); v[K.co + 1] += .22 * w * (b < 0 ? 1 : -.3); }
// ---------- el jugador como víctima ----------
export class Caido {
  constructor(J) { this.J = J; this.rm = null; this.jugador = true; this.nombre = 'vos'; this.tipo = 'vos'; this.mat = 'carne'; this.t = 0; this.nC = 0; }
  get j() { return this.J.jug; } get on() { return !this.J.jug.muerto; } get pos() { return this.J.jug.pos; } get yaw() { return this.J.jug.yaw; } get per() { return this.J.jug.per; }
  get boca() { const s = this.J.jug.suj; return s && s.boca || -1; }
  // tirado y todavía sin levantarse
  get tirado() { const s = this.J.jug.suj; return !!s && s.tipo === 'piso' && !(s.sale > .10) && s.t < s.yace + .30 && !this.J.jug.muerto && !s.ya; }
  cuantoRemate(A) { void A; return Math.round(this.quien ? this.quien.cl.modo === 'jefe' ? 72 : 52 * this.quien.cl.fuerza * (this.quien.cl.temple >= 3 ? 1.25 : 1) : 50); }
  expone(rm) { const j = this.j, b = this.boca; this.rm = rm; sujetar(j, 'victima', { con: true, mez: .14, dura: 1e9, rm, boca: b, pose: (u, P) => poseVictima(rm, P, u.an, u) }); }
  lleva(x, z, yaw, dt) { const j = this.j, F = this.J.mundo.fis; F.mover(j.pos, x - j.pos.x, z - j.pos.z, .22, 1.0, .3); j.yaw += angDiff(yaw, j.yaw) * (1 - Math.exp(-dt * 26)); j.pos.y = damp(j.pos.y, F.piso(j.pos.x, j.pos.z, j.pos.y + .1, .3, .1), 16, dt); }
  sangra(p, d, n, fuerte) { this.J.fx.sangre(p, d, n, fuerte); }
  seQueja(k) { const J = this.J; if ((this.tQ || 0) > J.reloj) return; this.tQ = J.reloj + .5; J.son.voz('herido', this.pos, .5 * k, this.per.id === 'eira' ? 1.16 : 1.02); }
  remata(q) { const J = this.J, j = this.j; J.hit.log('vos', 'rematado', q.d); if (!J.inmortal) j.vida = Math.max(0, j.vida - q.d); j.tDano = 0; j.flash = 1; J.cam.golpeado(V(Math.sin(q.yaw), 0, Math.cos(q.yaw)), 1.3, false); J.son.aturde(.8); vibra(J, 120); if (j.vida <= 0) this.seQueja(1.6); }
  sueltaRemate(q, g) { const J = this.J, j = this.j, b = j.pose.v[4] > 0 ? 1 : -1; this.rm = null; J.ui.rodar(false); if (j.vida <= 0) { j.suj = null; j.morir({ dir: g.dir, f: Math.max(1, g.f * .5), p: g.p }); J.cam.corta(3); return; } sujetar(j, 'piso', { con: true, mez: .28, yace: .30, boca: b, ya: true }); j.tInv = 2.6; J.cam.ty = Math.atan2(q.de.pos.x - j.pos.x, q.de.pos.z - j.pos.z); J.cam.tp = -.04; J.cam.tMan = 0; J.cam.corta(2.6); }
  // cuánto falta para que le entre el golpe (s): hasta ahí se puede salir
  falta() { const q = this.rm; return q ? (primero(q) - (q.va ? 0 : q.t)) / (q.v || 1) : -1; }
  // un cuadro de la víctima: mira si se zafa
  paso(dt, E, cam) {
    const J = this.J, j = this.j, q = this.rm, s = j.suj; if (!q || !s || s.rm !== q || q.de.rem !== q) { /* al que lo estaba rematando lo frenaron */ if (s && s.tipo === 'victima') this.libre(); return; } const f = this.falta(); J.ui.rodar(f > .02); if (!(E.esquivar && f > .02)) return; this.zafa(ladoDe(j, E, cam, q.de.pos), f < JUSTO);
  }
  libre() { const j = this.j, b = j.pose.v[4] > 0 ? 1 : -1; this.rm = null; this.J.ui.rodar(false); this.J.cam.corta(4); if (j.suj) sujetar(j, 'piso', { con: true, mez: .2, yace: .02, boca: b, rap: 1.5, ya: true }); j.tInv = Math.max(j.tInv, .8); }
  zafa(lado, justo) {
    const J = this.J, j = this.j, q = this.rm, h = q.de.dueno; q.errado = true; q.suelto = true; this.rm = null; J.ui.rodar(false); rodarPiso(j, lado, justo ? 2.6 : 2.0); j.tInv = 1.1; J.hit.log('vos', justo ? 'rodó justo' : 'rodó', 0); J.cam.ty = Math.atan2(q.de.pos.x - j.pos.x, q.de.pos.z - j.pos.z); J.cam.tp = -.06; J.cam.tMan = 0; J.cam.corta(3.4);
    q.justo = justo; if (justo) { J.lenta(.30, .30); J.son.sonar('aire2', 1, .7, j.pos, .2); } if (h) h.erro = J.reloj;
  }
}
// ---------- el que lo va a rematar ----------
// se decide una sola vez por caída, entre los que están a mano. o: { E Enemigos }
export function queLeToca(E, dt) {
  const J = E.J, c = J.caido, s = J.jug.suj; if (E.tRem > 0) E.tRem -= dt; if (!c || !c.tirado || c.rm) { return; } if (s.visto) return; if (s.t < .05) return; if (E.tRem > 0 || E.fantasma || J.med.on) { s.visto = true; return; }
  let b = null, m = 1e9; for (const h of E.L) { if (!h.on || !h.humano || h.est !== 'pelea' || !h.ve || h.fijo || h.tNo > .15 || h.ob && !h.ob.jugador) continue; const cu = h.cu, A = cu.A; if (cu.golpe || cu.esq || cu.suj || cu.trepa || cu.mud || cu.rea.manda || !(A.clase === 'cuerpo' || A.clase === 'manos') || !lista('piso', A).some((r) => r.npc)) continue; const d = Math.hypot(h.pos.x - c.pos.x, h.pos.z - c.pos.z); if (d > 3.1 || Math.abs(h.pos.y - c.pos.y) > .5) continue; if (d < m) { m = d; b = h; } }
  /* el que lo tiró todavía está terminando el golpe: se lo piensa apenas queda libre, una sola vez */ if (!b) return; s.visto = true; if (Math.random() > (b.cl.modo === 'jefe' ? .85 : b.cl.temple >= 3 ? .75 : .62)) return; rematar(b);
}
// h va y lo remata
export function rematar(h) {
  const J = h.J, c = J.caido, cu = h.cu, A = cu.A; if (!c || c.rm || J.jug.muerto) return false; c.quien = h; const L = lista('piso', A).filter((r) => r.npc); if (!L.length) return false; const R = L[(Math.random() * L.length) | 0]; h.pon('remata'); cu.golpe = cu.esq = null; cu.cubre = false; J.enem.tRem = ESPERA; cu.dueno = h;
  // cuanto más liviana el arma, más se toma para apuntar: siempre hay algo más de ocho décimas para reaccionar
  const t1 = primero({ R }), v = clamp(t1 / (h.cl.modo === 'jefe' ? .82 : .92), .22, 1); if (!empezar(cu, c, 'piso', { nom: R.n, v })) { h.pon('pelea'); return false; } J.enem.esc.brillo(h); J.enem.esc.decir(h, 'remata', 2); J.ui.rumbo(h.pos, .9, true); J.ui.rodar(true); if (!J.op.vioPiso) { J.poner('vioPiso', true); J.ui.aviso(`Te van a rematar: ${{ teclado: 'la F', mando: J.ent.bt('esquivar') }[J.ent.usa] || 'el botón de rodar'} te saca de ahí`, 3600); } J.son.sonar('aire2', .7, .6, h.pos, .2); return true;
}
// terminó (o le erró): cómo sigue
export function trasRemate(h) {
  const J = h.J, q = h.ulRem; h.ulRem = null; if (q && q.errado) { const d = _a.set(h.pos.x - J.jug.pos.x, 0, h.pos.z - J.jug.pos.z).normalize().clone(); if (q.justo || h.postura.sube(2)) { h.postura.cero(); h.vencer(3.2, d, true); rompe(J, h, h.pos.clone().setY(h.pos.y + 1.1)); return; } h.pon('pelea'); h.tNo = .30; return; } h.pon('pelea'); h.tac.esp = .9; h.tNo = .35;
}
void soltar;
