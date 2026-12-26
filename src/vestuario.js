// Quién se pone qué. Los cuatro cuerpos son de todos: acá se elige cuál le toca a cada clase y de qué color va cada cosa, así no hay dos
// iguales en la misma pelea. Para cambiarles la ropa alcanza con tocar este archivo
//   cuerpos   saco (encapuchado) · chaleco (con pañuelo) · campera (ella) · musculosa (a cara descubierta)
//   cabeza    casco · obra · moto · soldar · gorra · gorro · mascara (la del jefe). No todos los cuerpos llevan todo: arte/gente.json
import * as T from 'three';
import { TEX, HUMANOS } from './arte.js';
import { conSombra } from './sombreado.js';
import { CARA_FP, CARA_V, CARA_VP, uniformes } from './caras.js';
import { SOMBRA } from './sombreado.js';
import { NOM, vestido } from './esqueleto.js';
// ---------- colores ----------
const PIEL = { blanca: ['e2ab8a', 'd99f7c', 'e9b898'], marron: ['b27a55', 'a36a46', 'bf8a64'], negra: ['6b4630', '583828', '7a5038'] };
const PELO = { negro: ['1b1715', '26201d'], castano: ['4a3020', '5e3f29', '38261b'], rubio: ['b48a50', 'c49d62', 'a27a42'], rojo: ['84452a', '733a22'] };
// qué pelo es común con cada piel (cuántas veces de cada diez)
const VA = { blanca: { negro: 2, castano: 4, rubio: 2, rojo: 2 }, marron: { negro: 5, castano: 4, rubio: .5, rojo: .5 }, negra: { negro: 8, castano: 2 } };
const REMERA = ['973c32', '3c5c80', '486c4c', 'ad8a3e', 'cfc9ba', '2d2e33', '7c7e80', '8f5839', '3f6a70', '67323f', '7896a6', '564a69', '7c8652', 'ad8078'];
const RAYA = { '973c32': 'd6d0c0', '3c5c80': 'd6d0c0', '486c4c': 'd2c48a', ad8a3e: '2d2e33', cfc9ba: '3c5278', '2d2e33': '973c32', '7c7e80': '2d2e33', '8f5839': '3a2f28', '3f6a70': 'd6d0c0', '67323f': 'bfa66a', '7896a6': 'e0dccf', '564a69': 'c9b46a', '7c8652': '3b4430', ad8078: '5e3038' };
const CHALECO = ['5a6242', '38465a', '7a5e40', '303236', '8a8060', '5f666a', '5c3434'], CAMPERA = ['6b7a56', '3a4c6a', '86492f', '2f3136', '7a6a4e', '8d8a80', '5e2f38', '4a6a6c'], MANGA = ['d6d0c0', '2f3136', 'b09a62'], SACO = ['6a5c48', '39424c', '77745f', '4c3c34', '565e48', '2f3034'], PARCHE = ['8a7654', '7c382c', '585a4a', '84502f', '4a5868'];
const PANTALON = ['3d4a62', '867a5c', '545c44', '5a4b3c', '3e4044', '2c2d31', '9d9072', '6a665c'], CAMO = [['5f6a48', '3a4230'], ['8a7c5a', '5b4a36'], ['6c7072', '3c3f43'], ['7a7450', '4a4a34']];
const BOTA = ['3c2e24', '2b2826', '5a432f', '69503a'], ZAPA = ['2d2e32', '8a4034', '3c4f6c', 'bfb9aa', '505c46', '6a4a34'], PANUELO = ['2f3135', '87332b', '505e44', 'b8ac8c', '36506a', '5a4734', 'a87a3a'], CUERO = ['553c29', '3c2d23', '604731', '302b28'];
const CABEZA = { casco: ['5a6146', '4b4e51', 'cfc9b8', '303236'], obra: ['cc9c30', 'd2ccbc', 'ad5230', '40668a'], moto: ['9c3a30', '2e3034', 'd0ccbf', '3c5a80', 'b98f38'], soldar: ['4b4d50', '6c4c32', '323438'], gorra: ['2f3135', '8a3a30', '3c5272', '56643f', 'b8ac8c'], gorro: ['303236', '753430', '4d5e46', '857555', '38506a'], mascara: ['cbc3ae'] };
const BRAZO = 'a3221a';
// ---------- clases ----------
//   m      cuerpos posibles (con cuánta frecuencia) · c  qué lleva en la cabeza, por cuerpo o para todos ('' es nada)
//   el resto pisa los colores de arriba cuando la clase tiene los suyos
const CLASE = {
  peleador: { m: { musculosa: 4, chaleco: 3, campera: 3 }, c: { '': 6, gorra: 1.5, gorro: 1.2, casco: .8, moto: .6 } },
  bruto: { m: { musculosa: 5, chaleco: 4 }, c: { soldar: 4, moto: 2.5, casco: 2.5, obra: 1.5 } },
  sigiloso: { m: { saco: 6, chaleco: 2, campera: 2 }, c: { '': 5, gorro: 3 }, saco: ['2f3034', '39424c', '3a3a34'], chaleco: ['303236', '38465a'], campera: ['2f3136', '3a4c6a'], remera: ['2d2e33', '4a4c50', '3c4a44'], pantalon: ['2c2d31', '3e4044', '3a4030'], panuelo: ['2f3135', '3a4436', '2e3a48'], camo: .1 },
  pistolero: { m: { campera: 4, musculosa: 3, chaleco: 4 }, c: { '': 6, gorra: 3, gorro: 1.5, obra: .7 } },
  escopetero: { m: { chaleco: 5, musculosa: 4 }, c: { '': 3, casco: 2, obra: 2, gorra: 2, moto: 1 } },
  tirador: { m: { saco: 4, chaleco: 4, campera: 2 }, c: { '': 3, gorra: 3, gorro: 2 }, saco: ['6a5c48', '565e48', '77745f'], chaleco: ['5a6242', '8a8060', '7a5e40'], panuelo: ['505e44', '5a4734', 'b8ac8c'], camo: .7 },
  arquero: { m: { saco: 5, campera: 3, musculosa: 2 }, c: { '': 7, gorro: 2 }, saco: ['565e48', '4c3c34', '6a5c48', '39424c'], camo: .3 },
  jefe: { m: { saco: 1 }, c: { mascara: 1 }, saco: ['26262a'], remera: ['4a4644'], parche: ['5c2420'], panuelo: ['5e1f1b'], pantalon: ['26272b'], cuero: ['3a2a20'], bota: ['241f1c'], signo: '1a1513', camo: 0 }
};
const R = Math.random, una = (L) => L[R() * L.length | 0], peso = (o, vale = () => true) => { const K = Object.keys(o).filter(vale); let s = 0; for (const k of K) s += o[k]; let r = R() * s; for (const k of K) if ((r -= o[k]) <= 0) return k; return K[K.length - 1]; };
const _c = new T.Color(), _d = new T.Color(), mez = (a, b, k) => '' + _c.set('#' + a).lerp(_d.set('#' + b), k).getHexString();
// los últimos que salieron: que no se repita la remera, ni la misma cara en el mismo cuerpo
const usados = [];
// hay(m): si queda un cuerpo de esos libre · o: { m, pz, varon, t } para pedir uno en particular
export function vestuario(tipo, hay = () => true, o = {}) {
  const C = CLASE[tipo] || CLASE.peleador, va = (m) => !(o.varon && HUMANOS[m].mujer); let v = null;
  for (let i = 0; i < 14; i++) {
    const m = o.m || peso(C.m, (k) => va(k) && (i > 9 || hay(k))) || peso(C.m, va), D = HUMANOS[m], pz = o.pz ?? peso(C.c, (k) => !k || k in D.pz) ?? '', pi = peso({ blanca: 4, marron: 3.4, negra: 2.6 }), pe = peso(VA[pi]), piel = una(PIEL[pi]), pelo = una(PELO[pe]), remera = una(C.remera || REMERA), cam = R() < (C.camo ?? .28) ? una(CAMO) : null, pant = cam ? cam[0] : una(C.pantalon || PANTALON);
    const ab = m === 'chaleco' ? una(C.chaleco || CHALECO) : m === 'campera' ? una(C.campera || CAMPERA) : una(C.saco || SACO), pan = una(C.panuelo || PANUELO), cb = m === 'chaleco' && cam && R() < .5, cas = pz ? una(CABEZA[pz]) : '808080';
    v = { m, pz, mujer: !!D.mujer, k: [m + remera, m + piel + pelo, m === 'saco' ? m + pan : m + ab], t: { piel, pelo, remera, estampa: R() < (m === 'musculosa' ? .6 : .4) ? RAYA[remera] || remera : remera, abrigo: cb ? cam[0] : ab, ribete: cb ? cam[1] : m === 'campera' ? R() < .35 ? una(MANGA) : ab : m === 'saco' ? una(C.parche || PARCHE) : ab, pantalon: pant, camo: cam ? cam[1] : pant, bota: una(C.bota || (m === 'campera' || m === 'musculosa' ? ZAPA : BOTA)), panuelo: pan, dibujo: R() < .38 ? _c.set('#' + pan).getHSL({}).l > .3 ? '221e1c' : 'cfc8b6' : pan, cuero: una(C.cuero || CUERO), brazo: BRAZO, casco: cas, signo: C.signo || (_c.set('#' + cas).getHSL({}).l > .36 ? '26211f' : 'd8d2c2'), barba: m === 'musculosa' && R() < .62 ? mez(piel, mez(pelo, '000000', .25), .52 + R() * .34) : piel, ...o.t } };
    if (!v.k.some((q) => usados.includes(q))) break;
  } usados.push(...v.k); while (usados.length > 18) usados.shift(); return v;
}
// ---------- el material ----------
// las dos tintas de cada triángulo se buscan en los vértices; el píxel lee una sola textura
const TI = ['nada', 'piel', 'pelo', 'remera', 'abrigo', 'pantalon', 'bota', 'panuelo', 'cuero', 'brazo', 'casco', 'estampa', 'camo', 'ribete', 'barba', 'dibujo', 'signo'];
export function matGente(id) {
  const m = new T.MeshLambertMaterial({ map: TEX[HUMANOS[id].tex], flatShading: true }), u = m.ropa = { uT: { value: TI.map(() => new T.Vector3(.5, .5, .5)) }, uHe: { value: new T.Vector2(0, 0) } }, ge = m.gesto = uniformes(id);
  m.tenir = (t) => { TI.forEach((k, i) => { if (!t[k]) return; _c.set('#' + t[k]); u.uT.value[i].set(_c.r, _c.g, _c.b); }); u.uHe.value.set(0, 0); };
  m.onBeforeCompile = (sh) => { conSombra(sh); Object.assign(sh.uniforms, u, ge); sh.vertexShader = 'attribute vec4 par; uniform vec3 uT[ 17 ]; flat varying vec3 vTa, vTb;\n' + CARA_VP + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vTa = uT[ int( par.x + .5 ) ]; vTb = uT[ int( par.y + .5 ) ];\n' + CARA_V('abs( par.x - 1. ) < .5 ? position.z - .02 : - 1.'));
    sh.fragmentShader = 'flat varying vec3 vTa, vTb; uniform vec2 uHe;\n' + CARA_FP + sh.fragmentShader.replace('#include <map_fragment>', `{ vec4 tx = texture2D( map, vMapUv ); vec3 c = tx.rgb * mix( vTa, vTb, smoothstep( .56, .94, tx.a ) ) * 2.;
      /* el gesto: hasta .5 el alfa es cuánto tapa; de ahí para arriba, cuánto es color de verdad (el blanco del ojo, los dientes) y no piel */ { vec4 k = casillero(); c = mix( c, k.rgb * mix( vTa * 2., vec3( 1. ), smoothstep( .56, .94, k.a ) ), min( 1., k.a * 2. ) ); }
      /* sangre: manchas que se agrandan con lo que lleva recibido */ if ( uHe.x > 0. ) { vec2 q = vMapUv * 52.; float s = sin( q.x + 1.9 * sin( q.y * .83 ) ) * sin( q.y * 1.13 + 1.6 * sin( q.x * .71 ) ) * .5 + .5; s = smoothstep( 1.03 - .36 * uHe.x, 1.14 - .36 * uHe.x, s + .09 * sin( q.x * 5.3 ) * sin( q.y * 4.7 ) ); c = mix( c, vec3( .095, .006, .005 ) * ( .4 + tx.g ), s * .86 ); }
      diffuseColor.rgb = c + uHe.y * vec3( .5, .42, .3 ); }`); };
  m.customProgramCacheKey = () => 'humano'; return m;
}
// el color de cada punto, ya mezclado: para los que quedan quietos para siempre y se dibujan como una malla común (cuerpo.js)
export function colores(g, mat, C) { const p = g.attributes.par.array, T_ = mat.ropa.uT.value; for (let i = 0; i < p.length / 4; i++) { const a = T_[p[i * 4]], b = T_[p[i * 4 + 1]], k = p[i * 4 + 2] / 255; C[i * 3] = (a.x + (b.x - a.x) * k) * 2; C[i * 3 + 1] = (a.y + (b.y - a.y) * k) * 2; C[i * 3 + 2] = (a.z + (b.z - a.z) * k) * 2; } return C; }
// ---------- el casco que sale volando ----------
// la misma malla, dibujando solo esa pieza, con un esqueleto de mentira: el hueso de la cabeza anda suelto y el resto no existe
const V = () => new T.Vector3(), _a = V(), _q = new T.Quaternion(), CAB = NOM.indexOf('head');
export class Volados {
  constructor(J) { this.J = J; this.L = []; for (const m in HUMANOS) { this.hacer(m); for (const z of ['', ...Object.keys(HUMANOS[m].pz)]) { vestido(m, z); if (z) vestido(m, z, true); } } }
  hacer(id) { const H = Array.from({ length: CAB + 1 }, () => new T.Bone()), m = new T.SkinnedMesh(vestido(id, Object.keys(HUMANOS[id].pz)[0], true), matGente(id)), g = new T.Group(); for (const h of H) g.add(h); m.bind(new T.Skeleton(H, H.map(() => new T.Matrix4())), new T.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.boundingSphere = new T.Sphere(V(), 1); m.customDepthMaterial = SOMBRA.piel; g.add(m); g.visible = false; this.J.din.add(g); const o = { g, m, h: H[CAB], v: V(), w: V(), c: V(), t: 0, id }; this.L.push(o); return o; }
  // e: a quién se le vuela · dir: para dónde venía el golpe
  saca(e, dir, f = 1) {
    const per = e.per, z = per.puesto; if (!z) return; let o = this.L.find((q) => q.id === per.id && !q.g.visible) || (this.L.length < 6 ? this.hacer(per.id) : this.L.filter((q) => q.id === per.id).sort((a, b) => b.t - a.t)[0]); if (!o) o = this.hacer(per.id); per.root.updateMatrixWorld(true); o.m.geometry = vestido(per.id, z, true); o.m.material.tenir(e.cu.look.t); per.pieza(''); const h = per.H[CAB];
    // el giro es alrededor del medio del casco, no del cuello
    o.inv = o.m.skeleton.boneInverses[CAB].copy(per.mesh.skeleton.boneInverses[CAB]); const g = o.m.geometry, P = g.attributes.position; if (!g.medio) { const b = new T.Box3(); for (const i of g.index.array) b.expandByPoint(_a.fromBufferAttribute(P, i)); g.medio = b.getCenter(V()); g.bajo = (b.max.y - b.min.y) * .38; } o.c.copy(g.medio).applyMatrix4(o.inv); o.inv.premultiply(new T.Matrix4().makeTranslation(-o.c.x, -o.c.y, -o.c.z)); o.bajo = g.bajo * per.esc;
    h.updateWorldMatrix(true, false); o.h.position.copy(o.c).applyMatrix4(h.matrixWorld); h.getWorldQuaternion(o.h.quaternion); o.h.scale.setScalar(per.esc); o.v.set(dir.x * 2.2 * f + (R() - .5) * 1.2, 2.6 + R() * 1.1, dir.z * 2.2 * f + (R() - .5) * 1.2); o.w.set(R() - .5, (R() - .5) * .6, R() - .5).multiplyScalar(17); o.t = .001; o.g.visible = true; o.quieto = false;
  }
  borrar() { for (const o of this.L) { o.g.visible = false; o.t = 0; } }
  paso(dt) {
    for (const o of this.L) { if (!o.g.visible) continue; o.t += dt; if (o.t > 14) { o.h.position.y -= dt * .1; if (o.t > 17) { o.g.visible = false; continue; } } if (o.quieto) continue; const p = o.h.position; o.v.y -= 12 * dt; const x = p.x, z = p.z; p.addScaledVector(o.v, dt); const s = this.J.mundo.fis.piso(p.x, p.z, p.y + .1, .1), w = o.w.length(); if (w > .01) { _q.setFromAxisAngle(_a.copy(o.w).divideScalar(w), w * dt); o.h.quaternion.premultiply(_q); }
      if (s > p.y + .12) { p.x = x; p.z = z; o.v.x *= -.35; o.v.z *= -.35; } else if (p.y < s + o.bajo) { p.y = s + o.bajo; if (o.v.y < -1) { this.J.son.sonar('sarten', Math.min(.7, -o.v.y * .16), 1.25 + R() * .3, p, .2); } o.v.y = o.v.y < -1.2 ? -o.v.y * .32 : 0; o.v.x *= .62; o.v.z *= .62; o.w.multiplyScalar(.5); if (Math.abs(o.v.y) < .1 && Math.hypot(o.v.x, o.v.z) < .15) o.quieto = true; } }
  }
}
