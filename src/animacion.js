// Animación: cada estado (andar, guardia, golpe, esquive, salto...) escribe una pose hecha de OBJETIVOS (cadera, columna, manos,
// pies). Las poses se mezclan, los cambios bruscos se absorben (inercia) y recién al final se resuelven brazos y piernas por
// cinemática inversa: la mano va donde va el arma y el pie se queda donde pisó
import * as T from 'three';
import { B } from './esqueleto.js';
import { Marcha } from './marcha.js';
import { clamp, sat, lerp, smooth, angDiff, Spring } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
// canales: cadera(3) giroCadera y,x,z(3) columna y,x,z(3) cabeza y,x(2) manoR(3) manoL(3) codoR(3) codoL(3) agarreL(1) pieR(3) pieL(3) giroPie R x,y L x,y(4) dedoPie R,L(2) dedos R,L(2) mango(1) ladeoPie R,L(2)
// mango: en qué parte de la vara está la mano derecha (metros desde el medio). Solo el bastón, que corre por adentro de la mano
export const K = { ca: 0, gc: 3, co: 6, cz: 9, mR: 11, mL: 14, eR: 17, eL: 20, ag: 23, pR: 24, pL: 27, gR: 30, gL: 32, tR: 34, tL: 35, dR: 36, dL: 37, mg: 38, rR: 39, rL: 40 }; const N = 41;
export class Pose {
  // A: cómo está girada la vara. Con las demás armas lo decide la mano que las empuña; el bastón gira solo y la mano lo acompaña
  constructor() { this.v = new Float32Array(N); this.R = Q(); this.L = Q(); this.A = Q(); }
  copy(p) { this.v.set(p.v); this.R.copy(p.R); this.L.copy(p.L); this.A.copy(p.A); return this; }
  mix(p, w, a = 0, b = N) { if (w <= 0) return this; for (let i = a; i < b; i++) this.v[i] += (p.v[i] - this.v[i]) * w; return this; }
  mano(l, x, y, z) { const k = l === 'R' ? K.mR : K.mL; this.v[k] = x; this.v[k + 1] = y; this.v[k + 2] = z; }
  set(k, ...a) { for (let i = 0; i < a.length; i++) this.v[k + i] = a[i]; return this; }
  add(k, ...a) { for (let i = 0; i < a.length; i++) this.v[k + i] += a[i]; return this; }
}
// giro de la mano que empuña: b = hacia dónde sale la hoja (lado del pulgar), e = hacia dónde mira el filo (los nudillos)
const _x = V(), _y = V(), _z = V(), _m = new T.Matrix4();
export function giroMano(out, b, e) { _z.copy(b).normalize(); _y.copy(e).multiplyScalar(-1); _y.addScaledVector(_z, -_y.dot(_z)).normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
const _t = V(), _u = V(), _p = V(), _k = V(), _f = V(), _bi = V();
// dos huesos: S = hombro o cadera, W = muñeca o tobillo (se corrige si no llega), p = hacia dónde apunta el codo o la rodilla
export function dos(S, W, a, b, p, brazo, q1, q2, codo) {
  _t.subVectors(W, S); let d = _t.length(); const mx = (a + b) * .9985, mn = Math.abs(a - b) + .02; if (d > mx) { W.copy(S).addScaledVector(_t, mx / d); d = mx; } else if (d < mn) { if (d < 1e-4) _t.set(0, -1, 0); W.copy(S).addScaledVector(_t.normalize(), mn); d = mn; }
  _t.subVectors(W, S).normalize(); _p.copy(p).addScaledVector(_t, -p.dot(_t)); if (_p.lengthSq() < 1e-6) _p.set(_t.y, -_t.x, 0); _p.normalize();
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), s = Math.sqrt(1 - c * c); codo.copy(S).addScaledVector(_t, a * c).addScaledVector(_p, a * s);
  // los dos huesos giran sobre la misma bisagra. (Antes cada uno buscaba la suya y, con el codo o la rodilla muy cerrados, daba media vuelta de golpe)
  _bi.crossVectors(_p, _t).multiplyScalar(brazo ? -1 : 1).normalize(); for (const [q, A, C] of [[q1, S, codo], [q2, codo, W]]) { _y.subVectors(A, C).normalize(); _z.crossVectors(_bi, _y); q.setFromRotationMatrix(_m.makeBasis(_bi, _y, _z)); }
}
const eu = new T.Euler(), giro = (q, y, x, z) => q.setFromEuler(eu.set(x, y, z, 'YXZ'));
// como slerp, pero cuando las dos posiciones están a casi media vuelta no cambia de lado de un cuadro para el otro: sigue por donde venía
// la misma mezcla pero acordándose del camino: si la diferencia pasa de media vuelta sigue por el mismo lado
function mezclaF(q, m, w, G) {
  if (w < .03 || w > .97) G.ok = false; if (!G.ok) { G.q.copy(q); G.m.copy(m); if (q.dot(m) < 0) G.m.set(-m.x, -m.y, -m.z, -m.w); G.ok = w >= .03 && w <= .97; } else for (const [a, b] of [[G.q, q], [G.m, m]]) if (a.dot(b) < 0) a.set(-b.x, -b.y, -b.z, -b.w); else a.copy(b);
  const c = clamp(G.q.dot(G.m), -1, 1), t = Math.acos(c), n = Math.sin(t); let x = 1 - w, y = w; if (n > .02) { x = Math.sin((1 - w) * t) / n; y = Math.sin(w * t) / n; } else if (c < 0) { x = w < .5 ? 1 : 0; y = 1 - x; } q.set(G.q.x * x + G.m.x * y, G.q.y * x + G.m.y * y, G.q.z * x + G.m.z * y, G.q.w * x + G.m.w * y).normalize();
}
function mezcla(q, m, w, L, b) {
  const d = q.dot(m); let s = d < 0 ? -1 : 1; if (w < .03) L[b] = 0; if (L[b] && s !== L[b] && Math.abs(d) < .40) s = L[b]; L[b] = s; const c = clamp(d * s, -1, 1); let x = 1 - w, y = w; if (c < .9995) { const t = Math.acos(c), n = Math.sin(t); x = Math.sin((1 - w) * t) / n; y = Math.sin(w * t) / n; } y *= s; q.set(q.x * x + m.x * y, q.y * x + m.y * y, q.z * x + m.z * y, q.w * x + m.w * y).normalize();
}
export class Animador {
  constructor(per) {
    this.per = per; this.frena = false; this.lg = { q: Q(), m: Q(), ok: false }; this.gp = { R: { co: V(), cok: false }, L: { co: V(), cok: false } }; this.out = new Pose(); this.obj = new Pose(); this.dif = new Pose(); this.difT = 0; this.difD = 0; this.pide = 0;
    const H = per.H, L = per.largo; this.H = H; this.la = [L('foreL'), L('handL'), L('foreR'), L('handR')]; this.lp = [L('shinL'), L('footL'), L('shinR'), L('footR')]; this.palma = L('fingR') * .74; this.tob = -(H[B.footL].position.y + H[B.shinL].position.y + H[B.legL].position.y) ; this.tob = .95 - this.tob; this.h0 = .95;
    this.qA = Q(); this.pA = V(); this.pM = V(); this.qM = Q(); this.desliza = 0; this.deslz = 0; this.cerrojo = 0; this.cerrojoZ = 0; this.arma = null; this.fase = 0; this.pie = { R: { x: 0, z: 0, y: 0, a: 0, t: 1, sx: 0, sz: 0, sa: 0 }, L: { x: 0, z: 0, y: 0, a: 0, t: 1, sx: 0, sz: 0, sa: 0 }, ult: 'R', ok: false }; this.lean = [new Spring(), new Spring()]; this.aterriza = new Spring(); this.t = 0; this.mr = new Marcha(per.id); this.fw = { p: 0, t: 0, R: 0, L: 0 }; this.vsm = { x: 0, z: 0 }; this.pisada = null; this.w = { R: V(), L: V() }; this.qw = { R: Q(), L: Q() }; this.codo = { R: V(), L: V() }; this.lad = new Int8Array(64); this.ruA = Q(); this.gi = { R: { n: V(0, 1, 0), a: 0, t: 0, ok: false, qb: Q(), co: V(0, -1, 0), cok: false }, L: { n: V(0, 1, 0), a: 0, t: 0, ok: false, qb: Q(), co: V(0, -1, 0), cok: false } };
    // manejo de armas: lib = mano derecha suelta (arco), r2 y izq = a dónde va cada mano al recargar (p: respecto del arma, pb: respecto del cuerpo)
    this.vr = { R: { X: V(1, 0, 0), k: V(0, 0, 1), ok: false }, L: { X: V(1, 0, 0), k: V(0, 0, 1), ok: false } }; this.palmaN = V(); this.sg = 1; this.elige = true;
    this.lib = { p: V(), q: Q(), w: 0 }; this.r2 = { p: V(), b: 0, pb: V(), q: Q(), bq: 0 }; /* dónde quedó el pecho */ this.pT = V(0, 1.2, 0); this.qT = Q(); this.izq = { p: V(), w: 0, b: 0, pb: V() };
  }
  cambio(d = .16) { this.pide = Math.max(this.pide, d); }
  // hacia dónde va el codo (_pl). Si el brazo pasa justo por esa dirección el codo saltaba de un lado al otro: ahora da la vuelta alrededor
  codea(g, S, W, dt, tope = 15) {
    _t.subVectors(W, S); if (_t.lengthSq() < 1e-5) return; _t.normalize(); _pl.addScaledVector(_t, -_pl.dot(_t)); if (_pl.lengthSq() < 1e-6) _pl.copy(g.co); _pl.normalize(); if (g.cok) { g.co.applyQuaternion(_dr); /* rodando, el codo gira con el cuerpo */ _u.copy(g.co).addScaledVector(_t, -g.co.dot(_t)); if (_u.lengthSq() > .01) { _u.normalize(); _k.crossVectors(_u, _pl); const an = Math.atan2(_k.dot(_t), _u.dot(_pl)), lim = Math.max(dt, 1e-3) * tope; if (Math.abs(an) > lim) { _k.crossVectors(_t, _u); const a = Math.sign(an) * lim; _pl.copy(_u).multiplyScalar(Math.cos(a)).addScaledVector(_k, Math.sin(a)); } } } g.co.copy(_pl); g.cok = true;
  }
  // el giro que falta para llegar de como estaba la mano a como tiene que quedar (l), como eje y ángulo. Si es de casi media vuelta hay dos
  // caminos: se elige el que pasa con el pulgar para arriba, que es el único que da una muñeca
  // una vuelta grande además se toma un poco más de tiempo que el resto del cuerpo
  camino(l, obj) {
    const g = this.gi[l], q = _cq.copy(this.dif[l]); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.sqrt(Math.max(0, 1 - q.w * q.w)); g.a = 2 * Math.acos(Math.min(1, q.w)); if (s < 1e-4) { g.a = g.d = 0; g.n.set(0, 1, 0); return; } g.n.set(q.x / s, q.y / s, q.z / s); g.d = Math.min(.17, g.a / 21); if (g.a < 1.9 || !g.ok) return;
    const tu = (a) => { _cq2.setFromAxisAngle(g.n, a).multiply(obj).premultiply(_cq.copy(g.qb).invert()); return Math.abs(angDiff(2 * Math.atan2(_cq2.y, _cq2.w), 0)); }; const c = tu(g.a * .5), d = tu(g.a * .5 - Math.PI); if (c > 1.9 && d < c - .5) g.a -= Math.PI * 2; g.d = Math.min(.17, Math.abs(g.a) / 21);
  }
  // base: parado o andando. s: { vx, vz (velocidad en el espacio del cuerpo, m/s), agacha 0..1, dt, x, z, yaw, suelo(x,z) }
  andar(P, s) {
    const e = this.per.esc, dt = s.dt; this.t += dt; const k = 1 - Math.exp(-14 * dt); this.vsm.x += (s.vx / e - this.vsm.x) * k; this.vsm.z += (s.vz / e - this.vsm.z) * k;
    const vx = this.vsm.x, vz = this.vsm.z, v = Math.hypot(vx, vz), mv = smooth(.15, .75, v), run = smooth(1.55, 4.0, v), ag = s.agacha, dx = v > .01 ? vx / v : 0, dz = v > .01 ? vz / v : 1, fre = .78 + .165 * v, duty = lerp(.61, .31, run), S = v * duty / fre;
    if (v > .1) this.fase = (this.fase + fre * dt) % 1; const f = this.fase, sn = Math.sin(f * 6.2832), br = Math.sin(this.t * 1.7), an = .088;
    P.v.fill(0); P.set(K.ca, 0, -.012 - ag * .33 - run * .055 - mv * .012, -ag * .05);
    // cadera: sube y baja dos veces por ciclo, se inclina hacia la pierna libre y gira con el paso
    P.add(K.ca, -sn * .020 * mv * (1 - run * .6), mv * lerp(.013, .036, run) * Math.cos(f * 12.566 + lerp(3.4, .75, run)), 0); P.set(K.gc, sn * .13 * mv * dz, run * .07 * dz, sn * .035 * mv); P.set(K.co, -sn * .24 * mv * dz, .035 + ag * .52 + run * .20 * dz + mv * .03 + br * .007, -sn * .04 * mv);
    this.lean[0].to(clamp(s.ax || 0, -14, 14) * .011, .22, dt); this.lean[1].to(clamp(s.az || 0, -14, 14) * .009, .22, dt); P.add(K.co, 0, this.lean[1].x, -this.lean[0].x * 1.2); P.add(K.gc, 0, this.lean[1].x * .5, -this.lean[0].x * .7);
    const ps = this.aterriza.to(0, .20, dt); P.add(K.ca, 0, -ps * .30, 0); P.add(K.co, 0, ps * .55, 0);
    P.set(K.cz, s.miraY || 0, (s.miraX || 0) + .02); P.set(K.dR, .35, .35);
    // pies al andar: apoyo (retrocede a la velocidad exacta del cuerpo, no patina) y vuelo
    const paso = (l, ph) => { const sg = l === 'L' ? 1 : -1, bx = sg * lerp(an, .045, run) * (1 + ag * .5), kp = l === 'L' ? K.pL : K.pR, kg = l === 'L' ? K.gL : K.gR, kt = l === 'L' ? K.tL : K.tR; let q, y, gi, to = 0; const fr = lerp(.48, .38, run);
      if (ph < duty) { const u = ph / duty; q = S * (fr - u); const h = smooth(lerp(.60, .42, run), 1, u); gi = lerp(-.24 * (1 - run * .7), 0, smooth(0, .16, u)) + h * lerp(.62, .80, run); y = Math.max(0, Math.sin(h * lerp(.62, .80, run))) * .135; to = -h * .55; q += (1 - Math.cos(h * .8)) * .10; }
      else { const u = (ph - duty) / (1 - duty), h = u * u * (3 - 2 * u); q = lerp(S * (fr - 1) + .03, S * fr, lerp(h, u, .25)); y = lerp(.075, .30, run) * Math.pow(Math.sin(Math.PI * Math.pow(u, lerp(.85, .70, run))), 1.15) + (1 - u) ** 2 * .10; gi = lerp(lerp(.62, 1.15, run) * (1 - smooth(.15, .75, u)), -.24 * (1 - run * .7), smooth(.55, 1, u)); }
      const ang = clamp(Math.atan2(dx * Math.sign(dz || 1), Math.abs(dz)), -.9, .9) * .45 * (dz < -.3 ? -1 : 1); P.set(kp, bx + dx * q, this.tob + y, dz * q - .015); P.set(kg, gi * (dz > -.2 ? Math.max(.35, dz) : -.35), sg * .10 * (1 - run) + ang * mv); P.set(kt, to * sat(dz)); };
    const a0 = this.fase0; paso('L', f); paso('R', (f + .5) % 1);
    if (mv > .3 && a0 != null) { if (a0 > f) this.pisada = 'L'; else if (a0 < .5 && f >= .5) this.pisada = 'R'; } this.fase0 = f;
    // parado: cada pie queda clavado en el mundo y da un pasito cuando el cuerpo se corre o gira
    const st = s.postura || [0, 0], c = Math.cos(s.yaw), sn2 = Math.sin(s.yaw), F = this.pie; const ideal = (l) => { const sg = l === 'L' ? 1 : -1, ab = 1 + ag * .55 + (s.abre || 0), lx = (sg * an * ab) + (s.adx || 0), lz = (l === 'L' ? st[0] : st[1]) - .015 + ag * (sg * .10) + (s.adz || 0) + (s.ade || 0) * ((l === 'L' ? st[0] : st[1]) > 0 ? 1 : .55); return [s.x + (lx * c + lz * sn2) * e, s.z + (-lx * sn2 + lz * c) * e, s.yaw + sg * (.16 + ag * .14 + (s.abre || 0) * .25) + (l === 'R' ? -(s.lado || 0) : 0)]; };
    if (mv > .55 || !F.ok || s.aire) { for (const l of ['L', 'R']) { const kp = l === 'L' ? K.pL : K.pR, kg = l === 'L' ? K.gL : K.gR, w = F[l], lx = P.v[kp], lz = P.v[kp + 2]; w.x = s.x + (lx * c + lz * sn2) * e; w.z = s.z + (-lx * sn2 + lz * c) * e; w.a = s.yaw + P.v[kg + 1]; w.y = 0; w.t = 1; } F.ok = true; }
    else { for (const l of ['L', 'R']) { const w = F[l], o = F[l === 'L' ? 'R' : 'L'], [ix, iz, ia] = ideal(l), d = Math.hypot(ix - w.x, iz - w.z), da = Math.abs(angDiff(ia, w.a)); if (w.t >= 1 && o.t >= .75 && (d > (s.paso || .10) || da > .42) && (F.ult !== l || o.t >= 1)) { const o2 = F[l === 'L' ? 'R' : 'L'], [jx, jz] = ideal(l === 'L' ? 'R' : 'L'); if (o2.t >= 1 && Math.hypot(jx - o2.x, jz - o2.z) > d * 1.15 && F.ult === l) continue; w.t = 0; w.sx = w.x; w.sz = w.z; w.sa = w.a; w.al = Math.min(.09, .025 + d * .16); F.ult = l; }
        if (w.t < 1) { w.t = Math.min(1, w.t + dt / (s.pasoT || .21)); const u = w.t * w.t * (3 - 2 * w.t); w.x = lerp(w.sx, ix, u); w.z = lerp(w.sz, iz, u); w.a = w.sa + angDiff(ia, w.sa) * u; w.y = Math.sin(Math.PI * w.t) * w.al; if (w.t >= 1 && w.al > .045) this.pisada = l; } }
      const q = 1 - mv; for (const l of ['L', 'R']) { const w = F[l], kp = l === 'L' ? K.pL : K.pR, kg = l === 'L' ? K.gL : K.gR, kt = l === 'L' ? K.tL : K.tR, ox = (w.x - s.x) / e, oz = (w.z - s.z) / e; P.v[kp] = lerp(P.v[kp], ox * c - oz * sn2, q); P.v[kp + 1] = lerp(P.v[kp + 1], this.tob + w.y, q); P.v[kp + 2] = lerp(P.v[kp + 2], ox * sn2 + oz * c, q); P.v[kg] = lerp(P.v[kg], w.y * 2.2, q); P.v[kg + 1] = lerp(P.v[kg + 1], angDiff(w.a, s.yaw), q); P.v[kt] *= 1 - q; } }
    // brazos sueltos: al andar van contra las piernas
    for (const l of ['R', 'L']) { const sg = l === 'L' ? 1 : -1, w = (l === 'R' ? sn : -sn) * mv * dz, u = w * .5 + .5; const wx = .205 + ag * .02, wy = .775, a = [wx, wy + .012 * br * .5 + Math.abs(w) * .02, .03 + w * .15], r = [lerp(.225, .135, u), lerp(.90, 1.09, u), lerp(-.15, .245, u)]; P.mano(l, sg * lerp(a[0], r[0], run), lerp(a[1], r[1], run) - ag * .22, lerp(a[2], r[2], run) + ag * .17);
      _a.set(-sg * .10, lerp(.22, .85, run * u), lerp(1, .30, run * u)); _b.set(sg * lerp(.05, .02, run), lerp(-1, lerp(-.75, .25, u), run), lerp(.14 + w * .25, .8, run)); giroMano(P[l], _a, _b); P.set(l === 'R' ? K.eR : K.eL, sg * lerp(.42, .30, run), lerp(-.15, -.15, run), -1); P.v[l === 'R' ? K.dR : K.dL] = lerp(.35, .95, run); }
    this.info = { mv, run, sn, br, f, dz, v }; return P;
  }
  // resuelve la pose final sobre los huesos
  aplicar(P0, dt, suelo) {
    const O = this.out, D = this.dif; if (this.pide > 0) { for (let i = 0; i < N; i++) D.v[i] = O.v[i] - P0.v[i]; D.R.copy(P0.R).invert().premultiply(O.R); D.L.copy(P0.L).invert().premultiply(O.L); D.A.copy(P0.A).invert().premultiply(O.A); this.camino('R', P0.R); this.camino('L', P0.L); this.difT = 0; this.difD = this.pide; this.pide = 0; }
    this.difT += dt; const u = this.difD > 0 ? sat(this.difT / this.difD) : 1, w = 1 - u * u * u * (u * (u * 6 - 15) + 10); for (let i = 0; i < N; i++) O.v[i] = P0.v[i] + D.v[i] * w; for (const l of ['R', 'L']) { const g = this.gi[l], h = g.d > this.difD ? sat(this.difT / g.d) : u; O[l].setFromAxisAngle(g.n, g.a * (1 - h * h * h * (h * (h * 6 - 15) + 10))).multiply(P0[l]); } O.A.identity().slerp(D.A, w).multiply(P0.A);
    const v = O.v, H = this.H;
    const hp = _hp.set(v[0], this.h0 + v[1], v[2]); H[0].position.copy(hp); giro(q0, v[3], v[4], v[5]);
    const M = this.mr, w_ = this.fw; giro(q1, v[6] / 3, v[7] / 3, v[8] / 3); _D.copy(q0).multiply(q1).multiply(q1).multiply(q1); hp.x *= 1 - w_.p; hp.z *= 1 - w_.p; hp.y = lerp(hp.y, M.y, w_.p); H[0].position.copy(hp); q0.slerp(M.q[0], w_.p); H[0].quaternion.copy(q0); _D.premultiply(qi.copy(q0).invert()); _I.identity().slerp(_D, 1 / 3);
    // columna en tres tramos
    const p = _pp.copy(hp), q = qq.copy(q0); for (const b of [B.spine, B.spine2, B.chest]) { p.add(_t.copy(H[b].position).applyQuaternion(q)); q1.copy(_I).slerp(M.q[b], w_.t); q.multiply(q1); H[b].quaternion.copy(q1); } const cp = _cp.copy(p), cq = qc.copy(q); this.pT.copy(cp); this.qT.copy(cq);
    // cuello y cabeza: la mirada queda nivelada aunque el tronco se incline
    giro(q2, v[9], v[10], this.ladea || 0); qi.copy(cq).invert().multiply(q2); H[B.neck].quaternion.identity().slerp(qi, .45); H[B.head].quaternion.copy(H[B.neck].quaternion).invert().multiply(qi); for (const b of [B.neck, B.head]) H[b].quaternion.slerp(M.q[b], w_.t);
    { const r = this.rueda; _dr.copy(this.ruA).invert(); if (r) _dr.premultiply(r); this.ruA.copy(r || _idq); }
    for (const l of ['R', 'L']) {
      const i = l === 'R', cl = i ? B.clavR : B.clavL, ar = cl + 1, fo = cl + 2, ha = cl + 3, sg = i ? -1 : 1, W = this.w[l], qh = this.qw[l], k = i ? K.mR : K.mL; qh.copy(O[l]); W.set(v[k], v[k + 1], v[k + 2]); /* en los remates: una mano que pasa por encima de su hombro daría vuelta el codo de golpe; pasa por adelante */ if (this.frena && (i || v[K.ag] < .4)) { _f.copy(H[ar].position).add(H[cl].position).applyQuaternion(cq).add(cp); const w = 1 - smooth(.02, .26, W.distanceTo(_f)); if (w > 0) { W.add(_t.set(0, 0, .135 * w).applyQuaternion(cq)); W.y -= .04 * w; } }
      const vara = !!(this.arma && this.arma.vara); if (i && vara) this.agarra('R', W, qh, dt);
      // armas largas de fuego: el arma manda y la mano derecha puede soltarla (cerrojo)
      if (i && this.arma && this.arma.fija) { this.qA.copy(qh).multiply(this.arma.q); this.pA.copy(W); if (this.cerrojo > 0) { const g = this.arma.R2; _t.copy(g.p); _t.z += this.cerrojoZ; _t.add(this.r2.p).applyQuaternion(this.qA).add(this.pA); qi.copy(this.qA).multiply(g.q); W.lerp(_t, this.cerrojo); qh.slerp(qi, this.cerrojo); } if (this.r2.b > 0) W.lerp(this.r2.pb, this.r2.b); if (this.r2.bq > 0) qh.slerp(this.r2.q, this.r2.bq); if (this.lib.w > 0) { W.lerp(this.lib.p, this.lib.w); qh.slerp(this.lib.q, this.lib.w); } }
      if (!i && v[K.ag] > .001 && this.arma && this.arma.L) { const g = this.arma.L; if (!this.arma.fija) this.mundoArma(); _t.copy(g.p); /* en los remates la mano corre por el asta, no salta de un agarre al otro */ this.deslz = this.frena ? this.deslz + clamp(this.desliza - this.deslz, -dt * 2.4, dt * 2.4) : this.desliza; _t.z += this.deslz; _t.applyQuaternion(this.qA).add(this.pA); if (vara) { this.agarra('L', _t, qi, dt); } else qi.copy(this.qA).multiply(g.q); W.lerp(_t, v[K.ag]); if (this.frena || this.lg.ok) mezclaF(qh, qi, v[K.ag], this.lg); else { mezcla(qh, qi, v[K.ag], this.lad, 40); } const z = this.izq; if (z.w > 0) { _t.copy(z.p).applyQuaternion(this.qA).add(this.pA); W.lerp(_t, z.w); } if (z.b > 0) W.lerp(z.pb, z.b); }
      // del centro de la palma a la muñeca
      W.sub(_t.set(-sg * .026, -this.palma, 0).applyQuaternion(qh));
      _k.copy(cp).add(_t.copy(H[cl].position).applyQuaternion(cq)); _f.copy(_k).add(_t.copy(H[ar].position).applyQuaternion(cq)); _u.subVectors(W, _f).applyQuaternion(qi.copy(cq).invert()); const ad = clamp(_u.z / .5, -.4, 1) * .34, ar2 = clamp((_u.y + .1) / .5, -.15, 1) * .42; giro(q3, -sg * ad, 0, sg * ar2); H[cl].quaternion.copy(q3); q3.premultiply(cq);
      const S = _s.copy(_k).add(_t.copy(H[ar].position).applyQuaternion(q3));
      // si el brazo izquierdo no llega al agarre, la mano se corre por el asta hasta donde llega (nunca queda en el aire)
      if (!i && v[K.ag] > .5 && this.arma && this.arma.L && this.izq.b < .02) { _u.set(0, 0, 1).applyQuaternion(this.qA); _t.subVectors(W, S); const R = (this.la[0] + this.la[1]) * .995, b = _t.dot(_u), c = _t.lengthSq() - R * R; if (c > 0) { const di = b * b - c, r = di > 0 ? Math.sqrt(di) : 0, k = b > 0 ? -b + r : -b - r; W.addScaledVector(_u, clamp(k, -.34, .30)); } } const e = i ? K.eR : K.eL; _pl.set(v[e], v[e + 1], v[e + 2]).applyQuaternion(this.rueda || _yq.setFromAxisAngle(UP, v[6] + v[3])); this.codea(this.gi[l], S, W, dt); dos(S, W, this.la[i ? 2 : 0], this.la[i ? 3 : 1], _pl, true, qa, qb, this.codo[l]);
      H[ar].quaternion.copy(q3).invert().multiply(qa); qi.copy(qb).invert().multiply(qh);
      // la mitad del giro de la muñeca la hace el antebrazo (si no, la muñeca se retuerce como un caramelo)
      const tw = 2 * Math.atan2(qi.y, qi.w), at = clamp(angDiff(tw, 0) * .5, -1.2, 1.2), gi = this.gi[l]; gi.qb.copy(qb); /* si la mano da la vuelta por atrás el antebrazo la sigue, pero no de un cuadro para el otro */ const lim = Math.max(dt, 1e-3) * 19, a = gi.ok ? gi.t + clamp(at - gi.t, -lim, lim) : at; gi.t = a; gi.ok = true; q4.setFromAxisAngle(UP, a); H[fo].quaternion.copy(qa).invert().multiply(qb).multiply(q4); H[ha].quaternion.copy(q4).invert().multiply(qi);
      H[i ? B.fingR : B.fingL].quaternion.setFromAxisAngle(_z.set(0, 0, 1), -sg * v[i ? K.dR : K.dL]);
      const wA = w_[l]; if (wA > .001) { for (const b of [cl, ar, fo, ha, i ? B.fingR : B.fingL]) mezcla(H[b].quaternion, M.q[b], wA, this.lad, b); W.copy(cp).add(_t.copy(H[cl].position).applyQuaternion(cq)); qh.copy(cq); for (const [b, c] of [[cl, ar], [ar, fo], [fo, ha]]) { qh.multiply(H[b].quaternion); W.add(_t.copy(H[c].position).applyQuaternion(qh)); } qh.multiply(H[ha].quaternion); }
      // el cierre de la mano se reparte entre el nudillo y la mitad del dedo
      const f2 = this.per.F2; if (f2) { const f = H[i ? B.fingR : B.fingL].quaternion, c = 2 * Math.atan2(f.z, f.w); f.setFromAxisAngle(_z.set(0, 0, 1), c * .62); f2[l].quaternion.setFromAxisAngle(_z, c * .60); }
      if (i) { this.pM.copy(W); this.qM.copy(qh); }
    }
    for (const l of ['R', 'L']) {
      const i = l === 'R', lg = i ? B.legR : B.legL, sg = i ? -1 : 1, k = i ? K.pR : K.pL, g = i ? K.gR : K.gL; const S = _s.copy(H[lg].position).applyQuaternion(q0).add(hp), W = _w.set(v[k], v[k + 1], v[k + 2]); let inc = 0, inr = 0, yw = v[g + 1]; _pl.set(sg * .16 + Math.sin(yw) * .75, .05 + Math.max(0, v[k + 1] - this.tob - .38) * 2.4, Math.cos(yw)).normalize(); /* pierna levantada: la rodilla mira para arriba */ if (this.rueda) _pl.applyQuaternion(this.rueda); qf.setFromEuler(eu.set(v[g], yw, v[i ? K.rR : K.rL], 'YXZ')); let to = v[i ? K.tR : K.tL];
      // piernas de la marcha: tobillo, rodilla y pie exactos del remaster; encima, solo la adaptación al terreno
      if (w_.p > .001) { const q = this.pf[l]; W.lerp(q.p, w_.p); _pl.lerp(q.k, w_.p).normalize(); qf.slerp(q.q, w_.p); to = lerp(to, M.e[lg + 3][0], w_.p); const ty = W.y + _t.copy(H[lg + 3].position).applyQuaternion(qf).y, baja = Math.max(this.tob + H[lg + 3].position.y - ty, this.tob - W.y, 0); W.y += baja * w_.p; }
      if (suelo) { const r = suelo(W.x, W.z, yw); W.y += r[0]; inc = r[1]; inr = r[2]; } /* en los remates la rodilla no cambia de lado de un cuadro para el otro */ if (this.frena) this.codea(this.gp[l], S, W, dt, 20); else this.gp[l].cok = false; dos(S, W, this.lp[i ? 2 : 0], this.lp[i ? 3 : 1], _pl, false, qa, qb, _k); H[lg].quaternion.copy(q0).invert().multiply(qa); H[lg + 1].quaternion.copy(qa).invert().multiply(qb); qh2.setFromAxisAngle(_x.set(Math.cos(yw), 0, -Math.sin(yw)), inc).multiply(qf); H[lg + 2].quaternion.copy(qb).invert().multiply(qh2); H[lg + 3].quaternion.setFromAxisAngle(_x.set(1, 0, 0), to);
    } this.frena = false;
  }
  // pies de la marcha del remaster en el espacio del cuerpo (tobillo, rodilla y giro)
  marcha(dt, s, w) {
    const M = this.mr, H = this.H, f = this.fw, k = 1 - Math.exp(-dt * (w.rapido ? 26 : 16)); M.update(dt, s); for (const c of ['p', 't', 'R', 'L']) f[c] += (w[c] - f[c]) * k; for (const c of ['p', 't', 'R', 'L']) if (Math.abs(f[c] - w[c]) < .004) f[c] = w[c];
    this.pf = this.pf || { L: { p: V(), k: V(), q: Q() }, R: { p: V(), k: V(), q: Q() } }; for (const l of ['L', 'R']) { const o = this.pf[l], b = l === 'L' ? B.legL : B.legR; q4.copy(M.q[0]); o.p.set(0, M.y, 0).add(_t.copy(H[b].position).applyQuaternion(q4)); q4.multiply(M.q[b]); o.k.set(0, 0, 1).applyQuaternion(q4); o.p.add(_t.copy(H[b + 1].position).applyQuaternion(q4)); q4.multiply(M.q[b + 1]); o.p.add(_t.copy(H[b + 2].position).applyQuaternion(q4)); o.q.copy(q4).multiply(M.q[b + 2]); }
    if (f.p > .5) { this.pisada = M.paso; const e = this.per.esc, c = Math.cos(s.yaw), n = Math.sin(s.yaw); for (const l of ['L', 'R']) { const o = this.pf[l].p, F = this.pie[l]; F.x = s.x + (o.x * c + o.z * n) * e; F.z = s.z + (-o.x * n + o.z * c) * e; F.a = s.yaw + (l === 'L' ? .16 : -.16); F.t = 1; F.y = 0; } this.pie.ok = true; }
  }
  // mano que agarra una vara. Los nudillos siguen al antebrazo y el pulgar acompaña a la vara hasta donde da la muñeca; lo que falta lo
  // gira la vara adentro de la palma, que es como se maneja un bastón de verdad. p: dónde agarra · palmaN: plano en el que está girando
  agarra(l, p, out, dt) {
    const s = this.vr[l], i = l === 'R', b = _vb.set(0, 0, 1).applyQuaternion(this.out.A), f = _vf.subVectors(p, this.codo[l]); if (f.lengthSq() < 1e-4) f.set(0, 0, 1); f.normalize(); const X = _vx;
    // hacia dónde queda la palma sin forzar nada: para adentro y un poco abajo
    const n = _vn.set(i ? .75 : .70, i ? -.60 : .62, 0); n.addScaledVector(f, -n.dot(f)).normalize(); let k = 1; if (this.palmaN.lengthSq() > .1) X.copy(this.palmaN); else { X.crossVectors(b, f); k = Math.min(1, X.length() * 2.2); if (k < .3) X.copy(s.X); }
    X.addScaledVector(b, -X.dot(b)); if (X.lengthSq() < 1e-4) X.copy(s.X); X.normalize(); const pre = X.dot(n) + (s.ok ? .75 * X.dot(s.X) : 0); if (pre < 0) X.negate();
    if (s.ok) { const q = s.X; q.addScaledVector(b, -q.dot(b)); if (q.lengthSq() < 1e-4) q.copy(X); else q.normalize(); X.lerp(q, Math.exp(-dt * 20 * k)); X.addScaledVector(b, -X.dot(b)); if (X.lengthSq() < 1e-3) X.copy(q); X.normalize(); } s.X.copy(X);
    const kn = _vk.copy(f).addScaledVector(X, -f.dot(X)); if (kn.lengthSq() < .05) kn.copy(s.k).addScaledVector(X, -s.k.dot(X)); kn.normalize(); if (s.ok) { s.k.addScaledVector(X, -s.k.dot(X)); if (s.k.lengthSq() > .01) { s.k.normalize(); kn.lerp(s.k, Math.exp(-dt * 26)); if (kn.lengthSq() < .01) kn.copy(s.k); kn.normalize(); } } s.k.copy(kn); s.ok = true;
    const th = _vt.crossVectors(kn, X), a = .56 * Math.sin(2 * Math.atan2(b.dot(kn), b.dot(th))), c = Math.cos(a), z = Math.sin(a); _z.copy(th).multiplyScalar(c).addScaledVector(kn, z); _y.copy(kn).multiplyScalar(-c).addScaledVector(th, z); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  }
  // apunta la vara hacia b sin hacerla girar sobre sí misma. s: dónde la agarra la derecha · zL: dónde la izquierda. Las dos puntas son
  // iguales: al pasar de una pose a otra usa la que ya está más cerca (sg) y así nunca da media vuelta de más
  vara(P, b, s, zL, dt) { const O = this.out.A; _vb.set(0, 0, 1).applyQuaternion(O); if (this.elige) { this.elige = false; this.sg = _vb.dot(b) < 0 ? -1 : 1; } _vt.copy(b).multiplyScalar(this.sg).normalize(); P.A.setFromUnitVectors(_vb, _vt).multiply(O).normalize(); P.v[K.mg] = s * this.sg; if (zL != null) { const z = zL * this.sg; this.desliza = dt == null ? z : this.desliza + (z - this.desliza) * (1 - Math.exp(-24 * dt)); } }
  // arma en el espacio del cuerpo (sale de la mano derecha ya resuelta)
  mundoArma() { if (this.arma.vara) { this.qA.copy(this.out.A); this.pA.set(.026, -this.palma, 0).applyQuaternion(this.qM).add(this.pM).addScaledVector(_vt.set(0, 0, 1).applyQuaternion(this.qA), -this.out.v[K.mg]); return; } this.qA.copy(this.qM); this.pA.set(.026, -this.palma, 0).applyQuaternion(this.qM).add(this.pM); if (this.arma.q) this.qA.multiply(this.arma.q); if (this.arma.desp) this.pA.add(_t.copy(this.arma.desp).applyQuaternion(this.qA)); }
}
const _cq = Q(), _cq2 = Q(), _dr = Q(), _idq = Q(), _vb = V(), _vf = V(), _vx = V(), _vn = V(), _vk = V(), _vt = V(); const UP = V(0, 1, 0), _a = V(), _b = V(), _hp = V(), _pp = V(), _cp = V(), _s = V(), _w = V(), _pl = V(), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), qq = Q(), qc = Q(), qi = Q(), qa = Q(), qb = Q(), qh2 = Q(), _yq = Q(), qf = Q(), _D = Q(), _I = Q();
