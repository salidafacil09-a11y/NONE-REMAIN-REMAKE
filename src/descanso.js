// Cómo se queda la compañera cuando no hay nada que hacer: apoyada de costado en una pared, con la cola contra un cajón o sentada en un banco.
// Los lugares salen de las mismas cajas con las que se choca, así que sirven en cualquier mapa. Las poses son objetivos, como todo lo demás
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { clamp, lerp } from './util.js';
import { fuera } from './limites.js';
const V = () => new T.Vector3(), _a = V(), _b = V(), _q = new T.Quaternion(), S = Math.sin;
const l3 = (P, k, x, y, z, w) => { const v = P.v; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); }, l1 = (P, k, x, w) => { P.v[k] = lerp(P.v[k], x, w); };
const palma = (P, l, b, e, w) => { giroMano(_q, _a.set(b[0], b[1], b[2]), _b.set(e[0], e[1], e[2])); P[l].slerp(_q, w); };
const pie = (P, l, x, y, z, g, gy, t, w) => { l3(P, l > 0 ? K.pL : K.pR, x, y, z, w); l1(P, l > 0 ? K.gL : K.gR, g, w); l1(P, (l > 0 ? K.gL : K.gR) + 1, gy, w); l1(P, l > 0 ? K.tL : K.tR, t, w); };
// a qué distancia de la cosa se para (m) · de qué alto tiene que ser
export const TIPOS = { pared: { d: .43, min: 1.5, max: 9, largo: .35, dura: [12, 30] }, cajon: { d: .30, min: .70, max: 1.12, largo: .34, dura: [9, 24] }, banco: { d: .29, min: .33, max: .56, largo: .24, dura: [16, 45] } };
// cuáles usa cada una: lo que llevan colgado en la espalda no tiene que atravesar nada
export const USA = { eira: ['banco', 'cajon'], vera: ['pared', 'cajon', 'banco'], diarco: ['pared', 'banco'] };
// brazos cruzados. x, z: cuánto está corrido el pecho · y: cuánto bajó
function cruzados(P, x, y, z, w) { l3(P, K.mR, x + .098, 1.052 + y, z + .108, w); palma(P, 'R', [.05, .96, .25], [.84, .10, -.52], w); l3(P, K.eR, -.95, -.45, -.10, w); l3(P, K.mL, x - .092, 1.128 + y, z + .152, w); palma(P, 'L', [-.10, .95, .25], [-.84, .02, -.52], w); l3(P, K.eL, .95, -.45, -.10, w); l1(P, K.dR, .60, w); l1(P, K.dL, .90, w); }
export const POSE = {
  // el hombro contra la pared (s: de qué lado, 1 izquierda), un pie cruzado por delante del otro
  pared(P, w, o, an) {
    const s = o.s, r = .006 * S(o.t * 1.6), m = S(o.t * .33) * .5; l3(P, K.ca, s * .075, -.030, 0, w); l3(P, K.gc, -s * (.16 + .03 * m), -.02, -s * .075, w); l3(P, K.co, s * .10, .055 + r, -s * .135, w); pie(P, s, -s * .015, an.tob, -.035, 0, s * .10, 0, w); pie(P, -s, s * .085, an.tob + .045, .150, .80, -s * .35, -.55, w); cruzados(P, s * .070, r, .02, w);
  },
  // la cola contra el borde y las manos apoyadas a los costados
  cajon(P, w, o, an) {
    const h = o.alto, r = .006 * S(o.t * 1.6), y = clamp(h + .115 - .95, -.22, -.035), m = S(o.t * .29) * .5; l3(P, K.ca, .012 * m, y, -.155, w); l3(P, K.gc, .05 * m, .10, 0, w); l3(P, K.co, .06 * m, .085 + r, .02 * m, w); pie(P, 1, .125, an.tob, .125, 0, .16, 0, w); pie(P, -1, -.105, an.tob, .285, -.10, -.14, 0, w);
    if (o.cruza) cruzados(P, 0, r + y, -.115, w); else { const b = Math.min(h + .035, .96); l3(P, K.mL, .275, b, -.185, w); palma(P, 'L', [-.95, .05, .30], [.30, -.10, .95], w); l3(P, K.eL, .70, .10, -.70, w); l3(P, K.mR, -.275, b, -.185, w); palma(P, 'R', [.95, .05, .30], [-.30, -.10, .95], w); l3(P, K.eR, -.70, .10, -.70, w); l1(P, K.dL, .30, w); l1(P, K.dR, .30, w); }
  },
  // sentada, los antebrazos sobre las piernas y las manos colgando entre las rodillas
  banco(P, w, o, an) {
    const h = o.alto, r = .008 * S(o.t * 1.5), m = S(o.t * .31) * .5, y = h + .112 - .95, e = o.cruza ? .16 : .54; l3(P, K.ca, .010 * m, y, -.375, w); l3(P, K.gc, 0, .02, 0, w); l3(P, K.co, .07 * m, e + r, .03 * m, w); pie(P, 1, .165, an.tob, .105, 0, .22, 0, w); pie(P, -1, -.150, an.tob, .185, 0, -.18, 0, w);
    if (o.cruza) { /* derecha, una mano en cada pierna */ const c = h + .205; l3(P, K.mL, .135, c, -.015, w); palma(P, 'L', [-.80, .10, .50], [-.25, -.25, .93], w); l3(P, K.eL, .80, -.05, -.60, w); l3(P, K.mR, -.130, c, .020, w); palma(P, 'R', [.80, .10, .50], [.25, -.25, .93], w); l3(P, K.eR, -.80, -.05, -.60, w); l1(P, K.dL, .35, w); l1(P, K.dR, .35, w); return; }
    const c = h + .165; l3(P, K.mL, .050, c, .115, w); palma(P, 'L', [-.30, .85, .35], [-.62, -.55, .55], w); l3(P, K.eL, .90, .10, -.30, w); l3(P, K.mR, -.030, c - .030, .140, w); palma(P, 'R', [.30, .85, .35], [.62, -.55, .55], w); l3(P, K.eR, -.90, .10, -.30, w); l1(P, K.dL, .75, w); l1(P, K.dR, .60, w);
  }
};
// todos los lugares del mapa donde se puede descansar: { tipo, x, z, yaw (para dónde queda mirando), nx, nz (hacia afuera), alto }
export function lugares(J) { const L = []; for (const _ of buscarLugares(J, J.enem.ruta, L)); return L; }
export function* buscarLugares(J, R, L, cajas) {
  const F = J.mundo.fis; let n0 = 0; for (const b of cajas || F.boxes) { if (++n0 % 2 === 0) yield;
    if (b.mat === 'maniqui' || b.nt) continue; for (const [nx, nz, h, o] of [[0, 1, b.hx, b.hz], [0, -1, b.hx, b.hz], [1, 0, b.hz, b.hx], [-1, 0, b.hz, b.hx]]) { const g0 = F.alt(b.x, b.z), al0 = b.y1 - g0; for (const t in TIPOS) {
      const q = TIPOS[t]; if (al0 < q.min - .1 || al0 > q.max + .1 || h < q.largo || o < .1 && t !== 'pared') continue; const n = Math.max(1, Math.floor(h * 2 / .9)); for (let i = 0; i < n; i++) {
        const u = -h + (i + .5) * 2 * h / n, lx = nx ? nx * (o + q.d) : u, lz = nx ? u : nz * (o + q.d), x = b.x + lx * b.c + lz * b.s, z = b.z - lx * b.s + lz * b.c, g = F.alt(x, z), al = b.y1 - g, N = [nx * b.c + nz * b.s, -nx * b.s + nz * b.c]; if (al < q.min || al > q.max || b.y0 > g + .5 || fuera(J, x, z, 1.15)) continue;
        // lugar para el cuerpo ahí y para llegar; y arriba del cajón o del banco, nada
        if (!R.libre(x + N[0] * .12, z + N[1] * .12, .29) || !R.libre(x + N[0] * .5, z + N[1] * .5, .42) || L.some((k) => k.tipo === t && Math.hypot(k.x - x, k.z - z) < .5)) continue; if (t !== 'pared') { const cx = x - N[0] * (q.d + .10), cz = z - N[1] * (q.d + .10); if (F.near(cx - .1, cz - .1, cx + .1, cz + .1, []).some((k) => { const dx = cx - k.x, dz = cz - k.z; return k !== b && Math.abs(dx * k.c - dz * k.s) < k.hx + .1 && Math.abs(dx * k.s + dz * k.c) < k.hz + .1 && k.y1 > b.y1 + .06 && k.y0 < b.y1 + 1; })) continue; }
        L.push({ tipo: t, x, z, nx: N[0], nz: N[1], alto: al, yaw: Math.atan2(N[0], N[1]), tv: -99 }); } } }
  }
  return L;
}
