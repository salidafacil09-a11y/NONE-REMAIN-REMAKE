// La espada de luz del Purificador. No la lleva encima: la saca de la mano cuando quiere, crece de golpe, y si pasa un rato sin usarla se le
// deshace en pétalos. Es más larga que él. La hoja es maciza y blanca, con el filo rosado (así se lee contra el cielo); el resto es luz
//   saca() · guarda() · rompe()   aparece, se deshace, o se le quiebra de golpe (le rompieron la postura)
//   update(dt, e, q)              q: { n: qué recorrido, u0, u1: de qué momento a cuál } o null: le flota al costado
//   ro                            1: este golpe va en rojo, no se desvía. Le sube desde la mano hasta la punta
// Cada golpe es un recorrido (RUTAS): por dónde va la mano y hacia dónde apunta la hoja, visto por él. De ahí sale todo: el brazo llega solo
// (cinemática inversa), la estela es el arco de verdad, y P guarda lo que la hoja barrió en este cuadro (nP tramos), para que a 20 o a
// 60 FPS corte lo mismo
import * as T from 'three';
import { luces, tira } from './rojo.js';
import { angDiff, clamp, damp, lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI;
const lejos = (p, c) => sat((p.distanceTo(c) - 1.1) / 1.5);
export const LARGO = 2.75; const BASE = .16, SALE = .24, VA = .55, HOMBRO = [-.132, 1.732, -.02], DURA = .17, CAP = 72;
// [momento, x, y, z de la mano desde el hombro derecho (x: a su izquierda, z: adelante), vuelta y altura de la hoja, cuánto busca con la
// altura al que tiene enfrente (0-1; 2: la punta va al piso), cuánto se estira, curva]. Todos arrancan de donde haya quedado
const RUTAS = {
  // de derecha a izquierda, casi una vuelta entera
  luna: [[.30, -.50, .02, -.20, -2.05, .72, 0, 1, 'o'], [.46, -.53, .02, -.28, -2.45, .62, 0, 1, 's'], [.545, -.42, -.30, .16, -1.55, .02, 1, 1, 'i'], [.665, .30, -.34, .58, 1.10, 0, 1, 1, 'l'], [.755, .52, -.26, .26, 2.15, .06, .5, 1, 'o'], [.88, .52, -.22, .14, 2.45, .14, .2, 1, 's'], [1, .34, -.36, .30, 1.90, -.20, 0, 1, 's']],
  // el revés: vuelve por donde fue
  lunaL: [[.24, .50, -.04, .06, 2.25, .58, 0, 1, 'o'], [.37, .50, -.06, .02, 2.55, .50, 0, 1, 's'], [.45, .40, -.32, .30, 1.55, .02, 1, 1, 'i'], [.585, -.42, -.34, .52, -1.10, 0, 1, 1, 'l'], [.675, -.62, -.26, .16, -2.05, .08, .5, 1, 'o'], [.82, -.60, -.20, .02, -2.30, .16, .2, 1, 's'], [1, -.30, -.46, .16, -1.10, -.45, 0, 1, 's']],
  // de arriba para abajo: se estira hasta ser una viga y parte el piso
  sentencia: [[.28, -.10, .52, .10, -.10, 1.25, 0, 1.20, 'o'], [.46, .04, .60, -.10, 0, 2.10, 0, 1.55, 's'], [.52, .04, .52, .22, 0, 1.30, .2, 1.58, 'i'], [.585, .05, -.42, .50, 0, 0, 2, 1.58, 'l'], [.80, .05, -.44, .50, 0, 0, 2, 1.50, 's'], [1, -.20, -.50, .20, -.35, -.55, 0, 1, 's']],
  // la lleva para atrás, te apunta y se tira
  aguja: [[.28, -.46, .20, -.22, -.10, .04, 1, 1, 'o'], [.46, -.50, .24, -.34, 0, .02, 1, 1.05, 's'], [.53, -.06, -.14, .58, 0, 0, 1, 1.18, 'i'], [.74, -.04, -.16, .60, 0, 0, 1, 1.15, 's'], [1, -.22, -.44, .18, -.40, -.50, 0, 1, 's']],
  // con alas: arriba, de punta para abajo, y se deja caer con ella adelante
  estrella: [[.30, .13, .56, .16, 0, -1.10, 0, 1.15, 'o'], [.56, .13, .62, .06, 0, -1.30, 0, 1.40, 's'], [.62, .13, .40, .34, 0, -.85, 0, 1.45, 's'], [.69, .13, .16, .46, 0, -.95, 0, 1.45, 'l'], [.74, .13, -.20, .52, 0, -1.40, 0, 1.40, 'o'], [1, .13, -.24, .52, 0, -1.42, 0, 1.40, 's']],
  // con patas: la levanta con las dos manos y la clava
  clavada: [[.50, .13, .58, .20, 0, -1.30, 0, 1.15, 'o'], [.74, .13, .66, .12, 0, -1.36, 0, 1.30, 's'], [.86, .13, -.30, .50, 0, -1.48, 0, 1.30, 'i'], [1, .13, -.32, .50, 0, -1.50, 0, 1.30, 's']]
};
// qué tanto agarra también con la izquierda
const DOS = { sentencia: 1, estrella: 1, clavada: 1 }, REPOSO = { x: -.20, y: -.52, z: .16, a: -.42, l: -.72, k: 0, s: 1 };
const curva = (e, u) => (e === 'i' ? u * u * (.35 + .65 * u) : e === 'o' ? 1 - (1 - u) * (1 - u) : e === 'l' ? u : u * u * (3 - 2 * u)), C = ['x', 'y', 'z', 'a', 'l', 'k', 's'];
function va(R, u, q0, o) { let i = 0; while (i < R.length - 1 && u > R[i][0]) i++; const D = R[i], A = i ? R[i - 1] : null, t0 = A ? A[0] : 0, t = curva(D[8], sat((u - t0) / (D[0] - t0))); for (let c = 0; c < 7; c++) o[C[c]] = lerp(A ? A[c + 1] : q0[C[c]], D[c + 1], t); return o; }
export class EspadaLuz {
  constructor(J) {
    this.J = J; this.on = false; this.K = this.De = this.w = 0; this.e = { ...REPOSO }; this.q0 = { ...REPOSO }; this.o_ = { ...REPOSO }; this.r = ''; this.G = V(); this.D = V(0, -1, 0); this.wx = V(1, 0, 0); this.nP = 0; this.P = Array.from({ length: 16 }, () => ({ a: V(), b: V() })); this.tr = []; this.t = 0; this.tQ = 9; this.an = { x: 0, y: 0, z: 0, w: 0, u: 0 };
    // hoja: rombo con cuatro caras · guarda: un lirio de seis pétalos · puño: un tallo con su pimpollo. Todo en una sola malla
    const P = [], K = [], S = [], tri = (a, b, c, ka, kb, kc) => { for (const [v, k] of [[a, ka], [b, kb], [c, kc]]) { P.push(...v); K.push(...k.slice(0, 3)); S.push((v[1] + .30) / (LARGO + .30), k[3] || 0); } }, qu = (a, b, c, d, ka, kb, kc, kd) => { tri(a, b, c, ka, kb, kc); tri(a, c, d, ka, kc, kd); };
    const PE = [[0, .030], [.05, .056], [.16, .064], [.40, .060], [.66, .052], [.84, .040], [.94, .024], [1, 0]], y = (t) => .12 + t * (LARGO - .12), LO = [[1, 1, 1], [.955, .93, .975]];
    for (let i = 0; i < PE.length - 1; i++) { const [t0, w0] = PE[i], [t1, w1] = PE[i + 1], z0 = .034 * Math.min(1, w0 / .05), z1 = .034 * Math.min(1, w1 / .05); for (const sx of [1, -1]) for (const sz of [1, -1]) { const c = LO[sx * sz > 0 ? 0 : 1], fi = [...c, 1]; qu([0, y(t0), sz * z0], [sx * w0, y(t0), 0], [sx * w1, y(t1), 0], [0, y(t1), sz * z1], c, fi, fi, c); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .52, s = Math.sin(a), c = Math.cos(a), px = c, pz = -s, L = i % 2 ? .24 : .31, pt = (r, h, w) => [s * r + px * w, h, c * r + pz * w], M = [.98, .97, .985], Q = [.97, .74, .85]; qu(pt(.018, .04, -.014), pt(.018, .04, .014), pt(L * .5, .165, .050), pt(L * .5, .165, -.050), Q, Q, M, M); tri(pt(L * .5, .165, -.050), pt(L * .5, .165, .050), pt(L, .115 - .03 * (i % 2), 0), M, M, [1, 1, 1]); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI, b = (i + 1) / 5 * 2 * PI, p = (q, r, h) => [Math.sin(q) * r, h, Math.cos(q) * r], A = [.93, .90, .95], Z = [.97, .74, .84]; qu(p(a, .017, -.24), p(b, .017, -.24), p(b, .021, .06), p(a, .021, .06), A, A, A, A); tri(p(a, .034, -.265), p(b, .034, -.265), [0, -.225, 0], Z, Z, A); tri(p(b, .034, -.265), p(a, .034, -.265), [0, -.31, 0], Z, Z, [1, 1, 1]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(K, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(S, 2)); /* a qué altura de la hoja está, y si es el filo */ const u = this.u = luces(.30, .18); this.ro = 0;
    /* se dibuja después de la lámina que lo desenfoca a él: la hoja siempre se ve nítida */ this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: u, vertexShader: 'attribute vec3 aC; attribute vec2 aT; varying vec3 vC, vP; varying vec2 vT; void main() { vC = aC; vT = aT; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform float uK, uD, uW, uR, uT; varying vec3 vC, vP; varying vec2 vT; void main() { float n = fract( sin( dot( floor( vP * vec3( 60., 24., 60. ) ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.545 ); if ( vT.x > uK * 1.08 - n * .08 || n < uD ) discard; float b = max( smoothstep( .14, .0, uK * 1.04 - vT.x ) * step( uK, .999 ), uW ) + .10 * smoothstep( .10, .0, abs( fract( vT.x - uT * .55 ) - .5 ) ) + uD * .5, e = vT.y * vT.y; vec3 c = mix( vC, vec3( 1., .70, .85 ), e * e ), r = mix( vec3( 1., .15, .12 ) * vC.g, vec3( .60, .01, .04 ), e ); float f = smoothstep( 0., .22, uR * 1.22 - vT.x ); /* en rojo destella hacia un rojo claro, nunca a blanco */ gl_FragColor = vec4( mix( c + ( 1. - c ) * min( 1., b ), r + ( vec3( 1., .50, .40 ) - r ) * min( .85, b ), f ), 1. ); }' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 61; J.scene.add(this.m);
    // el resplandor: una tira que siempre mira a la cámara (rojo.js)
    this.h = tira(u); this.h.renderOrder = 62; J.scene.add(this.h);
    // la estela: lo mismo que deja un arma de las tuyas, más ancha y de otro color
    { const G = this.eg = new T.BufferGeometry(); this.eP = new T.BufferAttribute(new Float32Array(CAP * 6), 3).setUsage(T.DynamicDrawUsage); this.eA = new T.BufferAttribute(new Float32Array(CAP * 4), 2).setUsage(T.DynamicDrawUsage); G.setAttribute('position', this.eP); G.setAttribute('aA', this.eA); const I = []; for (let i = 0; i < CAP - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } G.setIndex(I); const mt = J.fx.em.material.clone(); mt.uniforms.uC = { value: new T.Color().setRGB(1, .93, .97) }; this.es = new T.Mesh(G, mt); this.es.frustumCulled = false; this.es.visible = false; this.es.renderOrder = 6; J.scene.add(this.es); }
  }
  get lista() { return this.on && this.quiere && this.K > .85; }
  saca(e) { const J = this.J; this.quiere = true; this.tQ = 0; if (this.on && this.De <= 0) return; this.on = true; this.K = Math.max(0, this.De > 0 ? this.K : 0); this.De = 0; this.tr.length = 0; this.ya = false; Object.assign(this.e, REPOSO); this.r = ''; this.u.uW.value = 1; J.son.sonar('hoja', .9, 1, e.pos, .5); }
  guarda() { this.quiere = false; }
  // se hace pedazos: pétalos a lo largo de toda la hoja
  rompe(k = 1) { if (!this.on) return; const J = this.J; for (let i = 0; i < 9; i++) { const t = (i + Math.random()) / 9 * LARGO * this.K; J.fx.petalos(_a.copy(this.G).addScaledVector(this.D, t), V((Math.random() - .5), .5, (Math.random() - .5)), 2, 2.4 * k, 1.5); } J.son.sonar('nota', .7, 1.9, this.G, .6, true); J.son.sonar('nota', .5, 1.42, this.G, .6, true); this.apaga(); }
  apaga() { this.on = this.quiere = false; this.K = this.w = this.De = this.ro = this.u.uR.value = 0; this.nP = 0; this.tr.length = 0; this.m.visible = this.h.visible = this.es.visible = false; }
  // a qué altura tiene que ir para tocar al que está enfrente
  busca(G, e, k, s) { const j = e.jug; if (k > 1) return -Math.asin(clamp((G.y - e.suelo - .02) / (LARGO * s), 0, .95)); const h = clamp(Math.hypot(j.pos.x - G.x, j.pos.z - G.z), .9, 3.2); return clamp(Math.atan2(j.pos.y + j.alto * .62 - G.y, h), -.75, .5); }
  // la mano y la punta en un momento del recorrido, con él parado en (x, y, z) y mirando a yw
  punto(o, x, y, z, yw, e, G, D) { const c = Math.cos(yw), s = Math.sin(yw), lx = HOMBRO[0] + o.x, lz = HOMBRO[2] + o.z; G.set(x + lx * c + lz * s, y + HOMBRO[1] + o.y, z - lx * s + lz * c); const el = o.l + (o.k > 0 ? Math.min(1, o.k) * this.busca(G, e, o.k, o.s) : 0), a = yw + o.a, q = Math.cos(el); D.set(Math.sin(a) * q, Math.sin(el), Math.cos(a) * q); }
  update(dt, e, q) {
    this.t += dt; this.nP = 0; if (!this.on) { if (this.tr.length) this.cinta(); return; } const J = this.J, u = this.u, p = e.pos, A = this.an, o = this.o_; this.tQ = q ? 0 : this.tQ + dt; if (this.quiere && this.tQ > 1.5) this.quiere = false;
    if (this.quiere) { this.K = Math.min(1, this.K + dt / SALE); if (this.K < 1) for (let i = 0; i < 2; i++) { _a.copy(this.G).addScaledVector(this.D, this.K * LARGO); J.fx.mas(_a.x, _a.y, _a.z, (Math.random() - .5) * 1.6, (Math.random() - .3) * 1.6, (Math.random() - .5) * 1.6, 1, .95, .97, .95, .022, .5, { k: 1, fr: 2 }); } else if (!this.ya) { this.ya = true; u.uW.value = Math.max(u.uW.value, .8); } }
    else { this.De += dt / VA; if (Math.random() < dt * 26) J.fx.petalos(_a.copy(this.G).addScaledVector(this.D, Math.random() * LARGO), V(0, .3, 0), 1, 1); if (this.De >= 1) { this.apaga(); return; } }
    if (!A.ok || Math.hypot(p.x - A.x, p.z - A.z) > 1.6) Object.assign(A, { x: p.x, y: p.y, z: p.z, w: e.yaw, ok: true }); const yw = e.yaw + (e.c.gira || 0), dy = angDiff(yw, A.w);
    // por dónde pasó desde el cuadro anterior
    if (q) {
      const R = RUTAS[q.n]; if (this.r !== q.k) { this.r = q.k; Object.assign(this.q0, this.e); } va(R, q.u0, this.q0, o); const a0 = o.a, l0 = o.l, s0 = o.s; va(R, q.u1, this.q0, this.e); const n = clamp(Math.ceil(Math.max(Math.abs(this.e.a - a0 + dy), Math.abs(this.e.l - l0) + Math.abs(this.e.s - s0)) / .13 + Math.hypot(p.x - A.x, p.y - A.y, p.z - A.z) / .4), 1, 16);
      for (let i = 1; i <= n; i++) { const f = i / n, S = this.P[i - 1]; va(R, lerp(q.u0, q.u1, f), this.q0, o); this.punto(o, lerp(A.x, p.x, f), lerp(A.y, p.y, f), lerp(A.z, p.z, f), A.w + dy * f, e, _g, _d); S.a.copy(_g).addScaledVector(_d, BASE); S.b.copy(_g).addScaledVector(_d, LARGO * o.s * this.K); if (q.es) this.deja(S.a, S.b, this.t - dt * (1 - f)); } this.nP = n; this.G.copy(_g); _m.copy(_d);
    } else { this.r = ''; const b = .05 * Math.sin(this.t * 1.9); for (const c of C) this.e[c] = damp(this.e[c], REPOSO[c] + (c === 'y' ? b : 0), 7, dt); this.punto(this.e, p.x, p.y, p.z, yw, e, this.G, _m); }
    Object.assign(A, { x: p.x, y: p.y, z: p.z, w: yw });
    // la hoja se pone de filo para donde se está moviendo
    _a.subVectors(_m, this.D); _a.addScaledVector(_m, -_a.dot(_m)); this.D.copy(_m); if (_a.lengthSq() > 1e-4) { _a.normalize(); if (_a.dot(this.wx) < 0) _a.negate(); this.wx.lerp(_a, 1 - Math.exp(-dt * 30)); } this.wx.addScaledVector(this.D, -this.wx.dot(this.D)); if (this.wx.lengthSq() < 1e-4) this.wx.set(this.D.y, -this.D.x, .01); this.wx.normalize();
    // las manos van a donde está el puño; si no llegan, el puño va a donde llegaron
    const w = this.w = smooth(0, .6, this.K) * (1 - smooth(.4, 1, this.De)), c = e.c, cy = Math.cos(yw), sy = Math.sin(yw), al = this.e.y > .2; _k.set(al ? -.9 : -.62, al ? .10 : -.70, al ? .05 : -.45); _k.set(_k.x * cy + _k.z * sy, _k.y, -_k.x * sy + _k.z * cy); _g.copy(this.G); c.empuna('R', _g, this.D, _k, w, 0); if (w > .5 && !(q && DOS[q.n] && q.u1 > .1)) this.G.lerp(_g, sat((w - .5) * 2));
    this.iz = damp(this.iz || 0, q && DOS[q.n] ? 1 : 0, 10, dt); if (this.iz > .02) { _k.set(al ? .9 : .62, al ? .10 : -.70, al ? .05 : -.45); _k.set(_k.x * cy + _k.z * sy, _k.y, -_k.x * sy + _k.z * cy); c.empuna('L', _g.copy(this.G).addScaledVector(this.D, -.13), this.D, _k, w * this.iz, 0); }
    u.uK.value = this.K; u.uD.value = this.De * 1.02; u.uW.value = Math.max(0, u.uW.value - dt * 5); u.uR.value = damp(u.uR.value, this.ro, this.ro ? 13 : 10, dt); if (u.uR.value < .004) u.uR.value = 0; { const r = sat(u.uR.value); this.es.material.uniforms.uC.value.setRGB(1, lerp(.93, .10, r), lerp(.97, .08, r)); } this.m.visible = this.h.visible = true; _x.copy(this.wx); _z.crossVectors(_x, this.D); this.m.position.copy(this.G); this.m.quaternion.setFromRotationMatrix(_M.makeBasis(_x, this.D, _z)); this.m.scale.set(1, this.e.s, 1); this.m.updateMatrixWorld(); this.h.position.copy(this.G).addScaledVector(this.D, -.35 * this.e.s); this.h.quaternion.copy(this.m.quaternion); this.h.scale.set(1, (LARGO + .47) * this.e.s, 1); this.h.updateMatrixWorld(); this.cinta();
  }
  destella(k = 1) { this.u.uW.value = Math.max(this.u.uW.value, k); }
  punta(o) { return o.copy(this.G).addScaledVector(this.D, LARGO * this.e.s * this.K); }
  // ---------- estela ----------
  deja(a, b, t) { const L = this.tr; if (L.length >= CAP) L.shift(); L.push({ a: a.clone().lerp(b, .30), b: b.clone(), t }); }
  cinta() { const L = this.tr; while (L.length && this.t - L[0].t > DURA) L.shift(); const v = L.length > 1; this.es.visible = v; if (!v) return; const p = this.eP.array, a = this.eA.array; const c = this.J.camera.position; /* al lado de la cámara se borra: si no, tiñe media pantalla */ let k = 0; for (const s of L) { const al = (1.7 - .55 * this.u.uR.value) * sat(1 - (this.t - s.t) / DURA); p[k * 6] = s.a.x; p[k * 6 + 1] = s.a.y; p[k * 6 + 2] = s.a.z; p[k * 6 + 3] = s.b.x; p[k * 6 + 4] = s.b.y; p[k * 6 + 5] = s.b.z; a[k * 4] = al * lejos(s.a, c); a[k * 4 + 1] = 0; a[k * 4 + 2] = al * lejos(s.b, c); a[k * 4 + 3] = 1; k++; } this.eP.needsUpdate = this.eA.needsUpdate = true; this.eg.setDrawRange(0, (k - 1) * 6); }
}
const _a = V(), _d = V(), _g = V(), _k = V(), _m = V(), _x = V(), _z = V(), _M = new T.Matrix4();
