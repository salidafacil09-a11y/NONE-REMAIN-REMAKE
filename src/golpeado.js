// Lo que le pasa a un cuerpo cuando le pegan. Es el mismo para el jugador y para los humanos enemigos
//   REFLEJO   un suspiro antes: lo ve venir, se encoge, corre la cara y levanta el brazo de ese lado. No frena nada, es el cuerpo solo
//   IMPACTO   la parte golpeada se va con el golpe y el resto la sigue con un poco de atraso: en un golpe a la cabeza manda la cabeza; en
//             uno al cuerpo la cabeza llega última. Los pies salen a buscar equilibrio y mientras tanto no se manda sobre el cuerpo
//   RESACA    uno o dos segundos en los que se agarra donde le dolió, sacude la cabeza o renguea
// p es la potencia: .4 un cachetazo · .7 un machetazo · 1 un batazo · 1.5 una maza. Todo lo demás sale de ahí
// En el espacio del cuerpo x es la izquierda, así que s = 1 quiere decir que el golpe lo empuja para su izquierda (vino de la derecha)
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { clamp, lerp, sat, smooth, Spring } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), H0 = .95, sin = Math.sin;
const _a = V(), _b = V(), _p0 = V(), _p1 = V(), _q = Q(), _q0 = Q(), _q1 = Q(), _c = Q(), _e = new T.Euler();
// ---------- cuánto y por cuánto tiempo ----------
// de daño a potencia. Al jugador le pegan con números más chicos que a los enemigos
export const potencia = (d, f, npc) => clamp(npc ? .20 + d / 125 + f * .055 : .14 + d * .0265, .30, 1.6);
const CTL = (p) => (p < .42 ? .10 : lerp(.14, .66, (p - .42) / 1.12)), DUR = (p) => .32 + .44 * p, LEJOS = (p) => .08 + .60 * Math.pow(p, 1.6), TARDA = (p) => .19 + .19 * p;
// la forma del golpe en el tiempo: entra de una, se queda un instante, afloja y se pasa un poquito para el otro lado
function onda(t, p, atraso = 0) { t -= atraso; if (t <= 0) return 0; const a = .060 + .018 * p, q = a + .035 + .085 * p, f = q + .17 + .27 * p; if (t < a) return 1 - Math.pow(1 - t / a, 2.3); if (t < q) return 1 - .12 * (t - a) / (q - a); if (t < f) return .88 * (1 - smooth(q, f, t)); return -.09 * sin(Math.PI * sat((t - f) / .26)); }
const va = (u) => 1 - Math.pow(1 - sat(u), 2.35);
const eu = (q, y, x, z) => q.setFromEuler(_e.set(x, y, z, 'YXZ'));
export class Golpeado {
  constructor(j) { this.j = j; this.ref = new Spring(); this.k = {}; for (const n of ['x', 'z', 'g', 'cx', 'cy', 'cz', 'b']) this.k[n] = { x: 0, v: 0 }; this.limpia(); }
  limpia() { this.g = this.dol = null; this.ref.set(0); this.tv = -1; this.rl = 1; this.ra = 'cabeza'; this.rf = 0; this.w = 0; this.racha = 0; this.tU = 9; this.manda = this.duro = false; for (const n in this.k) this.k[n].x = this.k[n].v = 0; }
  // ---------- lo ve venir ----------
  // t: cuánto falta · lx lz: hacia dónde lo va a empujar (visto por él) · alto: 'cabeza' 'pecho' 'pierna'
  viene(t, lx, lz, alto) { if (t < 0 || t > .24) return; if (this.tv < 0 || t < this.tv) { this.tv = t; this.rl = Math.abs(lx) > .22 ? Math.sign(lx) : this.rl; this.rf = Math.abs(lx) > .34 ? 0 : 1; this.ra = alto; } this.vivo = .06; }
  // ---------- le pegaron ----------
  // o: { p, lx, ly, lz (hacia dónde va el golpe, visto por él), wx, wz (hacia dónde lo corre, en el mundo), z zona, tor, firme (lo siente pero no lo mueve) }
  pega(o) {
    const p = clamp(o.p, .3, 1.6); this.racha = this.tU < 1.3 ? this.racha + 1 : 0; this.tU = 0; const h = Math.hypot(o.lx, o.lz), /* derecho de arriba o de abajo: se dobla sobre sí mismo */ lx = h < .15 ? 0 : o.lx / h, lz = h < .15 ? -1 : o.lz / h, z = o.z === 'pie' ? 'pierna' : o.z === 'cabeza' || o.z === 'pierna' || o.z === 'brazo' || o.z === 'vientre' ? o.z : 'pecho', s = Math.abs(lx) > .12 ? Math.sign(lx) : Math.sign(o.tor || 0) || this.rl, l = Math.hypot(o.wx, o.wz) || 1;
    // cada golpe seguido ata un poco menos: no se puede tener a nadie clavado para siempre
    const ct = o.firme ? 0 : CTL(p) * (1 - .16 * Math.min(3, this.racha)), g = { t: 0, p, lx, lz, ly: o.ly || 0, s, z, m: .22 + .78 * p, D: DUR(p), T: TARDA(p), dist: o.firme ? 0 : LEJOS(p) * (o.lejos ?? 1), x: o.wx / l, z_: o.wz / l, ct, firme: !!o.firme, tor: o.tor || 0, wl: lx * lx, wf: lz < 0 ? lz * lz : 0, wb: lz > 0 ? lz * lz : 0, ch: false, giro: o.firme ? 0 : (o.giro || 0) * lx * Math.abs(lx), /* si venía corriendo no se clava: la carrera se le va en dos pasos */ vx: this.j.vel.x * .62, vz: this.j.vel.z * .62 }; { const c = g.vx * g.x + g.vz * g.z_; if (c < 0) { g.vx -= g.x * c * .8; g.vz -= g.z_ * c * .8; } }
    if (o.firme) g.m *= .55; const v = this.g; if (v && v.t < v.D && v.m * .7 > g.m && o.firme) { this.roce(lx, lz, p * 2.4, z, o.tor); return 0; } this.g = g; this.tv = -1; this.vivo = 0;
    if (!o.firme || p > .8) this.dol = { z, s, t: 0, w: sat((p - .30) * 1.05), d: .7 + 1.5 * p }; this.manda = ct > 0; const f = this.j.an.fw; f.t *= .35; f.R *= .4; f.L *= .35; if (!o.firme) f.p *= .5; if (o.firme && this.j.golpe) g.m *= .7; return ct;
  }
  // un sacudón sin más: vence apenas esa parte y vuelve
  roce(lx, lz, k, z, tor = 0) { const K_ = this.k, c = z === 'cabeza', q = z === 'pierna' || z === 'pie'; K_.x.v += lz * k * (q ? .5 : 2.6); K_.z.v -= lx * k * (q ? .4 : 2.4); K_.g.v += (tor || lx * .5) * k * 1.7; if (c) { K_.cx.v += lz * k * 3.2; K_.cy.v += lx * k * 3.4; K_.cz.v -= lx * k * 2; } if (q) K_.b.v += k * .9; }
  // ---------- cada paso ----------
  paso(dt) {
    this.tU += dt; const g = this.g; if (g) { g.t += dt; this.manda = g.t < g.ct; if (g.t > Math.max(g.D + .30, g.T)) this.g = null; } else this.manda = false; if (this.dol && (this.dol.t += dt) > this.dol.d) this.dol = null;
    // el reflejo se arma en un parpadeo y se va solo si el golpe no llega
    if (this.vivo > 0) this.vivo -= dt; const on = this.vivo > 0 && !(g && g.t < .3); this.ref.to(on ? 1 : 0, on ? .075 : g && g.t < .3 ? .10 : .20, dt); if (this.vivo <= 0) this.tv = -1; else if (this.tv > 0) this.tv = Math.max(0, this.tv - dt);
  }
  // todavía no puede ni esquivar
  get atado() { const g = this.g; return !!g && g.t < g.ct * .55; }
  // se lo está llevando el golpe: a qué velocidad va el cuerpo
  arrastra(dt, o) { const g = this.g; if (!g || g.t > g.T || !g.dist || dt <= 0) return false; const v = g.dist * (va(g.t / g.T) - va((g.t - dt) / g.T)) / dt; const e = Math.exp(-g.t * 7.5); o.vx = g.x * v + g.vx * e; o.vz = g.z_ * v + g.vz * e; return true; }
  // cuánto gira el cuerpo entero en este paso
  vuelta(dt) { const g = this.g; return g && g.giro && g.t <= g.T ? g.giro * (va(g.t / g.T) - va((g.t - dt) / g.T)) : 0; }
  // los pies: abiertos, rápidos y un paso adelante de donde va a terminar el cuerpo
  pies(S, yaw, esc) { const g = this.g; if (!g || g.t > g.T + .16 || !g.dist) return; let r = g.dist * (1 - va(g.t / g.T)) / esc; const c = Math.cos(yaw), s = Math.sin(yaw), e = Math.exp(-g.t * 7.5) / 7.5 / esc, X = g.x * r + g.vx * e, Z = g.z_ * r + g.vz * e, l = Math.hypot(X, Z) || 1; r = Math.min(.46, l) / l; const x = (X * c - Z * s), z = (X * s + Z * c); S.vx = S.vz = 0; S.adx = x * r; S.adz = z * r; S.paso = .12; S.pasoT = .105 + .02 * g.p; S.abre = .30 + .45 * g.p; S.postura = [.07 + .05 * g.p, -.09 - .06 * g.p]; S.lado = 0; }
  // cuánto le saca a la marcha (caminar y correr): 0 nada, 1 todo
  get tapa() { const g = this.g; let w = this.ref.x * .85; if (g) w = Math.max(w, sat(g.m * 1.5) * (1 - smooth(g.D * .55, g.D + .12, g.t))); return w; }
  get pisa() { const g = this.g; return g && g.dist ? 1 - smooth(g.T, g.T + .18, g.t) : 0; }
  // ---------- la pose ----------
  poner(P, dt) {
    const j = this.j, v = P.v, an = j.an, A = j.A, K_ = this.k, g = this.g, bajo = j.vida < 35 && !j.npc ? 1 - j.vida / 35 : 0; let viv = 0, lad = 0; { const n = Math.max(1, Math.ceil(dt / .017)), h = dt / n; for (const q in K_) { const s = K_[q], d = q === 'b' ? 150 : 210, a = q[0] === 'c' ? 15 : 19; for (let i = 0; i < n; i++) { s.v += (-s.x * d - s.v * a) * h; s.x = clamp(s.x + s.v * h, -.75, .75); } viv = Math.max(viv, Math.abs(s.x)); } }
    const wr = smooth(0, 1, this.ref.x) * (j.golpe || j.esq || j.cine ? 0 : 1) * (1 - j.wCu.x) * (1 - .6 * j.wAp.x), dol = this.dol; if (viv < .002 && !g && wr < .003 && !dol && bajo <= 0) return; const cine = j.cine; if (j.esq) return; /* rodando manda la rodada */
    eu(_q0, v[K.gc], v[K.gc + 1], v[K.gc + 2]).multiply(eu(_q, v[K.co], v[K.co + 1], v[K.co + 2])); _p0.set(v[K.ca], H0 + v[K.ca + 1], v[K.ca + 2]); const m0 = [v[K.mR], v[K.mR + 1], v[K.mR + 2], v[K.mL], v[K.mL + 1], v[K.mL + 2]];
    // ---- sueltos
    { const G = K_; v[K.co + 1] += G.x.x * .85; v[K.co + 2] += G.z.x * .85; v[K.gc + 1] += G.x.x * .30; v[K.gc + 2] += G.z.x * .30; v[K.co] += G.g.x; v[K.gc] += G.g.x * .35; v[K.cz + 1] += G.x.x * .4 + G.cx.x; v[K.cz] += G.cy.x - G.g.x * .4; lad += G.cz.x; v[K.ca + 1] -= Math.abs(G.b.x) * .16 + Math.abs(G.x.x) * .05; v[K.ca + 2] += G.x.x * .10; }
    const s = g ? g.s : 1, m = g && !cine ? g.m : 0; let a = 0, b = 0, c = 0, d = 0, mano = 0, suelta = 0;
    if (m) {
      const t = g.t, p = g.p, D = g.D, L = g.wl, F = g.wf, E = g.wb, pesa = smooth(.85, 1.35, p); a = onda(t, p) * m; b = onda(t, p, .028) * m; d = onda(t, p, .060) * m; c = smooth(.09, .22, t) * (1 - smooth(D * .60, D + .10, t)); const dip = smooth(.04, .15, t) * (1 - smooth(.22 + .10 * p, .48 + .22 * p, t));
      if (g.z === 'cabeza') {
        // la cara se va con el golpe y arrastra al hombro; la cadera queda atrás
        const ab = Math.max(0, -g.ly); v[K.cz] += s * 1.15 * a * L; lad -= s * .58 * a * L; v[K.cz + 1] += a * (.12 * L - .95 * F + .80 * E + .55 * ab); v[K.co] += s * .52 * b * L + s * .22 * b * F; v[K.co + 2] -= s * .42 * b * L; v[K.co + 1] += b * (.12 * L - .50 * F + .52 * E + .30 * ab); v[K.gc] += s * .24 * d * L; v[K.gc + 2] -= s * .12 * d * L; v[K.gc + 1] += d * (-.13 * F + .16 * E); v[K.ca] += s * .055 * d * L; v[K.ca + 1] -= .045 * a + .16 * ab * a + .10 * dip * pesa; v[K.ca + 2] += d * (-.08 * F + .08 * E); mano = p > .45 ? c * sat((p - .35) * 1.8) : 0;
      } else if (g.z === 'pierna') {
        // se le va la pierna: la cadera cae de ese lado y el torso se tira encima
        v[K.ca + 1] -= .19 * a + .05 * c * m; v[K.gc + 2] -= s * .24 * a; v[K.ca] -= s * .05 * a; v[K.co + 1] += .42 * b + .22 * c * m; v[K.co + 2] += s * .26 * b; v[K.cz + 1] += .22 * b; v[K.gc] += s * .22 * a; const k = s > 0 ? K.pR : K.pL; v[k] += s * .17 * a; v[k + 2] += g.lz * .15 * a; v[k + 1] += .05 * Math.max(0, a) * (1 - c);
      } else {
        // al cuerpo: el tronco se quiebra alrededor de donde entró. Primero se lo lleva y enseguida se cierra encima
        const ve = g.z === 'vientre' ? 1 : g.z === 'brazo' ? .35 : .62; v[K.ca] += s * .105 * a * L; v[K.co] += s * .40 * a * L + g.tor * .22 * a; v[K.gc] += s * .16 * b * L; v[K.co + 2] += L * s * (-.22 * a * (1 - c) + .46 * c * m); v[K.gc + 2] += L * s * .12 * c * m; lad += L * s * (.42 * a - .10 * c); v[K.cz] -= L * s * .40 * c * m; v[K.cz + 1] += .16 * c * m * L;
        v[K.ca + 2] += -.15 * a * F + .16 * a * E; v[K.co + 1] += F * ((.34 + .60 * ve) * b + .20 * c * m) - E * .78 * a + L * .20 * c * m; v[K.gc + 1] += F * .10 * a + E * .10 * a; v[K.cz + 1] += F * (.42 * a - .30 * d) - E * .62 * d; v[K.ca + 1] -= .06 * a + .12 * dip * pesa; mano = p > .5 && F + L > .3 ? c * sat((p - .4) * 1.6) : 0;
      }
      v[K.co + 1] += .26 * c * pesa * (E > .5 ? .4 : 1); v[K.ca + 1] -= .07 * c * pesa; suelta = p > .92 && !A.fija ? c : 0;
    }
    // ---- resaca: queda doblado hacia donde le dolió, respira fuerte y sacude la cabeza
    let agarra = 0; if (dol && !cine) { const t = dol.t, w = dol.w * smooth(.30, .55, t) * (1 - smooth(dol.d - .55, dol.d, t)), q = dol.s, r = sin(t * 9.5); v[K.co + 1] += (.13 + .025 * r) * w; v[K.ca + 1] -= (.030 + .006 * r) * w; if (dol.z === 'cabeza') { v[K.cz + 1] += .20 * w; const u = sat((t - .55) / .55); v[K.cz] += .26 * sin(u * Math.PI * 5) * (1 - u) * sat(u * 6) * dol.w; lad += .10 * q * w; } else if (dol.z === 'pierna') { v[K.gc + 2] -= q * .09 * w; v[K.co + 2] += q * .10 * w; } else { v[K.co + 2] += q * .13 * w; v[K.cz + 1] += .10 * w; } agarra = w * (1 - smooth(.75 + .45 * dol.w, 1.15 + .65 * dol.w, t)) * (j.golpe || j.corre || j.wCu.x > .2 || j.wAp.x > .2 || j.esq ? 0 : 1); }
    if (bajo > 0 && !cine) { const r = sin(an.t * 4.4); v[K.co + 1] += (.12 + .02 * r) * bajo; v[K.ca + 1] -= .022 * bajo; v[K.cz + 1] += .05 * bajo; }
    // ---- reflejo: el hombro de ese lado sube y se adelanta, la cara mira para el otro
    if (wr > .003) { const q = this.rl, l = 1 - this.rf; if (this.ra === 'pierna') { v[K.ca + 1] -= .11 * wr; v[K.co + 1] += .22 * wr; v[K.ca + 2] -= .06 * wr; } else { const co = this.ra === 'pecho' ? 1 : 0; v[K.cz] += q * .56 * wr * l; v[K.cz + 1] += (.26 + .10 * this.rf) * wr; lad += q * .26 * wr * l; v[K.co] += q * .38 * wr * l; v[K.co + 1] += (.22 + .14 * this.rf) * wr; /* si viene a las costillas se cierra para ese lado; si viene a la cara se va para el otro */ v[K.co + 2] += q * (co ? .20 : -.16) * wr * l; v[K.gc] += q * .12 * wr * l; v[K.ca + 1] -= .10 * wr; v[K.ca] += q * .045 * wr * l; v[K.ca + 2] -= (.03 + .07 * this.rf) * wr; } }
    // ---- las manos van con el tronco: si no, quedan clavadas en el aire
    eu(_q1, v[K.gc], v[K.gc + 1], v[K.gc + 2]).multiply(eu(_q, v[K.co], v[K.co + 1], v[K.co + 2])); _p1.set(v[K.ca], H0 + v[K.ca + 1], v[K.ca + 2]); _c.copy(_q1).multiply(_q.copy(_q0).invert()); const ap = 1 - .5 * j.wAp.x; if (!cine) { _q.identity().slerp(_c, .86 * ap); for (const [k, i] of [[K.mR, 0], [K.mL, 3]]) { _a.set(m0[i], m0[i + 1], m0[i + 2]).sub(_p0).applyQuaternion(_q).add(_p1); v[k] = lerp(v[k], _a.x, .92); v[k + 1] = lerp(v[k + 1], _a.y, .92); v[k + 2] = lerp(v[k + 2], _a.z, .92); } P.R.premultiply(_q); P.L.premultiply(_q); if (A.vara) { _q.slerp(_c.identity(), .5); P.A.premultiply(_q); } }
    if (!cine) this.brazos(P, { a, b, c, d, s, g, mano, suelta, wr, agarra, dol, dos: !!(A.L && !A.una), fija: !!A.fija }); an.ladea = clamp((an.ladea || 0) + lad, -.95, .95);
    v[K.cz] = clamp(v[K.cz], -1.35, 1.35); v[K.cz + 1] = clamp(v[K.cz + 1], -1.05, 1.05);
  }
  // un punto del cuerpo (parado, sin girar) llevado a donde está ahora. cab: va pegado a la cabeza
  punto(P, x, y, z, cab) { const v = P.v; _p1.set(v[K.ca], H0 + v[K.ca + 1], v[K.ca + 2]); if (cab) { eu(_q, v[K.cz], v[K.cz + 1], 0); return _a.set(0, .40, -.01).applyQuaternion(_q1).add(_p1).add(_b.set(x, y - 1.40, z).applyQuaternion(_q)); } const u = sat((y - .95) / .34); _q.copy(eu(_q, v[K.gc], v[K.gc + 1], v[K.gc + 2])).slerp(_q1, u); return _a.set(x, y - H0, z).applyQuaternion(_q).add(_p1); }
  brazos(P, o) {
    const v = P.v, j = this.j, A = j.A, { a, b, c, d, s, g, wr } = o, una = !o.dos, man = A.clase === 'manos', L = una && !(v[K.ag] > .5 && A.L && !A.una) && !(A.clase === 'corta' && v[K.ag] > .5), lleva = (l, x, y, z, w, bx, by, bz, ex, ey, ez, cx, cy, cz, de) => { if (w <= .002) return; const i = l === 'R', k = i ? K.mR : K.mL, e = i ? K.eR : K.eL, f = i ? K.dR : K.dL; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); if (bx != null) { giroMano(_q, _b.set(bx, by, bz), _p0.set(ex, ey, ez)); P[l].slerp(_q, w); } if (cx != null) { v[e] = lerp(v[e], cx, w); v[e + 1] = lerp(v[e + 1], cy, w); v[e + 2] = lerp(v[e + 2], cz, w); } if (de != null) v[f] = lerp(v[f], de, w); };
    // ---- reflejo: el antebrazo de ese lado sube al costado de la cara; el otro se cierra contra el pecho
    if (wr > .003 && this.ra !== 'pierna') {
      const q = this.rl, al = this.ra === 'cabeza' ? 1.53 : 1.47, w = wr * .95; if (o.dos && !A.vara && A.g !== 'asta' && A.fam !== 'guadana' && !this.rf) { /* a dos manos: el arma parada entre el golpe y el cuerpo */ const p = this.punto(P, -q * .11 - .02, 1.20, .30); lleva('R', p.x, p.y, p.z, w * .85, -q * .22, .95, .02, .1, -.05, 1, null, null, null, null); } if (this.rf) { if (L) { const p = this.punto(P, .10, al - .06, .34); lleva('L', p.x, p.y, p.z, w, -.55, .80, -.1, .1, .3, 1, .8, -.6, .1, .25); } if (una && !o.fija) { v[K.mR + 1] += .08 * w; v[K.mR + 2] -= .05 * w; } }
      else if (q > 0) { if (una && !o.fija && !A.vara) { const p = this.punto(P, -.225, al, .20); if (man) lleva('R', p.x, p.y, p.z, w, .20, .92, -.30, -.35, .30, .9, -.7, -.9, .35, 2.0); else lleva('R', p.x + .02, p.y - .04, p.z + .03, w, -.10, .93, -.34, -.45, .20, .85, -.7, -.9, .30, null); } else if (!o.dos || A.vara || A.g === 'asta') { v[K.mR] -= .03 * w; v[K.mR + 1] += .11 * w; v[K.mR + 2] -= .02 * w; } if (L) { const p = this.punto(P, .07, 1.25, .25); lleva('L', p.x, p.y, p.z, w * .85, -.6, .75, .1, -.2, .4, .9, .8, -.7, .1, .9); } }
      else { if (L) { const p = this.punto(P, .215, al, .20); lleva('L', p.x, p.y, p.z, w, -.20, .92, -.30, .35, .30, .9, .7, -.9, .35, man ? 2.0 : 1.1); } else if (A.vara || A.g === 'asta' || o.fija) { v[K.mR] += .05 * w; v[K.mR + 1] += .11 * w; } if (una && !o.fija && !A.vara) { const p = this.punto(P, -.12, 1.16, .24); v[K.mR] = lerp(v[K.mR], p.x, w * .7); v[K.mR + 1] = lerp(v[K.mR + 1], p.y, w * .7); v[K.mR + 2] = lerp(v[K.mR + 2], p.z, w * .7); } }
    }
    // la muñeca afloja: la punta del arma se queda atrás del golpe y después cae
    if (g && a && !man && !A.vara) { const x = (a - d) * .75, y = d * (o.fija ? .16 : .42) * smooth(.5, 1, g.p); _q.setFromAxisAngle(_b.set(-g.lz, 0, g.lx).normalize(), o.fija ? x * .4 : x); P.R.premultiply(_q); _q.setFromAxisAngle(_b.set(1, 0, 0), y); P.R.premultiply(_q); }
    if (g && a) {
      // ---- los brazos llegan tarde a todos lados: se quedan atrás del golpe y después salen a buscar equilibrio
      const m = Math.max(0, d), ax = -g.lx * .10 * (a - d), az = -g.lz * .16 * (a - d); v[K.mR] += ax; v[K.mR + 2] += az; v[K.mL] += ax; v[K.mL + 2] += az; const vu = m * smooth(.45, 1.0, g.p);
      if (o.suelta > 0 && o.dos) v[K.ag] *= 1 - o.suelta; const li = L || o.suelta > .5; if (vu > .01) { if (li) lleva('L', s > 0 ? .56 : .34, 1.10 + .10 * g.wl, g.lz < -.5 ? .40 : .06, Math.min(.8, vu * (s > 0 || g.wl < .5 ? .75 : .35)), .1, .5, .8, .75, .1, .3, .7, -.35, -.5, .12); if (una && !o.fija) lleva('R', s < 0 ? -.54 : -.38, .98 + .08 * g.wl, g.lz < -.5 ? .34 : .04, Math.min(.7, vu * (s < 0 || g.wl < .5 ? .6 : .30)), null, null, null, null, null, null, -.7, -.3, -.5, null); else if (o.dos) { v[K.mR + 1] -= .07 * vu; v[K.mR] -= .05 * vu * s; } }
    }
    // ---- y la mano libre va a donde le dolió
    const li = L || o.suelta > .5, w1 = Math.max(o.mano, o.agarra * .85), D = g && o.mano >= o.agarra * .85 ? g : o.dol; if (li && w1 > .01 && D) { const q = D.s, w = smooth(0, 1, w1); if (D.z === 'cabeza') { const p = this.punto(P, -q * (q < 0 ? .105 : .06), 1.565, q < 0 ? .075 : .135, true); lleva('L', p.x, p.y, p.z, w, -.35, .85, -.35, q < 0 ? -.75 : -.9, .45, q < 0 ? .1 : -.2, .8, -.55, .25, .55); } else if (D.z === 'pierna') { const p = this.punto(P, .12, .74, .20); lleva('L', p.x, p.y, p.z, w * .8, -.8, .1, .3, -.1, -.95, .2, .9, .1, -.3, .6); } else { const p = this.punto(P, -q * (q < 0 ? .175 : .09), D.z === 'vientre' ? 1.03 : 1.14, q < 0 ? .115 : .175); lleva('L', p.x, p.y, p.z, w, -.25, .55, .75, q < 0 ? -.55 : -.95, -.25, q < 0 ? .3 : -.1, .95, -.20, -.15, .6); } }
    void b; void c;
  }
}
