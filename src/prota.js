// El cuerpo de una de las tres. Lo puede manejar la persona que juega o la IA (aliada.js), y se pasa de una cosa a la otra en cualquier
// momento: es siempre el mismo objeto, así que al cambiar conserva la vida, las balas, el arma que tenía en la mano y hasta el golpe que
// estaba dando. Lo que cambia es el mundo que ve: con la persona, el de verdad (cámara, botones, temblores); con la IA, uno apagado (actor.js)
//   ia       true: la maneja la IA
//   dueno    quién decide por ella cuando no la maneja nadie
import { Actor } from './actor.js';
import { Jugador } from './jugador.js';
import { crearPersonaje } from './esqueleto.js';
import { piel } from './arte.js';
const P_ = Jugador.prototype, RES = Object.getOwnPropertyDescriptor(P_, 'reserva');
// cuánto saca lo que pega o tira la compañera: ayuda, no te limpia la zona
export const FLOJA = .34;
export class Prota extends Actor {
  constructor(J, id) { super(J, id); this.W = J; this.Jf = this.J; this.ia = true; this.debil = FLOJA; this.dueno = null; }
  crear(id) { return crearPersonaje(id); }
  get npc() { return !!this.ia; }
  // los golpes: a la que manejás le sacan vida; a la otra no (aliada.js decide qué le hacen)
  herir(h) { return this.ia ? !!this.dueno && this.dueno.recibeInf(h) : P_.herir.call(this, h); }
  gasta(d, min) { if (!this.ia) P_.gasta.call(this, d, min); }
  get reserva() { return this.ia ? 99 : RES.get.call(this); } set reserva(v) { if (!this.ia) RES.set.call(this, v); }
  // v: true la toma la persona, false la IA. No corta nada de lo que esté haciendo
  manejar(v) {
    if (this.ia === !v) return; const J = this.J, c = this.cam, R = this.W.cam; if (v) { this.poseExtra = null; this.descansa = 0; this.rap = this.ritmo = 1; this.cojea = 0; this.tenso = false; } else { c.yaw = R.yaw; c.pitch = R.pitch; if (this.apunta || this.apAuto > 0) this.soltarMira(); this.escucha = false; this.agu = Math.max(this.agu ?? 100, 60); }
    this.ia = !v; this.debil = v ? 1 : FLOJA; this.J = v ? this.W : this.Jf; this.esp.J = this.J; void J; this.limpia(); this.rumbea(); this.buf = {}; this.apAnt = this.corAnt = false; this.sacada = false; this.cargaT = 0; this.J.hit.ant = null; this.J.hit.casi.clear(); if (v) this.W.cajas.jugador(this); this.opaca(1);
  }
  // translúcida cuando queda pegada a la cámara (por trama: no cuesta nada)
  opaca(a) {
    const m = this.per.mesh.material, h = a < (m.alphaHash ? .97 : .88); if (h !== !!m.alphaHash) { m.alphaHash = h; m.needsUpdate = true; } m.opacity = h ? Math.max(.16, a) : 1;
    /* lo que lleva encima no se puede volver translúcido: se esconde */ const v = a > .5; if (this.objArma && !v) this.objArma.visible = false; if (v !== this.veC) { this.veC = v; const E = this.esp; for (const k in E.g) E.g[k].visible = v; for (const c of E.cor) c.visible = v; if (E.cu) E.cu.m.visible = v; }
  }
  // la misma persona con otra textura (Eira sana o dañada)
  pintar() { const m = this.per.mesh.material, t = piel(this.per.id); if (m.map !== t) m.map = t; }
  // entera otra vez
  sanar() { this.muerto = 0; this.vida = 100; this.tDano = 99; this.flash = 0; this.suj = this.rem = this.trepa = this.toma = this.tira = this.golpe = null; if (this.esq) this.finEsquive(); if (this.colgada) this.descolgar(); this.rea.limpia(); this.emp.x = this.emp.z = this.emp.vx = this.emp.vz = 0; this.tInv = 0; this.agachado = false; this.lento = 0; this.vy = 0; this.vel.x = this.vel.z = 0; this.suelo = true; this.tumbo = 0; this.an.pie.ok = false; }
  poner(x, z, yaw) { this.pos.set(x, this.W.mundo.fis.piso(x, z, this.W.mundo.alt(x, z) + .2, .1), z); this.yaw = yaw; this.cam.yaw = yaw; this.cam.pitch = 0; this.vel.x = this.vel.z = this.vy = 0; this.suelo = true; this.an.pie.ok = false; this.rumbea(); }
}
