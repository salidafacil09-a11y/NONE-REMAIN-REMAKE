// La pantalla de carga: una línea de luz sobre negro. Es la misma al abrir el juego y al entrar a jugar desde el menú
//   al abrir     cuando se completa se junta en un punto, se para y se convierte en el rayo de la pantalla de inicio (portada.js)
//   al entrar    el menú se apaga, la línea avanza con lo que de verdad falta armar, se junta en un punto y se abre el juego
// La línea se mueve con transform: sigue suave aunque el procesador esté ocupado armando el mapa
const $ = (s) => document.querySelector(s), espera = (s) => new Promise((r) => setTimeout(r, s * 1000)), cuadro = () => new Promise((r) => requestAnimationFrame(() => r())), SUAVE = 'cubic-bezier(.22,.8,.3,1)';
// pantalla completa: el navegador solo la da si alguien toca. Instalado como app ya viene así
const tactil = matchMedia('(pointer: coarse)').matches;
export const yaEsta = () => !!document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches;
export const completa = () => { const el = document.documentElement; if (!tactil || !el.requestFullscreen || yaEsta()) return; el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); };
// para instalarlo desde Chrome (Agregar a pantalla principal): abre completo y acostado. Solo si viene de una página, no del archivo bajado
if (location.protocol.startsWith('http')) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.json'; document.head.appendChild(l); }
export class Carga {
  constructor() {
    this.e = $('#carga'); this.h = this.e.querySelector('.hilo'); this.i = this.h.querySelector('i'); this.p = this.e.querySelector('small'); this.k = 0; this.t = performance.now();
    if (tactil && document.documentElement.requestFullscreen && !yaEsta()) this.p.classList.add('on'); const f = () => { if (!yaEsta()) completa(); }; for (const q of [this.e, $('#giro')]) q.addEventListener('click', f); document.addEventListener('fullscreenchange', () => { if (yaEsta()) this.p.classList.remove('on'); });
  }
  get on() { return this.e.classList.contains('on'); }
  // cuánto va (0 a 1). Nunca vuelve para atrás
  pone(k) { if (k <= this.k) return; this.k = Math.min(1, k); this.i.style.transform = `scaleX(${this.k.toFixed(4)})`; }
  // tapa lo que haya
  async abre() { if (this.on) return; this.k = 0; this.i.style.transition = 'none'; this.i.style.transform = 'scaleX(0)'; void this.i.offsetWidth; this.i.style.transition = ''; this.h.style.opacity = ''; this.p.classList.remove('on'); this.e.style.transition = 'opacity .38s ease-in'; this.e.classList.add('on'); this.t = performance.now(); await espera(.42); this.pone(.06); }
  // se completa y se junta en un punto. min: lo menos que se la ve (si no, es un parpadeo)
  async junta(min) { this.pone(1); await espera(Math.max(.40, min - (performance.now() - this.t) / 1000)); const r = this.h.getBoundingClientRect(), d = this.d = document.createElement('div'); d.className = 'luz'; document.body.appendChild(d); this.h.style.opacity = 0; const x = r.left + r.width / 2, y = r.top; await d.animate([{ left: r.left + 'px', top: y + 'px', width: r.width + 'px', height: '1.5px' }, { left: x - 2 + 'px', top: y - 1.5 + 'px', width: '4px', height: '4px' }], { duration: 380, easing: 'cubic-bezier(.6,0,.85,.4)', fill: 'forwards' }).finished; return [x, y]; }
  async cierra(s = .7) { await this.junta(.95); const d = this.d; d.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(5)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.then(() => d.remove()); this.e.style.transition = `opacity ${s}s ease-out .08s`; this.e.classList.remove('on'); }
  // P: la pantalla de inicio, que ya está dibujada abajo, en negro. r: { x, y0, y1 } dónde nace el rayo y hasta dónde sube
  async rayo(P) {
    const [x, y] = await this.junta(0), d = this.d, r = P.rayoEn(); await d.animate([{ left: x - 2 + 'px', top: y - 1.5 + 'px', width: '4px', height: '4px' }, { left: r.x - 2 + 'px', top: r.y0 - 2 + 'px', width: '4px', height: '4px' }], { duration: 170, easing: 'ease-in-out', fill: 'forwards' }).finished; this.e.style.transition = 'opacity .5s linear .25s'; this.e.classList.remove('on'); P.nace();
    await d.animate([{ left: r.x - 2 + 'px', top: r.y0 - 2 + 'px', width: '4px', height: '4px' }, { left: r.x - 1.25 + 'px', top: r.y1 + 'px', width: '2.5px', height: r.y0 - r.y1 + 'px' }], { duration: 720, easing: SUAVE, fill: 'forwards' }).finished; await d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' }).finished; d.remove();
  }
}
export { cuadro, espera };
