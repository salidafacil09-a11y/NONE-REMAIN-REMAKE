// El rojo del Purificador. Lo que viene en rojo no se desvía ni se cubre: atraviesa la guardia y hay que salir de ahí. Y al que rueda lo está
// esperando otro golpe a la salida, que ese sí se puede desviar (ya cambiado, a veces tampoco)
//   ROJOS    por ataque: p qué tan seguido lo elige · sigue con qué te espera después
//   PLAZO    del aviso al golpe, en segundos: [entero, con alas o patas, con poca vida]. Encima va un resto al azar, para el que rueda de memoria
//   tira     una tira de luz que siempre mira a la cámara: la usan el resplandor de la espada y todo lo de acá
//   Brasas   la señal: un destello de cuatro puntas que se ve a través de todo, y la mano (o la pata) envuelta en rojo si no es la espada
import * as T from 'three';
import { U } from './viento.js';
import { damp, sat, smooth } from './util.js';
export const ROJOS = { luna: { p: 1, sigue: ['lunaL', 'lunaL', 'sentencia'] }, lunaL: { p: 1.1, sigue: ['luna', 'luna', 'aguja'] }, sentencia: { p: 1, sigue: ['luna', 'aguja'] }, aguja: { p: 1, sigue: ['luna', 'lunaL'] }, cariR: { p: .5, sigue: ['cariL', 'lunaL'] }, cariL: { p: .5, sigue: ['cariR', 'luna'] }, cariD: { p: 1.2, sigue: ['giro', 'luna'] }, giro: { p: 1.2, sigue: ['cariD', 'lunaL'] }, abrazo: { p: 2.4, sigue: ['cariD', 'luna'] }, picada: { p: 1, sigue: ['luna', 'cariD'] }, pata: { p: 1.2, sigue: ['luna', 'lunaL'] } };
export const PLAZO = [.72, .64, .58], RESTO = .20;
let GEO = null;
// u: uK cuánto se ve · uD cuánto se deshizo · uW destello · uR de luz (0) a rojo (1) · uA ancho en la base y en la punta, y si es un destello
export function tira(u, encima) {
  if (!GEO) { const N = 6, Q = [], I = []; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) Q.push(s, i / N, 0); for (let i = 0; i < N; i++) { const b = i * 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } GEO = new T.BufferGeometry(); GEO.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); GEO.setIndex(I); }
  /* la luz se suma a lo que hay atrás; el rojo lo tapa: sumado sobre el pasto daría naranja */
  const m = new T.Mesh(GEO, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !encima, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: 'uniform float uK; uniform vec3 uA; varying vec2 vU; void main() { float t = position.y; vec4 p = modelMatrix * vec4( 0., t * mix( .12, 1., uK ), 0., 1. ); vec3 a = normalize( ( modelMatrix * vec4( 0., 1., 0., 0. ) ).xyz ), s = normalize( cross( a, p.xyz - cameraPosition ) ); p.xyz += s * position.x * mix( uA.x, uA.y, t ) * mix( 1., 1. - abs( t * 2. - 1. ), uA.z ); vU = vec2( position.x, t ); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform float uK, uD, uW, uR, uT; uniform vec3 uA; varying vec2 vU; void main() { /* sin el max, en el borde sale un pelo negativo y pow() da puntos negros */ float x = max( 0., 1. - abs( vU.x ) ), e = mix( smoothstep( 0., .12, vU.y ) * smoothstep( 1., .86, vU.y ), pow( max( 0., 1. - abs( vU.y * 2. - 1. ) ), .55 ), uA.z ), f = mix( .86 + .14 * sin( vU.y * 24. - uT * 26. ), 1., uA.z ), a = min( 1., x * x * .95 + pow( x, 5. ) * .5 ) * f, k = e * uK * ( 1. - uD ); vec3 b = vec3( 1., .925, .965 ) * ( x * x * ( .42 + .5 * uW ) + pow( x, 9. ) * .5 ), r = vec3( 1., .045, .04 ) * a + vec3( 0., .60, .45 ) * pow( x, 11. ) * .85; gl_FragColor = vec4( mix( b, r, uR ) * k, a * .85 * uR * k ); }' }));
  m.frustumCulled = false; m.visible = false; return m;
}
export const luces = (a, b, z = 0, R = 0) => ({ uK: { value: 0 }, uD: { value: 0 }, uW: { value: 0 }, uR: { value: R }, uT: U.uT, uA: { value: new T.Vector3(a, b, z) } });
export class Brasas {
  constructor(J) {
    this.J = J; this.t = 9; this.k = 0; this.L = [0, 1].map(() => { const u = luces(.30, .16, 0, 1), m = tira(u); m.renderOrder = 62; J.scene.add(m); return { u, m }; });
    this.E = [0, 1].map(() => { const u = luces(.085, .085, 1, 1), m = tira(u, true); m.renderOrder = 63; J.scene.add(m); return { u, m }; });
  }
  avisa() { this.t = 0; }
  apaga() { this.t = 9; this.k = 0; for (const q of [...this.L, ...this.E]) q.m.visible = false; }
  // on: hay una mano (o una pata) en rojo · S: los tramos que envuelve, [desde, hasta] · p: dónde va el destello
  update(dt, on, S, p) {
    this.t += dt; if (S.length || this.k > .02) { this.k = damp(this.k, on ? 1 : 0, on ? 16 : 11, dt); this.L.forEach((q, i) => { const s = S[i], v = this.k > .03 && (!!s || q.m.visible); q.m.visible = v; q.u.uK.value = this.k; if (v && s) pon(q.m, s[0], s[1]); }); if (this.k <= .03) for (const q of this.L) q.m.visible = false; }
    const u = this.t / .46, v = u < 1 && !!p; for (const q of this.E) q.m.visible = v; if (!v) return; const l = .4 + 1.9 * Math.pow(sat(u / .18), .6) - .8 * smooth(.3, 1, u), k = 1 - smooth(.42, 1, u), c = this.J.camera, g = .30 * (1 - u); this.E.forEach((q, i) => { const a = g + i * 1.5708; _d.set(Math.sin(a), Math.cos(a), 0).applyQuaternion(c.quaternion); const h = l * (i ? .72 : 1) * .5; _a.copy(p).addScaledVector(_d, -h); _b.copy(p).addScaledVector(_d, h); q.u.uK.value = k; q.u.uA.value.x = q.u.uA.value.y = .24 * (1 - .45 * u); pon(q.m, _a, _b); });
  }
}
// la tira va de a hasta b
function pon(m, a, b) { _y.subVectors(b, a); const l = _y.length() || 1; _y.multiplyScalar(1 / l); _x.set(_y.y, -_y.x, .013).normalize(); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y); m.position.copy(a); m.quaternion.setFromRotationMatrix(_M.makeBasis(_x, _y, _z)); m.scale.set(1, l, 1); m.updateMatrixWorld(); }
const V = () => new T.Vector3(), _a = V(), _b = V(), _d = V(), _x = V(), _y = V(), _z = V(), _M = new T.Matrix4();
