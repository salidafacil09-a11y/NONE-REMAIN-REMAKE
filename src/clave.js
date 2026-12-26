// Golpes por claves: los que no entran en un tajo o una estocada (giros enteros, saltos, molinetes, patadas). Se describen como una
// coreografía: qué hace cada parte del cuerpo en cada momento, y el arma gira en un plano que puede ir cambiando
//   K       [segundo, { m mano derecha · n plano en el que gira el arma (su normal) · a ángulo en ese plano (grados; 0 = al frente, puede
//           pasar de 360) · s y zL dónde agarra cada mano en la vara · ca cadera · gc giro de cadera · co torso · L mano izquierda suelta
//           · ag 1 si la izquierda va en el arma · gi cuánto giró el cuerpo entero (grados) · wf 1: los pies van con el cuerpo · fR fL
//           [x, alto, z, punta (rad), giro y ladeo (grados)] · Rb Re y Lb Le: hacia dónde quedan pulgar y dedos de cada mano sin arma }]
//   av      [segundo, metros que avanzó]
//   pasos   [pie, desde, hasta, x, z, giro (grados), alto]: dónde cae cada pie, contado desde el cuerpo en el momento en que pisa
//   vent    [desde, hasta, cuánto pega, { cosas de esa ventana }]: cuándo lastima. Cada ventana puede volver a pegarle al mismo. Sin arma,
//           con qué: mano 'L' 'R' 'LR' · codo · pie 'L' 'R' (1: los dos juntos)
// Ojo con el plano: con la normal (0,-1,0) el arma barre de izquierda a derecha; con (1,0,0) baja de frente; con (0,1,0), al revés
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { curva } from './rodar.js';
import { angDiff, clamp, lerp, sat } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _n = V(), _u = V(), _w = V(), _b = V(), _e = V(), _f = V(), GR = Math.PI / 180, S = (x) => { x = sat(x); return x * x * (3 - 2 * x); };
const CAN = { ca: [K.ca, 3], gc: [K.gc, 3], co: [K.co, 3], cz: [K.cz, 2], m: [K.mR, 3], L: [K.mL, 3], eR: [K.eR, 3], eL: [K.eL, 3], ag: [K.ag, 1], dL: [K.dL, 1], dR: [K.dR, 1] };
export function clave(o) {
  const C = o.C = {}; for (const [t, k] of o.K) for (const n in k) (Array.isArray(k[n]) ? k[n] : [k[n]]).forEach((x, i) => { (C[n + i] = C[n + i] || []).push([t, n === 'a' || n === 'gi' ? x * GR : x]); });
  o.tipo = 'clave'; o.vent = (o.vent || []).map(([a, b, f = 1, x = {}]) => ({ a, b, f, ...x })); if (o.vent.length) { o.t0 = o.t0 ?? o.vent[0].a; o.t1 = o.t1 ?? o.vent[o.vent.length - 1].b; } if (o.entra) o.t3 = Math.max(o.entra.t[1], o.vent[o.vent.length - 1].a); o.av = o.av || [[0, 0]]; o.paso = o.av[o.av.length - 1][1]; o.ref = V(...(o.ref || [0, 0, 1])); o.f = o.f || 1;
  o.P = { R: [], L: [] }; for (const [l, t0, t1, x, z, g = 0, h = .05] of o.pasos || []) o.P[l].push({ t0, t1, x, z, g: g * GR, h }); return o;
}
// lo mismo, más lento o más rápido (v > 1: tarda más)
export function escala(G, v) { if (v === 1) return G; for (const n in G.C) G.C[n] = G.C[n].map(([t, x]) => [t * v, x]); G.vent = G.vent.map((w) => ({ ...w, a: w.a * v, b: w.b * v })); G.av = G.av.map(([t, x]) => [t * v, x]); for (const l of 'RL') G.P[l] = G.P[l].map((p) => ({ ...p, t0: p.t0 * v, t1: p.t1 * v })); if (G.ev) G.ev = G.ev.map(([t, ...x]) => [t * v, ...x]); for (const n of ['dur', 't0', 't1', 't2', 'espera', 'piso', 'mezcla']) if (G[n]) G[n] *= v; return G; }
const q = (G, n, t, d = 0) => { const L = G.C[n]; return L ? curva(L, t) : d; };
export const canal = q;
export const giroCuerpo = (G, t) => q(G, 'gi0', t);
export const avance = (G, t) => curva(G.av, t);
// lo que lleva caminado el cuerpo: el paso del golpe y, si se tira encima del otro (entra), la distancia que tuvo que cubrir
export const andado = (G, g, t) => avance(G, t) * g.kA + (g.ent ? g.ent * S((t - G.entra.t[0]) / (G.entra.t[1] - G.entra.t[0])) : 0);
// hacia dónde apunta el arma en el momento t
export function rumbo(G, t, o) { _n.set(q(G, 'n0', t), q(G, 'n1', t), q(G, 'n2', t)).normalize(); _u.copy(G.ref).addScaledVector(_n, -G.ref.dot(_n)).normalize(); _w.crossVectors(_n, _u); const a = q(G, 'a0', t); return o.copy(_u).multiplyScalar(Math.cos(a)).addScaledVector(_w, Math.sin(a)); }
// dónde está la punta (a l metros de la mano) en el momento t, en el espacio del cuerpo
export const punta = (G, t, l, o) => { rumbo(G, t, o).multiplyScalar(l); o.x += q(G, 'm0', t); o.y += q(G, 'm1', t); o.z += q(G, 'm2', t); return o; };
// de qué lado queda el filo: cuánto giró la hoja sobre sí misma (0 o media vuelta). Mira para donde va el próximo tajo, y si cambia de lado
// la muñeca la da vuelta de a poco mientras carga. fi: ya viene decidido
export function rolar(G, t) {
  if (G.fi) return G.fi > 0 ? 0 : Math.PI; if (G.ro === undefined) {
    const D = G.dur, h = .01, S_ = []; let mx = 0, sm = 1; for (let x = 0; x <= D; x += h) { const v = (q(G, 'a0', x + .02) - q(G, 'a0', x - .02)) / .04, a = Math.abs(v); if (a > mx) { mx = a; sm = Math.sign(v); } if (a > 7) { const u = S_[S_.length - 1], s = Math.sign(v); if (u && u.s === s) u.b = x; else S_.push({ a: x, b: x, s }); } }
    const f = (s) => (s > 0 ? 0 : Math.PI), L = [[0, f(S_.length ? S_[0].s : sm)]]; for (let i = 1; i < S_.length; i++) { const a = S_[i - 1].b, b = S_[i].a, m = (a + b) / 2, w = Math.max(.06, (b - a) / 2); L.push([Math.max(L[L.length - 1][0] + .001, m - w), f(S_[i - 1].s)], [m + w, f(S_[i].s)]); } G.ro = L.length > 1 ? L : L[0][1];
  } return typeof G.ro === 'number' ? G.ro : curva(G.ro, t);
}
// el pie que tiene que estirarse más de lo que da la pierna levanta el talón
export const falta = (P, j, l) => { const v = P.v, i = l === 'R', k = i ? K.pR : K.pL, y = v[K.gc], sx = i ? -.068 : .068, hx = v[K.ca] + sx * Math.cos(y), hz = v[K.ca + 2] - sx * Math.sin(y), hy = .912 + v[K.ca + 1], an = j.an, R = (an.lp[0] + an.lp[1]) * .988, d = Math.min(R * .97, Math.hypot(v[k] - hx, v[k + 2] - hz)); return hy - v[k + 1] - Math.sqrt(R * R - d * d); };
export const talon = (P, j, l) => { const v = P.v, i = l === 'R', k = i ? K.pR : K.pL, g = i ? K.gR : K.gL, le = Math.min(.15, falta(P, j, l)); if (le > 0) { v[k + 1] += le; v[g] = Math.max(v[g], Math.asin(Math.min(.98, le / .152))); v[i ? K.tR : K.tL] = -v[g] * .8; } };
const DE = { R: [[0, 1, 0], [0, 0, 1]], L: [[-.2, .9, .3], [-.1, .3, .9]] };
const palma0 = (G, l, t, o) => { const [B_, E_] = DE[l]; _e.set(q(G, l + 'b0', t, B_[0]), q(G, l + 'b1', t, B_[1]), q(G, l + 'b2', t, B_[2])); _f.set(q(G, l + 'e0', t, E_[0]), q(G, l + 'e1', t, E_[1]), q(G, l + 'e2', t, E_[2])); return giroMano(o, _e, _f); };
// hacia dónde mira una mano suelta. gira: entre dos claves muy distintas va por el camino corto (mezclando las direcciones se daba vuelta de golpe)
function palma(G, l, t, o) {
  if (G.gira && G.C[l + 'b0']) { const Z = G['z' + l] || (G['z' + l] = G.C[l + 'b0'].map(([x]) => [x, palma0(G, l, x, new T.Quaternion()).clone()])); let i = 1; while (i < Z.length && t >= Z[i][0]) i++; if (i < Z.length && t > Z[0][0]) { const a = Z[i - 1], b = Z[i]; if (Math.abs(a[1].dot(b[1])) < .74) return o.copy(a[1]).slerp(b[1], S((t - a[0]) / (b[0] - a[0]))); } } return palma0(G, l, t, o);
}
export function posarClave(G, t, P, an, j) {
  const v = P.v, g = j && j.golpe, A = an.arma; /* lo frenaron: el arma rebota y vuelve un poco por donde vino */ if (g && g.corte != null && !(A && A.vara)) { const u = t - g.tc; t = Math.max(G.t0 - .06, g.tc - .085 * Math.sin(Math.PI * .5 * sat(u / .085)) + .02 * sat((u - .09) / .08)); }
  for (const n in CAN) if (G.C[n + '0']) { const [k, m] = CAN[n]; for (let i = 0; i < m; i++) v[k + i] = q(G, n + i, t); }
  // ---- arma
  if (G.planta && t > G.planta.a && t < G.planta.b && g) apoyar(G, t, P, an, j, g); else if (G.C.a0) {
    rumbo(G, t, _b); if (A && A.vara) { an.palmaN.copy(_n); an.vara(P, _b, q(G, 's0', t), q(G, 'zL0', t, .3), 1 / 60); }
    // las demás: el filo mira hacia donde se mueve
    else { if (G.C.zL0) an.desliza = q(G, 'zL0', t); const s = rolar(G, t); _f.crossVectors(_n, _b); _e.copy(_f).multiplyScalar(Math.cos(s)).addScaledVector(_f.cross(_b), -Math.sin(s)); giroMano(P.R, _b, _e); }
  } else if (G.C.Rb0) palma(G, 'R', t, P.R);
  if (G.C.L0 && (G.gira || !(v[K.ag] > .98))) palma(G, 'L', t, P.L);
  // ---- cabeza: si el cuerpo gira, la mirada se queda en el blanco hasta que no da más y recién ahí pega la vuelta
  if (!G.C.cz0) { const gi = q(G, 'gi0', t); if (gi) { const x = Math.abs(gi) % (Math.PI * 2), s = Math.sign(gi); v[K.cz] = -s * curva(MIRA, x); } else v[K.cz] = clamp(-(v[K.gc] + v[K.co]) * .12, -.3, .3); v[K.cz + 1] = .06; }
  if (g) pies(G, t, P, an, j, g);
  // ---- en qué ventana está
  for (let i = 0; i < G.vent.length; i++) { const w = G.vent[i]; if (t >= w.a && t <= w.b) { if (g && g.v !== i) { g.v = i; g.w = w; g.dados.clear(); j.J.hit.ant = null; } return (t - w.a) / (w.b - w.a); } } return -1;
}
const MIRA = [[0, 0], [1.1, 1.0], [2.5, 1.15], [3.7, -1.05], [5.1, -.95], [6.2832, 0]];
function pies(G, t, P, an, j, g) {
  const v = P.v, esc = j.per.esc, gi = q(G, 'gi0', t), D = andado(G, g, t), c = Math.cos(gi), s = Math.sin(gi), cy = Math.cos(j.yaw), sy = Math.sin(j.yaw), F = an.pie, wf = q(G, 'wf0', t);
  for (const l of ['R', 'L']) {
    const i = l === 'R', k = i ? K.pR : K.pL, kg = i ? K.gR : K.gL, kt = i ? K.tR : K.tL; let [x, z, a] = g.f0[l], h = 0, in_ = 0;
    for (const p of G.P[l]) { const zz = andado(G, g, p.t1) / esc + p.z; if (t >= p.t1) { x = p.x; z = zz; a = p.g; } else if (t > p.t0) { const u = (t - p.t0) / (p.t1 - p.t0), e = S(u); x = lerp(x, p.x, e); z = lerp(z, zz, e); a = lerp(a, p.g, e); h = Math.sin(Math.PI * Math.pow(u, .85)) * p.h; in_ = Math.sin(Math.PI * u) * .35 * (1 - u); break; } else break; }
    const X = x, Z = g.ent ? clamp(z - D / esc, -.74, .74) : z - D / esc, bx = X * c - Z * s, bz = X * s + Z * c, n = l === 'R' ? 'fR' : 'fL';
    P.set(k, bx, an.tob + h, bz); P.set(kg, in_, clamp(angDiff(a, gi), -.95, .95)); v[kt] = -in_ * .5;
    // pies que van con el cuerpo (en el aire, barriendo el piso)
    if (wf > 0 && G.C[n + '0']) { v[k] = lerp(v[k], q(G, n + '0', t), wf); v[k + 1] = lerp(v[k + 1], an.tob + q(G, n + '1', t), wf); v[k + 2] = lerp(v[k + 2], q(G, n + '2', t), wf); v[kg] = lerp(v[kg], q(G, n + '3', t), wf); v[kg + 1] = lerp(v[kg + 1], q(G, n + '4', t) * GR, wf); v[kt] *= 1 - wf; const kr = i ? K.rR : K.rL; v[kr] = lerp(v[kr], q(G, n + '5', t) * GR, wf); /* en el aire la patada busca la altura del otro: cuanto más alto venías, más baja sale */ if (G.vuela && G.vent[0].pie === l && !g.piso) v[k + 1] -= clamp((j.pos.y - j.J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y, .1)) / esc - .24, 0, .62) * wf * sat((q(G, n + '1', t) - .40) * 2.5); }
    talon(P, j, l); const w = F[l], px = v[k] * esc, pz = v[k + 2] * esc; w.x = j.pos.x + px * cy + pz * sy; w.z = j.pos.z - px * sy + pz * cy; w.a = j.yaw + v[kg + 1]; w.t = 1; w.y = 0;
  } F.ok = true;
}
// la punta clavada en el piso: la vara va de ahí a la mano, y el cuerpo pasa por al lado
function apoyar(G, t, P, an, j, g) {
  const p = G.planta, v = P.v, esc = j.per.esc, D = andado(G, g, t), px = p.x, pz = (andado(G, g, p.t) + p.z * esc - D) / esc, L = p.l || .765; _b.set(v[K.mR] - px, v[K.mR + 1] - .01, v[K.mR + 2] - pz); const d = _b.length(); _b.multiplyScalar(1 / d); an.palmaN.set(0, 0, 0); an.vara(P, _b, d - L, q(G, 'zL0', t, .2), 1 / 60);
}
// arranca: guarda dónde están los pies (vistos desde el golpe) para que salgan de donde pisaban
export function empezarClave(j, g) { const F = j.an.pie, c = Math.cos(g.yaw), s = Math.sin(g.yaw), e = j.per.esc; g.f0 = {}; for (const l of ['R', 'L']) { const w = F[l], x = F.ok ? w.x - j.pos.x : 0, z = F.ok ? w.z - j.pos.z : 0, sg = l === 'L' ? 1 : -1; g.f0[l] = F.ok ? [(x * c - z * s) / e, (x * s + z * c) / e, angDiff(w.a, g.yaw)] : [sg * .1, 0, sg * .16]; const o = g.f0[l], d = Math.hypot(o[0], o[1]); if (d > .55) { o[0] *= .55 / d; o[1] *= .55 / d; } } g.v = -1; g.w = null; j.an.elige = true; }
