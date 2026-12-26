// Una escena de un capítulo: carga las zonas de a dos, guarda los puntos de control y lleva la cuenta de lo que va pasando.
//   abrir(zona, guardado)   desde el menú · punto(i, p) llegaste a la parte p de la zona i: se guarda; si es otra zona, se tira la de atrás y se
//                           empieza a armar la que sigue
//   volver()                caíste: al último punto · cerrar() al menú, y el modo libre queda como estaba
//   ritmo · adentro         explorando se anda más despacio, y bajo techo la cámara va pegada al hombro. Con enemigos cerca, todo vuelve a lo normal
//   tareas · tras()         lo que se queda haciendo la que no manejás (sostener una manivela, esperar afuera) · traba: no se puede cambiar
//   manejo(E)               algo maneja por vos un momento: una escena (cine.js) o un impulso (impulso.js) · mano: la manivela que tenés agarrada
// Lo propio de cada zona (qué hay, por dónde la guía, qué dispara) está en cap1/guion.js
import * as T from 'three';
import { Mapa } from './zonas.js';
import { armarFondo, FONDO } from './cap1/fondo.js';
import { GUION, ORDEN, ZONAS } from './cap1/guion.js';
import { HOJAS } from './cap1/notas.js';
import { Cosas } from './cosas.js';
import { Cine } from './cine.js';
import { Papel } from './papel.js';
import { bolsa } from './kits.js';
import { HUMANOS } from './arte.js';
import { haces } from './haces.js';
import { ARMAS } from './armas.js';
import { soltar } from './sujeto.js';
import { silabas } from './frases.js';
const KEY = 'noneremain.cap1', $ = (s) => document.querySelector(s), CL = document.body.classList, cuadro = () => new Promise((r) => setTimeout(r, 0)), espera = (s) => new Promise((r) => setTimeout(r, s * 1000));
// a: caminando con la palanca a fondo · c: con correr apretado (0: no se corre). En m/s
const RITMO = { lento: { a: 1.5, c: 0 }, medio: { a: 2.35, c: 3.3 } }, CERCA_E = 14;
// más o menos cuántos pasos lleva armar una zona (solo para la línea de carga)
const PASOS = 60;
export class Capitulo {
  constructor(J) { this.J = J; this.on = false; this.M = null; this.i = 0; this.sub = 0; this.vendas = 0; this.C = new Cosas(J); this.tomadas = new Set(); this.tiene = new Set(); this.notas = []; this.guia = null; this.S = {}; this.t = 0; this.dichos = new Set(); this.tareas = {}; this.traba = false; this.manejo = null; this.mano = null; this.ritmo = null; this.adentro = false; this.cine = new Cine(this); this.papel = new Papel(J, HOJAS); this.neg = $('#negro'); this.nt = this.neg.querySelector('span'); const b = $('#venda'); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.curar(); }); b.addEventListener('click', (e) => e.stopPropagation()); this.bv = b; this.nv = b.querySelector('em'); addEventListener('keydown', (e) => { if (e.code === 'KeyB' && !e.repeat) this.curar(); }); /* uno escondido: así el shader se arma con los demás, al cargar */ { const h = haces([[0, -50, 0, .1, .1, 'x']]); h.visible = false; J.scene.add(h); } }
  // ---------- lo guardado ----------
  get guardado() { try { const g = JSON.parse(localStorage.getItem(KEY) || 'null'); return g && g.v === 2 && ORDEN.includes(g.zona) ? g : null; } catch (e) { return null; } }
  foto(id) { const q = this.quien(id); return q ? { inv: { ...q.inv }, carg: { ...q.carg }, res: { ...q.res }, ran: q.ran === 'manos' && q.fun || q.ran, vida: Math.max(45, Math.round(q.vida)) } : (this.pt && this.pt.cu || {})[id]; }
  guardar() { const g = this.pt = { v: 2, zona: ORDEN[this.i], sub: this.sub, cu: { vera: this.foto('vera'), eira: this.foto('eira') }, vendas: this.vendas, tomadas: [...this.tomadas], tiene: [...this.tiene], notas: this.notas.slice() }; if (this.J.med.on) return; try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { /* nada */ } }
  // el cuerpo de cada una, lo manejes vos o vaya sola
  quien(id) { const J = this.J; return J.jug.per.id === id ? J.jug : J.ali.usada && J.ali.cu.per.id === id ? J.ali.cu : null; }
  vera() { return this.quien('vera') || this.J.jug; }
  get cuantas() { return ORDEN.length; }
  nombre(i) { return ZONAS[typeof i === 'number' ? ORDEN[i] : i].nombre; }
  // ---------- pantalla negra ----------
  negra(on, s = .5, t = '') { this.nt.textContent = t; this.neg.style.transitionDuration = s + 's'; this.neg.classList.toggle('on', on); }
  // ---------- entrar y salir ----------
  // las zonas que hacen falta para empezar en la parte s de la zona i
  llevan(i, s = 0) { const G = GUION[ORDEN[i]], P = G.partes && G.partes[s] || {}; return [ORDEN[i], ORDEN[i + 1], P.con].filter(Boolean); }
  crear() { if (this.M) return; const J = this.J, defs = {}; for (const id of ORDEN) defs[id] = ZONAS[id]; this.M = new Mapa(J, 'cap1', defs, FONDO); armarFondo(this.M); for (const k of ['asfalto', 'revoque', 'hormigon', 'acanalada', 'lona', 'azulejo', 'yeso', 'pintura']) J.renderer.initTexture(J.TEX[k]); }
  // i: por qué zona se empieza · g: con lo guardado (o null: desde cero, o con lo que se tendría al llegar ahí)
  async abrir(i, g = null) {
    const J = this.J; if (g) i = Math.max(0, ORDEN.indexOf(g.zona)); const C = J.carga; J.son.iniciar(); await C.abre(); this.negra(true, 0); J.estado = 'carga'; J.quieto = true; J.ui.cerrar(); if (!this.on) this.antes = { ...J.jug.invs, [J.jug.per.id]: J.jug.inv }; J.enem.borrar(); J.ali.sacar(); if (J.man.on) J.man.poner(false); if (J.dep.on) J.prueba('hit'); if (J.lento !== 1) J.prueba('len'); if (J.ui.enem.on) J.ui.enem.abrir(false); if (J.ui.comp.on) J.ui.comp.abrir(false);
    this.crear(); this.on = true; J.modo = 'cap1'; CL.add('cap'); const M = this.M; J.cambiarMapa(M); this.C.vaciar(); this.limpiaS(); const L = this.llevan(i, g ? g.sub : 0); for (const q of M.Z.slice()) if (!L.includes(q.id)) M.soltar(q.id); M.tirarRestos(); await this.arma(L, (k) => C.pone(.08 + .74 * k)); let nE = 0; for (const m of Object.keys(HUMANOS)) while (J.enem.libres.filter((e) => e.m === m).length < 2) { J.enem.libres.push(J.enem.crear('peleador', m)); C.pone(.82 + .012 * ++nE); await cuadro(); }
    this.pt = g || { sub: 0, ...GUION[ORDEN[i]].equipo }; this.empezar(i, this.pt.sub || 0); J.camera.updateMatrixWorld(); for (let k = 0; k < 3; k++) { J.paso(.033); J.dibujar(); C.pone(.93 + .02 * k); await cuadro(); } const osc = GUION[ORDEN[i]].oscuro; if (!osc) this.negra(false, 0); await C.cierra(osc ? .3 : 1.2); J.quieto = false; J.ritmo.reinicia(); J.seguir();
  }
  // al(k): cuánto va. Cada zona cuenta igual, y adentro de una se estima por los pasos que lleva
  async arma(L, al) { const M = this.M; for (const id of L) if (!M.z(id)) M.pedir(id); M.sinCaminos(); M.caminos(); let n0 = -1, p0 = M.pasos; while (!M.avanza(24)) { if (al) { const n = L.filter((id) => M.lista(id)).length; if (n !== n0) { n0 = n; p0 = M.pasos; } al(Math.min(1, (n + 1 - Math.exp(-(M.pasos - p0) / PASOS)) / (L.length + .15))); } await cuadro(); } }
  // acá cada una tiene lo que fue juntando, no el kit del modo libre
  equipar(q, g, id) { q.armar({ ...(id === 'eira' ? { propia: 'baston', larga0: 'arco_eira' } : {}), ...(g && g.inv || {}) }, 'manos'); if (g) Object.assign(q.carg, g.carg || {}); for (const k in q.res) q.res[k] = 0; if (g) Object.assign(q.res, g.res || {}); /* con qué andaba: sale cuando haga falta */ if (g && g.ran && (g.ran === 'manos' || q.idDe(g.ran))) q.fun = g.ran === 'manos' ? null : g.ran; q.vida = g && g.vida || 100; }
  // pone todo como cuando se llega a la parte s de la zona i
  empezar(i, s = 0) {
    const J = this.J, M = this.M, G = GUION[ORDEN[i]], g = this.pt, L = ZONAS[ORDEN[i]].luz, P = G.partes && G.partes[s] || {}, en = P.entra || G.entra; this.i = i; this.sub = s; this.cine.corta(); this.papel.cerrar(); this.manejo = null; this.mano = null; this.traba = false; this.tareas = {}; this.cu = null; this.pide(false); this.limpiaS(); J.enem.borrar(); J.enem.esc.siempre = false; J.ali.sacar(); if (J.jug.muerto) J.jug.revivir(); if (J.jug.per.id !== 'vera') J.jug.personaje('vera'); let j = J.jug; j.sanar(); const cu = g.cu || { vera: g }; this.equipar(j, cu.vera, 'vera'); this.vendas = g.vendas || 0; this.tomadas = new Set(g.tomadas || []); this.tiene = new Set(g.tiene || []); this.notas = (g.notas || []).slice();
    const pone = (q) => { q.pos.set(en[0], 0, en[1]); q.pos.y = M.fis.piso(en[0], en[1], M.alt(en[0], en[1]) + (en[3] || .2), .3); q.vel.x = q.vel.z = q.vy = 0; q.suelo = true; q.yaw = J.cam.ty = J.cam.yaw = en[2]; q.an.pie.ok = false; }; pone(j); M.mostrar(ORDEN[i], true); J.cam.tp = J.cam.pitch = -.06; J.cam.ok = false; J.cam.vu = null; J.fij.suelta(); M.atm.centrar(...(L || [0, 0, 0])); this.dichos.clear(); this.t = 0; this.C.vaciar(); this.tir = new Set(); J.obj.L.length = 0; J.obj.sucio = true; J.obj.guardaFlechas(); J.fx.limpiar();
    if (i > 0) { J.ali.traer('eira'); J.ali.charla.cola = null; this.equipar(J.ali.cu, cu.eira, 'eira'); J.ali.cu.res[ARMAS.arco_eira.mun] = Math.max(J.ali.cu.res[ARMAS.arco_eira.mun] || 0, 12); J.ali.cu.vida = cu.eira && cu.eira.vida || 100; if (P.quien === 'eira') { J.ali.cambiar(true); j = J.jug; pone(j); J.cam.ok = false; J.cam.vu = null; J.ali.alLado(); } this.juntas(en[2]); }
    M.atm.adentro(M.bajoTecho(j.pos), 1e3); this.guia = G.guia || null; this.bajan = G.bajan || null; this.poner(i); if (i + 1 < ORDEN.length && M.z(ORDEN[i + 1])) this.poner(i + 1); if (P.con && M.z(P.con)) this.poner(ORDEN.indexOf(P.con)); if (G.al) G.al(this, true, s); this.mide(9); /* lo que se mueve también cuenta para los caminos */ M.caminos();
  }
  // arriba de un techo los caminos no sirven: al lado, y listo
  juntas(y) { const J = this.J, e = J.ali.cu, p = J.jug.pos; if (!J.ali.usada || Math.abs(e.pos.y - p.y) < .6) return; e.poner(p.x + Math.cos(y) * .8, p.z - Math.sin(y) * .8, y); e.pos.y = this.M.fis.piso(e.pos.x, e.pos.z, p.y + .3, .3); }
  limpiaS(z) { for (const k in this.S) { const q = this.S[k]; if (z != null && q && q.zona !== z) continue; if (q && q.tira) q.tira(); delete this.S[k]; } if (z == null) this.S = {}; }
  // las cosas de una zona
  poner(i) { const G = GUION[ORDEN[i]]; (G.cosas || []).forEach((q, k) => { const id = ORDEN[i] + k; if (!this.tomadas.has(id) && !this.C.L.some((o) => o.id === id)) this.C.juntar({ ...q, id }); }); if (!this.tir.has(i)) { this.tir.add(i); for (const [t, x, z, y, pa] of G.tirar || []) this.J.obj.nuevo(t, x, y ?? this.M.alt(x, z), z, Math.random() * 6.28, pa); } if (G.arma) { const a = new Set(Object.keys(this.S)); this.C.zona = i; G.arma(this); this.C.zona = null; for (const k in this.S) if (!a.has(k) && this.S[k] && typeof this.S[k] === 'object') this.S[k].zona ??= i; } }
  // ---------- los puntos de control ----------
  // s: qué parte de la zona (adentro de una misma zona puede haber varios)
  punto(i, s = 0) {
    const M = this.M, G = GUION[ORDEN[i]]; if (i < this.i || i === this.i && s <= this.sub) return; const nueva = i !== this.i; if (nueva) { this.exigir(ORDEN[i]); M.mostrar(ORDEN[i], true); } this.i = i; this.sub = s; { const e = this.quien('eira'), f = ARMAS.arco_eira.mun; if (e) e.res[f] = Math.max(e.res[f] || 0, 12); } this.guardar(); if (!nueva) return; this.guia = G.guia || null; this.bajan = G.bajan || null; const an = ORDEN[i - 1], L = ZONAS[ORDEN[i]].luz; if (!G.espera && M.z(an)) this.fuera(i - 1); if (ORDEN[i + 1]) { M.pedir(ORDEN[i + 1]); this.falta = i + 1; } M.caminos(); M.atm.centrar(...(L || [0, 0, 0])); if (G.al) G.al(this, false, s);
  }
  // ya no se vuelve ahí
  fuera(i) { const id = ORDEN[i]; if (!this.M.z(id)) return; for (const o of this.C.L.slice()) if (o.id.startsWith(id)) this.C.quitar(o); for (const o of this.C.K.slice()) if (o.zona === i) this.C.quitar(o); this.limpiaS(i); this.J.obj.guardaFlechas(this.J.jug.pos); this.J.fx.limpiar(); this.M.soltar(id); this.M.caminos(); }
  // hace falta ya: si todavía se está armando, se termina de una (un tironcito es mejor que un agujero)
  exigir(id) { const M = this.M; if (!M.lista(id)) { if (!M.z(id)) M.pedir(id); while (!M.lista(id)) M.avanza(1e4); if (this.falta && ORDEN[this.falta] === id) { this.poner(this.falta); this.falta = 0; } } }
  async volver() { if (this.volviendo) return; this.volviendo = true; const J = this.J; this.negra(true, .7); await espera(.8); if (this.on) { const m = document.getElementById('muerte'); m && m.classList.remove('on'); const i = Math.max(0, ORDEN.indexOf(this.pt.zona ?? ORDEN[this.i])), L = this.llevan(i, this.pt.sub); for (const q of this.M.Z.slice()) if (!L.includes(q.id)) this.M.soltar(q.id); this.falta = 0; for (const id of L) this.exigir(id); this.empezar(i, this.pt.sub || 0); this.M.caminos(); J.cam.ok = false; await espera(.25); if (!GUION[ORDEN[i]].oscuro) this.negra(false, .9); } this.volviendo = false; }
  async terminar(t, q = 3.4) { if (this.fin) return; this.fin = true; const J = this.J; this.negra(true, 2.4, ''); await espera(2.6); this.nt.textContent = t; await espera(q); this.fin = false; if (!this.on) return; if (!J.med.on) { try { localStorage.removeItem(KEY); } catch (e) { /* nada */ } /* ya se vio de dónde sale la luz: desde ahora está en el menú */ J.poner('luz', true); } J.salir(); this.negra(false, 1); }
  cerrar() { if (!this.on) return; const J = this.J; this.cine.corta(); this.papel.cerrar(); this.on = false; this.manejo = null; this.mano = null; this.traba = false; this.tareas = {}; this.ritmo = null; this.adentro = false; this.pide(false); J.enem.esc.siempre = false; J.modo = null; CL.remove('cap', 'lento', 'traba', 'cuerda'); this.eraL = this.eraT = null; this.kA = false; this.C.vaciar(); this.limpiaS(); this.guia = null; J.enem.borrar(); J.ali.sacar(); J.cambiarMapa(this.libre || (this.libre = J.libre)); J.enem.mapa(); for (const q of this.M.Z.slice()) this.M.soltar(q.id); this.M.tirarRestos(); if (J.jug.muerto) J.jug.revivir(); J.jug.inv = {}; J.jug.personaje(J.op.personaje); J.jug.invs = this.antes || {}; J.jug.armar(J.jug.invs[J.op.personaje] || {}, 'manos'); J.jug.municion(); J.jug.vida = 100; { const a = J.ali.cu; if (a) { a.invs = {}; a.armar(bolsa(a.per.id), 'manos'); } } this.pinta(); if (!this.volviendo) this.negra(false, .3); }
  // ---------- quién hace qué ----------
  // la que no manejás se queda haciendo esto; si ahora la manejás vos, lo hará cuando cambies. f(cuerpo, dt) · aparte: nadie la ve ni la busca
  tarea(id, f, aparte = true) { if (!f) { delete this.tareas[id]; const A = this.J.ali; if (A.usada && A.cu.per.id === id) A.libera(); return; } this.tareas[id] = { f, aparte }; const A = this.J.ali; if (A.usada && A.cu.per.id === id) A.manda(f, aparte); }
  // cambiaste: a es la que dejaste, b la que manejás ahora
  tras(a, b) { this.pide(false); const m = this.mano, q = this.tareas[b.per.id]; this.mano = null; if (m && m.quien === a) this.tareas[a.per.id] = { f: (cu, dt) => m.sigue(cu, dt), aparte: true, m }; delete this.tareas[b.per.id]; if (q && q.m && q.m.quien === b) q.m.retoma(b); const t = this.tareas[a.per.id]; if (t) this.J.ali.manda(t.f, t.aparte); if (this.alCambiar) this.alCambiar(a, b); }
  // el retrato de la otra late: es hora de cambiar
  pide(on) { CL.toggle('pide', !!on); }
  // ---------- vendas ----------
  curar() { const J = this.J, j = J.jug; if (!this.on || J.estado !== 'juego' || this.manejo || this.vendas < 1 || j.vida >= 100 || j.ocupado || j.suj || !j.suelo || j.golpe || j.esq || j.muerto) return; this.cu = j.vendarse(2.1); this.curado = false; J.son.tocar('ropa', 1, 1.2); }
  // ---------- hablar ----------
  // una sola vez por partida. quien: 'Vera', 'Eira' · s: cuánto queda
  dice(id, quien, t, s = 3, susurra) { if (this.dichos.has(id)) return false; this.dichos.add(id); this.habla(quien, t, s, susurra); return true; }
  // cu: el cuerpo del que habla, si no es ninguna de las dos
  habla(quien, t, s = 3, susurra, donde, cu) {
    const J = this.J, c = cu || this.quien(quien.toLowerCase()), v = susurra && !cu ? 's' : t.includes('?') ? 'p' : t.includes('¡') ? 'g' : 'h'; J.ui.frase(quien, t, s);
    const S = J.son.habla(v, silabas(t), c ? _p.set(c.pos.x, c.pos.y + 1.5, c.pos.z) : donde || this.voz || J.jug.pos, cu ? cu.dueno && cu.dueno.voz || .92 : quien === 'Vera' ? 1 : quien === 'Eira' ? 1.13 : .86, 0, !cu || !!(cu.dueno && cu.dueno.ella)); if (c && c.per.cara) c.per.cara.habla(S, t, v);
  }
  // una conversación: [[cuánto esperar antes, quien, texto, cuánto queda], ...]. Va sola mientras jugás; una nueva pisa a la anterior
  charla(id, L, al) { if (id && this.dichos.has(id)) return false; if (id) this.dichos.add(id); this.ch = { L, i: 0, t: 0, al }; return true; }
  // una hoja: la primera vez queda guardada
  lee(id) { if (!this.notas.includes(id)) this.notas.push(id); this.papel.leer(id, () => { const h = HOJAS[id]; if (h.dicen) this.charla('n_' + id, h.dicen); }); }
  // ---------- cada cuadro ----------
  // qué tan tranquilo está todo: de eso salen la velocidad y la cámara
  mide(dt) { if ((this.tMi = (this.tMi || 0) - dt) > 0) return; this.tMi = .15; const J = this.J, j = J.jug, G = GUION[ORDEN[this.i]]; let cal = !J.ali.riesgo; if (cal) for (const e of J.enem.L) if (e.on && e.est !== 'rendido' && (e.despierto && e.hostil || Math.hypot(e.pos.x - j.pos.x, e.pos.z - j.pos.z) < CERCA_E)) { cal = false; break; } this.cal = cal; const r = typeof G.ritmo === 'function' ? G.ritmo(this) : G.ritmo; this.ritmo = cal && r && !J.med.on ? RITMO[r] : null; this.adentro = cal && this.M.bajoTecho(j.pos) > .3; const len = !!this.ritmo && !this.ritmo.c; if (len !== this.eraL) { this.eraL = len; CL.toggle('lento', len); if (len) { J.ent.correT = false; J.ui.boton('correr', false); } } const tr = this.traba || this.cine.on; if (tr !== this.eraT) { this.eraT = tr; CL.toggle('traba', !!tr); } }
  update(dt) {
    if (!this.on) return; const J = this.J, M = this.M, j = J.jug; this.t += dt; if (M.ocupado) M.avanza(this.cine.on ? 5 : J.ritmo.fps < 27 ? 2.2 : 3.6); if (this.falta && M.lista(ORDEN[this.falta])) { const f = this.falta; this.falta = 0; this.poner(f); M.caminos(); } this.mide(dt);
    if (this.cu) { const q = this.cu; if (j.suj !== q) { this.cu = null; } else { if (!this.curado && q.t > 1.45) { this.curado = true; this.vendas--; j.vida = Math.min(100, j.vida + 55); J.son.tocar('ok', .5, .8); } if (q.t >= q.dura) { soltar(j, 0); this.cu = null; } } }
    if (this.ch) { const q = this.ch, l = q.L[q.i]; if (!this.cine.on && !(this.eraRi = J.ali.riesgo) && !j.muerto) q.t += dt; if (!l) { this.ch = null; if (q.al) q.al(); } else if (q.t >= l[0]) { q.t = 0; q.i++; this.habla(l[1], l[2], l[3] ?? 2.4, l[4]); } }
    const G = GUION[ORDEN[this.i]]; if (G.ve) G.ve(this, M, J.cam.pos); if (!j.muerto && !this.volviendo && !this.fin && G.paso && !this.cine.on) G.paso(this, dt, j); for (const k in this.S) { const q = this.S[k]; if (q && q.paso) q.paso(dt); } if (this.mano) this.anillo(this.mano.k); else if (this.kA) this.anillo(0); this.cine.paso(dt); this.pinta();
  }
  // el botón de usar con la manivela en la mano: late, y el anillo dice cuánto falta
  anillo(k) { const on = !!this.mano && !this.mano.lleno; if (on !== this.kA) { this.kA = on; CL.toggle('cuerda', on); } if (on) { const v = Math.round(k * 100); if (v !== this.kV) { this.kV = v; document.documentElement.style.setProperty('--kc', v + '%'); } } }
  pinta() { const v = this.on && this.vendas > 0, k = v ? this.vendas + (this.J.jug.vida < 99.5 ? 'u' : '') : ''; if (k !== this.kv) { this.kv = k; this.bv.classList.toggle('on', v); this.bv.classList.toggle('util', k.endsWith('u')); this.nv.textContent = this.vendas; } }
}
const _p = new T.Vector3();
