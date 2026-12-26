// Un cuerpo que no se mueve más: se lo acomoda con el mismo esqueleto de los demás, se lo congela en esa pose y queda como una malla común
// (sin huesos no cuesta casi nada). Sirve para los muertos del camino, con el modelo que haya
//   pose(P, an)   la misma libreta de poses que usan todos (animacion.js)
import * as T from 'three';
import { Actor } from './actor.js';
import { POSE } from './descanso.js';
import { K } from './animacion.js';
import { cortable } from './viento.js';
import { lisa } from './sombreado.js';
import { TEX } from './arte.js';
import { estatua } from './esqueleto.js';
import { CuerpoBen } from './benditocuerpo.js';
import { colores, vestuario } from './vestuario.js';
const MU = {};
// look: quién era ({ m, pz, t }, vestuario.js)
export function congelar(J, pose, look) {
  const v_ = vestuario('peleador', () => true, look), a = new Actor(J, v_.m); a.vestir(v_); a.armar({}, 'manos'); a.poseExtra = (P) => { pose(P, a.an); }; for (let i = 0; i < 24; i++) a.paso(.033); const R = a.per.root, m = a.per.mesh; R.updateMatrixWorld(true); m.skeleton.update();
  const g = m.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = colores(g, m.material, new Float32Array(n * 3)), inv = new T.Matrix4().copy(R.matrixWorld).invert().multiply(m.matrixWorld), v = new T.Vector3(), w = new T.Vector3(), no = new T.Vector3(), nn = g.attributes.normal;
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); w.fromBufferAttribute(g.attributes.position, i); no.fromBufferAttribute(nn, i); w.addScaledVector(no, .02); m.applyBoneTransform(i, w); v.applyMatrix4(inv); w.applyMatrix4(inv).sub(v).normalize(); P.set([v.x, v.y, v.z], i * 3); N.set([w.x, w.y, w.z], i * 3); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); o.setAttribute('uv', g.attributes.uv.clone()); o.setAttribute('color', new T.BufferAttribute(C, 3)); o.setIndex(g.index ? g.index.clone() : null); o.computeBoundingSphere(); const M = MU[v_.m] || (MU[v_.m] = lisa(cortable(new T.MeshLambertMaterial({ map: m.material.map, vertexColors: true }))));
  const me = new T.Mesh(o, M); me.castShadow = me.receiveShadow = true; me.renderOrder = 1; J.din.remove(R); m.skeleton.dispose(); return me;
}
// sentado en un banco de alto h, la cabeza echada para atrás, mirando el cielo
export const mirandoElCielo = (h) => (P, an) => { POSE.banco(P, 1, { t: 0, alto: h, cruza: true }, an); const v = P.v; v[K.co + 1] = -.20; v[K.co + 2] = .05; v[K.gc + 1] = -.06; v[K.cz] = .16; v[K.cz + 1] = -.82; v[K.ca + 2] += .05; };
// un Bendito que ya no es: de rodillas, mirando para arriba, seco hace mucho
let S = null, MS = null;
export function santo() { if (!S) { const b = new CuerpoBen(['#b8aa9c', '#ece6da', '#dcd4c8']); for (let k = 0; k < 120; k++) b.update(1 / 30, { v: 0, cielo: 1, clip: ['rodilla', .5], lento: false }); S = estatua(b.per, ['cuerpo', 'brazL', 'brazR', 'cab1']); S.esc = b.per.esc; S.computeBoundingSphere(); } if (!MS) MS = lisa(cortable(new T.MeshLambertMaterial({ map: TEX.bendito, vertexColors: true }))); const m = new T.Mesh(S, MS); m.scale.setScalar(S.esc); m.castShadow = m.receiveShadow = true; m.renderOrder = 1; return m; }
