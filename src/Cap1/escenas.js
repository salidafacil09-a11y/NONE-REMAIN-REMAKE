// Vera se despierta. Las otras escenas con cámara propia: entrega.js (Eira le da las armas) y final.js (la plaza). Las del garaje y la capilla son
// tan cortas que están en guion.js
import { POSE } from '../descanso.js';
import { sujetar, soltar } from '../sujeto.js';
import { K, l1 } from '../posa.js';
import { damp, lerp, smooth } from '../util.js';
// ---------- Vera en la cama ----------
function sentada(j, P, q) { const w = 1 - smooth(0, 1, q.sale || 0), an = j.an; POSE.banco(P, w, { t: q.t, alto: .47 }, an); const v = P.v, l = q.alza || 0; l1(P, K.cz + 1, lerp(.42, -.08, l), w); l1(P, K.cz, lerp(0, -.35, l), w); void v; }
export function despierta(c) {
  const J = c.J, j = J.jug, q = sujetar(j, 'cama', { con: true, oculta: true, mez: .02, dura: 1e9, pose: sentada }); c.negra(true, 0); const golpes = (n, f = 1) => (x) => { if (x) return; let k = 0; const t = setInterval(() => { if (!c.on || k++ >= n) { clearInterval(t); return; } J.son.impacto(c.voz, 'madera', 'mano'); if (f > 1) J.son.sonar('golpeB', .5, .8, c.voz, .1); }, 190); };
  c.cine.correr({ dur: 12.2, vuelta: 1.1, cam: [{ t: 0, c: true, p: [-2.35, .95, 8.35], m: [-4.35, 1.08, 7.5], f: 40 }, { t: 9.6, p: [-2.75, 1.05, 8.15], m: [-4.3, 1.14, 7.5], f: 36 }, { t: 9.7, c: true, p: [-5.0, 1.6, 6.1], m: [-2.0, 1.25, 7.3], f: 48, tb: .6 }, { t: 12.2, p: [-5.05, 1.62, 6.0], m: [-2.0, 1.2, 7.1], f: 50 }],
    ev: [[1.4, golpes(3)], [3.1, golpes(4, 2)], [4.2, (x) => { if (!x) { c.nt.textContent = '¡Vera! ¡Abrime, soy yo!'; J.son.habla('g', 6, c.voz, 1.13, 0, true); } }], [6.0, (x) => { c.nt.textContent = ''; c.negra(false, x ? .4 : 2.2); }], [7.7, golpes(3)], [10.0, () => { q.levanta = true; }]], dice: [[9.0, 'Vera', 'Ya va…', 1.6]],
    paso: (t, dt) => { q.alza = damp(q.alza || 0, t > 7.9 ? 1 : 0, 3, dt); if (q.levanta && j.suj === q) { q.sale = Math.min(1, (q.sale || 0) + dt / 1.1); j.pos.x += dt * .32; if (q.sale >= 1) soltar(j, 0); } },
    fin: () => { if (j.suj === q) { soltar(j, 0); j.pos.x = Math.max(j.pos.x, -3.95); } c.negra(false, .3); if (c.S.c) c.S.c.t = 3; } });
}
