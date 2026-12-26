// Lo que se lee y lo que se abre con números. Las hojas quedan guardadas: se vuelven a leer desde la pausa. Mientras hay una en pantalla el
// juego espera
//   leer(id)   una hoja (las de cada capítulo están en cap1/notas.js) · clave({ titulo, clave, abre }) las tres ruedas de una caja fuerte
import { smooth } from './util.js';
const $ = (s) => document.querySelector(s), CL = document.body.classList; void smooth;
export class Papel {
  constructor(J, hojas) {
    this.J = J; this.H = hojas; this.on = null; this.e = $('#papel'); this.t0 = 0; this.vol = null; this.e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); }); this.e.addEventListener('click', (ev) => this.toca(ev)); this.n = [0, 0, 0];
  }
  abre(html, cls) { const J = this.J; J.ent.soltarTodo(); this.antes = J.estado; J.estado = 'lee'; this.e.innerHTML = html; this.e.className = 'on ' + cls; CL.add('lee'); this.t0 = performance.now(); if (document.pointerLockElement) { J.ent.sinPausa = true; document.exitPointerLock(); } }
  leer(id, al) { const h = this.H[id]; if (!h) return; this.on = 'hoja'; this.al = al; this.abre(`<div class="pa-ho ${h.l || 'mano'}">${h.t ? `<h3>${h.t}</h3>` : ''}${h.x.map((p) => `<p>${p}</p>`).join('')}${h.f ? `<p class="pa-fi">${h.f}</p>` : ''}</div><button class="pa-x">Seguir</button>`, 'pa-n'); this.J.son.sonar('ropa', .7, 1.7, null, .1); }
  // q: { titulo, clave: '507', abre() }
  clave(q) { this.on = 'clave'; this.q = q; q.n = q.n || [0, 0, 0]; const r = (i) => `<div class="pa-ru"><button data-r="${i}" data-d="1" aria-label="Subir">▲</button><b>${q.n[i]}</b><button data-r="${i}" data-d="-1" aria-label="Bajar">▼</button></div>`; this.abre(`<div class="pa-ca"><small>${q.titulo}</small><div class="pa-rs">${r(0)}${r(1)}${r(2)}</div><button class="pa-ab">Abrir</button></div><button class="pa-x">Dejar</button>`, 'pa-c'); this.J.son.sonar('cerrojo', .5, 1.2, null, .1); }
  toca(ev) {
    const J = this.J; if (performance.now() - this.t0 < 280) return; const b = ev.target.closest('button'); if (this.on === 'hoja') { this.cerrar(); return; } if (!b) return; if (b.classList.contains('pa-x')) { this.cerrar(); return; } const q = this.q; if (b.dataset.r) { const i = +b.dataset.r; q.n[i] = (q.n[i] + +b.dataset.d + 10) % 10; this.e.querySelectorAll('.pa-ru b')[i].textContent = q.n[i]; J.son.sonar('cerrojo', .32, 1.7 + Math.random() * .2, null, .05); if (J.op.vibra && navigator.vibrate) navigator.vibrate(8); return; }
    if (b.classList.contains('pa-ab')) { if (q.n.join('') === q.clave) { J.son.sonar('cerrojo', 1, .6, null, .1); this.cerrar(); q.abre(); } else { J.son.tocar('seco', 1); const c = this.e.querySelector('.pa-ca'); c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); } }
  }
  // las ruedas con la cruceta: a los costados cambia de rueda, arriba y abajo la gira
  cruceta(b) { if (this.on !== 'clave') return; const R = this.e.querySelectorAll('.pa-ru'); if (b === 'izq' || b === 'der') this.col = ((this.col || 0) + (b === 'der' ? 1 : 2)) % 3; else R[this.col || 0].querySelector(`[data-d="${b === 'arr' ? 1 : -1}"]`).click(); R.forEach((r, i) => r.classList.toggle('fo', i === (this.col || 0))); }
  // con teclado o mando
  boton(E) { if (performance.now() - this.t0 < 280) return; if (E.pausa || E.esquivar) { this.cerrar(); return; } if (this.on === 'hoja' && (E.usar || E.saltar || E.atacar)) this.cerrar(); else if (this.on === 'clave' && (E.usar || E.saltar)) this.e.querySelector('.pa-ab').click(); }
  cerrar() { if (!this.on) return; const J = this.J, al = this.al; this.on = null; this.al = null; this.e.className = ''; this.e.innerHTML = ''; CL.remove('lee'); J.estado = this.antes; J.ent.soltarTodo(); if (this.antes === 'juego') { J.ritmo.reinicia(); J.ent.retomar(); } J.son.sonar('ropa', .5, 1.9, null, .1); if (al) al(); }
}
