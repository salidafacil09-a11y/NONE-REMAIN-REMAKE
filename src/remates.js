// Remates: lo que le hacés al que se le rompió la postura y al que está tirado en el piso (los de la espalda siguen en remate.js).
// Cada uno es una escena corta con los dos cuerpos en la misma línea de tiempo. Las escenas están en rematespie.js, rematespiso.js y
// rematesbaston.js; acá está lo que las hace andar. Una escena:
//   n       nombre · T cuánto dura · D distancia entre los dos (número, o cuenta con el arma)
//   yo      [[segundo, movimiento, { c, v, a, b, mez, f }]]: qué hace el que remata. El movimiento es un número (ese golpe del arma), el
//           nombre de un golpe especial o una coreografía suelta (gestos.js). c: en qué segundo de la escena tiene que pegar · v velocidad
//           a, b: desde y hasta qué momento del movimiento (en b se queda quieto) · mez: cuánto tarda en pasar de uno al otro
//   via     [[segundo, vuelta alrededor (grados; por el lado contrario al de la cámara), arrimarse (m, menos es más cerca), giro propio (grados), costado, alto]]
//   pasos   como en clave.js. Los golpes del arma ya traen los suyos
//   el      cuerpo de la víctima (victima.js) · elvia [[segundo, costado, para atrás, giro, alto]] · tb [[segundo, cuánto tiembla]]
//   clava   { h hueso, p corrimiento, k [[segundo, cuánto entra (m)]], d [[segundo, x, y, z]] hacia dónde, w [[segundo, peso]] }. Con la vara
//           atravesada, en vez de k va s: qué parte (metros desde la mano) queda apoyada ahí
//   pega    [{ t, h, p, l (a lo largo de la hoja, 0-1), a, d, m }]: en ese instante el arma (o la mano m) pasa justo por ese lugar
//   patea   lo mismo con un pie: { t, h, p, m: 'R' }
//   agarra  [{ m mano, h, p, b, f, w }]: apoya una mano en el cuerpo del otro · toma [{ l, s, w }]: la víctima se agarra del arma
//   planta  { a, b, x, z }: entre esos segundos la punta de abajo de la vara queda clavada en el piso, en ese lugar de la escena
//   ensarta { a, b, h, s }: entre esos segundos la víctima cuelga del arma (por ese hueso, a s metros de la mano)
//   ev      [[segundo, qué, ...]] (EVENTO) · mata: en qué segundo se le va la vida
//   cae     [segundo, x, y, z, fuerza, hueso, sube]: desde ahí el cuerpo es un muñeco de trapo
//   cam     [[segundo, ángulo (0 atrás del que remata, 90 de costado), distancia, alto, a qué alto mira, lente, a cuál de los dos (0-1)]]
//   piso    'lado' | 'pies' | 'libre': de qué lado del caído se para · en: a qué parte apunta (metros desde la cadera hacia la cabeza)
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { posarGolpe } from './armas.js';
import { canal, falta, giroCuerpo, rolar, rumbo, talon } from './clave.js';
import { B } from './esqueleto.js';
import { curva } from './rodar.js';
import { FUEGO, tactoGolpe, vibra } from './tacto.js';
import { posarCuerpo, vic, VP } from './victima.js';
import { angDiff, clamp, lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _e = {}, _s = {}, _q = new T.Quaternion(), _r = {}, GR = Math.PI / 180, nada = { mx: 0, my: 0 };
const CAT = { pie: {}, piso: {} }, CON = 2.7, CAI = 2.5;
export const suma = (en, fams, L) => { for (const f of fams) (CAT[en][f] = CAT[en][f] || []).push(...L); };
export const lista = (en, A) => CAT[en][A.fuego ? 'f' + A.tipo : A.fam] || [];
// ---------- ¿hay alguien abierto? ----------
// el que tiene la postura rota o está tirado, cerca y para el lado al que se mira (al fijado se lo busca en cualquier lado)
export function abierto(j) {
  const J = j.J, A = j.A; if (A.clase !== 'cuerpo' && A.clase !== 'manos' && !(A.fuego && !j.apunta) || !j.suelo || j.ocupado || j.rem || j.muerto) return null; let b = null, m = 1e9; for (const e of J.enem.L) {
    if (!e.on) continue; const en = e.vencido && e.vencido() ? 'pie' : e.caido && e.caido() ? 'piso' : null; if (!en) continue; const x = e.pos.x - j.pos.x, z = e.pos.z - j.pos.z, d = Math.hypot(x, z), a = Math.abs(angDiff(Math.atan2(x, z), j.yaw)), f = J.fij.q === e; if (d > (en === 'pie' ? CON : CAI) || Math.abs(e.pos.y - j.pos.y) > .55 || !f && a > (d < 1.6 ? 2.5 : 1.35)) continue; const s = d + a * .5 - (f ? 2 : 0); if (s < m && libre(J, j.pos, e.pos)) { m = s; b = { e, en }; } } return b;
}
export const libre = (J, a, b) => { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z); if (l < .5) return true; J.mundo.fis.rayo(_a.set(a.x, a.y + .65, a.z), _b.set(x / l, 0, z / l), l - .2, .05, false, _r); return !_r.hit; };
// ---------- elegir ----------
// no repite el último que salió con esa arma. En el piso prefiere el que le queda más a mano
function elegir(j, e, en, nom) {
  const L = lista(en, j.A).filter((r) => !(r.no && r.no.includes(e.tipo)) && (!nom || r.n === nom) && (!j.A.fuego || (r.bala ? j.balas > 0 : !(j.balas > 0) || nom))); if (!L.length) return null; const u = j.uRem || (j.uRem = {}), k = en + (j.A.fam || j.A.tipo); let C = L.length > 1 && !nom ? L.filter((r) => r.n !== u[k]) : L;
  if (en === 'piso' && C.length > 1) { C = C.map((r) => [giroPiso(j, e, r).falta + Math.random() * .9, r]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); C.length = 1; } const R = C[(Math.random() * C.length) | 0]; u[k] = R.n; return R;
}
// el caído está a lo largo de un eje: hacia dónde le queda la cabeza y desde qué lado conviene entrar
function giroPiso(j, e, R) {
  const h = e.yaw + (e.boca < 0 ? Math.PI : 0), en = (R.en ?? .30) * Math.max(1, e.per.esc / 1.14), x = e.pos.x + Math.sin(h) * en, z = e.pos.z + Math.cos(h) * en, a = Math.atan2(x - j.pos.x, z - j.pos.z), r = angDiff(a, h), s = Math.sign(r) || 1, A = Math.abs(r), q = R.piso === 'pies' ? clamp(A, 0, .40)  : R.piso === 'lado' ? clamp(A, 1.05, 2.0) : clamp(A, .80, 2.2); return { x, z, yaw: h + s * q, falta: Math.abs(A - q), lad: s };
}
// ---------- armado (una sola vez por arma) ----------
const contacto = (G) => { if (G.tc != null) return G.tc; if (G.tipo === 'clave' && G.C.a0 && G.vent.length && !G.vent[0].pie) { let m = 1e9, r = G.t0; for (let i = 0; i <= 40; i++) { const t = lerp(G.t0, G.t1, i / 40), x = Math.abs(canal(G, 'a0', t)); if (x < m) { m = x; r = t; } } return r; } return G.vent && G.vent.length ? lerp(G.vent[0].a, G.vent[0].b, .55) : G.t1 ?? .2; };
function armar(R, A) {
  const Z = A.rem || (A.rem = {}); if (Z[R.n]) return Z[R.n]; const P = R.yo.map(([t0, g, o = {}]) => { const G = typeof g === 'number' ? A.golpes[Math.min(g, A.golpes.length) - 1] : typeof g === 'string' ? A.esp[g] : typeof g === 'function' ? g(A) : g; if (typeof g !== 'number' && typeof g !== 'string') G.gira = 1; return { t0, G, tc: o.tc ?? contacto(G), c: o.c, v: o.v ?? 1, a: o.a ?? 0, b: o.b ?? 99, mez: o.mez ?? .13, pies: o.pies ?? typeof g !== 'object' }; });
  const Q = { R: [], L: [] }; for (const [l, t0, t1, x, z, g = 0, h = .05, tr] of R.pasos || []) Q[l].push({ t0, t1, x, z, g: g * GR, h, tr });
  // los pasos que ya trae cada golpe del arma, corridos a su lugar en la escena
  P.forEach((p, i) => { if (!p.pies || !p.G.P) return; const f = P[i + 1] ? P[i + 1].t0 : R.T, u = (t) => (p.c != null ? p.c + (t - p.tc) / p.v : p.t0 + (t - p.a) / p.v); for (const l of 'RL') for (const s of p.G.P[l]) { const a = u(s.t0); if (a >= p.t0 - .03 && a < f - .03) { const b = u(s.t1); /* si la escena ya tiene un paso para ese pie en ese momento, manda la escena */ if (!Q[l].some((o) => !o.base && o.t0 < b && o.t1 > a)) Q[l].push({ t0: a, t1: b, x: s.x, z: s.z, g: s.g, h: s.h, base: 1 }); } } });
  // un pie no da dos pasos a la vez: el segundo espera a que apoye el primero
  for (const l of 'RL') { Q[l].sort((a, b) => a.t0 - b.t0); for (let i = 1; i < Q[l].length; i++) { const a = Q[l][i - 1], b = Q[l][i]; if (b.t0 < a.t1) { if (b.t1 - a.t1 > .09) b.t0 = a.t1; else { a.t1 = Math.max(a.t0 + .06, b.t0); if (a.t1 > b.t0) { b.t0 = a.t0; Q[l].splice(i - 1, 1); i--; } } } } }
  const W = R.via || [[0, 0, 0, 0]], ch = (i, k = 1) => W.map((w) => [w[0], (w[i] || 0) * k]), E_ = R.elvia || [[0, 0, 0, 0]], eh = (i, k = 1) => E_.map((w) => [w[0], (w[i] || 0) * k]), CM = R.cam || [[0, 48, 2.3, 1.40, 1.05, 52, .5], [.45, 70, 2.0, 1.20, 1.0, 48, .55], [R.T, 58, 2.3, 1.35, 1.0, 52, .6]];
  return Z[R.n] = { P, Q, f: ch(1, GR), r: ch(2), g: ch(3, GR), x: ch(4), y: W.some((w) => w[5]) ? ch(5) : null, ex: eh(1), ez: eh(2), eg: eh(3, GR), ey: eh(4), D: typeof R.D === 'function' ? R.D(A) : R.D, cam: [1, 2, 3, 4, 5, 6].map((i) => CM.map((w) => [w[0], w[i]])), clava: R.clava ? [].concat(R.clava) : [] };
}
// si estaba boca abajo: lo mismo, pero cada golpe le entra por la espalda. Se arma solo con los golpes de la escena
const PEGAN = ['pega', 'entra', 'corta', 'patea', 'tiro'], L3 = (a, b, w) => a.map((x, i) => lerp(x, b[i], w));
function alReves(R) { const Z = [[0, 'boca']], G_ = (R.ev || []).filter((e) => PEGAN.includes(e[1])); G_.forEach(([t, , , k = 1], i) => { const w = clamp(.30 + k * .55, 0, 1.15), s = i % 2 ? 1 : -1, A = VP.boca, S = VP.salta, u = Z[Z.length - 1][0]; if (t - .02 > u + .02) Z.push([t - .02, 'boca', { cz: [.35 * s, 1.30] }]); Z.push([Math.max(t, u + .01) + .055, 'boca', { ca: L3(A.ca, S.ca, w), gc: L3(A.gc, S.gc, w), co: [.12 * s * w, lerp(A.co[1], S.co[1], w), 0], cz: [.35 * s, lerp(A.cz[1], S.cz[1], w)], m: L3(A.m, S.m, w), L: L3(A.L, S.L, w), fR: L3(A.fR, S.fR, w), fL: L3(A.fL, S.fL, w) }]); const n = G_[i + 1]; if (!n || n[0] - t > .38) Z.push([t + .32, 'boca', { cz: [.35 * s, 1.36] }]); }); Z.push([Math.max(R.T, Z[Z.length - 1][0] + .1), 'boca']); return vic(Z, R.T); }
// cuándo entra el primer golpe: hasta ahí, el que está en el piso se puede salir
export const primero = (q) => q.R.pri ?? (q.R.pri = (q.R.ev.find((e) => PEGAN.includes(e[1])) || [q.R.mata])[0]);
const SUAVES = ['aire', 'silba', 'ropa', 'paso', 'filo'], TRABADO = .92;
const peso = (L, t) => (L ? sat(curva(L, t)) : 1);
// en qué movimiento está y en qué momento de ese movimiento
const pieza = (C, t) => { let i = C.P.length - 1; while (i > 0 && t < C.P[i].t0) i--; return i; }, dentro = (p, t) => Math.min(p.b, p.c != null ? Math.max(p.a, p.tc + (t - p.c) * p.v) : p.a + (t - p.t0) * p.v);
// ---------- empezar ----------
// j: el que remata (el jugador o un humano) · e: la víctima · o: { nom, v velocidad hasta que mata, d daño }
export function empezar(j, e, en, o = {}) {
  const W = j.R || j.J, A = j.A; /* la flecha que estaba por calzar ya está calzada */ if (A.tipo === 'arco' && !(j.balas > 0) && j.reserva > 0) { j.balas = 1; j.reserva -= 1; } const R = elegir(j, e, en, o.nom); if (!R) return false; j.tensa = 0; const C = armar(R, A); j.buf.golpe = 0; if (j.esq) j.finEsquive(); j.golpe = null; j.agachado = false; j.recarga = 0; j.combo = 0; j.cubre = false; j.vent = 0; j.rea.limpia();
  const q = j.rem = { R, C, en, q: e, de: j, W, t: 0, va: true, tv: 0, ip: -1, nev: 0, D: C.D + (en === 'pie' ? Math.max(0, e.per.esc - 1.13) * .45 : 0), v: o.v || 1, gira: 1, suelto: false, muerta: false, tipo: 'escena', T: R.T, chorros: [], S: [], S2: [], tiros: [], cx: 0, cz: 0, fp: {} };
  if (en === 'piso') { const g = giroPiso(j, e, R); q.ox = g.x; q.oz = g.z; q.yaw = g.yaw; q.by = e.yaw; } else { q.ox = e.pos.x; q.oz = e.pos.z; q.yaw = Math.atan2(e.pos.x - j.pos.x, e.pos.z - j.pos.z); q.by = q.yaw + Math.PI; } q.bx = e.pos.x; q.bz = e.pos.z; q.oy = e.pos.y; q.rev = en === 'piso' && e.boca > 0; q.el = q.rev ? R.elB || (C.elB || (C.elB = alReves(R))) : R.el;
  q.d = o.d ?? e.cuantoRemate(A); j.pelea = 4; j.an.elige = true; j.tInv = Math.max(j.tInv, 1); e.expone(q); lugar(q, 0, _s); q.fal = Math.hypot(_s.x - j.pos.x, _s.z - j.pos.z); if (q.fal < 1.65) arranca(j, q); else { j.an.cambio(.14); W.son.sonar('ropa', .9, 1, j.pos, .05); } if (!j.npc || e.jugador) camara(W, j, q); return true;
}
// llegó a su lugar: guarda desde dónde sale cada pie y larga la escena
function arranca(j, q) { q.va = false; q.p0 = [j.pos.x, j.pos.z, j.yaw]; q.ent = clamp(q.fal / 4.6, .12, .36); /* de lejos el reloj arranca antes de cero: para el primer golpe ya llegó */ q.t = q.te = -Math.max(0, q.ent - .20); q.f0 = {}; /* venía de lejos: el pie que la escena deja quieto también acompaña con un paso */ q.Q = q.C.Q; if (q.fal > .46) { q.Q = {}; const pr = (l) => (q.C.Q[l][0] ? q.C.Q[l][0].t0 : 9), a = q.te, b = a + q.ent, le = q.fal > .85 ? pr('R') >= pr('L') ? 'R' : 'L' : ''; for (const l of ['R', 'L']) { const L = q.C.Q[l], s = l === 'L' ? 1 : -1, N = []; if (l === le) N.push({ t0: a, t1: Math.min(a + q.ent * .50, pr(l) - .01), x: .10 * s, z: -.44 * q.fal / j.per.esc, g: .1 * s, h: .09 }); if (pr(l) > .24) N.push({ t0: l === le ? a + q.ent * .66 : a + .07, t1: Math.min(pr(l) - .01, b + .06), x: .125 * s, z: -.12, g: .3 * s, h: .06 }); q.Q[l] = [...N, ...L]; } } const F = j.an.pie, c = Math.cos(j.yaw), n = Math.sin(j.yaw); for (const l of ['R', 'L']) { const w = F[l], s = (l === 'L' ? .11 : -.11) * j.per.esc; q.f0[l] = F.ok && Math.hypot(w.x - j.pos.x, w.z - j.pos.z) < .7 ? [w.x, w.z, w.a] : [j.pos.x + s * c, j.pos.z - s * n, j.yaw]; } j.vel.x = j.vel.z = 0; j.an.cambio(.15); }
// dónde tiene que estar el que remata en el segundo t (en el mundo). f: hacia dónde mira · g: cuánto gira de más
function lugar(q, t, o) { const C = q.C, y = q.yaw + curva(C.f, t) * q.gira, r = q.D + curva(C.r, t), x = curva(C.x, t), c = Math.cos(y), s = Math.sin(y); o.x = q.ox - s * r + c * x + q.cx; o.z = q.oz - c * r - s * x + q.cz; o.f = y; o.g = curva(C.g, t); return o; }
// si el otro es más grande (o quedó corrido) y el golpe no llega, el paso que falta lo da el cuerpo entero
function acerca(j, q, t, dt) {
  const C = q.C, R = q.R, A = j.A, esc = j.per.esc; if (!q.met) q.met = [...(R.pega || []).map((c, n) => ({ c, t: c.t, mx: c.mx || .34, s: () => q.S[n] || (q.S[n] = sitio(C, A, c)) })), ...(R.patea || []).map((c, n) => ({ c, t: c.t, mx: c.mx || .42, s: () => q.S2[n] || (q.S2[n] = suela(C, c, c.m || 'R', j.an)) })), ...C.clava.map((c) => ({ c, t: c.w[1][0] + .04, mx: .36 }))].sort((a, b) => a.t - b.t);
  const z = q.met.find((o) => t < o.t); if (!z || z.t - t > .45) return; const p = C.P[pieza(C, z.t)], G = p.G, tl = dentro(p, z.t), o = lugar(q, z.t, _e), y = o.f + o.g + (G.C && G.C.gi0 ? giroCuerpo(G, tl) : 0), c = Math.cos(y), s = Math.sin(y); punto(q, z.c); const wx = (_a.x - o.x) / esc, wz = (_a.z - o.z) / esc; _a.set(wx * c - wz * s, (_a.y - j.pos.y) / esc, wx * s + wz * c);
  if (z.s) _a.sub(z.s()); else { const k = z.c; if (k.d) _b.set(curva(ej(k, 0), z.t), curva(ej(k, 1), z.t), curva(ej(k, 2), z.t)).normalize(); else if (G.C && G.C.a0) rumbo(G, tl, _b); else return; if (!(G.C && G.C.m0)) return; _a.addScaledVector(_b, -(k.s ?? hastaPunta(A, G, tl) - curva(k.k, z.t))); _a.x -= canal(G, 'm0', tl); _a.y -= canal(G, 'm1', tl); _a.z -= canal(G, 'm2', tl); }
  const h = Math.hypot(_a.x, _a.z), al = z.mx * .9, k = h - Math.sqrt(Math.max(0, al * al - _a.y * _a.y)); if (k < .02) return; const w = Math.min(1, dt / Math.max(z.t - t - .04, dt) * 1.5) * k / h * esc; q.cx += (_a.x * c + _a.z * s) * w; q.cz += (_a.z * c - _a.x * s) * w;
}
// ---------- un paso ----------
export function andar(j, dt, cam) {
  const q = j.rem, R = q.R, C = q.C, F = j.J.mundo.fis; j.an.frena = true; const e = q.q, W = q.W, f = cam.yaw, M = { apu: false, apT: false, corre: false, agv: false, fx: Math.sin(f), fz: Math.cos(f) }; j.tTiro += dt; j.vy = 0; j.lento = 0; j.pelea = 2; j.tInv = Math.max(j.tInv, .35); j.corre = j.apu = j.apT = j.trote = j.escucha = false; j.suelo = true;
  // la víctima se fue por otro lado (la mató otra cosa, se soltó): no hay más escena
  if (!q.suelto && (!e.on || e.rm !== q)) { termina(j, q, true); return; }
  if (q.va) {
    q.tv += dt; lugar(q, 0, _s); const x = _s.x - j.pos.x, z = _s.z - j.pos.z, d = Math.hypot(x, z) || 1e-3, v = Math.min(7.4, d / Math.max(dt, 1e-3)); F.mover(j.pos, x / d * v * dt, z / d * v * dt, .2, j.alto, .3); j.vel.x = x / d * v; j.vel.z = z / d * v; j.pos.y = lerp(j.pos.y, F.piso(j.pos.x, j.pos.z, j.pos.y + .1, .3), 1 - Math.exp(-dt * 18)); j.yaw += angDiff(d > .35 ? Math.atan2(x, z) : _s.f, j.yaw) * (1 - Math.exp(-dt * 20)); j.posar(dt, nada, cam, { ...M, corre: true }); if (j.an.pisada) W.son.paso(j, 1); j.an.pisada = null; q.fal = d; if (d < .20 || q.tv > .50) arranca(j, q); return;
  }
  /* le erró: el arma quedó clavada en la tierra y le cuesta sacarla */ if (q.choco) { q.tc += dt; if (q.tc > (q.justo ? .40 : TRABADO)) { termina(j, q, true); return; } }
  const t = q.t = q.choco ? Math.min(q.t + dt * .3, q.choco + .14) : q.t + dt * (q.v !== 1 && t0(q) ? q.v : 1); if (!q.errado && !q.suelto && e.per.esc > 1.2) acerca(j, q, t, dt); lugar(q, t, _s); let X = _s.x, Z = _s.z, Y = _s.f + _s.g; const i = pieza(C, t), p = C.P[i]; if (p.G.C && p.G.C.gi0) Y += giroCuerpo(p.G, dentro(p, t)); if (t < q.te + q.ent) { const w = smooth(q.te, q.te + q.ent, t); X = lerp(q.p0[0], X, w); Z = lerp(q.p0[1], Z, w); Y = q.p0[2] + angDiff(Y, q.p0[2]) * w; }
  F.mover(j.pos, X - j.pos.x, Z - j.pos.z, .16, j.alto, .35); j.vel.x = j.vel.z = 0; j.yaw = Y; const y = C.y ? curva(C.y, t) : 0, g = F.piso(j.pos.x, j.pos.z, (q.py ?? j.pos.y) + .2, .3); q.py = q.py == null ? j.pos.y : lerp(q.py, g, 1 - Math.exp(-dt * 16)); j.pos.y = q.py + y; j.suelo = y < .03;
  /* apuntando de verdad: la pose la pone el mismo código que cuando se apunta */ if (p.G.tipo === 'mira') { M.apu = M.apF = true; const a = hueso(e, p.G.h, p.G.p, _a); j.pitF = clamp(Math.atan2(a.y - j.pos.y - (1.25 - (q.baja || 0)) * j.per.esc, Math.max(.25, Math.hypot(a.x - j.pos.x, a.z - j.pos.z) - .05)), -1.25, .7); }
  /* el arco: tira de la cuerda mientras apunta y, ya soltada la flecha, busca otra */ if (j.A.tipo === 'arco') { j.tensa = p.G.tipo === 'mira' && j.balas > 0 && !q.salio ? Math.min(1, j.tensa + dt / (p.G.tira || .8) * (t - p.t0 > .16 ? 1 : 0)) : Math.max(0, j.tensa - dt * 5); if (j.recarga > 0) j.carga(dt, nada); else if (j.balas <= 0 && j.reserva > 0 && j.tTiro > .25) j.recargar(); } if (j.casq && j.tTiro >= j.casq.casT) j.expulsa(); for (const z of q.tiros) if (!z.ya && t >= z.t) { z.ya = true; EVENTO.tiro(q, j, z.h, .55, 0, true); }
  if (!q.suelto) { const x = curva(C.ex, t), z = curva(C.ez, t), c = Math.cos(q.yaw), s = Math.sin(q.yaw); e.lleva(q.bx + x * c + z * s, q.bz - x * s + z * c, q.by + curva(C.eg, t), dt, curva(C.ey, t)); }
  j.posar(dt, nada, cam, M); j.an.pisada = null;
  for (const L = R.ev || []; q.nev < L.length && t >= L[q.nev][0]; q.nev++) { const v = L[q.nev]; if (q.errado) { if (PEGAN.includes(v[1])) { if (!q.choco) { q.choco = t; q.tc = 0; EVENTO.piso(q, j, 1.1); } } else if (SUAVES.includes(v[1])) EVENTO[v[1]](q, j, v[2], v[3], v[4]); continue; } EVENTO[v[1]] && EVENTO[v[1]](q, j, v[2], v[3], v[4]); } for (const c of q.chorros) if (t < c.t) { c.a = (c.a || 0) + dt * c.k; for (; c.a >= 1; c.a--) e.sangra(hueso(e, c.h, c.p, _a), dirF(q, _b, c.d[0], c.d[1], c.d[2]), 3, true); }
  if (!q.muerta && !q.errado && t >= R.mata) { q.muerta = true; j.contra = 0; W.hit.log(e.nombre, R.n, q.d); if (!j.npc) { W.hit.ultQ = e; W.hit.tUlt = W.hit.t; W.ui.marca(true); } e.remata(q); }
  if (!q.suelto && R.cae && t >= R.cae[0]) { const [, x, yy, z, fu, h, up] = R.cae; q.suelto = true; e.sueltaRemate(q, { dir: dirF(q, V(), x, yy, z).normalize(), f: j.A.fuego && fu > 9 ? fu * clamp((FUEGO[j.A.id] || {}).emj / 7.5 || .6, .55, 1.15) : fu, p: h ? hueso(e, h, null, V()) : null, sube: up || 0, tipo: 'remate', arma: j.arma }); }
  if (t >= R.T) termina(j, q);
}
const t0 = (q) => q.t < (q.q.jugador ? primero(q) : q.R.mata);
function termina(j, q, corta) { const W = q.W; j.rem = null; if (j.dueno) j.dueno.ulRem = q; j.an.cambio(corta ? .26 : .22); j.suelo = true; j.tCombo = 9; j.uRod = false; j.tInv = Math.max(j.tInv, .45); if (!j.npc) { W.cam.ty = j.yaw; W.cam.tp = -.08; W.cam.tMan = 0; if (corta) W.cam.corta(4); } }
// una dirección dada en la escena (x izquierda, y arriba, z hacia la víctima), en el mundo
const dirF = (q, o, x, y, z) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return o.set(x * c + z * s, y, -x * s + z * c); };
const punto = (q, c) => { if (q.errado) { /* ya no está ahí: el golpe va al lugar donde estaba */ const p = q.pt && q.pt.get(c); return p ? _a.copy(p) : _a.set(q.ox, q.oy + .10, q.oz); } if (q.rev && c.p) hueso(q.q, c.hB || c.h, [c.p[0], c.p[1], -c.p[2]], _a); else hueso(q.q, c.h, c.p, _a); if (q.q.jugador) { const M = q.pt || (q.pt = new Map()), p = M.get(c); if (p) p.copy(_a); else M.set(c, _a.clone()); } return _a; };
export const hueso = (e, h, p, o) => { o.set(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0); return o.applyMatrix4(e.per.H[B[h]].matrixWorld); };
// del mundo al cuerpo de j (en su medida)
const adentro = (j, o) => { const c = Math.cos(j.yaw), s = Math.sin(j.yaw), e = j.per.esc, x = (o.x - j.pos.x) / e, z = (o.z - j.pos.z) / e; return o.set(x * c - z * s, (o.y - j.pos.y) / e, x * s + z * c); };
// ---------- la pose del que remata ----------
// largo del arma desde la mano hasta la punta
const hastaPunta = (A, G, t) => (A.vara ? .775 - canal(G, 's0', t) : A.hoja ? A.hoja[1][1] : 0);
export function posar(j, P) {
  const q = j.rem, R = q.R, C = q.C, t = q.t, an = j.an, v = P.v, A = j.A, e = q.q, i = pieza(C, t), p = C.P[i], G = p.G, tl = dentro(p, t); if (G.tipo === 'mira') { if (i !== q.ip) { if (q.ip >= 0) an.cambio(p.mez + .05); q.ip = i; } pies(j, q, t, P, G, tl); if (G.pisa) { const w = smooth(p.t0 - .05, p.t0 + .10, t) * (1 - smooth(R.mata + .25, R.mata + .45, t)); if (w > 0) { hueso(e, G.pisa, [0, -.02, .10], _a); adentro(j, _a); v[K.pR] = lerp(v[K.pR], _a.x, w); v[K.pR + 1] = lerp(v[K.pR + 1], Math.max(an.tob, _a.y + .02), w); v[K.pR + 2] = lerp(v[K.pR + 2], _a.z, w); v[K.gR] = lerp(v[K.gR], -.05, w); v[K.gR + 1] = lerp(v[K.gR + 1], 0, w); v[K.ca + 1] += (G.y || 0) * w; v[K.ca + 2] += .03 * w; } } arreglos(j, q, P, G, tl); return; } an.ladea = 0; if (i !== q.ip) { if (q.ip >= 0) { an.cambio(p.mez); if (A.vara) an.elige = true; } q.ip = i; } if (A.L && !A.una) v[K.ag] = 1; else if (!A.fuego || G.C && G.C.L0) v[K.ag] = 0; posarGolpe(G, tl, P, an, undefined, undefined, null); if (G.C && G.C.dR0 == null && A.clase !== 'manos' && !A.fuego) v[K.dR] = 1.45;
  pies(j, q, t, P, G, tl); /* mira al otro */ if (!(G.C && G.C.cz0) && !(G.C && G.C.gi0)) { hueso(e, 'neck', null, _a); adentro(j, _a); const l = Math.hypot(_a.x, _a.z), w = R.nomira ? 0 : .75 * sat((_a.z + .25) * 3); v[K.cz] = lerp(v[K.cz], clamp(Math.atan2(_a.x, Math.max(_a.z, .1)), -.8, .8), w); v[K.cz + 1] = lerp(v[K.cz + 1], clamp(Math.atan2(1.42 + v[K.ca + 1] - _a.y, Math.max(l, .25)), -.5, .85), w); }
  { const z = R.planta; if (z && t > z.a && t < z.b && A.vara) { dirF(q, _a, z.x, 0, z.z); _a.x += q.ox; _a.z += q.oz; _a.y = q.oy + .01; adentro(j, _a); _b.set(v[K.mR], v[K.mR + 1], v[K.mR + 2]).sub(_a); const l = _b.length(); an.palmaN.set(0, 0, 0); an.vara(P, _b.multiplyScalar(1 / l), l - .775, canal(G, 'zL0', tl, .24), 1 / 60); } }
  arreglos(j, q, P, G, tl);
}
function arreglos(j, q, P, G, tl) {
  const R = q.R, C = q.C, t = q.t, an = j.an, v = P.v, A = j.A, e = q.q;
  // con un arma de fuego: el caño mira a ese hueso, esté donde esté la mano
  for (const c of R.encara || []) { const w = peso(c.w, t); if (w <= .001) continue; punto(q, c); adentro(j, _a); _b.set(_a.x - v[K.mR], _a.y - v[K.mR + 1], _a.z - v[K.mR + 2]).normalize(); _c.set(0, 1, 0).addScaledVector(_b, -_b.y); if (_c.lengthSq() < .02) _c.set(-1, 0, .3); giroMano(_q, _c.normalize(), _b); P.R.slerp(_q, w); }
  // la punta pasa por donde tiene que pasar: la mano se acomoda sola
  for (const c of C.clava) { const w = peso(c.w, t); if (w <= .001) continue; punto(q, c); adentro(j, _a); if (c.d) { _b.set(curva(ej(c, 0), t), curva(ej(c, 1), t), curva(ej(c, 2), t)).normalize(); if (A.vara) an.vara(P, _b, canal(G, 's0', tl), canal(G, 'zL0', tl, .3), 1 / 60); else { _c.set(...(c.e || [0, -.3, 1])); giroMano(_q, _b, _c); P.R.slerp(_q, w); } } else if (G.C && G.C.a0) rumbo(G, tl, _b); else continue; const l = c.s ?? hastaPunta(A, G, tl) - curva(c.k, t); _c.copy(_a).addScaledVector(_b, -l); v[K.mR] = lerp(v[K.mR], _c.x, w); v[K.mR + 1] = lerp(v[K.mR + 1], _c.y, w); v[K.mR + 2] = lerp(v[K.mR + 2], _c.z, w); }
  // el golpe da justo en ese lugar
  (R.pega || []).forEach((c, n) => { const w = smooth(c.t - (c.a || .16), c.t - .01, t) * (1 - smooth(c.t + (c.s ?? .03), c.t + (c.d || .18), t)); if (w <= .001) return; const S = q.S[n] || (q.S[n] = sitio(C, A, c)); punto(q, c); adentro(j, _a).sub(S); const l = _a.length(), mx = c.mx || .34; if (l > mx) _a.multiplyScalar(mx / l); const k = c.m === 'L' ? K.mL : K.mR; v[k] += _a.x * w; v[k + 1] += _a.y * w; v[k + 2] += _a.z * w; if (c.m === 'LR') { v[K.mL] += _a.x * w; v[K.mL + 1] += _a.y * w; v[K.mL + 2] += _a.z * w; } });
  (R.patea || []).forEach((c, n) => { const w = smooth(c.t - (c.a || .14), c.t - .01, t) * (1 - smooth(c.t + (c.s || .05), c.t + (c.d || .20), t)); if (w <= .001) return; const m = c.m || 'R', S = q.S2[n] || (q.S2[n] = suela(C, c, m, an)); punto(q, c); adentro(j, _a).sub(S); const l = _a.length(), mx = c.mx || .42; if (l > mx) _a.multiplyScalar(mx / l); const k = m === 'L' ? K.pL : K.pR; v[k] += _a.x * w; v[k + 1] = Math.max(an.tob, v[k + 1] + _a.y * w); v[k + 2] += _a.z * w; });
  // manos apoyadas en el otro
  for (const c of R.agarra || []) { const w = peso(c.w, t); if (w <= .001) continue; punto(q, c); adentro(j, _a); const L = c.m !== 'R', k = L ? K.mL : K.mR; v[k] = lerp(v[k], _a.x, w); v[k + 1] = lerp(v[k + 1], _a.y, w); v[k + 2] = lerp(v[k + 2], _a.z, w); if (c.b) { giroMano(_q, _b.set(...c.b), _c.set(...c.f)); P[L ? 'L' : 'R'].slerp(_q, w); } if (L) v[K.ag] *= 1 - w; v[L ? K.dL : K.dR] = lerp(v[L ? K.dL : K.dR], c.d ?? 1, w); }
}
const ej = (c, i) => (c.dd || (c.dd = [1, 2, 3].map((n) => c.d.map((w) => [w[0], w[n]]))))[i];
// por dónde pasa el arma (o la mano) en el instante del golpe, si nadie la corrige
function sitio(C, A, c) { const p = C.P[pieza(C, c.t)], G = p.G, t = dentro(p, c.t), o = V(); if (c.m === 'L') return o.set(canal(G, 'L0', t), canal(G, 'L1', t), canal(G, 'L2', t)); o.set(canal(G, 'm0', t), canal(G, 'm1', t), canal(G, 'm2', t)); if (c.o) return o.add(_d.set(c.o[0], c.o[1], c.o[2])); if (c.m || !G.C.a0 || !A.hoja) return o; rumbo(G, t, _d); const l = A.vara ? (c.l ?? .85) * .775 - canal(G, 's0', t) : lerp(A.hoja[0][1], A.hoja[1][1], c.l ?? .7); o.addScaledVector(_d, l); /* las que tienen la hoja de costado (hacha, pico, guadaña) */ const y = A.vara ? 0 : lerp(A.hoja[0][0], A.hoja[1][0], c.l ?? .7); if (y) o.addScaledVector(_c.set(canal(G, 'n0', t), canal(G, 'n1', t), canal(G, 'n2', t)).normalize().cross(_d), -y * Math.cos(rolar(G, t))); return o; }
function suela(C, c, m, an) { const p = C.P[pieza(C, c.t)], t = dentro(p, c.t), n = 'f' + m; return V(canal(p.G, n + '0', t), an.tob + canal(p.G, n + '1', t), canal(p.G, n + '2', t)); }
// los pies: cada uno queda clavado donde pisó hasta su próximo paso. Los que patean van con el cuerpo
function pies(j, q, t, P, G, tl) {
  const an = j.an, v = P.v, esc = j.per.esc, F = an.pie, cy = Math.cos(j.yaw), sy = Math.sin(j.yaw), wf = G.C && G.C.wf0 ? canal(G, 'wf0', tl) : 0; for (const l of ['R', 'L']) {
    const i = l === 'R', k = i ? K.pR : K.pL, kg = i ? K.gR : K.gL, kt = i ? K.tR : K.tL; let [x, z, a] = q.f0[l], h = 0, in_ = 0;
    for (const s of q.Q[l]) { if (t <= s.t0) break; const o = lugar(q, s.tr ?? s.t1, _e), c = Math.cos(o.f), n = Math.sin(o.f), X = o.x + (s.x * c + s.z * n) * esc, Z = o.z + (-s.x * n + s.z * c) * esc, A = o.f + s.g; if (t >= s.t1) { [x, z, a] = q.fp[l + s.t1] || (q.fp[l + s.t1] = [X, Z, A]); } else { const u = (t - s.t0) / (s.t1 - s.t0), w = u * u * (3 - 2 * u); x = lerp(x, X, w); z = lerp(z, Z, w); a += angDiff(A, a) * w; h = Math.sin(Math.PI * Math.pow(u, .85)) * s.h; in_ = Math.sin(Math.PI * u) * .35 * (1 - u); break; } }
    let ox = (x - j.pos.x) / esc, oz = (z - j.pos.z) / esc; const d = Math.hypot(ox, oz); if (d > .66) { ox *= .66 / d; oz *= .66 / d; } P.set(k, ox * cy - oz * sy, an.tob + h, ox * sy + oz * cy); { /* si el cuerpo da la vuelta entera, el pie lo acompaña sin cambiar de lado de golpe */ const d = angDiff(a, j.yaw), e = Math.abs(d); P.set(kg, in_, Math.sign(d) * Math.min(e, .95) * (1 - smooth(1.7, 3.1, e))); } v[kt] = -in_ * .5; const n = 'f' + l;
    if (wf > 0 && G.C[n + '0']) { v[k] = lerp(v[k], canal(G, n + '0', tl), wf); v[k + 1] = lerp(v[k + 1], an.tob + canal(G, n + '1', tl), wf); v[k + 2] = lerp(v[k + 2], canal(G, n + '2', tl), wf); v[kg] = lerp(v[kg], canal(G, n + '3', tl), wf); v[kg + 1] = lerp(v[kg + 1], canal(G, n + '4', tl) * GR, wf); v[kt] *= 1 - wf; const kr = i ? K.rR : K.rL; v[kr] = lerp(v[kr], canal(G, n + '5', tl) * GR, wf); }
  }
  /* apuntando, si la pierna no llega al piso baja la cadera con los brazos y todo */ if (G.tipo === 'mira') { const b = clamp(Math.max(falta(P, j, 'R'), falta(P, j, 'L')) - .025, 0, .24); q.baja = b; if (b) for (const k of [K.ca, K.mR, K.mL]) v[k + 1] -= b; }
  for (const l of ['R', 'L']) { const i = l === 'R', k = i ? K.pR : K.pL, kg = i ? K.gR : K.gL; talon(P, j, l); const w = F[l], px = v[k] * esc, pz = v[k + 2] * esc; w.x = j.pos.x + px * cy + pz * sy; w.z = j.pos.z - px * sy + pz * cy; w.a = j.yaw + v[kg + 1]; w.t = 1; w.y = 0; } F.ok = true;
}
// ---------- la pose del que lo recibe ----------
// para los que comparten el cuerpo del jugador va por suj.pose (sujeto.js); para los demás, por el Titere (victima.js)
export function poseVictima(q, P, an, cu) {
  const R = q.R, t = q.va ? 0 : q.t; an.frena = true; posarCuerpo(q.el, t, P, an, R.tb ? Math.max(0, curva(R.tb, t)) : 0); const O = q.de.objArma; if (!O) return; if (R.ensarta) cuelga(q, t, P, cu, O, R.ensarta); if (!R.toma || q.rev) return;
  for (const c of R.toma) { const w = peso(c.w, t); if (w <= .001) continue; _a.set(0, 0, c.s).applyMatrix4(O.matrixWorld); const e = cu.per.esc, y = cu.per.root.rotation.y, cy = Math.cos(y), sy = Math.sin(y), p = cu.per.root.position, x = (_a.x - p.x) / e, z = (_a.z - p.z) / e, k = c.l === 'R' ? K.mR : K.mL; P.v[k] = lerp(P.v[k], x * cy - z * sy, w); P.v[k + 1] = lerp(P.v[k + 1], (_a.y - p.y) / e, w); P.v[k + 2] = lerp(P.v[k + 2], x * sy + z * cy, w); }
}
// el cuerpo entero se corre hasta que ese hueso queda sobre el arma (se mide con el cuadro anterior: alcanza)
function cuelga(q, t, P, cu, O, z) {
  const w = smooth(z.a, z.a + .18, t) * (1 - smooth(z.b - .12, z.b, t)), o = q.off || (q.off = V()); if (w <= 0) { if (t > z.b) o.set(0, 0, 0); return; } cu.per.root.updateMatrixWorld(true); O.updateWorldMatrix(true, false); const e = cu.per.esc, y = cu.per.root.rotation.y, cy = Math.cos(y), sy = Math.sin(y); _a.set(0, 0, z.s).applyMatrix4(O.matrixWorld).sub(_b.setFromMatrixPosition(cu.per.H[B[z.h]].matrixWorld)); o.x += (_a.x * cy - _a.z * sy) / e * .7 * w; o.y += _a.y / e * .7 * w; o.z += (_a.x * sy + _a.z * cy) / e * .7 * w; o.clampLength(0, 1.5); for (const k of [K.ca, K.mR, K.mL, K.pR, K.pL]) { P.v[k] += o.x * w; P.v[k + 1] += o.y * w; P.v[k + 2] += o.z * w; }
}
// ---------- cámara ----------
// se para al costado que tenga lugar y sigue los puntos de la escena; no se pega a ninguno de los dos: queda entre medio
function camara(W, j, q) {
  const C = q.C, F = W.mundo.fis, y = q.yaw, c = Math.cos(y), s = Math.sin(y), mx = q.ox - s * q.D * .5, mz = q.oz - c * q.D * .5, lug = (l) => { let m = 9; for (const a of [.9, 1.35]) { F.rayo(_a.set(mx, q.oy + 1.2, mz), _b.set(-c * l * Math.sin(a) - s * Math.cos(a), .05, s * l * Math.sin(a) - c * Math.cos(a)), 2.5, .15, true, _r); m = Math.min(m, _r.hit ? _r.t : 2.5); } return m; }; let la = W.op.hombro === 'izq' ? -1 : 1; const l0 = lug(la); if (l0 < 1.9 && lug(-la) > l0 + .3) la = -la; /* si le da la vuelta, que sea por el lado de allá */ if (!q.R.derecho) q.gira = -la; const e = q.q; let bx = null, by = 0, bz = 0;
  W.cam.plano((o, dt) => { const t = q.va ? 0 : q.t, k = C.cam.map((L) => curva(L, t)), a = k[0] * GR, X = lerp(j.pos.x, e.pos.x, k[5]), Z = lerp(j.pos.z, e.pos.z, k[5]), w = bx == null ? 1 : 1 - Math.exp(-(dt || .016) * 7); bx = bx == null ? X : bx + (X - bx) * w; bz = bz == null ? Z : bz + (Z - bz) * w; by = w === 1 ? q.oy : lerp(by, q.oy, w); const sa = Math.sin(a) * k[1] * la, ca = Math.cos(a) * k[1]; o.p.set(bx - s * ca - c * sa, by + k[2], bz - c * ca + s * sa); o.m.set(bx, by + k[3], bz); o.f = k[4]; o.t = .22; }, 4.2, 3.0);
}
// ---------- lo que va pasando ----------
const AIRE = { katana: 'aire2', lanza: 'aire3', alabarda: 'aire2', guadana: 'aire2', cuchillo: 'aire3', punzon: 'aire3', punos: 'aire3', kung: 'aire3', baston: 'zumba' };
const EVENTO = {
  aire: (q, j, g = 1, k = 1) => q.W.son.sonar(AIRE[j.A.fam] || 'aire1', .85 * g, k * (j.A.fam === 'pesada' ? .75 : 1), j.pos, .15),
  // la hoja entra
  entra: (q, j, h = 'spine2', k = 1, d) => { const W = q.W, e = q.q, p = hueso(e, h, null, V()); W.son.sonar('corte', .9 * k, .95, p, .1); W.son.sonar('carne', .9 * k, .9, p, .1); W.son.sonar('golpeB', .6 * k, 1.05, p, .1); d = d || [0, .15, 1]; e.sangra(p, dirF(q, _b, d[0], d[1], d[2]), Math.round(15 * k), true); e.sangra(p, dirF(q, _b, -d[0] * .5, .35, -d[2] * .7), Math.round(8 * k)); golpea(q, j, .8 * k, .085 * k); e.seQueja && e.seQueja(k); },
  // corte largo que pasa
  corta: (q, j, h = 'neck', k = 1, d = [1, .2, .3]) => { const W = q.W, e = q.q, p = hueso(e, h, null, V()); W.son.sonar('corte', 1 * k, 1, p, .15); W.son.sonar('carne', .8 * k, 1, p, .1); dirF(q, _b, d[0], d[1], d[2]).normalize(); W.fx.tajo(p, _b, .7, e.mat === 'blanco'); e.sangra(p, _b, Math.round(20 * k), true); golpea(q, j, .7 * k, .07 * k); },
  // el corte que todavía no se nota: un hilo de luz y nada más
  tajo: (q, j, h = 'spine2') => { const W = q.W, p = hueso(q.q, h, null, V()), c = W.cam.pos, l = Math.hypot(c.x - p.x, c.z - p.z) || 1; p.x += (c.x - p.x) / l * .25; p.z += (c.z - p.z) / l * .25; dirF(q, _b, -.95, .10, .3).normalize(); for (let i = 0; i < 3; i++) W.fx.tajo(p, _b, 1.5, true); W.son.sonar('aire2', 1, 1.25, p, .4); W.son.sonar('filo', .7, 1.3, p, .5); W.cam.golpe(.18); vibra(W, 18); },
  silencio: (q) => q.W.son.aturde(.5),
  tension: (q, j) => { if (j.balas > 0) q.W.son.sonar('tension', .8, 1, j.pos, .05); },
  // aprieta el gatillo de verdad: gasta la bala, hace ruido, tira la vaina; la flecha queda clavada. guarda: cuántas tienen que quedar
  tiro: (q, j, h = 'head', k = 1, guarda = 0, sigue) => {
    const W = q.W, A = j.A, T_ = FUEGO[A.id], e = q.q; if (!(j.balas > guarda)) { if (!guarda && !sigue) W.son.tocar('seco'); return; } const p = hueso(e, h, h === 'head' ? [0, .06, .02] : [0, .02, .04], V()), o = V(j.pos.x, j.pos.y + 1.4 * j.per.esc, j.pos.z), d = V().subVectors(p, o).normalize();
    W.hit.tiro(j, { pos: o, dir: d, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y, -1, 1)), lej: 60 }, 1); j.balas--; j.nTiro++; j.tTiro = 0; q.salio = true; j.culata.v += T_.cul; j.casq = T_.cas ? T_ : null; j.tensa = 0; vibra(W, T_.vib); W.cam.golpe(clamp(T_.tr * .8, .06, .8)); W.cam.fk.v += T_.fov * 14;
    e.sangra(p, d, Math.round((A.perd > 1 ? 26 : 16) * k), true); e.sangra(p, V(-d.x, .45, -d.z), Math.round(8 * k)); if (h === 'head' && k > .9) W.son.sonar('hueso', .9, .8, p, .15); golpea(q, j, .8 * k, .05 * k); if (e.seQueja && k > .6) e.seQueja(k);
    if (A.auto && !sigue) for (let i = 1; i <= (A.son === 'llama' ? 14 : 3); i++) q.tiros.push({ t: q.t + i * Math.max(.05, A.cadencia), h }); },
  onda: (q, j) => { const W = q.W, p = hueso(q.q, 'spine2', null, V()); W.fx.anillo(_c.copy(j.pos), 2.2); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, c = Math.cos(q.yaw), s = Math.sin(q.yaw), v = 5.5; W.fx.mas(p.x, p.y, p.z, c * Math.cos(a) * v, Math.sin(a) * v, -s * Math.cos(a) * v, 1, .98, .92, .55, .05, .20, { cr: .6, fr: 2, k: 1 }); } W.cam.golpe(.4); },
  // el golpe siguió de largo y lo recibió la tierra: los anillos salen para afuera, uno detrás de otro
  temblor: (q, j) => { const W = q.W, p = V().copy(q.q.pos); hueso(q.q, 'spine2', null, p); p.y = W.mundo.fis.piso(p.x, p.z, j.pos.y + .3, .1, .05); W.fx.anillo(p, 3.2); W.fx.anillo(p, 2.2); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = .5 + Math.random() * .9; W.fx.mas(p.x + Math.cos(a) * r, p.y + .03, p.z + Math.sin(a) * r, Math.cos(a) * 1.6, 1.4 + Math.random() * 2.2, Math.sin(a) * 1.6, .34, .29, .22, 1, .018 + Math.random() * .03, .7, { gr: 9.5, k: 1, fr: .8 }); } W.cam.golpe(.55); vibra(W, 120); W.ruido(p, 14, j.arma); },
  // golpe sin filo
  pega: (q, j, h = 'chest', k = 1, d = [0, .1, 1]) => { const W = q.W, e = q.q, p = hueso(e, h, null, V()), t = tactoGolpe(j.A); W.son.golpeCuerpo(p, j.A, t, 1.1 * k, h === 'head', e); W.son.sonar('golpeB', .85 * k, .8, p, .15); if (k > .7) W.son.sonar('hueso', .8 * k, .85, p, .15); e.sangra(p, dirF(q, _b, d[0], d[1], d[2]), Math.round((t.corte ? 14 : 7) * k), k >= 1); golpea(q, j, k, .075 * k); e.seQueja && k > .6 && e.seQueja(k); },
  patea: (q, j, h = 'chest', k = 1) => { const W = q.W, p = hueso(q.q, h, null, V()); W.son.sonar('golpeB', .8 * k, .95, p, .1); W.son.sonar('cuerpo', .9 * k, .9, p, .1); W.fx.polvo(p, 4, .6); golpea(q, j, .7 * k, .045 * k); },
  // saca el arma: la sangre sale para el que tira
  saca: (q, j, h = 'spine2', k = 1, d = [0, .5, -1]) => { const W = q.W, e = q.q, p = hueso(e, h, null, V()); W.son.sonar('arranca', .85 * k, 1.1, p, .15); e.sangra(p, dirF(q, _b, d[0], d[1], d[2]), Math.round(16 * k), true); golpea(q, j, .45 * k, .03); },
  chorro: (q, j, h, dur = .5, d = [0, .7, .3]) => { q.chorros.push({ h, t: q.t + dur, k: 26, d, p: null }); },
  cruje: (q, j, h = 'neck', k = 1) => { const p = hueso(q.q, h, null, V()); q.W.son.sonar('hueso', 1 * k, .8, p, .2); golpea(q, j, .35 * k, .03); },
  agarra: (q, j) => { q.W.son.sonar('ropa', 1.2, .9, j.pos, .05); q.W.son.sonar('cuerpo', .45, 1.2, q.q.pos, .05); golpea(q, j, .15, .02); },
  ropa: (q, j, g = 1) => q.W.son.sonar('ropa', g, .9, j.pos, .05),
  filo: (q, j, g = 1) => q.W.son.sonar('filo', .7 * g, 1, j.pos, .35),
  silba: (q, j, g = 1, k = 1) => q.W.son.sonar('zumba', g, k, j.pos, .2),
  paso: (q, j, g = 1) => { q.W.son.paso(j, 1.2 * g); q.W.fx.polvo(j.pos, 5, .7 * g); },
  // el cuerpo contra el piso
  cuerpo: (q, j, k = 1) => { const p = q.q.pos; q.W.son.sonar('caeB', .8 * k, 1, p, .15); q.W.fx.polvo(p, Math.round(12 * k), k); q.W.cam.golpe(.28 * k); vibra(q.W, 24 * k); },
  // el arma contra el piso, atravesando o al lado
  piso: (q, j, k = 1, h) => { const W = q.W, p = V(); if (h) hueso(q.q, h, null, p); else if (j.objArma && j.A.hoja) { const a = j.A.hoja; _a.set(0, a[1][0], a[1][1]).applyMatrix4(j.objArma.matrixWorld); _b.set(0, a[0][0], a[0][1]).applyMatrix4(j.objArma.matrixWorld); p.copy(_a.y < _b.y ? _a : _b); } else if (q.errado) p.set(q.ox, q.oy, q.oz); else p.copy(q.q.pos); p.y = W.mundo.fis.piso(p.x, p.z, j.pos.y + .3, .1, .05); W.fx.polvo(p, Math.round(14 * k), 1.4 * k); W.fx.impacto(p, { nx: 0, ny: 1, nz: 0 }, 'tierra', false, 1.2 * k); if (k > .8) W.fx.anillo(p, 1.5 * k); W.son.sonar('golpeB', 1 * k, .72, p, .25); W.son.sonar('tierra', .9 * k, .6, p, .1); if (j.A.son === 'metal') W.son.sonar('metal', .2 * k, .7, p, .3); golpea(q, j, .7 * k, .05 * k); W.ruido(p, 11, j.arma); },
  // el del final: silencio, golpe hondo y todo más lento un instante
  fin: (q, j, k = 1) => { const W = q.W; W.son.sonar('remate', 1 * k, 1, q.q.pos, .5); W.cam.golpe(.35 * k); if (!j.npc || q.q.jugador) { W.lenta(.26, .20 * k); W.cam.fk.v += 95 * k; } vibra(W, 70 * k); },
  lento: (q, j, k = .4, d = .2) => q.W.lenta(k, d),
  // sacude la hoja: la sangre queda dibujada en el piso
  sacude: (q, j) => { const W = q.W; W.son.sonar('aire2', .8, 1.1, j.pos, .2); W.son.sonar('filo', .5, 1.1, j.pos, .4); if (!j.objArma || !j.A.hoja) return; const a = j.A.hoja, p = V(0, a[1][0], a[1][1]).applyMatrix4(j.objArma.matrixWorld), d = V(0, 0, 1).transformDirection(j.objArma.matrixWorld); d.y -= .25; d.normalize(); const e = q.q, bl = e.mat === 'blanco' || e.nC > 0; for (let i = 0; i < 16; i++) { const v = 2 + Math.random() * 4.5, o = .7 + Math.random() * .3; W.fx.mas(p.x, p.y, p.z, d.x * v + (Math.random() - .5) * .7, d.y * v + .4, d.z * v + (Math.random() - .5) * .7, bl ? o : .40 * o, bl ? o * .95 : .022, bl ? o * .97 : .018, 1, .012 + Math.random() * .016, .6 + Math.random() * .3, { gr: 9.5, k: 1, fr: .5 }); } },
  planta: (q, j) => { const W = q.W, a = j.A.hoja; if (!a || !j.objArma) return; _a.set(0, 0, a[1][1]).applyMatrix4(j.objArma.matrixWorld); _b.set(0, 0, a[0][1]).applyMatrix4(j.objArma.matrixWorld); const p = _c.copy(_a.y < _b.y ? _a : _b); W.fx.polvo(p, 7, .8); W.son.sonar('tierra', .8, .8, p, .1); W.son.sonar('metal', .20, .8, p, .25); W.cam.golpe(.12); }
};
// lo que se siente en la mano, en la cámara y en el tiempo
function golpea(q, j, k, para) { const W = q.W, t = tactoGolpe(j.A); if (!j.npc || q.q.jugador) W.freno(para); W.cam.golpe(clamp(.16 + .30 * k + t.tr * .25 * k, 0, .85)); W.cam.empuje(dirF(q, _d, 0, .1, 1), 1.1 * k, (Math.random() < .5 ? -1 : 1) * .02 * k, -2.2 * k); vibra(W, 16 + 34 * k); }
