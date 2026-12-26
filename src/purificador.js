// El Purificador. Un Bendito que se secó solo: quedó la cáscara de rodillas y él flotando encima. No hace nada, no mira nada, pero la
// frente te apunta a vos. Cuando se altera casi siempre desaparece y aparece justo delante del personaje, una sola vez.
//   quieto   suspendido sobre su cuerpo viejo. 'tension' (0-1) es cuánto lo estás alterando
//   avisa    se deshace, la imagen se dobla delante tuyo y ahí aparece: hay un segundo largo para correrse
//   caza     da vueltas en silencio, entra, pega en cadena y vuelve a salir
//   muda     con la mitad de la vida se encoge: le salen alas, patas o nada. Las alas y las patas salen reventando todo lo que hay cerca
//   espada   la manifiesta cuando quiere, en cualquier fase (espadaluz.js): Medialuna y su revés, Sentencia (de arriba, parte el piso en
//            una línea de luz) y Aguja (de lejos, se tira). Con alas: Estrella (sube y cae en picada con ella). Con patas: Clavada (la
//            clava en el piso y salen pilares por todos lados; mientras tanto queda ahí, abierto)
//   invoca   llama a la luz: pilares que suben del piso, destellos que caen del cielo mientras sigue peleando, o un sello abajo de cada uno
//            (sigue a su dueño y revienta: si están juntos, cada uno come los dos)
//   aros     se le desprenden aros que se abren. Los que van por el piso se saltan; los que van al pecho se pasan agachado
//   colapsa  se hace un ovillo y se come el aire: arrastra a todos hacia él, y revienta
//   eleva    abre los brazos de lejos. Si la luz que brota del piso te alcanza, te levanta, te mira y te estrella
//   despide  sin vida: desaparece y vuelve a aparecer cerca tuyo, siempre
//   muere    posición fetal, la música se corta, florece y explota. El estallido llega a RFLOR metros y corre: rodar justo o algo en el medio salvan
// Todo lo de área lo recibe cualquiera que esté cerca: vos, la que te acompaña, los perseguidores y los otros infectados
// En rojo (rojo.js): ese golpe no se desvía ni se cubre, solo se esquiva, y después viene otro. Cuanto más seguido lo desviás, más seguido
// contesta en rojo; y cada vez que le rompen la postura, la próxima aguanta más
// Lo que te conecta de cerca (manos, espada, patas) lo cura: CURA de su vida por golpe. Cubierto o desviado, no
// Aguante: lo cubre un manto de luz que absorbe casi todo. Después de cada ataque se le apaga un momento (abre): ahí es cuando entra
import * as T from 'three';
import { B } from './esqueleto.js';
import { Enemigo, V, alLado } from './enemigo.js';
import { CuerpoPur } from './purificadorcuerpo.js';
import { CuerpoBen } from './benditocuerpo.js';
import { estatua } from './esqueleto.js';
import { Aro, ALTO, BAJO, Flor, Onda, libra } from './flor.js';
import { LuzCielo } from './luz.js';
import { U } from './viento.js';
import { segSeg } from './fisica.js';
import { alcanceDesvio } from './desvio.js';
import { Rayos, PILAR, DESTELLO } from './rayos.js';
import { PESADO, LIVIANO, Postura, rompe } from './postura.js';
import { culpa, losDe, rebaja, ven, zafan } from './bandos.js';
import { EspadaLuz } from './espadaluz.js';
import { Brasas, PLAZO, RESTO, ROJOS } from './rojo.js';
import { poseVictima } from './remates.js';
import { Titere, posarCuerpo, vic } from './victima.js';
import { sujetar } from './sujeto.js';
import { vibra } from './tacto.js';
import { angDiff, clamp, damp, lerp, sat, smooth } from './util.js';
import { fuera, topeX, topeZ } from './limites.js';
// cuántos desvíos aguanta, cuánto queda en el piso cuando se le rompe la postura (s) y qué parte de la vida le saca cada remate
// APRENDE: cuánto más aguantan la postura y las patas (o las alas) después de cada vez que lo abren · MELLA: cuánto daño para vencérselas
const POSTURA = 6.8, APRENDE = .45, ABIERTO_P = 4.0, REMATE = .28, MELLA = 420;
// sin fuerzas: los pies tocan el piso por primera vez, las rodillas no lo aguantan y queda colgado de sí mismo
const VENCE = vic([[0, 'pie', { ca: [0, -.10, 0] }], [.22, 'dos', { co: [0, .34, .05], cz: [.10, .50] }], [.60, 'dos', { co: [.05, .62, .06], cz: [.12, .72], m: [-.24, .34, .20], L: [.26, .36, .24] }], [9, 'dos', { co: [.05, .66, .06], cz: [.10, .78], m: [-.24, .32, .21], L: [.26, .34, .25] }]]);
export const VIDA = 4060, MANTO = .54, ABIERTO = 1.25, TOPE = 270, CURA = .05; // TOPE: cuánto le entra en cada hueco antes de que la luz vuelva
const ENF = { asc: 28, llu: 23, pil: 7, aro: 12, col: 19, sel: 15, est: 13, cla: 19 }, ZONA = 3.3, ALTURA = 4.7;
// el estallido de la flor: hasta dónde llega (m). Los aros con los que toma aire nacen justo ahí: [cuándo, cuánto tardan en cerrarse]
export const RFLOR = 25.2; const AIRES = [[4.9, 2.0], [6.9, 1.6], [8.4, 1.15], [9.45, .85]];
// los aros: hasta dónde llegan, a qué velocidad y cada cuánto sale uno. Ya cambiado (EVO) salen más y más seguido
const ARO = { R: 15, d: 20, f: 6, v: 8.6, T: .74 }, ARO_EVO = { ...ARO, v: 9.6, T: .62 }, SERIE = [[BAJO, BAJO, ALTO], [BAJO, ALTO, BAJO], [ALTO, BAJO, BAJO], [BAJO, ALTO, ALTO]], SERIE_EVO = [[BAJO, ALTO, BAJO, BAJO, ALTO], [ALTO, BAJO, ALTO, BAJO, BAJO], [BAJO, BAJO, ALTO, ALTO, BAJO]];
// comerse el aire: de cuán lejos arrastra, hasta dónde revienta, cuándo empieza a tirar, cuándo se calla y cuándo revienta
const COL = { R: 10.5, r: 4.8, d: 44, T0: .55, T1: 2.45, T2: 2.82 }, SELLO = 2.2;
const RAP = 1.45; // cuánto más rápido pega (todo lo que es cuerpo a cuerpo)
// el cambio: hasta dónde llega lo que revienta (m), a qué velocidad corre y cuánto tarda en juntar fuerza (s)
const BROTE = { R: 14, v: 21, T: 1.30, aires: [[.10, .74], [.70, .46]] };
// la estrella: cuándo te marca, cuánto antes se clava la marca, cuándo se deja caer y cuándo llega · la clavada: cuándo entra en el piso y
// cuánto dura lo que sale (s)
const EST = { dur: 2.2, marca: .22, fija: .46, cae: 1.25, toca: 1.53, sale: 2.45 }, CLA = { dur: 1.15, toca: .985, sale: 5.5 };
let VISTA = false; // ya viste la elevación una vez: la primera no avisa con sonido
const ATA = { cariR: { dur: .76, t0: .45, t1: .67, aviso: .40, av: 1.5, d: 20, f: 5 }, cariL: { dur: .70, t0: .45, t1: .67, aviso: .38, av: 1.4, d: 20, f: 5 }, cariD: { dur: .98, t0: .48, t1: .68, aviso: .43, av: 1.3, d: 27, f: 6.5 }, abrazo: { dur: 1.12, t0: .44, t1: .69, aviso: .34, av: 3.4, d: 32, f: 6 }, giro: { dur: 1.30, t0: .36, t1: .80, aviso: .30, av: 1.9, d: 24, f: 7 }, palma: { dur: 1.45, t0: .57, t1: .60, aviso: .5, av: 0, d: 22, f: 8 }, picada: { dur: 1.45, t0: .34, t1: .66, aviso: .32, av: 0, d: 36, f: 8 } };
for (const n in ATA) ATA[n].dur /= RAP;
// con la espada (segundos de verdad). dd: desde qué distancia la suelta · lado: para dónde barre
const HOJAS = { luna: { dur: 1.00, t0: .50, t1: .76, aviso: .46, av: 1.2, d: 30, f: 6.5, dd: 3.3, lado: 1 }, lunaL: { dur: .90, t0: .41, t1: .68, aviso: .37, av: 1.0, d: 28, f: 6.5, dd: 3.3, lado: -1 }, sentencia: { dur: 1.30, t0: .515, t1: .60, aviso: .46, av: .5, d: 44, f: 9, dd: 3.7, lado: 0 }, aguja: { dur: 1.12, t0: .47, t1: .67, aviso: .43, av: 5.2, d: 38, f: 8, dd: 6.8, lado: 0 } };
for (const n in HOJAS) ATA[n] = { ...HOJAS[n], hoja: 1 };
// en qué parte del golpe llega la mano o la hoja a donde estás (0-1)
{ const C = { cariR: .534, cariL: .538, cariD: .547, abrazo: .544, giro: .40, picada: .50, luna: .61, lunaL: .58, sentencia: .577, aguja: .536 }; for (const n in C) ATA[n].c = C[n]; }
const CADENAS = [['cariR', 'cariL'], ['cariL', 'cariR', 'cariD'], ['cariR', 'giro'], ['cariL', 'cariD'], ['cariR', 'cariL', 'giro']], ESPADA = [['luna', 'lunaL'], ['luna', 'lunaL', 'sentencia'], ['sentencia'], ['luna', 'sentencia'], ['luna', 'lunaL', 'aguja']];
const MANOS = { cariR: ['R'], cariL: ['L'], abrazo: ['L', 'R'], giro: ['L', 'R'], cariD: ['L', 'R'] }, una = (L) => L[(Math.random() * L.length) | 0];
let CASCARA = null;
export class Purificador extends Enemigo {
  constructor(J, tipo, D, i) {
    super(J, tipo, D, new CuerpoPur(J)); this.postura = new Postura(POSTURA); this.tit = new Titere(this.per); this.vuela = true; this.sinSombra = true; this.mat = 'blanco'; this.alto = 1.7; this.casa = V(); this.flor = new Flor(J); this.onda = new Onda(J); this.aros = Array.from({ length: 5 }, () => new Aro(J)); this.anillos = [this.onda, ...this.aros]; this.ola = null; this.rayos = new Rayos(J); this.hoja = new EspadaLuz(J); this.bra = new Brasas(J); this.asc = new LuzCielo(J, { r: ZONA, sube: 1, color: [1, .965, .985] }); this.luz = new LuzCielo(J, { raiz: 40 + i, r: 1.35, color: [1, .97, 1] }); this.luz.haz.visible = false; this.luz.haz.material.visible = false;
    // la cáscara: un Bendito seco, de rodillas, con la espalda vencida. Es malla quieta: no cuesta huesos
    if (!CASCARA) { const b = new CuerpoBen(['#9a8c80', '#e6dfd4', '#d8d0c4']); for (let k = 0; k < 90; k++) b.update(1 / 30, { v: 0, cielo: 0, clip: ['rodilla', .5], lento: false }); CASCARA = estatua(b.per, ['cuerpo', 'brazL', 'brazR', 'cab1']); CASCARA.esc = b.per.esc; }
    this.cs = new T.Mesh(CASCARA, new T.MeshLambertMaterial({ map: J.TEX.bendito, vertexColors: true, flatShading: true, color: 0xb9b1a6 })); this.cs.scale.setScalar(CASCARA.esc); this.cs.castShadow = this.cs.receiveShadow = true; this.cs.visible = false; J.din.add(this.cs);
    // cordones que todavía lo unen a la cáscara
    { const N = 6, S = 8, P = [], I = []; for (let q = 0; q < N; q++) { const b0 = P.length / 3; for (let k = 0; k <= S; k++) for (const s of [-1, 1]) P.push(k / S, s, q); for (let k = 0; k < S; k++) { const b = b0 + k * 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); this.uC = { uA: { value: V() }, uB: { value: V() }, uK: { value: 1 }, uT: U.uT }; this.co = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.uC, vertexShader: 'uniform vec3 uA, uB; uniform float uT, uK; varying float vA; void main() { float t = position.x, q = position.z, f = q * 1.047 + .3; vec3 a = uA + vec3( sin( f ), 0., cos( f ) ) * .07, b = uB + vec3( sin( f * 2. ), 0., cos( f * 2. ) ) * .06; t *= uK; vec3 p = mix( a, b, t ); float s = sin( 3.14159 * t ); p += vec3( sin( f + uT * .7 ), .3, cos( f * 1.7 + uT * .6 ) ) * s * .10; vec4 v = viewMatrix * vec4( p, 1. ); v.x += position.y * .0045 * ( 1. - .5 * s ); vA = uK; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4( 1., .97, .98, .85 * vA ); }' })); this.co.frustumCulled = false; this.co.visible = false; J.scene.add(this.co); }
  }
  nacer(x, z, yaw, o) {
    super.nacer(x, z, yaw, o); this.casa.copy(this.pos); this.casaY = yaw; this.suelo = this.pos.y; this.alt = 1.45; this.vida = VIDA; this.evo = null; this.pide = o.evo || 'azar'; this.pon('quieto'); this.tension = 0; this.despierto = false; this.altK = 0; this.vue = 0; this.ara = 0; this.feto = 0; this.fase = 'orbita'; this.tf = 1; this.cad = null; this.lado = Math.random() < .5 ? 1 : -1; this.enfP = 4; this.aguante = 0; this.telep = false; this.flojo = this.equi = this.tEqui = this.mella = this.tMel = 0; this.stab = null; this.pesado = 0; this.vy = 0; this.quemo = 0; this.rec = 0; this.abre = 0; this.en = { asc: 9 + Math.random() * 5, llu: 3, pil: 4 + Math.random() * 4, aro: Math.random() * 3, col: 7 + Math.random() * 5, sel: 4 + Math.random() * 5, est: 2 + Math.random() * 3, cla: 3 + Math.random() * 3, agu: 2 + Math.random() * 3 }; this.va = this.pas = null; this.tVa = this.uCura = this.sor = 0; this.sera = null; this.hoja.apaga(); this.bra.apaga(); this.harto = this.nQ = this.nM = 0; this.nR = this.forzado = false; this.ola = this.se = null; this.tDi = 3 + Math.random() * 2; this.llu = null; this.pila = []; this.tiene = null; this.pedido = null; this.usoAsc = this.solto = false; this.entro = 0;
    this.cs.visible = true; this.cs.position.set(x + Math.sin(yaw) * .30, 0, z + Math.cos(yaw) * .30); this.cs.position.y = this.J.mundo.fis.piso(this.cs.position.x, this.cs.position.z, this.pos.y + .2, .3, .1); this.cs.rotation.y = yaw; this.cs.updateMatrixWorld(); this.luz.poner(x, z, yaw); this.luz.haz.visible = false; this.luz.fija(.8); this.co.visible = true; this.uC.uK.value = 1; this.postura.cero(POSTURA); this.quebrado = false; this.tQu = 0; this.rm = null; this.raiz = false; this.c.vida = this.n; this.c.brillo = 1; this.poner(); this.c.update(.016, {}); this.c.mundo(.016, { altera: 0, suelo: this.suelo });
  }
  // con alas o patas hay más para pegarle (y ocupa más lugar)
  get ancho() { return this.evo && this.evo !== 'nada' ? 1 : 0; }
  cajas() { const q = this.J.cuadro, nue = this.cq !== q, L = super.cajas(); if (nue) { const x = this.c.extra(); if (x) { this.Lx = this.Lx || []; this.Lx.length = 0; for (const c of L) this.Lx.push(c); for (const c of x) this.Lx.push(c); this.La = this.Lx; } } return this.La; }
  clavar(m, cap) { if (cap && (cap.z === 'ala' || cap.z === 'pata')) { this.c.gancho(cap).attach(m); this.clavados.push(m); } else super.clavar(m, cap); }
  sacar() { super.sacar(); this.cs.visible = false; this.luz.sacar(); this.co.visible = false; this.c.ocultar(); this.flor.cortar(); for (const a of this.anillos) a.apaga(); this.ola = null; this.rayos.borrar(); this.hoja.apaga(); this.bra.apaga(); this.asc.sacar(); this.pila = []; this.llu = null; this.tiene = null; if (this.canta) { this.canta = false; this.J.son.divina(0); } }
  get hostil() { return this.on && this.despierto && this.est !== 'muere'; }
  // para probar desde el menú: hace ese ataque apenas pueda
  pedir(n) { if (!this.on || this.est === 'muere' || this.est === 'despide') return; this.fijo = false; if (n === 'flor') { this.despierto = true; if (!this.canta) { this.canta = true; this.J.son.divina(1); } this.muereYa(); return; } this.pedido = n; if (!this.despierto) this.altera(true); this.tDi = 0; }
  clima(d) { if (this.muerto) { const k = smooth(9, 3, this.muerto); return { penu: .9 * k * smooth(26, 12, d), sile: smooth(5, 2, this.muerto) }; } return this.despierto ? { penu: smooth(26, 11, d), sile: 1 } : { penu: .80 * smooth(16, 6, d), sile: smooth(12, 7, d) }; }
  // ---------- alterarse ----------
  enoja(k) { if (this.est === 'quieto' && !this.fijo) this.tension = Math.min(1, this.tension + k); }
  oir(p, r) { if (!this.on || this.est !== 'quieto') return; const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); if (d < r) this.enoja(r >= 25 ? .55 + .5 * (1 - d / r) : r >= 12 ? .4 * (1 - d / r) + .1 : r >= 7 ? .16 * (1 - d / r) : 0); }
  altera(ya) { if (this.despierto || this.fijo) return; const J = this.J; this.despierto = true; this.canta = true; J.son.divina(1); J.son.sonar('dobla', .9, 1, this.pos, .5); J.esc.ruido(this.pos, 20); this.telep = !ya && Math.random() < .72 || ya && Math.random() < .72; this.pon(this.telep ? 'avisa' : 'alza'); this.movio = false; }
  calmar() { if (!this.on || !this.despierto || this.est === 'muere') return; this.hoja.guarda(); this.pas = this.va = this.ata = this.cad = this.stab = this.sal = this.tiene = this.llu = this.pedido = null; this.pila = []; this.J.enem.suelta(this); this.pon('regresa'); if (this.canta) { this.canta = false; this.J.son.divina(0); } }
  // ---------- recibir: ni un quejido. Pétalos y una campana ----------
  golpear(g) {
    if (!this.on || this.est === 'muere' || this.est === 'despide' || this.est === 'escena') return; g = rebaja(g); this.quien = g.de || null; if (this.est === 'eleva' && this.tiene && zafan(this, g, 75)) { this.suelta(g); return; } culpa(this, g.de); const J = this.J, d = g.dir, ab = this.abre > 0, c = Math.cos(this.yaw), s = Math.sin(this.yaw), lx = d.x * c - d.z * s, lz = d.x * s + d.z * c, fu = g.tipo === 'fuego'; if (g.p) { if (ab || !this.despierto) { J.fx.petalos(g.p, d, clamp(Math.round(g.d * .20), 2, 10), 2.6); J.fx.savia(g.p, d, 9); } else { J.fx.petalos(g.p, d, 1, 1.6); for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * 2.5; J.fx.mas(g.p.x, g.p.y, g.p.z, Math.cos(a) * v - d.x * 2, Math.random() * 2.5, Math.sin(a) * v - d.z * 2, 1, 1, 1, .95, .016, .30, { k: 1, gr: 3 }); } } if (g.tipo !== 'golpe' && (!fu || Math.random() < .08)) J.son.campana(g.p, g.d > 40 ? 1.2 : .7); }
    if (!fu) this.c.sacude(lx + (g.tor || 0) * .8, lz, Math.min(6, g.f) * (g.tipo === 'golpe' ? g.duro ? 1.1 : 2 : 1)); if (g.tipo === 'golpe' && !g.duro) this.trab = Math.max(this.trab || 0, g.tr || 0); this.c.u.value.w = Math.max(this.c.u.value.w, fu ? .12 : ab ? .30 : .85); const ex = g.z === 'ala' || g.z === 'pata'; if (ex && g.cap) this.c.toca(g.cap, d, Math.min(6, g.f)); if (this.fijo) return; const k = this.est === 'eleva' && this.tiene ? 0 : this.est === 'muda' || this.est === 'avisa' ? .15 : ab || !this.despierto ? ABIERTO : MANTO; { const q = g.d * k * (fu ? .55 : 1); this.vida -= q; if (ab && (this.entro += q) > TOPE) { this.abre = 0; this.entro = 0; this.c.u.value.w = 1.2; J.son.sonar('nota', .9, 1.5, this.pos, .6, true); } } if (fu) this.quemo = 1; if (!this.despierto) { this.altera(true); return; }
    if (this.vida <= 0) { this.muereYa(); return; } if (this.quebrado) return; if (g.tipo === 'golpe' && this.est === 'caza') { const pe = g.pesa || g.barre; if (pe && ab && this.postura.k > .60 && this.postura.sube(PESADO)) { this.quiebra(false, g.p); return; } this.postura.roza((pe ? PESADO : LIVIANO) * (ab ? 1 : .4)); } if (ex && this.vence(g)) return; if (!this.evo && this.vida < VIDA * .55 && this.est !== 'avisa' && this.est !== 'muda' && !['eleva', 'invoca', 'estrella', 'clavada'].includes(this.est)) { this.cambia(); return; }
    if ((g.pesa || g.d >= 42 || (g.perdigon || 0) > .55) && this.aguante <= 0 && this.est === 'caza' && !(this.ata && this.ata.n === 'picada')) { this.aguante = 7; this.va = this.ata = this.cad = this.stab = this.sal = null; this.c.gira = 0; J.enem.suelta(this); this.flojo = .42; this.abre = Math.max(this.abre, 1.15); this.vel.x = d.x * 4.5; this.vel.z = d.z * 4.5; } else if (!(this.pas && this.se && this.se.f)) { /* con la espada clavada no lo corre nadie */ const v = g.tipo === 'golpe' ? .5 + g.f * .32 : g.f * .18; this.vel.x += d.x * v; this.vel.z += d.z * v; }
  }
  // de tanto pegarle a las alas o a las patas, se le vencen: cae y queda abierto un buen rato. Después, por diez segundos, no
  vence(g) {
    if (this.est !== 'caza' || this.tMel > 0) return false; this.mella += g.d; if (this.mella < MELLA * (1 + APRENDE * this.nM)) return false; this.nM++; this.mella = 0; this.tMel = 10; const J = this.J, p = g.p || this.pos; this.hoja.rompe(.7); this.va = this.ata = this.cad = this.stab = this.sal = null; for (const q of this.c.pie) q.ata = null; this.c.gira = 0; J.enem.suelta(this); this.quebrado = true; this.tQu = 0; this.tit.toma(.26); this.flojo = 2.6; this.abre = 2.8; this.entro = 0; this.rec = 1.2; this.vel.x = g.dir.x * 3; this.vel.z = g.dir.z * 3;
    for (const c of g.z === 'ala' ? this.c.capA : this.c.capP) if (Math.random() < .5) this.c.toca(c, g.dir, 3 + Math.random() * 3); J.son.sonar(g.z === 'ala' ? 'ala' : 'hueso2', 1, .7, this.pos, .2); J.son.sonar('campanada', .8, .9, this.pos, .5); J.fx.petalos(p, V(-g.dir.x, .6, -g.dir.z), 18, 3); J.cam.golpe(.3); return true;
  }
  // ---------- postura rota y remates ----------
  // se le va la luz, cae y toca el piso: es la única vez que se lo ve de rodillas
  quiebra(callado, p) { const J = this.J, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); if (this.tiene) return; this.despierto = true; this.hoja.rompe(); this.pas = this.va = this.ata = this.cad = this.stab = this.sal = this.llu = null; this.pila = []; for (const q of this.c.pie) q.ata = null; this.c.gira = 0; J.enem.suelta(this); this.pon('caza'); this.quebrado = true; this.tQu = 0; this.flojo = ABIERTO_P; this.abre = ABIERTO_P + .6; this.entro = 0; this.tit.toma(.26); this.vel.x = -fx * 2.4; this.vel.z = -fz * 2.4; this.nQ++; this.postura.max = POSTURA * (1 + APRENDE * this.nQ); this.harto = 0; if (callado) return; p = p || V(this.pos.x, this.pos.y + 1.2, this.pos.z); J.son.sonar('campanada', 1, .8, this.pos, .7); J.fx.petalos(p, V(-fx, .6, -fz), 18, 3); rompe(J, this, p, this.quien && this.quien.npc && this.quien); }
  vencido() { return this.on && this.quebrado && this.est === 'caza' && this.tQu > .30 && this.flojo > .15; }
  get queda() { return this.flojo; }
  cuantoRemate() { return Math.round(VIDA * REMATE); }
  exponeEscena(rm) { this.J.enem.suelta(this); this.hoja.apaga(); this.va = null; this.rm = rm; this.raiz = true; this.tit.toma(.16); this.pon('escena'); this.vel.x = this.vel.z = 0; this.alt = Math.min(this.alt, .75); }
  expone(rm) { this.exponeEscena(rm); }
  escena_(dt, o) { const r = this.rm; o.v = -1; this.vel.x = this.vel.z = 0; o.altYa = damp(this.alt, .55, 9, dt); o.aletea = .15; o.abiertas = .3; if (!r || r.de.rem !== r) { this.rm = null; this.raiz = false; this.repone(); } }
  remata(q) { this.vida -= q.d; this.c.u.value.w = 1.4; this.J.son.campana(this.pos, 1.3); }
  // si le queda vida, se arranca de ahí de un tirón y vuelve a subir. Con la mitad, además, cambia
  sueltaRemate(q, g) { const J = this.J; this.rm = null; this.raiz = false; if (this.vida <= 0) { this.repone(); this.muereYa(); return; } this.repone(); this.flojo = .5; this.abre = 1.1; this.aguante = 3; this.vel.x = g.dir.x * 6.5; this.vel.z = g.dir.z * 6.5; J.son.sonar('seda', .9, .8, this.pos, .3); if (!this.evo && this.vida < VIDA * .55) this.cambia(); }
  // vuelve a manejar su cuerpo
  repone() { this.quebrado = false; this.flojo = Math.min(this.flojo, .3); this.tit.suelta(this.c); this.pon('caza'); this.fase = 'orbita'; this.tf = .8; }
  sangra(p, d, n, fuerte) { const F = this.J.fx; F.savia(p, d, n); F.petalos(p, d, Math.max(2, n >> 2), 2.8); if (fuerte) F.chorro(p, d, n, 1, .96, .98); }
  // le desviaste el golpe: el manto se le apaga un momento y se le llena la postura
  desviado(k, p, h, por) {
    this.quien = por || null; if (this.uCura && this.J.reloj - this.tCura < .16) { /* lo desviaste un suspiro tarde: tampoco se cura */ this.vida -= this.uCura; this.uCura = this.sor = 0; } this.hoja.destella(1.3);
    const J = this.J, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); this.c.sacude(0, -1, 3 * k); this.c.u.value.w = Math.max(this.c.u.value.w, 1.1); J.son.campana(p, 1.1); J.fx.petalos(p, V(-fx, .5, -fz), 5, 2.4); if (this.est !== 'caza') return;
    if (!this.quebrado && this.postura.sube(k)) { this.quiebra(false, p); return; }
    this.harto = Math.min(5, this.harto + (por && por.ia ? .5 : 1)); this.abre = Math.max(this.abre, .75); if (!this.ata) return; if (!(this.cad && this.cad.length) && Math.random() < (this.evo ? .10 : 0) + .15 * (this.harto - 1)) { /* no se frena: te contesta en rojo */ this.cad = [una(this.ata.A.hoja ? ['luna', 'sentencia', 'aguja', 'cariD'] : ['cariD', 'giro', 'luna', 'abrazo'])]; this.forzado = true; }
    if (this.cad && this.cad.length) { this.ata.t = Math.max(this.ata.t, this.ata.A.t1 * this.ata.A.dur); return; } this.c.gira = 0; this.ata = this.cad = null; J.enem.suelta(this); this.fase = 'orbita'; this.tf = .5; this.flojo = .42; this.abre = 1.35; this.vel.x = -fx * 2.6; this.vel.z = -fz * 2.6;
  }
  muereYa() { const J = this.J; this.ob = null; this.vida = 0; this.hoja.rompe(); this.va = this.pas = this.ata = this.cad = this.stab = this.sal = this.llu = this.pedido = this.tiene = null; this.solto = false; this.pila = []; this.rayos.borrar(); this.c.gira = 0; J.enem.suelta(this); this.pon('despide'); this.movio = this.sono = false; this.y0 = this.alt; this.c.alT = 0; this.c.ptT = 0; this.corto = this.puesta = this.abrio2 = false; this.nA = 0; for (const a of this.anillos) a.apaga(); J.freno(.10); J.cam.golpe(.5); }
  // ---------- un paso ----------
  // mientras la mano viene va a 60 pasos por segundo, como vos: a 20 FPS también tiene que llegar
  update(dt) { const q = this.ata, u = q ? q.t / q.A.dur : 0, n = q && !q.A.hoja && dt > .02 && u > q.A.aviso - .12 && u < q.A.t1 ? Math.min(4, Math.ceil(dt * 60 - .25)) : 1; for (let i = 0; i < n; i++) this.avanza(dt / n); }
  avanza(dt) {
    this.harto = Math.max(0, this.harto - dt * .05); if (this.trab > 0) { this.trab -= dt; if (this.on && !this.muerto) dt *= .3; } this.postura.paso(dt, this.vida / VIDA);
    const J = this.J, j = this.jug; this.flor.update(dt); for (const a of this.anillos) if (a.on) { a.update(dt); this.choca(a); } this.oleada(); this.rayos.update(dt); this.brota(dt); if (this.muerto) { this.fin(dt); return; } if (!this.on) return; this.te += dt; if (this.abre <= 0) this.entro = 0; for (const k in this.en) this.en[k] = Math.max(0, this.en[k] - dt); for (const k of ['abre', 'esp', 'aguante', 'flojo', 'rec', 'quemo', 'enfP', 'tMel']) this[k] = Math.max(0, this[k] - dt);
    const dx = j.pos.x - this.pos.x, dz = j.pos.z - this.pos.z, d = Math.hypot(dx, dz) || .001, ay = Math.atan2(dx, dz), o = { dir: null, v: 0, ty: null, giro: 4, alt: .55, clip: null, rap: false, lento: false, vuela: 0, altera: this.despierto ? 1 : this.tension * .5, feto: 0, ac: 3.2, aletea: 1, abiertas: 1, kAlt: 2.2, cerca: 1 };
    if (!this.fijo && this.despierto) this.mirar(dt, 40, 3.3, .2); this[this.est + '_'](dt, o, d, ay, dx, dz); if (!this.on || this.muerto) return;
    // ---- moverse: flota, así que llega y frena suave ----
    const F = J.mundo.fis, px = this.pos.x, pz = this.pos.z; if (o.v >= 0) { const k = 1 - Math.exp(-dt * o.ac), tx = o.dir ? o.dir[0] * o.v : 0, tz = o.dir ? o.dir[1] * o.v : 0; this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k; } if (o.ty !== null) this.yaw += angDiff(o.ty, this.yaw) * (1 - Math.exp(-o.giro * dt));
    this.pos.y = this.suelo + Math.max(.1, this.alt - .55); F.mover(this.pos, this.vel.x * dt, this.vel.z * dt, .30, 1.7, this.evo === 'patas' ? 1.5 : .45); this.pos.x = topeX(this.J, this.pos.x, 1); this.pos.z = topeZ(this.J, this.pos.z, 1); if (dt > 0) { this.vel.x = lerp(this.vel.x, (this.pos.x - px) / dt, .5); this.vel.z = lerp(this.vel.z, (this.pos.z - pz) / dt, .5); }
    this.suelo = damp(this.suelo, F.piso(this.pos.x, this.pos.z, this.suelo + (this.evo === 'patas' ? 1.3 : .2), .30, .15), 7, dt); this.alt = o.altYa != null ? o.altYa : damp(this.alt, o.alt, o.kAlt, dt); this.pos.y = this.suelo + this.alt - .55 + .035 * Math.sin(this.c.t * 1.15) * (1 - this.ara) * (this.tiene || this.quebrado || this.est === 'escena' ? 0 : 1); this.altK = damp(this.altK, o.altera, 3, dt); this.vue = damp(this.vue, o.vuela, 5, dt); this.ara = damp(this.ara, this.evo === 'patas' && this.c.pt > .3 && this.est !== 'muere' ? 1 : 0, 4, dt); this.feto = damp(this.feto, o.feto, 6, dt);
    // la cáscara lo suelta
    const uk = this.uC.uK.value, qk = this.est === 'quieto' ? 1 : 0; this.uC.uK.value = damp(uk, qk, qk ? 1.5 : 9, dt); this.co.visible = this.uC.uK.value > .02; this.luz.fija(damp(this.luz.k, this.est === 'quieto' ? .8 : .0, 2, dt)); this.poner();
    if (this.quebrado || this.est === 'escena') this.tit.poner(dt, (P, an) => (this.est === 'escena' && this.rm ? poseVictima(this.rm, P, an, this) : posarCuerpo(VENCE, this.tQu, P, an, .25))); else this.c.update(dt, { vuela: this.vue, clip: o.clip, arana: this.ara * (o.clip ? .3 : 1), rapido: o.rap, lento: o.lento }); this.brazos(dt, j); if (this.sor > 0) this.sorbe(dt); this.c.mundo(dt, { altera: this.altK, feto: this.feto, vuela: this.vue, aletea: o.aletea, abiertas: o.abiertas, wx: this.vel.x, wz: this.vel.z, suelo: this.suelo, cerca: o.cerca, prisa: Math.hypot(this.vel.x, this.vel.z) > 4, rosa: this.sor > 0 ? 1 : 0, rojo: this.enRojo, manto: this.abre > 0 ? 0 : 1 }); if (this.abre > 0 && Math.random() < dt * 9) { _a.setFromMatrixPosition(this.per.H[B.chest].matrixWorld); J.fx.petalos(_a, V(0, -.2, 0), 1, 1.1); } if (this.co.visible) { this.uC.uA.value.set(0, .80, -.10).applyMatrix4(this.cs.matrixWorld); _a.setFromMatrixPosition(this.per.H[B.footL].matrixWorld); _b.setFromMatrixPosition(this.per.H[B.footR].matrixWorld); this.uC.uB.value.lerpVectors(_a, _b, .5); }
    if (this.c.pisoS) { J.son.sonar('hueso2', .22, .8 + Math.random() * .4, this.c.pisoS, .08); this.c.pisoS = null; } if (Math.random() < dt * (this.despierto ? 9 : 4)) J.fx.pelusa(_a.set(this.pos.x, this.pos.y + .5, this.pos.z), 1, true);
  }
  // después de la postura y antes de la cabeza: las manos buscan la altura del que tienen enfrente, y la espada lleva el brazo
  brazos(dt, j) {
    const q = this.ata, A = q && q.A; if (q && MANOS[q.n]) { const u = q.t / A.dur, w = smooth(A.t0 - .18, A.t0 - .02, u) * (1 - smooth(A.t1, A.t1 + .16, u)) * (q.n === 'cariD' ? .4 : 1); for (const l of MANOS[q.n]) this.c.alcanza(l, j.pos.y + j.alto * .68, w); }
    const h = q && A.hoja ? q : this.pas; if (h) h.es = h === q && h.u1 > A.t0 - .03 && h.u0 < A.t1 + .05; this.rojos(dt, q); this.hoja.update(dt, this, h); if (h && h === q) this.corta(q);
  }
  // qué está en rojo ahora: la hoja, las manos o la pata. Se apaga apenas pasó el golpe, así el que sigue se lee limpio
  rojos(dt, q) {
    const H = this.per.H, s = this.stab, R = this.rS || (this.rS = [[V(), V()], [V(), V()]]), S = this.rL || (this.rL = []), on = !!(q && q.rojo && q.t < (q.A.t1 + .05) * q.A.dur), pi = !!(s && s.rojo && s.t < .80 * .56 / RAP), ho = on && !!q.A.hoja || this.est === 'estrella' && this.se.t > EST.marca && !this.se.f; this.hoja.ro = ho ? 1 : 0; let p = null; S.length = 0;
    if (ho) p = _a.copy(this.hoja.G).addScaledVector(this.hoja.D, .22); else if (on) { this.per.root.updateMatrixWorld(true); for (const l of MANOS[q.n] || ['L', 'R']) { const T_ = R[S.length]; _b.setFromMatrixPosition(H[B['fore' + l]].matrixWorld); _c.setFromMatrixPosition(H[B['fing' + l]].matrixWorld); T_[0].copy(_b).lerp(_c, .22); T_[1].copy(_c).addScaledVector(_d.subVectors(_c, _b).normalize(), .62); S.push(T_); } p = _a.copy(S[0][1]); if (S[1]) p.lerp(S[1][1], .5); } else if (pi) { const c = this.c.capP[s.i * 2 + 1]; R[0][0].copy(c.a).lerp(c.b, .35); R[0][1].copy(c.b).addScaledVector(_d.subVectors(c.b, c.a).normalize(), .25); S.push(R[0]); p = _a.copy(c.b).lerp(c.a, .3); }
    /* sin espada no alcanza con las manos: se enciende todo. Con la Aguja un poco, que la hoja te apunta y casi no se ve */ this.enRojo = on && !ho || pi ? .85 : ho && q && q.n === 'aguja' ? .55 : 0; this.bra.update(dt, on && !ho || pi, S, p);
  }
  poner() { const r = this.per.root; r.position.set(this.pos.x, this.pos.y, this.pos.z); r.rotation.y = this.yaw; }
  // ---------- estados ----------
  quieto_(dt, o, d) { const J = this.J, j = this.jug; o.alt = 1.45; o.lento = true; if (this.fijo) return; if (!j.muerto && !this.nov) { if (d < 5.2) this.enoja(dt * lerp(.62, .10, sat((d - 1) / 4.2)) * (j.agacha.x > .5 ? .7 : 1)); if (d < .9) this.enoja(1); } if (this.tension >= 1) { this.altera(false); return; } this.tension = Math.max(0, this.tension - dt * .035); }
  // no se teletransporta: sube, abre los brazos y viene
  alza_(dt, o, d, ay) { const u = this.te / 1.15; o.alt = 1.95; o.kAlt = 3.5; o.ty = ay; o.giro = 3; o.clip = ['muda', .60 + .25 * sat(u)]; o.lento = u < .5; if (u >= 1) this.empieza(); }
  // se deshace acá y se arma allá. La imagen se dobla en el lugar donde va a aparecer
  avisa_(dt, o, d, ay) {
    if (this.ob) this.te += dt * .8; const J = this.J, j = this.jug, t = this.te, u = this.c.u.value; o.alt = this.movio ? .62 : 1.5; if (t < .42) { u.z = smooth(.05, .42, t); this.c.fuerza = 1 + 1.4 * u.z; if (Math.random() < dt * 40) J.fx.pelusa(this.pos, 1); return; }
    if (!this.movio) { this.movio = true; this.hoja.apaga(); J.fx.petalos(_a.copy(this.pos).setY(this.pos.y + 1), V(0, .4, 0), 14, 2.6); const p = this.frente(j); this.pos.x = p[0]; this.pos.z = p[1]; this.suelo = J.mundo.fis.piso(p[0], p[1], j.pos.y + .3, .3, .15); this.alt = .62; this.vel.x = this.vel.z = 0; this.yaw = Math.atan2(j.pos.x - p[0], j.pos.z - p[1]); this.c.czOk = false; J.son.sonar('dobla', 1.1, 1.05, this.pos, .5); }
    o.altYa = .62; o.ty = Math.atan2(j.pos.x - this.pos.x, j.pos.z - this.pos.z); o.giro = 12; if (t < 1.42) { u.z = t < 1.22 ? 1 : 1 - smooth(1.22, 1.42, t); this.c.fuerza = 1.2 + 2.6 * smooth(.42, 1.2, t); if (!this.sono && t > 1.20) { this.sono = true; J.son.sonar('aparece', 1.1, 1, this.pos, .5); this.tem(.35); J.fx.pelusa(this.pos, 16); } return; }
    // un instante mirándote, y recién ahí
    u.z = 0; this.c.fuerza = damp(this.c.fuerza, 1, 4, dt); if (t > 2.0) { this.sono = false; this.c.fuerza = 1; this.empieza(); if (d < 2.6) this.encadena(this.evo === 'patas' || Math.random() < .4 ? ['luna', 'lunaL'] : ['cariR', 'cariL'], ay); }
  }
  frente(j) { const R = this.J.enem.ruta, y = j.yaw; for (const r of [1.7, 1.5, 2.1]) for (const a of [0, .4, -.4, .9, -.9, 1.5, -1.5, 3.1]) { const x = j.pos.x + Math.sin(y + a) * r, z = j.pos.z + Math.cos(y + a) * r; if (!fuera(this.J, x, z, 1.5) && R.libre(x, z, .32)) return [x, z]; } return [j.pos.x + Math.sin(y) * 1.6, j.pos.z + Math.cos(y) * 1.6]; }
  empieza() { this.pon('caza'); this.fase = 'orbita'; this.tf = .35; }
  regresa_(dt, o) { const h = this.hacia(dt, this.casa, .25); this.c.alT = this.c.ptT = 0; this.evo = null; o.alt = 1.45; if (h) { o.dir = h; o.v = 2.2; o.ty = null; } else { o.ty = this.casaY; if (this.te > 2) { this.despierto = false; this.tension = 0; this.vida = VIDA; this.nQ = this.nM = 0; this.postura.cero(POSTURA); this.pon('quieto'); } } }
  caza_(dt, o, d, ay, dx, dz) {
    const J = this.J, j = this.jug; if (j.muerto || this.nov) { this.calmar(); return; } if (this.quebrado) { this.tQu += dt; o.v = -1; this.vel.x *= Math.exp(-dt * 5); this.vel.z *= Math.exp(-dt * 5); o.altYa = damp(this.alt, .55, 7, dt); o.aletea = .15; o.abiertas = .3; if (this.flojo <= 0) this.repone(); return; } if (this.flojo > 0) { o.v = -1; this.vel.x *= Math.exp(-dt * 4); this.vel.z *= Math.exp(-dt * 4); o.ty = ay; o.alt = this.evo === 'patas' ? this.flojo > .5 ? .80 : 1.2 : .7; o.kAlt = 5; o.aletea = .3; o.clip = ['cariD', .15]; return; }
    if (!this.ata && !this.stab && !this.sal) { if (j.cine) { this.va = null; this.espera(o, d, ay, dx, dz); return; } if (!this.va && this.divino(dt, d)) return; }
    if (this.ata) { this.atacando(dt, o, d, ay); return; } if (this.stab) { this.clavando(dt, o, d, ay); return; } if (this.sal) { this.saltando(dt, o, d, ay); return; } if (this.va) { this.acomete(dt, o, d, ay); return; } if (this.evo === 'alas') { this.volando(dt, o, d, ay, dx, dz); return; } if (this.evo === 'patas') { this.trepando(dt, o, d, ay, dx, dz); return; }
    // al que sale corriendo no lo persigue: se deshace y se le aparece adelante
    if (this.ob && !this.evo && this.ob.corre && d > 2.6 && (this.tApa = (this.tApa ?? 1.5) - dt) <= 0) { this.tApa = 3.5 + Math.random() * 3; this.movio = this.sono = false; this.pon('avisa'); return; }
    this.tf -= dt; o.alt = .60; o.ty = ay; o.giro = 6;
    // recién atacó: queda bajo, casi quieto y sin luz. Es el momento de pegarle
    if (this.abre > .15) { o.alt = .48; o.v = 0; o.lento = true; this.fase = 'orbita'; this.tf = Math.max(this.tf, .3); return; }
    // da vueltas de costado, sin mover los pies, y de golpe entra
    if (this.fase === 'orbita') { const r = d < 2.9 ? -1 : d > 4.2 ? 1 : 0, s = this.lado, x = dx / d * r + dz / d * s, z = dz / d * r - dx / d * s, l = Math.hypot(x, z) || 1; o.dir = [x / l, z / l]; o.v = 4.3; o.vuela = .25; if (Math.random() < dt * .35) this.lado *= -1; if (this.tf <= 0 && this.tocaA(d)) { const r = Math.random(); if (this.enfP <= 0 && d < 5.5 && r < .22) { this.enfP = 6; this.ataca('palma', ay, o); return; } if (this.en.agu <= 0 && d > 3.4 && d < 7.2 && this.ve && r < .52) { this.busca(Math.random() < .6 ? ['aguja', 'luna'] : ['aguja'], 2); return; } if (d > 2.5 && d < 4.6 && this.ve && r < .64) { this.ataca('abrazo', ay, o); return; } this.busca(una(Math.random() < .56 ? ESPADA : CADENAS), 3); return; } if (d > 7) this.busca(una(Math.random() < .5 ? ESPADA : CADENAS), 3); return; }
    this.fase = 'orbita';
  }
  // ya decidió con qué te va a buscar (va). Se acerca y lo suelta apenas le da la distancia; si es con la espada, la saca en el camino
  busca(L, t) { this.va = L; this.tVa = t; if (L.includes('aguja')) this.en.agu = 5 + Math.random() * 4; }
  acomete(dt, o, d, ay) {
    const j = this.jug, A = ATA[this.va[0]], R = A.dd || 1.9, al = this.evo === 'alas', h = this.hacia(dt, j.pos, 1.15); this.tVa -= dt; o.ty = ay; o.giro = 7; o.alt = this.evo === 'patas' ? 1.2 : A.hoja ? .72 : .5; o.kAlt = al ? 3.8 : 3.2; if (A.hoja) this.hoja.saca(this);
    if (h && d > R * .84) { o.dir = h; o.v = d < R + .5 ? 5.2 : al ? 9.4 : 8.6; o.ac = 5; o.vuela = d > R + 1 ? 1 : .3; if (d > 3 && !A.hoja) o.ty = Math.atan2(h[0], h[1]); }
    if (d < R && Math.abs(angDiff(ay, this.yaw)) < .7 && Math.abs(j.pos.y - this.suelo) < 1.4 && this.alt < 1.7) { const L = this.va; this.va = null; this.encadena(L, ay); } else if (this.tVa <= 0) { this.va = null; this.nR = this.forzado = false; this.J.enem.suelta(this); this.fase = 'orbita'; this.tf = .5; this.tv2 = 0; }
  }
  encadena(L, ay) { this.cad = L.slice(1); this.ataca(L[0], ay, {}); }
  // ¿este va en rojo? Algo de azar y mucho de cómo venís: cada desvío seguido lo harta más. Después de uno rojo viene uno que sí se desvía,
  // salvo cuando ya cambió
  enrojece(n) { const R = ROJOS[n], f = this.forzado; this.forzado = false; if (!R) return false; if (f) return true; if (this.nR) return !!this.evo && Math.random() < .22; return Math.random() < Math.min(.92, ((this.evo ? this.vida < VIDA * .3 ? .34 : .28 : .17) + .24 * this.harto) * R.p); }
  // el aviso: destello, sonido y un golpecito en la mano
  avisaRojo(k = 1) { const J = this.J; this.harto = 0; this.bra.avisa(); J.son.sonar('rojo', 1, k, this.pos, .3); if (!this.ob) { vibra(J, 34); if (!J.op.vioRojo) { J.poner('vioRojo', true); J.ui.aviso('En rojo no se desvía ni se cubre: rodá', 3600); } } }
  ataca(n, ay) {
    const J = this.J, A = ATA[n], q = this.ata = { n, A, t: 0, yaw: ay, dio: false, k: n + (this.nAt = (this.nAt || 0) + 1), u0: 0, u1: 0, real: 0 }, T_ = A.c ? A.c * A.dur : 0; q.rojo = this.enrojece(n);
    // carga: cuánto se demora con el golpe armado. En rojo, lo que falte para que se vea venir; y al salir de un rojo a veces te hace esperar
    const ca = q.rojo ? Math.max(0, PLAZO[this.evo ? this.vida < VIDA * .3 ? 2 : 1 : 0] - T_) + Math.random() * RESTO : this.nR && Math.random() < .32 ? .16 + Math.random() * .16 : 0; q.tb = A.aviso * .92 * A.dur; q.fr = q.tb / (q.tb + ca); q.toca = T_ ? T_ + ca : 0; q.lejos = this.nR ? 1.6 : 0; if (q.rojo) this.avisaRojo(A.hoja ? 1 : 1.12); if (ATA[n].hoja) this.hoja.saca(this); if (n === 'palma') J.son.sonar('dobla', .6, 1.2, this.pos, .4); if (n === 'picada') { this.ata.x0 = this.pos.x; this.ata.z0 = this.pos.z; this.ata.a0 = this.alt; }
  }
  atacando(dt, o, d, ay) {
    const J = this.J, j = this.jug, q = this.ata, A = q.A, u0 = q.t / A.dur; q.real += dt; q.t += dt * (q.t < q.tb ? q.fr : 1); const u = q.t / A.dur; q.u0 = u0; q.u1 = u; o.clip = [q.n, sat(u)]; o.rap = true; /* de cerca baja: si no, le pasa por arriba a todo el mundo */ o.alt = this.evo === 'patas' ? A.hoja ? 1.06 : 1.0 : q.n === 'palma' ? (u < .5 ? 1.35 : .55) : q.n === 'sentencia' && u < .5 ? .95 : A.hoja ? .52 : .33; o.kAlt = q.n === 'palma' && u > .5 ? 14 : q.n === 'sentencia' ? 9 : 7; if (u < A.aviso) { q.yaw = ay; o.ty = ay; o.giro = 10; } else { /* se decide una sola vez: a dónde vas a estar cuando llegue, y cuánto tiene que avanzar para eso */ if (q.av === undefined) { const t = ((A.t0 + A.t1) * .5 - A.aviso) * A.dur * (A.hoja ? .5 : 1), x = j.pos.x + j.vel.x * t - this.pos.x, z = j.pos.z + j.vel.z * t - this.pos.z, l = Math.hypot(x, z); if (l > .5) q.yaw = ay + clamp(angDiff(Math.atan2(x, z), ay), -.6, .6); q.av = A.hoja ? clamp(l - 1.75, q.n === 'aguja' ? 3 : .3, A.av + .6 + q.lejos) : clamp(l - .70, .2, A.av + 1.3 + q.lejos * .6); } o.ty = q.yaw; o.giro = u < A.t0 ? 14 : 0; } o.v = -1; o.vuela = 0;
    if (q.n === 'picada') { this.cayendo(q, u, o, j); } else { /* llega antes de que pase la mano, no después */ const f = lerp(A.t0, A.t1, .5) - A.aviso, w = u > A.aviso && u < A.aviso + f ? Math.sin(Math.PI * (u - A.aviso) / f) : 0, sp = Math.min({ aguja: 38, abrazo: 36 }[q.n] || 22, w * (q.av || 0) * 1.57 / (f * A.dur)), fr = d < (A.hoja ? 1.5 : .72) && Math.abs(angDiff(ay, this.yaw)) < 1 ? 0 : 1; if (q.n === 'aguja' && u > .44 && u < .68) o.vuela = .7; this.vel.x = Math.sin(q.yaw) * sp * fr; this.vel.z = Math.cos(q.yaw) * sp * fr; }
    if (q.n === 'giro') this.c.gira = u < .36 ? 0 : u < .84 ? (u - .36) / .48 * 12.566 : 0; if (A.hoja) this.filo(q, u0, u); else if (u0 < A.t0 && u >= A.t0) { J.son.sonar(q.n === 'picada' ? 'ala' : 'seda', q.n === 'giro' ? 1 : .8, q.n === 'cariD' ? .8 : 1, this.pos, .15); if (q.n === 'giro') J.son.sonar('seda', .8, .8, this.pos, .15); }
    if (q.n === 'palma') { if (u0 < .60 && u >= .60) { _a.set(this.pos.x + Math.sin(this.yaw) * .7, this.suelo, this.pos.z + Math.cos(this.yaw) * .7); this.onda.lanzar(_a, 6.5, 9.5, { d: A.d, f: A.f }); J.son.sonar('golpeB', 1, .6, _a, .5); J.son.sonar('nota', .8, .5, _a, .6, true); this.tem(.5); J.fx.polvo(_a, 14, 1.4); } } else if (!A.hoja && u > A.t0 - .02 && u < A.t1 + .02 && !q.dio) this.pegar(q);
    if (u >= 1 || q.rojo && u > A.t1 + .10 && q.sigue !== false) {
      this.c.gira = 0; let nx = this.cad && this.cad.shift(); this.nR = q.rojo; /* rodaste el rojo: te está esperando con otro */ if (q.rojo && !nx && q.sigue === undefined) { q.sigue = Math.random() < (this.evo ? .92 : .74); if (q.sigue) nx = d > 3.8 ? 'aguja' : una(ROJOS[q.n].sigue); else if (u < 1) return; }
      this.ata = null; if (nx && d < (ATA[nx].dd || 2.6) + (q.rojo ? 2 : .8) && !j.muerto) { this.ataca(nx, ay); return; } this.nR = this.forzado = false; this.cad = null; J.enem.suelta(this); this.fase = 'orbita'; this.tf = this.evo ? .20 + Math.random() * .38 : .30 + Math.random() * .5; this.rec = q.n === 'picada' ? 1.4 : .3; this.abre = { picada: 1.4, palma: 1.05, giro: 1.2, abrazo: 1.2, sentencia: 1.5, aguja: 1.35 }[q.n] || 1.1; this.tv2 = 0; }
  }
  pegar(q) {
    const J = this.J, H = this.per.H; this.per.root.updateMatrixWorld(true); const yw = this.yaw, fx = Math.sin(yw), fz = Math.cos(yw); let h = null, dir = V(fx, 0, fz); for (const l of q.n === 'cariR' ? ['R'] : q.n === 'cariL' ? ['L'] : ['L', 'R']) { _a.setFromMatrixPosition(H[B['fore' + l]].matrixWorld); _b.setFromMatrixPosition(H[B['fing' + l]].matrixWorld); h = h || this.barrer(q, l, _a, _b, .15); if (h && q.n.startsWith('cari') && q.n !== 'cariD') { const s = l === 'R' ? 1 : -1; dir = V(fx * .6 + fz * s * .8, 0, fz * .6 - fx * s * .8); } }
    if (!h && q.n === 'picada') { _a.setFromMatrixPosition(H[B.hips].matrixWorld); _b.setFromMatrixPosition(H[B.neck].matrixWorld); h = this.barrer(q, 'c', _a, _b, .22); } if (!h) return; q.dio = true; if (q.n === 'giro') { _a.copy(this.jug.pos).sub(this.pos).setY(0).normalize(); dir = _a.clone(); } if (this.jug.herir({ d: q.A.d, dir, f: q.A.f, p: h.p, de: this, z: h.z, rojo: q.rojo })) { J.fx.petalos(h.p, dir, 5, 2); J.son.sonar('nota', .7, .75, h.p, .5, true); if (!this.ob) this.cura(); }
  }
  // te conectó: se lleva algo tuyo. Solo con vos (con los demás no), y solo si entró de verdad
  cura() {
    const J = this.J; if (this.vida <= 0 || this.vida >= VIDA) return; this.uCura = Math.min(VIDA * CURA, VIDA - this.vida); this.tCura = J.reloj; this.vida += this.uCura; this.c.u.value.w = Math.max(this.c.u.value.w, .9); J.son.sonar('nota', .55, 1.5, this.pos, .7, true); this.sor = .70;
  }
  // un hilo de luz lila que va de tu pecho al de él, y le llega blanca
  sorbe(dt) {
    this.sor -= dt; const J = this.J, j = J.jug, A = _a.set(j.pos.x, j.pos.y + j.alto * .66, j.pos.z), C = _b.setFromMatrixPosition(this.per.H[B.chest].matrixWorld), k = sat(this.sor / .25), x = C.x - A.x, y = C.y - A.y, z = C.z - A.z, l = Math.hypot(x, z) || 1; for (let i = 0; i < 5; i++) { const s = Math.random(), h = Math.sin(s * 3.1416), a = Math.sin(this.te * 9 + s * 7) * .22 * h, r = .05; J.fx.mas(A.x + x * s - z / l * a + (Math.random() - .5) * r, A.y + y * s + h * .85 + (Math.random() - .5) * r, A.z + z * s + x / l * a + (Math.random() - .5) * r, x * 1.6, y * 1.6 + (.5 - s) * 4.2, z * 1.6, .74 + .26 * s, .46 + .50 * s, 1, k, .045 + .040 * Math.random(), .28, { k: 1 }); } if (Math.random() < dt * 14) J.fx.petalos(C, _c.set(x, y, z).normalize(), 1, 1.4);
  }
  // ---------- la espada ----------
  // lo que suena y lo que deja en cada momento del golpe
  filo(q, u0, u) {
    const J = this.J, A = q.A, en = (t) => u0 < t && u >= t, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); if (en(A.t0 - .05)) J.son.sonar('tajoL', q.n === 'sentencia' ? 1 : .85, { luna: 1, lunaL: 1.12, sentencia: .78, aguja: 1.3 }[q.n], this.pos, .25);
    if (q.n === 'aguja' && en(.36)) { const p = this.hoja.punta(_a); J.fx.mas(p.x, p.y, p.z, 0, 0, 0, 1, .97, .99, .95, .55, .16, { cr: 1.5 }); J.son.sonar('nota', .7, 2, p, .4, true); this.hoja.destella(1); }
    if (q.n === 'sentencia' && en(.60)) { /* la línea sigue por el piso: luz que brota hasta el doble de lejos que la hoja */ const p = this.pos, y = this.suelo; for (let i = 0; i < 6; i++) this.pila.push({ t: .04 + i * .07, x: p.x + fx * (2.3 + i * 1.05), z: p.z + fz * (2.3 + i * 1.05), r: .55, aviso: .28, d: 24, chico: true }); for (const r of [1.4, 2.6, 3.8]) J.fx.polvo(_a.set(p.x + fx * r, y, p.z + fz * r), 6, 1.2); J.fx.petalos(_a.set(p.x + fx * 3, y + .3, p.z + fz * 3), V(0, 1, 0), 12, 3); J.son.sonar('clava', .9, 1.1, _a, .4); J.son.sonar('golpeB', .9, .7, _a, .2); this.tem(.45); }
  }
  // lo que la hoja barrió en este cuadro: una sola vez a cada uno, sea quien sea. Una pared la frena
  corta(q) {
    const J = this.J, H = this.hoja, A = q.A, p = this.pos, S = q.S || (q.S = new Set()); if (!H.nP || q.u1 < A.t0 || q.u0 > A.t1) return; const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), s = A.lado, dir = V(fx * (s ? .6 : 1) + fz * s * .8, A.lado || q.n === 'aguja' ? 0 : -.35, fz * (s ? .6 : 1) - fx * s * .8);
    const toca = (C, ex) => { for (let i = 0; i < H.nP; i++) for (const c of C) if (segSeg(H.P[i].a, H.P[i].b, c.a, c.b, _o) < (c.r + .06 + ex) ** 2) return { p: V(_o.x, _o.y, _o.z), z: c.z }; return null; }, da = (h) => ({ d: A.d, dir: dir.clone(), f: A.f, p: h.p, de: this, z: h.z, pesa: A.d >= 44, rojo: q.rojo }), luce = (h) => { J.fx.petalos(h.p, dir, 6, 2.6); J.son.sonar('nota', .8, .63, h.p, .5, true); H.destella(.7); };
    const j = J.jug; if (!S.has(j) && !j.muerto && !j.cine && Math.hypot(j.pos.x - p.x, j.pos.z - p.z) < 5.6) { const h = toca(J.cajas.L, q.rojo ? 0 : alcanceDesvio(j, this)); if (h && ven(J, p, j.pos, 1.3, 1)) { S.add(j); if (!this.ob) q.dio = true; if (j.herir(da(h))) { luce(h); this.cura(); } } }
    losDe(J, p.x, p.z, 5.2, (o) => { if (S.has(o) || o.cu.cine) return; const h = toca(o.cajas(), q.rojo ? 0 : alcanceDesvio(o.cu, this)); if (!h || !ven(J, p, o.pos, 1.3, 1)) return; S.add(o); if (o.cu === this.ob) q.dio = true; if (o.recibeInf(da(h))) luce(h); });
    for (const e of J.enem.L) if (e !== this && e.on && !e.humano && !S.has(e) && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 4.6) { const h = toca(e.cajas(), 0); if (h) { S.add(e); e.golpear({ d: A.d * 1.5, z: h.z, dir: dir.clone(), f: A.f, p: h.p, tipo: 'golpe', arma: 'hoja', pesa: A.d >= 44 }); } }
  }
  // lo que toca una onda o un aro cuando pasa: a todos por igual. El que va por el piso se salta, el alto se pasa agachado, rodar sirve
  // para cualquiera, y una pared los frena
  choca(o) {
    if (!o.on || !o.d) return; const J = this.J, j = J.jug, M = J.mundo, p = o.p, G = .45, y = o.alto || .40; losDe(J, p.x, p.z, o.r + G, (h, x, z, l) => { if (l < o.r - G || o.S.has(h) || h.cu.trepa || !h.cu.suelo && !o.alto || libra(o, h.cu, M) || !ven(J, p, h.pos, y, y)) return; o.S.add(h); h.recibeInf({ d: o.d, dir: V(x / (l || 1), .1, z / (l || 1)), f: o.f, p: V(h.pos.x, h.pos.y + (o.alto || .4), h.pos.z), de: this, z: o.alto ? 'pecho' : 'pierna', nopara: true }); });
    if (o.dio) return; const dx = j.pos.x - p.x, dz = j.pos.z - p.z, d = Math.hypot(dx, dz) || 1; if (Math.abs(d - o.r) > G || j.trepa || libra(o, j, M) || !ven(J, p, j.pos, y, y)) return; o.dio = true; j.herir({ d: o.d, dir: V(dx / d, .1, dz / d), f: o.f, p: V(j.pos.x, j.pos.y + (o.alto || .4), j.pos.z), de: this, z: o.alto ? 'aro' : 'onda', nopara: true });
  }
  // ---------- se encoge y le sale algo de la espalda ----------
  // e: qué le sale, si ya está decidido
  cambia(e) { const J = this.J, r = Math.random(); this.sera = e || (this.pide !== 'azar' ? this.pide : r < .40 ? 'alas' : r < .75 ? 'patas' : 'nada'); this.va = this.ata = this.cad = this.stab = this.sal = null; this.c.gira = 0; J.enem.suelta(this); this.hoja.guarda(); this.pon('muda'); this.abrio = false; this.nA = 0; J.son.sonar('muda', 1, 1, this.pos, .4); }
  // las alas y las patas no crecen: revientan. Junta fuerza hecho un ovillo (dos aros se cierran desde donde va a llegar), un instante
  // de nada, y sale todo de golpe
  muda_(dt, o, d, ay) {
    const J = this.J, t = this.te, ex = this.sera !== 'nada', T1 = ex ? BROTE.T : 1.40, u = t < T1 ? t / T1 * .62 : .62 + (t - T1) / (ex ? 1.15 : .85) * .38, ca = ex && t > T1 - .16 && t < T1; o.clip = ['muda', sat(u)]; o.lento = u < .45; o.rap = u > .6; o.alt = u < .62 ? ex ? 1.10 : .85 : ex ? 1.85 : 1.5; o.kAlt = u < .62 ? 3 : 6; o.ty = ay; o.giro = 2; if (ex) { o.v = -1; this.vel.x *= Math.exp(-dt * 6); this.vel.z *= Math.exp(-dt * 6); } this.c.fuerza = ca ? .6 : 1 + (ex ? 2.3 : 1.6) * smooth(.15, .6, u) * smooth(1, .75, u); if (!ca) this.c.u.value.w = Math.max(this.c.u.value.w, .5 * smooth(.3, .62, u) * smooth(.8, .64, u));
    if (ex && !this.abrio) {
      const q = BROTE.aires[this.nA]; if (q && t > q[0]) { const n = this.nA++; _a.set(this.pos.x, this.suelo, this.pos.z); (n ? this.flor.ar : this.onda).entra(_a, BROTE.R, q[1], .8 + .4 * n); J.son.sonar('seda', .7 + .2 * n, .55 + .25 * n, this.pos, .6); this.tem(.10 + .10 * n); if (!n && !J.op.vioBrote) { J.poner('vioBrote', true); J.ui.aviso('Se está por partir: alejate, rodá justo o ponete atrás de algo', 3600); } }
      if (!ca) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 6, x = Math.sin(a), z = Math.cos(a); J.fx.mas(this.pos.x + x * r, this.suelo + .2 + Math.random() * 1.6, this.pos.z + z * r, -x * r * 1.9, .3 + Math.random() * .6, -z * r * 1.9, 1, .97, .98, .85, .017, .48, { k: 1 }); }
    }
    if (!this.abrio && t > T1) { this.abrio = true; this.evo = this.sera; J.son.divina(2); if (ex) this.parte(); else { J.son.sonar('abre', 1, .8, this.pos, .5); J.cam.golpe(.6); } _a.setFromMatrixPosition(this.per.H[B.chest].matrixWorld); J.fx.petalos(_a, V(-Math.sin(this.yaw), .5, -Math.cos(this.yaw)), 26, 3.4); J.fx.pelusa(this.pos, 24); }
    if (u >= 1) { this.c.fuerza = 1; this.c.brusco = false; this.empieza(); this.vz = 0; }
  }
  // todo lo que juntó, para afuera, y con eso las alas o las patas. Corre como el estallido de la flor y se esquiva igual
  parte() {
    const J = this.J, p = V(this.pos.x, this.suelo, this.pos.z); this.c.brusco = true; if (this.evo === 'alas') this.c.alT = 1; else this.c.ptT = 1; this.flor.estalla(BROTE.R, { p, sola: true, v: BROTE.v }); this.ola = { yo: false, S: new Set(), R: BROTE.R, d: 48, m: 8, e: 170, cae: .55, k: .55 };
    J.son.sonar('explosion', .8, 1.15, p, .6); J.son.sonar('campanada', 1, .75, p, .7); J.son.sonar('arranca', 1.1, .7, p, .3); J.son.sonar('abre', 1, .85, p, .6); J.son.sonar('golpeB', 1, .6, p, .3); this.c.u.value.w = 1.6; { const d = Math.hypot(J.jug.pos.x - p.x, J.jug.pos.z - p.z); J.cam.golpe(.30 + .55 * smooth(20, 3, d)); } this.sus(.8); this.fre(.08); J.esc.ruido(p, 30);
  }
  // ---------- alas: gira alto y se tira ----------
  volando(dt, o, d, ay, dx, dz) {
    const J = this.J, j = this.jug; this.tf -= dt; this.tv2 = (this.tv2 || 0) + dt; o.ty = ay; o.giro = 5; if (this.rec > 0 || this.abre > .15) { o.alt = .75; o.aletea = .5; return; } o.alt = 2.75 + .25 * Math.sin(this.te * 1.3); o.kAlt = 1.7; o.vuela = .35; const s = this.lado, r = d < 4.2 ? -1 : d > 6 ? 1 : 0, x = dx / d * r + dz / d * s, z = dz / d * r - dx / d * s, l = Math.hypot(x, z) || 1; o.dir = [x / l, z / l]; o.v = 6.2; if ((this.tAl = (this.tAl || 0) - dt) <= 0) { this.tAl = .72; J.son.sonar('ala', .5, .9 + Math.random() * .2, this.pos, .15); } if (Math.random() < dt * .3) this.lado *= -1;
    if (this.tv2 > .6 + (this.esp2 || 0) && this.alt > 2.0 && d < 9 && this.tocaA(Math.min(d, 6))) { this.esp2 = Math.random() * .7; this.tv2 = 0; const r = Math.random(); if (r < .42) this.ataca('picada', ay); else if (r < .56) this.ataca('palma', ay); else this.busca(this.en.agu <= 0 && r > .82 ? ['aguja', 'luna'] : una(ESPADA), 3); }
  }
  cayendo(q, u, o, j) { const A = q.A; if (u < A.aviso) { q.tx = j.pos.x + j.vel.x * .22; q.tz = j.pos.z + j.vel.z * .22; o.altYa = lerp(q.a0, q.a0 + .45, smooth(0, A.aviso, u)); this.vel.x *= .9; this.vel.z *= .9; q.x0 = this.pos.x; q.z0 = this.pos.z; o.abiertas = 1; o.aletea = 1.6; } else if (u < A.t1) { const k = (u - A.aviso) / (.52 - A.aviso), e = Math.min(1, k); const dx = q.tx - q.x0, dz = q.tz - q.z0, l = Math.hypot(dx, dz) || 1, T_ = (.52 - A.aviso) * A.dur, v = Math.min(17, l / T_); const f = k < 1 ? 1 : Math.max(0, 1 - (k - 1) * 1.2) * .55; this.vel.x = dx / l * v * f; this.vel.z = dz / l * v * f; o.altYa = lerp(q.a0 + .45, .42, e * e); o.abiertas = .25; o.aletea = 0; o.vuela = 1; if (!q.piso && k >= 1) { q.piso = true; this.J.fx.polvo(this.pos, 12, 1.2); this.tem(.3); } } else { o.alt = .6; this.vel.x *= .92; this.vel.z *= .92; o.abiertas = .8; } }
  // ---------- patas: el cuerpo cuelga y las patas mandan ----------
  trepando(dt, o, d, ay, dx, dz) {
    const J = this.J, j = this.jug; if (this.abre > .15) { o.alt = .92; o.v = 0; o.ty = ay; o.giro = 3; o.lento = true; return; } this.tf -= dt; o.alt = 1.28 + .05 * Math.sin(this.te * 2.1); o.kAlt = 4; o.ty = ay; o.giro = 4.5; const puede = this.tocaA(d); if (d > 2.7) { o.dir = [dx / d, dz / d]; o.v = 6.6; o.ac = 5; } else if (d < 1.8) { o.dir = [-dx / d, -dz / d]; o.v = 2.4; } else { const s = this.lado; o.dir = [dz / d * s, -dx / d * s]; o.v = 2.0; if (Math.random() < dt * .4) this.lado *= -1; }
    if (this.tf <= 0 && puede) { if (d > 3.2 && d < 6.8 && Math.random() < dt * 2.2) { this.sal = { t: 0, x0: this.pos.x, z0: this.pos.z, a0: this.alt, dio: false }; J.son.sonar('dobla', .5, 1.5, this.pos, .2); return; } if (this.en.agu <= 0 && d > 3.6 && d < 7 && Math.random() < dt * 1.3) { this.busca(['aguja', 'luna'], 2); return; } if (d < 3.1) { if (Math.random() < .5) this.stab = { n: 3 + (Math.random() * 2 | 0), t: 0, i: Math.random() < .5 ? 0 : 1 }; else this.busca(una(ESPADA), 1.6); return; } }
  }
  // clava las patas de adelante, una y otra: la que se levanta avisa dónde va a caer
  clavando(dt, o, d, ay) {
    const J = this.J, j = this.jug, q = this.stab, P = this.c.pie[q.i], D = .56 / RAP, u0 = q.t / D; if (!q.ya) { q.ya = true; q.rojo = q.n === 1 && this.enrojece('pata'); if (q.rojo) this.avisaRojo(1.2); } q.t += dt * (q.rojo && u0 < .42 ? .30 : 1); const u = q.t / D; o.alt = 1.22; o.ty = ay; o.giro = 3; o.dir = d > 2.4 ? [Math.sin(ay), Math.cos(ay)] : null; o.v = d > 2.4 ? 2.2 : 0; if (!P.ata) P.ata = P.p.clone(); if (u < .46) { q.x = j.pos.x + j.vel.x * .10; q.z = j.pos.z + j.vel.z * .10; const e = Math.hypot(q.x - this.pos.x, q.z - this.pos.z), m = Math.min(e, 2.5); q.x = this.pos.x + (q.x - this.pos.x) / (e || 1) * m; q.z = this.pos.z + (q.z - this.pos.z) / (e || 1) * m; }
    const y0 = J.mundo.fis.piso(q.x, q.z, j.pos.y + .2, .2, .05); if (u < .58) { _a.set(lerp(q.x, this.pos.x, .22), this.suelo + 2.25, lerp(q.z, this.pos.z, .22)); P.ata.lerp(_a, 1 - Math.exp(-dt * 19)); } else { const k = sat((u - .58) / .12), a = P.ata.clone(); P.ata.lerp(_b.set(q.x, y0 - .06, q.z), k >= 1 ? 1 : k * .75); if (!q.dio && u < .86) { const ex = q.rojo ? 0 : alcanceDesvio(j, this); for (const c of this.ob ? this.ob.dueno.cajas() : J.cajas.L) if (segSeg(a, P.ata, c.a, c.b, _o) < (c.r + .12 + ex) ** 2) { q.dio = true; _c.set(j.pos.x - this.pos.x, 0, j.pos.z - this.pos.z).normalize(); const h = V(_o.x, _o.y, _o.z); if (j.herir({ d: q.rojo ? 30 : 23, dir: _c.clone(), f: 4.5, p: h, de: this, z: c.z, rojo: q.rojo })) { J.son.sonar('nota', .6, .75, P.ata, .5, true); if (!this.ob) this.cura(); } break; } } }
    if (u0 < .70 && u >= .70) { J.son.sonar('hueso2', .9, .7, P.ata, .2); J.fx.polvo(_b.set(q.x, y0, q.z), 6, .8); this.tem(.16); } if (u >= 1) { P.ata = null; P.t = 1; q.t = 0; q.dio = q.ya = false; q.i = q.i ? 0 : 1; if (--q.n <= 0 || d > 4 || j.cine) { this.stab = null; if (q.rojo && !j.cine && Math.random() < .8) { this.nR = true; this.busca([una(ROJOS.pata.sigue)], 1.2); return; } J.enem.suelta(this); this.tf = .7 + Math.random() * .5; this.rec = .4; this.abre = 1.1; } }
  }
  // salta y cae encima: quedás en el medio de las patas
  saltando(dt, o, d, ay) {
    const J = this.J, j = this.jug, q = this.sal; q.t += dt * RAP; const t = q.t; o.v = -1; o.cerca = 1; if (t < .50) { q.x = j.pos.x + j.vel.x * .3; q.z = j.pos.z + j.vel.z * .3; o.alt = .95; o.kAlt = 8; this.vel.x *= .8; this.vel.z *= .8; o.ty = ay; q.x0 = this.pos.x; q.z0 = this.pos.z; q.a0 = this.alt; return; }
    if (t < 1.02) { const u = (t - .50) / .52, dx = q.x - q.x0, dz = q.z - q.z0; this.vel.x = dx / .52 * RAP; this.vel.z = dz / .52 * RAP; o.altYa = lerp(q.a0, 1.55, u) + Math.sin(u * Math.PI) * 1.7; o.vuela = .5; return; } this.vel.x *= Math.exp(-dt * 12); this.vel.z *= Math.exp(-dt * 12); if (!q.cayo) { q.cayo = true; this.tem(.55); J.fx.polvo(this.pos, 18, 1.4); J.son.sonar('hueso2', 1, .6, this.pos, .2); J.son.sonar('golpeB', .8, .7, this.pos, .2); }
    // jaula: medio segundo para salir rodando y después bajan las manos
    o.alt = t < 1.55 ? 1.62 : 1.0; o.kAlt = t < 1.55 ? 6 : 16; o.clip = ['cariD', clamp((t - 1.02) / .95, 0, 1)]; o.rap = true; if (t > 1.47 && t < 1.72 && !q.dio) { _a.setFromMatrixPosition(this.per.H[B.handL].matrixWorld); if (Math.hypot(j.pos.x - this.pos.x, j.pos.z - this.pos.z) < 1.15 + alcanceDesvio(j, this)) { q.dio = true; _c.set(j.pos.x - this.pos.x, 0, j.pos.z - this.pos.z); if (_c.length() < .05) _c.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); _c.normalize(); if (j.herir({ d: 34, dir: _c.clone(), f: 6, p: V(j.pos.x, j.pos.y + 1.3, j.pos.z), de: this, z: 'cabeza' }) && !this.ob) this.cura(); } } if (t > 2.05) { this.sal = null; J.enem.suelta(this); this.tf = 1.0; this.rec = .6; this.abre = 1.2; }
  }
  // ---------- llamar a la luz ----------
  // mientras no podés moverte él se queda mirándote
  espera(o, d, ay, dx, dz) { o.ty = ay; o.giro = 4; o.alt = this.evo === 'patas' ? 1.25 : .9; o.lento = true; if (d < 2.4) { o.dir = [-dx / d, -dz / d]; o.v = 1.6; } else o.v = 0; }
  // hay cielo encima tuyo: adentro del galpón no te puede levantar
  techo(j) { const r = this.J.mundo.fis.rayo(_a.set(j.pos.x, j.pos.y + 1.2, j.pos.z), _b.set(0, 1, 0), 8, .25, false, this.rT || (this.rT = {})); return r.hit ? r.t + 1.2 : 9; }
  // cada tantos segundos, en vez de pegar, hace algo que ninguna persona podría
  divino(dt, d) {
    const j = this.jug, C = this.en, P = this.pedido; if (j.suj || this.flojo > 0) return false; this.tDi -= dt; if (P && this.exige(P)) return true; if (!P && (this.tDi > 0 || this.abre > 0)) return false; const L = [];
    if (P ? P === 'elevar' : C.asc <= 0 && d < 15 && j.suelo && !j.trepa) { if (this.techo(j) > 5.2) L.push(['asc', this.usoAsc ? 2.2 : 9]); } if (P ? P === 'destellos' : !this.llu && C.llu <= 0 && (this.evo || this.vida < VIDA * .60)) L.push(['llu', 2.6]); if (P ? P === 'pilares' : C.pil <= 0) L.push(['pil', 2]);
    /* cuantos más hay cerca, más le gusta lo que les pega a todos */ { const g = 1 + .5 * Math.min(2, this.cuantos(10)); if (P ? P === 'aros' : C.aro <= 0 && d < 12) L.push(['aro', 2.4 * g]); if (P ? P === 'colapso' : C.col <= 0 && d < 8.5) L.push(['col', 1.8 * g]); if (P ? P === 'sellos' : C.sel <= 0 && d < 15) L.push(['sel', 1.4 * g]); } if (P ? P === 'estrella' : this.evo === 'alas' && C.est <= 0 && d < 12) { if (this.techo(j) > 5.2) L.push(['est', 5]); } if (P ? P === 'clavada' : this.evo === 'patas' && C.cla <= 0 && d < 9) L.push(['cla', 5]); if (!L.length) { this.tDi = P ? 0 : 1; return false; }
    let t = Math.random() * L.reduce((a, q) => a + q[1], 0), n = L[0][0]; for (const q of L) { if (t < q[1]) { n = q[0]; break; } t -= q[1]; } this.pedido = null; this.J.enem.suelta(this); this.tDi = 3.1 + Math.random() * 2.1; if (n !== 'est' && n !== 'cla') this.hoja.guarda(); if (n === 'asc') { if (!this.ob) this.usoAsc = true; C.asc = ENF.asc * (.85 + Math.random() * .4); this.pon('eleva'); { const k = this.ob ? .95 : .25; this.z = { x: topeX(this.J, j.pos.x + j.vel.x * k, 1.5), z: topeZ(this.J, j.pos.z + j.vel.z * k, 1.5) }; } this.salio = this.fallo = this.solto = false; this.asc.poner(this.z.x, this.z.z); this.asc.u.uAl.value = 0; if (VISTA) this.J.son.sonar('marca', .8, .75, this.pos, .5); return true; }
    C[n] = ENF[n] * (.85 + Math.random() * .4); if (n === 'aro') { const E = !!this.evo, S = E ? SERIE_EVO : SERIE; this.se = { A: E ? ARO_EVO : ARO, L: S[(Math.random() * S.length) | 0], i: 0 }; this.pon('aros'); return true; } if (n === 'col') { this.se = { aire: 0, fue: false }; this.pon('colapsa'); return true; } if (n === 'est' || n === 'cla') { this.se = { t: 0 }; this.pas = { n: n === 'est' ? 'estrella' : 'clavada', k: n + (this.nAt = (this.nAt || 0) + 1), u0: 0, u1: 0, es: false }; this.pon(this.pas.n); return true; } this.que = n; this.hizo = false; this.pon('invoca'); return true;
  }
  // pedido desde el panel: si le falta algo para poder hacerlo, primero le sale
  exige(P) {
    const E = this.evo, al = P === 'estrella', pa = P === 'clavada'; if (P === 'evo' || al && E !== 'alas' || pa && E !== 'patas') { const e = al ? 'alas' : pa ? 'patas' : E === 'alas' ? 'patas' : E === 'patas' ? 'alas' : this.pide === 'alas' || this.pide === 'patas' ? this.pide : Math.random() < .5 ? 'alas' : 'patas'; if (P === 'evo') this.pedido = null; this.evo = null; this.c.alT = this.c.ptT = 0; this.cambia(e); return true; }
    if (P === 'rojo') { this.pedido = null; this.J.enem.suelta(this); this.busca([una(['luna', 'sentencia', 'aguja', 'cariD', 'giro'])], 5); this.forzado = true; return true; }
    if (HOJAS[P]) { this.pedido = null; this.J.enem.suelta(this); this.busca([P], 5); return true; } return false;
  }
  // ---------- con alas: la estrella ----------
  // se aleja y sube con la espada para abajo. El redondel te sigue y se clava un instante antes de que se tire: cae en diagonal con todo lo
  // que tiene. Donde pega sale una columna de luz y un aro por el piso, y él queda clavado con ella
  estrella_(dt, o, d, ay, dx, dz) {
    const J = this.J, j = this.jug, q = this.se, h = this.pas, E = EST, t0 = q.t, t = q.t += dt, en = (x) => t0 < x && t >= x; h.u0 = t0 / E.dur; h.u1 = Math.min(1, t / E.dur); o.clip = ['estrella', h.u1]; o.rap = t > E.cae - .05 && t < E.toca + .2; o.v = -1; o.ty = ay; o.giro = 6; this.hoja.saca(this);
    if (t < E.cae) {
      const r = d < 6.4 ? -1 : d > 7.6 ? .7 : 0, k = 1 - Math.exp(-dt * 4); this.vel.x += (dx / d * r * 6 - this.vel.x) * k; this.vel.z += (dz / d * r * 6 - this.vel.z) * k; o.alt = 4.2; o.kAlt = 3.6; o.vuela = .3; o.aletea = 1.8; this.c.fuerza = 1 + .9 * smooth(.5, E.cae, t);
      if (en(E.marca)) { q.m = this.rayos.lanzar(PILAR, j.pos.x, j.pos.z, { r: 1.75, aviso: E.toca - t, dura: .85, d: 46, f: 9, sig: j, fija: E.fija, de: this }) || { x: j.pos.x, z: j.pos.z }; J.son.sonar('marca', 1, .7, null, .6); if (j === J.jug) vibra(J, 22); }
      if (en(E.cae - .22)) { J.son.sonar('ala', 1.1, .8, this.pos, .2); J.son.sonar('nota', .8, 1.5, this.pos, .6, true); this.hoja.destella(1.2); } q.x0 = this.pos.x; q.z0 = this.pos.z; q.a0 = this.alt; return;
    }
    if (t < E.toca) { const m = q.m, k = (t - E.cae) / (E.toca - E.cae), x = m.x - q.x0, z = m.z - q.z0, l = Math.hypot(x, z) || 1, L = Math.max(0, l - 1.0), T_ = E.toca - E.cae; o.ty = Math.atan2(x, z); o.giro = 20; this.vel.x = x / l * L / T_; this.vel.z = z / l * L / T_; o.altYa = lerp(q.a0, .60, Math.pow(k, 1.35)); o.vuela = 1; o.abiertas = .2; o.aletea = 0; if (en(E.cae + .02)) J.son.sonar('tajoL', 1, .7, this.pos, .3); for (let i = 0; i < 2; i++) { this.hoja.punta(_a); J.fx.mas(_a.x, _a.y + Math.random(), _a.z, 0, 0, 0, 1, .95, .97, .8, .10, .22, { cr: -.2 }); } return; }
    this.vel.x *= Math.exp(-dt * 16); this.vel.z *= Math.exp(-dt * 16); o.ty = null; o.alt = .60; o.kAlt = 14; o.abiertas = .75; o.aletea = .35;
    if (!q.f) { q.f = true; this.vel.x *= .1; this.vel.z *= .1; const p = V(q.m.x, this.suelo, q.m.z), R = this.aros.find((x) => !x.on) || this.aros[0]; R.suelta(p, BAJO, 7.5, 9.5, 22, 6); J.fx.polvo(p, 26, 2.4); J.fx.petalos(V(p.x, p.y + .4, p.z), V(0, 1, 0), 40, 5, 1.5); J.son.sonar('clava', 1.1, .85, p, .5); J.son.sonar('explosion', .45, 1.2, p, .4); J.son.sonar('golpeB', 1, .6, p, .3); this.tem(.8); this.fre(.05); J.esc.ruido(p, 20); this.c.fuerza = 1; this.hoja.destella(1.6); this.abre = 1.9; this.entro = 0; }
    if (t > E.sale) { this.pas = null; this.hoja.guarda(); this.empieza(); this.tf = .8; this.rec = .5; this.tv2 = 0; }
  }
  // ---------- con patas: la clavada ----------
  // se para bien alto, levanta la espada con las dos manos y la clava. Mientras está clavada salen pilares por todos lados; él no se mueve de
  // ahí y no tiene el manto: el que se anime a cruzar, le pega
  clavada_(dt, o, d, ay) {
    const J = this.J, q = this.se, h = this.pas, E = CLA, t0 = q.t, t = q.t += dt, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); void d; h.u0 = Math.min(1, t0 / E.dur); h.u1 = Math.min(1, t / E.dur); o.clip = ['clavada', h.u1]; o.rap = t > .8 && t < 1.3; o.v = -1; this.vel.x *= Math.exp(-dt * 7); this.vel.z *= Math.exp(-dt * 7); o.cerca = .9; this.hoja.saca(this);
    if (t < E.toca) { o.ty = ay; o.giro = 4; o.alt = t < .82 ? 1.95 : .92; o.kAlt = t < .82 ? 4.5 : 16; this.c.fuerza = 1 + 1.3 * smooth(.2, E.toca, t); if (t0 < .05 && t >= .05) J.son.sonar('dobla', .8, .8, this.pos, .5); return; }
    o.ty = null; o.alt = .95; o.kAlt = 10;
    if (!q.f) { q.f = true; const p = this.hoja.G.clone().addScaledVector(this.hoja.D, 1.2).setY(this.suelo), R = this.aros.find((x) => !x.on) || this.aros[0]; R.suelta(p, BAJO, 6, 8.5, 18, 6); J.fx.polvo(p, 24, 2.2); J.fx.petalos(V(p.x, p.y + .4, p.z), V(fx * .2, 1, fz * .2), 34, 4.4, 1.5); J.son.sonar('clava', 1.2, .7, p, .6); J.son.sonar('golpeB', 1, .5, p, .3); J.son.sonar('campanada', .8, .6, p, .7); this.tem(.75); this.fre(.05); J.esc.ruido(p, 24); this.hoja.destella(1.6); this.c.fuerza = 1; this.abre = E.sale - E.toca - .2; this.entro = 0; this.jardin(p); }
    if ((q.la = (q.la || 0) - dt) <= 0) { q.la = .52; this.hoja.destella(.55); this.tem(.07); J.fx.petalos(_a.copy(this.hoja.G), V(0, .4, 0), 2, 1.6); }
    if (t > E.sale) { this.pas = null; this.hoja.guarda(); this.abre = Math.max(this.abre, 1.1); this.empieza(); this.tf = 1.0; }
  }
  // de dónde sale cada pilar: dos brazos que se abren girando, tres rondas con huecos (hay que leerlos) y una lluvia. Y alguno, siempre, te busca
  jardin(p) {
    const L = this.pila, a0 = Math.random() * 6.283, s = Math.random() < .5 ? 1 : -1, pon = (t, a, r, R = .70, aviso = .80) => L.push({ t, x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, r: R, aviso, suave: true });
    for (let i = 0; i < 14; i++) for (const b of [0, 3.1416]) pon(.02 + i * .085, a0 + b + s * i * .52, 2.0 + i * .47); [[2.8, 7], [5.1, 11], [7.5, 14]].forEach(([r, n], k) => { const h = (Math.random() * n) | 0, g = a0 * 1.7 + k; for (let i = 0; i < n; i++) if (i !== h && i !== (h + 1) % n && i !== (h + (n >> 1)) % n) pon(1.70 + k * .42, g + i / n * 6.283, r, .78, .85); });
    for (let i = 0; i < 14; i++) pon(3.05 + i * .065, a0 + i * 2.39996, 1.9 + 7 * Math.sqrt(i / 14), .70, .78); for (let i = 0; i < 6; i++) L.push({ t: .45 + i * .62, sigue: i % 2 ? .42 : .08, r: .82, aviso: .80, suave: true });
  }
  // cuántos más hay cerca suyo, además del que tiene enfrente
  cuantos(r) { const J = this.J, p = this.pos; let n = 0; losDe(J, p.x, p.z, r, () => n++); if (this.ob) n--; return n; }
  // ---------- aros ----------
  // junta la luz y la suelta: cada vez se le desprende un aro. Brazos arriba y al piso de golpe: va por el pasto. Se abraza y se abre: va al pecho
  aros_(dt, o, d, ay) {
    const J = this.J, q = this.se, A = q.A, t = this.te - .22, i = Math.max(0, Math.floor(t / A.T)), u = sat(t / A.T - i); void dt; void d; o.ty = ay; o.giro = 3; o.v = 0; o.alt = this.evo === 'patas' ? 1.35 : 1.0; o.kAlt = 4.5; if (t < 0) { if (!q.son) { q.son = true; J.son.sonar('dobla', .5, 1.3, this.pos, .3); } return; }
    if (i >= q.L.length) { this.abre = 1.35; this.empieza(); this.tf = 1.0; return; } const a = q.L[i]; o.clip = [a === ALTO ? 'aroA' : 'aroB', u]; o.rap = u > .54 && u < .76; this.c.fuerza = 1 + .8 * smooth(.1, .55, u) * smooth(.80, .66, u); if (a === BAJO) { o.alt += u < .60 ? .28 : -.42; o.kAlt = u < .60 ? 5 : 13; }
    if (q.i !== i || u < .635) return; q.i++; const R = this.aros.find((x) => !x.on) || this.aros[i % 5]; _a.set(this.pos.x, this.suelo, this.pos.z); R.suelta(_a, a, A.R, A.v, A.d, A.f); this.c.u.value.w = Math.max(this.c.u.value.w, .7); J.son.sonar('seda', .9, a === ALTO ? 1.25 : .75, this.pos, .3); J.son.sonar('nota', .8, a === ALTO ? 1.5 : .6, this.pos, .5, true); if (a === BAJO) { J.fx.polvo(_a, 12, 1.5); J.son.sonar('golpeB', .7, .7, _a, .3); } else J.fx.pelusa(this.pos, 10); this.tem(a === BAJO ? .30 : .16);
    if (!J.op.vioAros) { J.poner('vioAros', true); J.ui.aviso('El aro que va por el piso se salta; el rosado, agachate. Rodar sirve para los dos', 6500); }
  }
  // ---------- se come el aire ----------
  // se hace un ovillo y todo lo que está cerca se le va encima. Un silencio, y revienta. Hay que salir corriendo para afuera apenas empieza
  colapsa_(dt, o, d, ay) {
    const J = this.J, q = this.se, t = this.te, C = COL, su = smooth(.1, .9, t), k = smooth(C.T0, C.T0 + .5, t) * (t < C.T1 ? 1 : 0); void d; o.v = -1; this.vel.x *= Math.exp(-dt * 6); this.vel.z *= Math.exp(-dt * 6); o.ty = ay; o.giro = t < .5 ? 5 : 1; this.c.alT = this.evo === 'alas' && t > C.T2 ? 1 : this.evo === 'alas' ? .35 : 0;
    if (!q.son) { q.son = true; J.son.sonar('dobla', 1, .6, this.pos, .6); J.son.sonar('capullo', .6, 1.3, this.pos, .4); if (!J.op.vioAire) { J.poner('vioAire', true); J.ui.aviso('Se come el aire y revienta: corré para afuera', 4200); } }
    if (t < C.T2) {
      o.clip = ['feto', su]; o.feto = su; o.lento = t < .5; o.alt = 1.35 + .25 * su; o.kAlt = 3; this.c.fuerza = 1 + 1.1 * smooth(.3, C.T1, t); this.c.u.value.w = Math.max(this.c.u.value.w, t > C.T1 ? .1 : .35 * k); if (t > C.T1) return;
      if (t > C.T0 && t > q.aire && t < C.T1 - .25) { q.aire = t + .44; this.onda.entra(_a.set(this.pos.x, this.suelo, this.pos.z), C.R * .92, .43, .9); J.son.sonar('seda', .45, .5 + t * .16, this.pos, .5); this.tem(.10 + .05 * t); }
      if (k > 0) { this.tira(J.jug, k); losDe(J, this.pos.x, this.pos.z, C.R, (h) => this.tira(h.cu, k)); for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 7, x = Math.sin(a), z = Math.cos(a); J.fx.mas(this.pos.x + x * r, this.suelo + .1 + Math.random() * 1.2, this.pos.z + z * r, -x * r * 1.6, .5 + Math.random(), -z * r * 1.6, 1, .97, .98, .8, .016, .55, { k: 1 }); } } return;
    }
    if (!q.fue) { q.fue = true; this.estruja(); } o.clip = ['muda', .70 + .30 * sat((t - C.T2) / .9)]; o.rap = t < C.T2 + .2; o.alt = t < C.T2 + .35 ? 1.2 : .5; o.kAlt = 4; this.c.fuerza = damp(this.c.fuerza, 1, 5, dt); if (t > C.T2 + .55) { this.c.fuerza = 1; if (this.evo === 'alas') this.c.alT = 1; if (this.evo === 'patas') this.c.ptT = 1; this.abre = 1.9; this.empieza(); this.tf = 1.4; }
  }
  // tira de un cuerpo hacia él (el que está agarrado de otra cosa, o atrás de una pared, no se mueve)
  tira(cu, k) { if (cu.trepa || cu.muerto || cu.cine) return; const x = this.pos.x - cu.pos.x, z = this.pos.z - cu.pos.z, l = Math.hypot(x, z); if (l > COL.R || l < .9 || !ven(this.J, this.pos, cu.pos, .8, .9)) return; const v = 3.3 * k * (1 - .5 * l / COL.R) / l, q = cu.arr || (cu.arr = { x: 0, z: 0, t: 0 }); q.x = x * v; q.z = z * v; q.t = .07; }
  estruja() {
    const J = this.J, j = J.jug, C = COL, p = _a.set(this.pos.x, this.suelo, this.pos.z).clone(), co = (cu) => { const x = cu.pos.x - p.x, z = cu.pos.z - p.z, d = Math.hypot(x, z) || 1; return d < C.r && ven(J, p, cu.pos, 1.1, 1) ? [x / d, z / d, 1 - .45 * (d / C.r) ** 2] : null; }; this.onda.lanzar(p, C.r + .5, 14, { br: 2 }); this.flor.destello(V(p.x, p.y + 1.1, p.z), .5); J.fx.petalos(V(p.x, p.y + 1.1, p.z), V(0, .3, 0), 46, 5, 1.6); J.fx.polvo(p, 20, 2.2); J.fx.pelusa(this.pos, 26); J.son.sonar('explosion', .5, 1.1, p, .5); J.son.sonar('campanada', 1, .6, p, .7); J.son.sonar('golpeB', 1, .55, p, .4); this.tem(.85); this.fre(.07); J.esc.ruido(p, 24);
    const a = co(j); if (a) j.herir({ d: Math.round(C.d * a[2]), dir: V(a[0], .3, a[1]), f: 9 * a[2], p: V(j.pos.x, j.pos.y + 1, j.pos.z), de: this, z: 'colapso', nopara: true, tumba: a[2] > .8 }); losDe(J, p.x, p.z, C.r, (h) => { const b = co(h.cu); if (b) h.recibeInf({ d: C.d * b[2], dir: V(b[0], .3, b[1]), f: 8 * b[2], p: V(h.pos.x, h.pos.y + 1, h.pos.z), de: this, z: 'pecho', nopara: true, pesa: true }); });
    for (const e of J.enem.L) if (e !== this && e.on && !e.humano) { const x = e.pos.x - p.x, z = e.pos.z - p.z, d = Math.hypot(x, z) || 1; if (d < C.r) e.golpear({ d: 70, z: 'pecho', dir: V(x / d, .3, z / d), f: 7, p: null, tipo: 'explosion', arma: 'flor', pesa: true }); }
  }
  invoca_(dt, o, d, ay) {
    const J = this.J, T_ = this.que === 'pil' ? 1.15 : 1.35, u = this.te / T_; o.clip = [this.que === 'pil' ? 'pilares' : 'cielo', sat(u)]; o.ty = ay; o.giro = 5; o.alt = this.evo === 'patas' ? 1.3 : 1.15; o.kAlt = 4; o.v = 0; o.rap = this.que === 'pil' && u > .3 && u < .6; if (this.te < .05) J.son.sonar('dobla', .4, 1.5, this.pos, .3);
    if (!this.hizo && u > (this.que === 'pil' ? .50 : .42)) { this.hizo = true; if (this.que === 'sel') this.sellos(ay); else if (this.que === 'llu') { this.llu = { t: 0, dur: 9.5, s: 0 }; J.son.sonar('abre', .9, .75, this.pos, .8); this.sus(.6); } else this.pilares(d, ay); } if (u >= 1) { if (this.que === 'pil') this.abre = .9; this.empieza(); this.tf = .8; }
  }
  // un sello abajo de cada uno: lo sigue, se clava medio segundo antes y revienta. Al que está solo, además, le ponen dos a los costados
  sellos(ay) {
    const J = this.J, j = J.jug, L = []; if (!j.muerto && !J.enem.fantasma && Math.hypot(j.pos.x - this.pos.x, j.pos.z - this.pos.z) < 17) L.push(j); losDe(J, this.pos.x, this.pos.z, 14, (h) => { if (L.length < 5 && !h.cu.cine) L.push(h.cu); }); if (!L.length) L.push(this.jug); const pone = (c, a, r) => this.rayos.lanzar(PILAR, c.pos.x + Math.sin(a) * r, c.pos.z + Math.cos(a) * r, { r: SELLO, aviso: 2.15, dura: .85, d: 34, f: 7, sig: c, ox: Math.sin(a) * r, oz: Math.cos(a) * r, fija: .58, de: this }); for (const c of L) pone(c, 0, 0); if (L.length === 1) for (const s of [-1, 1]) pone(L[0], ay + s * (1.25 + Math.random() * .5), SELLO * 2.05);
    J.son.sonar('marca', 1, .55, null, .6); if (L[0] === j) { vibra(J, 24); if (L.length > 1 && !J.op.vioSello) { J.poner('vioSello', true); J.ui.aviso('Cada una tiene su sello: si están juntas, revientan los dos encima', 5200); } }
  }
  // tres dibujos: te persiguen, corren en fila hacia vos (tres filas si ya evolucionó), o te encierran y sale uno en el medio
  pilares(d, ay) {
    const j = this.jug, R = Math.random(), L = this.pila; if (d > 4.5 && R < .50) { for (const g of this.evo ? [-.40, 0, .40] : [0]) for (let i = 0; i < 9; i++) { const q = 1.6 + i * 1.55; L.push({ t: i * .085, x: this.pos.x + Math.sin(ay + g) * q, z: this.pos.z + Math.cos(ay + g) * q, r: .78, aviso: .78 }); } }
    else if (R < .75) { const n = this.evo ? 8 : 6; for (let i = 0; i < n; i++) L.push({ t: i * .40, sigue: .50, r: .86, aviso: .82 }); } else { const a0 = Math.random() * 6.28; for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) L.push({ t: 0, x: j.pos.x + Math.sin(a0 + i * .785) * 2.35, z: j.pos.z + Math.cos(a0 + i * .785) * 2.35, r: .88, aviso: 1.0 }); L.push({ t: .55, sigue: .12, r: 1.15, aviso: .85, d: 32 }); }
  }
  // lo que ya está pedido sale solo, aunque él esté haciendo otra cosa
  brota(dt) {
    const J = this.J, j = this.jug, L = this.pila; if (!this.on) { this.llu = null; if (L.length) this.pila = []; return; } if (L.length) { let so = false; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if ((q.t -= dt) > 0) continue; L.splice(i, 1); const x = q.sigue != null ? j.pos.x + j.vel.x * q.sigue : q.x, z = q.sigue != null ? j.pos.z + j.vel.z * q.sigue : q.z; if (this.rayos.lanzar(PILAR, x, z, { r: q.r, aviso: q.aviso, d: q.d || 26, chico: !!q.chico, suave: !!q.suave, dura: q.chico ? .55 : q.suave ? .60 : .75, de: this })) so = true; } if (so && J.reloj - (this.tM || -1) > .30) { this.tM = J.reloj; J.son.sonar('marca', .55, 1, j.pos, .3); } }
    const q = this.llu; if (q) { q.t += dt; q.s -= dt; if (q.s <= 0 && !j.cine) { q.s = .17 + Math.random() * .12; const cer = Math.random() < .34, a = Math.random() * 6.28, r = cer ? Math.random() * .7 : 1.3 + Math.sqrt(Math.random()) * 7; this.rayos.lanzar(DESTELLO, j.pos.x + (cer ? j.vel.x * .55 : 0) + Math.sin(a) * r, j.pos.z + (cer ? j.vel.z * .55 : 0) + Math.cos(a) * r, { r: .66, aviso: .74, dura: .45, d: 16, f: 2.5, de: this }); } if (q.t > q.dur) this.llu = null; }
  }
  // ---------- el abrazo que llega de lejos ----------
  eleva_(dt, o, d, ay) {
    const J = this.J, j = this.jug, t = this.te, A = this.asc, q = this.tiene; o.v = -1; this.vel.x *= Math.exp(-dt * 6); this.vel.z *= Math.exp(-dt * 6); o.ty = ay; o.giro = 6; o.lento = true; o.clip = ['abre', sat(t / 1.0)]; o.alt = this.evo === 'patas' ? 1.4 : 1.25; o.kAlt = 2.5; if (!q && !this.salio) A.fija(.75 * smooth(.20, 1.10, t));
    if (this.solto) { const b = this.tB += dt; o.clip = ['baja', sat(b / 1.3)]; o.rap = b < .5; o.lento = false; o.alt = .9; o.kAlt = 1.6; A.fija(damp(A.k, 0, 4, dt)); if (b > 1.35) { this.solto = false; A.sacar(); this.abre = 1.1; this.empieza(); this.tf = 1.8; } return; }
    if (!q) {
      if (t > 1.12) { if (!this.salio) { this.salio = true; J.son.sonar('rayo', 1.1, .7, { x: this.z.x, y: j.pos.y, z: this.z.z }, .8); this.tem(.35); } A.u.uAl.value = smooth(1.12, 1.55, t) * 1.25; A.fija(1.5 * (1 - smooth(2.0, 2.9, t))); const q0 = t > 1.20 && t < 1.80 ? this.adentro() : null; if (q0) { this.ob = q0.cu; const k = this.jug; this.agarra(d, Math.atan2(k.pos.x - this.pos.x, k.pos.z - this.pos.z)); return; } }
      if (t > 2.5) { if (!this.ob) VISTA = true; A.sacar(); this.abre = 1.6; this.empieza(); this.tf = 1.6; } return;
    }
    if (j.suj !== q) { this.tiene = null; A.sacar(); this.abre = 1; this.empieza(); return; }
    // arriba: él sube con vos, se pone enfrente y no se mueve más
    const s = this.tA += dt, S_ = this.ha, h = S_ * smooth(0, 1, Math.pow(sat(s / 2.7), .9));
    q.h = h; q.rig = smooth(2.35, 2.95, s); q.yaw = Math.atan2(this.pos.x - j.pos.x, this.pos.z - j.pos.z); const px = q.cx + this.fx * 3.0, pz = q.cz + this.fz * 3.0, k = Math.min(8, 3.2 * Math.hypot(px - this.pos.x, pz - this.pos.z)), l = Math.hypot(px - this.pos.x, pz - this.pos.z) || 1; this.vel.x = (px - this.pos.x) / l * k; this.vel.z = (pz - this.pos.z) / l * k; o.altYa = lerp(this.a0, (j.pos.y - this.suelo) + .58, smooth(0, 1.3, s)); A.fija(1.35 - .35 * smooth(1, 3, s)); A.u.uAl.value = 1.25; if (!this.ob) J.ui.velar(.62 * smooth(1.5, 3.2, s)); j.pos.x += (q.cx - j.pos.x) * Math.min(1, dt * 1.5); j.pos.z += (q.cz - j.pos.z) * Math.min(1, dt * 1.5); if (Math.random() < dt * 26) { const a = Math.random() * 6.28, r = Math.random() * 2; J.fx.mas(j.pos.x + Math.cos(a) * r, j.pos.y - .8 + Math.random(), j.pos.z + Math.sin(a) * r, 0, 1.6 + Math.random() * 2, 0, 1, .98, .97, .8, .018, .9, { k: 1, fr: 1 }); }
    if (s > 3.35) { this.solto = true; this.tB = 0; this.tiene = null; J.son.sonar('ala', 1.2, .7, null, .3); J.son.sonar('dobla', .5, 1.8, null, .2); if (!this.ob) J.ui.velar(.85, true); const v = this.ob; sujetar(j, 'cae', { yace: 2.0, mez: .08, v: 9, toca: () => this.estrella(v) }); if (!v) J.cam.corta(5); }
  }
  // quién quedó adentro de la luz: primero el que venía persiguiendo; si se corrió, cualquiera que esté ahí. cu: null si sos vos
  adentro() {
    const J = this.J, E = J.enem, z = this.z, L = [this.ob]; if (this.ob) L.push(null); if (J.ali && J.ali.on && J.ali.cu !== this.ob) L.push(J.ali.cu); for (const h of E.esc.L) if (h.on && h.est !== 'victima' && h.cu !== this.ob) L.push(h.cu);
    for (const cu of L) { const j = cu || J.jug; if (!cu && E.fantasma || cu && !(cu.dueno && cu.dueno.on) || Math.hypot(j.pos.x - z.x, j.pos.z - z.z) > ZONA - .10 || j.cine || j.muerto || j.invulnerable || j.trepa || j.tInv > 0) continue; return { cu }; } return null;
  }
  // le pegaron tanto que lo soltó: el que estaba arriba cae como cae una persona, y a él se le va la luz
  suelta(g) {
    const J = this.J, j = this.jug, v = this.ob, vos = !g.de || !g.de.npc; this.tiene = null; this.solto = false; this.asc.sacar(); J.son.sonar('campanada', 1, .9, this.pos, .7); J.son.sonar('dobla', .5, 1.5, this.pos, .3); J.fx.petalos(V(j.pos.x, j.pos.y + 1, j.pos.z), V(0, -.3, 0), 22, 3); const alto = j.pos.y - J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y, .3);
    sujetar(j, 'cae', { yace: alto > 2 ? .55 : .2, mez: .16, v: 0, g: 17, toca: () => { J.son.sonar('caeB', .9, 1, j.pos, .1); J.fx.polvo(j.pos, 16, 1.4); if (!v) { J.cam.golpe(.5); if (alto > 2) j.gasta(9, 12); } } }); if (!v) { J.cam.corta(3); J.ui.velar(.25, true); } this.pon('caza'); this.fase = 'orbita'; this.tf = 1.2; if (vos) this.quiebra(false, g.p && g.p.clone()); else { this.flojo = 1.0; this.abre = 1.9; this.entro = 0; this.vel.x = g.dir.x * 4; this.vel.z = g.dir.z * 4; J.fx.petalos(g.p || this.pos, g.dir, 14, 3); }
  }
  agarra(d, ay) {
    const J = this.J, j = this.jug; if (!this.ob) VISTA = true; const q = sujetar(j, 'aire', { de: this, est: 'eleva', h: 0, rig: 0, yaw: ay + Math.PI, cx: j.pos.x, cz: j.pos.z, mez: .25 }); if (!q) return; if (this.ob) this.ob.dueno.agarrado(true); this.tiene = q; this.zaf = 0; this.tA = 0; this.a0 = this.alt; this.ha = Math.min(ALTURA, this.techo(j) - 2.1); this.fx = -Math.sin(ay); this.fz = -Math.cos(ay); void d; J.son.sonar('eleva', 1.15, 1, this.ob ? this.pos : null, .8); if (this.ob) return; J.cam.susto(.9); const c = this;
    // la cámara queda atrás tuyo y clavada en él
    J.cam.plano((o) => { const s = c.tA, k = smooth(.4, 3.3, s), x = c.fx, z = c.fz, la = (J.op.hombro === 'izq' ? -1 : 1) * lerp(.95, .88, k), at = lerp(2.7, 1.95, k); o.p.set(j.pos.x - x * at - z * la, j.pos.y + lerp(1.15, 1.30, k), j.pos.z - z * at + x * la); o.m.copy(c.c.cz); o.m.y -= lerp(.35, .08, k); o.f = lerp(56, 40, k); o.t = .5 + .9 * k; }, 1.5, 3);
  }
  // contra el piso
  estrella(v) {
    const J = this.J, j = v || J.jug, p = j.pos; if (v) { /* a un humano: no se levanta más */ J.son.sonar('golpeB', 1.2, .55, p, .3); J.son.sonar('caeB', 1.1, .8, p, .1); if (!v.dueno.aliada) J.son.sonar('hueso', 1.1, .7, p, .3); this.tem(1); J.fx.polvo(p, 30, 2.4); if (!v.dueno.aliada) J.fx.sangre(V(p.x, p.y + .15, p.z), V(0, 1, 0), 26, true); J.esc.ruido(p, 20); this.onda.lanzar(p, 5.5, 13); this.onda.d = 0; v.dueno.recibeInf({ d: v.dueno.cl.modo === 'jefe' ? 420 : 999, dir: V(0, -1, 0), f: 2, p: V(p.x, p.y + .2, p.z), de: this, z: 'pecho', forz: true }); return; } J.son.sonar('golpeB', 1.2, .55, null, .3); J.son.sonar('explosion', .5, .8, null, .3); J.son.sonar('caeB', 1.1, .8, null, .1); J.cam.golpe(1); J.cam.susto(1.2); J.freno(.09); J.fx.polvo(p, 34, 2.6); J.esc.ruido(p, 20); this.onda.lanzar(p, 5.5, 13); this.onda.d = 0; for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 4; J.fx.mas(p.x, p.y + .1, p.z, Math.cos(a) * v, 2 + Math.random() * 4, Math.sin(a) * v, .46, .36, .25, 1, .03, .9, { gr: 11, k: 1 }); } J.cam.ty = J.cam.yaw = Math.atan2(this.pos.x - p.x, this.pos.z - p.z); J.cam.tp = J.cam.pitch = .10;
    j.herir({ d: 44, dir: V(0, -1, 0), f: 2, p: V(p.x, p.y + .2, p.z), de: this, z: 'caída', forz: true });
  }
  // ---------- final ----------
  // siempre se va cerca tuyo: desaparece donde estaba y vuelve a aparecer a unos pasos, en el lugar con más cielo que encuentre
  despide_(dt, o, d, ay) { if (this.asc.on) { this.asc.fija(damp(this.asc.k, 0, 3, dt)); if (this.asc.k < .01) this.asc.sacar(); }
    const J = this.J, j = this.jug, t = this.te, u = this.c.u.value; void d; o.alt = this.movio ? 1.0 : 1.3; o.v = -1; this.vel.x *= Math.exp(-dt * 6); this.vel.z *= Math.exp(-dt * 6); o.ty = ay; o.lento = true; this.c.alT = this.c.ptT = 0; if (t < .05 && !this.sono) { this.sono = true; J.son.sonar('dobla', .9, 1, this.pos, .5); J.freno(.12); J.cam.golpe(.5); J.cam.susto(1); }
    if (t < .60) { u.z = smooth(.08, .58, t); this.c.fuerza = 1 + 1.6 * u.z; if (Math.random() < dt * 40) J.fx.pelusa(this.pos, 1); return; }
    if (!this.movio) { this.movio = true; this.evo = null; this.c.al = this.c.pt = 0; J.fx.petalos(_a.copy(this.pos).setY(this.pos.y + 1), V(0, .4, 0), 26, 3); const p = this.sitio(j); this.pos.x = p[0]; this.pos.z = p[1]; this.suelo = J.mundo.fis.piso(p[0], p[1], j.pos.y + .3, .3, .15); this.alt = 1.0; this.vel.x = this.vel.z = 0; this.yaw = Math.atan2(j.pos.x - p[0], j.pos.z - p[1]); this.c.czOk = false; J.son.sonar('aparece', 1.1, .85, this.pos, .7); J.fx.pelusa(this.pos, 16); J.cam.susto(.8); this.asc.poner(p[0], p[1]); this.asc.u.uAl.value = 0; }
    u.z = 1 - smooth(.62, 1.05, t); this.c.fuerza = damp(this.c.fuerza, 1, 3, dt); this.asc.fija(.35 * smooth(.7, 1.6, t)); if (t > 1.9) { u.z = 0; this.pon('muere'); this.y0 = this.alt; this.corto = this.puesta = this.abrio2 = false; }
  }
  sitio(j) { const R = this.J.enem.ruta, y = this.J.cam.yaw; let b = null, m = -1; for (const r of [3.0, 3.8, 2.4]) for (let i = 0; i < 12; i++) { const a = y + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .52, x = j.pos.x + Math.sin(a) * r, z = j.pos.z + Math.cos(a) * r; if (fuera(this.J, x, z, 3) || !R.libre(x, z, .4)) continue; let s = 3 - Math.abs(angDiff(a, y)) * 1.3; for (let k = 0; k < 10; k++) for (const q of [1.6, 3, 4.6]) { const X = x + Math.sin(k * .628) * q, Z = z + Math.cos(k * .628) * q; if (!fuera(this.J, X, Z, .6) && R.libre(X, Z, .1)) s += .34; } if (s > m) { m = s; b = [x, z]; } } return b || this.frente(j); }
  // se encoge, el capullo lo tapa y late. Silencio. Se abre despacio, pétalo por pétalo, y recién entonces estalla
  muere_(dt, o) {
    const J = this.J, t = this.te, c = this.c, F = this.flor, T1 = .7, T2 = 3.8, T3 = 4.4, T4 = 9.0, T5 = 10.3; o.clip = ['feto', smooth(0, 1.1, t)]; o.lento = t < .6; o.feto = smooth(.1, 1.1, t); o.altYa = o.alt = lerp(this.y0, .62, smooth(.1, 1.8, t)); this.vel.x *= Math.exp(-dt * 6); this.vel.z *= Math.exp(-dt * 6); o.altera = 1; c.fuerza = 1 + smooth(.8, 2.0, t) * .8;
    if (!this.puesta && t > T1) { this.puesta = true; F.poner(V(this.pos.x, this.suelo + .02, this.pos.z), this.yaw); J.son.sonar('capullo', 1, 1, this.pos, .5); J.son.sonar('muda', .5, .7, this.pos, .4); }
    if (this.puesta) { const u = sat((t - T1) / (T2 - T1)), la = .035 * Math.exp(-(((u - .52) / .07) ** 2)) + .030 * Math.exp(-(((u - .84) / .06) ** 2)), g = smooth(0, 1, Math.pow(u, .72)) * (.985 + .015 * Math.sin(t * 1.6)) + la, a = sat((t - T3) / (T4 - T3)), ab = Math.pow(a, 1.12), fi = smooth(T5 - .85, T5, t); F.forma(g * (1 - .05 * fi), ab - .07 * fi, .15 + .20 * ab + .05 * Math.sin(t * 2) * ab + 1.4 * fi * fi, fi); this.asc.fija(.35 + .5 * ab + .8 * fi); this.asc.u.uAl.value = .9 * smooth(T4 - .5, T5, t); }
    if (t > 2.1) { c.brillo = Math.max(0, c.brillo - dt * 1.6); c.u.value.z = smooth(2.3, 3.0, t); } if (!this.corto && t > T2) { this.corto = true; this.canta = false; J.son.divina(0, true); } if (!this.abrio2 && t > T3 - .1) { this.abrio2 = true; J.son.sonar('abreG', 1.3, 1, this.pos, .9); } if (t > T3 && t < T5 && Math.random() < dt * 9) { _a.set(this.pos.x + (Math.random() - .5) * 5, this.suelo + 1 + Math.random() * 3, this.pos.z + (Math.random() - .5) * 5); J.fx.pelusa(_a, 1, true); }
    // toma aire: aros que nacen donde va a llegar el estallido y se cierran sobre ella, cada vez más seguidos
    { const q = AIRES[this.nA]; if (q && t > q[0]) { const n = this.nA++, k = (n + 1) / 4; (n % 2 ? this.onda : this.flor.ar).entra(F.p, RFLOR, q[1], .5 + .6 * k); J.son.sonar('seda', .5 + .5 * k, .42 + .10 * n, this.pos, .8); J.cam.golpe(.05 + .08 * n); vibra(J, 10 + 9 * n); if (!n && !J.op.vioFlor) { J.poner('vioFlor', true); J.ui.aviso('La flor va a estallar: corré lejos o ponete atrás de algo', 5200); } } }
    if (t > T5) this.revienta();
  }
  revienta() {
    const J = this.J, p = this.pos; this.on = false; this.muerto = .001; J.enem.bajas++; for (const a of this.anillos) a.apaga(); this.flor.estalla(RFLOR); this.ola = { yo: false, S: new Set(), R: RFLOR, d: 86, m: 8, e: 420, cae: .9, k: 1 }; this.per.root.visible = false; this.c.ocultar(); J.son.sonar('florece', 1.5, .9, null, .7); J.son.sonar('explosion', .7, .62, p, .6); { const d = Math.hypot(J.jug.pos.x - p.x, J.jug.pos.z - p.z), k = smooth(34, 5, d); J.cam.golpe(.35 + .65 * k); J.cam.susto(1); } J.freno(.10); J.esc.ruido(p, 40);
  }
  // el estallido corre: cada uno lo recibe cuando le llega. Atrás de algo sólido no pasa nada, y rodar justo también sirve
  oleada() {
    const q = this.ola, f = this.flor.fr; if (!q) return; const J = this.J, j = J.jug, p = this.flor.p, R = q.R, r = f.on ? f.r : 99, tapa = (c, al) => !ven(J, p, c, 1.7, al);
    if (!q.yo) { const x = j.pos.x - p.x, z = j.pos.z - p.z, d = Math.hypot(x, z) || 1; if (d < r) { q.yo = true; if (d < R) { const ta = tapa(j.pos, j.agacha.x > .5 ? .55 : 1.05), k = 1 - d / R; J.ui.velar((ta ? .32 : .80) * q.k * (.25 + .75 * smooth(0, .8, k)), true); J.cam.golpe((ta ? .35 : .8) * (.3 + .7 * k)); J.cam.empuje(_b.set(x / d, .1, z / d), (ta ? .8 : 3) * (.4 + k), .02, 3); vibra(J, ta ? 40 : 90); if (ta) { J.hit.log('vos', 'a cubierto', 0); J.son.sonar('golpeB', .5, .7, p, .4); } else j.herir({ d: Math.round(q.d * Math.pow(k, .8) + q.m), dir: V(x / d, .25, z / d), f: 3 + 7 * k, p: V(j.pos.x, j.pos.y + 1, j.pos.z), z: 'flor' }); } } }
    const A = J.ali; if (A && A.on && !q.S.has(A)) { const x = A.pos.x - p.x, z = A.pos.z - p.z, d = Math.hypot(x, z) || 1; if (d < r) { q.S.add(A); if (d < R * .9 && !A.cu.invulnerable && !tapa(A.pos, A.cu.agacha.x > .5 ? .55 : 1.05)) { if (d < R * q.cae) A.cae(V(x / d, 0, z / d), 2 + 3.4 * (1 - d / R), .4 + .5 * (1 - d / R)); else A.recibeInf({ d: 16, dir: V(x / d, .2, z / d), f: 4, p: V(A.pos.x, A.pos.y + 1, A.pos.z), z: 'pecho', nopara: true }); } } }
    for (const e of J.enem.L) { if (e === this || !e.on || q.S.has(e)) continue; const x = e.pos.x - p.x, z = e.pos.z - p.z, d = Math.hypot(x, z) || 1; if (d > r) continue; q.S.add(e); if (d < R * .9 && !tapa(e.pos, 1)) e.golpear({ d: q.e * (1 - d / (R * .9)) + q.e * .1, z: 'pecho', dir: V(x / d, .3, z / d), f: 3 + 6 * (1 - d / R), p: null, tipo: 'explosion', arma: 'flor', pesa: true }); }
    if (!f.on) this.ola = null;
  }
  fin(dt) { this.muerto += dt; this.luz.fija(damp(this.luz.k, 0, 2, dt)); if (this.asc.k > 0) { this.asc.fija(damp(this.asc.k, 0, 1.5, dt)); if (this.asc.k < .012) { this.asc.fija(0); this.asc.sacar(); } } if (this.muerto > 19 && this.cs.visible) { this.cs.position.y -= dt * .10; if (this.muerto > 25) { this.sacar(); } } return this.muerto; }
}
const _a = V(), _b = V(), _c = V(), _d = V(), _o = {}; void alLado;
