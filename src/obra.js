// Con qué se levanta una zona: bloques, paredes con puertas y ventanas, caños y enredaderas. Lo que se dibuja y lo que se choca salen de la misma
// medida. Todo lo de un mismo material se junta en pedazos de TAM metros: pocas llamadas, y lo que queda fuera de cámara no se dibuja
//   caja(m, x, y, z, ancho, alto, fondo, o)   y es la base, no el centro. o:
//       a giro · k agranda el dibujo · rx, rz inclinada (no choca) · t tono, un número o [r, g, b] · ch: false no choca · nt no se trepa · fi de qué suena
//       ab también la cara de abajo · off de dónde sale el dibujo (para que siga de un bloque al otro) · base se oscurece hacia ahí · v en maderas, varias tablas
//   muro(m, ax, az, bx, bz, o)   o: y, al(to), g(rosor), va: [[desde, hasta, piso, techo], ...] las aberturas, en metros desde a
//   en(x, y, z, giro, f)   arma lo de adentro de f en ese lugar y con ese giro
//   cartel(cual, x, y, z, giro, ancho, alto)   algo escrito o dibujado (letras.js), mirando a +z. (x, y, z) es el medio
import * as T from 'three';
import { TEX } from './arte.js';
import { cortable, laminas, matLamina, matSombra, CASCO } from './viento.js';
import { lisa } from './sombreado.js';
import { ALTO, ANCHO, SITIO, letras } from './letras.js';
import { clamp, lerp, rng, smooth } from './util.js';
const TAM = 21, PASO = 2.4;
// e: metros que cubre la textura · fi: de qué suena y qué salta cuando le pega algo
const DEF = { ladrillo: { e: [8, 3.2], fi: 'muro' }, revoque: { e: [2.6, 2.6], fi: 'muro' }, hormigon: { e: [2.4, 2.4], fi: 'piedra' }, piedra: { e: [1.6, 1.6], fi: 'piedra' }, madera: { e: [.70, 1.1], fi: 'madera', veta: true }, corteza: { e: [1.4, 1.4], fi: 'madera' }, chapa: { e: [1.3, 1.3], fi: 'chapa' }, acanalada: { e: [1.0, 1.0], fi: 'chapa' }, lona: { e: [1.4, 1.4], fi: 'madera' }, azulejo: { e: [.6, .6], fi: 'piedra' }, yeso: { e: [3.4, 3.4], fi: 'muro' }, pintura: { e: [2.0, 2.0], fi: 'chapa' } };
let MT = null;
export function materiales() { if (MT) return MT; MT = {}; for (const k in DEF) { const l = k === 'ladrillo'; MT[k] = lisa(cortable(new T.MeshLambertMaterial(l ? { map: TEX.muro, normalMap: TEX.muroN, normalScale: new T.Vector2(.9, .9), vertexColors: true } : { map: TEX[k], vertexColors: true }))); } MT.letras = lisa(cortable(new T.MeshLambertMaterial({ map: letras(), vertexColors: true }))); MT.hiedra = matLamina(TEX.hojas, { celdas: true, viento: .05, paso: .35, corta: true }); MT.somHiedra = matSombra(TEX.hojas, true); return MT; }
// según la calidad: el ladrillo con relieve o liso
export const relieve = (on) => { const m = materiales().ladrillo, v = on ? TEX.muroN : null; if (m.normalMap !== v) { m.normalMap = v; m.needsUpdate = true; } };
let HG = null; // una rama de hiedra: el contorno justo de lo que no es transparente
function geoHiedra() { if (HG) return HG; const g = HG = new T.BufferGeometry(), P = [], N = [], uv = [], W = [], v = new T.Vector3(); for (const [i, j] of CASCO.H) { const x = i / 2, y = j / 2; P.push(x, y, 0); v.set(x * .9, y * .9 + .15, .8).normalize(); N.push(v.x, v.y, v.z); uv.push(x + .5, y + .5); W.push(.75 - y / 2); } for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', uv, 2], ['aV', W, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(Array.from({ length: CASCO.H.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat()); return g; }
const _v = new T.Vector3(), _n = new T.Vector3(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler();
export class Obra {
  constructor(Z, semilla, o = {}) { this.T = o.tam || TAM; this.PA = o.paso || PASO; this.Z = Z; this.F = Z.fis; this.r = rng(semilla); this.B = new Map(); this.D = []; this.H = []; this.M = { x: 0, y: 0, z: 0, a: 0, c: 1, s: 0 }; this.os = 1; }
  // ---------- dónde ----------
  en(x, y, z, a, f) { const o = this.M, X = x * o.c + z * o.s + o.x, W = -x * o.s + z * o.c + o.z, g = a + o.a; this.M = { x: X, y: y + o.y, z: W, a: g, c: Math.cos(g), s: Math.sin(g) }; const r = f(this); this.M = o; return r; }
  // lo mismo cuando f es un generador
  *enG(x, y, z, a, f) { const o = this.M, X = x * o.c + z * o.s + o.x, W = -x * o.s + z * o.c + o.z, g = a + o.a; this.M = { x: X, y: y + o.y, z: W, a: g, c: Math.cos(g), s: Math.sin(g) }; yield* f(this); this.M = o; }
  mundo(x, z) { const o = this.M; return [x * o.c + z * o.s + o.x, -x * o.s + z * o.c + o.z]; }
  balde(m, x, z) { const i = Math.floor(x / this.T), j = Math.floor(z / this.T), k = m + i + '_' + j; let b = this.B.get(k); if (!b) this.B.set(k, b = { m, p: [], n: [], u: [], c: [], i: [], t: m === 'ladrillo' ? [] : null, b: [] }); return b; }
  choca(x, y0, z, hx, hz, y1, a, fi, o = {}) { const [X, Z] = this.mundo(x, z), b = this.F.box(X, Z, hx, hz, this.M.y + y0, this.M.y + y1, this.M.a + a, fi, o); this.Z.cajas.push(b); return b; }
  // ---------- bloque ----------
  // acá solo se decide y se anota; los vértices se hacen en cerrar(), de a poco
  caja(m, x, y, z, sx, sy, sz, o = {}) {
    const D = DEF[m], M = this.M, r = this.r, a = M.a + (o.a || 0), [CX, CZ] = this.mundo(x, z), CY = M.y + y + sy / 2, inc = !!(o.rx || o.rz); if (o.ch !== false && !inc) this.choca(x, y, z, sx / 2, sz / 2, y + sy, o.a || 0, o.fi || D.fi, o.nt ? { nt: true } : {});
    const T_ = o.t ?? 1, tr = Array.isArray(T_), tn = (o.liso ? 1 : .93 + .14 * r()) * this.os, C = tr ? [T_[0] * tn, T_[1] * tn, T_[2] * tn] : [T_ * tn, T_ * tn, T_ * tn], ch = m === 'ladrillo' && !o.off && Math.max(sx, sy, sz) < 1.75, /* en un pedazo chico va ladrillo limpio, sin revoque ni musgo */ of = o.off || (ch ? [4.0 + r() * .3 + sx / 2, .95 + sy / 2, 4.0 + r() * .3 + sz / 2] : [r() * 7, m === 'ladrillo' ? sy / 2 : r() * 7, r() * 7]), tb = Math.floor(r() * 5), vo = r();
    this.D.push([0, this.balde(m, CX, CZ), D, CX, CY, CZ, sx, sy, sz, a, o.rx || 0, o.rz || 0, inc, C, of, o.k || 1, tb, vo, o.base == null ? null : o.base + M.y, o]); return this;
  }
  hazCaja([, B, D, CX, CY, CZ, sx, sy, sz, a, rx, rz, inc, C, of, ek, tb, vo, bs, o]) {
    const q = _q.setFromEuler(_e.set(rx, a, rz, 'YXZ')), E = [sx, sy, sz], lar = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2, una = D.veta && !o.v, ax_ = [_x.set(1, 0, 0).applyQuaternion(q), _y.set(0, 1, 0).applyQuaternion(q), _z.set(0, 0, 1).applyQuaternion(q)], Pp = B.p, Nn = B.n, Uu = B.u, Cc = B.c, Ii = B.i, PA = this.PA;
    for (let ax = 0; ax < 3; ax++) for (let s = 1; s > -2; s -= 2) {
      if (ax === 1 && s < 0 && !o.ab && !inc) continue; if (o.sin && o.sin.includes((s > 0 ? '+' : '-') + 'xyz'[ax])) continue; const u = ax === 0 ? 2 : 0, w = ax === 1 ? 2 : 1; let U = u, W = w; if (D.veta && U === lar) { U = w; W = u; } const nv = ax_[ax], nx = nv.x * s, ny = nv.y * s, nz = nv.z * s, gu = Math.max(1, Math.ceil(E[u] / PA)), gw = Math.max(1, Math.ceil(E[w] / PA)), fs = ax === 1 ? (s > 0 ? 1.06 : .62) : 1, dar = ax === 2 ? s < 0 : s > 0, Vw = [], du = ax_[u], dw = ax_[w], h0 = s * E[ax] / 2;
      for (let k = 0; k <= gw; k++) Vw.push(k / gw - .5); if (bs != null && ax !== 1) { for (const h of [.3, 1.1]) { const t = (bs + h - CY) / sy; if (t > -.49 && t < .49 && !Vw.some((v) => Math.abs(v - t) < .02)) Vw.push(t); } Vw.sort((p, t) => p - t); }
      const b0 = Pp.length / 3, nU = gu + 1, ox = CX + nv.x * h0, oy = CY + nv.y * h0, oz = CZ + nv.z * h0; for (const vw of Vw) { const lw0 = vw * E[w], oc = bs != null && ax !== 1 ? lerp(.52, 1, smooth(-.1, 1.0, CY + lw0 - bs)) : 1, g = fs * oc; for (let i = 0; i <= gu; i++) {
        const lu0 = (i / gu - .5) * E[u], lu = U === u ? lu0 : lw0, lw = W === w ? lw0 : lu0; Pp.push(ox + du.x * lu0 + dw.x * lw0, oy + du.y * lu0 + dw.y * lw0, oz + du.z * lu0 + dw.z * lw0); Nn.push(nx, ny, nz); Cc.push(C[0] * g, C[1] * g, C[2] * g);
        if (una) Uu.push((tb + .06 + .88 * (lu / E[U] + .5)) / 5, lw / D.e[1] + vo); else Uu.push((lu + of[U]) / (D.e[0] * ek), (lw + of[W]) / (D.e[1] * ek)); if (B.t) this.tang(B, D, ax_[U], ax_[W]);
      } }
      for (let k = 0; k < Vw.length - 1; k++) for (let i = 0; i < gu; i++) { const A = b0 + k * nU + i, A1 = A + 1, D0 = A + nU, D1 = D0 + 1; if (dar) Ii.push(A, D1, A1, A, D0, D1); else Ii.push(A, A1, D1, A, D1, D0); }
    }
  }
  // para el relieve del ladrillo: hacia dónde crecen u y v (lo mismo que da tangentes(), sin tener que sacarlo de los triángulos)
  tang(B, D, u, v) { const a = 1 / D.e[0], b = 1 / D.e[1], m = 1 / Math.max(a, b); B.t.push(u.x * a * m, u.y * a * m, u.z * a * m); B.b.push(v.x * b * m, v.y * b * m, v.z * b * m); }
  // ---------- pared ----------
  muro(m, ax, az, bx, bz, o = {}) {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, a = Math.atan2(-dz, dx), g = o.g || .16, y = o.y || 0, al = o.al || 2.7, V = (o.va || []).slice().sort((p, q) => p[0] - q[0]), uo = o.uo ?? this.r() * 8, P = (s0, s1, y0, y1) => { if (s1 - s0 < .01 || y1 - y0 < .01) return; const s = (s0 + s1) / 2; this.caja(m, ax + dx * s, y + y0, az + dz * s, s1 - s0, y1 - y0, g, { ...o, a, off: [s + uo, (y0 + y1) / 2, 0], base: o.base ?? null, liso: true, ab: y0 > .05 || o.ab }); };
    let s = 0; for (const [s0, s1, y0, y1] of V) { P(s, s0, 0, al); P(s0, s1, 0, y0); P(s0, s1, y1, al); s = s1; } P(s, len, 0, al); return { a, dx, dz, len, p: (d) => [ax + dx * d, az + dz * d] };
  }
  // caño, tronco o poste: va de un punto al otro. ch: choca como caja (sólo derecho)
  cano(m, x0, y0, z0, x1, y1, z1, r0, r1 = r0, o = {}) {
    const D = DEF[m], M = this.M, [ax, az] = this.mundo(x0, z0), [bx, bz] = this.mundo(x1, z1), T_ = o.t ?? 1, C = (Array.isArray(T_) ? T_ : [T_, T_, T_]).map((v) => v * this.os); this.D.push([1, this.balde(m, (ax + bx) / 2, (az + bz) / 2), D, [ax, y0 + M.y, az], [bx - ax, y1 - y0, bz - az], r0, r1, C, this.r() * 3, o]);
    if (o.ch) { const r = Math.max(r0, r1), L = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1; if (Math.abs(y1 - y0) / L > .9) this.choca((x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, r * .88, r * .88, Math.max(y0, y1), 0, o.fi || D.fi, o.nt ? { nt: true } : {}); else this.choca((x0 + x1) / 2, Math.min(y0, y1) - r * .9, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2, r * .85, Math.max(y0, y1) + r * .9, Math.atan2(-(z1 - z0), x1 - x0), o.fi || D.fi, o.nt ? { nt: true } : {}); } return this;
  }
  hazCano([, B, D, A, d, r0, r1, C, uo, o]) {
    const N = o.n || 8, L = Math.hypot(...d) || 1, t = _x.set(d[0] / L, d[1] / L, d[2] / L), p = _y.set(0, 1, 0); if (Math.abs(t.y) > .9) p.set(1, 0, 0); p.cross(t).normalize(); const q = _z.crossVectors(t, p), K = Math.max(1, Math.ceil(L / this.PA)), b0 = B.p.length / 3, nu = Math.max(1, Math.round(6.28 * r0 / D.e[0]));
    for (let k = 0; k <= K; k++) { const f = k / K, r = lerp(r0, r1, f), X = A[0] + d[0] * f, Y = A[1] + d[1] * f, Z = A[2] + d[2] * f; for (let i = 0; i <= N; i++) { const h = i / N * Math.PI * 2, c = Math.cos(h), s = Math.sin(h), nx = p.x * c + q.x * s, ny = p.y * c + q.y * s, nz = p.z * c + q.z * s; B.p.push(X + nx * r, Y + ny * r, Z + nz * r); B.n.push(nx, ny, nz); B.u.push(i / N * nu + uo, L * f / D.e[1]); B.c.push(C[0], C[1], C[2]); if (B.t) this.tang(B, D, _n.set(-p.x * s + q.x * c, -p.y * s + q.y * c, -p.z * s + q.z * c), t); } }
    for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = b0 + k * (N + 1) + i, b = a + N + 1; B.i.push(a, a + 1, b + 1, a, b + 1, b); } if (o.tapas === false) return;
    for (let e = 0; e < 2; e++) { const sg = e ? 1 : -1, r = e ? r1 : r0, c0 = B.p.length / 3; if (r < .012) continue; const X = A[0] + d[0] * e, Y = A[1] + d[1] * e, Z = A[2] + d[2] * e, nx = t.x * sg, ny = t.y * sg, nz = t.z * sg; for (let i = -1; i <= N; i++) { const h = i / N * Math.PI * 2, c = i < 0 ? 0 : Math.cos(h), s = i < 0 ? 0 : Math.sin(h); B.p.push(X + (p.x * c + q.x * s) * r, Y + (p.y * c + q.y * s) * r, Z + (p.z * c + q.z * s) * r); B.n.push(nx, ny, nz); B.u.push(.5 + c * r / D.e[0], .5 + s * r / D.e[1]); B.c.push(C[0], C[1], C[2]); if (B.t) this.tang(B, D, p, q); } for (let i = 0; i < N; i++) if (sg > 0) B.i.push(c0, c0 + 1 + i, c0 + 2 + i); else B.i.push(c0, c0 + 2 + i, c0 + 1 + i); }
  }
  // un plano suelto, de cuatro puntos (techos inclinados, lonas). Se ve de los dos lados
  plano(m, P, o = {}) { const W = P.map((p) => { const [x, z] = this.mundo(p[0], p[2]); return new T.Vector3(x, p[1] + this.M.y, z); }), T_ = o.t ?? 1; this.D.push([2, this.balde(m, (W[0].x + W[2].x) / 2, (W[0].z + W[2].z) / 2), DEF[m], W, (Array.isArray(T_) ? T_ : [T_, T_, T_]).map((v) => v * this.os), this.r() * 4, o]); return this; }
  hazPlano([, B, D, W, C, uo, o]) {
    const n = _n.crossVectors(_v.subVectors(W[1], W[0]), _x.subVectors(W[3], W[0])).normalize(), lu = W[0].distanceTo(W[1]), lv = W[0].distanceTo(W[3]), gu = Math.max(1, Math.ceil(lu / this.PA)), gv = Math.max(1, Math.ceil(lv / this.PA)), a = _y, b = _z, cae = o.cae || 0, du = W[1].clone().sub(W[0]).normalize(), dv = W[3].clone().sub(W[0]).normalize();
    for (let s = 1; s > (o.una ? 0 : -2); s -= 2) { const b0 = B.p.length / 3, k = s < 0 ? .72 : 1; for (let j = 0; j <= gv; j++) for (let i = 0; i <= gu; i++) { const u = i / gu, v = j / gv; a.lerpVectors(W[0], W[1], u); b.lerpVectors(W[3], W[2], u); a.lerp(b, v); if (cae) a.y -= cae * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); B.p.push(a.x + n.x * s * .004, a.y + n.y * s * .004, a.z + n.z * s * .004); B.n.push(n.x * s, n.y * s, n.z * s); B.u.push(u * lu / D.e[0] + uo, v * lv / D.e[1]); B.c.push(C[0] * k, C[1] * k, C[2] * k); if (B.t) this.tang(B, D, du, dv); } for (let j = 0; j < gv; j++) for (let i = 0; i < gu; i++) { const A = b0 + j * (gu + 1) + i, E = A + gu + 1; if (s > 0) B.i.push(A, A + 1, E + 1, A, E + 1, E); else B.i.push(A, E + 1, A + 1, A, E, E + 1); } }
  }
  cartel(k, x, y, z, a, w, h, t = 1) { this.en(x, y, z, a, () => { const W = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([p, q]) => { const [X, Z] = this.mundo(p, 0); return new T.Vector3(X, q + this.M.y, Z); }); this.D.push([3, this.balde('letras', W[0].x, W[0].z), SITIO[k], W, t]); }); return this; }
  hazCartel([, B, S, W, t]) { const n = _n.crossVectors(_v.subVectors(W[1], W[0]), _x.subVectors(W[3], W[0])).normalize(), b0 = B.p.length / 3, u0 = (S[0] + 1) / ANCHO, u1 = (S[0] + S[2] - 1) / ANCHO, v1 = 1 - (S[1] + 1) / ALTO, v0 = 1 - (S[1] + S[3] - 1) / ALTO; [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { B.p.push(W[i].x, W[i].y, W[i].z); B.n.push(n.x, n.y, n.z); B.u.push(u, v); B.c.push(t, t, t); }); B.i.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); }
  // ---------- enredadera ----------
  // sobre una pared de a hasta b. lado: 1 o -1 · n: cuántos manchones · alto(s): hasta dónde llega la pared ahí
  hiedra(ax, az, bx, bz, lado, n, alto, o = {}) {
    [ax, az] = this.mundo(ax, az); [bx, bz] = this.mundo(bx, bz); const r = this.r, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, a = Math.atan2(-dz, dx), nx = Math.sin(a) * lado, nz = Math.cos(a) * lado, y0 = (o.y || 0) + this.M.y, G = o.g || .18, H = typeof alto === 'function' ? alto : () => alto, q = new T.Quaternion(), e = new T.Euler();
    for (let k = 0; k < n; k++) { const s0 = (k + r()) / n * len, cae = r() < (o.cae ?? .55), an = .7 + r() * 1.7, al = 1.1 + r() * 1.9, c = Math.round(12 + an * al * 15); for (let i = 0; i < c; i++) { const u = (r() + r() + r()) / 1.5 - 1, s = s0 + u * an; if (s < .1 || s > len - .1) continue; const top = H(s), v = r(), y = cae ? top + .06 - v * al * (1 - Math.abs(u) * .7) : v * v * al * (1 - Math.abs(u) * .6) + .1; if (y > top + .1 || y < 0) continue; const sz = .30 + r() * .30, off = G + .045 + r() * .075; e.set((r() - .5) * .35 - .12, Math.atan2(nx, nz) + (r() - .5) * .5, (r() - .5) * 2.4, 'YXZ'); q.setFromEuler(e); const b = 1.0 + r() * .5; this.H.push({ p: [ax + dx * s + nx * off, y0 + y, az + dz * s + nz * off], q: q.clone(), s: [sz, sz], c: [0, 0, .5, .5], t: [b * (.9 + r() * .25), b, b * .85] }); } } return this;
  }
  // ---------- terminar ----------
  // pasa todo a mallas, de a una (es un generador: no frena el juego)
  *cerrar(grupo) {
    const M = materiales(), D = this.D; for (let i = 0; i < D.length; i++) { const d = D[i]; if (d[0] === 0) this.hazCaja(d); else if (d[0] === 1) this.hazCano(d); else if (d[0] === 2) this.hazPlano(d); else this.hazCartel(d); D[i] = null; if (i % 6 === 5) yield; } D.length = 0; for (const b of this.B.values()) { if (!b.i.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); if (b.t) { g.setAttribute('aT', new T.Float32BufferAttribute(b.t, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(b.b, 3)); } g.computeBoundingSphere(); const o = new T.Mesh(g, M[b.m]); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.renderOrder = 1; grupo.add(o); this.Z.mallas.push(o); yield; }
    this.B.clear(); const S = new Map(); for (const h of this.H) { const k = Math.floor(h.p[0] / TAM) + '_' + Math.floor(h.p[2] / TAM); let l = S.get(k); if (!l) S.set(k, l = []); l.push(h); } for (const l of S.values()) { const im = laminas(geoHiedra(), M.hiedra, l); im.castShadow = im.receiveShadow = true; im.customDepthMaterial = M.somHiedra; im.renderOrder = 2; grupo.add(im); this.Z.mallas.push(im); this.Z.hiedras.push(im); yield; } this.H.length = 0;
  }
}
export { clamp };
