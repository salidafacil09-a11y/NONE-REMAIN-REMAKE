// Mira asistida: al levantar un arma de fuego la mira se va al enemigo que esté más cerca del centro, si está adentro del alcance. Es un
// empujón al apuntar y nada más: después apuntás vos (al pasarle por encima la cámara gira un poco más despacio). Va al pecho, nunca a la
// cabeza. No atraviesa paredes, no busca al que se rindió y con mouse no actúa
//   nivel   0 no · 1 muy leve · 2 leve · 3 normal. En todos es lo mismo: cambia qué tan lejos del centro llega
import { angDiff, clamp, smooth } from './util.js';
import * as T from 'three';
const NIV = [null, { a: .048, frena: .12 }, { a: .095, frena: .20 }, { a: .155, frena: .28 }], LARGO = .62, LEJOS = 45, MANO = .05, RAPIDO = 17, GIRO = 3.2, _p = new T.Vector3();
// cuánto le falta a la mira para llegar al pecho de q: giro, altura y distancia
function falta(c, q, o) { const p = c.J.fij.punto(q, _p), x = p.x - c.pos.x, y = p.y - c.pos.y, z = p.z - c.pos.z, h = Math.hypot(x, z); o.y = angDiff(Math.atan2(x, z), c.yaw); o.p = Math.atan2(y, h) - c.pitch; o.d = h; return o; }
const _o = { y: 0, p: 0, d: 0 };
// a cuánto está del cuerpo (no del centro del pecho: de cerca una persona ocupa mucho más)
const afuera = (o) => Math.hypot(Math.max(0, Math.abs(o.y) - .24 / o.d), Math.max(0, Math.abs(o.p) - .45 / o.d));
const vale = (J, q) => J.fij.vale(q) && q.est !== 'rendido' && !q.muerto;
function busca(c, N) { const J = c.J, L = []; for (const q of J.blancos) { if (!vale(J, q)) continue; falta(c, q, _o); if (_o.d > LEJOS || Math.abs(_o.y) > 1) continue; const e = afuera(_o); if (e < N.a) L.push([e + _o.d * .0012, q]); } L.sort((a, b) => a[0] - b[0]); for (const l of L) if (J.fij.ve(l[1])) return l[1]; return null; }
export function asiste(c, dt, j) {
  const J = c.J, N = NIV[J.op.asiste ?? 1], si = !!N && J.ent.usa !== 'teclado' && !J.med.on && !J.cap.cine.on && !J.cap.manejo && !j.muerto, ap = si && !!j.apu; c.fr = 1;
  if (ap && !c.eraApu) { c.asQ = busca(c, N); c.asT = 0; c.asM = 0; } c.eraApu = !!j.apu; if (!ap) { c.asQ = null; return; }
  if (c.asQ) {
    const q = c.asQ; c.asT += dt; if (c.asT > LARGO || c.asM > MANO || !vale(J, q)) c.asQ = null;
    else { /* arranca suave, y sigue al cuerpo mientras la cámara todavía se está acercando */ falta(c, q, _o); const k = (1 - Math.exp(-RAPIDO * smooth(-.02, .12, c.asT) * dt)); c.ty += clamp(angDiff(c.yaw + _o.y, c.ty) * k, -GIRO * dt, GIRO * dt); c.tp = clamp(c.tp + clamp((c.pitch + _o.p - c.tp) * k, -GIRO * dt, GIRO * dt), -1.05, .95); }
  }
  for (const q of J.blancos) { if (!vale(J, q)) continue; falta(c, q, _o); if (_o.d > LEJOS || Math.abs(_o.y) > .5) continue; const e = afuera(_o); if (e < .03) c.fr = Math.min(c.fr, 1 - N.frena * (1 - e / .03)); }
}
