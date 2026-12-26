// Un enemigo humano. El cuerpo es un Actor (actor.js); qué hace peleando está en tacticas.js; lo que sabe el grupo, en escuadra.js.
// Acá está la persona: qué ve y qué oye, cómo pasa de no saber nada a buscarte, cómo recibe los golpes y cómo se muere
//   calma    ronda o está parado haciendo guardia. 'sos' (0-1) es cuánto sospecha: sube con lo que ve y con lo que oye
//   duda     algo le llamó la atención: mira, y si le insiste va a ver
//   alarma   te vio: grita. Hasta que termina de gritar el resto no sabe nada (si lo callás antes, no se enteran)
//   pelea    lo que haga su clase (tacticas.js)
//   busca    te perdieron: el grupo se reparte los lugares donde podrías estar
//   herido   se va a donde no lo veas y se venda. Una sola vez
//   vencido  le rompiste la guardia o el equilibrio: queda una rodilla en el piso y se lo puede rematar de frente
//   victima · tirado · ardiendo · rendido   no manda sobre su cuerpo
import * as T from 'three';
import { Enemigo, V } from './enemigo.js';
import { Actor } from './actor.js';
import { B } from './esqueleto.js';
import { ARMAS } from './armas.js';
import { descartar } from './modelos.js';
import { CLASES } from './clases.js';
import { vestuario } from './vestuario.js';
import { alcanceDesvio, recibe } from './desvio.js';
import { vibra } from './tacto.js';
import { maxPasto } from './terreno.js';
import { TACTICA, tranquilo, defender, agarra } from './tacticas.js';
import { avisa } from './golpe.js';
import { potencia } from './golpeado.js';
import { LEVANTA, derribar, sujetar } from './sujeto.js';
import { LIVIANO, PESADO, Postura, rompe } from './postura.js';
import { poseVictima as poseEscena } from './remates.js';
import { trasRemate } from './enelpiso.js';
import { aturdido, contra, huye, infectado, miedo, nervios, preso, reparte, termina, zafan } from './bandos.js';
import { angDiff, clamp, damp, lerp, sat, smooth } from './util.js';
const _a = V(), _b = V(), _d = V(), CERO = V(), _r = {}, rr = (a, b) => a + Math.random() * (b - a);
// ---------- el jugador, visto como blanco ----------
class Presa {
  constructor(J, de) { this.J = J; this.de = de; this.nombre = 'vos'; this.inf = []; this.alto = 1.35; }
  get on() { const j = this.J.jug; return !j.muerto && !j.cine && this.J.estado === 'juego'; }
  get pos() { return this.J.jug.pos; } get vel() { return this.J.jug.vel; } get per() { return this.J.jug.per; } get est() { return ''; }
  // mientras el jugador está en pleno desvío, su arma alcanza más que el cuerpo
  cajas() { const L = this.J.cajas.L, ex = alcanceDesvio(this.J.jug, this.de); if (!ex) return L; while (this.inf.length < L.length) this.inf.push({}); this.inf.length = L.length; L.forEach((c, i) => Object.assign(this.inf[i], c, { r: c.r + ex })); return this.inf; }
  golpear(g) {
    const J = this.J, H = this.de, C = H.cl, j = J.jug, cab = g.z === 'cabeza', ba = g.tipo === 'bala', fl = g.tipo === 'flecha'; let d = g.d;
    if (ba) d = clamp(d / (cab ? 2.2 : 1) * (C.tiro || .5) * (cab ? 1.3 : 1), 4, 62); else if (fl) d = clamp(d / (cab ? 2.2 : 1) * (C.tiro || .5) * (cab ? 1.3 : 1), 8, 46); else if (g.tipo === 'golpe') d = Math.min(52, (5.5 + .31 * d / (cab ? 1.5 : 1)) * C.fuerza * (cab ? 1.12 : 1));
    const v = j.vida, r = j.herir({ d: Math.round(d), dir: g.dir, f: clamp(g.f * (ba ? .7 : .85), 1, 8), p: g.p || j.pos, z: g.z, de: H, nopara: ba, pesa: g.pesa, tor: g.tor, tumba: g.tipo === 'golpe' && g.pesa && d >= 38 }); if (r) { J.ui.rumbo(H.pos, .4 + d / 60); H.leDio = J.reloj; } H.toco = r ? 1 : v > j.vida ? .5 : 0; H.tPego = J.reloj; if (!r && !ba) H.fallo = J.reloj;
  }
  clavar(m, c) { c.h.attach(m); setTimeout(() => { if (m.parent === c.h) { m.parent.remove(m); m.visible = false; } }, 5000); }
  // le desviaron el golpe al jugador
  desviado(k, p, h) { const J = this.J, j = J.jug, g = j.golpe; void h; void k; J.freno(.075); J.cam.golpe(.34); J.cam.empuje(_d.set(Math.sin(j.yaw), 0, Math.cos(j.yaw)).negate(), 1.8, .03, 2.4); vibra(J, 42); if (g) { g.corte = g.corte ?? Math.max(.1, j.corte - .02); g.tc = g.t; } j.lento = Math.max(j.lento, .75); j.rea.pega({ p: .55, lx: .4, ly: .1, lz: -.9, wx: -Math.sin(j.yaw), wz: -Math.cos(j.yaw), z: 'pecho', tor: .8, firme: true }); j.combo = 0; j.buf.golpe = 0; J.hit.log(this.de.nombre, 'te desvió', 0); this.de.ventaja = .55; }
}
export class Humano extends Enemigo {
  // m: cuál de los cuatro cuerpos es (vestuario.js). Ese no cambia; la clase, la ropa y lo que lleva en la cabeza, sí
  constructor(J, tipo, D, n, m = 'chaleco') {
    const cu = new Actor(J, m); super(J, tipo, D, { per: cu.per, nacer() {} }); this.cu = cu; this.m = m; this.look = null; cu.dueno = this; this.pos = cu.pos; this.vel = cu.vel; this.humano = true; this.presa = new Presa(J, this); cu.J.blancos.push(this.presa); cu.trasTiro = (p) => this.silba(p); cu.trasPared = (g, v) => this.estampa(g, v); this.pro = V(); this.ptA = V(); this.postura = new Postura(); this.sinSombra = false; this.esc0 = this.per.esc; this.mat = 'carne';
  }
  get yaw() { return this.cu ? this.cu.yaw : this._y || 0; } set yaw(v) { if (this.cu) this.cu.yaw = v; else this._y = v; }
  poner() { this.per.root.position.copy(this.pos); }
  amaga(j) { avisa(this.cu, j); }
  // ---------- nacer ----------
  nacer(x, z, yaw, o) {
    const J = this.J, C = this.cl = CLASES[this.tipo], cu = this.cu, H = this.per.H; for (const h of H) h.quaternion.identity(); H[0].position.set(0, .95, 0); descartar(cu.objArma); cu.objArma = null; descartar(this.suelta); this.suelta = null; super.nacer(x, z, yaw, o);
    this.per.esc = this.esc0 * (C.talla || 1) * rr(.985, 1.015); this.per.root.scale.setScalar(this.per.esc); for (const c of this.L) c.r = c.r0 * this.per.esc; Object.assign(cu, { golpe: null, esq: null, trepa: null, toma: null, tira: null, suj: null, rem: null, mud: null, pend: null, agachado: false, apunta: false, apAuto: 0, vy: 0, suelo: true, muerto: 0, colgada: false, cubre: false, rota: 0, agu: 100, spam: 0, recarga: 0, lento: 0, pelea: 0, cojea: 0, combo: 0, buf: {}, tenso: false }); cu.agacha.set(0); cu.wCu.set(0); cu.wAp.set(0); cu.wPe.set(0); cu.rea.limpia(); cu.emp.x = cu.emp.z = cu.emp.vx = cu.emp.vz = 0; cu.an.pie.ok = false; cu.an.elige = true; cu.an.fw.p = cu.an.fw.t = cu.an.fw.R = cu.an.fw.L = 0; cu.cam.yaw = yaw; cu.cam.pitch = 0;
    const E = C.armas[o.arma ?? (Math.random() * C.armas.length) | 0]; const lk = this.look = this.look || vestuario(this.tipo, () => true, { m: this.m }); cu.vestir(lk); cu.armar(E, C.ran); this.nombre = D_(this.tipo); this.ella = lk.mujer; this.apodo = J.enem.esc.bautizar(this.ella); this.voz = (this.ella ? 1 + (C.voz - 1) * .4 : C.voz) * rr(.96, 1.05);
    this.vida = this.vidaM = C.vida; this.sos = 0; this.casa = this.pos.clone(); this.casaY = yaw; this.ronda = o.ronda || null; this.despierto = false; this.tDesp = 0; this.tSu = -9; this.pue = null; this.fue = false; this.tSal = 0; this.salta = false; this.tOr = null; this.bravo = false; this.yaR = this.traidor = false; this.guardada = null; this.postura.cero(C.equi); this.rm = null; this.raiz = false; this.tem = 0; this.nSeg = 0; this.tSeg = 9; this.tEsp = this.tEng = 0; this.trab = 0; this.pierna = this.brazo = 0; this.vendo = false; this.oyo = null; this.vio = 0; this.cob = null; this.pedido = null; this.ventaja = 0; this.rep = 0; this.repK = ''; this.rm = null; this.toco = 0; this.tPego = this.leDio = this.fallo = -9; this.tac = {}; this.quieto = !!o.fijo; this.rin = false; this.partido = false; this.tNo = 0; this.guion = null; this.ob = this.infE = this.dec = this.olv = null; this.tMi = Math.random() * .3; this.tInf = 0; this.yaS2 = false; this.veJ = false; this.dJ = 99; this.pon('calma'); this.tac = { t: 0 }; if (o.alerta) J.enem.esc.enterar(J.jug.pos, this);
    cu.fase0 = Math.random() * 9; cu.estilo = C.modo === 'jefe' ? 0 : (Math.random() * 3) | 0; cu.rap = cu.ritmo = 1; cu.limpia(); cu.rumbea(); cu.paso(1 / 60); void H;
  }
  sacar() { super.sacar(); this.look = null; this.cu.rem = null; this.J.enem.esc.fuera(this); descartar(this.suelta); this.suelta = null; }
  pon(e) { this.cu.rap = this.cu.ritmo = 1; if (this.est === 'pelea' && e !== 'pelea' && this.J.enem.esc) this.J.enem.esc.suelta(this); super.pon(e); this.tac = { t: 0 }; if (e !== 'contra' && this.ob && !(e === 'agarra' && this.ob.npc)) { this.ob = null; if (this.infE && this.infE.aliada) this.infE = null; } }
  get hostil() { return this.on && this.despierto && this.est !== 'rendido'; }
  get arma() { return this.cu.A; }
  // a quién le está peleando: a vos, o a un infectado (bandos.js)
  get blanco() { return this.ob ? this.ob.e || this.ob.dueno : this.presa; }
  // ---------- probar desde el menú ----------
  pedir(n) { if (!this.on) return; const S = this.J.enem.esc; this.quieto = this.fijo = false; if (n === 'alerta') { for (const h of S.L) { h.quieto = h.fijo = false; } S.enterar(this.J.jug.pos, this); } else if (n === 'calma') S.calmar(); else { if (!this.despierto) S.enterar(this.J.jug.pos, this); this.pedido = n; } }
  calmar() { this.J.enem.esc.calmar(); }
  // la bala que no te dio: si pasó cerca, se la oye, y se marca de dónde vino
  silba(p) { const J = this.J, j = J.jug, c = this.cu.cam.dir, x = j.pos.x - p.x, y = j.pos.y + 1.3 - p.y, z = j.pos.z - p.z, k = x * c.x + y * c.y + z * c.z, e = Math.hypot(x - c.x * k, y - c.y * k, z - c.z * k); this.J.ui.rumbo(this.pos, .45, true); if (k < 1 || e > 1.5 || this.cu.A.flecha) return; setTimeout(() => { if (this.J.reloj - this.leDio > .15) { J.son.sonar('silba', .9 * (1 - e * .4), 1, _a.set(p.x + c.x * k, p.y + c.y * k, p.z + c.z * k).clone(), .1); J.cam.golpe(.07); } }, 30); }
  // ---------- sentidos ----------
  sentir(dt) {
    const J = this.J, j = J.jug, cu = this.cu; this.tS = (this.tS ?? Math.random() * .12) - dt; if (this.tS > 0) return; const h = .12 - this.tS; this.tS = .12; const dx = j.pos.x - this.pos.x, dz = j.pos.z - this.pos.z, d = Math.hypot(dx, dz); this.d = d;
    if (j.muerto || J.enem.fantasma || this.cu.suj) { this.ve = false; this.vio += h; this.sos = Math.max(0, this.sos - h * .3); return; }
    const a = Math.abs(angDiff(Math.atan2(dx, dz), cu.cam.yaw)), al = this.despierto, ab = al ? 1.75 : 1.12, ag = j.agacha.x > .5, pa = ag ? maxPasto(j.pos.x - .3, j.pos.z - .3, j.pos.x + .3, j.pos.z + .3) : 0, al2 = this.cl.ve * (al ? 1.35 : .80) * (ag ? .62 : 1) * (pa > .45 && d > 3 ? al ? .45 : .26 : 1); let v = d < al2 && (a < ab || d < 1.3 || al && d < 3), y1 = j.pos.y + j.alto * (ag ? .82 : .85);
    if (v) { const y0 = this.pos.y + 1.52 - cu.agacha.x * .4, l = Math.hypot(dx, y1 - y0, dz); v = !J.mundo.fis.rayo(_a.set(this.pos.x, y0, this.pos.z), _b.set(dx / l, (y1 - y0) / l, dz / l), l - .3, 0, false, _r).hit; if (!v && !ag) { const y2 = j.pos.y + .95, l2 = Math.hypot(dx, y2 - y0, dz); v = !J.mundo.fis.rayo(_a, _b.set(dx / l2, (y2 - y0) / l2, dz / l2), l2 - .3, 0, false, _r).hit; } }
    // reconocerte lleva un momento: de cerca y de frente es casi enseguida; lejos, agachado y de reojo, unos segundos
    if (v && !al) { const k = lerp(3.6, .30, Math.pow(smooth(2, this.cl.ve * .8, d), .75)) * lerp(1, .38, smooth(.45, 1.1, a)) * (ag ? .62 : 1) * (j.ve > 3 ? 1.6 : j.ve < .3 ? .7 : 1); this.sos = Math.min(1, this.sos + h * k); this.pro.copy(j.pos); } else if (!al) this.sos = Math.max(this.est === 'duda' ? .3 : 0, this.sos - h * .16);
    this.ve = v && (al || this.sos >= 1); if (v) { this.vio = 0; this.ult.copy(j.pos); if (al) J.enem.esc.visto(this); } else this.vio += h; this.tv = this.vio;
  }
  // un ruido del mundo. r: hasta dónde llega
  oir(p, r) {
    if (!this.on || this.quieto || this.cu.suj && this.est !== 'herido') return; const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); if (d > r) return; const k = 1 - d / r, S = this.J.enem.esc; if (this.J.enem.fantasma) return;
    if (this.despierto) { if (!this.ve && S.tv > .8 && r > 3) S.pista(p, r >= 25 ? .5 : 1.2 + d * .08); return; } const er = d * (r >= 25 ? .22 : .10); this.pro.set(p.x + rr(-er, er), p.y, p.z + rr(-er, er)); this.sos = Math.min(.96, this.sos + (r >= 25 ? .9 : r >= 12 ? .30 + .55 * k : k * (r >= 7 ? .75 : r > 3 ? .42 : .10))); this.oyo = { t: 0, r }; if (r >= 25) S.pista(p, 2.5, true);
  }
  // encontró un cuerpo
  cuerpo(e) { const S = this.J.enem.esc; if (e.hallado) return; e.hallado = true; S.decir(this, 'cuerpo', 3, { x: e.apodo }); this.sos = Math.max(this.sos, .8); S.pista(e.pos, 5, true); }
  // ---------- recibir ----------
  // va a frenar este golpe: el arma no entra en la carne
  para(g, de = this.J.jug) { const cu = this.cu; return cu.cubre && !cu.suj && Math.abs(angDiff(Math.atan2(de.pos.x - this.pos.x, de.pos.z - this.pos.z), cu.yaw)) < 1.9 && !(g && g.vuela && cu.vent <= 0); }
  golpear(g) {
    if (!this.on) return; const J = this.J, cu = this.cu, S = J.enem.esc, j = J.jug, /* quién le pegó: vos o la compañera */ au = !g.inf && g.de && g.de.npc ? g.de : j, dir = g.dir, fu = g.tipo === 'fuego', go = g.tipo === 'golpe', C = this.cl; if (this.quieto && !this.despierto) { this.quieto = false; }
    if (this.est === 'victima') return; if (this.est === 'agarra' && this.tiene && !this.tiene.libre && zafan(this, g, 50)) this.tiene.libre = true; if (this.est === 'remata') { /* lo frenaron justo antes de rematarte */ cu.rem = null; this.ulRem = null; cu.an.cambio(.12); this.pon('pelea'); this.postura.roza(PESADO); g = { ...g, d: g.d * 1.35 }; } const sor = !this.despierto && this.sos < .9 && !g.inf;
    // ---- se cubre o desvía
    if (go && !g.inf && this.para(g.G, au)) { const r = recibe(cu, { d: g.d / (au.debil || 1) * (g.pesa ? .95 : .38), dir, f: g.f, p: g.p, de: au.npc ? au.dueno : this.presa }); if (r === false) { this.rep = 0; this.nSeg = 0; S.aviso(this, 'desvia'); return; } if (r !== null) { J.freno(.045); J.cam.golpe(.16); this.vida -= Math.min(r, 12); this.tac.cubre = Math.max(this.tac.cubre || 0, .5); if (this.vida <= 0) { this.morir(g); return; } this.postura.roza(LIVIANO * 1.6); if (cu.rota > 0) { this.vencer(ABIERTO, dir); rompe(J, this, g.p || this.pos, au.npc && au); return; } this.nSeg = Math.max(0, this.nSeg - 1); return; } }
    const c = Math.cos(cu.yaw), s = Math.sin(cu.yaw), lx = dir.x * c - dir.z * s, lz = dir.x * s + dir.z * c, cab = g.z === 'cabeza', pi = g.z === 'pierna' || g.z === 'pie', br = g.z === 'brazo'; let d = g.d; if (cab && C.casco && !this.partido) { d *= C.casco; J.fx.chispas(g.p, dir, .3); J.son.sonar('sarten', .5, 1.5, g.p, .2); } if (sor) d *= cab ? 2.2 : 1.7; if (this.est === 'vencido') d *= 1.35;
    if (g.p) { J.fx.sangre(g.p, dir, Math.round((g.n || 8) * .9)); this.manchar(d); } if (fu) { this.arde = 3.2; this.quemo = 1; } else { if (cu.suj) cu.sacude(lx, lz, Math.min(g.f, 7) * (go ? 1.15 : .75), g.z, clamp(g.tor || 0, -1.2, 1.2)); if (go) this.trab = Math.max(this.trab, g.tr || 0); }
    /* un tiro (o una flecha) en la cabeza alcanza. Al bruto y al jefe el primero les vuela el casco y los deja sentidos; el segundo los mata */ if (cab && (g.tipo === 'bala' || g.tipo === 'flecha') && !g.inf && !au.npc && !(g.perdigon > 0 && g.perdigon < .2)) { if (!(this.tipo === 'bruto' || C.modo === 'jefe') || this.partido) d = Math.max(d, this.vida + 1); else { this.partido = true; J.enem.vol.saca(this, dir); d = Math.min(d, Math.max(1, this.vida - 5)); J.fx.chispas(g.p, dir, .8); J.son.sonar('sarten', 1.1, .8, g.p, .25); this.vida -= d; this.sos = 1; if (!this.despierto) S.enterar(au.pos, this, true); if (!cu.suj) { this.vencer(1.1, dir, true); return; } d = 0; } }
    if (this.est === 'rendido') { if (S.siempre) return; d *= 2; } this.vida -= d; this.ultG = J.reloj; this.tSeg = 0; if (go && !g.pesa && !g.sig) this.nSeg++; if (this.vida <= 0) { this.morir(g); return; }
    // ---- se entera
    if (!fu && !g.inf) { if (!this.despierto) { this.sos = 1; S.enterar(au.pos, this, true); } else S.pista(au.pos, .4); if (au.npc) this.tEl = Math.min(this.tEl ?? 0, .1); else if (this.ob && this.ob.npc && this.est === 'contra' && Math.random() < .55) termina(this, 'pelea'); /* le pegaste vos: se da vuelta */ if (this.rin) { this.rin = false; cu.soltar(); this.pon('pelea'); } }
    if (this.est === 'herido' && cu.suj && !fu) { cu.soltar(); this.pon('pelea'); } if (cu.suj) return;
    // ---- qué le hace
    if (pi) { cu.cojea = Math.max(cu.cojea, 5); this.pierna += d; if (this.pierna > 70 + C.temple * 22 && this.tem <= 0 && !C.casco) { this.pierna = 0; this.vencer(1.5, dir, true); return; } } if (br && g.cap && (g.cap.i === B.armR || g.cap.i === B.foreR)) { this.brazo += d; if (this.brazo > 62 + C.temple * 14 && cu.objArma && !C.casco) { this.desarmar(dir); return; } }
    const p = g.pesa || g.barre || (g.perdigon || 0) > .5 || g.tipo === 'explosion' || d >= (go ? 115 : 78) || (g.G && g.G.vuela), k = (p ? 2.2 : d >= 34 ? 1 : .55) * (g.tipo === 'bala' && !g.pesa ? .8 : 1), G = cu.golpe && cu.golpe.G;
    // la postura: lo que le entra también lo cansa. Un golpe pesado en el momento justo se la termina de romper
    if (go) { if (p && this.postura.k > .60 && this.postura.sube(PESADO)) { this.vencer(ABIERTO, dir, true); rompe(J, this, g.p || this.pos, g.inf ? g.de || true : au.npc && au); return; } this.postura.roza(p ? PESADO : LIVIANO); }
    // hacia dónde se va: para donde iba el arma y para atrás de quien le pegó
    const pot = potencia(d, g.f, true) * (C.temple >= 3 ? .80 : 1) * (p ? 1.15 : 1) * (g.tipo === 'bala' && !p ? .72 : 1), de = g.inf && g.de ? g.de : au, ax = this.pos.x - de.pos.x, az = this.pos.z - de.pos.z, al = Math.hypot(ax, az) || 1, wx = go ? dir.x * .6 + ax / al * .7 : dir.x, wz = go ? dir.z * .6 + az / al * .7 : dir.z, acusa = (firme) => cu.rea.pega({ p: firme ? pot * .8 : pot, lx, ly: dir.y, lz, wx, wz, z: g.z, tor: clamp(g.tor || 0, -1.2, 1.2), firme, lejos: p ? 1.30 : eng ? .5 : 1.05, giro: p ? 1.25 : .5 });
    const eng = go && g.sig > 0 && C.temple < 3; /* lo enganchó un combo: hasta el último golpe ni se cae ni se escapa */
    if (!eng && (g.tipo === 'explosion' && g.d > 60 || (g.perdigon || 0) > .72 || g.f > 7.2 && g.pesa && C.temple < 3 || go && g.pesa && cab && pot > 1.15 && C.temple < 3 && this.tem <= 0 || go && g.barre && C.temple < 3 && (this.tem <= 0 || g.alza) && this.est !== 'vencido')) { cu.golpe = null; derribar(cu, _d.set(dir.x, 0, dir.z).normalize().clone(), clamp(g.f * .5, 2.6, 5) * (g.alza ? .7 : 1), .55, g.alza || 0); this.pon('tirado'); S.suelta(this); this.quejido(1.1); return; }
    if (eng || k > C.temple * (this.tem > 0 ? 2.2 : 1) * (G && G.firme ? 1.6 : 1) * .5 || !G && k >= .5 && this.tem <= 0) {
      // trastabilla: pierde lo que estaba haciendo y se va para atrás
      if (cu.golpe) { cu.golpe = null; cu.an.cambio(.10); } cu.cubre = false; cu.vent = 0; const ct = acusa(false); cu.lento = Math.max(cu.lento, p ? .8 : .4); this.tNo = Math.max(ct + .05, p ? .60 : .26); if (eng) { this.tEng = g.sig + .16; this.tNo = Math.max(this.tNo, this.tEng); this.escapa = false; } if (p) { this.tem = 2.6; S.suelta(this); } this.quejido(p ? 1.1 : .8);
    } else { acusa(true); cu.vel.x += dir.x * g.f * .2; cu.vel.z += dir.z * g.f * .2; if (Math.random() < .5) this.quejido(.7); }
    // no se deja encadenar para siempre: al tercer golpe seguido se cubre o se va
    if (go && !g.sig && this.nSeg >= (C.temple >= 3 ? 2 : 3)) { this.nSeg = 0; this.tem = Math.max(this.tem, 1.5); if (C.temple >= 3 && Math.random() < .7) { /* los pesados no se corren: aguantan y te devuelven */ this.tNo = 0; this.tac.esp = 0; this.tac.def = null; this.tac.cubre = 0; this.tac.entra = 'camina'; if (!S.mele.includes(this)) S.mele.push(this); S.brillo(this); } else this.escapa = true; }
  }
  // le pega un infectado. h: lo mismo que recibe el jugador. Devuelve si le entró
  recibeInf(h) {
    const cu = this.cu, J = this.J; if (!this.on || this.est === 'victima') return false; if (!h.forz && (cu.invulnerable || cu.suj && cu.suj.tipo !== 'orejas' && this.est !== 'vencido' || this.tInf > J.reloj)) return false;
    if (!h.forz && !h.nopara && cu.cubre) { const r = recibe(cu, { d: h.d, dir: h.dir, f: h.f, p: h.p, de: h.de, rojo: h.rojo }); if (r === false) return false; if (r !== null) { this.tInf = J.reloj + .3; this.vida -= r; if (this.vida <= 0) this.morir({ dir: h.dir, f: h.f, p: h.p, tipo: 'golpe', inf: true }); return false; } }
    this.tInf = J.reloj + .30; this.quieto = false; this.golpear({ d: h.forz ? h.d : h.d * INFEC, z: ['cabeza', 'brazo', 'pierna'].includes(h.z) ? h.z : 'pecho', dir: h.dir, f: h.f, p: h.p, tipo: 'golpe', pesa: h.d >= 44, n: 13, tor: h.tor || 0, de: h.de, inf: true }); return true;
  }
  // un infectado lo agarró de la cabeza o se lo está llevando para arriba
  agarrado() { const S = this.J.enem.esc; this.cu.golpe = null; S.suelta(this); S.cob.dejar(this); this.pon('preso'); this.quejido(1.3); }
  cae(D, v, yace) { const cu = this.cu; if (!this.on || cu.suj && cu.suj.tipo !== 'orejas') return; cu.golpe = null; derribar(cu, D.clone(), v, yace); this.J.enem.esc.suelta(this); this.pon('tirado'); this.quejido(1.1); }
  // el golpe lo tiró contra una pared: le duele de nuevo y tarda más en armarse
  estampa(g, v) { if (!this.on || this.cu.suj) return; this.tNo = Math.max(this.tNo, .72); this.vida -= 6 + v * 4; this.manchar(12); this.quejido(1.1); this.contra = { x: -g.x, z: -g.z_ }; }
  manchar(d) { const u = this.per.mesh.material.ropa.uHe.value; u.x = Math.min(1, u.x + d / this.vidaM * .9); u.y = .22; }
  quejido(g = 1) { if ((this.tQ || 0) > this.J.reloj) return; this.tQ = this.J.reloj + .4; this.J.son.voz(Math.random() < .5 ? 'hombre' : 'hombreB', this.pos, .8 * g, this.voz * (this.ella ? 1.5 : 1)); }
  // le desviaron un golpe
  desviado(k, p, h, por = this.J.jug) {
    const cu = this.cu, J = this.J; void h; J.enem.esc.aviso(this, 'desviado'); if (this.postura.sube(k)) { cu.golpe = null; this.vencer(ABIERTO, _d.set(this.pos.x - por.pos.x, 0, this.pos.z - por.pos.z).normalize(), true); rompe(J, this, p, por.npc && por); return; }
    const g = cu.golpe; if (g) { g.corte = g.corte ?? Math.max(.1, cu.corte - .02); g.tc = g.t; } { const s = Math.random() < .5 ? -1 : 1, x = this.pos.x - por.pos.x, z = this.pos.z - por.pos.z; cu.rea.pega({ p: .50 + .14 * k, lx: .55 * s, ly: .1, lz: -.85, wx: x, wz: z, z: 'pecho', tor: s, lejos: .8, giro: .25 }); } cu.lento = Math.max(cu.lento, .5); if (Math.random() < .5) this.tac.quedan = 0; this.tNo = Math.max(this.tNo, this.tac.quedan ? .12 : .42);
  }
  // le rompieron la guardia: una rodilla en el piso
  vencer(t, dir, suave) { const cu = this.cu; if (cu.suj || !this.on) return; if (this.J.enem.esc.ultimo(this)) { this.J.enem.esc.entregate(this); return; } cu.golpe = null; cu.cubre = false; cu.rota = 0; cu.agu = 100; this.tem = t + 1.5; if (this.cl.casco) t *= .8; cu.vel.x = dir.x * (suave ? 1.6 : 2.6); cu.vel.z = dir.z * (suave ? 1.6 : 2.6); cu.quebrar(t); this.pon('vencido'); this.dura = t; this.J.enem.esc.suelta(this); this.quejido(1); }
  vencido() { return this.on && this.est === 'vencido' && this.te > .10 && this.te < this.dura - .12; }
  // tirado y todavía sin poder pararse
  caido() { const s = this.cu.suj; return this.on && this.est === 'tirado' && !!s && s.tipo === 'piso' && !(s.sale > .06) && s.t < s.yace + LEVANTA * .55; }
  get boca() { const s = this.cu.suj; return s && s.boca || -1; }
  // cuánto le queda abierto: el punto rojo titila cuando se está por ir
  get queda() { return this.est === 'vencido' ? this.dura - this.te : 9; }
  // un remate mata a cualquiera, menos al jefe: a él le saca casi la mitad
  cuantoRemate() { return this.cl.modo === 'jefe' ? Math.round(this.vidaM * .46) : Math.ceil(this.vida) + 1; }
  // le sacó el arma de la mano: se le cae y tiene que arreglarse con otra cosa
  desarmar(dir) { const cu = this.cu, O = cu.objArma, r = cu.ran; this.brazo = 0; if (!O || cu.inv[r] == null) return; const id = cu.arma, m = O.clone(); O.getWorldPosition(m.position); O.getWorldQuaternion(m.quaternion); m.scale.setScalar(this.per.esc); this.J.din.add(m); if (this.suelta) this.suelta.parent && this.suelta.parent.remove(this.suelta); this.suelta = m; m.userData.v = V(dir.x * 1.8 + rr(-.6, .6), 2.4, dir.z * 1.8 + rr(-.6, .6)); m.userData.w = V(rr(-6, 6), rr(-6, 6), rr(-6, 6)); this.armaSuelta = { id, r }; cu.golpe = null; cu.inv[r] = null; cu.equipar('manos', true); cu.ran = 'manos'; const o = ['cuerpo', 'corta0', 'larga0'].find((q) => cu.inv[q]); if (o) cu.elegir(o); this.tNo = .55; if (!this.mudo) this.quejido(1.2); this.J.enem.esc.aviso(this, 'desarmado'); this.J.son.sonar('metal', .4, .9, this.pos, .2); }
  // se rinde: suelta todo
  entrega() { const cu = this.cu, d = _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.mudo = true; this.desarmar(d); this.mudo = false; this.guardada = { ...cu.inv }; for (const k of ['cuerpo', 'corta0', 'corta1', 'larga0', 'larga1']) if (cu.inv[k] && !(k === 'cuerpo' && this.traidor)) cu.inv[k] = null; if (cu.arma !== 'manos') cu.equipar('manos', true); cu.ran = 'manos'; cu.mud = cu.pend = null; cu.esp.clave = ''; }
  // el arma que se cayó rueda hasta quedar quieta
  rodar(dt) { const m = this.suelta, v = m.userData.v; if (!v) return; const w = m.userData.w; v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); _q.setFromEuler(_e.set(w.x * dt, w.y * dt, w.z * dt)); m.quaternion.premultiply(_q); const g = this.J.mundo.fis.piso(m.position.x, m.position.z, m.position.y + .2, .2, .02) + .035; if (m.position.y < g) { m.position.y = g; if (v.y < -1.2) { this.J.son.sonar(ARMAS[this.armaSuelta.id].son === 'metal' || ARMAS[this.armaSuelta.id].fuego ? 'metal' : 'madera', .3, .8, m.position, .15); v.y *= -.3; v.x *= .5; v.z *= .5; w.multiplyScalar(.4); } else { m.userData.v = null; _e.setFromQuaternion(m.quaternion, 'YXZ'); m.quaternion.setFromEuler(_e.set(0, _e.y, Math.PI / 2, 'YXZ')); _e.order = 'XYZ'; } } }
  // ---------- remate ----------
  daEspalda() { return this.on && (this.vencido() || this.tEsp <= 0 && !this.cu.esq && !this.cu.suj && !this.cu.trepa && !(this.cu.golpe && this.despierto)); }
  expone(rm) { const cu = this.cu, S = this.J.enem.esc; S.suelta(this); S.cob.dejar(this); if (rm.R) { this.exponeEscena(rm); return; } this.mudo = !this.despierto; cu.golpe = null; cu.esq = null; if (rm.frente && rm.d * (this.cl.casco ? .8 : 1) >= this.vida) { const m = this.mudo; this.mudo = true; this.desarmar(_b.set(Math.cos(rm.yaw) * .5, 0, -Math.sin(rm.yaw) * .5)); if (cu.arma !== 'manos') { cu.equipar('manos', true); cu.ran = 'manos'; cu.mud = null; } this.mudo = m; } this.rm = rm; cu.victima(rm); this.pon('victima'); this.vel.x = this.vel.z = 0; cu.vel.x = cu.vel.z = 0; }
  // le toca una escena (remates.js): el cuerpo lo maneja ella hasta que lo suelta
  exponeEscena(rm) {
    const cu = this.cu; this.mudo = !this.despierto; cu.golpe = cu.esq = null; if (rm.d >= this.vida && cu.objArma) { const m = this.mudo; this.mudo = true; this.desarmar(_b.set(Math.cos(rm.yaw) * .7, 0, -Math.sin(rm.yaw) * .7)); if (cu.arma !== 'manos') { cu.equipar('manos', true); cu.ran = 'manos'; cu.mud = null; } this.mudo = m; }
    this.rm = rm; this.raiz = true; sujetar(cu, 'victima', { con: true, mez: .14, dura: 1e9, rm, pose: (j, P) => poseEscena(rm, P, j.an, j) }); this.pon('victima'); this.vel.x = this.vel.z = 0;
  }
  remata(q) { this.vida -= q.d; this.manchar(90); if (this.vida <= 0) this.mudo = true; }
  sueltaRemate(q, g) { const cu = this.cu; this.raiz = false; if (this.vida <= 0) { this.rm = null; this.morir(g); return; } const tir = cu.pose.v[1] < -.6, d = _d.set(g.dir.x, 0, g.dir.z); if (d.lengthSq() < .01) d.set(-Math.sin(cu.yaw), 0, -Math.cos(cu.yaw)); d.normalize(); this.rm = null; if (tir) { const b = cu.pose.v[4] > 0 ? 1 : -1; sujetar(cu, 'piso', { con: true, mez: .3, yace: .75, boca: b }); } else derribar(cu, d.clone(), clamp(g.f * .6, 2, 5), .75); this.pon('tirado'); this.tem = 3; this.tEsp = 4; this.despierto = true; this.J.enem.esc.enterar(this.J.jug.pos, this, true); if (this.est !== 'tirado') this.pon('tirado'); }
  seQueja(k) { if (this.vida > 0 || !this.mudo) this.quejido(1.1 * k); }
  apunala(q, p, dir) { const J = this.J; this.vida -= q.d * (this.cl.casco ? .8 : 1); J.fx.sangre(p, dir, 16); J.fx.sangre(p, V(-dir.x, .4, -dir.z), 8); this.manchar(60); if (this.vida <= 0) { this.fatal = q.tipo === 'punta' ? q.sale + .06 : q.tipo === 'golpe' ? q.t + .05 : q.t + .20; if (!this.mudo) this.quejido(1); } else this.quejido(1.2); }
  // ---------- morir ----------
  morir(g) {
    /* en un capítulo el último no se muere: se entrega */ if (this.J.enem.esc.ultimo(this)) { this.vida = 1; this.arde = 0; this.J.enem.esc.entregate(this); return; }
    const J = this.J, cu = this.cu; if (this.muerto) return; this.on = false; this.muerto = .001; J.enem.bajas++; J.enem.esc.murio(this, g); cu.golpe = cu.esq = cu.suj = cu.rem = null; cu.cubre = false; if (cu.objArma) cu.objArma.visible = true; if (cu.colgada) cu.colgada = false; this.per.root.updateMatrixWorld(true); if (cu.objArma) this.per.H[B.handR].attach(cu.objArma); const ex = g.tipo === 'explosion', re = g.tipo === 'remate', f = ex || re ? g.f : Math.min(6, (g.f || 2) * 1.05); this.trapo.empezar(re ? CERO : cu.vel, { dir: g.dir, f, p: g.p, sube: ex ? 2.2 : re ? g.sube || 0 : 0, limpio: re }); if (!this.mudo) J.son.voz('hombreM', this.pos, 1, this.voz * (this.ella ? 1.45 : 1)); if (g.z === 'cabeza' && this.per.puesto && !ex && !re) J.enem.vol.saca(this, g.dir, 1.2); J.son.sonar('caeB', .8, 1, this.pos, .1); J.ruido(this.pos, this.mudo ? 3 : 9);
  }
  // ---------- un paso ----------
  update(dt) {
    const J = this.J, cu = this.cu, S = J.enem.esc; if (this.suelta) this.rodar(dt); if (this.muerto) { const m = this.fin(dt); if (this.usado && m < 1.4 && this.muerto >= 1.4 && this.trapo.on) J.fx.charco(this.trapo.p[3].x, this.trapo.p[3].z, .42); return; } if (!this.on) return;
    /* lejos o a espaldas de la cámara piensa y se mueve un cuadro sí y uno no */ if (this.lejos && !cu.golpe && !cu.suj && (J.cuadro + this.n) % 2) { this.ad += dt; return; } dt = Math.min(.05, dt + this.ad); this.ad = 0;
    { const B_ = cu.J.blancos; B_.length = 1; for (const e of J.enem.L) if (e.on && infectado(e)) B_.push(e); /* sus tiros y sus golpes también les entran a ellos */ if (J.ali && J.ali.on && J.ali.riesgo) B_.push(J.ali); /* y a la compañera, si está peleando */ }
    if (this.trab > 0) { this.trab -= dt; dt *= .2; } this.te += dt; for (const k of ['tem', 'tEsp', 'tNo', 'tEng', 'ventaja']) this[k] = Math.max(0, this[k] - dt); this.tSeg += dt; if (this.tSeg > 1.3) this.nSeg = 0; this.postura.paso(dt, this.vida / this.vidaM); if (cu.cojea > 0) cu.cojea -= dt; const uh = this.per.mesh.material.ropa.uHe.value; uh.y = Math.max(0, uh.y - dt * 1.6); if (this.oyo) this.oyo.t += dt;
    // fuego: corre, grita y se tira al piso a apagarlo
    if (this.arde > 0) { this.arde -= dt; if (Math.random() < dt * 34) J.fx.llamita(this.pos); this.vida -= dt * 24; uh.x = Math.min(1, uh.x + dt * .25); if (this.vida <= 0) { this.morir({ dir: V(Math.sin(this.yaw), .2, Math.cos(this.yaw)), f: 1, tipo: 'fuego' }); return; } if (Math.random() < dt * 2.4) this.quejido(1.2); if (!cu.suj && this.arde > .6 && this.est !== 'ardiendo') { cu.golpe = null; this.pon('ardiendo'); S.suelta(this); } }
    cu.limpia(); cu.tenso = this.despierto || this.sos > .3 || !!this.infE; this.ve = this.veJ; this.sentir(dt); this.veJ = this.ve; const j = J.jug; this.d = Math.hypot(j.pos.x - this.pos.x, j.pos.z - this.pos.z); this.ay = Math.atan2(j.pos.x - this.pos.x, j.pos.z - this.pos.z); cu.J.fij.q = null; this.sep = null; this.dJ = this.d; miedo(this, dt); reparte(this, dt); if (this.ob) { const p = this.ob.pos, x = p.x - this.pos.x, z = p.z - this.pos.z; this.d = Math.hypot(x, z); this.ay = Math.atan2(x, z); this.ve = true; }
    if (j.golpe && this.despierto && !cu.cubre && !cu.golpe && !cu.suj) avisa(j, cu); if (this.ob && this.ob.npc && this.ob.golpe && !cu.cubre && !cu.golpe && !cu.suj) avisa(this.ob, cu); this[this.est + '_'](dt); if (!this.on) return; if (cu.suj && !['vencido', 'victima', 'tirado', 'herido', 'rendido', 'preso', 'aturdido'].includes(this.est)) cu.soltar();
    cu.paso(dt); if (this.vida <= 0 && this.on && this.est !== 'victima') this.morir({ dir: V(this.contra ? this.contra.x : 0, .2, this.contra ? this.contra.z : 1), f: 2.2, p: null, tipo: 'golpe' });
  }
  // ---------- moverse ----------
  // va hacia un punto por el camino que haya. m: con cuánta fuerza. Salta lo que se pueda saltar. Devuelve la distancia que falta (0: llegó)
  va(dt, p, m, corre, llega = .5) {
    const cu = this.cu, E = this.J.enem; if (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < llega) { this.ruta = null; return 0; } this.tSal = (this.tSal || 0) - dt; if (this.tSal <= 0) { this.tSal = .5; this.salta = corre && E.esc.saltable(this.pos, p); } let h; if (this.salta) { const x = p.x - this.pos.x, z = p.z - this.pos.z, l = Math.hypot(x, z); h = [x / l, z / l, l]; if (cu.parkour && cu.parkour.tipo !== 'borde' && !cu.trepa) { cu.E.saltar = true; } } else h = this.hacia(dt, p, llega); if (!h) return 0;
    let [x, z] = h; for (const o of E.L) if (o !== this && o.on) { const ex = this.pos.x - o.pos.x, ez = this.pos.z - o.pos.z, e = Math.hypot(ex, ez); if (e < 1.25 && e > .01) { const k = (1.25 - e) * .9; x += ex / e * k; z += ez / e * k; } } cu.ir(x, z, m, corre); return h[2];
  }
  // ---------- estados sin pelea ----------
  calma_(dt) {
    const cu = this.cu, J = this.J, S = J.enem.esc; if (this.quieto) { cu.mirarA(this.casaY, 0, 3, dt); this.sos = 0; return; } tranquilo(this, dt); if (this.sos >= 1) { this.alertar(); return; } if (this.sos > .36 && this.te > .5) { this.pon('duda'); this.ptA.copy(this.pro); S.decir(this, this.oyo && this.oyo.t < 1 ? 'oyo' : 'vio', 1); }
    for (const e of J.enem.L) if (e.humano && e.muerto && !e.hallado && e.usado) { const x = e.pos.x - this.pos.x, z = e.pos.z - this.pos.z, d = Math.hypot(x, z); if (d < 9 && Math.abs(angDiff(Math.atan2(x, z), cu.cam.yaw)) < 1.1 && S.cob.ve(this.pos.x, this.pos.y + 1.5, this.pos.z, e.pos.x, e.pos.y + .3, e.pos.z, .4)) { this.cuerpo(e); this.ptA.copy(e.pos); this.pon('duda'); break; } }
  }
  duda_(dt) {
    const cu = this.cu, S = this.J.enem.esc, t = this.te; if (this.sos >= 1) { this.alertar(); return; } if (this.pro.distanceToSquared(this.ptA) > 1 && this.sos > .4) this.ptA.copy(this.pro); cu.mirar(this.ptA, t < .5 ? 5 : 8, dt, 1.1);
    // primero mira; si sigue sospechando, va a ver con el arma lista
    if (t < 1.5) return; if (this.sos < .33 && t > 5) { S.decir(this, 'nada', 0); this.pon('calma'); return; } if (!this.fue) { const q = this.va(dt, this.ptA, .52, false, 1.0); if (cu.A.fuego) cu.E.apuntar = this.sos > .6; if (!q || this.sinRuta) { this.fue = true; this.sinRuta = false; this.te = 2; } } else { const a = Math.sin(this.te * 1.15) * 1.3; cu.mirarA(Math.atan2(this.ptA.x - this.pos.x, this.ptA.z - this.pos.z) + a, 0, 3, dt); if (this.te > 6.5) { this.fue = false; this.sos = .1; S.decir(this, 'nada', 0); this.pon('calma'); } }
  }
  alertar() { this.fue = false; this.despierto = true; this.sos = 1; this.J.enem.esc.vio(this); this.pon('alarma'); this.ult.copy(this.J.jug.pos); }
  // el momento del grito: señala y saca el arma
  alarma_(dt) { const cu = this.cu; cu.mirar(this.ult, 14, dt, 1.2); cu.J.fij.q = this.presa; if (this.te > .62) { this.J.enem.esc.enterar(this.ult, this); this.pon('pelea'); } }
  pelea_(dt) {
    const S = this.J.enem.esc, cu = this.cu; if (this.J.jug.muerto || this.J.enem.fantasma) { S.calmar(); return; } if (this.tNo > 0) { const at = cu.rea.manda; cu.J.fij.q = at ? null : this.presa; cu.mirar(this.ult, at ? 1.5 : 12, dt, 1.1); if (at || this.tEng > 0) return; if (this.escapa) this.zafar(); else if (this.cl.modo !== 'lejos' && !cu.golpe && this.tNo < .3) defender(this, dt); return; }
    if (S.tv > 3.4) { this.pon('busca'); return; } if (!this.ve) this.ult.copy(S.ult); if (this.escapa) this.zafar(); if (this.vida < this.vidaM * .32 && !this.vendo && !this.cl.casco && this.tac.t > .2 && S.L.length > 1 && !cu.golpe && S.puedeIrse(this)) { this.vendo = true; this.pon('herido'); S.decir(this, 'herido', 2); return; }
    this.tac.t += dt; if (this.tac.gap > 0) this.tac.gap -= dt; TACTICA[this.cl.modo](this, dt);
  }
  zafar() { const cu = this.cu; this.escapa = false; if (cu.golpe || cu.esq || cu.cansado) return; if (Math.random() < this.cl.esquiva + .3) { cu.E.esquivar = true; if (Math.random() < .5) { const s = Math.random() < .5 ? 1 : -1; cu.ir(Math.cos(this.ay) * s - Math.sin(this.ay) * .6, -Math.sin(this.ay) * s - Math.cos(this.ay) * .6, 1); } this.tNo = 0; } else { this.tac.cubre = .8; } }
  busca_(dt) { const S = this.J.enem.esc; if (S.tv < .5 || this.ve) { this.pon('pelea'); return; } S.buscar(this, dt); }
  // se aleja, se tapa y se venda
  herido_(dt) {
    const cu = this.cu, S = this.J.enem.esc, q = this.tac; if (cu.suj) { if (this.te > q.fin) { cu.soltar(); this.vida = Math.min(this.vidaM * .72, this.vida + this.vidaM * .42); this.per.mesh.material.ropa.uHe.value.x *= .5; S.decir(this, 'vuelvo', 1); this.pon('pelea'); } return; }
    if (!q.p) { const c = S.cob.buscar(this, S.ult, { min: 7, ideal: 14, max: 30, ciega: true, otra: true }); if (!c) { this.pon('pelea'); return; } S.cob.tomar(this, c.q); q.p = V(c.q.x, c.q.y, c.q.z); } const d = this.va(dt, q.p, 1, true, .45); cu.mirar(q.p, 6, dt, 1); if (!d) { cu.vendarse(3.4); q.fin = this.te + 3.4; S.decir(this, 'vendo', 1); } else if (this.te > 9) this.pon('pelea');
  }
  vencido_(dt) { const cu = this.cu; void dt; cu.mirarA(this.yaw, -.3, 6, dt); if (this.te >= this.dura) { cu.soltar(); this.pon(this.despierto ? 'pelea' : 'calma'); this.tac.cubre = .6; } }
  victima_(dt) {
    const r0 = this.rm; if (!r0 || r0.R) { /* si el que lo remataba ya no está en eso, se suelta */ if (!r0 || r0.de.rem !== r0) { this.raiz = false; this.rm = null; this.cu.soltar(); if (this.vida <= 0) { this.morir({ dir: V(0, 0, 1), f: 1, p: null, tipo: 'golpe' }); return; } this.tem = 2; this.pon(this.despierto ? 'pelea' : 'calma'); } return; }
    const cu = this.cu, r = this.rm, j = this.J.jug, yo = r.yaw + (r.frente ? Math.PI : 0); cu.yaw += angDiff(yo, cu.yaw) * (1 - Math.exp(-dt * 26)); cu.cam.yaw = cu.yaw; cu.cam.pitch = 0; if (this.vida <= 0 && r.t >= this.fatal) { const s = r.tipo === 'golpe'; this.morir({ dir: V(Math.sin(r.yaw), s ? -.4 : .1, Math.cos(r.yaw)), f: s ? 2.6 : r.tipo === 'manos' ? 1.2 : 2.4, p: null, tipo: 'golpe' }); return; }
    if (j.rem !== r || r.t >= r.T - .1) { cu.soltar(); this.tEsp = 5; this.tem = 2; if (this.vida <= 0) { this.morir({ dir: V(Math.sin(r.yaw), 0, Math.cos(r.yaw)), f: 2, p: null, tipo: 'golpe' }); return; } this.despierto = true; this.J.enem.esc.enterar(j.pos, this); this.pon('pelea'); cu.vel.x = Math.sin(r.yaw) * 3; cu.vel.z = Math.cos(r.yaw) * 3; cu.lento = 1; this.tNo = .5; }
  }
  agarra_(dt) { agarra(this, dt); }
  // ---------- con los infectados (bandos.js) ----------
  nervios_(dt) { nervios(this, dt); } huye_(dt) { huye(this, dt); } contra_(dt) { contra(this, dt); } preso_(dt) { preso(this, dt); } aturdido_() { aturdido(this); }
  // yendo a rematar al que está tirado: el cuerpo lo lleva la escena
  remata_() { if (!this.cu.rem) trasRemate(this); }
  tirado_() { const cu = this.cu; if (!cu.suj) { this.pon(this.despierto ? 'pelea' : 'calma'); this.tac.cubre = .5; this.tem = 2; } }
  ardiendo_(dt) { const cu = this.cu; if (this.arde <= 0) { this.pon('pelea'); return; } if (!this.aH || Math.random() < dt * 2) this.aH = rr(0, 6.28); cu.mirarA(this.aH, 0, 6, dt); cu.ir(Math.sin(this.aH), Math.cos(this.aH), 1, true); if (this.arde < 1.3 && !cu.esq && !cu.cansado) { cu.E.esquivar = true; this.arde -= .4; } }
  rendido_(dt) { const cu = this.cu, j = this.J.jug, S = this.J.enem.esc; if (!cu.suj) { if (this.rin) { this.pon('pelea'); return; } this.entrega(); cu.rendir(); this.rin = true; /* se saca lo que lleva en la cabeza */ if (this.per.puesto) S.J.enem.vol.saca(this, _a.set(Math.sin(cu.yaw), 0, Math.cos(cu.yaw)), .35); } cu.mirar(j.pos, 4, dt, 1.2); S.rendido(this, dt); }
}
const INFEC = 1.7; // cuánto más les duele a ellos que a vos lo que hace un infectado
const ABIERTO = 3.8; // cuánto queda vendido cuando se le rompe la postura (s)
const _q = new T.Quaternion(), _e = new T.Euler(), D_ = (t) => CLASES[t].nombre.toLowerCase(); void damp; void sat;
