// Las voces de los perseguidores. Hablan con la cara tapada: se entiende el tono (una orden, una pregunta, una burla) pero no las palabras,
// esas salen escritas. La misma garganta que los infectados (voces.js), con otra boca: cada sílaba abre y cierra, y todo suena detrás de tela
import { garganta, ruido } from './voces.js';
import { lerp, sat, smooth } from './util.js';
const S = Math.sin, E = Math.exp, W = 6.283185;
// cuándo abre y cierra cada sílaba de cada voz, en el mismo orden en que se hacen: con eso se mueven las bocas (caras.js)
export const SILABAS = {}; const apunta = (n, du) => (SILABAS[n] = SILABAS[n] || []).push(du);
export function hombres(so) {
  const L = [], G = (n, o) => L.push(() => garganta(so, n, o)), Z = (n, du, f) => L.push(() => ruido(so, n, du, f)), pico = (u, a, b) => sat(u / a) * sat((1 - u) / b);
  // tipo: tono de base, cuánto sube y baja, aspereza, y cómo termina la frase
  const T = { g: { f: 205, ac: .20, ru: .42, ai: .22, k: 3.0, ap: .95, v: .128, fin: -.16, ini: .10 }, h: { f: 118, ac: .10, ru: .16, ai: .24, k: 1.7, ap: .55, v: .142, fin: -.20, ini: .06 }, p: { f: 126, ac: .10, ru: .14, ai: .26, k: 1.7, ap: .55, v: .146, fin: .42, ini: 0 }, r: { f: 132, ac: .16, ru: .24, ai: .22, k: 2.0, ap: .7, v: .165, fin: -.28, ini: .14 } };
  for (const t in T) for (const [l, n] of [['A', 3], ['B', 6], ['C', 11]]) for (let v = 0; v < 2; v++) {
    const o = T[t], N = n + (n > 3 ? v : 0), du = []; let s = .02; for (let i = 0; i < N; i++) { const d = o.v * (i === N - 1 ? 1.75 : .72 + Math.random() * .55); du.push({ a: s, b: s + d, vo: Math.random(), ac: Math.random() < .4 || i === N - 1 && t === 'g' ? 1 : .25 + Math.random() * .3, c: Math.random() }); s += d + (Math.random() < .16 && i < N - 2 ? .09 : 0); } const D = s + .08, cu = (x) => { for (const q of du) if (x < q.b) return q; return du[N - 1]; };
    apunta('mas' + t + l, du); G('mas' + t + l, { dur: D, f: (u, x) => { const q = cu(x), w = sat((x - q.a) / (q.b - q.a)); return o.f * (1 + o.ini * (1 - u) + o.fin * smooth(.62, 1, u) + o.ac * q.ac * S(Math.PI * Math.min(1, w * 1.15)) - .04 * w); }, v: t === 'g' ? [[1, 1], [1.013, .5]] : [[1, 1]], r: [[690, 330, .95], [1120, 1780, .42], [2350, 2500, .14]], ru2: (u) => { const q = cu(u * D), i = du.indexOf(q), a = du[Math.max(0, i - 1)].vo; return lerp(a, q.vo, smooth(q.a, q.a + .05, u * D)); }, ai: o.ai, ru: o.ru, am: 58, tie: .06, e: (u, x) => { const q = cu(x), w = (x - q.a) / (q.b - q.a); if (w < 0 || w > 1) return 0; return Math.pow(Math.max(0, S(Math.PI * Math.pow(w, .72))), .55) * (.55 + .45 * q.ac) * (q.c < .3 ? sat(w / .22) : sat(w / .06)) * (1 - .25 * u); }, k: o.k, ap: o.ap, g: .78, di: .02, q: .17 });
  }
  // le pegaron, lo mataron, junta aire, se enoja
  for (let v = 0; v < 3; v++) { G('hombre', { dur: .30 + v * .05, f: (u) => 190 - 70 * u + 12 * v, r: [[660, 480, .9], [1080, 980, .45], [2400, 2300, .14]], ai: .30, ru: .4, am: 44, tie: .12, e: (u) => pico(u, .04, .7), k: 2.6, ap: .8, q: .16 }); G('hombreB', { dur: .42 + v * .05, f: (u) => 235 - 60 * u + 30 * S(u * 9), r: [[720, 420, .9], [1200, 900, .45], [2500, 2300, .15]], ai: .34, ru: .5, am: 51, tie: .16, e: (u) => pico(u, .05, .6), k: 2.8, ap: .85, q: .16 }); }
  for (let v = 0; v < 2; v++) G('hombreM', { dur: .95, f: (u) => 230 - 150 * u + 10 * S(u * 30), r: [[700, 340, .9], [1120, 760, .4], [2400, 2100, .12]], ai: .42, ru: .5, am: 36, tie: .16, e: (u) => pico(u, .03, .85) * (1 - .3 * S(u * 19) ** 2), k: 2.4, ap: .7, q: .16 });
  G('hombreG', { dur: 1.35, f: (u) => 150 + 80 * S(Math.PI * Math.min(1, u * 1.3)) - 30 * u, v: [[1, 1], [1.02, .7], [.5, .6]], r: [[640, 820, .95], [1060, 1320, .5], [2400, 2600, .2]], ai: .26, ru: .72, am: 39, tie: .2, e: (u) => pico(u, .06, .4), k: 3.8, ap: 1, q: .14, di: .05 });
  Z('hombreI', .48, (t, R) => { const u = t / .48; return R.bp(R.ru(), 780 + 900 * u, .35) * .75 * sat(u / .3) * sat((1 - u) / .12); });
  // una bala que pasa cerca: el chasquido y el silbido que se va
  for (let v = 0; v < 3; v++) Z('silba', .34, (t, R) => (R.hp(R.ru(), .5) * E(-t * 210) * 1.1 + R.bp(R.ru(), (3600 - 6200 * t) * (.9 + v * .1), .10) * E(-t * 13) * .8 + S(W * (2500 * t - 2600 * t * t)) * E(-t * 16) * .10));
  // te vieron: hierro contra hierro, corto y sin tono
  Z('alarma', .9, (t, R) => { let x = 0; for (const [f, k, c] of [[311, .4, 4], [466, .3, 5], [659, .3, 6], [987, .2, 8], [1480, .12, 11]]) x += S(W * f * t + 1.4 * S(W * f * .5 * t)) * k * E(-t * c); return Math.tanh((x + R.hp(R.ru(), .3) * E(-t * 60) * .5 + S(W * (62 * t + 80 * (1 - E(-t * 26)) / 26)) * E(-t * 9) * .7) * 1.4) * .75 * sat(t / .002); });
  Z('pitido', .20, (t) => (S(W * 2960 * t) * .4 + S(W * 5920 * t) * .1) * sat(t / .004) * sat((.20 - t) / .06) * .5);
  return L;
}
// Las voces de las tres. Las mismas sílabas sin sentido, pero sin tela adelante: garganta más chica, boca abierta y las eses se oyen.
// g grito · h habla · p pregunta · s susurro (cuando van agachadas: casi todo aire). Cada una lee a su altura (charla.js)
export function mujeres(so) {
  const L = [], T = { g: { f: 335, ac: .24, ru: .26, ai: .16, k: 2.2, ap: .85, v: .124, fin: -.18, ini: .10 }, h: { f: 206, ac: .13, ru: .07, ai: .15, k: 1.25, ap: .46, v: .138, fin: -.22, ini: .07 }, p: { f: 212, ac: .12, ru: .06, ai: .16, k: 1.25, ap: .46, v: .140, fin: .40, ini: 0 }, s: { f: 190, ac: .05, ru: .04, ai: .93, k: 1.5, ap: .30, v: .132, fin: -.10, ini: .04 } };
  for (const t in T) for (const [l, n] of t === 'p' ? [['A', 3], ['B', 6]] : [['A', 3], ['B', 6], ['C', 11]]) for (let v = 0; v < (t === 'h' || l === 'A' ? 2 : 1); v++) {
    const o = T[t], N = n + (n > 3 ? v : 0), du = []; let s = .02; for (let i = 0; i < N; i++) { const d = o.v * (i === N - 1 ? 1.7 : .70 + Math.random() * .58); du.push({ a: s, b: s + d, vo: Math.random(), ac: Math.random() < .4 || i === N - 1 && t === 'g' ? 1 : .22 + Math.random() * .3, c: Math.random() }); s += d + (Math.random() < .15 && i < N - 2 ? .10 : 0); } const D = s + .08, cu = (x) => { for (const q of du) if (x < q.b) return q; return du[N - 1]; };
    apunta('ell' + t + l, du); L.push(() => garganta(so, 'ell' + t + l, { dur: D, f: (u, x) => { const q = cu(x), w = sat((x - q.a) / (q.b - q.a)); return o.f * (1 + o.ini * (1 - u) + o.fin * smooth(.60, 1, u) + o.ac * q.ac * S(Math.PI * Math.min(1, w * 1.15)) - .04 * w); }, v: t === 'g' ? [[1, 1], [1.011, .4]] : [[1, 1]], r: [[840, 390, .95], [1390, 2240, .50], [2850, 3050, .26], [4000, 4200, .12]], ru2: (u) => { const q = cu(u * D), i = du.indexOf(q), a = du[Math.max(0, i - 1)].vo; return lerp(a, q.vo, smooth(q.a, q.a + .05, u * D)); }, ai: o.ai, ru: o.ru, am: 72, tie: .05, vib: [5.1, .006], e: (u, x) => { const q = cu(x), w = (x - q.a) / (q.b - q.a); if (w < 0 || w > 1) return 0; return Math.pow(Math.max(0, S(Math.PI * Math.pow(w, .70))), .6) * (.55 + .45 * q.ac) * (q.c < .3 ? sat(w / .22) : sat(w / .06)) * (1 - .25 * u); }, k: o.k, ap: o.ap, g: t === 's' ? .62 : .74, di: .06, q: .12 }));
  }
  return L;
}
