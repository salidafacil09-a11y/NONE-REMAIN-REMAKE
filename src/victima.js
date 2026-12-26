// El cuerpo del que recibe un remate o está tirado en el piso. Las poses están hechas de los mismos objetivos que las del jugador
// (cadera, columna, manos, pies), así una sola coreografía sirve para cualquiera: los humanos ya las entienden, y a los Benditos y al
// Purificador se las pone el Titere, que maneja sus huesos mientras dura
//   ca corrimiento de la cadera · gc giro de cadera [y, x, z] · co torso [y, x, z] · cz cabeza [y, x] · la cabeza ladeada
//   m L manos · Rb Re Lb Le hacia dónde van pulgar y dedos · fR fL pies [x, alto, z, punta (rad), giro y ladeo (grados)]
import * as T from 'three';
import { Animador, K, Pose } from './animacion.js';
import { B } from './esqueleto.js';
import { canal, clave, posarClave } from './clave.js';
import { lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), GR = Math.PI / 180;
// manos caídas, sin fuerza
const FLOJA = { Rb: [-.05, .2, 1], Re: [0, -1, .2], Lb: [.05, .2, 1], Le: [0, -1, .2], eR: [-.8, -.1, -.6], eL: [.8, -.1, -.6], dR: .5, dL: .5 };
// palmas apoyadas en el piso
const SUELO = { Rb: [1, 0, 0], Re: [0, 0, 1], Lb: [-1, 0, 0], Le: [0, 0, 1], eR: [-.9, .1, -.5], eL: [.9, .1, -.5], dR: .15, dL: .15 };
// se agarra de algo que tiene adelante
const TOMA = { Rb: [.55, .35, .6], Re: [.6, -.2, -.7], Lb: [-.55, .35, .6], Le: [-.6, -.2, -.7], eR: [-1, -.35, -.3], eL: [1, -.35, -.3], dR: 1.1, dL: 1.1 };
// brazos tirados para afuera, dedos abiertos
const ABRE = { Rb: [-.2, .5, .7], Re: [-.7, .5, .4], Lb: [.2, .5, .7], Le: [.7, .5, .4], eR: [-1, -.2, -.3], eL: [1, -.2, -.3], dR: .1, dL: .1 };
const P1 = { fR: [-.12, .02, -.36, 1.05, -6, 0], fL: [.14, 0, .26, 0, 9, 0] }, P2 = { fR: [-.12, .02, -.36, 1.15, -6, 0], fL: [.12, .02, -.36, 1.15, 6, 0] }, PP = { fR: [-.13, 0, -.08, 0, -12, 0], fL: [.13, 0, .08, 0, 10, 0] };
export const VP = {
  // vendido: una rodilla en el piso, el brazo del arma colgando
  quebrado: { ca: [0, -.42, .02], gc: [.10, .12, 0], co: [-.16, .52, .06], cz: [.10, .46], la: 0, ...FLOJA, m: [-.30, .52, .18], Rb: [-.15, -.55, .8], Re: [0, -1, .2], L: [.17, .56, .30], Lb: [-.7, .1, .5], Le: [-.1, -.9, .4], eL: [.9, .25, -.2], dL: .7, ...P1 },
  // parado, sin saber dónde está
  pie: { ca: [0, -.07, .01], gc: [.05, .02, 0], co: [-.06, .16, .03], cz: [.05, .18], la: .06, ...FLOJA, m: [-.27, .80, .08], L: [.26, .82, .10], ...PP },
  // la hoja le entró de frente: se dobla encima y la agarra con las dos manos
  clavado: { ca: [0, -.14, -.05], gc: [0, .10, 0], co: [.05, .36, 0], cz: [-.08, -.24], la: 0, ...TOMA, m: [-.07, 1.08, .32], L: [.07, 1.10, .30], ...PP, fR: [-.14, 0, -.20, .35, -14, 0], fL: [.14, 0, .10, 0, 12, 0] },
  // el pecho para arriba y los brazos abiertos: el instante en que entra algo por atrás o le levantan la cara de un golpe
  arco: { ca: [0, -.06, -.06], gc: [0, -.14, 0], co: [0, -.42, 0], cz: [0, -.62], la: .05, ...ABRE, m: [-.50, 1.18, -.02], L: [.52, 1.14, -.04], ...PP, fR: [-.13, .01, .02, .35, -12, 0], fL: [.13, .01, .10, .35, 10, 0] },
  // sin aire: doblado sobre la panza
  doblado: { ca: [0, -.17, -.12], gc: [0, .40, 0], co: [0, .74, 0], cz: [0, .55], la: 0, ...TOMA, m: [-.06, .92, .20], L: [.08, .90, .22], Rb: [.9, .1, .1], Re: [.1, .1, -1], Lb: [-.9, .1, .1], Le: [-.1, .1, -1], dR: .6, dL: .6, ...PP, fL: [.15, 0, .12, 0, 14, 0], fR: [-.15, 0, -.06, 0, -16, 0] },
  // de rodillas, derecho, entregado
  dos: { ca: [0, -.44, .02], gc: [0, .02, 0], co: [0, .14, 0], cz: [0, .22], la: .08, ...FLOJA, m: [-.26, .52, .10], L: [.26, .52, .12], ...P2 },
  // de rodillas, hundido por un golpe que baja
  hundido: { ca: [0, -.50, -.04], gc: [.06, .16, .05], co: [-.10, .50, .14], cz: [-.15, .30], la: -.35, ...TOMA, m: [-.14, 1.02, .16], L: [.10, .86, .20], ...P2 },
  // de rodillas y la cabeza para atrás
  dosAtras: { ca: [0, -.47, -.05], gc: [0, -.16, 0], co: [0, -.40, 0], cz: [0, -.75], la: .1, ...ABRE, m: [-.44, .66, -.16], L: [.46, .70, -.12], ...P2 },
  // en cuatro patas
  cuatro: { ca: [0, -.47, -.04], gc: [0, .95, 0], co: [0, .35, 0], cz: [0, .95], la: .05, ...SUELO, m: [-.20, .05, .52], L: [.22, .05, .46], ...P2, fR: [-.13, .0, -.50, 1.35, -4, 0], fL: [.13, .0, -.50, 1.35, 4, 0] },
  // de costado: le dieron vuelta la cara. para el otro lado, izq()
  ladeado: { ca: [.05, -.16, 0], gc: [.45, .06, -.12], co: [.55, .20, -.22], cz: [1.05, .10], la: -.40, ...ABRE, m: [-.20, .92, .34], L: [.52, 1.02, -.10], ...PP, fL: [.20, 0, .05, 0, 24, 0], fR: [-.13, .01, -.06, .4, 20, 0] },
  // se viene para atrás y ya no hay pie que lo salve
  cae1: { ca: [0, -.36, -.22], gc: [0, -.62, 0], co: [0, .10, 0], cz: [0, -.10], la: 0, ...ABRE, m: [-.44, .95, .10], L: [.48, .92, .06], fR: [-.13, .02, .20, -.35, -8, 0], fL: [.14, .10, .34, -.5, 8, 0] },
  // tirado de espaldas
  espalda: { ca: [0, -.83, 0], gc: [0, -1.48, 0], co: [0, .05, 0], cz: [0, -1.15], la: 0, ...SUELO, m: [-.46, .05, -.38], L: [.42, .05, -.18], fR: [-.14, -.02, .74, -1.0, -14, 0], fL: [.17, -.02, .78, -1.0, 14, 0] },
  // tirado boca abajo
  boca: { ca: [0, -.83, 0], gc: [0, 1.50, 0], co: [0, -.02, 0], cz: [.35, 1.38], la: 0, ...SUELO, m: [-.33, .05, .34], L: [.30, .05, .60], fR: [-.13, -.02, -.78, 1.35, -7, 0], fL: [.15, -.02, -.80, 1.35, 7, 0] },
  // de espaldas, encogido: el golpe en el pecho le levanta la cabeza y las rodillas
  encoge: { ca: [0, -.82, 0], gc: [0, -1.30, 0], co: [0, .62, 0], cz: [0, -.25], la: 0, ...TOMA, m: [-.12, .40, -.06], L: [.12, .42, -.04], fR: [-.15, .16, .46, -.2, -10, 0], fL: [.16, .22, .42, -.2, 10, 0] },
  // de espaldas, agarrado de lo que lo tiene clavado contra el piso
  estaca: { ca: [0, -.83, 0], gc: [0, -1.44, 0], co: [0, .18, 0], cz: [0, -.72], la: 0, ...TOMA, m: [-.07, .44, -.36], L: [.07, .50, -.36], Rb: [.3, .9, 0], Re: [.7, 0, .5], Lb: [-.3, .9, 0], Le: [-.7, 0, .5], fR: [-.16, .0, .52, -.1, -12, 0], fL: [.17, -.02, .76, -.9, 12, 0] },
  // de espaldas, apoyado en los codos: te ve venir y se va para atrás como puede
  codos: { ca: [0, -.82, 0], gc: [0, -1.24, 0], co: [0, .30, 0], cz: [0, -.36], la: 0, ...SUELO, m: [-.36, .06, -.26], L: [.36, .06, -.20], fR: [-.15, .0, .46, -.1, -10, 0], fL: [.17, -.02, .74, -.9, 14, 0] },
  // boca abajo, el golpe en la espalda lo hace arquear
  salta: { ca: [0, -.79, 0], gc: [0, 1.36, 0], co: [0, -.50, 0], cz: [.15, .55], la: .1, ...SUELO, m: [-.40, .10, .30], L: [.38, .10, .52], fR: [-.13, .12, -.70, 1.45, -7, 0], fL: [.15, .16, -.72, 1.45, 7, 0] },
  // de espaldas, se tapa la cara
  tapa: { ca: [0, -.83, 0], gc: [0, -1.46, 0], co: [0, .16, 0], cz: [.25, -.85], la: .1, m: [-.10, .42, -.48], Rb: [.2, .3, -.9], Re: [.3, .9, .1], L: [.10, .46, -.44], Lb: [-.2, .3, -.9], Le: [-.3, .9, .1], eR: [-1, .1, .2], eL: [1, .1, .2], dR: .3, dL: .3, fR: [-.15, .02, .50, -.1, -10, 0], fL: [.17, -.02, .74, -.9, 12, 0] }
};
// la misma pose, espejada
const E3 = (a) => [-a[0], a[1], a[2]], EG = (a) => [-a[0], a[1], -a[2]], EF = (a) => [-a[0], a[1], a[2], a[3], -a[4], -a[5]];
export const izq = (n) => { const o = typeof n === 'string' ? VP[n] : n; return { ca: E3(o.ca), gc: EG(o.gc), co: EG(o.co), cz: [-o.cz[0], o.cz[1]], la: -o.la, m: E3(o.L), L: E3(o.m), Rb: E3(o.Lb), Re: E3(o.Le), Lb: E3(o.Rb), Le: E3(o.Re), eR: E3(o.eL), eL: E3(o.eR), dR: o.dL, dL: o.dR, fR: EF(o.fL), fL: EF(o.fR) }; };
// línea de tiempo del que recibe: [segundo, pose (nombre u objeto), lo que cambia]. Un nombre con '-' adelante va espejado
// (si dos poses caen casi en el mismo momento, vale la última que se escribió)
const orden = (L) => { const Z = []; for (const k of L) { while (Z.length > 1 && Z[Z.length - 1][0] > k[0] - .02) Z.pop(); Z.push(k); } return Z; };
export const vic = (L, dur) => clave({ gira: 1, dur: dur ?? L[L.length - 1][0], K: orden(L).map(([t, n, x]) => [t, { ...(typeof n === 'string' ? n[0] === '-' ? izq(n.slice(1)) : VP[n] : n), ...x }]) });
// escribe el momento t en la pose. tb: cuánto tiembla
export function posarCuerpo(G, t, P, an, tb = 0) {
  const v = P.v; an.lib.w = 0; an.cerrojo = 0; an.r2.b = an.izq.b = an.izq.w = 0; const ar = an.arma; an.arma = null; posarClave(G, t, P, an, null); an.arma = ar; v[K.ag] = 0; an.ladea = canal(G, 'la0', t);
  for (const l of ['R', 'L']) { const i = l === 'R', n = 'f' + l, k = i ? K.pR : K.pL, g = i ? K.gR : K.gL; v[k] = canal(G, n + '0', t); v[k + 1] = an.tob + canal(G, n + '1', t); v[k + 2] = canal(G, n + '2', t); v[g] = canal(G, n + '3', t); v[g + 1] = canal(G, n + '4', t) * GR; v[i ? K.rR : K.rL] = canal(G, n + '5', t) * GR; v[i ? K.tR : K.tL] = 0; }
  if (tb > 0) { const s = Math.sin, a = tb * .012; v[K.mR] += a * s(t * 47); v[K.mR + 1] += a * s(t * 53 + 1); v[K.mL] += a * s(t * 43 + 2); v[K.mL + 1] += a * s(t * 51 + 3); v[K.co + 1] += tb * .030 * s(t * 39); v[K.co + 2] += tb * .022 * s(t * 45 + 1); v[K.cz + 1] += tb * .045 * s(t * 41 + 2); v[K.pR] += a * .7 * s(t * 49); v[K.pL] += a * .7 * s(t * 44 + 1); }
}
// maneja los huesos de un cuerpo que no es de persona. Entra desde como esté y, al salir, el que manda siempre sigue desde donde quedó
export class Titere {
  constructor(per) { this.per = per; this.an = new Animador(per); /* la cadera de cada criatura está a su altura */ this.an.tob += per.H[0].position.y - this.an.h0; this.an.h0 = per.H[0].position.y; this.P = new Pose(); this.q0 = per.H.map(() => new T.Quaternion()); this.p0 = V(); this.t = 9; this.d = .16; }
  toma(d = .16) { this.per.H.forEach((h, i) => this.q0[i].copy(h.quaternion)); this.p0.copy(this.per.H[0].position); this.t = 0; this.d = d; this.an.difT = 9; this.an.pide = 0; for (const l of 'RL') this.an.gi[l].ok = this.an.gi[l].cok = false; }
  // f(P, an) escribe la pose
  poner(dt, f) {
    const an = this.an, H = this.per.H, P = this.P; an.la = [H[B.foreL].position.length(), H[B.handL].position.length(), H[B.foreR].position.length(), H[B.handR].position.length()]; an.t += dt; P.v.fill(0); f(P, an); an.aplicar(P, dt, null);
    if (this.t < this.d) { this.t += dt; const w = smooth(0, this.d, this.t); for (let i = 0; i < 24; i++) H[i].quaternion.copy(_q.copy(this.q0[i]).slerp(H[i].quaternion, w)); H[0].position.lerpVectors(this.p0, _v.copy(H[0].position), w); }
  }
  // le devuelve el cuerpo al que lo maneja siempre (CuerpoBen o CuerpoPur) sin que salte
  suelta(c) { const H = this.per.H; for (let i = 0; i < 24; i++) c.q[i].copy(H[i].quaternion); c.y = H[0].position.y; c.ok = true; }
}
const _q = new T.Quaternion(), _v = V(); void lerp;
