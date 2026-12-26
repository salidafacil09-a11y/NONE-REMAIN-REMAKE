// La compañera: una de las tres que no manejás. El cuerpo es una Prota (prota.js) y los botones se los aprieta esto. Reglas:
//   en sigilo no la ven ni la oyen. Peleando sí la encaran, pero ni las balas ni los golpes le sacan vida: la hacen trastabillar
//   pega poco: distrae, avisa, desvía y te deja a los otros servidos. El remate es tuyo
//   si la agarran no se suelta sola: hay que pegarle al que la tiene. Si nadie llega, queda en el piso hasta que la levantes
//   si te agarran a vos, viene
//   cambiar()   pasás a manejar a la otra cuando quieras. Cada una conserva su vida y la que dejás no se cura
// Estados: sigue · pelea · salva (te tienen y viene a sacártelo) · preso · aturdido · tirado (no manda sobre su cuerpo) · caida · sube
//   guion    en un capítulo hace lo que le dicen (sostener algo, hacerte estribo, esperar del otro lado de una puerta). aparte: además nadie la ve
import * as T from 'three';
import { Cajas } from './combate.js';
import { Enemigo } from './enemigo.js';
import { Prota } from './prota.js';
import { Charla, QUIEN } from './charla.js';
import { Vista, encara, infectado, ven } from './bandos.js';
import { RFLOR } from './purificador.js';
import { cerca, deGolpe, tirar } from './tacticas.js';
import { recibe } from './desvio.js';
import { potencia } from './golpeado.js';
import { derribar, soltar, sujetar } from './sujeto.js';
import { poseAyuda, poseCaida, poseSube } from './ayuda.js';
import { buscar } from './trepar.js';
import { CERCA, Paseo } from './paseo.js';
import { guardar } from './enfundar.js';
import { fuera, topeX, topeZ } from './limites.js';
import { angDiff, clamp, damp, lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + Math.random() * (b - a), _a = V(), _b = V(), _f = V(), _g = V(), _r = {}, PI = Math.PI;
// cómo pelea cada una (los mismos datos que clases.js). con: con qué tira, lo primero que tenga · gusto: cuánto prefiere tirar antes que ir a pegar
const COMO = { fuerza: 1, temple: 2, guardia: .34, desvio: .40, esquiva: .40, pide: .15, cadena: [1, 3], rap: 1.05, viva: .9, pausa: [1.5, 3.2], modo: 'aliada' };
export const CLASE = {
  eira: { ...COMO, con: ['larga0', 'corta0'], gap: [1.6, 3.0], pulso: .16, gusto: .46 },
  vera: { ...COMO, con: ['corta0', 'corta1', 'larga0'], gap: [.8, 2.2], pulso: .24, gusto: .58 },
  diarco: { ...COMO, con: ['larga0', 'larga1'], gap: [1.8, 3.2], pulso: .16, gusto: .24, cadena: [2, 4] }
};
const APURO = { pulso: .10, gap: [.22, .34] }, ESPERA = 3, ACTIVOS = ['alarma', 'pelea', 'contra', 'agarra', 'remata', 'vencido', 'tirado', 'victima', 'herido', 'ardiendo'], MANDA = ['preso', 'aturdido', 'tirado', 'caida', 'sube', 'guion'];
const cuerpo = (e) => (e.humano ? e.cu : e.vista || (e.vista = new Vista(e)));
// ya está vencido o lo están rematando: ese es tuyo
const vendido = (e) => !!(e.vencido && e.vencido() || e.caido && e.caido()) || ['victima', 'escena', 'espalda', 'muere', 'despide', 'dolor', 'tirado', 'caido', 'rendido', 'ardiendo'].includes(e.est);
export class Aliada {
  constructor(J) {
    this.J = J; this.usada = this.on = false; this.cu = null; this.aliada = true; this.mudo = true; this.despierto = true; this.n = 977; this.alto = 1.35; this.mat = 'carne'; this.L = []; this.H = []; this.sub = []; this.man = []; this.pt = V(); this.ult = V(); this.est = 'sigue'; this.tac = { t: 0 }; this.cl = { ...CLASE.vera }; this.vida = this.vidaM = 100; this.tCam = 0; this.dj = 0; this.riesgo = false; this.quieta = false; this.charla = new Charla(J, this); this.pas = new Paseo(J, this); this.cero();
  }
  cero() { this.te = 0; this.ruta = null; this.tR = this.tSal = this.tM = this.tE = this.tNo = this.tem = this.tInf = this.ventaja = this.nSeg = this.rep = this.trab = this.tVe = this.tRi = this.tLug = this.tAt = 0; this.repK = ''; this.q = this.ob = this.aq = this.cal = this.vig = this.flor = this.pu = this.pF = this.prd = null; this.tAga = 0; this.dec = []; this.guion = null; this.aparte = this.roza = false; this.ve = true; this.mia = false; this.d = 9; this.ay = 0; this.modo = 'pega'; this.tMo = 0; this.trabada = 0; this.ad = 0; this.sub.length = 0; this.jt = null; this.H.length = 0; this.man.length = 0; this.cz = null; this.riesgo = false; this.pas.cero(); this.tAg ??= 12; this.b0 = this.J.enem ? this.J.enem.bajas : 0; }
  get pos() { return this.cu.pos; } get vel() { return this.cu.vel; } get yaw() { return this.cu.yaw; } get per() { return this.cu.per; } get nombre() { return this.cu ? QUIEN[this.cu.per.id].n : ''; } get blanco() { return this.q; }
  pon(e) { this.est = e; this.te = 0; this.ruta = null; this.tac = { t: 0 }; }
  // ---------- traerla y sacarla ----------
  traer(id) {
    const J = this.J, j = J.jug; if (j.per.id === id || j.muerto) return false; if (!this.cu) this.cu = new Prota(J, id); else if (this.cu.per.id !== id) { this.cu.suj = null; this.cu.personaje(id); } const cu = this.cu; cu.municion(); cu.sanar(); this.toma(); this.quieta = false; this.usada = true; cu.per.root.visible = true; this.pas.cosas(); this.alLado(); this.tCam = 0; this.charla.cero(); this.charla.decir('hola', 2, true); document.body.classList.add('duo'); return true;
  }
  // ---------- lo que le manda un capítulo ----------
  // f(cuerpo, dt) la mueve en cada cuadro hasta que se la suelte
  manda(f, aparte = false) { const cu = this.cu; this.guion = f; this.aparte = aparte; if (this.est !== 'guion') { cu.golpe = null; if (cu.esq) cu.finEsquive(); if (cu.suj && !cu.suj.guion) soltar(cu, 0); this.ob = this.q = this.aq = null; this.H.length = 0; this.riesgo = false; this.pas.cero(); this.pon('guion'); } this.on = !aparte; }
  libera() { if (this.est !== 'guion') return; const cu = this.cu; this.guion = null; this.aparte = false; this.on = true; if (cu.suj && cu.suj.guion) soltar(cu, .2); this.pas.cero(); this.pas.cosas(); this.trabada = 0; this.sub.length = this.man.length = 0; this.jt = null; this.pon('sigue'); }
  sacar() { if (!this.usada) return; const J = this.J, cu = this.cu; if (this.est === 'sube' && J.jug.suj && J.jug.suj.tipo === 'ayuda') soltar(J.jug, .2); this.usada = this.on = false; this.pon('sigue'); cu.suj = null; cu.per.root.visible = false; cu.esp.limpiar(); cu.esp.clave = ''; for (const e of J.enem.L) if (e.ob === cu) { if (e.tiene) e.tiene = null; e.ob = null; } this.riesgo = false; document.body.classList.remove('duo'); }
  // el cuerpo que pasa a ser de la compañera
  toma() { const cu = this.cu; cu.dueno = this; cu.descansa = 0; cu.poseExtra = (P, dt) => this.pas.posa(P, dt); this.L = Cajas.de(cu.per); this.cq = -1; this.cl = { ...CLASE[cu.per.id] }; this.cero(); this.on = true; this.pon('sigue'); }
  // aparece al costado, en un lugar libre y sin pared en el medio. Nunca adelante de la cámara
  alLado() { const J = this.J, j = J.jug, R = J.enem.ruta, y = J.cam.yaw; let p = null; for (let i = 0; i < 40 && !p; i++) { const s = i % 2 ? -1 : 1, a = y + s * (1.5 + (i >> 1) * .12), r = 1.9 + (i % 5) * .25, x = j.pos.x + Math.sin(a) * r, z = j.pos.z + Math.cos(a) * r; if (!fuera(J, x, z, 1) && R.libre(x, z, .4) && this.ven(j.pos, x, z)) p = [x, z]; } this.cu.poner(p ? p[0] : j.pos.x, p ? p[1] : j.pos.z, y); }
  // volvieron al principio
  reubicar() { if (!this.usada) return; this.cu.sanar(); this.toma(); this.alLado(); this.charla.cero(); }
  ven(a, x, z) { const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz); if (l < .3) return true; return !this.J.mundo.fis.rayo(_a.set(a.x, a.y + 1.1, a.z), _b.set(dx / l, 0, dz / l), l, .1, false, _r).hit; }
  // ---------- lo que se le puede pegar ----------
  cajas() { const q = this.J.cuadro; if (this.cq !== q) { this.cq = q; for (const c of this.L) { c.a.copy(c.la).applyMatrix4(c.h.matrixWorld); c.b.copy(c.lb).applyMatrix4(c.h.matrixWorld); } } return this.L; }
  clavar(m, c) { c.h.attach(m); setTimeout(() => { if (m.parent === c.h) { m.parent.remove(m); m.visible = false; } }, 5000); }
  salpica(p, d, n) { this.J.fx.sangre(p, d, n); }
  // le pega un perseguidor. Las balas no la matan: se encoge y sigue
  golpear(g) {
    const cu = this.cu, H = g.de && g.de.dueno; if (!this.on || cu.cine) return; const ba = g.tipo === 'bala' || g.tipo === 'flecha'; if (ba) { const c = Math.cos(cu.yaw), s = Math.sin(cu.yaw), d = g.dir; cu.rea.roce(d.x * c - d.z * s, d.x * s + d.z * c, 2.6, g.z, 0); cu.lento = Math.max(cu.lento, .3); this.duele(.5); return; }
    const r = this.recibeInf({ d: Math.min(46, 6 + g.d * .3), dir: g.dir, f: clamp(g.f * .85, 1, 7), p: g.p || cu.pos, z: g.z, de: H, pesa: g.pesa, tor: g.tor }); if (H) { H.toco = r ? 1 : 0; H.tPego = this.J.reloj; if (!r) H.fallo = this.J.reloj; }
  }
  // le pega un infectado (y, por golpear, cualquiera). forz: terminó un agarre o la estrellaron contra el piso: queda tirada
  recibeInf(h) {
    const cu = this.cu, J = this.J; if (!this.on) return false; if (h.forz) { this.baja(); return true; } if (cu.invulnerable || cu.cine || cu.tInv > 0 || this.tInf > J.reloj) return false;
    if (cu.cubre && !h.nopara && h.de) { const r = recibe(cu, h); if (r === false) { this.nSeg = 0; return false; } if (r !== null) { this.tInf = J.reloj + .3; return false; } }
    this.tInf = J.reloj + .40; const c = Math.cos(cu.yaw), s = Math.sin(cu.yaw), d = h.dir, lx = d.x * c - d.z * s, lz = d.x * s + d.z * c, p = potencia(h.d, h.f, false) * (h.pesa ? 1.1 : 1); let wx = d.x, wz = d.z; if (h.de && h.de.pos) { const x = cu.pos.x - h.de.pos.x, z = cu.pos.z - h.de.pos.z, l = Math.hypot(x, z) || 1; wx = wx * .55 + x / l * .75; wz = wz * .55 + z / l * .75; }
    if (h.p) J.fx.sangre(h.p, d, 4); J.son.carne(h.p || cu.pos, 'mano', false); if (cu.golpe && (p > .55 || cu.golpe.t < cu.golpe.G.t0 * .8)) { cu.golpe = null; cu.an.cambio(.12); } cu.cubre = false; cu.vent = 0; const ct = cu.rea.pega({ p, lx, ly: d.y || 0, lz, wx, wz, z: h.z, tor: h.tor || 0, firme: !!cu.golpe || !!cu.trepa || !cu.suelo, lejos: 1, giro: .3 }) || .2; cu.lento = Math.max(cu.lento, .5); this.tNo = Math.max(this.tNo, ct + .05); this.nSeg++; this.duele(p); return true;
  }
  duele(k) { if ((this.tQ || 0) > this.J.reloj) return; this.tQ = this.J.reloj + .7; this.J.son.voz('herido', this.cu.pos, .30 + .3 * k, this.cu.per.id === 'eira' ? 1.16 : 1.04); }
  // le desviaron el golpe
  desviado() { const cu = this.cu, g = cu.golpe; if (g) { g.corte = g.corte ?? Math.max(.1, cu.corte - .02); g.tc = g.t; } cu.lento = Math.max(cu.lento, .6); this.tNo = Math.max(this.tNo, .3); this.tac.quedan = 0; }
  // le rompió la postura a alguien: te lo deja
  abrio() { this.charla.decir('abierto', 1); }
  cae(D, v, yace) { const cu = this.cu; if (!this.on || cu.cine || cu.trepa) return; cu.golpe = null; derribar(cu, D.clone(), v, yace); this.pon('tirado'); this.duele(1); }
  // ---------- la agarraron ----------
  // cuánto hace que no la agarran, peleando (s): ni todo el tiempo ni nunca. Lo miran el Bendito y los perseguidores antes de intentarlo
  get madura() { return this.tAg > 34 && !this.J.jug.cine && !this.cu.cine && this.J.jug.vida > 25; }
  agarrado(arriba) { const cu = this.cu; cu.golpe = null; cu.cubre = false; this.pon('preso'); this.tac.arr = !!arriba; this.tAg = 0; this.duele(1); this.charla.kT.ayuda = this.charla.kT.arriba = -99; this.J.ui.auxilio(true); }
  // nadie llegó a tiempo
  baja() { const J = this.J, cu = this.cu; if (this.est === 'caida') return; this.on = false; if (cu.colgada) cu.descolgar(); cu.suj = null; cu.golpe = null; cu.vida = Math.min(cu.vida, 35); for (const e of J.enem.L) if (e.ob === cu) { if (e.humano) { if (e.est === 'contra') { e.ob = e.infE = null; e.pon('pelea'); } } else { e.ob = null; e.tOb = 0; } } sujetar(cu, 'caida', { con: true, mez: .5, dura: 1e9, pose: poseCaida }); this.pon('caida'); this.duele(1.4); J.ui.auxilio(true); J.ui.aviso(`${this.nombre} no se puede parar sola: acercate y levantala`, 4200); }
  get tirada() { return this.usada && this.est === 'caida'; }
  // la que manejás le da la mano
  levantar() { const J = this.J, j = J.jug, cu = this.cu; if (this.est !== 'caida' || j.ocupado || !j.suelo) return; if (j.esq) j.finEsquive(); if (!sujetar(j, 'ayuda', { con: true, mez: .20, dura: 1e9, pose: poseAyuda, a: this })) return; this.pon('sube'); cu.suj.t = 0; cu.suj.pose = poseSube; cu.suj.a = j; cu.an.cambio(.25); J.son.sonar('ropa', 1.1, .9, cu.pos, .1); }
  // ---------- un paso ----------
  update(dt) {
    if (this.tCam > 0) this.tCam -= dt; if (!this.usada) return; const J = this.J, cu = this.cu, j = J.jug, c = J.cam; this.charla.update(dt);
    if (this.est === 'guion') { dt = Math.min(.05, dt); this.te += dt; cu.limpia(); cu.J.fij.q = null; cu.J.blancos.length = 0; cu.rap = cu.ritmo = 1; cu.tenso = false; this.dj = Math.hypot(j.pos.x - cu.pos.x, j.pos.z - cu.pos.z); { const x = cu.pos.x - c.pos.x, z = cu.pos.z - c.pos.z; this.vista = x * c.dir.x + z * c.dir.z > Math.hypot(x, z) * .45; } if (this.guion) this.guion(cu, dt); cu.paso(dt); /* roza: en una escena, que se puedan tocar */ if (!cu.suj && !this.roza) this.aparta(dt); this.tapa(); return; }
    // fuera de cámara y sin nada entre manos, un cuadro sí y uno no
    { const x = cu.pos.x - c.pos.x, z = cu.pos.z - c.pos.z, l = Math.hypot(x, z); this.vista = x * c.dir.x + z * c.dir.z > l * .45; if (!this.vista && l > 1.5 && !cu.golpe && !cu.suj && !cu.esq && !cu.trepa && J.cuadro % 2) { this.ad += dt; return; } dt = Math.min(.05, dt + this.ad); this.ad = 0; }
    this.te += dt; this.tac.t = (this.tac.t || 0) + dt; for (const k of ['tNo', 'tem', 'ventaja', 'tAt', 'tLug']) this[k] = Math.max(0, this[k] - dt); if (this.trab > 0) { this.trab -= dt; dt *= .2; } if ((this.tNs = (this.tNs || 0) + dt) > 1.4) { this.tNs = 0; this.nSeg = 0; }
    cu.limpia(); cu.J.fij.q = null; cu.rap = cu.ritmo = 1; this.dj = Math.hypot(j.pos.x - cu.pos.x, j.pos.z - cu.pos.z); this.mundo(dt); { const L = cu.J.blancos; L.length = 0; for (const e of this.H) L.push(e); if (this.aq && !L.includes(this.aq)) L.push(this.aq); }
    if (!MANDA.includes(this.est)) { const a = !j.muerto && this.auxilio(); if (a && this.est !== 'salva') { this.aq = a; this.pon('salva'); } else if (!a && this.est !== 'salva') { if (this.riesgo && !j.muerto && this.est !== 'pelea') { this.pon('pelea'); } else if (!this.riesgo && this.est === 'pelea' && !cu.golpe) { this.ob = this.q = null; this.pon('sigue'); } } }
    if (this.est === 'pelea') this.tAg += dt; cu.tenso = this.riesgo; if (!(this.pu && (this.est === 'sigue' || this.est === 'pelea') && this.cuida(dt))) this[this.est + '_'](dt); if (cu.suj && !MANDA.includes(this.est)) cu.soltar(); cu.paso(dt); this.aparta(dt); this.tapa(); this.comenta(dt);
  }
  // qué hay alrededor: los que pelean, los que no saben que están, los que duermen y la flor que está por estallar
  mundo(dt) {
    if ((this.tM -= dt) > 0) { this.tRi -= dt; if (!this.H.length && this.tRi <= 0) this.riesgo = false; return; } this.tM = .12; { const i = this.cu.inv; this.cl.ran = this.cl.con.find((r) => i[r]) || null; } const J = this.J, E = J.enem, p = this.cu.pos, H = this.H; H.length = 0; this.cal = this.vig = this.flor = null; if (this.pu && !this.pu.on && !this.pu.flor.fr.on) this.pu = null; this.busca = false; let dc = 11, dv = 20; if (E.L.length) for (const e of E.L) {
      if (!e.on) continue; const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (e.humano) { if (e.despierto && ACTIVOS.includes(e.est)) { if (d < 28 && !E.fantasma) H.push(e); } else if (!e.despierto) { if (d < dv) { dv = d; this.vig = e; } } else if (e.est === 'busca') this.busca = true; continue; }
      if (!infectado(e) || e.fijo) continue; if (e.tipo === 'purificador' && e.despierto) this.pu = e; if (e.est === 'despide' || e.est === 'muere' && e.tipo === 'purificador') { this.flor = e; continue; } if (!e.despierto || e.est === 'vuelve' || e.est === 'regresa') { if (d < dc) { dc = d; this.cal = e; } continue; } if (e.hostil && !E.fantasma && d < 28 && (e.ob || e.tv < 4)) H.push(e);
    }
    if (H.length) { if (!this.riesgo) this.entra(); this.riesgo = true; this.tRi = 1.3; }
  }
  // quién te tiene: el que hay que sacarte de encima
  auxilio() { const J = this.J, j = J.jug, s = j.suj, r = J.caido.rm; if (s && s.de && s.de.on && s.de.tiene === s) return s.de; if (r && r.de && r.de.dueno && r.de.dueno.on) return r.de.dueno; return null; }
  // ---------- caminar ----------
  hacia(dt, p, llega) { return Enemigo.prototype.hacia.call(this, dt, p, llega); }
  // va a un punto, saltando lo que se pueda saltar y sin pasarles por encima a los que duermen
  va(dt, p, m, corre, llega = .5) {
    const cu = this.cu, E = this.J.enem; const h = (() => { this.tSal -= dt; if (this.tSal <= 0) { this.tSal = .4; /* salta un obstáculo solo si rodearlo es mucho más largo */ let l = 0; if (corre && this.ruta) { const L = this.ruta.L; for (let i = Math.max(1, this.ruta.i); i < L.length; i++) l += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); } this.salta = l > 1.7 * Math.hypot(p.x - cu.pos.x, p.z - cu.pos.z) + 1.5 && cu.suelo && E.esc.saltable(cu.pos, p); } const x = p.x - cu.pos.x, z = p.z - cu.pos.z, l = Math.hypot(x, z); if (l < llega) { this.ruta = null; return null; } if (!this.salta) return this.hacia(dt, p, llega); if (cu.parkour && cu.parkour.tipo !== 'borde' && !cu.trepa) cu.E.saltar = true; return [x / l, z / l, l]; })(); if (!h) return 0;
    let [x, z] = h; for (const o of E.L) if (o.on && o !== this.q) { const ex = cu.pos.x - o.pos.x, ez = cu.pos.z - o.pos.z, e = Math.hypot(ex, ez), R = !o.humano && !o.despierto ? 2.5 : 1.25; if (e < R && e > .01) { const k = (R - e) * .9; x += ex / e * k; z += ez / e * k; } }
    /* a vos te rodea, y a la cámara también: no te lleva puesta ni te pasa por la cara */ if (this.est === 'sigue') for (const [o, R] of [[this.J.jug.pos, 1.7], [this.J.cam.pos, 1.35]]) { const ex = cu.pos.x - o.x, ez = cu.pos.z - o.z, e = Math.hypot(ex, ez), v = -(x * ex + z * ez) / (e || 1); if (e < R && e > .05 && v > .1) { const s = x * -ez + z * ex > 0 ? 1 : -1, k = (R - e) * 1.5; x += (-ez * s + ex * .6) / e * k; z += (ex * s + ez * .6) / e * k; } }
    cu.ir(x, z, m, corre); return h[2];
  }
  // ---------- va con vos (por dónde anda: paseo.js) ----------
  // está parada justo donde apuntás o mirás
  tapaMira(j) { const c = this.J.cam, cu = this.cu, x = cu.pos.x - c.pos.x, z = cu.pos.z - c.pos.z, l = Math.hypot(x, z); return l < 7 && Math.abs(angDiff(Math.atan2(x, z), c.yaw)) < Math.atan((j.apu ? .55 : .30) / l); }
  sigue_(dt) {
    const J = this.J, j = J.jug, cu = this.cu, q = this.tac, p = cu.pos; if (j.muerto) { cu.mirar(j.pos, 3, dt, .4); return; } if (this.flor && this.lejosDe(dt, this.flor)) return; this.guarda();
    // la que manejás trepó algo: se acuerda por dónde
    if (j.trepa && j.trepa !== this.jt) { this.jt = j.trepa; this.man.push({ ...j.trepa }); if (this.man.length > 8) this.man.shift(); if (j.trepa.tipo !== 'salto') { this.sub.push({ ...j.trepa }); if (this.sub.length > 6) this.sub.shift(); } }
    if (!this.quieta && (cu.trepa || this.perdida(dt, j) || this.arriba(dt, j) || this.cruza(dt, j))) return; if (this.quieta) this.pas.espera(dt); else this.pas.update(dt);
  }
  // estás más arriba: sube por donde subiste, al lado tuyo. Si ahí arriba no entran las dos, espera abajo
  arriba(dt, j) {
    const J = this.J, cu = this.cu, p = cu.pos; if (!j.suelo || j.trepa || j.pos.y - p.y < .55) { this.abajo = false; this.subo = null; this.tArr = rr(1.1, 2.8); return false; } /* no sale corriendo atrás tuyo apenas ponés un pie arriba */ if (this.tArr > 0 && this.dj < CERCA) { this.tArr -= dt; return false; }
    if ((this.tSub = (this.tSub || 0) - dt) <= 0) { this.tSub = .3; this.subo = null; const F = J.mundo.fis; for (let i = this.sub.length - 1; i >= 0 && !this.subo; i--) { const s = this.sub[i]; if (Math.abs(s.y0 - p.y) > .45 || s.y1 > j.pos.y + .45) continue; for (const k of [0, .6, -.6, .85, -.85, 1.2, -1.2]) { const x = s.x0 + s.dz * k, z = s.z0 - s.dx * k, O = k ? J.enem.ruta.libre(x, z, .26) || s.y0 - J.mundo.alt(x, z) > .4 ? buscar(F, _a.set(x, s.y0, z), s.dx, s.dz, .27) : null : { ...s }; if (!O || O.tipo === 'salto' || Math.abs(O.y1 - s.y1) > .3 || Math.hypot(O.x1 - j.pos.x, O.z1 - j.pos.z) < .5) continue; O.x0 = x; O.z0 = z; this.subo = O; break; } } }
    const O = this.subo; this.abajo = !O; if (!O) return false; const d = Math.hypot(O.x0 - p.x, O.z0 - p.z); if (d > .34) { this.va(dt, _a.set(O.x0, p.y, O.z0).clone(), clamp(d * 1.2, .45, 1), d > 3.5, .16); cu.mirarA(d > 1 ? Math.atan2(O.x0 - p.x, O.z0 - p.z) : O.cara, .2, 8, dt); } else { cu.mirarA(O.cara, .3, 12, dt); if (cu.suelo && !cu.golpe && !cu.esq && !cu.suj && Math.abs(angDiff(O.cara, cu.yaw)) < .6) { cu.trepar({ ...O }); this.subo = null; } else { cu.yaw += clamp(angDiff(O.cara, cu.yaw) * 9, -7, 7) * dt; } } return true;
  }
  // saltaste un paredón o pasaste por arriba de algo y por el costado no hay vuelta: pasa por donde pasaste vos
  cruza(dt, j) {
    const J = this.J, cu = this.cu, p = cu.pos, R = J.enem.ruta; if (!J.mundo.bajos || !this.man.length) return false;
    if ((this.tCz = (this.tCz || 0) - dt) <= 0) { this.tCz = .45; this.cz = null; if (this.dj > 1.6 && j.suelo && !j.trepa && cu.suelo && Math.abs(j.pos.y - p.y) < .9 && !R.recta(p.x, p.z, j.pos.x, j.pos.z) && !R.buscar(p.x, p.z, j.pos.x, j.pos.z)) for (let i = this.man.length - 1; i >= 0; i--) { const s = this.man[i]; if (Math.abs(s.y0 - p.y) < .5 && (R.recta(p.x, p.z, s.x0, s.z0) || R.buscar(p.x, p.z, s.x0, s.z0))) { this.cz = s; break; } } }
    const O = this.cz; if (!O) return false; const d = Math.hypot(O.x0 - p.x, O.z0 - p.z); if (d > .30) { this.va(dt, _a.set(O.x0, p.y, O.z0).clone(), clamp(d * 1.2, .45, 1), d > 3, .14); cu.mirarA(d > 1 ? Math.atan2(O.x0 - p.x, O.z0 - p.z) : O.cara, .1, 8, dt); return true; }
    cu.mirarA(O.cara, .2, 12, dt); if (cu.golpe || cu.esq || cu.suj) return true; if (Math.abs(angDiff(O.cara, cu.yaw)) > .5) { cu.yaw += clamp(angDiff(O.cara, cu.yaw) * 9, -7, 7) * dt; return true; } const q = buscar(J.mundo.fis, p, O.dx, O.dz, .27); if (q) { cu.trepar(q); this.cz = null; this.tCz = .6; } else cu.ir(O.dx, O.dz, .5); return true;
  }
  // quedó lejos o trabada: aparece atrás tuyo cuando no la estás mirando
  perdida(dt, j) {
    const J = this.J, cu = this.cu, p = cu.pos; const mal = this.dj > 15 || (this.pas.des && this.pas.des.t > .5 || this.subo) && cu.ve < .4 && !cu.trepa && !cu.suj; this.trabada = Math.max(0, this.trabada + (mal ? dt : -dt * 2)); if (this.trabada < (this.dj > 15 ? .5 : 2.6) || !j.suelo || j.trepa || this.vista && this.trabada < 7 && this.dj < 24) return false;
    const c = J.cam, R = J.enem.ruta, ba = j.pos.y - J.mundo.alt(j.pos.x, j.pos.z) < .3; for (let i = 0; i < 26; i++) { const a = c.yaw + PI + (i % 2 ? -1 : 1) * (i >> 1) * .09, r = 3.2 + (i % 4) * .5, x = j.pos.x + Math.sin(a) * r, z = j.pos.z + Math.cos(a) * r, vx = x - c.pos.x, vz = z - c.pos.z; if (fuera(J, x, z, 1) || !R.libre(x, z, .4) || vx * Math.sin(c.yaw) + vz * Math.cos(c.yaw) > -.2 || ba && !this.ven(j.pos, x, z)) continue; cu.poner(x, z, c.yaw); this.trabada = 0; this.pas.cero(); this.ruta = null; return true; } this.trabada = 1.5; return false;
  }
  // no se pisan: la que se corre es ella
  aparta(dt) {
    const J = this.J, cu = this.cu, F = J.mundo.fis, j = J.jug; if (cu.trepa || cu.cine || cu.esq) return; const k = Math.min(1, dt * 13); let mu = false; const co = (p, R, w) => { const x = cu.pos.x - p.x, z = cu.pos.z - p.z, d = Math.hypot(x, z); if (d > R || d < 1e-4 || Math.abs(p.y - cu.pos.y) > 1.1) return; const q = (R - d) * k * w / d; F.mover(cu.pos, x * q, z * q, .27, cu.alto, .3); mu = true; }; if (!j.muerto && !j.trepa) co(j.pos, .66, j.esq ? .3 : 1); for (const e of J.enem.L) if (e.on && !e.vuela && e.est !== 'victima') co(e.pos, .62, 1);
    /* metida entre la cámara y vos: sale para el costado */ { const c = J.cam.pos, jx = j.pos.x - c.x, jz = j.pos.z - c.z, l = Math.hypot(jx, jz) || 1, x = cu.pos.x - c.x, z = cu.pos.z - c.z, k = (x * jx + z * jz) / l, e = (x * jz - z * jx) / l; if (!j.cine && !(J.cap && J.cap.cine.on) && !cu.golpe && k > -.15 && k < l - .25 && l < 4.5 && Math.abs(e) < (/* pegada a la cámara tapa más */ k < 1.4 ? .95 : .55)) { const s = (e < 0 ? -1 : 1) * 2.4 * dt; F.mover(cu.pos, jz / l * s, -jx / l * s, .27, cu.alto, .3); mu = true; } } if (mu) cu.per.root.position.copy(cu.pos);
  }
  // si queda entre la cámara y vos, se vuelve translúcida
  tapa() { if (this.J.cap && this.J.cap.cine.on) { if (this.op !== 1) this.cu.opaca(this.op = 1); return; } const c = this.J.cam, cu = this.cu, j = this.J.jug, x = cu.pos.x - c.pos.x, z = cu.pos.z - c.pos.z, h = Math.hypot(x, z); let a = smooth(.26, .58, h); const jx = j.pos.x - c.pos.x, jz = j.pos.z - c.pos.z, l = Math.hypot(jx, jz) || 1, k = (x * jx + z * jz) / l; if (k > 0 && k < l - .3 && !j.cine) { const e = Math.abs(x * jz - z * jx) / l; a = Math.min(a, lerp(.30, 1, smooth(.10, .30, e))); } cu.opaca(this.op = damp(this.op ?? 1, a, 12, 1 / 60)); }
  // sin nadie con quién pelear anda con las manos libres. Si hay gente cerca que no la vio y vos ya sacaste algo (o la tiene encima), prefiere tener con qué
  guarda() {
    const cu = this.cu, e = this.vig || this.cal; if (this.te < 3 || cu.mud || cu.suj || cu.golpe || cu.esq || cu.trepa || !cu.suelo) return;
    if (e && (this.J.jug.arma !== 'manos' || Math.hypot(e.pos.x - cu.pos.x, e.pos.z - cu.pos.z) < 6)) { const r = deGolpe(cu); if (cu.ran !== r) cu.elegir(r); } else if (cu.ran !== 'manos') guardar(cu);
  }
  // la flor está por estallar y llega lejísimos: lo mejor es poner una pared en el medio. Si no encuentra, se va lo más lejos que pueda
  tapada(f, x, z, y = 1) { return !ven(this.J, _f.set(f.pos.x, f.suelo, f.pos.z), _g.set(x, this.J.mundo.alt(x, z), z), 1.7, y); }
  lejosDe(dt, f) {
    const cu = this.cu, p = cu.pos, x = p.x - f.pos.x, z = p.z - f.pos.z, d = Math.hypot(x, z) || 1; if (d > RFLOR + 1 || f.est === 'despide') return false; const R = this.J.enem.ruta, T_ = 10 - f.te; if (!this.pF || this.tLug <= 0 && T_ > 1.2) {
      this.tLug = .8; let b = null, m = -1e9; for (let i = -1; i < 44; i++) { const a = Math.atan2(x, z) + i * 2.39996, r = i < 0 ? 0 : 2 + 12 * Math.sqrt((i + .5) / 44), X = i < 0 && this.pF ? this.pF.x : topeX(this.J, p.x + Math.sin(a) * r, 2), Z = i < 0 && this.pF ? this.pF.z : topeZ(this.J, p.z + Math.cos(a) * r, 2); if (!R.libre(X, Z, .4)) continue; const l = Math.hypot(X - p.x, Z - p.z), e = Math.hypot(X - f.pos.x, Z - f.pos.z); if (l / 4.4 > T_ || e < 2.4) continue; /* no pasa por al lado de la flor para llegar */ const k = clamp(-((X - p.x) * x + (Z - p.z) * z) / (l * d || 1), 0, 1); const s = (this.tapada(f, X, Z, .6) ? 34 : e) - l * .8 - k * Math.max(0, 9 - d) + (i < 0 ? 5 : 0); if (s > m) { m = s; b = V(X, 0, Z); } } this.pF = b;
    } if (!this.pF) return false; this.pas.cero(); if (Math.hypot(this.pF.x - p.x, this.pF.z - p.z) > .7) { cu.agacharse(false); this.va(dt, this.pF, 1, true, .5); cu.mirarA(Math.atan2(cu.vel.x, cu.vel.z), 0, 7, dt); } else { cu.agacharse(this.tapada(f, p.x, p.z, .6)); cu.mirar(f.pos, 4, dt, 1); } return true;
  }
  // lo que les pega a todas por igual. Los aros los salta o los pasa agachada, de la luz que sale del piso se corre (y si el sello es suyo se
  // aleja de vos), y cuando él se come el aire corre para afuera. No siempre le sale
  cuida(dt) {
    const J = this.J, j = J.jug, cu = this.cu, e = this.pu, p = cu.pos, ir = (x, z) => { cu.agacharse(false); cu.ir(x, z, 1, true); cu.mirarA(Math.atan2(cu.vel.x, cu.vel.z), 0, 8, dt); return true; }; if (cu.trepa || cu.cine || cu.esq) return false;
    /* la ola de la flor: si no tiene nada en el medio, rueda justo */ const w = e.flor.fr; if (w.on) { const x = p.x - e.flor.p.x, z = p.z - e.flor.p.z, l = Math.hypot(x, z) || 1; if (l > w.R || l < w.r) return false; if ((l - w.r) / w.v < .10 && !this.tapada(e, p.x, p.z, cu.agacha.x > .5 ? .6 : 1) && !cu.golpe && Math.random() < .7) { cu.agacharse(false); cu.ir(-z / l, x / l, 1); cu.E.esquivar = true; } return true; }
    if (this.tAga > 0) { this.tAga -= dt; if (this.tAga <= 0) cu.agacharse(false); else { cu.agacharse(true); cu.mirar(e.pos, 8, dt, 1); return true; } }
    for (const o of e.anillos) { if (!o.on || !o.d || o.S.has(this)) continue; const l = Math.hypot(p.x - o.p.x, p.z - o.p.z), t = (l - .45 - o.r) / o.v; if (t < 0 || t > .40 || l > o.R) continue; let q = this.dec.find((q) => q.o === o); if (!q) this.dec.push(q = { o, n: 0, si: false }); if (q.n !== o.n) { q.n = o.n; q.si = Math.random() < .84; } if (!q.si || cu.golpe) continue; if (o.alto) { this.tAga = t + .16; cu.agacharse(true); return true; } if (t < .15 && cu.suelo) { cu.agacharse(false); if (cu.parkour) cu.E.esquivar = true; else cu.E.saltar = true; return true; } }
    const dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz) || 1; if (!cu.golpe && (e.est === 'colapsa' && e.te > .4 && e.te < 2.82 && d < 6.6 || /* está por sacar alas o patas */ e.est === 'muda' && !e.abrio && e.sera !== 'nada' && e.te > .35 && d < 11)) return ir(dx / d, dz / d);
    let fx = 0, fz = 0, ya = false; for (const q of e.rayos.L) { if (!q.on || q.dioH) continue; const s = e.rayos.t - q.t0 - q.aviso; if (s > .1) continue; const x = p.x - q.x, z = p.z - q.z, l = Math.hypot(x, z) || .01; if (q.sig === cu && s < -q.fija) { const a = p.x - j.pos.x, b = p.z - j.pos.z, m = Math.hypot(a, b) || 1; if (m < q.r * 2 + 1.2) { fx += a / m * 1.4; fz += b / m * 1.4; } } else if (l < q.r + .55 && (s > -1.0 || q.sig)) { const k = 1.6 - l / (q.r + .55); fx += x / l * k; fz += z / l * k; if (s > -.36 && l < q.r * .7) ya = true; } }
    if (Math.hypot(fx, fz) < .15 || cu.golpe) return false; if (!J.enem.ruta.libre(p.x + fx * .7, p.z + fz * .7, .3)) { const t = fx; fx = -fz; fz = t; } ir(fx, fz); if (ya && !cu.cansado && Math.random() < .5) cu.E.esquivar = true; return true;
  }
  // ---------- pelea ----------
  // a quién encara: el que la busca a ella o el que nadie atiende. Al tuyo te lo deja, salvo que sea el único
  elige(dt) {
    const J = this.J, j = J.jug, cu = this.cu; this.tE -= dt; const q = this.q; if (q && (!q.on || vendido(q) || !this.H.includes(q))) { this.q = null; this.tE = 0; } if (this.tE > 0 && this.q) return this.q; this.tE = rr(1.6, 3); let b = null, m = 1e9; for (const e of this.H) { if (vendido(e)) continue; const d = Math.hypot(e.pos.x - cu.pos.x, e.pos.z - cu.pos.z); let s = d + Math.random() * 1.5 + Math.hypot(e.pos.x - j.pos.x, e.pos.z - j.pos.z) * .8; if (e.ob === cu) s -= 5; if (e === this.q) s -= 1.5; if (this.tuyo(e)) s += 5; if (s < m) { m = s; b = e; } }
    if (b !== this.q) { this.q = b; this.tVe = 0; const t = this.tac; this.tac = { t: 0, s: t.s, ts: t.ts, gap: t.gap, esp: rr(.2, .8) }; if (b && Math.random() < .35) this.charla.decir('cubro', 0); } return this.q;
  }
  tuyo(e) { const J = this.J; return J.fij.q === e || J.hit.ultQ === e && J.hit.t - J.hit.tUlt < 2.5; }
  pelea_(dt) {
    const J = this.J, j = J.jug, cu = this.cu, q = this.tac; cu.agacharse(false); if (cu.trepa) return; if (this.tCl > 0) { this.tCl -= dt; const e = this.H[0]; if (e) cu.mirar(e.pos, 6, dt, 1.2); return; } if (this.flor && this.lejosDe(dt, this.flor)) return; const e = this.elige(dt); if (!e) { this.ob = null; const v = this.H.find((x) => x.on); /* el que queda está vencido: te lo cuida */ if (v) cu.mirar(v.pos, 8, dt, 1.1); if (this.dj > 6) this.va(dt, j.pos, 1, true, 3); else if (v && !cu.golpe) { const x = cu.pos.x - v.pos.x, z = cu.pos.z - v.pos.z, d = Math.hypot(x, z) || 1; if (d < 2.4) cu.ir(x, z, .8); } return; }
    this.ob = cuerpo(e); const p = e.pos, x = p.x - cu.pos.x, z = p.z - cu.pos.z; this.d = Math.hypot(x, z); this.ay = Math.atan2(x, z); this.mia = e.ob === cu; if ((this.tVe -= dt) <= 0) { this.tVe = .18; this.ve = this.d < 1.6 || this.ven(cu.pos, p.x, p.z); } if (this.ve) this.ult.copy(p);
    // la correa: no se va a pelear sola a la otra punta
    if (this.dj > (q.vuelve ? 4 : 8.5) && !cu.golpe) { q.vuelve = true; this.va(dt, j.pos, 1, true, 2.5); cu.mirarA(Math.atan2(cu.vel.x, cu.vel.z), 0, 7, dt); return; } q.vuelve = false;
    if (this.tNo > 0) { if (cu.rea.manda) { cu.mirar(p, 2, dt, 1.1); return; } cu.mirar(p, 10, dt, 1.1); return; } if (q.gap > 0) q.gap -= dt;
    // el tuyo: lo molesta de a ratos, no te lo saca
    if (this.tuyo(e) && !this.mia && !cu.golpe && !(q.esp > 0) && Math.random() < .55) q.esp = rr(.9, 2.0);
    if ((this.tMo -= dt) <= 0 && !cu.golpe && !cu.mud) { this.tMo = rr(5, 9); const r = cu.inv[this.cl.ran]; this.modo = r && (e.tipo === 'purificador' ? Math.random() < .75 : Math.random() < this.cl.gusto) ? 'tira' : 'pega'; } if (this.modo === 'tira' && this.d < 1.9) { this.modo = 'pega'; this.tMo = rr(3, 5); } else if (this.modo === 'pega' && !cu.golpe && cu.inv[this.cl.ran] && Math.hypot(p.x - j.pos.x, p.z - j.pos.z) > 7) { this.modo = 'tira'; this.tMo = rr(4, 7); }
    if (this.modo === 'tira') this.desdeAca(dt, e); else cerca(this, dt); if (cu.recarga > 0 && !q.rec) { q.rec = true; if (Math.random() < .5) this.charla.decir('recargo', 0); } else if (!(cu.recarga > 0)) q.rec = false;
  }
  // tira desde un lugar cerca tuyo, a un costado, desde donde lo vea. Se corre si le tapás el tiro, si se le vienen encima o si te fuiste
  puesto(e) {
    const J = this.J, j = J.jug, c = J.cam, cu = this.cu, R = J.enem.ruta, a0 = Math.atan2(e.pos.x - j.pos.x, e.pos.z - j.pos.z); let b = null, m = 1e9; for (const a of [1.15, -1.15, 1.7, -1.7, .75, -.75, 2.3, -2.3]) for (const r of [2.3, 3.4]) {
      const x = j.pos.x + Math.sin(a0 + a) * r, z = j.pos.z + Math.cos(a0 + a) * r; if (fuera(J, x, z, 1) || !R.libre(x, z, .36) || !this.ven(j.pos, x, z)) continue; let s = Math.hypot(x - cu.pos.x, z - cu.pos.z) * .45 + Math.random() * .6; if (!this.ven(e.pos, x, z)) s += 4; const de = Math.hypot(x - e.pos.x, z - e.pos.z); if (de < 3.6) s += (3.6 - de) * 1.5; for (const o of this.H) if (o !== e) { const q = Math.hypot(x - o.pos.x, z - o.pos.z); if (q < 2.6) s += (2.6 - q) * 1.4; }
      /* que se la vea, y que no quede en el medio de la mira */ const vx = x - c.pos.x, vz = z - c.pos.z, l = Math.hypot(vx, vz) || 1, k = (vx * Math.sin(c.yaw) + vz * Math.cos(c.yaw)) / l; if (k < .62) s += 1.3; if (k > .965) s += 2.2; if (s < m) { m = s; b = V(x, 0, z); } } return b;
  }
  desdeAca(dt, e) {
    const J = this.J, j = J.jug, cu = this.cu, q = this.tac, r = this.cl.ran; if (cu.ran !== r && !cu.mud && !cu.golpe) cu.elegir(r); q.tPu = (q.tPu ?? 0) - dt; if (!q.pu || q.tPu <= 0 || Math.hypot(j.pos.x - q.pu.jx, j.pos.z - q.pu.jz) > 2.6) { const b = this.puesto(e); if (b) { b.jx = j.pos.x; b.jz = j.pos.z; q.pu = b; } q.tPu = rr(1.6, 3.2); }
    const g = cuerpo(e).golpe; /* le van a pegar: se corre */ if (g && g !== q.leo && this.mia && this.d < 3) { q.leo = g; if (!cu.cansado && !cu.esq && Math.random() < this.cl.esquiva + .3) { const s = Math.random() < .5 ? 1 : -1; cu.ir(Math.cos(this.ay) * s - Math.sin(this.ay) * .8, -Math.sin(this.ay) * s - Math.cos(this.ay) * .8, 1); cu.E.esquivar = true; return; } }
    const p = cu.pos, f = q.pu ? Math.hypot(q.pu.x - p.x, q.pu.z - p.z) : 0; if (f > (q.co ? 1.0 : 2.6)) { q.co = true; this.va(dt, q.pu, 1, true, .5); cu.mirarA(Math.atan2(cu.vel.x, cu.vel.z), 0, 8, dt); return; } q.co = false; if (cu.golpe || cu.esq) return; if (cu.recarga > 0 || cu.mud) cu.mirar(e.pos, 8, dt, 1.2); else tirar(this, dt); if (f > .4) this.va(dt, q.pu, Math.min(1, f), false, .3); else if (this.d < 3) cu.ir(-Math.sin(this.ay), -Math.cos(this.ay), .8);
  }
  // ---------- te agarraron ----------
  salva_(dt) {
    const J = this.J, cu = this.cu, q = this.tac, e = this.aq; if (!e || !e.on || this.auxilio() !== e) { if (q.hizo) this.charla.decir('salve', 1); this.aq = this.ob = null; this.pon(this.riesgo ? 'pelea' : 'sigue'); return; }
    this.ob = cuerpo(e); const p = e.pos, x = p.x - cu.pos.x, z = p.z - cu.pos.z, d = this.d = Math.hypot(x, z); this.ay = Math.atan2(x, z); this.mia = false; this.ve = true; this.ult.copy(p); /* si todavía podés soltarte sola te deja intentarlo; lo que no se puede frenar solo, lo corre a parar */ q.rea ??= (e.tipo === 'purificador' ? rr(.35, .75) : J.jug.suj && J.jug.suj.tipo === 'preso' ? rr(1.3, 2.2) : rr(.12, .35)) + (cu.golpe ? .3 : 0); if (q.gap > 0) q.gap -= dt; cu.agacharse(false); if (cu.trepa || cu.rea.manda) return; if (q.t < q.rea) { cu.mirar(p, 9, dt, 1.2); return; } if (!q.dijo) { q.dijo = true; this.charla.decir('voy', 3); }
    const r = this.cl.ran, alto = e.tipo === 'purificador', pu = cu.inv[r]; if (alto || d > 4.2 && pu && this.ven(cu.pos, p.x, p.z)) { if (!pu) return; if (cu.ran !== r) { if (!cu.mud && !cu.golpe) cu.elegir(r); cu.mirar(p, 9, dt, 1.2); return; } if (cu.golpe || cu.esq) return; const cl = this.cl; this.cl = { ...cl, ...APURO }; if (cu.recarga > 0) cu.mirar(p, 9, dt, 1.1); else if (tirar(this, dt)) q.hizo = true; this.cl = cl; if (!alto || d > 7) cu.ir(x, z, .8); return; }
    const m = deGolpe(cu); if (cu.ran !== m && !cu.mud && !cu.golpe) cu.elegir(m); cu.J.fij.q = e; cu.mirar(p, 13, dt, 1.1); const al = cu.A.vara ? 1.25 : cu.A.clase === 'manos' ? .85 : 1.05; if (d > al) this.va(dt, p, 1, d > 2.2, .3); else if (!cu.mud) { cu.E.atacar = true; q.hizo = true; }
  }
  // ---------- no manda sobre su cuerpo ----------
  preso_(dt) { const cu = this.cu, s = cu.suj, q = this.tac; if (!s) { this.J.ui.auxilio(false); this.tNo = .3; this.pon(this.riesgo ? 'pelea' : 'sigue'); this.charla.decir('gracias', 2); return; } if (s.tipo === 'preso') { if ((q.tF = (q.tF || 0) - dt) <= 0) { q.tF = rr(.22, .5); s.f = 1; s.n = (s.n || 0) + 1; s.lad = s.n % 2 ? 1 : -1; } if (this.te > .45) this.charla.decir('ayuda', 3); } else if (s.tipo === 'aire' && this.te > .35) this.charla.decir('arriba', 3); }
  aturdido_() { const s = this.cu.suj; if (!s || s.tipo !== 'orejas') this.pon(this.riesgo ? 'pelea' : 'sigue'); }
  tirado_() { if (!this.cu.suj) this.pon(this.riesgo ? 'pelea' : 'sigue'); }
  caida_(dt) { const J = this.J, cu = this.cu; cu.pos.y = damp(cu.pos.y, J.mundo.fis.piso(cu.pos.x, cu.pos.z, cu.pos.y + .3, .3), 14, dt); cu.mirar(J.jug.pos, 3, dt, 1.1); if (this.te > 1.2 && (this.tAt <= 0)) { this.tAt = rr(8, 13); this.charla.decir('caida', 1, true); } }
  sube_(dt) {
    const J = this.J, j = J.jug, cu = this.cu, s = j.suj, t = this.te; if (!s || s.tipo !== 'ayuda') { /* te cortaron en el medio */ cu.suj.pose = poseCaida; this.pon('caida'); return; } const x = cu.pos.x - j.pos.x, z = cu.pos.z - j.pos.z, d = Math.hypot(x, z) || 1, k = 1 - Math.exp(-dt * 12); j.yaw += angDiff(Math.atan2(x, z), j.yaw) * k; cu.yaw += angDiff(Math.atan2(-x, -z), cu.yaw) * k * .6; J.mundo.fis.mover(j.pos, x / d * (d - .74) * k, z / d * (d - .74) * k, .2, j.alto, .3); if (t > .55 && !this.tac.tir) { this.tac.tir = true; J.son.sonar('ropa', 1.2, 1, cu.pos, .1); this.duele(.2); }
    if (t < 1.62) return; soltar(j, .5); soltar(cu, .8); J.ui.auxilio(false); this.on = true; this.tCam = 0; this.pon(this.riesgo ? 'pelea' : 'sigue'); this.charla.decir('parada', 2);
  }
  // ---------- probar desde el panel ----------
  prueba(t) {
    const J = this.J, E = J.enem, cu = this.cu, j = J.jug; if (!this.on || cu.cine) { if (this.est !== 'caida') return; } if (t === 'cae') { this.baja(); return; } E.fantasma = false; const S = Math.sin(cu.yaw), C = Math.cos(cu.yaw), pone = (e, x, z) => { if (!E.ruta.libre(x, z, .35)) { x = cu.pos.x; z = cu.pos.z + .9; } e.pos.set(x, J.mundo.fis.piso(x, z, cu.pos.y + .3, .4), z); e.yaw = Math.atan2(cu.pos.x - x, cu.pos.z - z); e.vel.x = e.vel.z = 0; e.fijo = e.quieto = false; };
    if (t === 'ben') { let e = E.L.find((q) => q.on && q.tipo === 'bendito' && !q.sin && !['muere', 'dolor', 'escena', 'tiene', 'caido'].includes(q.est)); if (!e) { if (!E.invocar('bendito', 1, { cerca: true })) return; e = E.L[E.L.length - 1]; } pone(e, cu.pos.x + S * .85, cu.pos.z + C * .85); e.despierto = true; e.raiz = e.paz = false; e.ob = cu; e.tOb = 9; e.tv = 0; e.pon('caza'); if (cu.trepa || cu.esq) return; e.agarrar(); return; }
    if (t === 'hum') { let e = E.L.find((q) => q.on && q.humano && !q.cu.suj && q.cl.modo !== 'jefe'); if (!e) { if (!E.invocar('sigiloso', 1, { cerca: true })) return; e = E.L[E.L.length - 1]; } pone(e, cu.pos.x - S * .8, cu.pos.z - C * .8); E.esc.enterar(j.pos, e, true); e.infE = this; e.ob = cu; e.d = .8; e.pon('agarra'); this.tCl = .8; return; }
    let e = E.L.find((q) => q.on && q.tipo === 'purificador' && q.est !== 'muere' && q.est !== 'despide'); if (!e) { if (!E.invocar('purificador', 1, { cerca: true, evo: 'nada' })) return; e = E.L[E.L.length - 1]; } e.fijo = false; e.despierto = true; e.canta = true; J.son.divina(1); e.ob = t === 'pur' ? cu : null; e.tOb = 12; e.tv = 0; e.pon('caza'); e.repone(); e.z = null; e.pedir('elevar'); if (t === 'pur') this.tCl = 5;
  }
  // ---------- lo que dice ----------
  entra() { const h = this.H.some((e) => e.humano); this.b0 = this.J.enem.bajas; this.prd = null; this.era = h ? 'fin' : 'finblanco'; this.charla.decir(h ? 'vieron' : 'desperto', 1); }
  comenta(dt) {
    const J = this.J, j = J.jug, E = J.enem, C = this.charla; if (this.on && this.era && !this.riesgo) { /* se terminó, o los perdieron */ if (this.busca) { this.era = null; C.decir('perdio', 1); } else if (!this.H.length) { const m = E.bajas > this.b0; this.finT = (this.finT ?? 1.5) - dt; if (this.finT <= 0) { if (m && !this.flor) C.decir(this.era, 1); this.era = null; this.finT = null; } } }
    if ((this.tCo = (this.tCo || 0) - dt) > 0 || !this.on) return; this.tCo = .3; if (this.flor && this.flor.est === 'muere' && this.flor.te > .6 && Math.hypot(j.pos.x - this.flor.pos.x, j.pos.z - this.flor.pos.z) < 22) { C.decir('flor', 2); return; }
    if (this.riesgo) { if (j.vida < 32 && !j.muerto) C.decir('sangre', 1); /* uno te viene por atrás y no lo ves */ for (const e of this.H) { if (e.ob || vendido(e) || j.cine) continue; const x = e.pos.x - j.pos.x, z = e.pos.z - j.pos.z, d = Math.hypot(x, z); if (d < 4.2 && Math.abs(angDiff(Math.atan2(x, z), J.cam.yaw)) > 1.9 && (e.humano ? e.cu.golpe || d < 2.6 : e.ata || d < 3)) { if (C.decir('atras', 2)) J.ui.rumbo(e.pos, .8, true); break; } } }
    else if (this.cal && this.te > .5 && this.ven(this.cu.pos, this.cal.pos.x, this.cal.pos.z)) C.decir(this.cal.tipo === 'purificador' ? 'puro' : 'blanco', 0); else if (this.vig && j.agachado) C.decir('sigilo', 0); const r = j.rem; if (r && r.R && r.muerta) this.vio = r; else if (this.vio && !r) { this.vio = null; if (Math.random() < .6) C.decir('remate', 1); }
  }
  // ---------- cambiar ----------
  // por qué no se puede ahora ('' si se puede)
  impide() { const j = this.J.jug, n = this.nombre; if (this.J.cap.on && this.J.cap.traba) return ' '; if (!this.usada) return 'No hay nadie con vos: traé a alguien desde «Compañera»'; if (j.muerto) return ' '; if (this.est === 'caida' || this.est === 'sube') return `${n} está en el piso: primero levantala`; if (this.est === 'preso') return `A ${n} la tienen agarrada: ayudala`; /* sosteniendo algo en un capítulo sí se puede */ const oc = (q) => q.cine && !(q.suj && q.suj.guion); if (oc(j) || oc(this.cu) || this.cu.rem) return ' '; return this.tCam > 0 ? ' ' : ''; }
  // ya: lo decide el capítulo, sin preguntar ni hacer ruido
  cambiar(ya) {
    const J = this.J, no = ya ? '' : this.impide(); if (no) { if (no !== ' ') J.ui.aviso(no); J.son.tocar('seco', .7); return false; } const a = J.jug, b = this.cu, C = J.cam, c = J.camera, E = J.enem, S = E.esc, pe = this.riesgo, e = this.q, vu = { t: 0, p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, d: clamp(.28 + a.pos.distanceTo(b.pos) * .022, .30, .60) };
    if (J.mue.abierto) J.mue.cerrar(true); if (b.suj) soltar(b, 0); if (a.suj) soltar(a, 0); /* si estaba levantando o por tirar algo, lo deja */ if (a.toma || a.tira) { a.toma = a.tira = null; a.an.cambio(.2); } a.manejar(false); this.cu = a; b.dueno = null; J.jug = b; b.manejar(true); this.toma(); J.accion = null; J.hit.empezar();
    // cada enemigo sigue con la misma persona con la que estaba
    for (const q of E.L) { if (!q.on) continue; if (q.humano) { if (q.ob === b) { const g = q.cu.golpe; q.ob = q.infE = null; q.pon('pelea'); q.cu.golpe = g; } } else if (q.ob === b) { q.ob = null; } else if (!q.ob && q.despierto && !q.fijo) { q.ob = a; q.tOb = rr(1.2, 2.6); E.suelta(q); } }
    if (pe) { let n = 0; for (const h of S.L.slice().sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos))) if (n < 2 && h.on && h.est === 'pelea' && !h.quieto && h.pos.distanceTo(a.pos) < 5 && h.pos.distanceTo(a.pos) < h.pos.distanceTo(b.pos)) { const g = h.cu.golpe; encara(h, a.dueno); h.cu.golpe = g; n++; } S.ult.copy(a.pos); this.riesgo = true; this.tRi = 1.3; this.era = S.L.length ? 'fin' : 'finblanco'; this.pon('pelea'); }
    // la cámara vuela hasta la otra. Peleando, queda mirando a lo que ella tenía enfrente
    if (J.fij.q && (!J.fij.vale(J.fij.q) || J.fij.q.pos.distanceTo(b.pos) > 12)) J.fij.suelta(); C.ok = false; C.pl = null; C.tMan = 0; if (pe && e && e.on) C.ty = C.yaw = Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z) + (J.op.hombro === 'izq' ? -1 : 1) * .2; C.vu = vu; C.dist = 2.4; if (pe) J.lenta(.35, .26);
    this.tCam = ya ? 0 : ESPERA; J.guardarPersonaje(b.per.id); if (!ya) J.son.sonar('aire2', .7, .75, null, .2); J.ui.cambio(); if (J.cap.on) J.cap.tras(a, b); if (!ya && this.est !== 'guion') this.charla.decir(pe ? 'cambioG' : 'cambio', 1); return true;
  }
}
