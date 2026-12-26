// Lo que se junta y se usa en un capítulo: munición, vendas, armas, y las cosas que se mueven con el botón de usar (puertas, portones)
//   juntar   { tipo, n, x, y, z, yaw } · y, sobre qué está apoyado (sin y: el piso)
//   mover    { x, y, z, r, texto, puede(), usa() }
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARMAS, modelo } from './armas.js';
import { caja, cil, MAT } from './modelos.js';
import { Obra } from './obra.js';
import { Fisica } from './fisica.js';
import { angDiff } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const junta = (L) => { const m = new T.Mesh(mergeGeometries(L), MAT('madera')); m.receiveShadow = true; return m; };
const balas = (c, b) => () => { const L = [caja(.105, .050, .075, 0, .025, 0, c), caja(.107, .012, .077, 0, .056, 0, b)]; for (let i = 0; i < 4; i++) L.push(cil(.0055, .0055, .030, 0, 0xc79a4a, 7, .075 + (i % 2) * .016, .006 + (i > 1 ? .011 : 0))); return junta(L); };
export const COSAS = {
  b_pistola: { texto: 'Balas de pistola', arma: 'pistola', hace: balas(0x7c3b2a, 0xd8c79a) },
  b_revolver: { texto: 'Balas de revólver', arma: 'revolver', hace: balas(0x2f4a5c, 0xd8d2c0) },
  venda: { texto: 'Vendas', hace: () => junta([cil(.034, .034, .062, 0, 0xe9e2d0, 12, 0, .034), cil(.0345, .0345, .008, .010, 0xb8423a, 12, 0, .034), cil(.030, .030, .055, 0, 0xdcd4c0, 12, .066, .030)]) },
  /* una hoja escrita: q.hoja dice cuál */ nota: { texto: 'Leer', hace: () => { const L = [caja(.150, .0025, .205, 0, .0015, 0, 0xe6dcc0)]; for (let i = 0; i < 7; i++) L.push(caja(.110 - (i % 3) * .014 - (i === 6 ? .05 : 0), .0012, .0045, -(i % 3) * .007 - (i === 6 ? .025 : 0), .0032, -.072 + i * .022, 0x3b3a44)); return junta(L); } },
  llave: { texto: 'La llave', hace: () => junta([caja(.012, .008, .062, 0, .005, .022, 0xb89a55), caja(.024, .007, .010, .010, .005, .044, 0xb89a55), caja(.018, .007, .008, .008, .005, .030, 0xb89a55), cil(.022, .022, .009, 0, 0xb89a55, 12, -.022, .005)]) },
  hacha_vera: { texto: 'Tu hacha', da: 'hacha_vera', hace: () => { const g = modelo('hacha_vera'); g.rotation.z = Math.PI / 2; const q = new T.Group(); q.add(g); return q; } }
};
// una pieza suelta (una puerta, un portón) hecha con lo mismo que las paredes
export function pieza(raiz, f) { const Z = { fis: new Fisica(() => 0), cajas: [], mallas: [], hiedras: [], fuegos: [] }, o = new Obra(Z, 3), g = new T.Group(); f(o); for (const _ of o.cerrar(g)) void _; for (const m of Z.mallas) { m.matrixAutoUpdate = true; } raiz.add(g); g.userData.tira = () => { raiz.remove(g); for (const m of Z.mallas) m.geometry.dispose(); }; return g; }
export class Cosas {
  constructor(J) { this.J = J; this.L = []; this.K = []; this.zona = null; }
  juntar(q) { const D = COSAS[q.tipo], m = D.hace(), J = this.J, y = q.y ?? J.mundo.alt(q.x, q.z); m.position.set(q.x, y + .004, q.z); m.rotation.y = q.yaw || 0; m.traverse((o) => { if (o.isMesh) o.frustumCulled = true; }); J.scene.add(m); const o = { ...q, D, m, on: true, v: null, p: V(q.x, y + .03, q.z), cosa: true }; this.L.push(o); return o; }
  // zona: de qué zona es (cuando esa zona se tira, se va con ella)
  mover(q) { const o = { r: 1.5, on: true, zona: this.zona, ...q, p: V(q.x, q.y, q.z), cosa: true }; this.K.push(o); return o; }
  quitar(o) { o.on = false; if (o.m) { this.J.scene.remove(o.m); o.m.traverse((q) => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); o.m = null; } for (const L of [this.L, this.K]) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } }
  vaciar() { for (const o of this.L.slice()) this.quitar(o); this.K.length = 0; }
  // lo que está más a mano: cerca, adelante y a una altura que se alcanza
  cerca(j) { let b = null, m = 9; for (const L of [this.L, this.K]) for (const o of L) { if (!o.on || o.puede && !o.puede()) continue; const dx = o.p.x - j.pos.x, dz = o.p.z - j.pos.z, d = Math.hypot(dx, dz), dy = o.p.y - j.pos.y; if (d > (o.r || 1.45) || dy < -.5 || dy > 1.8) continue; const h = Math.atan2(dx, dz), /* alcanza con que lo mire la cámara */ an = Math.min(Math.abs(angDiff(h, j.yaw)), Math.abs(angDiff(h, this.J.cam.yaw)) + .3); if (an > 1.9 && d > .5) continue; /* lo que se junta va primero: un papel pegado a una caja fuerte */ const s = d + an * .3 - (L === this.L ? .55 : 0); if (s < m) { m = s; b = o; } } return b; }
  usar(o) {
    const J = this.J; if (o.usa) { o.usa(o); return; } const D = o.D; if (o.hoja) { J.cap.lee(o.hoja); } else if (D.arma) { const mu = ARMAS[D.arma].mun, v = J.cap.vera(); v.res[mu] = (v.res[mu] || 0) + o.n; J.son.tocar('cartucho', .9, .9); J.ui.aviso(`${D.texto} +${o.n}`, 1500); } else if (D.da) { J.cap.vera().dar(D.da); J.son.tocar('filo', .8, 1); } else { if (o.tipo === 'venda') { J.cap.vendas += o.n || 1; J.ui.aviso(`Vendas +${o.n || 1}`, 1500); } else { J.cap.tiene.add(o.tipo); J.ui.aviso(D.texto, 1500); } J.son.tocar('tomar', .9, 1); } if (o.al) o.al(o); J.cap.tomadas.add(o.id); this.quitar(o);
  }
}
