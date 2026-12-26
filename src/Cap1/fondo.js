// Lo que rodea al capítulo 1 y queda siempre: el terreno, los árboles lejanos y los edificios de atrás. El norte es -z
import { crearFondo } from '../zonas.js';
import { especies, lejanos } from '../arboles.js';
import { Obra } from '../obra.js';
import { Fisica } from '../fisica.js';
import { trunco } from '../piezas.js';
import { torre } from './capilla.js';
import { fbm2, lerp, noise2, rng, smooth } from '../util.js';
// [x0, z0, x1, z1] de cada zona: ahí el terreno lejano va por debajo del de la zona
const RE = [[-14, -24, 14, 0], [-6, 0, 6, 9.2], [-38, -24, -14, 0], [-62, -44, -2, -24], [-36, -76, -8, -44], [-60, -56, -36, -40], [-72, -92, -36, -56]];
// a cuántos metros de la zona más cercana está
const lejosDe = (x, z) => { let m = 1e9; for (const [a, b, c, d] of RE) m = Math.min(m, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))); return m; };
const paso = (z, a, b) => Math.min(1, Math.max(0, (a - z) / (a - b)));
export function alt(x, z) { const r = Math.hypot(x + 34, z + 44); return -3.2 * paso(z, -20, -24) - .8 * paso(z, -52, -56) + (r > 40 ? smooth(3, 26, lejosDe(x, z)) * 1.1 * fbm2(x * .05, z * .05, 3) : 0) + smooth(95, 170, r) * (1.5 + 2 * fbm2(x * .03, z * .03, 3)) + smooth(130, 430, r) * (24 + 62 * Math.abs(fbm2(x * .006 + 2, z * .006 + 5, 4)) + 12 * noise2(x * .02, z * .02)); }
const hunde = (x, z) => (RE.some(([a, b, c, d]) => x > a + .01 && x < c - .01 && z > b + .01 && z < d - .01) ? .7 : 0);
export const FONDO = { alt, hunde };
// un edificio de atrás. pisos: filas de ventanas · lados: en qué caras van (n, s, e, o)
export function edificio(o, x, z, w, d, y, h, m, t, { lados = 'nseo', techo = 0, piso = 3.1, ancho = 1.15, cada = 2.5, bajo = .9, cor = true } = {}) {
  o.caja(m, x, y, z, w, h, d, { t, ch: false, k: m === 'ladrillo' ? 1 : 2.3 }); if (cor) o.caja('hormigon', x, y + h - .05, z, w + .4, .28, d + .4, { t: .85, ch: false, ab: true }); if (techo) trunco(o, 'madera', x, y + h + .2, z, w + .9, d + .9, w * .25, d * .1, techo, [.62, .36, .28]);
  const V = (cx, cz, lar, nx, nz) => { const n = Math.max(1, Math.floor((lar - 1) / cada)), F = Math.floor((h - .6) / piso); for (let f = 0; f < F; f++) for (let i = 0; i < n; i++) { if (o.r() < .06) continue; const s = (i + .5) / n * lar - lar / 2, yy = y + bajo + f * piso, al = 1.35, X = cx + nz * s, Z = cz - nx * s, e = .03, a = ancho / 2, roto = o.r() < .25, T = roto ? [.05, .055, .06] : [.13, .16, .17]; o.plano('lona', [[X - nz * a + nx * e, yy, Z + nx * a + nz * e], [X + nz * a + nx * e, yy, Z - nx * a + nz * e], [X + nz * a + nx * e, yy + al, Z - nx * a + nz * e], [X - nz * a + nx * e, yy + al, Z + nx * a + nz * e]], { t: T, una: true }); } };
  if (lados.includes('s')) V(x, z + d / 2, w, 0, 1); if (lados.includes('n')) V(x, z - d / 2, w, 0, -1); if (lados.includes('e')) V(x + w / 2, z, d, 1, 0); if (lados.includes('o')) V(x - w / 2, z, d, -1, 0);
}
export function armarFondo(M) {
  especies(M.J.renderer, M.atm); const g = M.raiz, r = rng(77); crearFondo(g, FONDO, -30, -44, 68, [-20, -22, -24, -52, -54, -56]);
  const Z = { fis: new Fisica(alt), cajas: [], mallas: [], hiedras: [], fuegos: [] }, o = new Obra(Z, 31, { tam: 70, paso: 7 });
  // vecinos del patio
  edificio(o, 23, -11, 9, 12, -.1, 6.2, 'revoque', [.96, .80, .62], { lados: 'on', techo: 2.2 }); edificio(o, -44.5, -5, 10, 11, -.1, 6.4, 'revoque', [.72, .82, .84], { lados: 'ens', techo: 2.0 }); edificio(o, -28, 8, 14, 9, -.1, 5.6, 'revoque', [.94, .84, .70], { lados: 'n', techo: 2.2 }); edificio(o, 2, 20, 16, 9, -.1, 6.4, 'revoque', [.90, .86, .74], { lados: 'n', techo: 2.4 }); edificio(o, 22, 9, 9, 10, -.1, 5.8, 'ladrillo', 1, { lados: 'on', techo: 2 }); edificio(o, -22, 12, 9, 10, -.1, 6, 'ladrillo', 1, { lados: 'en', techo: 2 });
  // la cuadra de arriba, del lado sur de la calle
  edificio(o, -52, -16, 12, 11, -.1, 9.2, 'revoque', [.92, .88, .78], { lados: 'neo' }); edificio(o, -64, -12, 10, 12, -.1, 6.2, 'ladrillo', 1, { lados: 'neo', techo: 2 });
  // atrás de los frentes de la calle y alrededor del campamento
  torre(o); edificio(o, -2, -56, 11, 11, -2.1, 8.4, 'revoque', [.88, .80, .66], { lados: 'sno' }); edificio(o, -1.5, -72, 10, 13, -2.1, 6.6, 'ladrillo', 1, { lados: 'son', techo: 2 }); edificio(o, 8, -40, 10, 20, -3.3, 10, 'hormigon', .95, { lados: 'on' });
  edificio(o, -16, -86, 13, 12, -2.1, 9.4, 'revoque', [.84, .74, .60], { lados: 'osn' }); edificio(o, -28, -90, 10, 12, -4.1, 13, 'hormigon', .95, { lados: 'os' }); edificio(o, -79.5, -66, 12, 17, -4.1, 9.6, 'ladrillo', 1, { lados: 'es' }); edificio(o, -80, -84, 13, 16, -4.1, 13.4, 'revoque', [.78, .80, .74], { lados: 'es' }); edificio(o, -62, -99, 18, 11, -4.1, 10, 'revoque', [.92, .78, .62], { lados: 's' }); edificio(o, -44, -100, 15, 12, -4.1, 7, 'ladrillo', 1, { lados: 's', techo: 2.3 }); edificio(o, -72, -40, 12, 22, -3.3, 9.4, 'revoque', [.82, .70, .58], { lados: 'esn' });
  // la ciudad
  for (const [x, z, w, h, k] of [[-110, -120, 16, 26, 0], [-88, -138, 14, 34, 1], [-64, -150, 18, 22, 0], [-40, -134, 13, 30, 1], [-14, -122, 16, 20, 0], [6, -108, 14, 26, 1], [-128, -80, 16, 22, 1], [-124, -46, 18, 18, 0], [34, -84, 16, 18, 0], [-96, -176, 20, 40, 0], [-30, -182, 18, 36, 0], [48, -40, 14, 17, 1]]) edificio(o, x, z, w, w * .8, alt(x, z) - 1, h, k ? 'hormigon' : 'revoque', k ? .85 : [.80 + r() * .14, .74 + r() * .1, .64 + r() * .1], { lados: 'seo', cada: 3.4, ancho: 1.7, piso: 3.6 });
  for (const _ of o.cerrar(g)) void _; for (const m of Z.mallas) m.renderOrder = 4;
  // árboles de lejos
  const L = [], lib = (x, z) => !RE.some(([a, b, c, d]) => x > a - 5 && x < c + 5 && z > b - 5 && z < d + 5); for (let i = 0; i < 620; i++) { const a = r() * Math.PI * 2, d = 30 + Math.pow(r(), 1.35) * 270, x = -30 + Math.cos(a) * d, z = -44 + Math.sin(a) * d; if (!lib(x, z) || fbm2(x * .018 + 3, z * .018, 2) < -.16 + (d < 80 ? -.3 : 0)) continue; L.push([x, z, .8 + r() * .65, Math.floor(r() * 3), Math.atan2(z + 44, x + 30)]); }
  lejanos(g, L, r, -30, -44); void lerp;
}
