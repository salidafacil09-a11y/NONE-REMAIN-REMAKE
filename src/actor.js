// Un cuerpo que no maneja una persona. Es el MISMO cuerpo del jugador (camina, corre, rueda, trepa, pega, se cubre, desvía, apunta y
// recarga con el mismo código y los mismos tiempos), pero los botones los aprieta la IA y la cámara es una mirada inventada. Todo lo que
// en el jugador es para la persona que juega (temblor, vibración, avisos, pausa al pegar) acá no hace nada
//   E       los botones de este cuadro. orden(...) los prende
//   cam     hacia dónde mira y apunta: mirar(punto) y apuntar(punto)
//   presa   a quién le pega (humano.js le pone el jugador)
import * as T from 'three';
import { Jugador } from './jugador.js';
import { Golpes } from './combate.js';
import { crearHumano } from './esqueleto.js';
import { K, giroMano } from './animacion.js';
import { ARMAS } from './armas.js';
import { matGente } from './vestuario.js';
import { sujetar, soltar } from './sujeto.js';
import { elegida, primera } from './enfundar.js';
import { bulla } from './bandos.js';
import { angDiff, clamp, damp, lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), nada = () => {}, _a = V(), _b = V(), _d = V(), _q = new T.Quaternion();
// lo mismo que o, pero cada función trabaja sobre el verdadero (si no, lo que anotan quedaría en la copia)
function atado(o) { const c = Object.create(o); for (let p = Object.getPrototypeOf(o); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const n of Object.getOwnPropertyNames(p)) if (n !== 'constructor' && !Object.hasOwn(c, n)) { const d = Object.getOwnPropertyDescriptor(p, n); if (typeof d.value === 'function') c[n] = (...a) => o[n](...a); } return c; }
// ---------- el mundo visto por uno que no es el jugador ----------
function jota(J) {
  const j = Object.create(J), O = (o) => Object.assign(j, o); let yo = null;
  O({ cajas: null, blancos: [], inmortal: false, accion: null, tFreno: 0, freno: nada, man: { on: false },
    mue: { abierto: false, cerrar: nada, sinc: nada, cerca: () => null }, ent: { usa: '', E: {}, soltarMira: nada, ponerMira: nada }, fij: { q: null, suelta: nada, punto: (q, o = _a) => o.copy(q.pos).setY(q.pos.y + 1.2) }, op: Object.assign(Object.create(J.op), { vibra: false, correrMira: false, hombro: 'der', personaje: '' }),
    ui: new Proxy({}, { get: () => nada }), cam: { yaw: 0, pitch: 0, ty: 0, tp: 0, tMan: 0, pos: V(), dir: V(0, 0, 1), golpe: nada, empuje: nada, desvio: nada, tiro: nada, plano: nada, corta: nada, patada: nada, foe: null, ok: true },
    enem: { L: [], get acecha() { return !yo || yo.tenso; }, oir: nada, suelta: nada, cerca: () => null }, /* lo que hacen los humanos lo oyen los infectados */ ruido: (p, r) => { J.esc.ruido(p, r); if (yo && J.enem) bulla(J.enem, p, r, yo); } });
  // los sonidos "de uno" salen de donde está el cuerpo
  const son = atado(J.son); son.tocar = (n, g = 1, k = 1) => { const t = SUENA[n]; if (t && yo) J.son.sonar(t[0], t[1] * g, t[2] * k, yo.pos, .14); }; son.disparo = (id) => { if (yo) { J.son.disparo(id, yo.boca(_b)); yo.trasTiro && yo.trasTiro(_b); } }; son.golpe = (t) => { if (yo) yo.sonG = t; }; son.voz = nada; j.son = son;
  const fx = atado(J.fx); fx.estela = (h, nueva) => { if (yo) yo.estela(h, nueva); }; j.fx = fx; j.obj = { flecha: (A, p, d, v, dn, ex) => J.obj.flecha(A, p, d, v, dn, ex, yo), tirar: (...a) => J.obj.tirar(...a), tomado: (o) => J.obj.tomado(o), cerca: () => null, destino: (k, cam, ap) => yo.blancoTiro || cam.pos }; j.hit = new Golpes(j); j.quien = (a) => { yo = a; j.jug = a; }; return j;
}
const SUENA = { ropa: ['ropa', .8, .8], equipar: ['ropa', .8, 1.2], correa: ['ropa', 1.1, .9], esquive: ['ropa', 1.2, .75], salto: ['ropa', .6, .8], filo: ['filo', .55, 1], arma: ['arma', .7, 1], mag: ['mag', .7, 1], cartucho: ['cartucho', .7, 1], corredera: ['corredera', .7, 1], bomba: ['bomba', .9, 1], palanca: ['palanca', .8, 1], cerrojo: ['cerrojo', .7, 1], seco: ['seco', .6, 1], tension: ['tension', .9, 1], arco: ['arco', .9, 1], arcoE: ['arcoE', .9, 1], ballesta: ['ballesta', .9, 1], lanzar: ['aire1', .7, 1.1], tomar: ['ropa', .9, 1.3] };
export class Actor extends Jugador {
  constructor(J, id) { super(jota(J), id); this.R = J; this.J.quien(this); this.cam = this.J.cam; this.E = {}; this.limpia(); this.tenso = false; this.ag = false;  this.cojea = 0; }
  crear(id) { return crearHumano(id, matGente(id)); }
  get npc() { return true; }
  // le pega un infectado (los golpes del jugador van derecho a humano.golpear)
  herir(h) { return this.dueno ? this.dueno.recibeInf(h) : false; }
  gasta() {}
  get reserva() { return 99; } set reserva(v) { void v; }
  // v: lo que armó vestuario.js para él
  vestir(v) { this.per.cara.cero(); this.look = v; this.per.mesh.material.tenir(v.t); this.per.pieza(v.pz); }
  // ---------- botones ----------
  limpia() { const E = this.E; E.mx = E.my = 0; for (const k of ['correr', 'apuntar', 'atacar', 'atacarM', 'esquivar', 'saltar', 'agachar', 'recargar', 'x2', 'escuchar', 'usar']) E[k] = false; }
  // camina hacia (x, z) del mundo con fuerza m (0-1)
  ir(x, z, m = 1, corre = false) { const l = Math.hypot(x, z); if (!(l > 1e-4 && m > 0)) return; x /= l; z /= l; const f = this.cam.yaw, s = Math.sin(f), c = Math.cos(f); this.E.my = -(x * s + z * c) * m; this.E.mx = (-x * c + z * s) * m; this.E.correr = corre; }
  // agacharse es un botón que se toca: acá se dice cómo se quiere estar
  agacharse(v) { if (this.agachado !== v && this.suelo && !this.esq && !this.golpe) this.E.agachar = true; }
  mirar(p, k, dt, alto = 0) { const c = this.cam; _d.set(p.x - this.pos.x, p.y + alto - this.pos.y - 1.5 + this.agacha.x * .35, p.z - this.pos.z); const y = Math.atan2(_d.x, _d.z), x = Math.atan2(_d.y, Math.hypot(_d.x, _d.z)); c.yaw += angDiff(y, c.yaw) * (1 - Math.exp(-dt * k)); c.pitch = damp(c.pitch, clamp(x, -.9, .9), k, dt); this.rumbea(); }
  mirarA(y, x, k, dt) { const c = this.cam; if (!(Math.abs(y) < 1e6)) return; c.yaw += angDiff(y, c.yaw) * (1 - Math.exp(-dt * k)); c.pitch = damp(c.pitch, x, k, dt); this.rumbea(); }
  rumbea() { const c = this.cam, q = Math.cos(c.pitch); c.pos.set(this.pos.x, this.pos.y + 1.5 - this.agacha.x * .35, this.pos.z); c.dir.set(Math.sin(c.yaw) * q, Math.sin(c.pitch), Math.cos(c.yaw) * q); c.ty = c.yaw; c.tp = c.pitch; }
  boca(o) { return this.objArma && this.A.boca ? o.copy(this.A.boca).applyMatrix4(this.objArma.matrixWorld) : o.copy(this.pos).setY(this.pos.y + 1.3); }
  // la hoja deja un brillo corto: se ve por dónde viene el golpe
  estela(h, nueva) { const F = this.R.fx, A = this.eA; if (!nueva && A && this.A.clase !== 'manos') { const n = 3; for (let i = 0; i < n; i++) { _a.lerpVectors(A, h.b, (i + Math.random()) / n); F.mas(_a.x, _a.y, _a.z, 0, 0, 0, 1, .95, .86, .30, .030, .11, { k: 1, fr: 0, gr: 0 }); } } this.eA = (this.eA || V()).copy(h.b); if (nueva) this.eA.copy(h.b); }
  // ---------- un paso ----------
  paso(dt) { const E = this.E, n = this.golpe || this.esq || this.trepa || this.suj || this.rea.g ? Math.max(1, Math.min(4, Math.ceil(dt * 60 - .25))) : dt > .042 ? 2 : 1; for (let i = 0; i < n; i++) { if (i) for (const k of ['atacar', 'esquivar', 'saltar', 'agachar', 'recargar']) E[k] = false; if (this.objArma || this.A.clase === 'manos') this.frena(); this.update(dt / n, E, this.cam); this.J.hit.update(dt / n); /* el silbido del arma va con el golpe de verdad: si amaga, suena más tarde */ const g = this.golpe; if (g && !g.sono && g.t >= g.G.t0 - .07) { g.sono = true; this.R.son.golpe(this.sonG === 'vara' || this.sonG === 'kung' ? 'machete' : this.sonG, { t0: .05, pesa: g.G.pesa }, this.pos); } } }
  frena() { if (this.cojea > 0) this.lento = Math.max(this.lento, .62); }
  // equipo con el que nace
  armar(inv, ran) { this.esp.limpiar(); this.inv = { propia: null, cuerpo: null, corta0: null, corta1: null, larga0: null, larga1: null, piedra: 0, botella: 0, ...inv }; for (const k in this.inv) { const a = this.inv[k]; if (typeof a === 'string' && ARMAS[a].fuego) this.carg[a] = ARMAS[a].cargador; } this.mud = this.pend = null; this.colgada = false; this.ran = ran; this.prev = 'manos'; elegida(this); this.fun = ran === 'manos' ? primera(this) : null; this.esp.clave = ''; this.equipar(this.idDe(ran) || 'manos', true); }
  // ---------- que se note dónde le pegaron ----------
  // lx, lz: de qué lado vino (visto por él) · k: fuerza · z: zona · tor: cuánto lo gira
  sacude(lx, lz, k, z, tor) { this.rea.roce(lx, lz, k, z, tor); }
  sobre(P, dt) {
    const v = P.v;
    if (this.cojea > 0 && this.ve > .3) { const s = Math.sin(this.an.mr.a ? this.an.fase * 6.283 : 0); v[K.ca + 1] -= .035 + .03 * s; v[K.gc + 2] += .09 * s; }
    if (this.objArma) this.objArma.visible = !(this.suj && this.suj.oculta); /* con las dos manos ocupadas no la muestra */ if (this.poseExtra) this.poseExtra(P, dt);
  }
  // ---------- sacudones grandes ----------
  // queda vendido: una rodilla en el piso y el arma caída. Se lo puede rematar
  quebrar(d) { const q = sujetar(this, 'quebrado', { con: true, mez: .12, dura: d, pose: poseQuebrado }); return q; }
  vendarse(d) { return sujetar(this, 'venda', { con: true, oculta: true, mez: .30, dura: d, pose: poseVenda }); }
  rendir() { return sujetar(this, 'rinde', { con: false, mez: .4, dura: 1e9, pose: poseRinde }); }
  victima(rm) { const q = sujetar(this, 'victima', { con: true, mez: .10, dura: 1e9, rm, pose: poseVictima }); return q; }
  soltar(inv = 0) { if (this.suj) { const c = this.colgada; soltar(this, inv); void c; } }
}
// ---------- poses de los que no pueden defenderse ----------
const l3 = (P, k, x, y, z, w = 1) => { const v = P.v; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); }, l1 = (P, k, x, w = 1) => { P.v[k] = lerp(P.v[k], x, w); };
const palma = (P, l, b, e, w = 1) => { giroMano(_q, _a.set(b[0], b[1], b[2]), _b.set(e[0], e[1], e[2])); P[l].slerp(_q, w); };
// una rodilla en el piso. w: cuánto · base de casi todas
function rodilla(P, an, w, ade = 0) { l3(P, K.ca, 0, -.42, .02 + ade, w); l3(P, K.pL, .14, an.tob, .26, w); l3(P, K.pR, -.12, an.tob + .02, -.36, w); l1(P, K.gL, 0, w); l1(P, K.gL + 1, .16, w); l1(P, K.gR, 1.05, w); l1(P, K.gR + 1, -.10, w); l1(P, K.tR, -.7, w); l1(P, K.tL, 0, w); }
const arma = (j) => j.A.clase === 'cuerpo' || j.A.fuego;
function cuelga(P, j, w, l = 'R') { const s = l === 'L' ? 1 : -1; l3(P, l === 'L' ? K.mL : K.mR, s * .30, .52, .18, w); palma(P, l, l === 'R' && arma(j) ? [-.15, -.55, .8] : [s * .05, .2, 1], [0, -1, .2], w); l3(P, l === 'L' ? K.eL : K.eR, s * .8, -.1, -.6, w); l1(P, l === 'L' ? K.dL : K.dR, l === 'R' && arma(j) ? 1.45 : .5, w); }
function poseQuebrado(j, P, q) {
  const t = q.t, an = j.an, v = P.v, w = smooth(.10, .36, t) * (1 - smooth(q.dura - .42, q.dura - .02, t)), g = 1 - smooth(0, .34, t), r = Math.sin(t * 4.6) * .5 + .5; v[K.co + 1] -= .42 * g * smooth(0, .08, t); v[K.cz + 1] -= .30 * g; v[K.ca + 2] -= .06 * g; rodilla(P, an, w);
  l3(P, K.gc, .10, .12, 0, w); l3(P, K.co, -.16, .50 + .05 * r, .06, w); l1(P, K.cz, .10, w); l1(P, K.cz + 1, .46 + .04 * r, w); cuelga(P, j, w); l3(P, K.mL, .17, .56, .30, w); palma(P, 'L', [-.7, .1, .5], [-.1, -.9, .4], w); l3(P, K.eL, .9, .25, -.2, w); l1(P, K.dL, .7, w);
}
// agachado detrás de algo, se ata una venda al muslo
function poseVenda(j, P, q) {
  const t = q.t, an = j.an, w = smooth(0, .35, t) * (1 - smooth(q.dura - .35, q.dura, t)), a = t * 5.2, c = Math.cos(a), s = Math.sin(a); rodilla(P, an, w); l3(P, K.gc, 0, .16, 0, w); l3(P, K.co, .10 + .06 * s, .56, 0, w); l1(P, K.cz, .06, w); l1(P, K.cz + 1, .30 - .34 * smooth(.55, .75, (t * .42) % 1), w);
  l3(P, K.mL, .20 + .07 * c, .52 + .06 * s, .22 + .05 * c, w); l3(P, K.mR, .08 - .06 * c, .55 - .06 * s, .26 - .04 * c, w); palma(P, 'L', [-.4, .3, .8], [-.6, -.6, .3], w); palma(P, 'R', [.4, .3, .8], [.6, -.6, .3], w); l3(P, K.eL, .9, -.1, -.3, w); l3(P, K.eR, -.9, -.1, -.3, w); l1(P, K.dL, 1.1, w); l1(P, K.dR, 1.1, w); P.v[K.ag] = 0;
}
// las dos rodillas en el piso y las manos a la nuca
function poseRinde(j, P, q) {
  const t = q.t, an = j.an, w = smooth(0, .7, t), tr = Math.sin(t * 31) * .004; l3(P, K.ca, 0, -.44, 0, w); for (const [l, s] of [['L', 1], ['R', -1]]) { l3(P, l === 'L' ? K.pL : K.pR, s * .12, an.tob + .02, -.36, w); l1(P, l === 'L' ? K.gL : K.gR, 1.15, w); l1(P, l === 'L' ? K.tL : K.tR, -.7, w); l3(P, l === 'L' ? K.mL : K.mR, s * .115 + tr, 1.085 + tr, -.105, w); palma(P, l, [-s * .1, -1, .1], [-s * .95, .25, -.1], w); l3(P, l === 'L' ? K.eL : K.eR, s, .22, .30, w); l1(P, l === 'L' ? K.dL : K.dR, .5, w); } l3(P, K.gc, 0, .04, 0, w); l3(P, K.co, .05 * Math.sin(t * 1.3), .16, 0, w); l1(P, K.cz, .16 * Math.sin(t * .9), w); l1(P, K.cz + 1, .26, w);
}
// lo están rematando por la espalda: acompaña cada cosa que le hacen
function poseVictima(j, P, q) {
  const r = q.rm, t = r.t, an = j.an, v = P.v, tb = Math.sin(t * 47) * .012; if (r.tipo === 'punta' && r.frente) {
    // de frente: se estaba levantando, la hoja le entra por el pecho, se dobla encima, la agarra con las dos manos y lo sacan de una patada
    const a = smooth(0, .18, t), h = smooth(r.tc - .02, r.tc + .06, t), f = smooth(r.sale, r.sale + .20, t); l3(P, K.ca, 0, lerp(-.36, -.15, a) - .03 * h - .14 * f, -.03 * h - .10 * f); l3(P, K.gc, 0, .10 * (1 - h) + .14 * h - .30 * f, 0); l3(P, K.co, .10 * h, lerp(.30, .06, a) + (.36 + tb) * h - .85 * f, 0); l1(P, K.cz, -.12 * h); l1(P, K.cz + 1, lerp(.35, -.10, a) - .28 * h * (1 - f) + .1 * f); l3(P, K.pL, .14, an.tob, .14 - .05 * h); l3(P, K.pR, -.13, an.tob + .02, -.24 + .05 * h); l1(P, K.gR, .55); for (const [l, s] of [['L', 1], ['R', -1]]) { const w = l === 'R' && arma(j) ? h * .9 : h; l3(P, l === 'L' ? K.mL : K.mR, s * lerp(l === 'R' && arma(j) ? .22 : .07, .50, f), lerp(1.10, 1.22, f) + tb, lerp(.34, .22, f), Math.max(w, .4 * a)); palma(P, l, [-s * .55, .35, .6], [-s * .6, -.2, -.7], w); l3(P, l === 'L' ? K.eL : K.eR, s, -.35, -.3); l1(P, l === 'L' ? K.dL : K.dR, l === 'R' && arma(j) ? 1.2 : lerp(1.1, .2, f)); }
  } else if (r.tipo === 'punta') {
    const a = smooth(0, .12, t), h = smooth(r.tc - .02, r.tc + .07, t), f = smooth(r.sale, r.sale + .22, t); l3(P, K.co, 0, lerp(.10 * a, -.34 + tb, h) + .75 * f, 0); l3(P, K.gc, 0, -.12 * h + .25 * f, 0); l3(P, K.ca, 0, -.05 * h - .20 * f, .05 * h + .10 * f); l1(P, K.cz, .10 * h); l1(P, K.cz + 1, lerp(.05, -.55, h) + 1.0 * f); for (const [l, s] of [['L', 1], ['R', -1]]) { l3(P, l === 'L' ? K.mL : K.mR, s * lerp(.26, .46, h), lerp(.95, 1.12, h) - .3 * f + tb, lerp(.28, .20, h) + .1 * f, .9); palma(P, l, [-s * .2, .5, .7], [s * .5, .5, .6], .8); l3(P, l === 'L' ? K.eL : K.eR, s, -.2, -.3); l1(P, l === 'L' ? K.dL : K.dR, l === 'R' && arma(j) ? 1.2 : .25); } l3(P, K.pL, .13, an.tob, .10, h); l3(P, K.pR, -.13, an.tob, -.08, h);
  } else if (r.tipo === 'golpe') {
    const k = r.frente ? 1 : smooth(.17, .34, t), h = smooth(r.tc - .01, r.tc + .05, t); rodilla(P, an, k, .05); l3(P, K.gc, .15 * k, .06 * k + .35 * h, 0); l3(P, K.co, -.20 * k, .16 * k + .70 * h, .05 * k); l1(P, K.cz, .12 * k); l1(P, K.cz + 1, .15 * k + .75 * h); cuelga(P, j, k); l3(P, K.mL, .24, .60 - .2 * h, .36, k); palma(P, 'L', [-.6, .2, .6], [0, -1, .3], k); l3(P, K.eL, .9, 0, -.4, k);
  } else {
    const w = smooth(.05, .18, t), ca = smooth(.18, .42, t) * (1 - smooth(r.tc - .06, r.tc + .02, t)), g = smooth(r.tc - .06, r.tc + .03, t), f = smooth(r.tc + .05, r.tc + .30, t); l1(P, K.cz, (.45 * ca - 1.35 * g) * w); l1(P, K.cz + 1, -.16 * w + .3 * g); l3(P, K.co, (.22 * ca - .40 * g) * w, -.16 * w + .4 * f, 0); l3(P, K.ca, 0, -.04 * w - .22 * f, .03 * w); for (const [l, s] of [['L', 1], ['R', -1]]) { l3(P, l === 'L' ? K.mL : K.mR, s * .17, 1.34 - .5 * f + tb, .12, w); palma(P, l, [-s * .3, .8, -.2], [-s * .2, .4, -.8], w); l3(P, l === 'L' ? K.eL : K.eR, s * .9, -.2, .4, w); l1(P, l === 'L' ? K.dL : K.dR, 1.0, w); }
  } P.v[K.ag] = 0;
}
void sat; void _d;
