// Lo que los perseguidores saben entre todos, y cómo se reparten el trabajo. Ninguno adivina nada: lo que sabe el grupo lo vio o lo oyó
// alguno, y tuvo que gritarlo. Si lo callás antes de que termine de gritar, los demás siguen sin saber
//   ult · tv       dónde te vieron por última vez y hace cuánto
//   mele · fuego   quiénes tienen permiso para pegar y para tirar ahora: los otros te rodean o esperan tapados
//   puesto         por qué lado le toca rodearte a cada uno · flanco: qué ángulo cubre cada tirador
//   buscar         se reparten los rincones y los van tachando
//   decir          las frases: una por vez, y ninguna dos veces seguidas
import * as T from 'three';
import { Coberturas } from './cobertura.js';
import { NOMBRAS, NOMBRES } from './clases.js';
import { FRASES, silabas } from './frases.js';
import { angDiff, clamp, damp } from './util.js';
import { buscar } from './trepar.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + Math.random() * (b - a), PI2 = Math.PI * 2, _a = V(), _b = V(), _d = V(), _r = {}, _z = V(0, 0, 1), TRABADO = ['vencido', 'victima', 'tirado', 'ardiendo', 'herido', 'rendido', 'huye', 'contra', 'preso', 'aturdido', 'remata'];
export class Escuadra {
  constructor(J, ruta) {
    this.J = J; this.L = []; this.mele = []; this.fuego = []; this.ult = V(); this.cob = new Coberturas(J, ruta); this.nom = []; this.kT = {}; this.uT = {}; this.cero();
    // el láser del tirador: dos por las dudas
    const g = new T.CylinderGeometry(1, 1, 1, 5, 1, true); g.translate(0, .5, 0); g.rotateX(Math.PI / 2); this.las = [0, 1].map(() => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xff1808, transparent: true, opacity: .5, depthWrite: false, fog: false })); m.visible = false; m.frustumCulled = false; J.din.add(m); return { m, h: null, k: 0 }; });
  }
  cero() { if (this.mus) { this.mus = 0; this.J.son.guerra(0); } this.tMu = 0; this.tv = 99; this.furia = this.asedio = this.tAga = 0; this.mele.length = this.fuego.length = 0; this.bajas = 0; this.tB = -9; this.llama = this.prox = null; this.tBus = 0; this.tFu = 0; this.tEnt = 0; this.recA = 0; }
  bautizar(ella) { const k = ella ? 'noa' : 'nom'; if (!this[k] || !this[k].length) this[k] = (ella ? NOMBRAS : NOMBRES).slice().sort(() => Math.random() - .5); return this[k].pop(); }
  lista() { for (const e of this.J.enem.L) if (e.humano && e.on && !this.L.includes(e)) this.L.push(e); return this.L; }
  // ---------- quién sabe qué ----------
  // uno te reconoció y empieza a gritar
  vio(h) { this.decir(h, 'alerta', 3); this.J.esc.ruido(h.pos, 14); if (this.tv > 4) this.J.son.sonar('alarma', .55, 1, null, .4); }
  // terminó de gritar (o le pegaste: directo): se enteran todos, cada uno a su tiempo
  enterar(p, h, directo) {
    this.ult.copy(p); this.tv = 0; if (directo) { h.despierto = true; h.sos = 1; h.ult.copy(p); if (!TRABADO.includes(h.est)) h.pon('pelea'); if (!this.llama) this.llama = { h, t: rr(.8, 1.1) }; return; }
    for (const m of this.lista()) if (!m.despierto && !(m.tDesp > 0)) m.tDesp = m === h ? .01 : .22 + Math.hypot(m.pos.x - h.pos.x, m.pos.z - h.pos.z) * .035 + Math.random() * .35;
  }
  despierta(h) { h.tDesp = 0; if (!h.on || h.despierto) return; h.despierto = true; h.sos = 1; h.ult.copy(this.ult); if (!TRABADO.includes(h.est)) h.pon(this.tv > 3.4 ? 'busca' : 'pelea'); }
  visto() { this.tv = 0; this.ult.copy(this.J.jug.pos); }
  // un indicio: un ruido, un golpe, un cuerpo. er: cuánto le erran al lugar
  pista(p, er, alerta) {
    if (this.tv < .6) return; this.ult.set(p.x + rr(-er, er), p.y, p.z + rr(-er, er)); this.nPi = (this.nPi || 0) + 1; this.tBus = Math.min(this.tBus, 6); if (alerta) for (const m of this.L) if (!m.despierto && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < 30) { m.sos = Math.max(m.sos, .6); m.pro.copy(this.ult); if (m.est === 'calma') m.te = Math.max(m.te, .6); }
  }
  calmar() { this.tv = 99; this.furia = this.asedio = 0; this.mele.length = this.fuego.length = 0; this.llama = this.prox = null; for (const h of this.L) { h.despierto = false; h.sos = .1; h.tDesp = 0; h.ve = false; h.pedido = null; this.cob.dejar(h); if (!h.cu.suj && h.est !== 'calma') h.pon('calma'); } }
  fuera(h) { this.suelta(h); this.cob.dejar(h); const i = this.L.indexOf(h); if (i >= 0) this.L.splice(i, 1); if (this.llama && this.llama.h === h) this.llama = null; if (this.prox && this.prox.h === h) this.prox = null; }
  murio(h, g) {
    const J = this.J; this.fuera(h); this.bajas++; h.hallado = false; let te = null, d0 = 15; for (const m of this.L) { const d = Math.hypot(m.pos.x - h.pos.x, m.pos.z - h.pos.z); if (d < d0 && (m.despierto || Math.abs(angDiff(Math.atan2(h.pos.x - m.pos.x, h.pos.z - m.pos.z), m.cu.cam.yaw)) < 1.3) && this.cob.ve(m.pos.x, m.pos.y + 1.5, m.pos.z, h.pos.x, h.pos.y + 1.1, h.pos.z, .4)) { te = m; d0 = d; } } if (!te) return; h.hallado = true; this.prox = { h: te, k: this.L.length === 1 && this.bajas > 1 ? 'solo' : 'baja', x: h.apodo, t: .4 };
    // lo vieron caer pero no de dónde vino: salen a buscar para ese lado
    if (!te.despierto && !(g && g.inf)) { const j = J.jug.pos, k = g && (g.tipo === 'flecha' || g.tipo === 'bala') ? 5 : 1.5; this.ult.set(j.x + rr(-k, k), j.y, j.z + rr(-k, k)); this.tv = Math.max(this.tv, 4); for (const m of this.L) if (!m.despierto) m.tDesp = m === te ? .4 : 1.4 + Math.random() * .5; }
    // al ver caer a uno, el que estaba por entrar lo piensa de nuevo
    for (const m of this.L) if (m !== te && m.tac.esp != null && !m.cu.golpe && m.cl.modo !== 'jefe' && Math.random() < .5) m.tac.esp = Math.max(m.tac.esp, rr(.5, 1.2));
  }
  puedeIrse(h) { return !this.L.some((m) => m !== h && m.est === 'herido'); }
  // ---------- turnos ----------
  turno(h) {
    if (this.mele.includes(h)) { if (h.d > 8.5 && h.cl.modo !== 'jefe') { this.suelta(h); } return true; } if (h.d > 5.5) return true; const j = this.J.jug, n = this.L.length, mx = 1 + (n >= 4 || this.furia > 0 ? 1 : 0) + (this.furia > 0 && n > 4 ? 1 : 0), otro = this.L.some((m) => m !== h && m.est === 'pelea' && !this.mele.includes(m) && m.d < 5.5 && (m.cl.modo === 'cerca' || m.tac.mano > 0)); if (otro && this.J.reloj - (h.tSu ?? -9) < (this.furia > 0 ? .4 : .9) || j.cine) return false;
    // el segundo entra desfasado: nunca llegan dos golpes en el mismo instante
    if (this.mele.length >= mx || this.mele.length && this.J.reloj - this.tEnt < .55) return false; this.mele.push(h); this.tEnt = this.J.reloj; return true;
  }
  suelta(h) { const i = this.mele.indexOf(h); if (i >= 0) { this.mele.splice(i, 1); h.tSu = this.J.reloj; } this.sueltaFuego(h); }
  pideFuego(h) {
    if (this.fuego.includes(h)) return true; const la = !!h.cl.laser, F = this.fuego.filter((m) => !!m.cl.laser === la).length, tir = this.L.filter((m) => m.cl.lejos && !m.cl.laser && m.est === 'pelea').length, mx = la ? 1 : Math.max(1, Math.min(2, Math.ceil(tir / 2))) + (this.furia > 0 ? 1 : 0); if (F >= mx || !la && F && this.J.reloj - this.tFu < .5 || this.J.jug.cine) return false; this.fuego.push(h); this.tFu = this.J.reloj; return true;
  }
  sueltaFuego(h) { const i = this.fuego.indexOf(h); if (i >= 0) this.fuego.splice(i, 1); }
  // el que espera se abre: los lugares alrededor del jugador se reparten a partir del que está peleando
  puesto(h) {
    if (this.cP !== this.J.cuadro) { this.cP = this.J.cuadro; const p = this.J.jug.pos, an = (m) => Math.atan2(m.pos.x - p.x, m.pos.z - p.z), W = this.L.filter((m) => m.est === 'pelea' && !this.mele.includes(m) && m.d < 9 && (m.cl.modo !== 'lejos' || m.tac.mano > 0)), b = this.mele.length ? an(this.mele[0]) : W.length ? an(W[0]) - Math.PI : 0, n = W.length + 1; W.map((m) => [((an(m) - b) % PI2 + PI2) % PI2, m]).sort((x, y) => x[0] - y[0]).forEach(([, m], i) => { m.pue = b + PI2 * (i + 1) / n; }); } return h.pue ?? Math.atan2(h.pos.x - this.J.jug.pos.x, h.pos.z - this.J.jug.pos.z);
  }
  // los tiradores no se amontonan: cada uno busca un ángulo distinto. Devuelve null para el primero
  flanco(h) { const p = this.ult, O = this.L.filter((m) => m !== h && m.cob && m.cl.lejos); if (!O.length) return h.cl.modo === 'lejos' && this.asedio > 0 ? this.J.jug.yaw + Math.PI : null; const a = Math.atan2(O[0].cob.x - p.x, O[0].cob.z - p.z), s = h.n % 2 ? 1 : -1; return a + s * (O.length > 1 ? 2.3 : 1.5); }
  // hay algo bajo en el medio que se puede saltar
  saltable(a, b) { const J = this.J, E = J.enem, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 1.6 || E.ruta.recta(a.x, a.z, b.x, b.z)) return false; const F = J.mundo.fis; _d.set(dx / l, 0, dz / l); F.rayo(_a.set(a.x, a.y + .55, a.z), _d, Math.min(l, 9), .1, false, _r); if (!_r.hit) return false; const t = _r.t; F.rayo(_a.set(a.x, a.y + 1.36, a.z), _d, Math.min(l, t + 2.4), .16, false, _r); if (_r.hit) return false; /* que se pueda de verdad: un banco pegado a una mesa no se salta, y contra eso se quedaban empujando */ const k = Math.max(0, t - .5), x = a.x + _d.x * k, z = a.z + _d.z * k; return E.ruta.libre(x, z, .2) && !!buscar(F, _a.set(x, k > .3 ? F.alt(x, z) : a.y, z), _d.x, _d.z, .27); }
  // ---------- buscarte ----------
  buscar(h, dt) {
    const cu = h.cu, q = h.tac, C = this.cob, J = this.J; if (q.n !== this.nPi || !q.p && !(q.t2 > 0)) {
      // el primero va derecho a donde te vieron; los demás, a los rincones de alrededor que nadie revisó
      const nu = q.n !== this.nPi; q.n = this.nPi; let m = null, s0 = 1e9; const pri = !this.L.some((o) => o !== h && o.est === 'busca' && o.tac.pri); if (nu && pri && J.enem.ruta.celda(this.ult.x, this.ult.z) >= 0) { q.pri = true; q.p = this.ult.clone(); q.k = null; } else { q.pri = false; for (const k of C.L) { if (J.reloj - (k.vis ?? -99) < 16) continue; const a = Math.hypot(k.x - this.ult.x, k.z - this.ult.z), b = Math.hypot(k.x - h.pos.x, k.z - h.pos.z); if (a > 15) continue; let s = a * .75 + b * .45 + Math.random() * 3; for (const o of this.L) if (o !== h && o.est === 'busca' && o.tac.p) s += Math.max(0, 4.5 - Math.hypot(o.tac.p.x - k.x, o.tac.p.z - k.z)) * 1.8; if (s < s0) { s0 = s; m = k; } } q.p = m ? V(m.x, m.y, m.z) : this.ult.clone(); q.k = m; } q.lim = 10; q.t2 = 0;
    }
    const fu = !!cu.A.fuego; if (q.p) { const e = h.va(dt, q.p, e0(h, q) > 7 ? 1 : .62, e0(h, q) > 7 && this.tBus < 5, .5); q.lim -= dt; const c = Math.min(1, e0(h, q) / 2); cu.mirarA(Math.atan2(q.p.x - h.pos.x, q.p.z - h.pos.z) + Math.sin(h.te * 1.1 + h.n) * .75 * c, -.04, 4, dt); if (fu && e < 5 && e > 0) cu.E.apuntar = true; if (!e || q.lim < 0 || h.sinRuta) { h.sinRuta = false; if (q.k) q.k.vis = J.reloj; q.p = null; q.t2 = rr(1.1, 2.4); q.y = cu.cam.yaw; if (Math.random() < .3) this.decir(h, 'busca', 0); } }
    // mira para todos lados con el arma lista
    else { q.t2 -= dt; cu.mirarA(q.y + Math.sin(h.te * 1.7) * 1.5, 0, 3.4, dt); if (fu) cu.E.apuntar = true; }
  }
  // ---------- se rinde ----------
  rendido(h, dt) {
    const j = this.J.jug, q = h.tac, d = h.d, at = Math.abs(angDiff(Math.atan2(h.pos.x - j.pos.x, h.pos.z - j.pos.z), j.yaw)); q.tc = (q.tc ?? 2.2) - dt; if (q.tc < 0 && d < 9) { q.tc = rr(4, 6); this.decir(h, 'confiesa', 1); } if (d > 13 && !this.siempre) { h.rin = false; h.cu.soltar(); h.despierto = false; h.sos = 0; h.pon('calma'); return; }
    if (h.traidor && h.te > 4 && d < 5 && at > 1.9) { h.rin = false; h.cu.soltar(); h.pon('pelea'); h.despierto = true; this.visto(); this.decir(h, 'traiciona', 3); h.tac.esp = .25; h.tac.f = 'pelea'; h.tac.t3 = 9; h.tac.mano = 6; }
  }
  // en un capítulo el último siempre se entrega (h: ¿es el único que queda en pie?)
  ultimo(h) { return !!this.siempre && !h.yaR && this.bajas > 0 && !this.L.some((m) => m !== h && m.on && m.est !== 'rendido'); }
  entregate(m) { m.yaR = true; m.traidor = false; m.despierto = true; this.cob.dejar(m); m.pon('rendido'); this.decir(m, 'rinde', 3); }
  // ---------- el jefe ordena ----------
  orden(h) { const c = Math.random() < .5 || this.tO === 'R' ? 'A' : 'R'; this.tO = c; h.cu.sacude(0, 1, 1.4, 'pecho', .6); if (c === 'A') { this.furia = 6; for (const m of this.L) if (m !== h && m.tac.esp > .4) m.tac.esp = rr(.05, .4); } else { this.asedio = 11; for (const m of this.L) if (m.cl.modo === 'lejos' && m.tac.f && m.tac.f !== 'asoma') { this.cob.dejar(m); m.tac.f = null; m.tac.usos = 1; } } this.decir(h, 'orden' + c, 3); this.J.esc.ruido(h.pos, 18); }
  // ---------- que se note ----------
  // un destello en la punta del arma: viene algo
  brillo(h) { if (h.aliada) return; const cu = h.cu, A = cu.A, F = this.J.fx; if (cu.objArma) { cu.objArma.updateWorldMatrix(true, false); if (A.hoja) _a.set(0, A.hoja[1][0], A.hoja[1][1] || 0).applyMatrix4(cu.objArma.matrixWorld); else cu.boca(_a); } else _a.copy(h.pos).setY(h.pos.y + 1.2); F.mas(_a.x, _a.y, _a.z, 0, 0, 0, 1, .92, .74, .9, .16, .20, { k: 1, fr: 0, gr: 0, cr: -.5 }); F.mas(_a.x, _a.y, _a.z, 0, 0, 0, 1, 1, 1, 1, .05, .14, { k: 1, fr: 0, gr: 0 }); this.J.son.sonar('filo', .5, 1.35, _a, .25); }
  laser(h, k) { let q = this.las.find((o) => o.h === h) || this.las.find((o) => !o.h || !o.h.on || this.J.cuadro - o.c > 3); if (q) { q.h = h; q.k = k; q.c = this.J.cuadro; } }
  pintaLaser() {
    const J = this.J; for (const q of this.las) { const h = q.h; if (!h || !h.on || J.cuadro - q.c > 2) { if (q.m.visible) q.m.visible = false; q.h = null; continue; } const cu = h.cu, j = J.jug.pos; cu.boca(_a); _d.copy(cu.cam.dir); J.mundo.fis.rayo(_a, _d, 40, 0, true, _r); let l = _r.hit ? _r.t : 40; const x = j.x - _a.x, y = j.y + 1.1 - _a.y, z = j.z - _a.z, k = clamp(x * _d.x + y * _d.y + z * _d.z, 0, 40), e = Math.hypot(x - _d.x * k, (y - _d.y * k) * .35, z - _d.z * k); if (k < l && e < .26) l = k; const f = q.k > .8, t = J.reloj; q.m.visible = true; q.m.position.copy(_a); q.m.quaternion.setFromUnitVectors(_z, _d); const a = f ? .0065 : .003 + .002 * q.k; q.m.scale.set(a, a, l); q.m.material.opacity = f ? .95 : (.22 + .4 * q.k) * (.75 + .25 * Math.sin(t * 38)); _b.copy(_a).addScaledVector(_d, l - .03); J.fx.mas(_b.x, _b.y, _b.z, 0, 0, 0, 1, .16, .08, f ? 1 : .7, f ? .075 : .045, .035, { k: 1, fr: 0, gr: 0 }); if (f && !h.tac.pit) { h.tac.pit = true; J.son.sonar('pitido', .8, 1, h.pos, .2); } if (q.k < .3) h.tac.pit = false; }
  }
  // ---------- hablar ----------
  // pr: 0 si nadie habla · 1 importa · 2 se oye igual · 3 pisa todo
  decir(h, k, pr = 0, o = {}) {
    const J = this.J, t = J.reloj, F = FRASES[k]; if (!F || !h.on && k !== 'baja' || h.mudo) return false; if (t < this.tB + [2.6, 1.2, .35, -9][pr] || pr < 2 && t - (this.kT[k] ?? -99) < [9, 5][pr]) return false; let i = Math.random() * F.t.length | 0; if (F.t.length > 1 && i === this.uT[k]) i = (i + 1) % F.t.length; this.uT[k] = i; const ot = this.L.filter((m) => m !== h), n = ot.length ? ot[Math.random() * ot.length | 0].apodo : 'che'; let s = F.t[i]; if (!ot.length && s.includes('{n}')) s = F.t.find((q) => !q.includes('{n}')) || s; s = s.replace('{x}', o.x || n).replace('{n}', n); const l = silabas(s), dur = .5 + l * .14; this.tB = t + dur; this.kT[k] = t; const d = Math.hypot(h.pos.x - J.cam.pos.x, h.pos.z - J.cam.pos.z); if (d < 26) J.ui.frase(h.apodo, s, 1.3 + s.length * .052, F.v === 'g'); h.cu.per.cara.habla(J.son.habla(F.v, l, h.pos, h.voz, d, h.ella), s, F.v); return true;
  }
  gritar(h, k, p) { if (Math.random() < p) this.decir(h, k, 0); }
  aviso(h, k) { if (k === 'desarmado') this.decir(h, k, 1); else if (Math.random() < .28) this.decir(h, k, 0); }
  // ---------- cada cuadro ----------
  update(dt) {
    const J = this.J, L = this.L, j = J.jug; this.lista(); this.pintaLaser(); if (!L.length) { if (this.mus) { this.mus = 0; J.son.guerra(0); } if (this.bajas) this.cero(); return; }
    this.tv += dt; for (const k of ['furia', 'asedio', 'tAga']) this[k] = Math.max(0, this[k] - dt); for (const m of L) if (m.tDesp > 0 && (m.tDesp -= dt) <= 0) this.despierta(m); if (this.llama && (this.llama.t -= dt) <= 0) { const q = this.llama; this.llama = null; if (q.h.on && !q.h.cu.suj) { this.decir(q.h, 'alerta', 2); this.enterar(this.ult.clone(), q.h); } } if (this.prox && (this.prox.t -= dt) <= 0) { const q = this.prox; this.prox = null; this.decir(q.h, q.k, 2, { x: q.x }); }
    for (let i = this.mele.length - 1; i >= 0; i--) { const m = this.mele[i]; if (!m.on || m.est !== 'pelea' || m.d > 9) this.suelta(m); } for (let i = this.fuego.length - 1; i >= 0; i--) if (!this.fuego[i].on || this.fuego[i].est !== 'pelea') this.fuego.splice(i, 1); let de = 0, so = 0; for (const m of L) { if (m.despierto) de++; else so = Math.max(so, m.sos); }
    // te vieron recargar de cerca: se lo gritan y se vienen
    if (de && j.recarga > 0 && j.A.fuego && !this.reV) { this.reV = true; const m = L.find((q) => q.ve && q.d < 7 && q.est === 'pelea'); if (m && this.decir(m, 'recargaste', 0)) for (const q of L) if (q.tac.esp > .2 && q.d < 7) q.tac.esp = .1; } else if (!(j.recarga > 0)) this.reV = false;
    const bu = de && L.every((m) => !m.despierto || m.est === 'busca' || m.est === 'calma'); if (bu) { if (!this.tBus) this.decir(L.find((m) => m.est === 'busca') || L[0], 'perdio', 1); this.tBus += dt; if (this.tBus > 24) { this.decir(L.find((m) => m.est === 'busca') || L[0], 'dejo', 2); this.tBus = 0; this.calmar(); } } else if (this.tv < 1) this.tBus = 0;
    // el último, malherido y sin nadie, a veces tira el arma
    if (L.length === 1 && this.bajas >= 2 && !this.siempre) { const m = L[0]; if (!m.yaR && m.est === 'pelea' && m.vida < m.vidaM * .38 && m.cl.modo !== 'jefe' && !m.cu.golpe && !m.cu.esq && m.cu.suelo && m.d > 1.6) { m.yaR = true; if (Math.random() < .5) { m.traidor = Math.random() < .45; this.cob.dejar(m); m.pon('rendido'); this.decir(m, 'rinde', 3); } } }
    // en un capítulo el último se entrega siempre, y de verdad: apenas ve que quedó solo, o si te le acercás sin que te haya visto
    if (this.siempre && L.length === 1 && this.bajas >= 1) { const m = L[0]; this.tSolo = (this.tSolo || 0) + dt; if (!m.yaR && (m.despierto ? m.est === 'pelea' && !m.cu.golpe && !m.cu.esq && m.cu.suelo && (this.tSolo > 3 || m.vida < m.vidaM * .7) : m.d < 6.5 && m.ve || m.d < 3.2)) this.entregate(m); } else this.tSolo = 0;
    const n = !de && so < .36 ? 0 : de && this.tv < 5 ? 2 : 1, mu = j.muerto ? 0 : n; this.tMu = mu < (this.mus || 0) ? (this.tMu || 0) + dt : 0; if (mu > (this.mus || 0) || this.tMu > 2.2) { this.mus = mu; this.tMu = 0; } J.son.guerra(this.mus || 0);
  }
}
const e0 = (h, q) => (q.p ? Math.hypot(q.p.x - h.pos.x, q.p.z - h.pos.z) : 0); void damp;
