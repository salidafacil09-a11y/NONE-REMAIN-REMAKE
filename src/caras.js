// Las caras que se mueven. Los modelos no se tocan: encima de la cara de siempre se dibuja un casillero de una lámina, uno para los ojos con sus
// cejas y otro para la boca, y se cambian como en un dibujo animado. La cara tranquila es la original, sin nada encima. En qué lugar cae cada
// casillero sale de dónde está cada punto de la cara con el cuerpo parado derecho, así que no hacen falta ni otra malla ni otra pasada
//   cara.habla(S, texto, v)   mueve la boca con las sílabas de esa voz (S: lo que devuelve sonido.habla) y las vocales de ese texto
//   cara.fijo                 un ánimo puesto a mano (una escena). Si no, sale solo de lo que le está pasando
// Las láminas (arte/gestos_*.webp) se pintan con herramientas/caras: 12 casilleros de ojos y 16 de bocas
import * as T from 'three';
import { TEX } from './arte.js';
import G from '../arte/gestos.json';
const rr = (a, b) => a + Math.random() * (b - a), OJO = (i) => [i % 4 * .25, .75 - (i >> 2) * .25], BOCA = (i) => [i % 8 * .125, .125 - (i >> 3) * .125], LEJOS = 15;
// o: ojos · p: al pestañear, a medio cerrar y cerrado · b: la boca quieta · h: a e i o u · g: lo mismo, gritando
const ANIMO = {
  calma: { o: 0, p: [1, 2], b: 0, h: [2, 1, 1, 5, 4], g: [3, 2, 1, 5, 4] },
  enojo: { o: 3, p: [4, 5], b: 6, h: [2, 7, 1, 5, 4], g: [8, 7, 7, 5, 5] },
  miedo: { o: 6, p: [8, 7], b: 10, h: [11, 10, 10, 5, 4], g: [3, 11, 11, 5, 5] },
  triste: { o: 8, p: [7, 7], b: 9, h: [11, 10, 10, 5, 4], g: [11, 11, 10, 5, 4] },
  llora: { o: 7, p: null, b: 11, h: [11, 10, 10, 5, 4], g: [3, 11, 11, 5, 5] },
  dolor: { o: 5, p: null, b: 12, h: [8, 7, 7, 8, 7], g: [8, 8, 7, 8, 7] },
  sorpresa: { o: 9, p: [1, 2], b: 13, h: [2, 1, 1, 5, 4], g: [3, 2, 1, 5, 5] },
  sonrisa: { o: 0, p: [1, 2], b: 14, h: [15, 15, 15, 5, 4], g: [3, 15, 15, 5, 4] },
  izquierda: { o: 10, p: [1, 2], b: 0, h: [2, 1, 1, 5, 4], g: [3, 2, 1, 5, 4] },
  derecha: { o: 11, p: [1, 2], b: 0, h: [2, 1, 1, 5, 4], g: [3, 2, 1, 5, 4] },
  cansancio: { o: 1, p: [2, 2], b: 1, h: [2, 1, 1, 5, 4], g: [3, 2, 1, 5, 4] },
  cerrados: { o: 2, p: null, b: 0, h: [2, 1, 1, 5, 4], g: [3, 2, 1, 5, 4] }
};
// ---------- lo que va en el shader ----------
export const uniformes = (id) => { const g = G[id]; return { tCara: { value: TEX['gestos_' + id] }, uCara: { value: new T.Vector4(-1, -1, -1, -1) }, uCaraE: { value: new T.Vector4(g.e[0], g.e[1], g.m[0], g.m[1]) } }; };
// z: mayor que cero donde es cara. Los protagonistas lo traen marcado (marca); en los enemigos es la piel que mira para adelante
export const CARA_V = (z) => ` vCara = vec3( ( position.xy - uCaraE.xy ) * vec2( ${(1 / .136).toFixed(6)}, ${(1 / .068).toFixed(6)} ), ${z} );`;
export const CARA_VP = 'uniform vec4 uCaraE; varying vec3 vCara;\n';
export const CARA_FP = `varying vec3 vCara; uniform sampler2D tCara; uniform vec4 uCara, uCaraE;
  vec4 casillero() { vec2 q = vCara.xy, m = q * 2. + uCaraE.zw, s = vec2( - 1. ), dx = dFdx( q ) * .25, dy = dFdy( q ) * .25;
    if ( vCara.z > 0. ) { if ( uCara.z >= 0. && m.x > 0. && m.x < 1. && m.y > 0. && m.y < 1. ) s = uCara.zw + m * .125; else if ( uCara.x >= 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ) s = uCara.xy + q * .25; }
    return s.x < 0. ? vec4( 0. ) : textureGrad( tCara, s, dx, dy ); }\n`;
// qué triángulos son la cara (el pelo que cae adelante, no)
export function marca(id, n) { const a = new Float32Array(n); for (const t of G[id].t) a[t * 3] = a[t * 3 + 1] = a[t * 3 + 2] = 1; return new T.BufferAttribute(a, 1); }
// ---------- las vocales de una frase ----------
// una por sílaba, más o menos: de cada grupo queda la más abierta
const vocales = (t) => (t.toLowerCase().normalize('NFD').replace(/([qg])u(?=[ei])/g, '$1').match(/[aeiou]+/g) || ['a']).map((g) => (g.includes('a') ? 0 : g.includes('o') ? 3 : g.includes('e') ? 1 : g.includes('i') ? 2 : 4));
export class Cara {
  constructor(u) { this.v = u.uCara.value; this.cero(); }
  cero() { this.m = 'calma'; this.tM = 9; this.pk = -1; this.t = rr(.5, 4); this.voz = null; this.fijo = null; this.o = this.b = -1; this.v.set(-1, -1, -1, -1); }
  // tan lejos no se ve: la de siempre, y ni se lee la lámina
  nada() { if (this.o >= 0 || this.b >= 0) this.poner(0, 0); }
  poner(o, b) { const v = this.v; if (o !== this.o) { this.o = o; if (o > 0) { const q = OJO(o); v.x = q[0]; v.y = q[1]; } else v.x = -1; } if (b !== this.b) { this.b = b; if (b > 0) { const q = BOCA(b); v.z = q[0]; v.w = q[1]; } else v.z = -1; } }
  habla(S, texto, v) { if (S && S.length) this.voz = { S, L: vocales(texto || 'a'), t: 0, i: 0, g: v === 'g' }; }
  paso(dt, quiere) {
    this.tM += dt; if (quiere !== this.m && (this.tM > .4 || quiere === 'dolor')) { /* de una cara a otra se pasa pestañeando; el dolor y la sorpresa, de golpe */ const q = ANIMO[quiere]; if (q.p && ANIMO[this.m].p && quiere !== 'sorpresa' && this.pk < 0) this.pk = 0; this.m = quiere; this.tM = 0; }
    const A = ANIMO[this.m]; let o = A.o, b = A.b;
    if (this.pk >= 0) { const t = this.pk; this.pk += dt; if (!A.p || t > .16) { this.pk = -1; this.t = Math.random() < .18 ? .12 : rr(1.8, 5.6); } else o = t > .04 && t < .115 ? A.p[1] : A.p[0]; } else if ((this.t -= dt) <= 0) this.pk = 0;
    const q = this.voz; if (q) { q.t += dt; const S = q.S; while (q.i < S.length && q.t >= S[q.i].b) q.i++; if (q.i >= S.length) this.voz = null; else { const s = S[q.i], w = (q.t - s.a) / (s.b - s.a), n = q.L[Math.min(q.L.length - 1, Math.floor(q.i * q.L.length / S.length))], F = q.g ? A.g : A.h; if (w >= 0 && w < .84) { b = F[n]; if (n !== 4 && (w < .17 || w > .66 || s.ac < .4 && n === 0)) b = F[2]; } } }
    this.poner(o, b);
  }
}
// ---------- el ánimo que sale solo ----------
const deElla = (J, j) => {
  if (j.muerto) return j.muerto > 1.1 ? 'cerrados' : 'dolor'; const s = j.suj, R = j.rea; if (R && R.manda || j.tDano < .4) return 'dolor'; if (s) return s.tipo === 'caida' || s.tipo === 'caido' || s.tipo === 'derribado' ? 'dolor' : s.de ? 'miedo' : 'calma';
  if (j.rem || j.golpe || j.cubre || j.apu || j.apT || j.apF || j.pelea > .2 || j.tenso) return 'enojo'; if (J.jug === j && J.fij.q) return 'enojo'; return j.vida < 30 ? 'triste' : 'calma';
};
const deEl = (h) => {
  const e = h.est; if (h.muerto) return h.muerto > .9 ? 'cerrados' : 'dolor'; if (h.cu.rea && h.cu.rea.manda || e === 'victima' || e === 'ardiendo') return 'dolor'; if (e === 'rendido' || e === 'vencido') return 'miedo'; if (e === 'alarma') return 'sorpresa'; if (e === 'tirado' || e === 'herido') return 'dolor'; return h.despierto ? 'enojo' : 'calma';
};
export class Gestos {
  constructor(J) { this.J = J; }
  uno(cu, a, dt) { const k = cu.per.cara; if (!k) return; const c = this.J.cam.pos, x = cu.pos.x - c.x, z = cu.pos.z - c.z; if (x * x + z * z > LEJOS * LEJOS && !k.voz) { k.nada(); return; } k.paso(dt, k.fijo || a); }
  update(dt) { const J = this.J, j = J.jug, A = J.ali; this.uno(j, deElla(J, j), dt); if (A.usada) this.uno(A.cu, deElla(J, A.cu), dt); for (const e of J.enem.L) if (e.humano && e.usado) this.uno(e.cu, deEl(e), dt); }
  // se terminó la escena: cada una con lo suyo
  suelta() { const J = this.J; for (const q of [J.jug, J.ali.usada && J.ali.cu, ...J.enem.L.map((e) => e.humano && e.cu)]) if (q && q.per.cara) q.per.cara.fijo = null; }
}
