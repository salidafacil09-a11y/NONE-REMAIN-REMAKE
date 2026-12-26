// Por dónde anda la compañera cuando no hay pelea. No te sigue los pasos: tiene sus propios destinos y se compromete con cada uno.
//   CERCA (5 m)     adentro hace la suya: se queda donde está o va a mirar algo. Si te alejás más, se pone en marcha
//   LEJOS (6,5 m)   de ahí no pasa: corre
//   acomp           venís andando de largo: elige un punto más adelante, para su lado, y va por su camino. Que gires un poco no le cambia nada;
//                   cuando llega (o cuando ese punto te quedó lejos) elige otro
//   cosa            algo del mapa que le llama la atención. Los lugares salen de las mismas cajas con las que se choca: sirve en cualquier mapa
//   aparte          te estorbaba: se corre
// Todo lo que hace en respuesta a algo tuyo (arrancar, frenar, agacharse) lo hace un rato después, y nunca el mismo rato
import * as T from 'three';
import { POSE, TIPOS, USA, lugares } from './descanso.js';
import { guardar } from './enfundar.js';
import { libre } from './trepar.js';
import { angDiff, clamp, lerp, sat, smooth } from './util.js';
import { fuera } from './limites.js';
const BORDE = [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]], V = () => new T.Vector3(), rr = (a, b) => a + Math.random() * (b - a), PI = Math.PI, S = Math.sin, C = Math.cos, _a = V(), _p = V();
export const CERCA = 5, LEJOS = 6.5;
// inq: cuánto le cuesta quedarse quieta · ancho: a qué distancia tuya le gusta andar
const GENIO = { eira: { inq: 1.35, ancho: 3.9 }, vera: { inq: .85, ancho: 3.3 }, diarco: { inq: .95, ancho: 3.6 } };
// con qué fuerza hay que empujar la palanca para caminar a v m/s (la cuenta de jugador.js, al revés)
const fuerza = (v, a, b) => { const s = sat((v - a) / (b - a)); return .35 + .57 * (.5 - S(Math.asin(1 - 2 * s) / 3)); };
// los lugares para descansar y, además, cada tapado: también hay algo para mirar
export const conTapados = (L, cob) => { for (const q of cob.L) L.push({ tipo: '', x: q.x, z: q.z, nx: q.nx, nz: q.nz, yaw: Math.atan2(-q.nx, -q.nz), alto: q.alto, tv: -99 }); return L; };
export class Paseo {
  constructor(J, A) { this.J = J; this.A = A; this.pt = V(); this.L = null; this.cero(); }
  cero() { this.quiere = false; this.des = this.act = null; this.vx = this.vz = this.v = 0; this.via = this.sig = this.cor = this.alto = false; this.tQ = this.tNv = this.tEs = this.tVis = this.nE = this.nA = 0; this.fue = false; this.uA = -99; this.tRe = -1; this.tAb = rr(2.5, 6); this.lat = 0; this.oj = null; this.tOj = 0; this.agq = false; this.tAg = 0; this.gi = false; this.tGi = 0; this.rec = 0; }
  // ---------- qué estás haciendo vos ----------
  mide(dt, j) {
    const k = 1 - Math.exp(-dt / .7); this.vx += (j.vel.x - this.vx) * k; this.vz += (j.vel.z - this.vz) * k; const v = this.v = Math.hypot(this.vx, this.vz), u = j.agachado ? .55 : 1;
    /* ir a algún lado: el promedio aguanta. Revisar un rincón va y viene, y se cancela solo */ this.via = v > (this.via ? .8 : 1.6) * u; this.tQ = j.ve < .3 ? this.tQ + dt : 0; if (j.ve > 1) this.nE = 0;
    if ((this.tVis -= dt) <= 0) { this.tVis = .25; this.ve = this.A.ven(j.pos, this.A.pos.x, this.A.pos.z); } this.tNv = this.ve ? 0 : this.tNv + dt;
  }
  // arriba de un techo o de un paredón los caminos no sirven (son por el piso): se mueve derecho, sin salirse del borde
  nivel(x, z, y) { const F = this.J.mundo.fis; for (const [a, b] of BORDE) if (Math.abs(F.piso(x + a, z + b, y + .1, .3, .02) - y) > .32) return false; return libre(F, x, z, y + .38, y + 1.5, .24); }
  derecho(x, z) { const p = this.A.pos, l = Math.hypot(x - p.x, z - p.z), n = Math.ceil(l / .3); for (let i = 1; i <= n; i++) if (!this.nivel(p.x + (x - p.x) * i / n, p.z + (z - p.z) * i / n, p.y)) return false; return true; }
  bajito() { const R = this.J.enem.ruta, p = this.A.cu.pos, v = this.A.cu.vel, l = Math.hypot(v.x, v.z); if (R.bajo(p.x, p.z)) return true; if (l < .2) return false; for (const k of [.45, .9]) if (R.bajo(p.x + v.x / l * k, p.z + v.z / l * k)) return true; return false; }
  // ---------- ella sabe por dónde es ----------
  // en un capítulo cada zona tiene su camino (una línea): va adelante tuyo por ahí, hasta donde le da la correa, y espera mirando para atrás
  adelante(j) {
    const G = this.J.cap && this.J.cap.on ? this.J.cap.guia : null; if (!G || this.sig && !j.agachado || this.A.vig || this.A.cal) return null; const p = this.A.cu.pos; let s = 0, m = 7, sj = null, sa = 0, ma = 1e9; const L = []; for (let i = 0; i < G.length - 1; i++) { const [ax, az] = G[i], [bx, bz] = G[i + 1], ux = bx - ax, uz = bz - az, l = Math.hypot(ux, uz) || 1; L.push([ax, az, ux / l, uz / l, s, l]); const pr = (q) => { const t = clamp(((q.x - ax) * ux + (q.z - az) * uz) / (l * l), 0, 1); return [Math.hypot(q.x - ax - ux * t, q.z - az - uz * t), s + t * l]; }, a = pr(j.pos), b = pr(p); if (a[0] < m) { m = a[0]; sj = a[1]; } if (b[0] < ma) { ma = b[0]; sa = b[1]; } s += l; }
    if (sj == null) return null; const R = this.J.enem.ruta; for (const k of this.sig ? [2.6, 1.8] : [4.9, 4.0, 3.0]) { const t = Math.min(s, sj + k), q = L.find((o) => t <= o[4] + o[5] + 1e-6) || L[L.length - 1], x = q[0] + q[2] * (t - q[4]), z = q[1] + q[3] * (t - q[4]); if (Math.hypot(x - j.pos.x, z - j.pos.z) > CERCA + .7 || !(R.libre(x, z, .36) || R.bajo(x, z))) continue; return { x, z, t, sa, sj, fin: s - sj < 1.5 }; } return null;
  }
  // pasa el rato que tarda en darse cuenta. Devuelve true una sola vez
  reacc(si, dt, a, b) { if (!si) { this.tRe = -1; return false; } if (this.tRe < 0) this.tRe = rr(a, b); this.tRe -= dt; if (this.tRe > 0) return false; this.tRe = -1; return true; }
  agacha(q, dt) { const cu = this.A.cu; /* por acá solo se pasa agachada: sin pensarlo */ if (this.J.mundo.bajos && this.bajito()) { this.agq = true; this.tAg = 0; cu.agacharse(true); return; } if (q !== this.agq) { this.agq = q; this.tAg = q ? rr(.20, .75) : rr(.35, 1.0); } if (this.tAg > 0) { this.tAg -= dt; return; } cu.agacharse(q); }
  // ---------- un paso ----------
  update(dt) {
    const J = this.J, A = this.A, j = J.jug, cu = A.cu; this.mide(dt, j); const sig = this.sig = j.agachado || !!A.vig || !!A.cal || A.busca; this.agacha(j.agachado || !!(this.act && this.act.baja), dt); this.D = A.dj; if (cu.trepa) return;
    const R = sig ? 3.6 : j.corre ? 3.1 : CERCA, d = this.des; /* si la que se alejó fue ella, tiene hasta el límite; si fuiste vos, reacciona antes */ if (this.D < R) this.fue = false; else if (j.ve > .5) this.fue = true; /* quedó arriba de algo y vos ya bajaste */ const dy = A.pos.y - j.pos.y; this.alto = A.pos.y - J.mundo.alt(A.pos.x, A.pos.z) > .5 && Math.abs(dy) < .5; if (dy > .55 && j.suelo && !j.trepa) { if ((this.tBa ??= rr(1, 2.6)) > 0 && this.D < LEJOS) this.tBa -= dt; else if ((!d || d.tipo !== 'bajar') && this.bajar()) { this.anda(dt); return; } } else { this.tBa = null; if (d && d.tipo === 'bajar') this.des = null; } const le = this.fue || this.D > LEJOS || this.tNv > 5 && this.D > 2.5;
    if (d) {
      d.t += dt; /* ese punto ya no sirve: te fuiste para otro lado */ const px = j.pos.x + this.vx * .6, pz = j.pos.z + this.vz * .6, mal = d.tipo === 'acomp' ? d.t > .5 && Math.hypot(d.x - px, d.z - pz) > (sig ? 4.2 : CERCA + (d.gu ? 1.6 : 1)) : d.tipo === 'cosa' && (le || Math.hypot(d.x - px, d.z - pz) > LEJOS);
      if (this.reacc(mal, dt, .25, .75)) this.acompana(); /* paraste: ella también, un poco después y donde la agarre, si no molesta */ else if (d.tipo === 'acomp' && !d.gu && !this.via && this.tQ > .2 && this.D > 1.8 && this.D < 4.4 && this.ve && !A.tapaMira(j)) { this.tPa ??= rr(.15, 1.1); if ((this.tPa -= dt) <= 0) { d.lim = 0; } } else this.tPa = null; this.anda(dt); return;
    }
    if (this.reacc(le, dt, j.corre ? .06 : .15, j.corre ? .30 : .65)) { this.acompana(); this.anda(dt); return; } /* si ya la alcanzaste, sigue ella primero */ if ((this.tGu = (this.tGu || 0) - dt) <= 0) { this.tGu = .4; const q = this.adelante(j); if (q && q.t - q.sa > (this.via ? 1.2 : 2.2) && (this.tQ < 9 || q.sa < q.sj)) { if (this.act) this.termina(); this.va(q.x, q.z, 'acomp', { T: 1.5 }); this.des.gu = true; this.anda(dt); return; } }
    if (this.estorba(dt, j) && this.corrida()) { this.anda(dt); return; }
    if (!sig && !le) { const a = this.act; if (a) { a.t += dt; if (a.t > a.dur) { if (a.q.tipo && this.tQ > 4 && this.nE > 1) a.dur += 8; else this.termina(); } } else if ((this.tAb -= dt * (this.tQ > 5 ? .55 : 1)) <= 0) this.aburre(); } else if (this.act) this.termina(); this.descansa(dt); this.ojos(dt);
  }
  // le dijiste que espere: de ahí no se va. A lo sumo se acomoda contra lo que tenga al lado
  espera(dt) {
    const A = this.A; this.mide(dt, this.J.jug); this.D = A.dj; const al = A.vig || A.cal || A.busca; if (this.des && this.des.tipo !== 'cosa') this.des = null; this.agacha(!!(A.vig || A.busca), dt); if (this.des) { this.des.t += dt; this.anda(dt); return; } if (this.act) this.act.t += dt; if (al && this.act) this.termina(); if (!al && !this.act && (this.tAb -= dt) <= 0) { this.tAb = 9; this.reposa(2.4); } this.descansa(dt); this.ojos(dt);
  }
  // le dijiste que venga
  vamos() { if (this.act) this.termina(); this.des = null; this.fue = true; this.tRe = -1; }
  // el lugar para descansar que tenga más a mano
  reposa(max) { const A = this.A, p = A.pos, us = USA[A.cu.per.id]; let b = null, m = max; for (const q of this.cosas()) if (q.tipo && us.includes(q.tipo)) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m && A.ven(p, q.x + q.nx * .2, q.z + q.nz * .2)) { m = d; b = q; } } if (b) this.va(b.x + b.nx * .07, b.z + b.nz * .07, 'cosa', { cosa: b, v: 1.6 }); else if (us.includes('vara') && A.cu.A.vara) this.empieza({ tipo: 'vara', x: p.x, z: p.z, yaw: A.cu.yaw, nx: 0, nz: 0, alto: 0 }); }
  termina() { this.act = null; this.tAb = rr(5, 11) / GENIO[this.A.cu.per.id].inq; }
  // ---------- caminar ----------
  va(x, z, tipo, o = {}) { const p = this.A.cu.pos, l = Math.hypot(x - p.x, z - p.z); this.act = null; this.tPa = null; if (tipo === 'acomp' && this.D > 5.6 && Math.random() < .3) this.A.charla.decir('atrasada', 0); this.des = { x, z, tipo, t: 0, lim: 4 + l * 1.1, T: o.T || 0, v: o.v || 0, cosa: o.cosa || null, /* nadie camina en línea recta */ cu: l > 2 ? rr(-.24, .24) : 0, r: rr(.95, 1.06) }; this.oj = null; }
  anda(dt, n = 0) {
    /* primero se levanta */ if (this.A.cu.descansa > .22) { this.descansa(dt); this.ojos(dt); return; }
    const J = this.J, A = this.A, j = J.jug, cu = A.cu, p = cu.pos, d = this.des; if (!d) return; const dx = d.x - p.x, dz = d.z - p.z, e = Math.hypot(dx, dz), sigue = d.tipo === 'acomp' && this.via; if (e < (sigue ? 1.1 : d.cosa && d.cosa.tipo ? .16 : .30) || d.t > d.lim) { this.llega(); /* si el lugar nuevo es donde ya está, lo piensa de nuevo en el próximo cuadro */ if (!this.des || this.des === d || n > 1) { this.ojos(dt); return; } this.anda(dt, n + 1); return; }
    const c = this.cor = !(d.tipo === 'cosa' || d.tipo === 'aparte') && (this.cor ? this.D > 3.4 && e > 1.3 || j.ve > 4.2 && this.via && e > 1.2 : this.D > LEJOS - .3 || j.ve > 4.2 && this.via && this.D > 3 || e > 6.5) || !!d.gu && j.ve > 1 && (this.cor ? e > 1.4 : e > 3.6);
    // a qué velocidad: la que hace falta para llegar a tiempo; si no hay apuro, paseando
    let v = d.v || (d.tipo === 'acomp' ? clamp(e / Math.max(.4, d.T - d.t), 1.7, 4) : 1.9); if (!sigue) v = Math.min(v, 1.35 + Math.max(0, e - .25) * 1.5); const ag = cu.agachado, m = c ? 1 : ag ? fuerza(v, 1.0, 1.9) : fuerza(v, 1.35, 3.3); cu.rap = c ? clamp(1 + (this.D - 4.5) * .07, 1, 1.22) : clamp(v / 3.3, 1, 1.18) * d.r;
    if (d.tipo === 'bajar' || d.tipo === 'rumbo') { cu.ir(dx, dz, m); this.mira(dt, Math.atan2(dx, dz)); return; }
    if (this.alto) { const x = dx / (e || 1), z = dz / (e || 1); if (!this.nivel(p.x + x * .30, p.z + z * .30, p.y)) { d.lim = 0; return; } cu.ir(x, z, m); this.mira(dt, Math.atan2(dx, dz)); return; }
    let q = this.pt.set(d.x, p.y, d.z); if ((this.rec -= dt) <= 0) { this.rec = .3; this.li = J.enem.ruta.recta(p.x, p.z, d.x, d.z); } if (this.li && d.cu && e > 1.4) { const a = Math.atan2(dx, dz) + d.cu * smooth(1.2, 3.2, e), l = Math.min(e, 1.6), x = p.x + S(a) * l, z = p.z + C(a) * l; if (J.enem.ruta.libre(x, z, .4)) q.set(x, p.y, z); else d.cu = 0; }
    A.va(dt, q, m, c && (!ag || this.D > 4), .18); this.mira(dt, cu.ve > .5 ? Math.atan2(cu.vel.x, cu.vel.z) : Math.atan2(dx, dz));
  }
  llega() { const d = this.des; this.des = null; if (d.tipo === 'acomp') { if (this.via && !d.gu) { this.acompana(); return; } this.tAb = rr(3.5, 9) / GENIO[this.A.cu.per.id].inq; } else if (d.tipo === 'cosa' && d.t <= d.lim) this.empieza(d.cosa); else this.tAb = Math.max(this.tAb, rr(3, 7)); this.oj = null; }
  // el borde más cercano por donde se puede bajar, mejor si queda de tu lado
  bajar() {
    const b = this.orilla(this.A.pos.x, this.A.pos.z, 16); if (b) { this.va(b[0], b[1], 'bajar', { v: 2 }); return true; }
    /* derecho no hay por dónde (una baranda): busca otro lugar de acá arriba desde donde sí */ const J = this.J, p = this.A.pos; if ((this.tOr || 0) > J.reloj) return false; this.tOr = J.reloj + 1.1; for (const [x, z] of J.cap && J.cap.on && J.cap.bajan || []) { const l = Math.hypot(x - p.x, z - p.z); if (l > .5 && l < 12 && this.derecho(x, z)) { this.va(x, z, 'rumbo', { v: 2.2 }); return true; } } let q = null, m = 1e8; for (let i = 0; i < 16; i++) { const a = i * 2.4 + J.reloj, r = .8 + i * .3, x = p.x + S(a) * r, z = p.z + C(a) * r; if (!this.derecho(x, z)) continue; const o = this.orilla(x, z, 10); if (o && o[2] + r < m) { m = o[2] + r; q = [x, z]; } } if (!q) return false; this.va(q[0], q[1], 'rumbo', { v: 2 }); return true;
  }
  orilla(px, pz, n) {
    const J = this.J, F = J.mundo.fis, p = { x: px, y: this.A.pos.y, z: pz }, j = J.jug.pos, L = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, sx = S(a), cz = C(a); for (let l = .3; l < 7; l += .25) { const x = p.x + sx * l, z = p.z + cz * l, g = F.piso(x, z, p.y + .1, .3, .02); if (g > p.y - .35) { if (!libre(F, x, z, p.y + .4, p.y + 1.5, .22)) break; continue; } const X = x + sx * .45, Z = z + cz * .45, q = l + Math.hypot(X - j.x, Z - j.z) * .5; if (!fuera(J, X, Z, 1.2) && J.enem.ruta.libre(X, Z, .30)) L.push([X, Z, q]); break; } }
    /* de los más cercanos, el primero desde donde después se llegue a vos (si no, queda encerrada del otro lado) */ L.sort((a, b) => a[2] - b[2]); if (J.mundo.alt(j.x, j.z) < j.y - .6) return L[0] || null; let c = 0; for (const b of L) { if (J.enem.ruta.buscar(b[0], b[1], j.x, j.z)) return b; if (++c > 7) break; } return null;
  }
  // ---------- a dónde ----------
  // cuánto le gusta un lugar (menos es mejor). x0, z0: dónde vas a estar vos · r: a qué distancia tuya lo quiere
  nota(x, z, x0, z0, r, max, ra = .42) {
    const J = this.J, A = this.A, j = J.jug, p = A.cu.pos, c = J.cam; if (fuera(J, x, z, 1.2) || !(this.alto ? this.derecho(x, z) : J.enem.ruta.libre(x, z, ra))) return 1e9; const d = Math.hypot(x - x0, z - z0); if (d < 1.35 || d > max) return 1e9; let s = Math.abs(d - r) * .55 + rr(0, .9); const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); s += l * .20; _p.set(x0, j.pos.y, z0); if (!A.ven(this.via ? _p : j.pos, x, z)) s += this.via ? 4 : 2.2;
    /* pasarte por adelante */ if (l > .5) { const k = clamp(((j.pos.x - p.x) * dx + (j.pos.z - p.z) * dz) / (l * l), 0, 1), e = Math.hypot(p.x + dx * k - j.pos.x, p.z + dz * k - j.pos.z); if (e < 1.5) s += (1.5 - e) * 2.4; }
    /* en cámara, a los costados: ahí se la ve y no tapa */ { const vx = x - c.pos.x, vz = z - c.pos.z, a = Math.abs(angDiff(Math.atan2(vx, vz), c.yaw)); if (a < .20 && Math.hypot(vx, vz) < 8) s += (.20 - a) * 14; else if (a < .80) s -= .8; else if (a > 1.6) s += .5; }
    if (A.cal) { const e = Math.hypot(x - A.cal.pos.x, z - A.cal.pos.z); if (e < 3.6) s += (3.6 - e) * 3; } if (J.mue.abierto) { const e = Math.hypot(x - j.pos.x, z - j.pos.z); if (e < 2) s += 2; } return s;
  }
  // te fuiste: dónde te alcanza
  acompana() {
    const J = this.J, A = this.A, j = J.jug, p = A.cu.pos, g = GENIO[A.cu.per.id]; if (this.act) this.act = null; if (this.sig && this.tapada()) return; { const q = this.adelante(j); if (q && q.t > q.sa - 1.5) { this.va(q.x, q.z, 'acomp', { T: 1.3 }); this.des.gu = true; return; } } const v = this.v, T_ = this.via ? rr(1.1, 1.9) : .3, x0 = j.pos.x + this.vx * T_, z0 = j.pos.z + this.vz * T_; const Q = []; const prueba = (x, z, r, mas) => { const s = this.nota(x, z, x0, z0, r, this.sig ? 3.4 : CERCA) + mas; if (s < 1e6) Q.push([s, x, z]); };
    if (this.via) {
      // su lado y su distancia van cambiando de a poco. De vez en cuando cruza, por atrás
      const ux = this.vx / v, uz = this.vz / v, lt = (p.x - j.pos.x) * uz - (p.z - j.pos.z) * ux, w = this.sig ? 1.7 : g.ancho; if (!this.lat || lt * this.lat < 0 && Math.abs(lt) > 1.2) this.lat = (lt < 0 ? -1 : 1) * clamp(Math.abs(lt), 1.6, w); const cruza = Math.random() < .10; this.lat = clamp(Math.abs(this.lat) + rr(-1, 1), 1.5, w + .5) * Math.sign(this.lat) * (cruza ? -1 : 1); const lo = cruza ? -1.6 : rr(-1.1, 2.4);
      for (const kl of [1, .7, 1.25, .45, -.8]) for (const dl of [0, -1.4, 1.1]) { const la = this.lat * kl, l = lo + dl; prueba(x0 + ux * l + uz * la, z0 + uz * l - ux * la, Math.abs(la), Math.abs(kl - 1) * 1.1 + Math.abs(dl) * .35 + (kl < 0 ? 2 : 0)); } for (const [la, l] of [[.5, -2], [-.5, -2], [0, -2.6]]) prueba(x0 + ux * l + uz * la, z0 + uz * l - ux * la, 2, 3);
    } else { const a0 = Math.atan2(p.x - x0, p.z - z0), r = this.sig ? 2.2 : rr(2.3, g.ancho + .4); for (let i = 0; i < 15; i++) { const a = a0 + (i % 2 ? -1 : 1) * (i >> 1) * .30 + rr(-.1, .1), q = r * rr(.85, 1.15); prueba(x0 + S(a) * q, z0 + C(a) * q, r, (i >> 1) * .16); } }
    if (!Q.length) for (let i = 0; i < 16; i++) { const a = rr(-PI, PI), q = rr(1.4, 3); prueba(x0 + S(a) * q, z0 + C(a) * q, 2, 0); } const b = this.corto(Q); if (b) this.va(b[1], b[2], 'acomp', { T: T_ }); else { this.des = null; this.tRe = rr(.3, .6); }
  }
  // de los tres mejores, el que no la hace dar toda una vuelta
  corto(Q) { if (!Q.length) return null; const R = this.J.enem.ruta, p = this.A.cu.pos; Q.sort((a, b) => a[0] - b[0]); let b = null, m = 1e8; for (let i = 0; i < Math.min(3, Q.length); i++) { const q = Q[i]; if (q[0] >= m) break; let s = q[0]; if (!this.alto && !R.recta(p.x, p.z, q[1], q[2])) { const L = R.buscar(p.x, p.z, q[1], q[2]); if (!L) continue; let l = 0; for (let k = 1; k < L.length; k++) l += Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]); s += Math.max(0, l - Math.hypot(q[1] - p.x, q[2] - p.z)) * .7; } if (s < m) { m = s; b = q; } } return b || Q[0]; }
  // con gente que no sabe que están: de tapado en tapado, siempre cerca tuyo
  tapada() {
    const J = this.J, A = this.A, j = J.jug, p = A.cu.pos, K = J.enem.esc.cob; if (!A.vig || !K) return false; const E = J.enem.L.filter((e) => e.on && e.humano && !e.despierto).sort((a, b) => a.pos.distanceTo(j.pos) - b.pos.distanceTo(j.pos)).slice(0, 3), x0 = j.pos.x + this.vx * .8, z0 = j.pos.z + this.vz * .8; let b = null, m = 1e8;
    for (const q of K.L) { const s = this.nota(q.x, q.z, x0, z0, 2, 4.2); if (s >= m) continue; let n = 0; for (const e of E) if (!K.tapa(q, e.pos)) n++; if (s + n * 1.6 < m) { m = s + n * 1.6; b = q; } } if (!b || m > 6) return false; this.va(b.x, b.z, 'acomp', { T: 1.2 }); return true;
  }
  // está en el medio: justo donde mirás, o te le venís encima
  estorba(dt, j) {
    const A = this.A, p = A.cu.pos, x = p.x - j.pos.x, z = p.z - j.pos.z, d = this.D || 1; if (d < 2.2 && j.ve > 1 && (j.vel.x * x + j.vel.z * z) / (d * j.ve) > .80) { this.tEs = 0; return true; } const t = this.D < 7 && (!this.act || j.apu) && A.tapaMira(j), mu = this.J.mue.abierto && d < 1.4; this.tEs = t || d < 1.5 && !this.act || mu ? this.tEs + dt : 0; if (this.tEs > (j.apu ? .15 : 1.2)) { this.tEs = 0; return true; } return false;
  }
  corrida() {
    const j = this.J.jug, p = this.A.cu.pos, t = this.J.reloj, r = clamp(this.D + .9, 2.5, 4); /* la segunda vez seguida se va del lugar: no era ahí */ this.nA = t - this.uA < 9 ? this.nA + 1 : 0; this.uA = t; if (this.nA > 0) { let b = null, m = 1e8; for (let i = 0; i < 18; i++) { const a = rr(-PI, PI), q = rr(3.2, 4.8), x = j.pos.x + S(a) * q, z = j.pos.z + C(a) * q, s = this.nota(x, z, j.pos.x, j.pos.z, 4, CERCA); if (s < m) { m = s; b = [x, z]; } } if (b) { this.va(b[0], b[1], 'aparte', { v: 2.4 }); return true; } } let b = null, m = 1e8; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI + rr(-.15, .15), q = i % 2 ? 1.3 : 2.1, x = p.x + S(a) * q, z = p.z + C(a) * q; let s = this.nota(x, z, j.pos.x, j.pos.z, r, CERCA); /* fuera de por donde venís */ if (j.ve > 1) { const ux = j.vel.x / j.ve, uz = j.vel.z / j.ve, k = (x - j.pos.x) * ux + (z - j.pos.z) * uz, e = Math.abs((x - j.pos.x) * uz - (z - j.pos.z) * ux); if (k > 0 && e < 1.2) s += (1.2 - e) * 5; } if (s < m) { m = s; b = [x, z]; } } if (!b) return false; this.va(b[0], b[1], 'aparte', { v: 2.7 }); return true;
  }
  // ---------- cosas para mirar ----------
  cosas() { if (this.L) return this.L; return this.L = conTapados(lugares(this.J), this.J.enem.esc.cob); }
  // si vos estás dando vueltas, ella también revisa. Si te quedaste, busca dónde apoyarse o sentarse y se queda ahí
  aburre() {
    const J = this.J, A = this.A, j = J.jug, g = GENIO[A.cu.per.id], t = J.reloj; this.tAb = rr(6, 13) / g.inq; if (A.charla.cola) { this.tAb = 3; return; } const pa = this.tQ > 6; if (this.alto || pa && this.nE >= 2) return; if (pa) this.nE++; const us = USA[A.cu.per.id];
    let b = null, m = 6; for (const q of this.cosas()) { if (t - q.tv < (q.tipo ? 25 : 45) || q.tipo && !us.includes(q.tipo)) continue; const d = Math.hypot(q.x - A.pos.x, q.z - A.pos.z); if (d > 8.5 || !q.tipo && d < 1.2 || Math.hypot(q.x - j.pos.x, q.z - j.pos.z) > LEJOS) continue; const s = this.nota(q.x + q.nx * .2, q.z + q.nz * .2, j.pos.x, j.pos.z, 3.6, LEJOS - .5, .36) + (q.tipo ? pa ? -2.6 : 2.2 : pa ? 1 : 0) + (q.tipo === 'banco' ? -.8 : 0); if (s < m) { m = s; b = q; } } if (!b) return; b.tv = t; const l = b.tipo === 'banco' ? .10 : .06; this.va(b.x + b.nx * l, b.z + b.nz * l, 'cosa', { cosa: b, v: rr(1.55, 2.1) });
  }
  empieza(q) {
    this.oj = null; const g = GENIO[this.A.cu.per.id]; if (!q.tipo) { this.act = { q, t: 0, dur: rr(3.5, 7.5), baja: q.alto < 1.25 && Math.random() < .35, yaw: q.yaw }; if (Math.random() < .4) this.A.charla.decir('cosa', 0); return; } if (Math.random() < .35 && !this.A.quieta) this.A.charla.decir('descanso', 0); const T_ = TIPOS[q.tipo], j = this.J.jug, p = this.A.cu.pos, a = this.act = { q, t: 0, tipo: q.tipo, dur: rr(T_.dura[0], T_.dura[1]) / g.inq, yaw: q.yaw, o: { t: rr(0, 9), s: 1, alto: q.alto / this.A.cu.per.esc, cruza: this.A.cu.per.id !== 'eira' && Math.random() < .5 } };
    /* de costado contra la pared: mirando para donde estás vos */ if (q.tipo === 'pared') { const h = Math.atan2(j.pos.x - p.x, j.pos.z - p.z), y1 = q.yaw + PI / 2, y2 = q.yaw - PI / 2; a.yaw = Math.abs(angDiff(h, y1)) < Math.abs(angDiff(h, y2)) ? y1 : y2; a.o.s = -q.nx * C(a.yaw) + q.nz * S(a.yaw) > 0 ? 1 : -1; }
  }
  // acomodarse: suelta el arma, gira, da el último paso y recién ahí se apoya
  descansa(dt) {
    const a = this.act, cu = this.A.cu; this.quiere = false; if (!a || !a.tipo) return; if (cu.A.clase !== 'manos') { if (!cu.mud) guardar(cu); return; } const d = angDiff(a.yaw, cu.yaw), x = a.q.x - cu.pos.x, z = a.q.z - cu.pos.z, l = Math.hypot(x, z); if (l > .65) { this.termina(); return; } if (cu.descansa < .5) { cu.yaw += clamp(d * 5, -3.4, 3.4) * dt; if (l > .015) { const k = Math.min(l, .8 * dt) / l; cu.pos.x += x * k; cu.pos.z += z * k; } } this.quiere = Math.abs(d) < .30 && l < .10; }
  // la pose se mezcla sola: entra despacio y sale rápido. La llama el cuerpo cuando arma el cuadro (actor.js, sobre)
  posa(P, dt) {
    const A = this.A, cu = A.cu, si = this.quiere && A.est === 'sigue' && !cu.suj && !cu.golpe && !cu.esq && !cu.trepa, a = this.act; if (si) this.o = a.o, this.ti = a.tipo; this.w = clamp((this.w || 0) + dt / (si ? .85 : A.est === 'sigue' ? -.55 : -.22), 0, 1); cu.descansa = this.w; if (this.w <= 0 || !this.o) return; this.o.t += dt; POSE[this.ti](P, smooth(0, 1, this.w), this.o, cu.an);
  }
  // ---------- la mirada ----------
  // caminando mira por dónde va, y cada tanto a vos o a un costado
  mira(dt, y) {
    const A = this.A, cu = A.cu, p = cu.pos, j = this.J.jug; if ((this.tOj -= dt) <= 0) { if (this.oj) { this.oj = null; this.tOj = rr(2.5, 6.5); } else { const a = Math.atan2(j.pos.x - p.x, j.pos.z - p.z), k = Math.random(); this.oj = k < .45 && Math.abs(angDiff(a, y)) < 1.9 ? { vos: true } : { y: rr(-.9, .9), rel: true }; this.tOj = rr(.8, 1.7); } }
    const o = this.oj; cu.mirarA(!o ? y : o.vos ? Math.atan2(j.pos.x - p.x, j.pos.z - p.z) : o.rel ? y + o.y : y, 0, o ? 4 : 5.5, dt);
  }
  // parada mira lo suyo: lo que tiene adelante, lejos, a vos de vez en cuando. Nunca para donde mirás vos porque sí
  ojos(dt) {
    const J = this.J, A = this.A, cu = A.cu, p = cu.pos, j = J.jug, e = A.cal || A.vig, a = this.act; let y, x = 0; if ((this.tOj -= dt) <= 0 || !this.oj || this.oj.rel) { this.tOj = rr(1.8, 5.5); const k = Math.random(), h = Math.atan2(j.pos.x - p.x, j.pos.z - p.z); this.oj = e && k < .75 ? { e } : j.apu && k < .6 ? { y: J.cam.yaw + rr(-.2, .2) } : a && a.tipo ? k < .45 ? { vos: true } : { y: a.yaw + rr(-1.1, 1.1), x: rr(-.10, .16) } : a && k < .7 ? { y: a.q.yaw + rr(-.25, .25), x: lerp(-.55, .05, sat((a.q.alto - .7) / 1.1)) } : k < (this.D < 3 ? .42 : .30) ? { vos: true, y: h } : { y: this.lejos(), x: rr(-.06, .16) }; }
    const o = this.oj; if (o.e && o.e.on) y = Math.atan2(o.e.pos.x - p.x, o.e.pos.z - p.z); else if (o.vos) y = Math.atan2(j.pos.x - p.x, j.pos.z - p.z); else { y = o.y ?? cu.yaw; x = o.x || 0; } if (a && a.t < 1.1) y = a.yaw; if (a && a.tipo) y = a.yaw + clamp(angDiff(y, a.yaw), -1.25, 1.25); cu.mirarA(y, x, a && a.t < 1 ? 5 : 3, dt);
    // el cuerpo acompaña solo si le queda muy al costado, y no enseguida
    if (a && a.tipo) { this.gi = false; return; }
    const d = angDiff(y, cu.yaw), ab = Math.abs(d); this.tGi = ab > (a ? .5 : 1.05) ? this.tGi + dt : 0; if (this.tGi > (a ? .05 : .45)) this.gi = true; if (ab < .22) this.gi = false; if (this.gi) cu.yaw += clamp(d * 3.6, -2.4, 2.4) * dt;
  }
  // para dónde hay vista: de unas cuantas direcciones, la que llega más lejos
  lejos() { const p = this.A.pos, F = this.J.mundo.fis, r = {}; let b = this.A.cu.yaw, m = 0; for (let i = 0; i < 4; i++) { const a = this.A.cu.yaw + rr(-2.2, 2.2); F.rayo(_a.set(p.x, p.y + 1.5, p.z), _p.set(S(a), 0, C(a)), 16, .05, false, r); const l = (r.hit ? r.t : 16) * rr(.6, 1.2); if (l > m) { m = l; b = a; } } return b; }
}
