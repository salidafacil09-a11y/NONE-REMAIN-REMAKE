// La cámara acompaña: mientras corrés, caminás o rodás se va acomodando sola detrás de para dónde vas, sin tirones. Mueve lo mismo que mueve
// el dedo (camara.ty / tp), y apenas tocás la cámara mandás vos
//   de costado        gira hacia ese lado; cuanto más rápido vas, más rápido gira. Yendo hacia la cámara no gira: daría vueltas sin fin
//   uno al lado       si corrés alrededor de alguien que tenés adelante casi no gira: lo que querés es seguir viéndolo
//   persiguiendo      con alguien que se te escapa adelante, lo va dejando en el centro
//   arranca y frena   la velocidad de giro también se suaviza (dos veces): nunca pega un salto
import { angDiff, clamp, damp, lerp, smooth } from './util.js';
const CORRE = 1.38, CAMINA = .70, RUEDA = .75, ESPERA = [.45, 1.15], TOPE = 1.1;
// cuánto gira según cuánto se desvía de la cámara: nada derecho, todo de costado, nada de frente a la cámara
const forma = (m) => smooth(.10, 1.05, m) * (1 - smooth(2.30, 2.98, m));
const manda = (J, j) => J.cap.manejo || J.cap.cine.on || J.med.on || J.mue.abierto || J.fij.q || j.apu || j.apT || j.apunta || j.trepa || j.toma || j.tira || j.suj || j.rem || j.cine || j.muerto || j.golpe || j.escucha;
export function rumbo(c, dt, j) {
  const J = c.J, k = J.op.acompana ?? 1, ve = Math.hypot(j.vel.x, j.vel.z), mano = smooth(ESPERA[0], ESPERA[1], c.tMan); let w = 0;
  if (k && mano > 0 && ve > .7 && !manda(J, j)) {
    const va = Math.atan2(j.vel.x, j.vel.z), a = angDiff(va, c.ty); let lib = 1, q = null, m = 1e9;
    for (const e of J.blancos) {
      if (!e.on || !e.hostil) continue; const x = e.pos.x - j.pos.x, z = e.pos.z - j.pos.z, d = Math.hypot(x, z) || 1, b = angDiff(Math.atan2(x, z), c.ty), v = e.vel; if (d > 14) continue;
      if (Math.abs(b) < 1.0) lib = Math.min(lib, lerp(.30, 1, smooth(3.5, 7, d)));
      /* se escapa: se aleja de vos, o le venís pegando */ if (Math.abs(a) < .6 && Math.abs(b) < .75 && ve > 3 && d > 1.3 && (v && (v.x * x + v.z * z) / d > 1 || e === J.hit.ultQ && J.hit.t - J.hit.tUlt < 4) && d < m) { m = d; q = b; }
    }
    if (q !== null) w = clamp(q * 2, -TOPE, TOPE); else w = Math.sign(a) * forma(Math.abs(a)) * lerp(CAMINA, CORRE, smooth(1.8, 5.2, ve)) * (j.esq ? RUEDA : 1) * lib;
    w *= k * mano * (1 - .35 * (c.int || 0)) * (1 - Math.min(1, c.wF || 0));
    /* corriendo, si quedó mirando muy arriba o al piso, vuelve de a poco */ if (ve > 3) { const e = c.tp < -.30 ? -.30 : c.tp > .10 ? .10 : c.tp; c.tp += (e - c.tp) * (1 - Math.exp(-1.1 * k * mano * dt)); }
  }
  /* frena antes de lo que arranca; al tocar la cámara o apuntar, enseguida */ const r = c.tMan < .05 || j.apu || j.apT ? 30 : Math.abs(w) < Math.abs(c.w1 || 0) ? 13 : 7.5; c.w1 = damp(c.w1 || 0, w, r, dt); c.w2 = damp(c.w2 || 0, c.w1, r, dt); if (Math.abs(c.w2) > 1e-4) c.ty += c.w2 * dt;
}
