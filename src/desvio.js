// Cubrirse y desviar. Con un arma de golpe en la mano, el botón de apuntar es la guardia:
//   mantenerlo          te cubrís: el golpe entra igual, pero saca mucho menos y te corre para atrás. Muchos seguidos te rompen la guardia
//   apretarlo justo     desvío: no te sacan nada, saltan chispas y el que atacó pierde el equilibrio. Unos cuantos y queda vendido
//   apretarlo tarde     hasta un instante después de que te pegaron todavía vale (en un teléfono el dedo siempre llega un poco después)
//   apretarlo a lo loco cada vez que se repite seguido, el momento justo se achica. No hay premio para el que aporrea el botón
// Mientras dura el momento justo el arma alcanza más que el cuerpo: se desvía también lo que iba a pasar cerca, y desde casi cualquier lado
// No se puede con los agarres, los gritos, las ondas, la luz que sale del piso ni lo que el Purificador trae en rojo (h.rojo): eso se esquiva. Lo
// rojo, además, pasa por la guardia como si no estuviera y te la abre. Con las manos solo se cubre: no hay con
// qué desviar. El único que sabe apartar un arma con los antebrazos es Di' Arco (kung)
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { B } from './esqueleto.js';
import { vibra } from './tacto.js';
import { anotar } from './bastoncombos.js';
import { OFICIO } from './kits.js';
import { SEGUIDOS } from './postura.js';
import { potencia } from './golpeado.js';
import { angDiff, clamp, lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _q = new T.Quaternion();
// v: cuánto dura el momento justo (s) · pasa: qué parte del daño entra igual al cubrirse · peso: cuánto desequilibra al otro
const MANO = { baston: { v: .30, pasa: .14, peso: 1.25 }, katana: { v: .31, pasa: .22, peso: 1.1 }, lanza: { v: .28, pasa: .26, peso: 1 }, alabarda: { v: .27, pasa: .26, peso: 1.1 }, guadana: { v: .26, pasa: .32, peso: 1 }, bate: { v: .28, pasa: .28, peso: 1 }, pesada: { v: .27, pasa: .24, peso: 1.2 }, hachar: { v: .29, pasa: .34, peso: .95 }, hachita: { v: .29, pasa: .28, peso: 1.1 }, maza: { v: .29, pasa: .34, peso: .95 }, cuchillo: { v: .26, pasa: .50, peso: .8 }, punzon: { v: .26, pasa: .55, peso: .8 }, punos: { v: 0, pasa: .60, peso: .7 }, kung: { v: .25, pasa: .34, peso: .95 } };
// tarde: segundos después del golpe en que todavía se salva · largo: cuánto más lejos que el cuerpo alcanza el arma (m)
const ACHICA = [1, .78, .56, .38], SEGUIDO = .38, AGUANTE = 100, FRENTE = 2.45, TARDE = .11, LARGO = .38;
export const deMano = (A) => A.clase === 'cuerpo' || A.clase === 'manos';
// cuánto más grande es el jugador para lo que se puede desviar, si ese enemigo le está por pegar en este momento
export function alcanceDesvio(j, e) { return j.cubre && j.vent > 0 && deFrente(j, e) ? LARGO : 0; }
const deFrente = (j, e) => Math.abs(angDiff(Math.atan2(e.pos.x - j.pos.x, e.pos.z - j.pos.z), j.yaw)) < FRENTE;
// la primera vez que le pegan con un arma de golpe en la mano, se explica cómo se para (una sola vez)
export function consejo(J) { if (J.op.vioGuardia || !ficha(J.jug.A).v) return; J.poner('vioGuardia', true); J.ui.aviso(`${{ teclado: 'El clic derecho', mando: J.ent.bt('apuntar') }[J.ent.usa] || 'El botón del escudo'} te cubre. Apretado justo cuando llega el golpe, lo desvía`, 5200); }
const ficha = (A) => MANO[A.fam] || MANO.maza;
// ---------- cada paso ----------
// se llama antes de pegar y de moverse. sube: se acaba de apretar el botón. Devuelve si está cubierto
export function cubrirse(j, dt, on, sube) {
  j.tPr = (j.tPr ?? 9) + dt; if (j.vent > 0) j.vent -= dt; if (j.contra > 0) j.contra -= dt; if (j.rota > 0) j.rota -= dt; j.tCad = (j.tCad ?? 9) + dt; if (j.tCad > 1.6) j.nDes = 0; j.agu = Math.min(AGUANTE, (j.agu ?? AGUANTE) + dt * (j.cubre ? 9 : 26)); if (j.des && (j.des.t += dt) > j.des.d) { j.des = null; j.an.elige = true; }
  if (j.fue && (j.fue.t += dt) > TARDE) j.fue = null; if (sube) { j.spam = j.tPr < SEGUIDO ? Math.min(3, (j.spam || 0) + 1) : 0; j.tPr = 0; if (j.fue) tarde(j); }
  if (on && sube) anotar(j, 'cubrir');
  // con el golpe recién cargado o ya soltado se puede pasar a la guardia; a mitad de camino, no
  if (on && sube && j.golpe && !j.golpe.G.aire) { const g = j.golpe, G = g.G; if (g.t < G.t0 * .8 || g.t > G.t1 + .02) { j.golpe = null; j.an.elige = true; j.an.cambio(.10); } }
  const pu = on && !j.golpe && !(j.rota > 0); if (pu && (sube || !j.cubre && j.tPr < .12)) { { const v = ficha(j.A).v; j.vent = v ? (v + (j.suya ? OFICIO.desvio : 0)) * ACHICA[j.spam || 0] : 0; } j.pelea = 3; if (sube) { j.J.son.tocar('ropa', .5, 1.3); if (j.A.son === 'metal') j.J.son.sonar('metal', .035, 1.3, j.pos, .05); } } if (!pu) j.vent = 0; j.cubre = pu; j.wCu.to(pu ? 1 : 0, pu ? .085 : .17, dt); return pu;
}
// ---------- llega un golpe ----------
// null: no estaba cubierto. false: desviado. Un número: lo que pasa igual
export function recibe(j, h) {
  if (!j.cubre || h.nopara || h.forz || !h.de || !h.dir) return null; const J = j.J, e = h.de; if (!deFrente(j, e)) return null; const M = ficha(j.A), p = encuentro(j, h);
  // de qué lado vino, visto por el jugador
  const c = Math.cos(j.yaw), s = Math.sin(j.yaw), lx = h.dir.x * c - h.dir.z * s; j.pelea = 4;
  if (h.rojo) { atraviesa(j, h, p); return null; }
  if (j.vent > 0) { desvia(j, h, e, p, M, lx); return false; }
  // cubierto pero tarde
  const d = h.d * M.pasa; j.agu -= h.d * 1.15; const rompe = j.agu <= 0; j.des = { t: 0, d: .24, lx, k: -.5, tarde: true }; j.an.cambio(.05); { const lz = h.dir.x * s + h.dir.z * c; j.rea.roce(lx, lz, clamp(1.1 + h.d * .055, 1.3, 4), 'pecho', lx * .5); } /* el golpe se siente igual, a través del arma */ J.fx.chispas(p, h.dir, 0); J.son.sonar('bloqueo', .8, 1, p, .15); J.son.sonar('cuerpo', .5, .9, p, .05); J.freno(.045); J.cam.golpe(.26); J.cam.empuje(h.dir, 1.5, -lx * .03, 1.6); vibra(J, 26); j.vel.x += h.dir.x * h.f * .75; j.vel.z += h.dir.z * h.f * .75; J.dep.punto(p, 0x6080ff); J.hit.log('vos', 'cubierto', Math.round(d));
  if (rompe) { j.agu = 45; j.rota = 1.15; j.cubre = false; j.lento = 1; j.vent = 0; j.an.aterriza.v += 2.2; J.son.sonar('golpeB', 1, .8, p, .2); J.son.sonar('metal', .4, .7, p, .3); J.cam.golpe(.5); J.ui.aviso('Te rompieron la guardia'); vibra(J, 70); } return d;
}
// vino en rojo y te agarró con la guardia puesta: el arma sale volando para un costado y el golpe te entra entero
function atraviesa(j, h, p) {
  const J = j.J; j.vent = 0; j.cubre = false; j.rota = Math.max(j.rota || 0, .75); j.agu = Math.min(j.agu, 50); j.an.aterriza.v += 1.6; J.fx.chispas(p, h.dir, 0); for (let i = 0; i < 12; i++) { const v = 2 + Math.random() * 4; J.fx.mas(p.x, p.y, p.z, h.dir.x * v + (Math.random() - .5) * 3, 1 + Math.random() * 2.5, h.dir.z * v + (Math.random() - .5) * 3, 1, .16 + Math.random() * .2, .10, 1, .020, .30, { k: 1, gr: 5, fr: 1.5 }); } J.son.sonar('bloqueo', .9, .7, p, .2); J.son.sonar('metal', .45, .62, p, .3); vibra(J, 60);
}
// el golpe ya entró pero el botón llegó un suspiro después: se deshace y cuenta como desviado
function tarde(j) {
  const { h, vida, flash } = j.fue, A = j.A, e = h.de; j.fue = null; if (j.muerto || j.cine || !j.suelo || !deMano(A) || !ficha(A).v || !e.on || !deFrente(j, e)) return; j.vida = vida; j.flash = flash; j.lento = 0; j.rea.limpia(); j.emp.vx = j.emp.vz = 0; j.vel.x *= .3; j.vel.z *= .3; const c = Math.cos(j.yaw), s = Math.sin(j.yaw); j.cubre = true; desvia(j, h, e, encuentro(j, h), ficha(A), h.dir.x * c - h.dir.z * s);
}
// guarda cómo estaba todo justo antes de un golpe que se podía desviar
export const anota = (j, h, vida, flash) => { j.fue = h.de && !h.nopara && !h.rojo && !h.forz && h.dir ? { t: 0, vida, flash, h: { ...h, dir: h.dir.clone(), p: h.p.clone() } } : null; };
// dónde se cruzan el arma y el brazo que viene
function encuentro(j, h) { const o = _a; if (j.objArma && j.A.hoja) { const A = j.A.hoja, M = j.objArma.matrixWorld; _b.set(0, A[0][0], j.A.vara ? -.35 : A[0][1]).applyMatrix4(M); _c.set(0, A[1][0], j.A.vara ? .35 : A[1][1]).applyMatrix4(M); _d.subVectors(_c, _b); const u = clamp(_d.dot(_a.copy(h.p).sub(_b)) / _d.lengthSq(), 0, 1); o.copy(_b).addScaledVector(_d, u); } else { o.setFromMatrixPosition(j.per.H[B.handR].matrixWorld); o.lerp(_b.setFromMatrixPosition(j.per.H[B.handL].matrixWorld), .5); } return o.lerp(h.p, .35).clone(); }
function desvia(j, h, e, p, M, lx) {
  const J = j.J, n = j.nDes = (j.nDes || 0) + 1, r = 1 + Math.min(6, n - 1) * .045, met = j.A.son === 'metal', po = potencia(h.d, h.f, false) * (h.pesa ? 1.15 : 1); /* con cuánta fuerza venía */ j.tCad = 0; j.qA = e; j.vent = Math.max(j.vent, .16); j.spam = 0; j.tPr = 9; j.contra = .75; j.tDano = Math.max(j.tDano, .42); j.agu = Math.min(AGUANTE, j.agu + 22); j.des = { t: 0, d: j.A.vara ? .27 : .24, lx: Math.abs(lx) > .15 ? lx : n % 2 ? .8 : -.8, k: 1, n }; j.an.cambio(.035); j.rea.roce(clamp(lx, -1, 1) * .5, -.45, 1.2, 'pecho', 0);
  J.hit.log('vos', 'desviado', 0); J.dep.punto(p, 0xffe060); J.fx.chispas(p, _b.copy(h.dir).negate(), met || j.A.vara ? 1 : .45); if (met) J.son.sonar('desvio', 1, r, p, .35); else J.son.sonar(j.A.clase === 'manos' ? 'cuerpo' : 'madera', 1, 1.1 * r, p, .2); J.son.sonar('bloqueo', .5, 1.1, p, .1); if (po > .8) J.son.sonar('golpeB', .45 * po, .85, p, .15); J.freno(.055 + .050 * po); if (po > .85 && !j.npc) J.lenta(.45, .10 + .07 * po); J.cam.desvio(h.dir, po, n, p); vibra(J, 24 + 34 * po); J.ruido(p, 10, j.arma); J.ui.desvio && J.ui.desvio(n);
  const v = 1.1; j.vel.x += h.dir.x * v; j.vel.z += h.dir.z * v; if (e.desviado) e.desviado(M.peso * (1 + Math.min(4, n - 1) * SEGUIDOS), p, h, j); /* el segundo desvío pegado pesa más que el primero, y el tercero más */
}
// ---------- cómo se cubre cada arma ----------
const a3 = (P, k, w, x, y, z) => { P.v[k] = lerp(P.v[k], x, w); P.v[k + 1] = lerp(P.v[k + 1], y, w); P.v[k + 2] = lerp(P.v[k + 2], z, w); };
// m mano · b hacia dónde sube el arma · e hacia dónde mira el filo · zL corrimiento de la izquierda · L mano izquierda suelta
const POSE = {
  una: { m: [-.135, 1.12, .335], b: [.62, .76, .14], e: [-.25, .10, 1], L: [.135, 1.215, .300], co: -.16 },
  corta: { m: [-.100, 1.20, .325], b: [.55, .82, .12], e: [-.2, .1, 1], L: [.105, 1.17, .295], co: -.10 },
  dos: { m: [-.060, 1.06, .355], b: [.56, .82, .10], e: [-.25, .15, 1], zL: 0, co: -.18 },
  asta: { m: [-.185, 1.00, .315], b: [.80, .58, .06], e: [0, -.2, 1], zL: .40, co: -.10 },
  manos: { m: [-.058, 1.275, .250], b: [-.30, .86, -.35], e: [-.10, .45, .9], L: [.070, 1.255, .275], co: -.12 },
  // Di' Arco cruza las muñecas y las adelanta
  kung: { m: [.030, 1.215, .345], b: [-.55, .62, -.45], e: [.45, .75, .45], L: [-.025, 1.185, .375], co: -.05 }
};
const cual = (A) => A.kung ? POSE.kung : A.clase === 'manos' ? POSE.manos : A.g === 'asta' || A.fam === 'guadana' ? POSE.asta : A.L && !A.una ? POSE.dos : A.largo < .30 ? POSE.corta : POSE.una;
// guardia de todo lo que no es la vara (la vara tiene la suya en baston.js)
export function poseCubre(j, P, an) {
  const w = smooth(0, 1, j.wCu.x), A = j.A, v = P.v; if (w <= .002) return; const Q = cual(A), ag = j.agacha.x, d = j.des, u = d ? d.t / d.d : 1, im = d ? Math.sin(Math.PI * Math.min(1, Math.pow(u, .45))) * d.k : 0, s = d ? Math.sign(d.lx) || 1 : 1;
  // el desvío empuja contra lo que viene y lo tira para un costado; tarde, el arma cede
  const ox = -s * .13 * im, oy = .05 * Math.abs(im), oz = .10 * im; a3(P, K.mR, w, Q.m[0] + ox, Q.m[1] + oy - ag * .24, Q.m[2] + oz); _b.set(...Q.b).normalize(); _c.set(...Q.e); if (im) { _q.setFromAxisAngle(_a.set(0, 0, 1), s * .75 * im); _b.applyQuaternion(_q); _c.applyQuaternion(_q); } giroMano(_q, _b, _c); P.R.slerp(_q, w); P.set(K.eR, lerp(v[K.eR], -.75, w), lerp(v[K.eR + 1], -.60, w), lerp(v[K.eR + 2], -.30, w)); v[K.dR] = lerp(v[K.dR], A.clase === 'manos' ? 2.1 : 1.5, w);
  if (Q.L) { a3(P, K.mL, w, Q.L[0] + ox * .8, Q.L[1] + oy - ag * .24, Q.L[2] + oz * .7); if (A.clase === 'manos') giroMano(_q, _a.set(.30, .86, -.35), _d.set(.10, .45, .9)); else giroMano(_q, _a.set(-.75, .55, .1), _d.set(-.3, .6, .75)); P.L.slerp(_q, w); a3(P, K.eL, w, .75, -.70, -.15); v[K.dL] = lerp(v[K.dL], A.clase === 'manos' ? 2.1 : .35, w); v[K.ag] *= 1 - w; } else { v[K.ag] = Math.max(v[K.ag], smooth(.3, .8, w)); v[K.dL] = lerp(v[K.dL], 1.5, w); if (Q.zL) an.desliza = lerp(an.desliza, Q.zL, w); P.set(K.eL, lerp(v[K.eL], .75, w), lerp(v[K.eL + 1], -.55, w), lerp(v[K.eL + 2], -.2, w)); }
  v[K.co] = lerp(v[K.co], Q.co - s * .30 * im, w); v[K.gc] = lerp(v[K.gc], -.12 - s * .12 * im, w); v[K.co + 1] += (.06 + .10 * im) * w; v[K.ca + 1] -= (.045 + .02 * Math.abs(im)) * w; v[K.ca + 2] += .05 * im * w;
}
// la vara: cada desvío es media vuelta adentro de la mano. Como las dos puntas son iguales, termina otra vez en guardia
export function desvioVara(j) { const d = j.des; if (!d) return null; const u = sat(d.t / d.d); return { k: d.k, s: Math.sign(d.lx) || 1, u, im: Math.sin(Math.PI * Math.min(1, Math.pow(u, .5))) }; }
