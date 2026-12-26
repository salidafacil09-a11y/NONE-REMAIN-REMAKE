// Un golpe en marcha, sea del arma que sea: cuál sale según lo que estabas haciendo, cuánto se avanza para que la hoja llegue justa, y qué
// pasa cuando toca algo. Eso último es lo que hace que un arma se sienta: el filo se traba en el cuerpo, le cuesta y sigue; lo que
// golpea sin filo se clava en seco y rebota; la punta entra y se queda un instante. Mientras se traba, el otro ya está reaccionando
import * as T from 'three';
import { andado, empezarClave, giroCuerpo, punta } from './clave.js';
import { vibra } from './tacto.js';
import { angDiff, clamp, lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _p = V(), _d = V(), _a = V();
export const GRAV = 14;
const VELOZ = 9.5; // m/s: lo más rápido que se tira encima de alguien
// ---------- a quién ----------
// el que esté más a mano: cerca y hacia donde se pega
export function objetivo(j, yaw, r = 3.6, ab = 1.15) { const q = j.J.fij.q; if (q) return q; let b = null, m = 1e9; for (const e of j.J.blancos) { if (!e.on) continue; const x = e.pos.x - j.pos.x, z = e.pos.z - j.pos.z, d = Math.hypot(x, z), a = Math.abs(angDiff(Math.atan2(x, z), yaw)); if (d > r || a > (d < 1.2 ? ab + .5 : ab) || Math.abs(e.pos.y - j.pos.y) > 1.6) continue; const s = d + a * .9; if (s < m) { m = s; b = e; } } return b; }
// a qué distancia queda el lugar del arma que más pega
const alcance = (A, G) => G.alc || (A.clase === 'manos' ? .60 : A.vara ? .98 : .36 + A.largo * (G.tipo === 'punta' || G.punta ? .84 : .66));
// el paso termina justo cuando la hoja llega adelante: primero pisa y recién ahí pega
export const tramo = (G) => [Math.max(.02, G.t0 - .13), lerp(G.t0, G.t1, .72)];
// hacia dónde empuja un golpe y a qué altura llega, visto por el que pega. Se calcula una vez y queda guardado en el golpe
export function empuja(G, A) {
  if (G.em) return G.em; const l = A.vara ? .6 : (A.largo || .3) * .8, a = V(), b = V(); let h = 1.35; if (G.tipo === 'clave' && G.C.a0 && G.vent.length && !G.vent[0].pie) { const w = G.vent[0], t = lerp(w.a, w.b, .5); punta(G, t - .02, l, a); punta(G, t + .02, l, b); h = (a.y + b.y) / 2; b.sub(a); }
  else if (G.tipo === 'tajo') { a.copy(G.s).multiplyScalar(l).add(G.hs); b.copy(G.e).multiplyScalar(l).add(G.he).sub(a); h = G.hm.y + G.m.y * l; } else if (G.tipo === 'puno') b.set(G.lado === 'L' ? -.55 : .55, 0, .8); else if (G.vent && G.vent[0] && G.vent[0].pie) { b.set(0, 0, 1); h = .9; } else b.set(0, 0, 1);
  b.normalize(); return G.em = { x: b.x, y: b.y, z: b.z + .25, alto: h > 1.32 ? 'cabeza' : h < .72 ? 'pierna' : 'pecho' };
}
// ese golpe viene para acá: se le avisa al cuerpo del que lo va a recibir para que se encoja. yaw y ritmo son del que pega
export function avisa(o, j) {
  const g = o.golpe; if (!g || g.dados.size || g.corte != null) return; const G = g.G, t = (G.t0 - g.t) / (o.ritmo || 1) + (G.t1 - G.t0) * .3; if (t > .21 || t < -.02) return; const x = j.pos.x - o.pos.x, z = j.pos.z - o.pos.z, d = Math.hypot(x, z); if (d > alcance(o.A, G) + 1.05 + (G.corre || G.vuela || G.entra ? .8 : 0) || Math.abs(angDiff(Math.atan2(x, z), g.yaw)) > .85 || Math.abs(j.pos.y - o.pos.y) > 1.3) return;
  // no lo ve si está de espaldas
  if (Math.abs(angDiff(Math.atan2(-x, -z), j.yaw)) > 1.9) return; const e = empuja(G, o.A), c = Math.cos(g.yaw), s = Math.sin(g.yaw), wx = e.x * c + e.z * s, wz = -e.x * s + e.z * c, cj = Math.cos(j.yaw), sj = Math.sin(j.yaw); j.rea.viene(Math.max(0, t), wx * cj - wz * sj, wx * sj + wz * cj, e.alto);
}
// ---------- empezar ----------
export function iniciar(j, G, yaw, i, q) {
  const J = j.J, A = j.A, g = j.golpe = { G, t: 0, i, yaw, y0: j.yaw, dados: new Set(), corte: null, q, kA: 1, paso: G.paso || 0, traba: null, v: -1, w: null, ev: 0 };
  if (q) j.qA = q;
  // el paso se acomoda a la distancia: si está cerca no se le mete encima (para patear hasta retrocede), y si le falta un poco lo estira
  // los combos primero cubren la distancia (contando con que el otro se está yendo) y recién ahí trabajan pegados
  if (G.entra) { if (!G.entra.tarde) encima(j, g, G.t0 * .8); }
  else if (q && !G.aire) { const d = Math.hypot(q.pos.x - j.pos.x, q.pos.z - j.pos.z), k = clamp(d - alcance(A, G) * j.per.esc - .07, G.corre ? .6 : -(G.atras || 0), g.paso + (G.estira ?? (G.pesa ? .75 : .60) + Math.max(0, .45 - (A.largo || 0)) * .9)); g.kA = g.paso > .05 ? k / g.paso : 1; g.paso = k; }
  if (G.tipo === 'clave') empezarClave(j, g); j.tCombo = 0; j.pelea = 4; j.agachado = false; j.an.cambio(G.mezcla || (G.t0 || .16) * .92); J.son.golpe(A.golpeSon || (A.clase === 'manos' ? 'mano' : G.pesa || A.fam === 'pesada' ? 'pesado' : 'machete'), G); J.hit.empezar(j); return g;
}
// cuánto le falta para tenerlo a la distancia de trabajo. ade: en cuánto llega el golpe (el otro sigue caminando)
function encima(j, g, ade) {
  const G = g.G, E = G.entra, q = g.q; g.ent = E.solo; if (q && q.on) { const x = q.pos.x - j.pos.x, z = q.pos.z - j.pos.z, d = Math.hypot(x, z) || 1; g.ent = clamp(d + seVa(q, x / d, z / d) * ade - E.alc * j.per.esc - .07, -(G.atras || 0), E.max); } if (g.ent > 1) j.J.fx.polvo(j.pos, 6, .8);
}
// a qué velocidad se está alejando
const seVa = (q, x, z) => { const v = (q.cu || q).vel; return v ? clamp(v.x * x + v.z * z, 0, 3.5) : 0; };
// en un combo, lo que falta para el golpe que sigue: mientras tanto el otro queda enganchado
export const sigue = (g) => { const G = g && g.G; return G && G.id && G.vent[g.v + 1] ? Math.max(0, G.vent[g.v + 1].a - g.t) : 0; };
// ---------- un paso ----------
// devuelve hacia dónde y qué tan rápido se mueve el cuerpo mientras dura
export function seguir(j, dt, hay, o) {
  const g = j.golpe, G = g.G, J = j.J, z = g.traba; let k = 1; if (z) { z.t += dt; if (z.t < 0) k = 1; else if (z.t < z.d) k = z.k; else if (z.t < z.d + .10) k = lerp(z.k, 1.22, smooth(0, .10, z.t - z.d)); else g.traba = null; } /* cada uno pega a su ritmo (los humanos: tacticas.js) */ if (j.ritmo && !G.aire && !G.vuela) k *= j.ritmo; /* si está lejos tarda un poco más en llegar */ if (G.entra && G.entra.tarde && g.ent === undefined && g.piso && g.t >= G.entra.t[0]) encima(j, g, .18); if (g.ent > 0 && g.t > G.entra.t[0] - .001 && g.t < G.entra.t[1]) k *= Math.min(1, VELOZ * (G.entra.t[1] - G.entra.t[0]) / g.ent);
  const t0 = g.t; g.t += dt * k; o.ty = g.yaw; o.rate = G.entra ? g.t < G.t3 ? 28 : 0 : g.t < (G.t0 || .2) ? 20 : 0; o.ac = 60; const fr = g.corte != null ? .2 : 1;
  // sigue al blanco hasta que suelta el golpe
  if (g.q && g.q.on) { const an = g.t < (G.t0 || .2) * .8, a = an || G.entra && g.t < G.t3 ? angDiff(Math.atan2(g.q.pos.x - j.pos.x, g.q.pos.z - j.pos.z), g.yaw) : 0; if (an || Math.abs(a) < 1.2) g.yaw += a * (1 - Math.exp(-dt * (an ? 14 : 18))); } /* en un combo lo sigue buscando hasta el último */
  if (G.vuela && !g.piso) enVuelo(j, g, dt, o); else if (G.aire && !g.piso) enAire(j, g, dt, o); else if (G.tipo === 'clave') {
    const v = dt > 0 && g.corte == null ? (andado(G, g, g.t) - andado(G, g, t0)) / dt : 0; o.vx = Math.sin(g.yaw) * v; o.vz = Math.cos(g.yaw) * v; o.ac = 400;
  } else { const [a, b] = tramo(G), u = (g.t - a) / (b - a), sp = u > 0 && u < 1 ? Math.sin(Math.PI * u) * 1.571 * g.paso / (b - a) * fr * k : 0; o.vx = Math.sin(j.yaw) * sp; o.vz = Math.cos(j.yaw) * sp; }
  if (G.giro) { const gi = giroCuerpo(G, g.t), en = smooth(0, .07, g.t); g.ye = (g.ye ?? angDiff(g.y0, g.yaw)) * (1 - en); j.yaw = g.yaw + g.ye + gi; o.ty = null; }
  for (; G.ev && g.ev < G.ev.length && g.t >= G.ev[g.ev][0]; g.ev++) EVENTO[G.ev[g.ev][1]](j, G.ev[g.ev]); if (G.piso && !G.aire && g.corte == null && t0 < G.piso && g.t >= G.piso) contraElPiso(j, g, 1);
  // termina solo, o apenas se quiere caminar
  const t2 = g.corte != null ? Math.min(G.t2, g.tc + .16) : G.t2; g.libre = g.t > t2; if (g.t > t2 + .02 && (hay && g.t > t2 + (G.pesa ? .12 : .08) || g.t > G.dur)) { j.golpe = null; j.an.elige = true; j.an.cambio(.30); j.tCombo = 0; return true; } return false;
}
// patadas de verdad en el aire: salta (o aprovecha el salto que ya tenía), vuela hasta el otro, y si le pega rebota. Cae cuando cae
function enVuelo(j, g, dt, o) {
  const G = g.G, J = j.J, q = g.q, tp = G.tp; if (!g.salio) { g.salio = true; if (j.suelo) { J.fx.polvo(j.pos, 8, .9); J.son.paso(j, 1.4); } const y = j.pos.y - J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y, .1); j.suelo = false; j.aire = Math.max(j.aire, .06); /* si ya venía alto no sube más: le pasaría por arriba */ j.vy = clamp(j.vy, G.sube * (1 - smooth(.05, .50, y)), lerp(G.sube, .5, smooth(.10, .45, y))); J.son.tocar('salto'); }
  else if (j.suelo) { g.piso = true; g.t = Math.max(g.t, G.tl); J.fx.polvo(j.pos, 10, 1); J.son.paso(j, 1.6); j.an.aterriza.v += 1.2; j.an.pie.ok = false; J.cam.golpe(.14); o.vx = o.vz = 0; o.ac = 14; return; }
  let v = g.t < G.t1 ? G.lanza : G.lanza * .45; if (q && q.on && !g.toco) { const x = q.pos.x - j.pos.x, z = q.pos.z - j.pos.z, d = Math.hypot(x, z), fa = d - (alcance(j.A, G) - .05) * j.per.esc; if (g.t < G.t1) g.yaw += angDiff(Math.atan2(x, z), g.yaw) * (1 - Math.exp(-dt * 13)); v = g.t < tp ? clamp(fa / Math.max(.045, tp - g.t), 0, G.lanza * 1.30) : clamp(fa * 10, 0, G.lanza * .8); }
  if (g.toco) { g.tb = (g.tb || 0) + dt; v = -1.5 * Math.exp(-g.tb * 4); } o.vx = Math.sin(g.yaw) * v; o.vz = Math.cos(g.yaw) * v; o.ac = g.toco ? 26 : 16; g.fue = g.t >= G.t1; if (g.t > G.tl - .02) g.t = G.tl - .02;
}
// colgada en el aire con el arma en alto: baja cuando falta justo lo que tarda el golpe en llegar al suelo
function enAire(j, g, dt, o) {
  const G = g.G, J = j.J, T_ = G.piso - G.espera, y = j.pos.y - J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y, .1), tl = (j.vy + Math.sqrt(Math.max(0, j.vy * j.vy + 2 * GRAV * Math.max(0, y)))) / GRAV; g.alto = Math.max(g.alto || 0, y); if (g.t >= G.espera && !g.baja) { if (tl > T_ * .80 && !j.suelo) { g.t = G.espera; if (y < .45 && j.vy < 0) g.baja = true; } else g.baja = true; if (g.baja) j.vy = Math.min(j.vy, -3.2); }
  const q = g.q; if (q && q.on && g.t < G.piso) { const x = q.pos.x - j.pos.x, z = q.pos.z - j.pos.z, d = Math.hypot(x, z), f = G.id ? clamp((d - .74 * j.per.esc) / Math.max(tl, .12) + seVa(q, x / (d || 1), z / (d || 1)), 0, 8.5) : clamp((d - clamp(alcance(j.A, G) + .06, .56, .95) * j.per.esc) / Math.max(tl, .12), 0, 6.5); g.yaw += angDiff(Math.atan2(x, z), g.yaw) * (1 - Math.exp(-dt * 12)); o.vx = Math.sin(g.yaw) * f; o.vz = Math.cos(g.yaw) * f; o.ac = G.id ? 20 : 9; } else { o.vx = j.vel.x; o.vz = j.vel.z; if (j.suelo) o.vx = o.vz = 0; o.ac = j.suelo ? 20 : 3; }
  if (g.t >= G.piso && !j.suelo) g.t = G.piso; if (j.suelo && g.t >= G.piso - .02) contraElPiso(j, g, 1 + Math.min(1.2, Math.max(0, g.alto - .75) * .5));
}
// toca el suelo con todo el peso
function contraElPiso(j, g, k) {
  const J = j.J, A = j.A, h = J.hit.filo(j, _f); g.piso = true; if (!h) return; const p = _p.copy(h.a.y < h.b.y ? h.a : h.b); p.y = J.mundo.fis.piso(p.x, p.z, j.pos.y + .3, .1, .05); if (Math.abs(p.y - j.pos.y) > .5) p.y = j.pos.y; J.fx.polvo(p, 16, 1.5 * k); J.fx.impacto(p, { nx: 0, ny: 1, nz: 0 }, 'tierra', false, 1.4); J.fx.anillo && J.fx.anillo(p, 1.5 * k); J.son.sonar('golpeB', 1, .78, p, .25); J.son.sonar('tierra', .9, .6, p, .1); if (A.son === 'metal') J.son.sonar('metal', .22, .7, p, .3); J.cam.golpe(.50 * k); J.cam.empuje(_d.set(0, -1, 0), 1.6 * k, 0, 2.4); J.freno(.05); vibra(J, 45); J.ruido(p, 12, A.id);
  // lo que está alrededor se sacude, aunque la vara no lo haya tocado
  for (const q of J.blancos) { if (!q.on || g.dados.has(q)) continue; const x = q.pos.x - p.x, z = q.pos.z - p.z, d = Math.hypot(x, z); if (d > 1.35 * (g.G.sacude || 1) || Math.abs(q.pos.y - p.y) > .6) continue; g.dados.add(q); const n = Math.round(g.G.dano * .45 * k); q.golpear({ d: n, z: 'pierna', dir: V(x / (d || 1), .2, z / (d || 1)), f: 3.4, p: _a.copy(q.pos).setY(q.pos.y + .3).clone(), tipo: 'golpe', arma: j.arma, pesa: false, n: 6, sig: sigue(g) }); J.hit.log(q.nombre, 'sacudón', n); }
}
const EVENTO = { polvo: (j, e) => j.J.fx.polvo(j.pos, e[2] || 6, e[3] || .8), son: (j, e) => j.J.son.sonar(e[2], e[3] || .6, e[4] || 1, j.pos, .1), paso: (j) => { j.J.son.paso(j, 1.5); j.J.fx.polvo(j.pos, 8, .8); j.an.aterriza.v += 1.1; }, planta: (j) => { const o = j.J.hit.filo(j, _f); if (!o) return; const p = _p.copy(o.a.y < o.b.y ? o.a : o.b); j.J.fx.polvo(p, 6, .7); j.J.son.sonar('tierra', .8, .8, p, .1); j.J.son.sonar('metal', .16, .8, p, .2); } };
const _f = { a: V(), b: V(), r: 0 };
// ---------- cuando toca ----------
// cuánto se traba según con qué se pega y en qué: devuelve lo que hay que frenar el mundo (poco) y deja trabado el golpe (más)
export function morder(j, G, t, k, duro, avanza) {
  const g = j.golpe, A = j.A; if (!g) return 0; const f = A.fam;
  // lo que no entra (el manto de luz, el poste): rebota todo menos lo que pesa mucho
  if (duro && !A.vara && f !== 'pesada' && f !== 'kung') { g.corte = Math.max(.10, avanza - .015); g.tc = g.t; return .030; }
  // seco: martillo, llave, puños. Se frena ahí mismo y vuelve un poco
  if (f === 'punos' && G.tipo !== 'clave') { g.corte = Math.min(1, avanza + (G.pesa ? .10 : .05)); g.tc = g.t + .03; return t.para * k * .75; }
  // la punta entra y se queda; lo pesado empuja; el filo cruza con esfuerzo
  const w = g.w || {}, pun = G.tipo === 'punta' || !!w.punta && !A.vara, d = w.mano ? w.pesa ? .075 : .026 : w.codo ? .045 : w.pie && f === 'kung' ? w.pesa ? .080 : .055 : pun ? .085 : f === 'maza' ? .070 : f === 'pesada' ? .120 : f === 'bate' ? .085 : f === 'guadana' || f === 'alabarda' ? .100 : f === 'hachar' ? .080 : f === 'baston' ? (G.pesa ? .075 : .042) : .062, m = pun ? .10 : f === 'maza' ? .10 : f === 'pesada' ? .10 : f === 'bate' ? .14 : f === 'katana' ? .20 : f === 'cuchillo' ? .22 : f === 'baston' ? .16 : .14;
  if (!g.traba) g.traba = { t: pun ? -.016 : -.011, d: d * (.8 + .3 * k), k: m }; return t.para * k * .42;
}
