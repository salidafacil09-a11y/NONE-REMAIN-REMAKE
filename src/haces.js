// El sol que entra por una ventana: unas láminas paralelas, casi transparentes, estiradas en la dirección de la luz. Es un dibujo solo y no
// ilumina: la mancha en el piso la hace la sombra de verdad
//   ventanas   [x, y, z, ancho, alto, eje] centro del hueco · eje: 'x' si la pared corre a lo largo de x, 'z' si corre a lo largo de z
import * as T from 'three';
import { SOL } from './sol.js';
let M = null;
export const matHaz = () => M || (M = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, toneMapped: false, uniforms: { uK: { value: .085 } }, vertexShader: 'varying vec2 vU; varying float vD; void main() { vU = uv; vec4 p = modelViewMatrix * vec4( position, 1. ); vD = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uK; varying vec2 vU; varying float vD; void main() { float a = 1. - vU.x, b = smoothstep( 0., .22, vU.y ) * smoothstep( 1., .78, vU.y ); gl_FragColor = vec4( vec3( 1., .84, .58 ) * uK * a * sqrt( a ) * b * smoothstep( .25, 1.3, vD ), 1. ); }' }));
export function haces(L, largo = 3.1, n = 6) {
  const P = [], U = [], I = [], d = SOL.clone().multiplyScalar(-largo); for (const [x, y, z, w, h, eje] of L) for (let i = 0; i < n; i++) { const s = ((i + .5) / n - .5) * w, X = eje === 'x' ? x + s : x, Z = eje === 'x' ? z : z + s, b = P.length / 3; for (const [k, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(X + d.x * k, y + (v - .5) * h + d.y * k, Z + d.z * k); U.push(k, v); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); const m = new T.Mesh(g, matHaz()); m.renderOrder = 8; m.matrixAutoUpdate = false; return m;
}
