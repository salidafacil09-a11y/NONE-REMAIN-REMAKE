// Enemigos: quiénes hay y cómo se los invoca. Cada tipo nuevo se agrega a ENEMIGOS y aparece solo en el menú.
//   max: cuántos vivos a la vez · sumar: los botones del menú · claro: lugar libre que necesita alrededor · crea: la clase que lo maneja
import * as T from 'three';
import { Bendito } from './bendito.js';
import { Purificador } from './purificador.js';
import { Camino } from './camino.js';
import { Humano } from './humano.js';
import { Escuadra } from './escuadra.js';
import { Coberturas } from './cobertura.js';
import { CLASES } from './clases.js';
import { HUMANOS } from './arte.js';
import { Volados, vestuario } from './vestuario.js';
import { RAD } from './enemigo.js';
import { marca } from './postura.js';
import { queLeToca } from './enelpiso.js';
import { bando, infectado } from './bandos.js';
import { derribar } from './sujeto.js';
import { normalSuelo } from './terreno.js';
import { angDiff, clamp, damp, smooth } from './util.js';
import { fuera } from './limites.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), MAXV = 10, CADAV = 5, GENTE = 6;
export const ENEMIGOS = {
  bendito: { nombre: 'Bendito', detalle: 'Se lo puede rodear: despacio y sin pisar su luz', max: 3, sumar: [1, 2, 3], claro: 1.3, crea: Bendito, haga: [['agarre', 'Agarre'], ['grito', 'Grito'], ['furia', 'Ráfaga'], ['salto', 'Salto']] },
  purificador: { nombre: 'Purificador', detalle: 'Flota sobre su cuerpo viejo. No te acerques', max: 1, sumar: [1], claro: 1.6, crea: Purificador, evo: [['azar', 'Al azar'], ['alas', 'Alas'], ['patas', 'Patas'], ['nada', 'Ninguna']], haga: [['aros', 'Aros'], ['colapso', 'Colapso'], ['sellos', 'Sellos'], ['pilares', 'Pilares'], ['elevar', 'Elevar'], ['destellos', 'Destellos'], ['evo', 'Sacar alas o patas'], ['flor', 'Morir']], mas: ['Con la espada (la estrella va con alas, la clavada con patas)', [['luna', 'Medialuna'], ['sentencia', 'Sentencia'], ['aguja', 'Aguja'], ['estrella', 'Estrella'], ['clavada', 'Clavada'], ['rojo', 'En rojo']]] },
  // ---- los perseguidores. Entran GENTE a la vez, sumando todas las clases; los cuerpos se comparten entre clases (pool)
  patrulla: { nombre: 'Patrulla', detalle: 'Cuatro distintos, tranquilos: todavía no saben que estás', titulo: 'Perseguidores', max: GENTE, sumar: [4], /* uno solo que venga a pegar por grupo: con más, las coberturas no sirven */ grupo: ['pistolero', 'peleador|bruto|sigiloso', 'arquero|tirador', 'escopetero|pistolero'], haga: [['alerta', 'Que me vean'], ['calma', 'Que se olviden']] },
  encuentro: { nombre: 'Encuentro', detalle: 'Una patrulla se topa con un infectado dormido', max: 1, sumar: [1], cruce: true },
  comando: { nombre: 'Con el jefe', detalle: 'El jefe y cuatro más', max: GENTE, sumar: [5], /* el que se acerca es él */ grupo: ['jefe', 'pistolero', 'pistolero|arquero', 'escopetero', 'tirador|arquero'] },
  ...Object.fromEntries(Object.entries(CLASES).map(([k, C]) => [k, { nombre: C.nombre, detalle: C.detalle, max: k === 'jefe' ? 1 : GENTE, sumar: k === 'jefe' ? [1] : [1, 2], claro: .5, crea: Humano, pool: 'gente', haga: k === 'jefe' ? [['orden', 'Que ordene'], ['cadena', 'Que ataque']] : undefined }]))
};
export class Enemigos {
  constructor(J) {
    this.J = J; this.L = []; this.libres = []; this.bajas = 0; this.turnos = []; this.tT = 0; this.fantasma = false; this.penu = 0; this.sile = 0; this.miedo = 0; this.tGrito = 0;
    // sombra redonda para los que quedan lejos de la sombra fina (que solo cubre alrededor del jugador)
    const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.setAttribute('aO', this.aO = new T.InstancedBufferAttribute(new Float32Array(MAXV + CADAV), 1)); this.som = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute float aO; varying vec2 vU; varying float vO; void main() { vU = uv * 2. - 1.; vO = aO; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 vU; varying float vO; void main() { float r = dot( vU, vU ); gl_FragColor = vec4( .04, .06, .05, vO * ( 1. - smoothstep( .05, 1., r ) ) ); }' }), MAXV + CADAV); this.som.frustumCulled = false; this.som.renderOrder = 1; this.som.count = 0; J.scene.add(this.som);
    // uno de cada tipo y la grilla de caminos quedan listos en la carga: invocar no frena el juego
    for (const t in ENEMIGOS) if (ENEMIGOS[t].crea && !ENEMIGOS[t].pool) this.libres.push(this.crear(t)); this.esc = new Escuadra(J, this.ruta); this.vol = new Volados(J); for (const m of Object.keys(HUMANOS)) for (let i = 0; i < 2; i++) this.libres.push(this.crear('peleador', m));
  }
  get ruta() { return this._r || (this._r = new Camino(this.J.mundo.fis, this.J.mundo.andable)); }
  // se cambió de mapa (o de zona): otros caminos, otros lugares donde cubrirse. Sin nada, se arman acá mismo
  mapa(ruta = null, cob = null) { this._r = ruta; this.esc.cob = cob || new Coberturas(this.J, this.ruta); for (const h of this.esc.L) h.cob = null; }
  crear(t, m) { const D = ENEMIGOS[t]; return new D.crea(this.J, t, D, this.cre = (this.cre || 0) + 1, m); }
  // uno libre para ese tipo. A los humanos primero se les elige la ropa, entre los cuerpos que estén libres
  libre(tipo, o) {
    const D = ENEMIGOS[tipo], L = this.libres, v = D.pool ? vestuario(tipo, (m) => L.some((q) => q.m === m), o.look) : null, i = L.findIndex((q) => (v ? q.m === v.m : q.tipo === tipo)), e = i >= 0 ? L.splice(i, 1)[0] : this.crear(tipo, v ? v.m : undefined); if (v) { e.tipo = tipo; e.D = D; e.look = v; } return e;
  }
  // hay alguno persiguiendo: no es momento de rascarse
  get acecha() { return this.penu > .25 || this.L.some((e) => e.hostil); }
  get vivos() { let n = 0; for (const e of this.L) if (e.on) n++; return n; }
  cuantos(t) { let n = 0; for (const e of this.L) if (e.on && e.tipo === t) n++; return n; }
  // un solo cálculo de camino por cuadro, y uno atacando a la vez (el resto da vueltas alrededor)
  turno() { if (this.cR === this.J.cuadro) return false; this.cR = this.J.cuadro; return true; }
  pide(e, d) { const T_ = this.turnos, s = this.J.jug.suj; if (s && s.de !== e && s.tipo !== 'orejas') return d > 4.5; if (T_.includes(e)) { if (d > 6) { this.suelta(e); return true; } return true; } if (d > 3.6) return true; if (T_.length < 1) { T_.push(e); return true; } return false; }
  suelta(e) { const i = this.turnos.indexOf(e); if (i >= 0) this.turnos.splice(i, 1); }
  // cuántos más de ese tipo entran
  cupo(t) { const D = ENEMIGOS[t]; let g = 0; if (D.pool || D.grupo) for (const e of this.L) if (e.on && e.humano) g++; return Math.min(D.max - (D.grupo ? 0 : this.cuantos(t)), D.pool || D.grupo ? GENTE - g : 99); }
  // una patrulla y un infectado dormido, cerca uno del otro. El resto pasa solo (bandos.js)
  cruce(o) {
    let e = this.L.find((q) => q.on && infectado(q) && !q.despierto); if (!e) { const t = this.cuantos('purificador') < 1 && Math.random() < .6 ? 'purificador' : 'bendito'; if (!this.invocar(t, 1, { ...o, cerca: false, fijo: false })) return 0; e = this.L[this.L.length - 1]; }
    const j = this.J.jug.pos, R = this.ruta; let p = null, m = -1e9; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, r = rrr(10, 13), x = e.pos.x + Math.sin(a) * r, z = e.pos.z + Math.cos(a) * r; if (fuera(this.J, x, z, 3.5) || !R.libre(x, z, .6)) continue; const s = Math.min(9, Math.hypot(x - j.x, z - j.z)) + Math.random(); if (s > m) { m = s; p = V(x, 0, z); } } if (!p) return 0; const n = this.L.length, k = this.invocar('patrulla', 1, { ...o, fijo: false, junto: p }); if (!k) return 0;
    for (const h of this.L.slice(n)) for (let i = 0; i < 30; i++) { const a = Math.atan2(p.x - e.pos.x, p.z - e.pos.z) + rrr(-.9, .9), x = e.pos.x + Math.sin(a) * rrr(5, 7), z = e.pos.z + Math.cos(a) * rrr(5, 7); if (!R.libre(x, z, .45)) continue; h.casa.set(x, 0, z); h.tac = { t: 0, p: V(x, 0, z), lim: 16 }; break; } return 1;
  }
  invocar(tipo, n = 1, o = {}) {
    if (ENEMIGOS[tipo].cruce) return this.cruce(o);
    if (ENEMIGOS[tipo].grupo) { let h = 0, ju = o.junto || null; for (const q of ENEMIGOS[tipo].grupo) { const L = q.split('|'), t = L[Math.random() * L.length | 0]; if (this.cupo(t) < 1) break; const m = this.L.length; if (this.invocar(t, 1, { ...o, junto: ju })) { h++; ju = ju || this.L[m].pos.clone(); } } return h; }
    const J = this.J, j = J.jug, D = ENEMIGOS[tipo], cl = D.claro || .45; let hechos = 0; for (let k = 0; k < n && this.cupo(tipo) > 0; k++) {
      let p = null; for (let i = 0; i < 90 && !p; i++) { const a = o.cerca ? J.cam.yaw + (Math.random() - .5) * (.4 + i * .05) + (n > 1 ? (k - (n - 1) / 2) * .55 : 0) : Math.random() * 6.283, d = (o.cerca ? 6 : 11) + Math.random() * (o.cerca ? 1 + i * .06 : 6 + i * .08), ju = o.junto, x = ju ? ju.x + Math.sin(a) * rrr(1.6, 3 + i * .08) : j.pos.x + Math.sin(a) * d, z = ju ? ju.z + Math.cos(a) * rrr(1.6, 3 + i * .08) : j.pos.z + Math.cos(a) * d, c = cl * (i > 50 ? .6 : 1); if (ju && Math.hypot(x - j.pos.x, z - j.pos.z) < (o.cerca ? 4 : 8)) continue; if (fuera(J, x, z, 2.5) || !this.ruta.libre(x, z, c) || J.mundo.fis.piso(x, z, 30, 40, .2) > J.mundo.alt(x, z) + .05 || this.L.some((e) => e.usado && Math.hypot(e.pos.x - x, e.pos.z - z) < (D.pool ? 1.3 : 3.2))) continue; if (this.ruta.buscar(x, z, j.pos.x, j.pos.z)) p = [x, z]; } if (!p) continue;
      const e = this.libre(tipo, o); e.nacer(p[0], p[1], Math.random() * 6.283, o); this.L.push(e); hechos++;
    } return hechos;
  }
  // en un lugar exacto: los de un capítulo. o.ronda: [[x, z], ...] por dónde camina mientras está tranquilo
  // o.look: { varon, m, pz, t } si tiene que ser alguien en particular (vestuario.js)
  plantar(tipo, x, z, yaw, o = {}) { const e = this.libre(tipo, o); e.nacer(x, z, yaw, o); this.L.push(e); return e; }
  // para probar remates: trae al más cercano adelante tuyo y lo deja con la postura rota ('pie') o tirado ('piso')
  abre(en) {
    const J = this.J, j = J.jug; if (j.muerto) return null; const vive = () => this.L.filter((q) => q.on && q.est !== 'escena' && !q.rm).sort((a, b) => a.pos.distanceTo(j.pos) - b.pos.distanceTo(j.pos)); let e = vive().find((q) => en === 'pie' || q.cu || q.tumba); if (!e) { this.invocar('peleador', 1, { cerca: true }); e = vive().find((q) => q.cu); } if (!e) return null; this.fantasma = false;
    let p = null; for (let i = 0; i < 24 && !p; i++) { const a = J.cam.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .26, x = j.pos.x + Math.sin(a) * 1.7, z = j.pos.z + Math.cos(a) * 1.7; if (this.ruta.libre(x, z, .45)) p = [x, z, a]; } if (!p) return null; e.fijo = e.quieto = false; e.despierto = true; e.pos.set(p[0], J.mundo.alt(p[0], p[1]), p[1]); e.yaw = p[2] + Math.PI; e.vel.x = e.vel.z = 0; const d = _d.set(Math.sin(p[2]), 0, Math.cos(p[2])).clone();
    if (en === 'pie') { if (e.cu) { e.cu.suj = null; e.est = 'pelea'; e.vencer(6, d, true); } else e.quiebra(true); } else if (e.cu) { e.cu.suj = null; derribar(e.cu, d, .8, 4); e.pon('tirado'); } else e.tumba(d, .8, 4); return e;
  }
  borrar() { for (const e of this.L) { e.sacar(); this.libres.push(e); } this.L.length = 0; this.turnos.length = 0; this.esc.cero(); this.vol.borrar(); }
  // después de que te agarran: se olvidan de vos
  calmar() { for (const e of this.L) if (e.on) e.calmar(); this.turnos.length = 0; }
  oir(p, r) { for (const e of this.L) e.oir(p, r); }
  cerca(p, r, yaw) { let b = null, m = 1e9; for (const e of this.L) { if (!e.on) continue; const x = e.pos.x - p.x, z = e.pos.z - p.z, d = Math.hypot(x, z); if (d > r) continue; const s = d + (yaw == null ? 0 : Math.abs(angDiff(Math.atan2(x, z), yaw)) * 1.1); if (s < m) { m = s; b = e; } } return b; }
  explosion(p, R0 = 4.8) { const v = _a; for (const e of this.L) { if (!e.on) continue; v.set(e.pos.x - p.x, 0, e.pos.z - p.z); const d = v.length(); if (d > R0) continue; const r = this.J.mundo.fis.rayo(_b.set(p.x, p.y + .5, p.z), _c.set(v.x, e.pos.y + 1 - p.y - .5, v.z).normalize(), Math.max(0, d - .3), 0, false, _r); if (r.hit) continue; const k = 1 - d / R0; e.golpear({ d: 190 * k + 20, z: 'pecho', dir: v.normalize().clone().setY(.4), f: 4 + 7 * k, p: null, tipo: 'explosion', arma: 'bomba', pesa: true }); } }
  update(dt) {
    this.vol.paso(dt);
    const J = this.J, j = J.jug, L = this.L; this.tGrito = Math.max(0, this.tGrito - dt); this.clima(dt); this.esc.update(dt); queLeToca(this, dt); if (!L.length) { if (this.som.count) this.som.count = 0; return; } const c = J.cam.pos, d0 = J.cam.dir;
    for (const e of L) { const x = e.pos.x - c.x, z = e.pos.z - c.z, d = x * x + z * z; e.lejos = d > 210 || x * d0.x + z * d0.z < -1; bando(J, e, dt); e.update(dt); if (e.on && e.ob && !e.humano) e.amaga(e.ob); else if (e.on && e.hostil && !e.ob && !j.muerto && !j.cine) e.amaga(j); if (!j.rem && e.vencido && e.vencido()) marca(J, e, e.queda ?? 9); }
    // que no se encimen entre ellos ni con el jugador. El que está plantado en su lugar no se corre: te corrés vos
    const F = J.mundo.fis; for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.on || a.vuela) continue; for (let k = i + 1; k < L.length; k++) { const b = L[k]; if (!b.on || b.vuela) continue; const x = b.pos.x - a.pos.x, z = b.pos.z - a.pos.z, d = Math.hypot(x, z); if (d > .62 || d < 1e-4) continue; const q = (.62 - d) * .5 * Math.min(1, dt * 14) / d; if (!a.raiz) F.mover(a.pos, -x * q, -z * q, RAD, 1.6, .3); if (!b.raiz) F.mover(b.pos, x * q, z * q, RAD, 1.6, .3); a.poner(); b.poner(); }
      if (!j.trepa && !j.muerto && !j.cine) { const x = a.pos.x - j.pos.x, z = a.pos.z - j.pos.z, d = Math.hypot(x, z), m = .60; if (d < m && d > 1e-4 && Math.abs(a.pos.y - j.pos.y) < 1.2) { const q = (m - d) / d, k = a.raiz ? 1 : j.esq ? 0 : .3; if (k < 1) F.mover(a.pos, x * q * (1 - k), z * q * (1 - k), RAD, 1.6, .3); if (k) F.mover(j.pos, -x * q * k, -z * q * k, .27, j.alto, .3); a.poner(); } } }
    // cadáveres: quedan los últimos
    let n = 0; for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (!e.usado) { L.splice(i, 1); this.libres.push(e); this.suelta(e); continue; } if (e.muerto) { this.suelta(e); if ((++n > CADAV || e.muerto > 45) && !e.hunde && e.muerto > 12 && !e.vuela) e.hunde = 2.2; } }
    for (let i = this.turnos.length - 1; i >= 0; i--) if (!this.turnos[i].hostil) this.turnos.splice(i, 1);
    n = 0; for (const e of L) { if (n >= MAXV + CADAV || e.sinSombra) continue; const d = Math.hypot(e.pos.x - j.pos.x, e.pos.z - j.pos.z), o = smooth(3.0, 4.4, d) * (e.hunde ? e.hunde / 2.2 : 1) * .5; if (o < .01) continue; normalSuelo(e.pos.x, e.pos.z, _n); _q.setFromUnitVectors(_y, _n); const s = e.muerto ? 1.5 : 1.05; this.som.setMatrixAt(n, _m.compose(_a.copy(e.pos).addScaledVector(_n, .025), _q, _b.set(s, 1, s))); this.aO.array[n++] = o; } this.som.count = n; if (n) { this.som.instanceMatrix.needsUpdate = true; this.aO.needsUpdate = true; }
  }
  // lo que le pasa al mundo cerca de ellos: se apaga la luz y se calla todo. De lejos se oye un llanto que no se sabe de dónde viene
  clima(dt) {
    const J = this.J, j = J.jug; let p = 0, s = 0, ll = 0, mi = 0, rz = 0; for (const e of this.L) { if (!e.usado) continue; if (e.reza) rz = Math.max(rz, e.reza); const d = Math.hypot(e.pos.x - j.pos.x, e.pos.z - j.pos.z); if (e.clima) { const q = e.clima(d); p = Math.max(p, q.penu); s = Math.max(s, q.sile); ll = Math.max(ll, q.llanto || 0); } if (e.humano) continue; mi = Math.max(mi, e.hostil ? (e.tipo === 'purificador' ? 1 : .85) * smooth(17, 5, d) : e.muerto ? 0 : .34 * smooth(11, 3.5, d)); } this.miedo = j.cine ? 1 : mi; this.penu = damp(this.penu, p, p > this.penu ? .9 : 1.6, dt); if (this.penu < .004 && !p) this.penu = 0; this.sile = s < this.sile - .3 ? s : damp(this.sile, s, 2.2, dt); J.mundo.atm.penumbra(J.renderer, this.penu, J.ui.velo); J.son.rezo(j.muerto || this.L.length === 0 ? 0 : rz); J.son.silencio(this.sile); J.son.llorar(dt, ll * (1 - this.sile));
  }
}
const rrr = (a, b) => a + Math.random() * (b - a), _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _n = V(), _o = {}, _r = {}, _q = new T.Quaternion(), _m = new T.Matrix4(), _y = V(0, 1, 0);
