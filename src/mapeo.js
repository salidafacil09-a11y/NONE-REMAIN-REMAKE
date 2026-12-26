// Qué hace cada botón del mando. El reparto de fábrica está en ACC; lo que cambia el jugador se guarda en J.op.mando ({ acción: [botones] })
//   tipo 'toque'     una vez al apretar. Si el mismo botón también se mantiene para otra cosa, recién al soltarlo
//   tipo 'mantener'  mientras se aprieta. Comparte botón con un toque: arranca pasados los TOQUE segundos
//   tipo 'aprieta'   las dos cosas a la vez, sin esperar nada (atacar, cubrirse): no comparte su botón
// Una acción puede ser de dos botones juntos: los que forman parte de una pareja esperan un instante (JUNTOS) por si llega el otro
export const TOQUE = .22, JUNTOS = .16, START = 9;
const NOM = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
export const ACC = [['atacar', 'Atacar o disparar', 'aprieta', [5]], ['apuntar', 'Apuntar o cubrirse', 'aprieta', [4]], ['esquivar', 'Rodar', 'toque', [1]], ['correr', 'Correr', 'mantener', [1]], ['saltar', 'Saltar o trepar', 'toque', [0]], ['agachar', 'Agacharse', 'toque', [10]], ['usar', 'Interactuar', 'toque', [3]], ['recargar', 'Recargar', 'toque', [2]], ['fijar', 'Fijar enemigo (apuntando: zoom)', 'toque', [11]], ['cambiar', 'Cambiar de personaje', 'toque', [10, 11]], ['sig', 'Cambiar de arma', 'toque', [7]], ['escuchar', 'Escuchar', 'mantener', [7]], ['curar', 'Vendarse (en un capítulo)', 'toque', [6]], ['hit', 'Ver hitboxes', 'toque', [8]]];
const TIPO = Object.fromEntries(ACC.map((a) => [a[0], a[2]])), FAB = Object.fromEntries(ACC.map((a) => [a[0], a[3]])), igual = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
// dos acciones con los mismos botones solo conviven si una es de tocar y la otra de mantener
const chocan = (a, b) => TIPO[a] === TIPO[b] || TIPO[a] === 'aprieta' || TIPO[b] === 'aprieta';
export class Mapeo {
  constructor(J) { this.J = J; this.t = []; this.ya = []; this.an = []; this.cap = null; this.toque = new Set(); this.mant = new Set(); }
  de(id) { const o = this.J.op.mando; return o && Array.isArray(o[id]) ? o[id] : FAB[id]; }
  // cómo se llama en pantalla
  nombre(id) { const b = this.de(id); return b.length ? b.map((i) => NOM[i] || 'Botón ' + (i + 1)).join(' + ') : '—'; }
  // con la aclaración, cuando ese botón hace dos cosas
  largo(id) { const b = this.de(id), n = this.nombre(id); return b.length && (TIPO[id] === 'mantener' || ACC.some((a) => a[0] !== id && igual(this.de(a[0]), b))) ? `${n} (${TIPO[id] === 'mantener' ? 'mantener' : 'tocar'})` : n; }
  // lo pone; a la que ya tenía esos botones le toca los que quedaron libres y, si ahí no entra, queda sin botón. Devuelve a quién movió
  pone(id, b) {
    const M = Object.fromEntries(ACC.map((a) => [a[0], this.de(a[0])])), antes = M[id]; if (igual(antes, b)) return []; M[id] = b; const mov = ACC.map((a) => a[0]).filter((k) => k !== id && igual(M[k], b) && chocan(k, id));
    for (const k of mov) M[k] = []; for (const k of mov) if (antes.length && !ACC.some((a) => a[0] !== k && igual(M[a[0]], antes) && chocan(a[0], k))) M[k] = antes; this.J.poner('mando', M); return mov;
  }
  fabrica() { this.J.poner('mando', null); }
  // espera a que se suelte todo, junta lo que se aprieta (hasta dos) y avisa al soltarlo. Start, o seis segundos sin nada, cancela
  captura(al) { this.cap = { al, b: [], t: 0, listo: false }; }
  suelta() { const c = this.cap; this.cap = null; if (c) c.al(null); }
  junta(B, n, dt) {
    const c = this.cap; let al = false; c.t += dt; for (let i = 0; i < n; i++) if (B(i)) { al = true; if (!c.listo) continue; if (i === START) { this.suelta(); return; } if ((i < 12 || i > 15) && c.b.length < 2 && !c.b.includes(i)) c.b.push(i); }
    if (!al) { if (c.b.length) { this.cap = null; c.al(c.b); return; } c.listo = true; } if (c.t > 6 && !c.b.length) this.suelta();
  }
  // en los menús: lo que quedó apretado no cuenta al volver a jugar
  gasta(B, n) { this.toque.clear(); this.mant.clear(); for (let i = 0; i < n; i++) { this.an[i] = this.ya[i] = B(i); this.t[i] = 0; } }
  paso(B, n, dt) {
    const T = this.toque, M = this.mant, { t, ya, an } = this; T.clear(); M.clear(); for (let i = 0; i < n; i++) if (B(i)) { if (an[i]) t[i] += dt; else { t[i] = 0; ya[i] = false; } }
    const par = new Set(), U = {}; for (const [id, , tipo] of ACC) { const b = this.de(id); if (b.length === 2) { par.add(b[0]).add(b[1]); const k = B(b[0]) && B(b[1]); if (k && !ya[b[0]] && !ya[b[1]] && t[b[0]] <= JUNTOS && t[b[1]] <= JUNTOS) { ya[b[0]] = ya[b[1]] = id; T.add(id); } if (k && tipo !== 'toque' && ya[b[0]] === id) M.add(id); } else if (b.length === 1) (U[b[0]] || (U[b[0]] = {}))[tipo] = id; }
    for (const k in U) {
      const i = +k, q = U[k], p = B(i), sube = p && !an[i], baja = !p && an[i]; if (q.aprieta) { if (sube) T.add(q.aprieta); if (p && ya[i] !== true) M.add(q.aprieta); continue; } if (ya[i]) continue; const esp = par.has(i) ? JUNTOS : 0;
      if (q.mantener && p && t[i] >= (q.toque ? TOQUE : esp)) M.add(q.mantener); if (q.toque && (q.mantener ? baja && t[i] < TOQUE : esp ? baja || p && t[i] > esp : sube)) { T.add(q.toque); if (!q.mantener) ya[i] = true; }
    }
    for (let i = 0; i < n; i++) an[i] = B(i);
  }
}
