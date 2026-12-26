// El mapa de un capítulo: un fondo que queda siempre (cerros, árboles y edificios lejanos) y las zonas, que se arman mientras jugás en la
// anterior y se tiran cuando quedaron atrás. Nunca hay más de dos a la vez. Desde afuera es un mapa como el del modo libre (mundo.js)
//   pedir(id)    la empieza a armar: de a poquito por cuadro, sin frenar el juego · lista(id) ¿ya está?
//   soltar(id)   la tira · avanza(ms) lo que se pueda hacer en ese tiempo
// La definición de una zona: lo de parche.js y además   obra(o, Z) levanta todo (puede ser generador) · arboles [[x, z, tamaño, giro], ...] por
// especie · luz [x, y, z] el centro del mapa de sombras · techos [[x0, z0, x1, z1, y0, y1], ...] dónde se está adentro · semilla
import * as T from 'three';
import { Fisica } from './fisica.js';
import { Obra, relieve } from './obra.js';
import { Parche } from './parche.js';
import { pastizal } from './pasto.js';
import { cercanos, lejanos } from './arboles.js';
import { matSuelo, ponerSuelo } from './suelo.js';
import { TEX } from './arte.js';
import { Camino } from './camino.js';
import { Coberturas } from './cobertura.js';
import { buscarLugares } from './descanso.js';
import { conTapados } from './paseo.js';
import { U } from './viento.js';
import { rng } from './util.js';
const SUENA = { asfalto: 'duro', piedra: 'duro', madera: 'tabla' };
const VACIO = { L: [], ver() {}, tapa: { rotation: {} } };
export class Mapa {
  constructor(J, id, defs, fondo) {
    this.J = J; this.id = id; this.defs = defs; this.fo = fondo; this.raiz = new T.Group(); this.raiz.visible = false; J.scene.add(this.raiz); this.Z = []; this.cola = []; this.cuad = { x0: 0, z0: 0, x1: 1, z1: 1 }; this.andable = this.cuad; this.lim = 1e4; this.zonas = []; this.apoyos = []; this.muebles = VACIO; this.latas = null; this.q = null; this.adentro = 0; this.bajos = true; this.restos = [];
    const alt = this.alt = (x, z) => { for (const q of this.Z) if (q.p.tiene(x, z)) return q.p.alt(x, z); return fondo.alt(x, z); }; this.suelo = { alt, sup: (x, z) => { for (const q of this.Z) if (q.p.tiene(x, z)) { const t = q.p.sup(x, z); return SUENA[t] || t; } return 'pasto'; }, maxPasto: () => 0 }; this.fis = new Fisica(alt); this.atm = J.mundo.atm; this.pasto = pastizal(this.raiz); this.arbG = new T.Group(); this.raiz.add(this.arbG); this.arb = { grupo: this.arbG, update: (c) => { for (const L of [this.Z, this.restos]) for (const q of L) if (q.arb) q.arb.update(c); } }; this.pl = { grupo: { visible: true } }; this.muros = { grupo: this.raiz, calidad() {} }; this.ter = { mesh: null };
  }
  z(id) { return this.Z.find((q) => q.id === id); }
  lista(id) { const q = this.z(id); return !!q && q.lista; }
  get ocupado() { return this.cola.length > 0; }
  ver(on) { this.raiz.visible = on; if (on) ponerSuelo(this.suelo); else this.atm.adentro(0, 1e3); }
  calidad(q) { this.q = q; this.atm.calidad(q); this.pasto.calidad(q); relieve(q.normales); this.pl.grupo.visible = q.plantas; for (const z of this.Z) this.calZ(z); }
  calZ(z) { for (const m of z.hiedras) m.castShadow = !this.q || this.q.sombraHiedra; for (const m of z.p.pl || []) m.visible = !m.userData.espera && (!this.q || this.q.plantas); }
  medida() { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of this.Z) { a = Math.min(a, q.p.x0); b = Math.min(b, q.p.z0); c = Math.max(c, q.p.x1); d = Math.max(d, q.p.z1); } Object.assign(this.cuad, { x0: a, z0: b, x1: c, z1: d }); }
  // ---------- armar y tirar ----------
  pedir(id) { if (this.z(id)) return; const d = this.defs[id], z = { id, d, grupo: new T.Group(), fis: this.fis, cajas: [], mallas: [], hiedras: [], fuegos: [], partes: {}, lista: false, p: new Parche(d), prio: d.prio || 0, t0: performance.now(), peor: 0 }; this.raiz.add(z.grupo); this.Z.push(z); this.Z.sort((a, b) => b.prio - a.prio); this.medida(); this.cola.push(this.arma(z)); return z; }
  *arma(z) {
    const d = z.d, g = z.grupo, o = new Obra(z, d.semilla || 7), espera = []; z.obra = o; const r = d.obra(o, z); if (r && r.next) yield* r; yield; const n0 = g.children.length; for (const _ of o.cerrar(g)) { this.tapar(g, n0, espera); yield; }
    if (!d.sinSuelo) { yield* z.p.pintar(z.cajas); yield* z.p.malla(g); const q = z.p; z.cama = this.pasto.sembrar({ x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1 }, z.p.un, (a, b, c, e) => q.maxPasto(a, b, c, e), 1e9, (x, y) => q.alt(x, y)); for (const m of z.cama.L) m.updateMatrixWorld(true); yield; yield* z.p.plantas(g, (d.semilla || 7) + 50, d.flores ?? .5, d.helechos ?? .12); this.tapar(g, n0, espera); }
    if (d.arboles) { z.arb = cercanos(this.arbG, d.arboles); z.arb.update(this.J.camera); yield; } if (d.lejos) { z.lej = lejanos(this.arbG, d.lejos, rng(5)); yield; }
    /* las mallas aparecen de a unas pocas por cuadro: cada una, la primera vez, viaja a la placa */ /* se la dibuja aunque quede fuera de cámara: así ya está lista cuando te das vuelta */ for (let i = 0; i < espera.length; i += 4) { const L = espera.slice(i, i + 4); for (const m of L) { m.userData.espera = false; m.visible = true; m.frustumCulled = false; } yield 'cuadro'; for (const m of L) m.frustumCulled = true; } this.calZ(z); z.obra = null; if (this.sombraYa !== false) this.atm.sun.shadow.needsUpdate = true; z.lista = true; if (this.cargas) this.cargas.push([d.nombre, (performance.now() - z.t0) / 1000, z.peor]);
  }
  // una zona cargada que todavía no se ve desde donde estás no se manda a dibujar
  mostrar(id, on) { const z = this.z(id); if (!z || !z.lista || z.oculta === !on) return; z.oculta = !on; z.grupo.visible = on; if (z.cama) z.cama.g.visible = on; if (z.arb) z.arb.ver(on); }
  tapar(g, n0, L) { for (let i = n0; i < g.children.length; i++) { const m = g.children[i]; if (m.userData.espera === undefined) { m.userData.espera = true; m.visible = false; L.push(m); } } }
  soltar(id) { const z = this.z(id); if (!z) return; this.Z.splice(this.Z.indexOf(z), 1); this.cola = this.cola.filter((g) => g.de !== z); for (const b of z.cajas) if (b.cells) this.fis.quitar(b); for (const m of z.mallas) { m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); } if (z.cama) this.pasto.sacar(z.cama); z.p.soltar(); if (z.arb || z.resto) { /* lo que se sigue viendo desde la zona nueva se queda hasta el próximo cambio */ this.tirarRestos(); this.restos.push(z); } if (z.lej) { this.arbG.remove(z.lej); z.lej.geometry.dispose(); z.lej.dispose(); } if (z.d.tirar) z.d.tirar(z); this.raiz.remove(z.grupo); this.medida(); }
  tirarRestos() { for (const z of this.restos) { if (z.arb) z.arb.soltar(); if (z.resto) z.resto.tira(); } this.restos.length = 0; }
  // trabaja hasta ms milisegundos. Devuelve true si no queda nada por hacer
  avanza(ms) { const t = performance.now(); while (this.cola.length) { this.pasos = (this.pasos || 0) + 1; const a = performance.now(), r = this.cola[0].next(), b = performance.now() - a, u = this.Z.find((q) => !q.lista); if (u && b > u.peor) u.peor = b; if (r.done) this.cola.shift(); else if (r.value === 'cuadro' && ms < 20) break; if (performance.now() - t > ms) break; } return !this.cola.length; }
  // los caminos, los tapados y los lugares para descansar de lo que hay cargado. Se hacen aparte y recién al final reemplazan a los de antes
  caminos() { this.cola.push(this.haceCaminos()); }
  *haceCaminos() { const J = this.J, R = new Camino(this.fis, { ...this.cuad }, true); R.bajos = true; /* las puertas de una casa son angostas */ R.rad = .34; let n = 0; for (const _ of R.llenar()) { void n; yield; } const C = new Coberturas(J, R, true); yield* C.hacer(R, this.fis.boxes.slice()); const L = []; yield* buscarLugares(J, R, L, this.fis.boxes.slice()); J.enem.mapa(R, C); if (J.ali) J.ali.pas.L = conTapados(L, C); this.listos = true; }
  sinCaminos() { this.listos = false; }
  // para la medición: qué se puede apagar por separado
  partes() { const v = (L) => [true, (k) => { for (const o of L) o.visible = k; }], de = (f) => this.Z.flatMap((z) => z.grupo.children.filter(f)); return [['Árboles', v([this.arbG])], ['Pasto', v([this.pasto.grupo])], ['Flores y helechos', v(this.Z.flatMap((z) => z.p.pl || []))], ['Enredaderas', v(this.Z.flatMap((z) => z.hiedras))], ['Paredes, autos y cosas', v(de((m) => m.isMesh && !m.isInstancedMesh && m.renderOrder === 1))], ['Suelo', v(this.Z.map((z) => z.p.mesh).filter(Boolean))], ['Edificios y árboles de lejos', v(this.raiz.children.filter((m) => m.isMesh))]]; }
  // ---------- cada cuadro ----------
  bajoTecho(p) { for (const q of this.Z) for (const t of q.d.techos || []) if (p.x > t[0] && p.x < t[2] && p.z > t[1] && p.z < t[3] && p.y > t[4] && p.y < t[5]) return t[6] ?? 1; return 0; }
  update(dt, cam, foco) { U.uT.value = (U.uT.value + dt) % 3600; this.atm.adentro(this.bajoTecho(cam.position), dt); this.atm.update(cam.position, foco); this.pasto.update(cam.position); this.arb.update(cam); this.tF = (this.tF || 0) - dt; if (this.tF <= 0) { this.tF = .055; const f = this.J.fx; for (const q of this.Z) for (const [x, z, y] of q.fuegos) if ((x - foco.x) ** 2 + (z - foco.z) ** 2 < 900) f.llamita(_p.set(x, y, z)); } }
}
const _p = new T.Vector3();
// el suelo lejano: pasto y cerros, con una malla que se agranda con la distancia
export function crearFondo(g, f, cx, cz, R = 68, cortes = []) { const L = (c, cc) => { const s = new Set(cc); for (let i = -R; i <= R; i += 4) s.add(c + i); let st = 5; for (let v = R; v < 560;) { v += st; st *= 1.3; s.add(c + v); s.add(c - v); } return [...s].sort((a, b) => a - b); }, X = L(cx, []), Z = L(cz, cortes), w = X.length, pos = [], ix = []; for (const z of Z) for (const x of X) pos.push(x, f.alt(x, z) - f.hunde(x, z), z); for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setIndex(ix); ge.computeVertexNormals(); const un = new T.DataTexture(new Uint8Array([0, 0, 255, 128]), 1, 1); un.needsUpdate = true; const me = new T.Mesh(ge, matSuelo({ tP: { value: TEX.pasto }, tT: { value: TEX.tierra }, uMasc: { value: un }, uZo: { value: new T.Vector4(9999, 9999, 1, 1) }, uBor: { value: new T.Vector2(1, 4) } })); me.receiveShadow = true; me.renderOrder = 3; me.frustumCulled = false; g.add(me); return me; }
