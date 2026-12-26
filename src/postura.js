// La postura: una barra que no se ve. La llena cada desvío y, bastante menos, lo que se le pega. Si se lo deja tranquilo se le baja sola,
// más despacio cuanto más herido está: por eso conviene no soltarlo. Cuando se llena queda abierto y ahí entra un remate (remates.js)
//   max     cuántos desvíos "de los comunes" aguanta (cada arma pesa distinto: desvio.js)
//   v · t   cuánto lleva · hace cuánto que nadie lo aprieta
import * as T from 'three';
import { B } from './esqueleto.js';
import { vibra } from './tacto.js';
import { clamp, lerp } from './util.js';
const CALMA = 2.8, BAJA = .42;
// cuánto suma cada golpe que entra, medido en desvíos · seguidos: lo que gana cada desvío pegado al anterior
export const LIVIANO = .16, PESADO = .50, SEGUIDOS = .08;
export class Postura {
  constructor(max = 4) { this.cero(max); }
  cero(max = this.max) { this.v = 0; this.t = 9; this.max = max; }
  // devuelve true cuando se rompe (y arranca de nuevo desde cero)
  sube(k) { this.v += k; this.t = 0; if (this.v < this.max - .01) return false; this.v = 0; return true; }
  // los golpes la llenan pero nunca la rompen solos: el último empujón es un desvío o un golpe pesado
  roza(k, tope = .92) { this.t = 0; this.v = Math.max(this.v, Math.min(this.max * tope, this.v + k)); }
  // vida: cuánta le queda, de 0 a 1
  paso(dt, vida = 1) { this.t += dt; if (this.t > CALMA && this.v > 0) this.v = Math.max(0, this.v - dt * BAJA * lerp(.35, 1, clamp(vida, 0, 1))); }
  get k() { return this.v / this.max; }
}
// ---------- se rompió ----------
// el instante: un crujido de acero, un fogonazo en el pecho y el mundo que se frena. Desde acá, el botón de atacar remata
// suave: se la rompió otro (la compañera, un infectado): se ve y se oye, pero el mundo no se frena
export function rompe(J, e, p, suave) {
  const F = J.fx, c = J.cam.pos, dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, l = Math.hypot(dx, dy, dz) || 1, x = p.x + dx / l * .3, y = p.y + dy / l * .3, z = p.z + dz / l * .3; J.son.sonar('quiebre', 1, 1, p, .5); F.mas(x, y, z, 0, 0, 0, 1, .92, .80, 1, .55, .09, { k: 0, fr: 0, gr: 0, cr: 2.5 }); F.mas(x, y, z, 0, 0, 0, 1, .22, .12, .9, .34, .26, { k: 0, fr: 0, gr: 0, cr: 1.2 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, v = 3.4 + Math.random() * 2.6, ux = -dz / l, uz = dx / l; F.mas(x, y, z, ux * Math.cos(a) * v, Math.sin(a) * v, uz * Math.cos(a) * v, 1, .55 + Math.random() * .3, .30, 1, .016, .22 + Math.random() * .12, { k: 1, fr: 3, gr: 1 }); }
  if (suave) { if (J.ali && suave.dueno === J.ali) J.ali.abrio(e); return; } J.lenta(.22, .30); J.freno(.05); J.cam.golpe(.42); J.cam.fk.v -= 70; vibra(J, 60); void e;
}
// el punto rojo en el pecho mientras se lo puede rematar. Late, y al final titila: se está por levantar
export function marca(J, e, queda) {
  const H = e.per.H, c = J.cam.pos; _p.setFromMatrixPosition(H[B.chest].matrixWorld); const dx = c.x - _p.x, dy = c.y - _p.y, dz = c.z - _p.z, l = Math.hypot(dx, dy, dz) || 1, k = .5 + .5 * Math.sin(J.reloj * 11), ap = queda < .7 && Math.sin(J.reloj * 38) < 0 ? .25 : 1; _p.x += dx / l * .26; _p.y += dy / l * .26; _p.z += dz / l * .26; J.fx.mas(_p.x, _p.y, _p.z, 0, 0, 0, 1, .10, .05, .55 * ap, .085 + .03 * k, .034, { fr: 0, gr: 0 }); J.fx.mas(_p.x, _p.y, _p.z, 0, 0, 0, 1, .55, .42, 1 * ap, .030, .034, { fr: 0, gr: 0 });
}
const _p = new T.Vector3();
