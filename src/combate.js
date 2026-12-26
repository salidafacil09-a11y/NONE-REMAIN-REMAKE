// Combate: cajas de daño ajustadas a la malla, barrido de la hoja entre fotogramas (no se saltea nada aunque baje el FPS) y tiros
import * as T from 'three';
import { B } from './esqueleto.js';
import { segSeg } from './fisica.js';
import { clamp, lerp, sat, Spring } from './util.js';
import { FUEGO, PATADA, TAC, tactoGolpe, vibra } from './tacto.js';
import { morder, sigue } from './golpe.js';
import { K } from './animacion.js';
import { OFICIO } from './kits.js';
const V = () => new T.Vector3();
// Margen: lo que pasa rozando también cuenta. Primero se busca un toque exacto (así la cabeza sigue siendo la cabeza) y recién si no hubo
// ninguno se mira a esta distancia de más. Los perdigones usan menos porque son muchos
export const MARGEN = .06, MARGEN_P = .03;
// zona, hueso de inicio, hueso de fin (o desplazamiento), huesos cuyos vértices cubre
const ZON = [['cabeza', 'head', [0, .11, .015], ['head', 'hairA', 'hairB'], 2.2], ['pecho', 'spine2', 'neck', ['spine2', 'chest', 'neck', 'clavL', 'clavR'], 1], ['vientre', 'hips', 'spine2', ['hips', 'spine'], 1], ['brazo', 'armL', 'foreL', ['armL'], .8], ['brazo', 'foreL', 'fingL', ['foreL', 'handL', 'fingL'], .8], ['brazo', 'armR', 'foreR', ['armR'], .8], ['brazo', 'foreR', 'fingR', ['foreR', 'handR', 'fingR'], .8], ['pierna', 'legL', 'shinL', ['legL'], .9], ['pierna', 'shinL', 'footL', ['shinL'], .9], ['pie', 'footL', 'toeL', ['footL', 'toeL'], .5], ['pierna', 'legR', 'shinR', ['legR'], .9], ['pierna', 'shinR', 'footR', ['shinR'], .9], ['pie', 'footR', 'toeR', ['footR', 'toeR'], .5]];
const MED = {};
export class Cajas {
  constructor() { this.L = []; this.info = null; }
  // radio y corrimiento de cada cápsula salen de medir la malla en su pose original (una vez por modelo)
  static medir(per) {
    if (MED[per.id]) return MED[per.id]; const H = per.H, D = per.datos, inv = per.mesh.skeleton.boneInverses, m = new T.Matrix4(), pos = H.map((_, i) => V().setFromMatrixPosition(m.copy(inv[i]).invert())), p = V(), L = []; let cub = 0, tot = 0;
    for (const [z, a, b, hs, mul] of ZON) {
      const A = pos[B[a]], C = Array.isArray(b) ? A.clone().add(V().fromArray(b)) : pos[B[b]].clone(), set = new Set(hs.map((h) => B[h])), pts = []; for (let i = 0; i < D.nv; i++) { let k = 0; for (let w = 1; w < 4; w++) if (D.SW[i * 4 + w] > D.SW[i * 4 + k]) k = w; if (set.has(D.SI[i * 4 + k])) pts.push(V().set(D.P[i * 3], D.P[i * 3 + 1], D.P[i * 3 + 2])); }
      // centra la cápsula en su nube de puntos y toma el radio que cubre al 93 %
      const ax = C.clone().sub(A), ln = ax.length(); ax.normalize(); const mn = V(); let t0 = 1e9, t1 = -1e9; for (const v of pts) { p.subVectors(v, A); const t = p.dot(ax); t0 = Math.min(t0, t); t1 = Math.max(t1, t); mn.add(p.addScaledVector(ax, -t)); } if (pts.length) mn.multiplyScalar(1 / pts.length);
      const di = pts.map((v) => { p.subVectors(v, A).sub(mn); const t = clamp(p.dot(ax), 0, ln); return p.addScaledVector(ax, -t).length(); }).sort((x, y) => x - y); let r = pts.length ? di[Math.floor(di.length * .90)] : .05; r = Math.min(r, z === 'cabeza' ? .135 : z === 'pecho' ? .150 : z === 'vientre' ? .145 : z === 'pie' ? .055 : z === 'brazo' ? .060 : .085);
      const i0 = V().copy(A).add(mn), i1 = V().copy(C).add(mn), s0 = Math.max(0, Math.min(ln * .45, t0 + r)), s1 = Math.max(s0 + .01, Math.min(ln, t1 - r)); i0.addScaledVector(ax, s0); i1.copy(A).add(mn).addScaledVector(ax, s1); const h = B[a]; L.push({ z, mul, i: h, la: i0.applyMatrix4(inv[h]), lb: i1.applyMatrix4(inv[h]), r0: r, r: r * per.esc }); tot += di.length; cub += di.filter((d) => d <= r + 1e-4).length; }
    return MED[per.id] = { L, cubre: cub / tot };
  }
  static de(per) { return Cajas.medir(per).L.map((c) => ({ ...c, h: per.H[c.i], a: V(), b: V() })); }
  jugador(j) { this.L = Cajas.de(j.per); this.info = { cubre: MED[j.per.id].cubre }; }
  update() { for (const c of this.L) { c.a.copy(c.la).applyMatrix4(c.h.matrixWorld); c.b.copy(c.lb).applyMatrix4(c.h.matrixWorld); } }
}
// maniquí de práctica: poste con bolsa de arpillera. No ataca ni se mueve; se hamaca con los golpes
export class Maniqui {
  constructor(J) {
    this.J = J; const g = this.g = new T.Group(), L = (c, m) => new T.MeshLambertMaterial({ color: c, map: m || null }), add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const k = new T.Mesh(geo, mat); k.position.set(x, y, z); k.rotation.set(rx, 0, rz); k.castShadow = k.receiveShadow = true; this.c.add(k); return k; };
    this.c = new T.Group(); g.add(this.c); const mad = L(0xc9a57c, J.TEX.corteza), arp = L(0xb99a66), soga = L(0x6d5336);
    add(new T.CylinderGeometry(.055, .07, 1.2, 9), mad, 0, .5, 0); add(new T.CapsuleGeometry(.185, .42, 5, 12), arp, 0, 1.12, 0).scale.z = .86; add(new T.SphereGeometry(.135, 14, 10), arp, 0, 1.60, 0).scale.y = 1.12; add(new T.CylinderGeometry(.05, .05, 1.14, 8), mad, 0, 1.33, 0, 0, Math.PI / 2); for (const y of [.93, 1.16, 1.34]) add(new T.TorusGeometry(.183, .013, 6, 20), soga, 0, y, 0, Math.PI / 2).scale.y = .88; add(new T.TorusGeometry(.085, .015, 6, 16), soga, 0, 1.465, 0, Math.PI / 2); add(new T.CylinderGeometry(.34, .40, .10, 12), mad, 0, .02, 0);
    J.din.add(g); this.x = new Spring(); this.z = new Spring(); this.on = false; this.nombre = 'maniquí'; this.mat = 'paja'; this.alto = 1.3; J.blancos.push(this); g.visible = false; this.pos = g.position; this.vida = 0; this.L = [{ z: 'cabeza', mul: 2.2, la: [0, 1.58, 0], lb: [0, 1.625, 0], r: .142 }, { z: 'pecho', mul: 1, la: [0, 1.10, 0], lb: [0, 1.33, 0], r: .175 }, { z: 'vientre', mul: 1, la: [0, .91, 0], lb: [0, 1.02, 0], r: .175 }, { z: 'brazo', mul: .8, la: [.22, 1.33, 0], lb: [.53, 1.33, 0], r: .055 }, { z: 'brazo', mul: .8, la: [-.22, 1.33, 0], lb: [-.53, 1.33, 0], r: .055 }, { z: 'pierna', mul: .5, la: [0, .12, 0], lb: [0, .72, 0], r: .072 }].map((c) => ({ ...c, la: V().fromArray(c.la), lb: V().fromArray(c.lb), a: V(), b: V() }));
  }
  poner(on, x = 0, z = 0) { this.on = on; this.g.visible = on; this.arde = 0; for (const m of [...this.c.children]) if (m.isGroup) this.c.remove(m); if (this.caja) { this.J.mundo.fis.quitar(this.caja); this.caja = null; } if (on) { const y = this.J.mundo.alt(x, z); this.pos.set(x, y, z); this.caja = this.J.mundo.fis.box(x, z, .17, .17, y, y + 1.5, 0, 'maniqui'); this.g.updateMatrixWorld(true); this.update(0); } }
  // lo que entiende todo lo que se puede golpear: cajas() y golpear({ d daño, z zona, dir, f fuerza, p punto, tipo, arma, n })
  cajas() { return this.L; }
  golpear(g) { this.pegar(g.dir, g.f); if (g.tipo === 'fuego') { this.arde = 3; return; } if (g.p) this.J.fx.paja(g.p, g.dir, g.n || 9); }
  clavar(m) { this.c.attach(m); }
  pegar(d, f) { this.x.v += clamp(d.z * f, -5, 5); this.z.v += clamp(-d.x * f, -5, 5); }
  update(dt) { if (!this.on) return; if (this.arde > 0 && dt) { this.arde -= dt; if (Math.random() < dt * 26) this.J.fx.llamita(this.pos); } for (const s of [this.x, this.z]) { if (dt) { s.v += (-s.x * 95 - s.v * 5.5) * dt; s.x = clamp(s.x + s.v * dt, -.5, .5); } } this.c.rotation.set(this.x.x, 0, this.z.x); this.g.updateMatrixWorld(true); for (const c of this.L) { c.a.copy(c.la).applyMatrix4(this.c.matrixWorld); c.b.copy(c.lb).applyMatrix4(this.c.matrixWorld); } }
}
export class Golpes {
  constructor(J) { this.J = J; this.ultQ = null; this.tUlt = -9; this.ant = null; this.h = { a: V(), b: V() }; this.ult = null; this.reg = []; this.t = 0; this.casi = new Map(); }
  empezar() { this.ant = null; this.choco = false; this.casi.clear(); }
  // hoja (o puño) en el mundo, en este fotograma
  filo(j, o) {
    const A = j.A, G = j.golpe && j.golpe.G, w = j.golpe && j.golpe.w; o.pie = !!(w && w.pie); o.mano = !!(w && (w.mano || w.codo));
    if (w && (w.mano || w.codo || o.pie && w.pie !== 1)) {
      const H = j.per.H, P = (v, b) => v.setFromMatrixPosition(H[B[b]].matrixWorld); if (o.pie) { P(o.a, 'shin' + w.pie); P(o.b, 'toe' + w.pie); o.r = .095; } else if (w.codo) { P(o.a, 'fore' + w.codo); P(o.b, 'hand' + w.codo).lerp(o.a, .55); o.r = .135; } else if (w.mano === 'LR') { P(o.a, 'handL'); P(o.b, 'handR'); o.r = .115; } else { P(o.a, 'hand' + w.mano); P(o.b, 'fing' + w.mano); o.r = .085; } return o;
    }
    if (o.pie) { const H = j.per.H; o.a.setFromMatrixPosition(H[B.shinR].matrixWorld).lerp(_a.setFromMatrixPosition(H[B.shinL].matrixWorld), .5); o.b.setFromMatrixPosition(H[B.toeR].matrixWorld).lerp(_a.setFromMatrixPosition(H[B.toeL].matrixWorld), .5); o.r = .14; return o; }
    if (G && G.tipo === 'puno') { const H = j.per.H[G.lado === 'L' ? B.handL : B.handR], f = j.per.H[G.lado === 'L' ? B.fingL : B.fingR]; o.a.setFromMatrixPosition(H.matrixWorld); o.b.setFromMatrixPosition(f.matrixWorld); o.r = G.r; return o; }
    if (!A.hoja || !j.objArma) return null; o.a.set(0, A.hoja[0][0], A.hoja[0][1]).applyMatrix4(j.objArma.matrixWorld); o.b.set(0, A.hoja[1][0], A.hoja[1][1]).applyMatrix4(j.objArma.matrixWorld); o.r = A.r; return o;
  }
  update(dt) {
    const J = this.J, j = J.jug, g = j.golpe; this.t += dt; if (!g || j.corte < 0) { if (this.casi.size) this.rozo(j, g); if (this.ant && (!g || g.G.tipo === 'clave' || g.t > g.G.t1)) this.ant = null; return; }
    const h = this.filo(j, this.h); if (!h) return; if (!this.ant) { this.ant = { a: h.a.clone(), b: h.b.clone() }; J.fx.estela(h, true, j.arma); return; }
    const A = this.ant, n = Math.max(2, Math.ceil(Math.max(A.b.distanceTo(h.b), A.a.distanceTo(h.a)) / .07)); const mov = _m.subVectors(h.b, A.b); const vel = mov.length(); if (vel > 1e-4) mov.multiplyScalar(1 / vel); if (this.casi.size && this.vent !== g.v) this.rozo(j, g); this.vent = g.v;
    for (let i = 1; i <= n; i++) {
      const u = i / n; _a.lerpVectors(A.a, h.a, u); _b.lerpVectors(A.b, h.b, u); J.dep && J.dep.barrido(_a, _b, h.r);
      for (const q of J.blancos) { const R = 1.7 + (q.ancho || 0); if (!q.on || g.dados.has(q) || lejos(q, _b, R) && lejos(q, _a, R)) continue; let best = null; for (const c of q.cajas()) { const d = Math.sqrt(segSeg(_a, _b, c.a, c.b, _o)) - c.r - h.r; if (d < MARGEN && (!best || d < best.d)) best = { c, d, x: _o.x, y: _o.y, z: _o.z, s: _o.s }; }
        // adentro: pega. Rozando: se anota y se espera a ver si entra; si se empieza a alejar, cuenta el punto más cercano
        const ro = this.casi.get(q); if (best && best.d < 0) { this.casi.delete(q); g.dados.add(q); this.dar(q, best, g.G, mov, j); } else if (best && (!ro || best.d < ro.b.d)) this.casi.set(q, { b: best, m: mov.clone() }); else if (ro && (!best || best.d > ro.b.d + .012)) { this.casi.delete(q); g.dados.add(q); this.dar(q, ro.b, g.G, ro.m, j); } }
      // la vara contra una pared: chispea y sigue (se mira desde la mano hasta cada punta; al piso no le hace caso)
      if (g.G.tipo === 'clave' && !this.choco && !h.pie && !h.mano) { const m = j.A.vara ? .5 + j.an.out.v[K.mg] / 1.55 : 0; _s.lerpVectors(_a, _b, clamp(m, 0, 1)); for (const e of j.A.vara ? [_b, _a] : [_b]) { const l = _d.subVectors(e, _s).length(); if (l < .1) continue; const r = J.mundo.fis.rayo(_s, _d.multiplyScalar(1 / l), l, 0, true, this.ry); if (r.hit && r.box && r.box.mat !== 'maniqui' && r.t < l * .95) { this.choco = true; _p.copy(_s).addScaledVector(_d, r.t); J.fx.impacto(_p, r, r.box.mat, J.fx.metal(j.arma)); J.son.impacto(_p, r.box.mat, j.arma); J.ruido(_p, 12, j.arma); J.cam.golpe(.2); J.freno(.025); this.log('pared', '—', 0); if (!g.traba) g.traba = { t: 0, d: .05, k: .2 }; break; } } }
      // puños y patadas contra la pared: golpe seco y polvo. La voladora además rebota
      else if (!this.choco && g.G.tipo === 'clave') { _s.copy(j.pos).setY(_b.y); const l = _d.subVectors(_b, _s).length(), r = l > .2 ? J.mundo.fis.rayo(_s, _d.multiplyScalar(1 / l), l, 0, true, this.ry) : null; if (r && r.hit && r.box && r.box.mat !== 'maniqui' && r.t < l - .02) { this.choco = true; const vu = g.G.vuela; _p.copy(_s).addScaledVector(_d, r.t); J.fx.impacto(_p, r, r.box.mat, false); J.son.impacto(_p, r.box.mat, 'manos'); J.ruido(_p, 9, 'manos'); this.log('pared', '—', 0); if (!g.dados.size) { J.cam.golpe(vu ? .34 : .2); J.freno(vu ? .05 : .025); if (vu) { g.toco = true; j.vy = Math.max(j.vy, 1.2); } else if (!g.traba) g.traba = { t: 0, d: .05, k: .2 }; } } }
      // pared: la hoja se frena donde toca (no la atraviesa)
      else if (!this.choco && g.corte == null && g.G.tipo !== 'clave') { const l = _d.subVectors(_b, _a).length(), o = _s.subVectors(_a, _p.copy(j.pos).setY(_a.y)); const r = J.mundo.fis.rayo(_a, _d.multiplyScalar(1 / l), l, 0, true, this.ry); if (r.hit && (!r.box || r.box.mat !== 'maniqui') && r.t < l * .94) { this.choco = true; _p.copy(_a).addScaledVector(_d, r.t); const suelo = !r.box; J.fx.impacto(_p, r, suelo ? 'tierra' : r.box.mat, J.fx.metal(j.arma)); J.son.impacto(_p, suelo ? 'tierra' : r.box.mat, j.arma); J.ruido(_p, 12, j.arma); J.cam.golpe(.28); J.dep && J.dep.punto(_p, 0xffa030); this.log(suelo ? 'suelo' : 'pared', '—', 0); if (!suelo) { g.corte = Math.max(.12, j.corte - .02); g.tc = g.t; J.freno(.045); } } }
    }
    J.fx.estela(h, false, j.arma); A.a.copy(h.a); A.b.copy(h.b);
  }
  // terminó la ventana y quedaron golpes que solo rozaron: también valen
  rozo(j, g) { for (const [q, r] of this.casi) if (g && q.on && !g.dados.has(q)) { g.dados.add(q); this.dar(q, r.b, g.G, r.m, j); } this.casi.clear(); }
  dar(q, b, G, mov, j) {
    const J = this.J, A = j.A, g = j.golpe, w = g && g.w || NADA, pesa = w.pesa ?? G.pesa, fu = G.f * (w.f ?? 1), t = w.tac ? TAC[w.tac] : w.pie ? PATADA : tactoGolpe(A), cab = b.c.z === 'cabeza', k = pesa ? 1.45 : .72 + fu * .28, con = j.contra > 0 ? 1.4 : 1, /* debil: la compañera pega menos (prota.js) */ /* sig: cuánto falta para que el mismo combo le vuelva a pegar */ sig = sigue(g), d = Math.round(G.dano * (w.f ?? 1) * con * (cab ? 1.5 : b.c.mul) * (j.debil ?? 1)), p = _p.set(b.x, b.y, b.z), lat = mov.x * -Math.cos(J.cam.yaw) + mov.z * Math.sin(J.cam.yaw); this.ultQ = q; this.tUlt = this.t; if (G.vuela && g) { g.toco = true; j.vy = Math.max(j.vy, G.giro ? .8 : 1.7); }
    // cómo entra: el poste y el manto de luz devuelven el golpe; en la carne el arma se traba según lo que sea
    const pa = q.para && q.para(G, j), duro = pa || q.mat === 'paja' && A.fam !== 'pesada' || q.mat === 'blanco' && q.despierto && !(q.abre > 0), fr = morder(j, G, t, k, duro, j.corte), corta = A.corta && !w.pie, rx = p.x - q.pos.x, rz = p.z - q.pos.z, tor = clamp((rz * mov.x - rx * mov.z) * 6, -1.2, 1.2);
    if (!pa) J.son.golpeCuerpo(p, A, t, k, cab, q); if (con > 1) { j.contra = 0; J.son.sonar('desvio', .35, .7, p, .2); } if (corta && !duro) J.fx.tajo(p, mov, G.tipo === 'punta' || w.punta && !A.vara ? .34 : .62, q.mat === 'blanco'); if (duro && q.mat === 'blanco') J.fx.chispas(p, _n.copy(mov).negate(), .15);
    q.golpear({ de: j, d, z: b.c.z, dir: mov, /* emp: los golpes que preparan otro casi no lo corren del lugar */ f: (1.4 + t.emj * k) * (w.emp ?? 1), p, tipo: 'golpe', arma: j.arma, pesa, n: 7 + d * .25, salp: t.salp, cap: b.c, G, i: g ? g.i : 0, tor, corta, barre: w.barre ?? G.barre, alza: w.alza || 0, sig, duro, tr: g && g.traba ? g.traba.d * .8 : .03 }); J.ruido(p, 8, j.arma);
    J.freno(fr); J.cam.empuje(mov, t.cam * k, clamp(-lat, -1, 1) * t.rol * k, -t.fov * k); J.cam.golpe(t.tr * k); vibra(J, t.vib * k); J.ui.marca(cab); J.dep && J.dep.punto(p, 0xff3030); this.log(q.nombre, b.c.z, d);
  }
  log(q, z, d) { this.ult = { q, z, d, t: this.t }; this.reg.unshift(this.ult); this.reg.length = Math.min(5, this.reg.length); }
  // primer cuerpo que toca un rayo antes de t: { q, c (cápsula), t } o null. 'ex': radio de más
  cuerpo(o, d, t, ex = 0, out = _cu) { out.q = out.c = null; out.t = t; for (const q of this.J.blancos) { if (!q.on) continue; const px = q.pos.x - o.x, py = q.pos.y + .85 - o.y, pz = q.pos.z - o.z, k = Math.max(0, Math.min(out.t, px * d.x + py * d.y + pz * d.z)), ax = px - d.x * k, ay = py - d.y * k, az = pz - d.z * k; const R = 1.3 + (q.ancho || 0); if (ax * ax + ay * ay + az * az > R * R) continue; for (const c of q.cajas()) { const x = rayCap(o, d, c.a, c.b, c.r + ex); if (x != null && x < out.t) { out.t = x; out.c = c; out.q = q; } } } return out.q ? out : null; }
  // lo mismo con el margen: exacto, y si no, lo que pasó rozando. sigue: para lo que vuela de a tramos, cuánto más adelante mirar antes de
  // conformarse con un roce (si en el próximo tramo entra de lleno, se espera)
  toca(o, d, t, m = MARGEN, sigue = 0) { let k = this.cuerpo(o, d, t); if (k || !m) return k; k = this.cuerpo(o, d, t, m); if (!k || !sigue) return k; const q = k.q, c = k.c, x = k.t; if (this.cuerpo(o, d, t + sigue)) return null; k.q = q; k.c = c; k.t = x; return k; }
  // bala: se apunta con el centro de la cámara, pero sale del caño. Si algo tapa el caño, la bala pega ahí
  puntoMira(cam, ig) { const o = cam.pos, d = cam.dir, r = this.J.mundo.fis.rayo(o, d, 140, 0, true, this.r0); const k = this.toca(o, d, r.t), t = Math.min(k ? k.t : r.t, cam.lej || 999); /* lej: a qué distancia está lo que apunta la IA */ _q.copy(o).addScaledVector(d, Math.max(t, 2)); return _q; }
  tiro(j, cam, tensa) {
    const J = this.J, A = j.A; if (A.flecha) { const q = this.saque(j, cam, tensa), exp = A.tipo === 'arco' && J.flechaExp; J.obj.flecha(A, q.o, q.d, q.v, A.dano * (j.debil ?? 1) * (A.tipo === 'arco' ? (A.flojo || .33) + (1 - (A.flojo || .33)) * tensa : 1), exp); J.son.tocar(A.son); J.ruido(q.o, 3, 'arco'); return; }
    const boca = _s.copy(A.boca).applyMatrix4(j.objArma.matrixWorld), obj = this.puntoMira(cam), d0 = V().subVectors(obj, boca).normalize(), mov = ((j.trote ? .022 : j.ve > .5 ? .009 : 0) + (j.wAp.x > .9 ? 0 : .02)) * (j.suya ? OFICIO.pulso : 1), des = A.disp + mov;
    if (A.son === 'llama') { this.llama(j, boca, d0); return; }
    const T_ = FUEGO[A.id]; J.fx.fogonazo(boca, d0, T_.luz, T_.humo); J.son.disparo(A.id); J.ruido(boca, A.son === 'silen' ? 6 : 30, 'tiro'); let sup = null; const da = new Map();
    for (let i = 0; i < A.perd; i++) {
      const d = _d.copy(d0); { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * des; _n.set(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)); d.addScaledVector(_n, Math.cos(a) * q); d.y += Math.sin(a) * q; d.normalize(); }
      // desde adentro del arma (por si el caño está metido en una pared)
      const ini = _a.copy(boca).addScaledVector(d, -.55), r = J.mundo.fis.rayo(ini, d, 160, 0, true, this.r1); const k = this.toca(ini, d, r.t, j.npc ? 0 : A.perd > 1 ? MARGEN_P : MARGEN), t = k ? k.t : r.t, c = k && k.c; const p = _p.copy(ini).addScaledVector(d, t); if (i < 3) J.dep.linea(boca, p); if (T_.estela && Math.random() < T_.estela) J.fx.trazo(boca, d, t);
      if (c) { const cae = A.perd > 1 && t > T_.cer ? Math.max(.22, 1 - (t - T_.cer) / 15) : 1; let m = da.get(k.q); if (!m) { da.set(k.q, m = { d: 0, n: 0, t, z: c.z, cap: c, cab: false, p: p.clone(), dir: d.clone() }); J.son.impacto(p, 'cuerpo', 'bala'); } m.d += A.dano * c.mul * cae; m.n++; if (c.z === 'cabeza') { m.cab = true; m.z = c.z; m.cap = c; } if (m.n > 1 && m.n < 5) k.q.salpica ? k.q.salpica(p, d, 3) : J.fx.paja(p, d, 4); J.dep.punto(p, 0xff3030); } else if (r.hit && (!r.box || r.box.mat !== 'maniqui')) { const m = r.box ? r.box.mat : 'tierra'; if (i < 4) J.fx.impacto(p, r, m, true, A.perd > 1 ? .5 : 1); J.fx.agujero(p, r); if (i < 2) J.son.impacto(p, m, 'bala'); J.dep.punto(p, 0xffa030); sup = sup || (r.box ? m : 'suelo'); }
    }
    // el cuerpo sale despedido según el arma y cuántas municiones entraron; de lejos la escopeta ya no empuja
    if (da.size) for (const [q, m] of da) { const fr = m.n / A.perd, ce = A.perd > 1 ? clamp(1.25 - m.t / (T_.cer * 2.4), .15, 1) : 1, em = T_.emj * (.35 + .65 * fr) * ce; J.ui.marca(m.cab); this.log(q.nombre, m.z, Math.round(m.d)); this.ultQ = q; this.tUlt = this.t; J.freno(T_.para * fr * ce); if (T_.para > .05 && ce > .5) J.son.sonar('golpeB', .8 * fr, .72, m.p, .1); q.golpear({ de: j, d: m.d * (j.debil ?? 1), z: m.z, dir: m.dir, f: em, p: m.p, tipo: 'bala', arma: j.arma, pesa: em > 4.5, perdigon: A.perd > 1 ? fr * ce : 0, n: 8 + em * 2, cap: m.cap }); } else this.log(sup || 'aire', '—', 0);
  }
  // de dónde sale la flecha, hacia dónde y con qué velocidad. La misma cuenta que usa el dibujo de la trayectoria
  saque(j, cam, tensa) {
    const J = this.J, A = j.A, O = this.sq || (this.sq = { o: V(), d: V(), v: 0, g: 0 }), b = _s.copy(A.boca).applyMatrix4(j.objArma.matrixWorld); O.v = A.vel[0] + (A.vel[1] - A.vel[0]) * (A.tipo === 'arco' ? tensa : 1); O.g = A.tipo === 'arco' ? 6 : 3; O.o.copy(j.pos).setY(b.y).lerp(b, .55); const p = j.apF && J.fij.q ? J.fij.tiro(J.fij.q, O.o, O.v) : this.puntoMira(cam); O.d.subVectors(p, O.o);
    // el arco de Eira (y cualquiera tirando fijado) ya cuenta con la caída: la flecha pasa por donde está el puntito
    if (A.fijado || j.apF || j.npc) { const x = O.d.x, z = O.d.z, h0 = Math.hypot(x, z) || 1e-3, k = Math.min(1, 45 / h0), h = h0 * k, y = O.d.y * k, v2 = O.v * O.v, q = v2 * v2 - O.g * (O.g * h * h + 2 * y * v2), t = q > 0 ? (v2 - Math.sqrt(q)) / (O.g * h) : 1; O.d.set(x / h0, t, z / h0); } O.d.normalize(); return O;
  }
  // lanzallamas: chorro corto que se abre; quema lo que toca hasta 7 m
  llama(j, boca, d) { const J = this.J, r = J.mundo.fis.rayo(boca, d, 7, .05, true, this.r1); J.fx.fuego(boca, d, r.hit ? r.t : 7); J.son.fuego(); if (r.hit && Math.random() < .3) J.fx.quemado(_p.copy(boca).addScaledVector(d, r.t), r); for (const q of J.blancos) { if (!q.on || lejos(q, boca, 8.4)) continue; for (const k of q.cajas()) { const x = rayCap(boca, d, k.a, k.b, k.r + .22); if (x != null && x < 7 && (!r.hit || x < r.t + .2)) { q.golpear({ d: j.A.dano, z: 'fuego', dir: d.clone(), f: .35, p: null, tipo: 'fuego', arma: j.arma }); this.log(q.nombre, 'fuego', j.A.dano); J.ui.marca(false); break; } } } if (!(j.nTiro % 5)) J.ruido(boca, 9, 'llama'); }
  r0 = {}; r1 = {}; ry = {};
}
const NADA = {}, lejos = (q, p, r) => { const x = q.pos.x - p.x, z = q.pos.z - p.z; return x * x + z * z > r * r; }, _cu = {};
export function rayCap(o, d, a, b, r) { const e = _x.copy(o).addScaledVector(d, 160), q = segSeg(o, e, a, b, _o); if (q > r * r) return null; return Math.max(0, _o.s * 160 - Math.sqrt(r * r - q)); }
const _a = V(), _b = V(), _d = V(), _m = V(), _p = V(), _q = V(), _s = V(), _x = V(), _n = V(), _o = {};
