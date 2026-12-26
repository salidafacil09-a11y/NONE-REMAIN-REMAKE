// Perseguidores e infectados no están del mismo lado. Los infectados no distinguen: el que esté cerca, sirve. Los humanos les tienen miedo
//   bando     a quién persigue cada infectado. El Bendito va por el que tiene más a mano; el Purificador elige al azar y cambia cuando quiere
//   altera    un humano cerca, aunque no haga nada, los despierta (con el jugador no: a él se lo ganan caminando despacio)
//   bulla     un tiro o un grito de los humanos también los despierta, y van a ver quién fue
//   miedo     qué hace cada humano cuando ve uno. Dormido: se frena, susurra y retrocede, y a alguno se le escapa un ruido. Despierto: según
//             cuánto coraje tenga (clases.js, valor), lo enfrenta o sale corriendo. El que te tiene a vos encima, sigue con vos
//   reparte   cuando son dos (la que manejás y la compañera), a quién encara cada perseguidor. A la compañera solo la ven peleando
// Un humano que pelea contra un infectado usa sus tácticas de siempre: h.ob es el infectado "disfrazado" de jugador
import * as T from 'three';
import { sujetar, soltar } from './sujeto.js';
import { cerca, contraLejos } from './tacticas.js';
import { angDiff, clamp, lerp, smooth } from './util.js';
import { fuera } from './limites.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + Math.random() * (b - a), _a = V(), _b = V(), _c = V(), _d = V(), _r = {};
export const infectado = (e) => !e.humano && e.tipo in { bendito: 1, purificador: 1 };
const calmo = (e) => e.est === 'cielo' || e.est === 'quieto', /* se cerró y está por estallar */ florece = (e) => e.on && e.est === 'muere' && !!e.flor, vivo = (e) => e.on && !['muere', 'despide', 'dolor'].includes(e.est);
// se ven uno al otro. ya, yb: a qué altura de cada uno
export const ven = (J, a, b, ya = 1.5, yb = 1.3) => { const x = b.x - a.x, z = b.z - a.z, y = b.y + yb - a.y - ya, l = Math.hypot(x, y, z); if (l < .8) return true; return !J.mundo.fis.rayo(_a.set(a.x, a.y + ya, a.z), _b.set(x / l, y / l, z / l), l - .4, 0, false, _r).hit; };
// ---------- el infectado, visto como si fuera el jugador ----------
export class Vista {
  constructor(e) { this.e = e; this.agacha = { x: 0 }; this.A = { largo: .7 }; this.combo = this.recarga = this.rota = this.nTiro = 0; this.apu = this.apF = this.cine = false; this.golpe_ = null; }
  get pos() { return this.e.pos; } get vel() { return this.e.vel; } get yaw() { return this.e.yaw; } get ve() { return Math.hypot(this.e.vel.x, this.e.vel.z); } get muerto() { return !this.e.on; }
  // lo que está por pegar, con los mismos datos que un golpe del jugador: así se cubren, desvían y esquivan igual
  get golpe() { const a = this.e.ata; if (!a || !a.A || !a.A.d || a.dio) return null; const g = a.gol || (a.gol = { i: 0, yaw: 0, t: 0, G: { t0: a.toca ? a.toca - .09 : a.A.t0 * a.A.dur, tipo: a.n, pesa: a.A.d >= 44, corre: a.A.hoja, rojo: !!a.rojo } }); g.t = a.real ?? a.t; g.yaw = this.e.yaw; return g; }
}
// ---------- a quién va cada infectado ----------
const libre = (e) => !e.ata && !e.cola && !e.stab && !e.sal && !e.tiene && !e.lat && !e.quebrado && ['caza', 'ciego', 'vuelve', 'cielo', 'quieto'].includes(e.est);
export function apunta(e, cu) { if ((e.ob || null) === cu) return; e.J.enem.suelta(e); e.ob = cu; e.prox = null; e.busco = 0; e.ruta = null; e.tR = 0; if (e.despierto) { e.ult.copy(e.jug.pos); e.tv = 0; e.tL = 0; } }
export function bando(J, e, dt) {
  if (!infectado(e) || !e.on) { return; } const E = J.enem, o = e.ob && e.ob.dueno; if (e.ob && (!o || !o.on)) { e.ob = null; e.tOb = 0; if (e.despierto) { e.ve = false; e.tv = 0; } } const A = J.ali && J.ali.on && !E.fantasma ? J.ali : null; if (!E.esc.L.length && !A) { if (e.ob) apunta(e, null); return; }
  if (calmo(e)) { altera(J, e, dt); return; } if (!e.despierto || e.fijo || !vivo(e)) return; if ((e.tOb = (e.tOb ?? 0) - dt) > 0 && !(e.ob === null && E.fantasma)) return; if (!libre(e)) { e.tOb = .15; return; }
  const L = [], j = J.jug, pu = e.tipo === 'purificador'; if (!j.muerto && !E.fantasma) { const d = Math.hypot(j.pos.x - e.pos.x, j.pos.z - e.pos.z); if (d < 16 && (d < 2 || ven(J, e.pos, j.pos))) L.push([null, d + .6]); }
  for (const h of E.esc.L) { if (!h.on) continue; const d = Math.hypot(h.pos.x - e.pos.x, h.pos.z - e.pos.z); if (d < 15 && (d < 2 || ven(J, e.pos, h.pos))) L.push([h.cu, d]); } if (A && !A.cu.cine) { const d = Math.hypot(A.pos.x - e.pos.x, A.pos.z - e.pos.z); if (d < 15 && (d < 2 || ven(J, e.pos, A.pos))) L.push([A.cu, d + 1.4]); }
  if (!L.length) { if (e.ob && (e.tSo = (e.tSo || 0) + .5) > 3) { e.tSo = 0; apunta(e, null); if (E.fantasma || j.muerto) { e.pon('vuelve' in e || e.vuelve_ ? 'vuelve' : e.est); if (pu) e.calmar(); } } e.tOb = .5; return; } e.tSo = 0;
  if (pu) { /* elige al azar, y con cualquiera */ const M = L.length > 1 && Math.random() < .6 ? L.filter((q) => q[0] !== (e.ob || null)) : L; apunta(e, M[(Math.random() * M.length) | 0][0]); e.tOb = rr(4, 9); return; }
  let b = null, m = 1e9; for (const [c, d] of L) { const s = d + (c === (e.ob || null) ? -1.8 : 0) + Math.random() * 1.6; if (s < m) { m = s; b = c; } } apunta(e, b); e.tOb = b && b.dueno.aliada ? rr(3, 5.5) : rr(1.4, 3.2);
}
// dormido, con un humano rondando: lo siente llegar
function altera(J, e, dt) {
  if (e.fijo) return; e.tAl = (e.tAl ?? Math.random() * .2) - dt; if (e.tAl <= 0) { e.tAl = .24; let b = null, m = 7.5; for (const h of J.enem.esc.L) { if (!h.on) continue; const d = Math.hypot(h.pos.x - e.pos.x, h.pos.z - e.pos.z); if (d < m && (d < 2.5 || ven(J, e.pos, h.pos))) { m = d; b = h; } } e.ob = b ? b.cu : null; e.cer = m; }
  if (!e.ob) return; const k = lerp(1.2, .20, smooth(1.5, 7.5, e.cer)) * dt * (e.ob.ve > 3 ? 1.6 : 1); if (e.enoja) e.enoja(k); else e.molesta(k);
}
// los humanos hacen ruido. p, r: dónde y hasta dónde se oye · cu: quién fue
export function bulla(E, p, r, cu) { for (const e of E.L) { if (!infectado(e) || !e.on || e.fijo) continue; const era = calmo(e), d = Math.hypot(p.x - e.pos.x, p.z - e.pos.z); if (d > r) continue; if (era && !e.ob) e.ob = cu; e.oir(p, r); if (!era && libre(e) && !e.ob && !e.ve && Math.random() < .6) { apunta(e, cu); e.tOb = rr(2, 4); } } }
// le pegaron: se da vuelta para el que fue
export function culpa(e, de) { if (!de || !infectado(e)) return; const cu = de.npc ? de : null; if ((e.ob || null) === cu) return; if (!e.despierto) { e.ob = cu; return; } if (!libre(e)) return; if (Math.random() < (e.tipo === 'purificador' ? .35 : cu ? .55 : .75)) { apunta(e, cu); e.tOb = rr(2.5, 5); } }
// ---------- el miedo ----------
const OCUPA = ['victima', 'remata', 'agarra', 'tirado', 'vencido', 'ardiendo', 'rendido', 'preso', 'aturdido', 'herido'];
export function miedo(h, dt) {
  if ((h.tMi = (h.tMi ?? Math.random() * .3) - dt) > 0 || OCUPA.includes(h.est) || h.cu.suj) return; h.tMi = .20 + Math.random() * .08; const J = h.J, E = J.enem, S = E.esc, cu = h.cu; let a = null, da = 18, c = null, dc = 13;
  for (const e of E.L) { if (!infectado(e) || !e.on) continue; const d = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z), z = calmo(e) || e.fijo; /* la flor: se terminó la pelea para todos */ if (florece(e) && d < 24 && !cu.golpe && !cu.trepa) { if (h.est !== 'huye' || h.infE !== e) { h.infE = e; h.ob = null; S.suelta(h); S.cob.dejar(h); cu.agacharse(false); h.pon('huye'); S.decir(h, 'huye', 2); } return; } if (z ? d >= dc : d >= da || !vivo(e)) continue; if (d > 2.5 && e.ob !== cu && !ven(J, h.pos, e.pos)) continue; if (z) { c = e; dc = d; } else { a = e; da = d; } }
  const conVos = h.despierto && h.veJ !== false && (h.dJ ?? h.d) < 5.4 && !J.jug.muerto && !E.fantasma, mia = a && a.ob === cu;
  if (a) {
    // vos estás más cerca que el otro: primero vos
    if (conVos && !(mia && da < 3.4)) { if (['nervios', 'huye', 'contra'].includes(h.est) && !cu.golpe && (h.dJ ?? h.d) < da + 1) termina(h, 'pelea'); return; }
    let q = h.dec; if (!q || q.e !== a || q.t < J.reloj) { const C = h.cl, v = clamp((C.valor ?? .4) + (S.L.some((m) => m !== h && m.cl.modo === 'jefe') ? .22 : 0) - (h.vida < h.vidaM * .4 ? .25 : 0) - (a.tipo === 'purificador' ? .10 : 0) + (S.L.some((m) => m !== h && m.est === 'contra' && m.ob && m.ob.e === a) ? .10 : 0), 0, 1); q = h.dec = { e: a, v: Math.random() < v, t: J.reloj + rr(6, 11) }; }
    if (da > (q.v ? 11 : 14) && !mia) { if (h.est === 'calma' || h.est === 'duda') { h.infE = a; h.pon('nervios'); } return; } const n = q.v ? 'contra' : 'huye'; if (h.est === n && h.infE === a || cu.golpe) return; h.infE = a; h.ob = q.v ? a.vista || (a.vista = new Vista(a)) : null; S.suelta(h); S.cob.dejar(h); cu.agacharse(false); h.pon(n); S.decir(h, n, h.yaS2 ? 0 : 2); h.yaS2 = true; return;
  }
  if (c && !(h.olv && h.olv.e === c && J.reloj < h.olv.t) && (['calma', 'duda', 'busca'].includes(h.est) || h.est === 'pelea' && dc < 6 && !conVos && !h.veJ)) { h.infE = c; h.pon('nervios'); S.decir(h, 'blanco', 1); }
}
// vuelve a lo que estaba haciendo
export function termina(h, a) { const S = h.J.enem.esc; h.ob = null; h.infE = null; h.cu.agacharse(false); h.pon(a || (h.despierto ? (S.tv < 3.4 ? 'pelea' : 'busca') : 'calma')); }
// hay uno dormido: no saca los ojos de encima y retrocede despacio. A alguno del grupo se le va a escapar un ruido
export function nervios(h, dt) {
  const J = h.J, S = J.enem.esc, cu = h.cu, q = h.tac, e = h.infE; q.t += dt; if (!e || !e.on || !calmo(e) && !e.fijo && !vivo(e)) { termina(h); return; } const dx = e.pos.x - h.pos.x, dz = e.pos.z - h.pos.z, d = Math.hypot(dx, dz) || 1; q.fin ??= rr(4.5, 9); cu.mirar(e.pos, 6, dt, 1.2); cu.J.fij.q = null; if (cu.A.fuego && d < 9) cu.E.apuntar = true;
  if (d < 9) { const s = q.s ??= Math.random() < .5 ? 1 : -1; cu.ir(-dx / d + dz / d * s * .35, -dz / d - dx / d * s * .35, d < 5 ? .85 : .5, d < 3); if (!J.enem.ruta.libre(h.pos.x - dx / d * .8, h.pos.z - dz / d * .8, .3)) q.s *= -1; } else if (d < 12 && Math.sin(q.t * 1.3 + h.n) > .3) cu.agacharse(true);
  if (calmo(e) && !e.fijo) { const u = e.susto || (e.susto = Math.random() < .85 ? { h, t: rr(1.6, 4.2) } : { h: null, t: 0 }); if (u.h && !u.h.on) u.h = h; if (u.h === h && (u.t -= dt) <= 0) { u.h = null; panico(h, e); return; } }
  if (q.t > q.fin) { h.olv = { e, t: J.reloj + rr(14, 24) }; if (d > 6) h.casa.copy(h.pos); termina(h); }
}
// se le escapa: un tiro, un grito. Ahora lo sabe todo el mundo
function panico(h, e) { const J = h.J, S = J.enem.esc, cu = h.cu; S.decir(h, 'panico', 3); J.esc.ruido(h.pos, 18); if (cu.A.fuego && cu.A.tipo !== 'arco' && cu.balas > 0 && cu.wAp.x > .6) cu.E.atacar = true; bulla(J.enem, h.pos, 20, cu); if (!e.despierto) { e.ob = cu; if (e.altera) e.altera(false); else e.despertar(false); } h.dec = null; h.tMi = .7; }
// corre para donde no esté
export function huye(h, dt) {
  const J = h.J, S = J.enem.esc, cu = h.cu, q = h.tac, e = h.infE, R = J.enem.ruta, fl = !!e && florece(e), tapa = (x, z) => !ven(J, _c.set(e.pos.x, e.suelo, e.pos.z), _d.set(x, J.mundo.alt(x, z), z), 1.7, .9); q.t += dt; if (!e || !fl && (!vivo(e) || !e.despierto)) { termina(h); return; } const dx = e.pos.x - h.pos.x, dz = e.pos.z - h.pos.z, d = Math.hypot(dx, dz) || 1, mia = e.ob === cu; if (cu.esq || cu.golpe || cu.trepa) return; /* ya está atrás de algo: se queda ahí hecho un bollo */ if (fl && d > 3 && (q.tT = (q.tT || 0) - dt) <= 0) { q.tT = .3; q.ta = tapa(h.pos.x, h.pos.z); } if (fl && q.ta) { cu.agacharse(true); cu.mirar(e.pos, 5, dt, .8); return; } if (fl) cu.agacharse(false);
  q.np = (q.np ?? 0) - dt; if (!q.p || q.np <= 0) { let b = null, m = -1e9; const j = J.jug.pos; for (let i = 0; i < 16; i++) { const a = rr(0, 6.283), r = rr(6, 15), x = h.pos.x + Math.sin(a) * r, z = h.pos.z + Math.cos(a) * r; if (fuera(J, x, z, 2.2) || !R.libre(x, z, .45)) continue; const de = Math.hypot(x - e.pos.x, z - e.pos.z), c = (Math.sin(a) * dx + Math.cos(a) * dz) / d, s = de - Math.max(0, c) * 7 - (Math.hypot(x - j.x, z - j.z) < 4 ? 3 : 0) + (fl && tapa(x, z) ? 13 : 0); if (s > m) { m = s; b = V(x, 0, z); } } q.p = b; q.np = rr(1.6, 2.8); }
  if (q.p) { const l = h.va(dt, q.p, 1, true, .8); if (!l || h.sinRuta) { h.sinRuta = false; q.p = null; } } else cu.ir(-dx / d, -dz / d, 1, true); /* mira para atrás cada tanto */ if (d < 9 && Math.sin(q.t * 2.1 + h.n) > .72) cu.mirar(e.pos, 7, dt, 1.2); else if (q.p) cu.mirar(q.p, 8, dt, 1.2);
  /* el pánico: se tropieza solo */ cu.rap = .95; if (mia && d < 7 && cu.ve > 4 && cu.suelo && (q.tro = (q.tro ?? rr(1.5, 4)) - dt) <= 0) { q.tro = rr(5, 9); if (Math.random() < .55) { h.cae(V(-dx / d, 0, -dz / d), 2.4, rr(.7, 1.3)); return; } }
  const g = e.ata && mia && !e.ata.dio && d < 2.8; if (g && !cu.cansado && (q.esq = (q.esq ?? 0) - dt) <= 0) { q.esq = .5; if (Math.random() < .6) { cu.ir(-dx / d, -dz / d, 1); cu.E.esquivar = true; } }
  // acorralado, pelea
  if (d < 1.9 && mia) { q.ac = (q.ac || 0) + dt; if (q.ac > .8) { h.dec = { e, v: true, t: J.reloj + rr(3, 5) }; h.ob = e.vista || (e.vista = new Vista(e)); h.pon('contra'); return; } } if (Math.random() < dt * .16) S.decir(h, 'huye', 0);
  if (d > 13 && !mia && !fl) { q.lejos = (q.lejos || 0) + dt; if (q.lejos > 2) { h.casa.copy(h.pos); termina(h); } } else q.lejos = 0; if (q.t > 12) { h.dec = null; q.t = 0; }
}
// le planta cara: las mismas tácticas que contra vos
export function contra(h, dt) {
  const J = h.J, e = h.infE, cu = h.cu, q = h.tac; if (!e || !h.ob || !vivo(e) || !e.despierto && !e.fijo) { termina(h); return; } q.t = (q.t || 0) + dt; if (q.gap > 0) q.gap -= dt; if (h.tNo > 0) { cu.mirar(e.pos, 9, dt, 1.1); return; } if (h.d > 15) { termina(h); return; }
  const S = J.enem.esc; if (e.aliada && e.madura && h.cl.modo !== 'jefe' && h.cl.modo !== 'lejos' && h.d < 3.6 && q.t > 1.5 && S.tAga <= 0 && !cu.golpe && !cu.esq && e.cu.suelo && Math.random() < dt * .9) { h.pon('agarra'); return; }
  (h.cl.modo === 'lejos' || h.cl.modo === 'jefe' && h.d > 4.5 ? contraLejos : cerca)(h, dt); if (Math.random() < dt * .10) S.decir(h, e.aliada ? 'ataca' : 'contra', 0);
}
// ---------- dos enfrente ----------
// se la agarra con la compañera
export function encara(h, A) { const S = h.J.enem.esc; h.infE = A; h.ob = A.cu; S.suelta(h); S.cob.dejar(h); h.pon('contra'); h.tEl = 5 + Math.random() * 5; }
// con vos a la vista, uno solo (dos si son muchos). Si a vos no te ven, van por ella; y si a vos te perdieron hace rato, a ella también
export function reparte(h, dt) {
  const J = h.J, A = J.ali, S = J.enem.esc, cu = h.cu; if (!A || (h.tEl = (h.tEl ?? Math.random()) - dt) > 0) { if (h.infE && h.infE.aliada && !h.infE.on && h.est === 'contra') termina(h); return; } h.tEl = .30 + Math.random() * .25; const con = h.infE === A && h.est === 'contra';
  if (con) { if (!A.on || S.tv > 6) termina(h, S.tv > 3.4 ? 'busca' : 'pelea'); else if (!cu.golpe && !cu.esq && S.tv < 1.5 && Math.random() < .5) termina(h, 'pelea'); return; }
  if (!A.on || A.cu.cine || !A.riesgo || h.est !== 'pelea' || !h.despierto || h.quieto || h.fijo || cu.golpe || cu.esq || cu.suj || cu.trepa || h.cl.laser || h.pedido || J.jug.cine) return; let n = 0; for (const m of S.L) if (m.infE === A) n++; const solo = S.tv > 1.4; if (n >= (solo ? 3 : S.L.length > 4 ? 2 : 1)) return;
  const da = Math.hypot(A.pos.x - h.pos.x, A.pos.z - h.pos.z); if (da > (solo ? 18 : 12) || da > 1.6 && !ven(J, h.pos, A.pos)) return; if (Math.random() < (solo ? .7 : da + 1 < h.dJ ? .30 : .08) * (S.L.length < 2 && !solo ? .5 : 1) * (A.madura && h.cl.modo !== 'lejos' ? 2.6 : 1)) encara(h, A);
}
// la compañera, contra los infectados, saca la mitad (con los humanos, lo de siempre). Lo que cuenta para sacarte de un agarre no cambia
export const rebaja = (g) => (g.de && g.de.ia && !g.re ? { ...g, d: g.d * .5, re: 2 } : g);
// le pegan al que tiene a alguien agarrado: cuando le entró bastante, lo suelta. No cuenta lo que haga el mismo que está agarrado
export function zafan(e, g, cu) { const v = e.humano ? e.ob || e.J.jug : e.jug; if (!e.tiene || !g.de || g.de === v || g.inf) return false; e.zaf = (e.zaf || 0) + g.d * (g.re || 1) / (g.de.debil || 1) * (g.tipo === 'golpe' ? 2 : 1); if (e.zaf < cu) return false; e.zaf = 0; return true; }
// lo tienen agarrado: patalea
export function preso(h, dt) { const cu = h.cu, s = cu.suj; void dt; if (!s) { h.tNo = .4; termina(h); return; } if (s.tipo === 'preso' && Math.random() < dt * 3.6) cu.E.atacar = true; }
export function aturdido(h) { const s = h.cu.suj; if (!s || s.tipo !== 'orejas') termina(h); }
// el grito de un infectado: a los humanos también les revienta los oídos
export function aturde(J, p, r) { for (const h of J.ali && J.ali.on ? [...J.enem.esc.L, J.ali] : J.enem.esc.L) { if (!h.on || OCUPA.includes(h.est) || h.cu.suj || h.cu.trepa || h.cl.modo === 'jefe') continue; const d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); if (d > r) continue; h.vida = Math.max(1, h.vida - 10); if (sujetar(h.cu, 'orejas', { con: true, dur: rr(1.7, 2.2) })) h.pon('aturdido'); } }
// a todos los humanos que estén adentro de un redondel. f(h, dx, dz, d)
export function losDe(J, x, z, r, f) { for (const h of J.ali && J.ali.on ? [...J.enem.esc.L, J.ali] : [...J.enem.esc.L]) { if (!h.on || h.est === 'victima') continue; const dx = h.pos.x - x, dz = h.pos.z - z, d = Math.hypot(dx, dz); if (d < r) f(h, dx, dz, d); } }
void angDiff; void soltar;
