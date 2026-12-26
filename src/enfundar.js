// Las manos libres. Cuando no pasa nada el arma se guarda sola, con el mismo gesto de siempre; y al tocar atacar, cubrirse, apuntar o recargar
// sale la última que se usó y hace eso en el mismo movimiento: el toque no se pierde
//   j.fun     en qué lugar quedó la que se guardó sola (null: anda a mano limpia porque quiso)
//   j.sube    para qué se la pidió: se hace apenas la tiene en la mano
//   j.tPaz    hace cuánto que no pasa nada (s). Elegirla a propósito le da más tiempo
// Con el mando, sin nada en la mano, cada botón saca lo suyo: el de atacar la última de golpe y el de apuntar la última de fuego
//   j.uG, j.uF  en qué lugar está cada una de esas dos
//   j.vac       eligió los puños, pero hace rato que no pasa nada: cuenta como no tener nada en la mano
// Esto es para la que manejás. La compañera decide en aliada.js, y en las escenas las guardan las dos (cine.js)
import { ARMAS } from './armas.js';
import { espalda } from './remate.js';
const PAZ = 2.6, FUEGO = 3.8, PIEDRA = 9, ELEGIDA = 4.5, CERCA = 10, AGACHADO = 24, RAPIDO = 1.9, LUGARES = ['propia', 'cuerpo', 'corta0', 'corta1', 'larga0', 'larga1'];
// la que sacaría si hiciera falta. Al que pelea con las manos no le hace falta ninguna
export const primera = (j) => (j.kit.suyas.includes('manos') ? null : LUGARES.find((r) => j.inv[r]) || null);
// ¿conviene tenerla en la mano? Alguien que busca pelea, uno fijado, o alguien cerca que no te vio (agachado cuenta desde más lejos)
export function alerta(J, p, agachado) {
  const E = J.enem; if (E.acecha || J.fij.q || J.ali.riesgo || J.med.on) return true; const r = agachado ? AGACHADO : CERCA; for (const e of E.L) if (e.on && e.est !== 'rendido' && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < r) return true;
  return J.man.on && Math.hypot(J.man.pos.x - p.x, J.man.pos.z - p.z) < 7;
}
// ya: sin gesto (hay un corte de cámara)
export function guardar(j, ya) {
  const r = j.ran, p = j.prev; if (ya) { j.mud = j.pend = null; j.mez = null; } if (r === 'manos' || !j.idDe(r)) { if (ya && j.arma !== 'manos') { j.equipar('manos', true); j.esp.clave = ''; } return; }
  if (ya) { j.ran = 'manos'; j.equipar('manos', true); j.esp.clave = ''; } else { j.elegir('manos', true); if (j.ran !== 'manos') return; } j.prev = r; j.antes = p === r ? 'manos' : p; j.fun = LUGARES.includes(r) ? r : LUGARES.includes(p) && j.idDe(p) ? p : primera(j);
}
// la última que tuvo en la mano de ese tipo; si no hubo ninguna, la primera que lleve
const PRIMERO = ['larga0', 'larga1', 'corta0', 'corta1', 'propia', 'cuerpo'];
function ultima(j, fuego) { const va = (r) => { const A = r && ARMAS[j.idDe(r)]; return !!A && (fuego ? !!A.fuego : A.clase === 'cuerpo'); }, r = fuego ? j.uF : j.uG; return va(r) ? r : PRIMERO.find(va) || null; }
function conMando(j, E) {
  const G = ultima(j, false), F = ultima(j, true); if (E.atacar) { if (G) sacar(j, 'golpe', G); else if (j.kit.suyas.includes('manos')) { /* los puños son lo suyo: mientras dure la pelea, se cubre con ellos */ j.fun = null; j.vac = false; j.tVac = 0; } else if (F && !espalda(j)) sacar(j, 'golpe', F); } else if (E.apuntar) { if (F || G) sacar(j, 'cubre', F || G); } else if (E.recargar && F && j.carg[j.idDe(F)] < ARMAS[j.idDe(F)].cargador) sacar(j, 'recarga', F);
}
function sacar(j, que, r = j.fun) { j.elegir(r, true); if (j.mud) j.mud.rap = que === 'fija' ? 1.25 : RAPIDO; j.sube = que; }
const agitado = (j, E, libre) => !libre || j.mud || j.aler || j.pelea > 2 || j.esq || j.apunta || j.apAuto > 0 || j.recarga > 0 || j.tensa > 0 || j.cargaT > 0 || !j.suelo || j.tDano < 4 || E.apuntar || E.atacarM || j.colgada || j.J.ui.hud.on || j.J.mue.abierto;
export function enfunda(j, dt, E) {
  const J = j.J; if (J.estado !== 'juego') return; if (j.fresco > 0) j.fresco -= dt; if ((j.tAl = (j.tAl || 0) - dt) <= 0) { j.tAl = .25; j.aler = alerta(J, j.pos, j.agachado); }
  // ya la tiene: sale lo que se había tocado
  if (j.sube) { const q = j.sube; if (j.ran === 'manos') j.sube = null; else if (!j.mud || j.mud.listo) { j.sube = null; if (q === 'golpe') { E.atacar = true; j.buf.golpe = .26; } else if (q === 'cubre') j.fresco = .2; else if (q === 'recarga') E.recargar = true; else if (q === 'x2') E.x2 = true; } else if (q === 'golpe') j.buf.golpe = Math.max(j.buf.golpe || 0, .12); }
  const A0 = j.ran !== 'manos' && ARMAS[j.idDe(j.ran)]; if (A0) { if (A0.fuego) j.uF = j.ran; else if (A0.clase === 'cuerpo') j.uG = j.ran; }
  const libre = !j.trepa && !j.toma && !j.tira && !j.suj && !j.rem && !j.golpe;
  if (j.ran === 'manos') {
    const pad = J.ent.usa === 'mando'; if (!j.fun && pad && !j.vac) { if (agitado(j, E, libre)) j.tVac = Math.min(j.tVac || 0, 0); else if ((j.tVac = (j.tVac || 0) + dt) > PAZ) j.vac = true; } if (pad && (j.fun || j.vac)) { if (libre) conMando(j, E); return; }
    if (!j.fun) return; const id = j.idDe(j.fun); if (!id) { j.fun = null; return; } if (!libre) return; const A = ARMAS[id];
    /* a alguien de espaldas, si lo que lleva es de fuego, se lo hace con las manos */ if (E.atacar && (A.clase === 'cuerpo' || !espalda(j))) sacar(j, 'golpe'); else if (E.apuntar && !j.apAnt) sacar(j, 'cubre'); else if (E.recargar && A.fuego) sacar(j, 'recarga'); else if (E.x2 && A.fuego && A.tipo !== 'arco') sacar(j, 'x2'); else if (J.fij.q) sacar(j, 'fija'); return;
  }
  const A = j.A; if (J.sinFunda || agitado(j, E, libre)) { j.tPaz = Math.min(j.tPaz || 0, 0); return; }
  if ((j.tPaz = (j.tPaz || 0) + dt) > (A.clase === 'tira' ? PIEDRA : A.fuego ? FUEGO : PAZ)) { guardar(j); if (!J.op.vioFunda && J.estado === 'juego') { J.poner('vioFunda', true); J.ui.aviso('El arma se guarda sola. Al atacar, la sacás', 5200); } }
}
// la eligió a propósito: se la deja un rato más
export const elegida = (j) => { j.fun = j.sube = null; j.vac = false; j.tVac = -PAZ; j.tPaz = -ELEGIDA; };
