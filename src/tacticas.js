// Cómo pelea cada uno. Las funciones reciben al enemigo (h) y aprietan los botones de su cuerpo (h.cu.E); las reglas son las del jugador:
// si se cubre se le gasta la guardia, si rueda dos veces seguidas se cansa, si dispara se queda sin balas y tiene que recargar
//   cerca     arma de golpe: mide la distancia, entra, encadena, amaga, sale. Lee lo que hacés
//   lejos     arma de fuego: de cobertura en cobertura. Si te le vas encima, saca lo que tenga para pelear de cerca
//   sombra    evita que lo veas y te busca la espalda
//   jefe      las dos cosas, y encima manda
// h.tac es la libreta de cada uno: se vacía cada vez que cambia de estado
import * as T from 'three';
import { B } from './esqueleto.js';
import { RESCATE, sujetar, soltar, derribar } from './sujeto.js';
import { K, giroMano } from './animacion.js';
import { angDiff, clamp, damp, lerp, sat, smooth } from './util.js';
import { fuera } from './limites.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + Math.random() * (b - a), ri = (r) => Math.round(rr(r[0] - .49, r[1] + .49)), _p = V(), _o = V(), _d = V(), _m = V(), _n = V(), _r = {}, _q = new T.Quaternion();
const alc = (A) => (A.vara ? .98 : A.clase === 'manos' ? .60 : .36 + (A.largo || .5) * .70);
/* contra quién pelea: vos, o un infectado que se hace pasar por vos (bandos.js) */ const yo = (h) => h.ob || h.J.jug, S_ = (h) => h.J.enem.esc;
// con qué pelea de cerca: lo suyo (las tres) o el arma de golpe que lleve
export const deGolpe = (cu) => (cu.inv.propia ? 'propia' : cu.inv.cuerpo ? 'cuerpo' : 'manos');
// ---------- sin pelea: ronda ----------
export function tranquilo(h, dt) {
  const q = h.tac, cu = h.cu, S = S_(h); q.t += dt; if (cu.ran === 'manos' && h.cl.ran && cu.inv[h.cl.ran] && !cu.mud) cu.elegir(h.cl.ran); if (h.ronda && !q.p && !(q.esp > 0)) { /* tiene su recorrido: va de un punto al que sigue */ const R = h.ronda; q.i = q.i == null ? 0 : (q.i + 1) % R.length; q.p = V(R[q.i][0], 0, R[q.i][1]); q.lim = 24; } else if (!q.p && !(q.esp > 0)) { for (let i = 0; i < 12; i++) { const a = rr(0, 6.28), r = rr(3, 8.5), x = h.casa.x + Math.sin(a) * r, z = h.casa.z + Math.cos(a) * r; if (!fuera(h.J, x, z, 2.5) && h.J.enem.ruta.libre(x, z, .45)) { q.p = V(x, 0, z); break; } } if (!q.p) q.esp = rr(1, 3); q.mira ??= h.casaY; q.lim = 14; }
  if (q.p) { const d = h.va(dt, q.p, .44, false, .6); q.lim -= dt; if (!d || h.sinRuta || q.lim < 0) { h.sinRuta = false; q.p = null; q.esp = rr(3, 8); q.mira = h.yaw + rr(-1, 1); } else cu.mirar(q.p, 2.2, dt, 1.2); } else { q.esp -= dt; cu.mirarA(q.mira + Math.sin(h.te * .4) * .7, 0, 1.6, dt); if (Math.random() < dt * .05) S.decir(h, 'charla', 0); }
}
// ---------- leer al jugador ----------
// te están pegando: decide una vez por golpe, con el tiempo de reacción de una persona. Devuelve true si eso manda
export function defender(h, dt) {
  const j = yo(h), cu = h.cu, q = h.tac, C = h.cl, g = j.golpe, d = h.d; /* ese golpe no es para ella */ if (h.aliada && !h.mia && !(q.cubre > 0)) { q.def = null; return false; } if (q.cubre > 0) { q.cubre -= dt; cu.E.apuntar = true; lado(h, q.s || 1, d < 1.5 ? -.9 : d > 2.6 ? .5 : -.1, .75); if (q.cubre <= 0 && cu.agu < 60) q.esp = Math.min(q.esp ?? 1, .3); return true; }
  if (g && g !== q.leo && !cu.golpe && d < 2.7 + (j.A.largo || 0) * .5 + (g.G.corre || g.G.vuela || g.G.aire ? 1.6 : 0) && Math.abs(angDiff(h.ay + Math.PI, g.yaw ?? j.yaw)) < .95) {
    q.leo = g; const k = g.G.id || g.i + (g.G.tipo || ''); h.rep = k === h.repK ? h.rep + 1 : Math.max(0, h.rep - 1); h.repK = k; const lee = Math.min(.40, h.rep * .10), p = Math.random(), de = (C.desvio + lee) * (h.nSeg >= 2 ? .6 : 1), gu = C.guardia * (g.G.pesa ? .6 : 1), es = C.esquiva * (g.G.pesa ? 1.5 : 1); q.tI = (g.G.t0 || .2) - g.t; q.tR = C.pide * rr(.6, 1.15) * (j.combo > 0 ? .5 : 1); q.def = p < de ? 'desvia' : p < de + gu && cu.agu > 26 ? 'cubre' : p < de + gu + es && !cu.cansado ? 'esquiva' : null; q.ro = !!g.G.rojo; /* en rojo no hay con qué pararlo: o sale de ahí a tiempo o le entra */ if (q.ro) { q.def = p < .45 + C.esquiva + C.desvio * .4 && !cu.cansado ? 'esquiva' : null; q.tR = Math.max(q.tR, q.tI - .08 - Math.random() * .06); }
  }
  if (!q.def) return false; q.tR -= dt; q.tI -= dt; if (q.tR > 0 || cu.golpe) return false; const def = q.def;
  if (def === 'esquiva') { q.def = null; cu.E.esquivar = true; if (q.ro || Math.random() < .55) { const s = Math.random() < .5 ? 1 : -1; cu.ir(Math.cos(h.ay) * s - Math.sin(h.ay) * .5, -Math.sin(h.ay) * s - Math.cos(h.ay) * .5, 1); } q.esp = rr(.15, .6); return true; }
  if (def === 'desvia') { if (q.tI < .12) cu.E.apuntar = true; if (q.tI < -.34) { q.def = null; if (h.ventaja > 0) q.esp = 0; } return q.tI < .2; }
  cu.E.apuntar = true; if (!j.golpe && q.tI < -.22 || q.tI < -1.1) { q.def = null; q.esp = Math.min(q.esp ?? .4, rr(.05, .45)); } return true;
}
// le están apuntando con un arma de fuego: no se queda quieto. Devuelve el corrimiento (-1 a 1) para zigzaguear
function mira(h, dt) {
  const j = yo(h), q = h.tac, c = j.npc ? j.cam : h.J.cam; if (!j.apu && !j.apF) { q.am = Math.max(0, (q.am || 0) - dt); return 0; } const x = h.pos.x - c.pos.x, y = h.pos.y + 1.1 - c.pos.y, z = h.pos.z - c.pos.z, l = Math.hypot(x, y, z), k = (x * c.dir.x + y * c.dir.y + z * c.dir.z) / l, en = k > Math.cos(Math.atan(1.0 / l) + .02); q.am = clamp((q.am || 0) + (en ? dt : -dt), 0, 1.5); q.zt = (q.zt || 0) - dt; if (q.zt <= 0) { q.zt = rr(.35, .8); q.zz = Math.random() < .5 ? 1 : -1; } if (q.am > .30 && !h.cu.cansado && !h.cu.esq && !h.cu.golpe && (q.tRu = (q.tRu ?? 0) - dt) <= 0 && Math.random() < h.cl.esquiva * dt * 7) { q.tRu = rr(1.8, 3.2); q.am = 0; h.cu.E.esquivar = true; const s = q.zz; h.cu.ir(Math.cos(h.ay) * s + Math.sin(h.ay) * .35, -Math.sin(h.ay) * s + Math.cos(h.ay) * .35, 1); } return en || j.nTiro !== q.nT ? (q.nT = j.nTiro, q.zz || 1) : 0;
}
const lado = (h, s, ade, m) => h.cu.ir(Math.cos(h.ay) * s + Math.sin(h.ay) * ade, -Math.sin(h.ay) * s + Math.cos(h.ay) * ade, m);
// ---------- arma de golpe ----------
function enGolpe(h, dt) {
  const cu = h.cu, q = h.tac, g = cu.golpe, G = g.G, C = h.cl, S = S_(h); if (q.gol !== g) { q.gol = g; q.prim = !q.seg; q.seg = true; q.quedan = Math.max(0, (q.quedan || 0) - 1); q.amago = !h.aliada && !q.finta && !G.vuela && !G.aire && !G.corre && Math.random() < (C.modo === 'jefe' ? .30 : .20) ? rr(.16, .36) : 0; q.ret = Math.random() < .2 ? rr(.08, .22) : 0; }
  // el primero se ve venir: carga despacio y suelta rápido. Los que siguen salen uno atrás del otro
  cu.ritmo = h.aliada ? 1 : (C.ritmo || 1) * (g.t < G.t0 * .80 ? (q.prim || G.pesa ? .74 : 1.08) : g.t < G.t1 + .04 ? 1.30 : 1.14);
  // hace como que pega y no pega: para que muevas el escudo antes de tiempo
  if (q.finta) { if (g.t > G.t0 * .62) { q.finta = false; q.seg = false; q.gol = null; cu.golpe = null; cu.an.elige = true; cu.an.cambio(.17); cu.ritmo = 1; q.ba = { n: Math.random() < .5 ? 'sale' : 'cambia', t: .20 }; q.esp = Math.random() < .55 ? rr(.12, .3) : rr(.4, .9); } cu.mirar(yo(h).pos, 12, dt, 1.1); return; }
  // amaga: deja el arma en alto un instante de más. El brillo avisa que todavía viene
  if (q.amago && g.t > G.t0 * .48 && g.t < G.t0 * .85 && !g.traba) { g.traba = { t: 0, d: q.amago, k: .05 }; q.amago = 0; S.brillo(h); } if (q.quedan > 0 && g.t > G.t2 + (q.ret || 0) - .02 && h.d < alc(cu.A) + 1.7) cu.E.atacar = true; cu.mirar(yo(h).pos, 12, dt, 1.1);
}
export function cerca(h, dt) {
  const cu = h.cu, j = yo(h), S = S_(h), q = h.tac, C = h.cl, A = cu.A, d = h.d, R = alc(A); cu.J.fij.q = h.blanco; cu.mirar(h.ve ? j.pos : h.ult, 13, dt, 1.12); if (q.esp == null) q.esp = rr(.05, .45); if (q.s == null || q.ts == null) { q.s = Math.random() < .5 ? 1 : -1; q.ts = rr(.8, 1.8); } q.esp -= dt; { const m = deGolpe(cu); if (cu.ran !== m && (cu.ran === 'manos' || h.aliada) && !cu.mud && !cu.golpe) cu.elegir(m); } if (cu.ran === 'manos' && h.armaSuelta && h.suelta && !h.suelta.userData.v && levantar(h, dt)) return;
  cu.rap = C.rap || 1; if (cu.golpe) { enGolpe(h, dt); return; } cu.ritmo = 1; if (cu.esq || cu.trepa) { if (cu.trepa) return; if (cu.esq && cu.esq.rod && q.tras && cu.esq.t > cu.esq.R.sale - .05 && d < 2.6) { q.tras = false; cu.E.atacar = true; q.quedan = 1; } return; }
  // terminó de pegar: sale para atrás, se cubre o se queda dando vueltas, y le deja el lugar a otro
  if (q.gol) { q.gol = null; q.seg = false; q.entra = null; q.esp = rr(C.pausa[0], C.pausa[1]) * (S.furia > 0 ? .6 : 1) * (h.toco === 1 && Math.random() < .5 ? .5 : 1); q.ba = { n: 'sale', t: rr(.14, .28) }; S.suelta(h); const r = Math.random(); if (r < C.esquiva * .8 && !cu.cansado && d < 2) { cu.E.esquivar = true; return; } if (r < C.esquiva + C.guardia * .7) q.cubre = rr(.4, .9); }
  if (defender(h, dt)) return; const zz = mira(h, dt); if (cu.E.esquivar) return; q.ts -= dt; if (q.ts <= 0) { q.ts = rr(.7, 2.0); if (Math.random() < .6) q.s *= -1; }
  // el otro está ocupado (recarga, se cura, está en el piso): es el momento
  if (j.recarga > 0 || j.rota > 0 || h.ventaja > 0) q.esp = Math.min(q.esp, .05); const ped = h.pedido;
  if (!h.ob && !S.turno(h) && !ped) { rondar(h, dt, zz); return; } if (j.cine) { lado(h, q.s, d < 3 ? -.8 : .2, .6); return; }
  if (!q.entra || ped) { const r = Math.random(), co = A.esp && A.esp.corre, ai = A.esp && A.esp.aire; q.entra = ped === 'corre' && co ? 'corre' : ped === 'salto' && ai ? 'salto' : ped === 'cadena' ? 'camina' : d > 3 && co && r < .40 ? 'corre' : d > 2.6 && ai && r < (C.modo === 'jefe' ? .62 : .52) ? 'salto' : d > 2.4 && r < .62 && A.esp && A.esp.rueda ? 'rueda' : 'camina'; if (ped) { q.esp = 0; h.pedido = null; q.quiere = true; } }
  if (!h.ve && d > 2.5) { h.va(dt, h.ult, 1, d > 4, .7); return; } const dy = Math.abs(j.pos.y - h.pos.y);
  if (d > 6.2 || dy > 1.0 && d > 1.4) { h.va(dt, j.pos, 1, true, .8); if (zz && !h.salta) lado(h, zz * .7, 1, 1), cu.E.correr = true; return; }
  if (q.esp > 0) {
    // mide: da vueltas a una distancia en la que casi llega, y cada tanto hace un paso como si entrara
    const ob = R + 1.10; if (d > ob + 1.2) { if (h.va(dt, j.pos, .95, d > 4.4, .8) && zz) lado(h, zz, .8, 1); } else { baila(h, dt, ob, true); if (d < R + .5 && Math.random() < dt * C.guardia * 2) q.cubre = rr(.25, .6); } return;
  }
  // entra
  if (q.entra === 'corre') { if (d > R + 1.9 || !(cu.corre && cu.ve > 4)) { if (d < R + .5) { q.entra = 'camina'; return; } h.va(dt, j.pos, 1, true, .4); if (d < R + 1.9 && !(cu.ve > 4)) q.co = (q.co || 0) + dt; if (q.co > .7) { q.co = 0; q.entra = 'camina'; } } else { cu.ir(Math.sin(h.ay), Math.cos(h.ay), 1, true); cu.E.atacar = true; q.quedan = Math.random() < .5 ? 2 : 1; S.brillo(h); } return; }
  if (q.entra === 'salto') { if (!cu.suelo) { if (cu.aire > .06) { cu.E.atacar = true; q.quedan = 1; } return; } if (d > 3.5) { h.va(dt, j.pos, 1, true, .4); return; } if (d < 1.9 || cu.parkour) { q.entra = 'camina'; return; } cu.ir(Math.sin(h.ay), Math.cos(h.ay), 1, true); cu.E.saltar = true; S.brillo(h); return; }
  if (q.entra === 'rueda' && !cu.cansado) { if (d > 3.4) { h.va(dt, j.pos, 1, true, .4); return; } q.entra = 'camina'; if (d > 1.7) { cu.ir(Math.sin(h.ay), Math.cos(h.ay), 1); cu.E.esquivar = true; q.tras = true; return; } }
  if (d < R + .62) { cu.E.atacar = true; q.quedan = ri(C.cadena) + (S.furia > 0 ? 1 : 0); if (h.ventaja > 0) { q.quedan = 2; h.ventaja = 0; } S.gritar(h, 'ataca', .22); return; } h.va(dt, j.pos, 1, d > 3.4, .4); if (d < 3.4 && Math.random() < dt * C.guardia * 1.4) q.cubre = .35;
}
// el juego de pies. Nunca se queda clavado: da vueltas, pica para adelante y sale, cambia de lado de un salto corto y, si está a tiro, amaga
function baila(h, dt, ob, cerca_) {
  const cu = h.cu, q = h.tac, C = h.cl, d = h.d, vi = C.viva ?? 1; let B = q.ba || (q.ba = { n: 'lado', t: 0 }); if ((B.t -= dt) <= 0) {
    const r = Math.random(); if (B.n === 'pica') B = Math.random() < .28 && cerca_ ? (q.esp = Math.min(q.esp, .02), { n: 'lado', t: .1 }) : { n: 'sale', t: rr(.16, .26) }; else if (cerca_ && r < .13 * vi && d < ob + .5 && cu.A.clase === 'cuerpo' && !cu.mud) { q.finta = true; cu.E.atacar = true; B = { n: 'pica', t: .3 }; } else if (r < .42 * vi) B = { n: 'pica', t: rr(.13, .24) }; else if (r < .68 * vi) { q.s *= -1; B = { n: 'cambia', t: rr(.14, .24) }; } else { if (Math.random() < .3) q.s *= -1; B = { n: 'lado', t: rr(.25, .75) }; } q.ba = B; }
  const e = clamp((d - ob) * 1.8, -1, 1), k = C.rap || 1; if (B.n === 'pica') { cu.rap = k * 1.45; lado(h, q.s * .35, d < ob - .9 ? 0 : 1, 1); } else if (B.n === 'sale') { cu.rap = k * 1.40; lado(h, q.s * .55, -1, 1); } else if (B.n === 'cambia') { cu.rap = k * 1.50; lado(h, q.s, e * .5, 1); } else lado(h, q.s, e, .92);
}
// sin turno: se abre para rodearte. Cada uno busca su costado
function rondar(h, dt, zz) {
  const j = yo(h), cu = h.cu, q = h.tac, S = S_(h), a = S.puesto(h), r = h.cl.modo === 'jefe' ? 4.2 : 3.3; _p.set(j.pos.x + Math.sin(a) * r, j.pos.y, j.pos.z + Math.cos(a) * r); const e = Math.hypot(_p.x - h.pos.x, _p.z - h.pos.z); if (h.d > 7) { h.va(dt, j.pos, 1, true, 2); if (zz) lado(h, zz * .7, 1, 1), cu.E.correr = true; return; } if (h.d < 2.5) { lado(h, q.s * .5, -1, .9); if (Math.random() < dt * .8) q.cubre = .5; return; }
  if (e > .9) { const s = Math.sign(angDiff(a, Math.atan2(h.pos.x - j.pos.x, h.pos.z - j.pos.z))) || 1; /* por el costado, sin cruzarle por adelante */ const c = Math.cos(h.ay), n = Math.sin(h.ay); cu.ir(-s * c + n * clamp((h.d - r) * .7, -1, 1), s * n + c * clamp((h.d - r) * .7, -1, 1), .85); if (!h.J.enem.ruta.libre(h.pos.x + cu.vel.x * .5, h.pos.z + cu.vel.z * .5, .3)) h.va(dt, _p, .9, false, .6); } else baila(h, dt, r, false); if (Math.random() < dt * .10) S.gritar(h, 'provoca', 1);
}
// se le cayó el arma: si está cerca y puede, la levanta
function levantar(h, dt) { const m = h.suelta, cu = h.cu, q = h.tac, e = Math.hypot(m.position.x - h.pos.x, m.position.z - h.pos.z); if (e > 5 || h.d < 1.6 && e > 1) return false; if (e > .75) { h.va(dt, m.position, 1, true, .6); return true; } cu.agacharse(true); q.lev = (q.lev || 0) + dt; if (q.lev > .42) { q.lev = 0; const { id, r } = h.armaSuelta; m.parent && m.parent.remove(m); h.suelta = h.armaSuelta = null; cu.inv[r] = id; cu.ran = r; cu.equipar(id); cu.agacharse(false); } return true; }
// ---------- arma de fuego ----------
// apunta con el pulso de una persona: la mira persigue al blanco, se le mueve, y se afirma con el tiempo. Devuelve si puede tirar
function apuntar(h, dt, o = {}) {
  const j = yo(h), cu = h.cu, q = h.tac, C = h.cl, A = cu.A, S = S_(h), d = h.d, t = h.J.reloj, ve = h.ve; q.apu = clamp((q.apu || 0) + (ve ? dt / (o.t || C.laser || .75) : -dt * .8), 0, 1); const T_ = ve ? j.pos : S.ult, ag = ve ? j.agacha.x : .3; const v = A.flecha ? Math.min(.9, d / lerp(A.vel[0], A.vel[1], Math.max(.6, cu.tensa))) * .9 : C.laser ? .02 : .05; _o.set(T_.x + (ve ? j.vel.x * v : 0), T_.y + lerp(1.12, .72, ag), T_.z + (ve ? j.vel.z * v : 0));
  const e = C.pulso * d / 10 * lerp(1.9, .62, q.apu) * (1 + Math.min(1.4, j.ve * .20)) * (o.e || 1) * (q.pri ? 1.9 : 1) * (ve ? 1 : 1.8) * (cu.ve > 1 ? 1.5 : 1), w = h.n * 7.3, x = Math.sin(t * 1.9 + w) * .6 + Math.sin(t * 3.7 + w * 2) * .4, y = Math.sin(t * 2.3 + w * 3) * .5 + Math.sin(t * 4.1 + w) * .3; const av = q.pri && h.J.reloj - h.leDio > 6 ? (h.n % 2 ? 1 : -1) * (.62 + .03 * d) : 0; cu.cam.lej = d; _o.x += Math.cos(h.ay) * (x * e + av); _o.z -= Math.sin(h.ay) * (x * e + av); _o.y += y * e * .55;
  if (!(o.clava && q.apu > .80)) cu.mirar(_o, lerp(5, 9.5, q.apu) * (o.k || 1), dt); cu.E.apuntar = true; return cu.wAp.x > .86 && cu.recarga <= 0 && !(q.gap > 0);
}
// nadie de los suyos en el medio, y el caño no está contra una pared
function limpio(h) { const c = h.cu.cam, L = h.aliada ? [h.J.jug] : S_(h).L; for (const m of L) { if (m === h) continue; const x = m.pos.x - h.pos.x, z = m.pos.z - h.pos.z, k = x * c.dir.x + z * c.dir.z; if (k > .3 && k < h.d + 1 && Math.abs(x * c.dir.z - z * c.dir.x) < .55) return false; } h.cu.boca(_m); /* la bala va del caño al punto que mira, no paralela a los ojos */ _d.copy(c.pos).addScaledVector(c.dir, h.d).sub(_m); const l = _d.length() || 1; const r = h.J.mundo.fis.rayo(_m, _d.multiplyScalar(1 / l), Math.min(l, 6), 0, true, _r); return !(r.hit && r.t < l - .7); }
export function tirar(h, dt) {
  const cu = h.cu, q = h.tac, C = h.cl, A = cu.A, S = S_(h); if (A.tipo === 'arco') { const l = apuntar(h, dt, { t: 1.0 }); if (cu.balas > 0 && cu.recarga <= 0) { cu.E.atacarM = true; const li = cu.tensa >= .96 && q.apu > .75 && l && h.ve ? limpio(h) : null; if (li === false) q.tap = (q.tap || 0) + dt; if (li) { q.tap = 0; cu.E.atacarM = false; q.gap = rr(...C.gap); q.pri = false; return true; } } return false; }
  const la = C.laser && A.id === 'rifle', l = apuntar(h, dt, { clava: la }); if (la && cu.wAp.x > .7 && cu.recarga <= 0) S.laser(h, q.apu); const um = la ? .995 : A.perd > 1 ? .8 : q.pri ? .9 : .55; if (A.perd > 1 && l && q.apu > .4 && !q.avi) { q.avi = true; h.J.son.sonar('corredera', .7, .8, h.pos, .15); S.brillo(h); }
  const li = l && q.apu >= um && cu.balas > 0 && (h.ve || q.supri && S.tv < 3) ? limpio(h) : null; q.tap = li === false ? (q.tap || 0) + dt : li ? 0 : q.tap || 0; if (li) { cu.E.atacar = true; q.gap = rr(...C.gap); q.pri = false; q.avi = false; if (la) q.apu = 0; return true; } if (cu.balas <= 0 && cu.recarga <= 0) cu.E.recargar = true; return false;
}
const pistola = (h) => ['larga0', 'corta0'].includes(h.cl.ran) && h.cu.inv[h.cl.ran] ? h.cl.ran : h.cu.inv.corta0 ? 'corta0' : h.cu.inv.larga0 ? 'larga0' : null;
export function lejos(h, dt) {
  const cu = h.cu, j = yo(h), S = S_(h), q = h.tac, C = h.cl, d = h.d, L = C.lejos, r = pistola(h); if (!r || !L) { cerca(h, dt); return; }
  // de cerca pelea con lo que tenga (la escopeta, si está cargada, prefiere tirar)
  if (q.mano > 0) { q.mano -= dt; const c = deGolpe(cu); if (cu.ran !== c && !cu.mud && !cu.golpe) cu.elegir(c); if (d > 4.6 && !cu.golpe) q.mano = Math.min(q.mano, .5); if (q.mano <= 0 && cu.golpe) q.mano = .3; cerca(h, dt); if (q.mano <= 0) { S.suelta(h); q.f = null; } return; }
  if (h.ve && d < (cu.A.perd > 1 && cu.balas > 0 ? 1.25 : 2.3) && !cu.trepa && !cu.golpe && !cu.esq) { q.mano = rr(3.5, 6); q.def = null; S.cob.dejar(h); return; } if (cu.ran !== r && !cu.mud) cu.elegir(r); if (cu.golpe || cu.esq || cu.trepa) return; if (h.pedido) { h.pedido = null; q.f = 'abierto'; q.t2 = 3; q.n = 3; S.fuego.length = 0; S.pideFuego(h); }
  const zz = mira(h, dt); if (cu.E.esquivar) return;
  if (!q.f) { const no = q.c && q.c.q, ob = { min: L[0], ideal: L[1] * (S.asedio > 0 ? .8 : 1), max: L[2], lado: S.flanco(h), no }, c = S.cob.buscar(h, S.ult, ob) || S.cob.buscar(h, S.ult, { ...ob, min: L[0] * .55, max: L[2] + 8, lado: null }); if (c) { S.cob.tomar(h, c.q); q.c = c; q.f = 'va'; q.lim = 9; q.usos = 0; q.pt = V(c.q.x, c.q.y, c.q.z); } else { q.f = 'abierto'; q.t2 = rr(2.5, 4.5); } q.n = ri(C.rafaga); q.pri = !q.ya; q.ya = true; }
  if (q.f === 'va') {
    q.lim -= dt; cu.J.fij.q = null; const e = Math.hypot(q.pt.x - h.pos.x, q.pt.z - h.pos.z); // corriendo derecho o, si lo cubre otro, tirando mientras camina
    if (h.ve && !C.laser && d < 14 && e > 2.5 && (q.anda ??= Math.random() < .35)) { if (S.pideFuego(h) && q.n > 0) { if (tirar(h, dt)) q.n--; } else apuntar(h, dt); if (!h.va(dt, q.pt, 1, true, .4)) q.f = 'tapa'; } else { h.va(dt, q.pt, 1, true, .4) || (q.f = 'tapa'); cu.mirar(e > 1.6 ? q.pt : S.ult, 9, dt, 1.2); if (zz && !h.salta && e > 2) { cu.E.mx += zz * .35; } }
    if (q.f === 'tapa') { q.t2 = rr(.15, .7); S.sueltaFuego(h); q.anda = null; } else if (q.lim < 0) { q.f = null; S.cob.dejar(h); q.anda = null; } return;
  }
  if (q.f === 'tapa') {
    // tapado: espera su turno, recarga, y se fija si lo siguen tapando
    const k = q.c.q; cu.agacharse(true); cu.J.fij.q = null; cu.mirar(S.ult, 7, dt, 1.1); const e = Math.hypot(k.x - h.pos.x, k.z - h.pos.z); if (e > .22) cu.ir(k.x - h.pos.x, k.z - h.pos.z, Math.min(1, e * 2)); q.t2 -= dt; q.apu = 0; if (cu.balas < cu.A.cargador * .45 && cu.recarga <= 0) { cu.E.recargar = true; S.gritar(h, 'recarga', .8); }
    if ((q.rev = (q.rev ?? .4) - dt) < 0) { q.rev = .35; const p = h.ve ? j.pos : S.ult; if (!S.cob.tapa(k, p)) { q.mal = (q.mal || 0) + 1; if (q.mal > 1 && d > 3) { q.mal = 0; if (h.ve && Math.random() < .5) { q.f = 'abierto'; q.t2 = 1.6; q.n = 2; } else { q.f = null; q.usos = 1; } S.cob.dejar(h); return; } } else q.mal = 0; q.c.a = S.cob.asoma(k, p); }
    if (q.t2 <= 0 && cu.recarga <= 0) { if (!q.c.a) { if (q.t2 < -1.6) { q.f = null; q.usos = 1; S.cob.dejar(h); S.gritar(h, 'mueve', .6); } return; } if (S.pideFuego(h)) { q.f = 'asoma'; q.t2 = 4.2 + (C.laser || 0) * 1.5; q.n = ri(C.rafaga); q.apu = 0; q.avi = false; q.cie = 0; q.supri = Math.random() < .5; } } return;
  }
  if (q.f === 'asoma') {
    const a = q.c.a, k = q.c.q; q.t2 -= dt; if (a) { if (a.pie) { cu.agacharse(false); } else { cu.agacharse(false); const x = a.x - h.pos.x, z = a.z - h.pos.z, e = Math.hypot(x, z); if (e > .16) cu.ir(x, z, Math.min(1, e * 2.5)); } } if (tirar(h, dt)) q.n--; if (!h.ve) q.cie += dt; else q.cie = 0; const susto = q.am > .55 && Math.random() < dt * 2.2 || h.tSeg < .15; void k;
    if (q.tap > .4) { /* algo le tapa el caño: desde acá no sirve */ q.tap = 0; S.sueltaFuego(h); q.usos = 1; q.f = null; S.cob.dejar(h); return; }
    if (q.n <= 0 && !(q.gap >= .9) || q.t2 < 0 || susto || q.cie > (q.supri ? 2.4 : 1.1)) { S.sueltaFuego(h); q.usos = (q.usos || 0) + 1; if (q.cie > 1 && Math.random() < .7 || q.usos >= 3 || q.usos === 2 && Math.random() < .5 || susto && Math.random() < .35) { q.f = null; S.cob.dejar(h); S.gritar(h, 'mueve', .5); } else { q.f = 'tapa'; q.t2 = rr(...C.descanso) * (susto ? 1.4 : 1); } } return;
  }
  // a cielo abierto: camina de costado y tira
  q.t2 -= dt; if (C.laser && q.t2 < 0 && q.apu > .4 && q.t2 > -1.5) q.t2 += dt; cu.agacharse(false); q.ts = (q.ts ?? 0) - dt; if (q.ts <= 0) { q.ts = rr(.7, 1.6); q.s = Math.random() < .5 ? 1 : -1; } if (h.ve && S.pideFuego(h)) { if (q.n > 0) { if (tirar(h, dt)) q.n--; } else { apuntar(h, dt); if ((q.re = (q.re ?? rr(...C.descanso)) - dt) < 0) { q.re = null; q.n = ri(C.rafaga); S.sueltaFuego(h); } } } else apuntar(h, dt); if (q.tap > 1) q.tap = 0; if (!(C.laser && q.apu > .15 && !(q.tap > .2))) lado(h, zz || q.s, d < L[0] ? -1 : d > L[1] ? .7 : 0, 1); if (!h.ve && S.tv > 1) h.va(dt, S.ult, 1, false, 1.5); if (q.t2 < 0) { q.f = null; q.usos = 1; S.sueltaFuego(h); }
}
// contra un infectado, con arma de fuego: ni coberturas ni turnos. Distancia, y al cuerpo
export function contraLejos(h, dt) {
  const cu = h.cu, j = yo(h), q = h.tac, d = h.d, r = pistola(h); if (!r) { cerca(h, dt); return; } if (q.mano > 0) { q.mano -= dt; const c = deGolpe(cu); if (cu.ran !== c && !cu.mud && !cu.golpe) cu.elegir(c); cerca(h, dt); return; }
  if (d < (cu.A.perd > 1 && cu.balas > 0 ? 1.2 : 2.0) && !cu.golpe && !cu.esq && !cu.trepa) { q.mano = rr(2, 3.5); q.def = null; return; } if (cu.ran !== r && !cu.mud) cu.elegir(r); if (cu.golpe || cu.esq || cu.trepa) return; cu.agacharse(false); cu.J.fij.q = null; q.ts = (q.ts ?? 0) - dt; if (q.ts <= 0) { q.ts = rr(.8, 1.8); q.s = Math.random() < .5 ? 1 : -1; }
  const g = j.golpe; if (g && g !== q.leo && d < 3.2) { q.leo = g; if (!cu.cansado && Math.random() < h.cl.esquiva + .3) { lado(h, q.s, -.8, 1); cu.E.esquivar = true; return; } } if (cu.recarga > 0) cu.mirar(j.pos, 8, dt, 1.2); else tirar(h, dt); if (!(h.cl.laser && q.apu > .3)) lado(h, q.s, d < 5.5 ? -1 : d > 11 ? .7 : 0, d < 5.5 ? 1 : .8);
}
// ---------- el que no se ve ----------
export function sombra(h, dt) {
  const cu = h.cu, j = yo(h), S = S_(h), q = h.tac, d = h.d, J = h.J, c = J.cam, x = h.pos.x - c.pos.x, z = h.pos.z - c.pos.z, l = Math.hypot(x, z) || 1, fr = (x * Math.sin(c.yaw) + z * Math.cos(c.yaw)) / l; if ((q.tv = (q.tv ?? 0) - dt) <= 0) { q.tv = .12; q.visto = fr > .72 && S.cob.ve(c.pos.x, c.pos.y, c.pos.z, h.pos.x, h.pos.y + (cu.agacha.x > .5 ? .75 : 1.1), h.pos.z, .2) && !(cu.agacha.x > .5 && d > 7 && Math.random() < .3); } const atras = Math.abs(angDiff(Math.atan2(h.pos.x - j.pos.x, h.pos.z - j.pos.z), j.yaw)); q.mos = q.visto ? (q.mos || 0) + dt : Math.max(0, (q.mos || 0) - dt * 2);
  if (cu.golpe) { cu.J.fij.q = h.blanco; enGolpe(h, dt); return; } if (cu.esq || cu.trepa) return; if (h.pedido) { h.pedido = null; q.f = 'acecha'; q.ya = true; }
  if (q.f === 'pelea') { q.t3 -= dt; cerca(h, dt); if (q.t3 < 0 && !cu.golpe || h.tSeg < .1 && Math.random() < .5) { q.f = 'huye'; q.p = null; q.def = null; q.cubre = 0; q.ya = false; q.int = 0; S.suelta(h); } return; }
  // descubierto de cerca: pelea un poco y vuelve a perderse
  if (q.f !== 'huye' && d < 3.4 && q.mos > .28 && atras < 1.9) { q.f = 'pelea'; q.t3 = rr(3.5, 6); q.esp = 0; cu.agacharse(false); return; }
  if (!q.f || q.f === 'acecha' && q.mos > .7 && d > 3.6 && !q.ya) { /* si ya lo pescaron dos veces, deja de esconderse y se viene */ q.int = (q.int || 0) + 1; if (q.int > 2 || !q.f && d < 5) { q.int = 0; q.ya = true; q.f = d < 7 && Math.random() < .6 ? 'pelea' : 'acecha'; q.t3 = rr(4, 6); q.esp = 0; } else { q.f = 'huye'; q.p = null; } }
  if (q.f === 'huye') {
    if (!q.p) { const k = S.cob.buscar(h, j.pos, { min: 5.5, ideal: 9, max: 17, ciega: true, otra: true, lado: j.yaw + Math.PI }); if (k) { S.cob.tomar(h, k.q); q.p = V(k.q.x, 0, k.q.z); q.lim = 6; } else { q.f = 'acecha'; q.ya = true; return; } } cu.agacharse(false); q.lim -= dt; const e = h.va(dt, q.p, 1, true, .4); cu.mirar(q.p, 9, dt, 1.2); if (!e || q.lim < 0) { q.f = 'espera'; q.mos = 0; q.t2 = rr(.7, 2.2); } return;
  }
  if (q.f === 'espera') { cu.agacharse(true); cu.mirar(j.pos, 6, dt, 1); q.t2 -= dt; if (q.t2 < 0 || q.mos > .9) { q.f = q.mos > .9 ? 'huye' : 'acecha'; q.p = null; S.cob.dejar(h); } return; }
  // va agachado hacia tu espalda, por afuera de lo que ves
  const y = j.yaw + Math.PI, al = angDiff(Math.atan2(h.pos.x - j.pos.x, h.pos.z - j.pos.z), y); let a = y; if (Math.abs(al) > .7) a = Math.atan2(h.pos.x - j.pos.x, h.pos.z - j.pos.z) - Math.sign(al) * .75; const r = Math.abs(al) > .7 ? Math.max(4.6, d - 1.2) : Math.max(.55, d - 1.6); _p.set(j.pos.x + Math.sin(a) * r, j.pos.y, j.pos.z + Math.cos(a) * r); if (!J.enem.ruta.libre(_p.x, _p.z, .3)) _p.copy(j.pos); const ap = d < 6.5; cu.agacharse(ap); cu.J.fij.q = null; h.va(dt, _p, ap && d < 3 && j.ve < 2 ? .85 : 1, true, .3); cu.mirar(j.pos, 8, dt, 1.1);
  if (d < 1.55 && atras > 1.75 && !j.cine && !j.esq && j.suelo && !j.trepa && S.tAga <= 0) { h.pon('agarra'); return; } if (d < 1.7 && atras <= 1.75) { q.f = 'pelea'; q.t3 = rr(2.5, 4); q.esp = 0; cu.agacharse(false); }
}
// ---------- te agarra por atrás ----------
// medio segundo de aviso (se lo oye tomar aire); si en ese rato rodás o te das vuelta, no te agarra. Si te agarra, te soltás tocando atacar
export function agarra(h, dt) {
  const cu = h.cu, j = yo(h), J = h.J, S = S_(h), q = h.tac, t = h.te, /* a la compañera: de donde sea, y dura más, para que haya tiempo de ayudarla */ A = j.npc ? j.dueno : null; cu.agacharse(false); cu.pelea = Math.max(cu.pelea, 1); if (!h.tiene) {
    if (!q.avi) { q.avi = true; S.tAga = 9; J.son.voz('hombreI', h.pos, 1.1, h.voz); J.son.sonar('ropa', 1.3, 1.1, h.pos, .1); S.brillo(h); if (!A) J.ui.rumbo(h.pos, .9, true); } const at = Math.abs(angDiff(Math.atan2(h.pos.x - j.pos.x, h.pos.z - j.pos.z), j.yaw)); cu.mirar(j.pos, 16, dt, 1.2); if (h.d > .75) cu.ir(j.pos.x - h.pos.x, j.pos.z - h.pos.z, 1, h.d > 1.2); cu.poseExtra = (P) => brazos(h, P, smooth(.12, .42, h.te), null);
    if (t < .46 || A && h.d > 1.2 && t < 1.25 && !j.cine) return; if (h.d > 1.35 || !A && at < 1.5 || A && j.cine || j.invulnerable || j.esq || j.cine || !j.suelo || j.muerto || j.tInv > 0) { cu.poseExtra = null; h.pon('pelea'); h.tac.f = 'pelea'; h.tac.t3 = 3; h.tac.esp = .4; h.tNo = .5; cu.lento = 1; return; }
    const y = A ? Math.atan2(j.pos.x - h.pos.x, j.pos.z - h.pos.z) : j.yaw; h.zaf = 0; h.tiene = sujetar(j, 'preso', { de: h, est: 'agarra', p: V(j.pos.x, j.pos.y, j.pos.z), yaw: y, pose: poseCuello, k: .12 }); if (!h.tiene) { cu.poseExtra = null; h.pon('pelea'); return; } J.son.sonar('cuerpo', .9, 1, j.pos, .1); q.t0 = t; q.y = y; q.la = J.op.hombro === 'izq' ? -1 : 1; if (A) { A.agarrado(); return; } J.cam.golpe(.4); S.decir(h, 'agarra', 2);
    J.cam.plano((o) => { const s = Math.sin(y), c = Math.cos(y), k = smooth(0, .5, h.te - q.t0); o.p.set(j.pos.x + s * 1.35 - c * q.la * lerp(1.5, 1.3, k), j.pos.y + 1.52, j.pos.z + c * 1.35 + s * q.la * lerp(1.5, 1.3, k)); o.m.set(j.pos.x - s * .15, j.pos.y + 1.28, j.pos.z - c * .15); o.f = lerp(54, 46, k); o.t = .25; }, 7, 3.5); return;
  }
  const v = h.tiene, u = (t - q.t0) / (A ? RESCATE : 2.7), s = Math.sin(q.y), c = Math.cos(q.y); cu.yaw += angDiff(q.y, cu.yaw) * (1 - Math.exp(-dt * 20)); cu.cam.yaw = cu.yaw; { const X = j.pos.x - s * .40 + c * .03, Z = j.pos.z - c * .40 - s * .03, k = 1 - Math.exp(-dt * 18); h.pos.x += (X - h.pos.x) * k; h.pos.z += (Z - h.pos.z) * k; cu.vel.x = cu.vel.z = 0; } if (!A) { J.ui.zafar(v.k); j.gasta(dt * 3, 1); } if (!A && (q.la2 = (q.la2 || 0) - dt) < 0) { q.la2 = lerp(.9, .4, u); J.son.sonar('latido', .8 + .5 * u, 1, null, .05); }
  if (j.suj !== v) { fin(h); h.pon('pelea'); return; } if (v.libre) { fin(h); soltar(j, 1.0); if (!A) { J.cam.corta(3); J.cam.golpe(.4); } J.son.sonar('golpeB', .9, .9, h.pos, .1); h.sacudon = 1; cu.sacude(0, -1, 5, 'cabeza', .8); h.vencer(1.9, _d.set(-s, 0, -c)); return; }
  if (u >= 1 && A) { /* nadie la ayudó */ fin(h); j.suj = null; if (j.colgada) j.descolgar(); J.son.sonar('corte', .8, .9, h.pos, .1); A.recibeInf({ d: 44, dir: V(s, 0, c), f: 4, p: V(j.pos.x - s * .15, j.pos.y + 1.05, j.pos.z - c * .15), de: h, z: 'espalda', forz: true }); h.pon('pelea'); h.tNo = .7; return; }
  if (u >= 1) { fin(h); j.suj = null; if (j.colgada) j.descolgar(); J.cam.corta(3.5); const D = V(s, 0, c); if (j.herir({ d: 44, dir: D, f: 5, p: V(j.pos.x - s * .15, j.pos.y + 1.05, j.pos.z - c * .15), de: h, z: 'espalda', forz: true }) && !j.muerto) derribar(j, D, 3.6, .7); J.son.sonar('corte', 1, .9, h.pos, .1); h.pon('pelea'); h.tac.f = 'huye'; h.tNo = .7; }
}
const fin = (h) => { h.tiene = null; h.cu.poseExtra = null; };
// el brazo izquierdo por adelante del cuello y el cuchillo en las costillas
function brazos(h, P, w, j) {
  const cu = h.cu, v = P.v, t = h.te, R = h.per.root; if (j) { _n.setFromMatrixPosition(j.per.H[B.neck].matrixWorld); R.worldToLocal(_n); } else _n.set(.02, 1.32, .42); const L = (k, x, y, z) => { v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); }, s = Math.sin(t * 9) * .008; L(K.mL, _n.x - .13, _n.y + .01 + s, _n.z + .115); giroMano(_q, _d.set(-.1, .75, -.6), _m.set(-1, .05, -.1)); P.L.slerp(_q, w); L(K.eL, .8, -.35, .5); v[K.dL] = lerp(v[K.dL], 1.4, w);
  L(K.mR, _n.x - .24, _n.y - .26 + s, _n.z + (j ? -.02 : -.12)); giroMano(_q, _d.set(.75, .15, .55), _m.set(.1, -.9, .3)); P.R.slerp(_q, w); L(K.eR, -1, -.2, -.5); v[K.dR] = lerp(v[K.dR], 1.45, w); v[K.ag] *= 1 - w; v[K.co + 1] += .10 * w; v[K.co] += -.20 * w; v[K.cz + 1] += .05 * w;
}
// el jugador agarrado desde atrás: se arquea y tironea del brazo
function poseCuello(j, P, q) {
  const t = q.t, f = q.f, v = P.v, an = j.an, g = .35 + .65 * f, S = Math.sin, la = q.lad || 1; if (q.de.cu && !q.de.cu.poseExtra2) q.de.cu.poseExtra = (P2) => brazos(q.de, P2, 1, j); P.set(K.ca, .03 * S(t * 6) * g, -.03, -.05); P.set(K.gc, .14 * S(t * 4.9) * g, .10, .07 * la * f); P.set(K.co, -.16 * S(t * 4.9) * g, -.26 + .07 * S(t * 6.1) * g, -.05 * la * f); P.set(K.cz, .12 * S(t * 5) * g, -.30);
  for (const [l, s] of [['L', 1], ['R', -1]]) { const p = t * (5 + 4 * f) + (s > 0 ? 0 : Math.PI), a = .3 + .7 * f; P.set(l === 'L' ? K.pL : K.pR, s * .13, an.tob + .07 * a * Math.max(0, S(p)), .06 + .13 * a * Math.cos(p)); P.set(l === 'L' ? K.gL : K.gR, .15 * a * S(p), s * .15); const y = 1.25 + .015 * S(t * 9 + s); P.v[l === 'L' ? K.mL : K.mR] = s * .075; P.v[(l === 'L' ? K.mL : K.mR) + 1] = y - (s < 0 ? .02 : 0); P.v[(l === 'L' ? K.mL : K.mR) + 2] = .185 - .02 * f; giroMano(_q, _d.set(-s * .35, .5, -.8), _m.set(-s * .5, .8, .1)); P[l].copy(_q); P.set(l === 'L' ? K.eL : K.eR, s * .9, -.45, .3); v[l === 'L' ? K.dL : K.dR] = 1.1; }
}
// ---------- el jefe ----------
export function jefe(h, dt) {
  const cu = h.cu, j = yo(h), S = S_(h), q = h.tac, C = h.cl, d = h.d; if (!h.bravo && h.vida < h.vidaM * .5 && !cu.golpe) { h.bravo = true; S.furia = 9; h.J.son.voz('hombreG', h.pos, 1.5, h.voz); h.J.ruido(h.pos, 20); S.decir(h, 'furia', 3); h.J.cam.golpe(.35); cu.sacude(0, 1, 2, 'pecho', 0); h.tNo = .5; h.tem = 3; return; }
  h.tOr = (h.tOr ?? rr(4, 8)) - dt; if (h.tOr < 0 && S.L.length > 1) { h.tOr = rr(11, 17); S.orden(h); } if (h.pedido === 'orden') { h.pedido = null; S.orden(h); }
  const ti = cu.inv.corta0 && !h.pedido; if (q.modo == null) q.modo = d > 6 && ti ? 'tira' : 'pega'; q.tm = (q.tm ?? rr(5, 9)) - dt; if (q.modo === 'tira' && (d < 3.6 || q.tm < 0 || q.n <= 0 && !(q.gap >= .3)) || h.pedido) { q.modo = 'pega'; q.tm = rr(7, 13); q.entra = null; S.sueltaFuego(h); } else if (q.modo === 'pega' && ti && !cu.golpe && !cu.esq && (d > 7.5 || q.tm < 0 && d > 4.2)) { q.modo = 'tira'; q.tm = rr(4, 6); q.n = ri(C.rafaga); q.pri = false; q.apu = 0; S.suelta(h); }
  if (q.modo === 'pega') { if (cu.ran !== 'cuerpo' && cu.inv.cuerpo && !cu.mud && !cu.golpe) cu.elegir('cuerpo'); cerca(h, dt); return; } if (cu.ran !== 'corta0' && !cu.mud && !cu.golpe) cu.elegir('corta0'); if (cu.golpe || cu.esq) return; q.n ??= ri(C.rafaga);
  // camina hacia vos apuntando, sin apuro
  S.fuego.includes(h) || S.fuego.push(h); if (h.ve) { if (q.n > 0 && tirar(h, dt)) q.n--; } else apuntar(h, dt); if (!h.ve) h.va(dt, S.ult, 1, false, 1); else lado(h, Math.sin(h.te * .7) * .5, d > 5 ? 1 : 0, .9);
}
export const TACTICA = { cerca, lejos, sombra, jefe }; void damp; void sat;
