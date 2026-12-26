// Búsqueda de caminos sobre las mismas cajas con las que se choca. La usan la medición automática, los enemigos y la compañera
import { clamp } from './util.js';
// camino sobre una grilla de medio metro que cubre el rectángulo q: libre = entra el cuerpo parado · 2 = entra, pero agachado. Con lento la grilla
// queda vacía y la llena llenar(), de a filas, para no frenar el juego
export class Camino {
  constructor(fis, q, lento) { this.f = fis; this.P = .5; this.x0 = q.x0; this.z0 = q.z0; this.N = Math.floor((q.x1 - q.x0) / this.P) + 1; this.M = Math.floor((q.z1 - q.z0) / this.P) + 1; this.o = new Uint8Array(this.N * this.M); this.b = []; this.rad = .42; if (!lento) for (const _ of this.llenar()); }
  *llenar() { for (let j = 0; j < this.M; j++) { for (let i = 0; i < this.N; i++) { const x = i * this.P + this.x0, z = j * this.P + this.z0; this.o[j * this.N + i] = this.libre(x, z, this.rad) ? 0 : this.bajos && this.libre(x, z, Math.min(.36, this.rad), 1.22) ? 2 : 1; } yield; } }
  libre(x, z, r, h = 1.65) { const g = this.f.alt(x, z); for (const b of this.f.near(x - r, z - r, x + r, z + r, this.b)) { if (b.y1 <= g + .3 || b.y0 >= g + h) continue; const ox = x - b.x, oz = z - b.z, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c; if (Math.hypot(lx - clamp(lx, -b.hx, b.hx), lz - clamp(lz, -b.hz, b.hz)) < r) return false; } return true; }
  recta(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2); for (let i = 1; i <= n; i++) if (!this.libre(ax + (bx - ax) * i / n, az + (bz - az) * i / n, this.rad - .04)) return false; return true; }
  celda(x, z) { const N = this.N, M = this.M, i0 = clamp(Math.round((x - this.x0) / this.P), 0, N - 1), j0 = clamp(Math.round((z - this.z0) / this.P), 0, M - 1); for (let r = 0; r < 8; r++) for (let j = Math.max(0, j0 - r); j <= Math.min(M - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) === r && this.o[j * N + i] !== 1) return j * N + i; return -1; }
  // acá hay que ir agachado
  bajo(x, z) { const i = Math.round((x - this.x0) / this.P), j = Math.round((z - this.z0) / this.P); return i >= 0 && j >= 0 && i < this.N && j < this.M && this.o[j * this.N + i] === 2; }
  buscar(ax, az, bx, bz) {
    const N = this.N, M = this.M, A = this.celda(ax, az), B = this.celda(bx, bz); if (A < 0 || B < 0) return null; /* las libretas se reusan: esto se llama decenas de veces por segundo y si no el teléfono se llena de basura */ const D = (this.D ||= new Int32Array(N * M)).fill(1e9), de = (this.de ||= new Int32Array(N * M)).fill(-1), Q = this.Q ||= []; let mx = 0; if (!Q[0]) Q[0] = []; Q[0].push(A); D[A] = 0; let u = 0;
    for (let c = 0; c <= mx && (D[B] === 1e9 || c <= D[B]); c++) for (const k of Q[c] || []) { if (D[k] < c) continue; const i = k % N, j = (k - i) / N; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, H = j + dj; if (I < 0 || H < 0 || I >= N || H >= M) continue; const q = H * N + I, w = this.o[q]; if (w === 1 || di && dj && (w || this.o[j * N + I] || this.o[H * N + i])) continue; const e = c + (di && dj ? 14 : 10) * (w ? 2 : 1); if (e < D[q]) { D[q] = e; de[q] = k; (Q[e] || (Q[e] = [])).push(q); if (e > mx) mx = e; } } u = c; } void u; for (let c = 0; c <= mx; c++) if (Q[c]) Q[c].length = 0;
    if (D[B] === 1e9) return null; const L = []; for (let k = B; k >= 0; k = de[k]) L.push([(k % N) * this.P + this.x0, Math.floor(k / N) * this.P + this.z0]); L.reverse(); L.push([bx, bz]); return L;
  }
}
