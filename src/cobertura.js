// Dónde cubrirse. Sale de las mismas cajas con las que se choca: cada costado de algo que tape a una persona agachada es un lugar posible.
// Cuáles sirven depende de dónde está el jugador: eso se mira en el momento, con rayos de verdad
import * as T from 'three';
import { clamp } from './util.js';
import { fuera } from './limites.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _o = V(), _d = V(), _r = {}, PEGA = .42;
export class Coberturas {
  // con lento la lista queda vacía y la llena hacer(), de a poco, para no frenar el juego
  constructor(J, ruta, lento) { this.J = J; this.L = []; if (!lento) for (const _ of this.hacer(ruta)); }
  *hacer(ruta, cajas) {
    const J = this.J, F = J.mundo.fis, L = this.L; let n0 = 0; for (const b of cajas || F.boxes) { if (++n0 % 2 === 0) yield;
      if (b.mat === 'maniqui' || Math.max(b.hx, b.hz) < .22) continue; for (const [nx, nz, h, o] of [[0, 1, b.hx, b.hz], [0, -1, b.hx, b.hz], [1, 0, b.hz, b.hx], [-1, 0, b.hz, b.hx]]) { if (h < .2) continue; const n = Math.max(1, Math.round(h * 2 / .8)); for (let i = 0; i < n; i++) {
        const u = -h + (i + .5) * 2 * h / n, lx = nx ? nx * (o + PEGA) : u, lz = nx ? u : nz * (o + PEGA), x = b.x + lx * b.c + lz * b.s, z = b.z - lx * b.s + lz * b.c, g = F.alt(x, z), al = b.y1 - g; if (al < .72 || b.y0 > g + .4 || fuera(J, x, z, 1) || !ruta.libre(x, z, .30)) continue; if (L.some((q) => Math.hypot(q.x - x, q.z - z) < .45)) continue;
        // n: hacia afuera de lo que tapa · tx, tz: a lo largo · borde: a qué distancia está cada punta
        L.push({ x, z, y: g, nx: nx * b.c + nz * b.s, nz: -nx * b.s + nz * b.c, alto: al, baja: al < 1.42, de: null, usada: 0 }); } }
    }
  }
  // se ven estos dos puntos
  ve(ax, ay, az, bx, by, bz, m = .15) { _d.set(bx - ax, by - ay, bz - az); const l = _d.length(); if (l < .3) return true; this.J.mundo.fis.rayo(_o.set(ax, ay, az), _d.multiplyScalar(1 / l), l - m, 0, false, _r); return !_r.hit; }
  // desde ahí, agachado, no lo ven
  tapa(q, p) { return !this.ve(p.x, p.y + 1.52, p.z, q.x, q.y + .98, q.z); }
  // cómo asomarse: parado si es bajo; si es alto, por el costado que dé vista. null: desde ahí no se le puede tirar
  asoma(q, p) {
    if (q.baja && this.ve(q.x, q.y + 1.48, q.z, p.x, p.y + 1.1, p.z)) return { x: q.x, z: q.z, pie: true }; const tx = -q.nz, tz = q.nx; let m = null; for (const s of [1, -1]) for (const l of [.55, .95, 1.4]) { const x = q.x + tx * s * l, z = q.z + tz * s * l; if (!this.J.enem.ruta.libre(x, z, .28)) break; if (this.ve(x, q.y + 1.45, z, p.x, p.y + 1.1, p.z) && this.ve(x - tx * s * .30, q.y + 1.32, z - tz * s * .30, p.x, p.y + 1.1, p.z)) { /* también desde donde queda el caño */ if (!m || l < m.l) m = { x, z, l, pie: false, s }; break; } } return m;
  }
  // la mejor para h contra alguien parado en p. o: { min, ideal, max, lado (ángulo que se prefiere, visto desde p), lejosDe }
  buscar(h, p, o) {
    const C = [], ax = h.pos.x, az = h.pos.z, t = this.J.reloj; for (const q of this.L) {
      if (q === o.no || q.de && q.de !== h && q.de.on) continue; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < o.min || d > o.max) continue; const fr = -(dx * q.nx + dz * q.nz) / d; if (fr < .34) continue; const v = Math.hypot(q.x - ax, q.z - az); if (v > 16) continue;
      let s = v * .55 + Math.abs(d - o.ideal) * .9 - fr * 1.2 + (t - q.usada < 9 ? 3 : 0) + Math.random() * 1.2; if (v < .8 && o.otra) s += 7; if (o.lado != null) { let a = Math.atan2(-dx, -dz) - o.lado; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); s += a * 3.2; }
      // que no haya que pasarle por adelante para llegar
      { const ux = q.x - ax, uz = q.z - az, l2 = ux * ux + uz * uz || 1, k = clamp(((p.x - ax) * ux + (p.z - az) * uz) / l2, 0, 1), e = Math.hypot(ax + ux * k - p.x, az + uz * k - p.z); if (e < 3) s += (3 - e) * 3; }
      for (const m of this.J.enem.L) if (m !== h && m.humano && m.on) { const e = Math.hypot(m.pos.x - q.x, m.pos.z - q.z); if (e < 2.6) s += (2.6 - e) * 2.2; } C.push([s, q]);
    }
    C.sort((a, b) => a[0] - b[0]); for (let i = 0; i < Math.min(9, C.length); i++) { const q = C[i][1]; if (!this.tapa(q, p)) continue; const a = this.asoma(q, p); if (!a && !o.ciega) continue; return { q, a }; } return null;
  }
  tomar(h, q) { this.dejar(h); if (q) { q.de = h; h.cob = q; } }
  dejar(h) { if (h.cob) { h.cob.usada = this.J.reloj; if (h.cob.de === h) h.cob.de = null; h.cob = null; } }
}
