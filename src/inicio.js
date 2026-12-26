// Las páginas del menú de inicio: la portada (presioná para iniciar), la lista principal, la historia y el personaje. Vienen del menú del
// remaster: una lista limpia, lo elegido en blanco, qué hace cada cosa abajo y los botones al pie; con la letra del remake y a la derecha,
// donde la pintura está tranquila. El resto de las páginas (opciones, controles, medición) sigue en interfaz.js, sobre el fondo oscurecido
import { PERSONAJES } from './arte.js';
import { KIT } from './kits.js';
export const PAG = ['portada', 'inicio', 'historia', 'personaje'], $ = (s) => document.querySelector(s);
const el = (m, t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; m.appendChild(e); return e; };
export function pagina(ui, p, m) {
  const J = ui.J, g = J.cap.guardado; m.className = 'pan ini ' + p + (J.portada && J.portada.paso ? ' recien' : ''); if (p === 'portada') { el(m, 'p', 'in-pr', 'Presioná para iniciar'); return; }
  const ca = p === 'inicio' ? el(m, 'h1', '', 'NONE REMAIN') : el(m, 'div', 'in-ca', `<span>NONE REMAIN</span><b>${{ historia: 'Historia', personaje: 'Personaje' }[p]}</b>`), l = el(m, 'div', 'in-li'), no = el(m, 'p', 'in-no'); void ca; let n = 0;
  const op = (t, nota, f, o = {}) => { const e = el(l, 'button', 'op' + (o.el ? ' el' : ''), t + (o.s ? `<small>${o.s}</small>` : '')); e.style.setProperty('--n', n++); e.nota = nota; if (o.no) e.disabled = true; e.addEventListener('pointerdown', () => ui.enfoca(e)); e.addEventListener('pointerenter', (v) => v.pointerType === 'mouse' && ui.enfoca(e)); ui.tap(e, () => f(e)); return e; };
  if (p === 'inicio') {
    if (g) op('Continuar', 'Seguís desde el último punto de control.', () => J.capitulo(g.zona, g), { s: 'Escena 1 · ' + J.cap.nombre(g.zona) }); else op('Nueva partida', 'Capítulo 1. Vera se despierta en una casa tapiada.', () => J.capitulo(0));
    op('Historia', g ? 'Empezar de nuevo o elegir desde dónde.' : 'Las escenas del capítulo 1.', () => ui.ir('historia')); op('Modo libre', 'El mapa abierto, para probar armas y llamar enemigos.', () => J.entrarLibre()); op('Personaje', `Con quién jugás el modo libre. Ahora: ${PERSONAJES[J.op.personaje].nombre}.`, () => ui.ir('personaje')); op('Opciones', 'Imagen, cámara, mira asistida y sonido.', () => ui.ir('opciones')); op('Controles', 'Ver los controles y mapear el mando.', () => ui.ir('controles'));
  } else if (p === 'historia') {
    if (g) op('Continuar', 'Seguís desde el último punto de control.', () => J.capitulo(g.zona, g), { s: J.cap.nombre(g.zona) });
    op(g ? 'Nueva partida' : 'Escena 1', 'Capítulo 1, escena 1. Desde el principio.', (e) => { if (g && !e.seguro) { e.seguro = true; e.querySelector('small').textContent = '¿Seguro? Tocá otra vez'; ui.dice('Vas a perder el punto de control que tenés guardado.'); return; } J.capitulo(0); }, { s: g ? 'Escena 1' : '' });
    op('Escena 2', '', () => {}, { no: true, s: 'Próximamente' }); op('Elegir zona', 'Para probar: arrancás en cualquier parte de la escena 1.', () => ui.ir('zonas'));
  } else {
    for (const k of Object.keys(PERSONAJES)) op(PERSONAJES[k].nombre, KIT[k].dice + '.', () => { J.poner('personaje', k); ui.pinta(); }, { el: J.op.personaje === k, s: J.op.personaje === k ? 'En uso' : '' });
    if (J.op.personaje === 'eira') { const mal = J.op.eira === 'danada'; op(mal ? 'Dañada' : 'Sana', mal ? 'Eira más adelante en la historia. Tocá para verla sana.' : 'Eira como empieza la historia. Tocá para verla dañada.', () => { J.poner('eira', mal ? 'sana' : 'danada'); ui.pinta(); }, { s: 'Cambiar aspecto' }); }
    ui.i = Math.max(0, Object.keys(PERSONAJES).indexOf(J.op.personaje));
  }
  void no; const pie = el(m, 'div', 'in-pie'), b = (t, f) => ui.tap(el(pie, 'button', '', t), f); if (p !== 'inicio') b('<i class="p-m">○</i><i class="p-k">Esc</i>Volver', () => ui.volver()); b('<i class="p-m">✕</i><i class="p-k">Enter</i>Elegir', () => ui.elegir());
}
