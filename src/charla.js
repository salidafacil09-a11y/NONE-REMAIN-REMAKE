// Lo que dice la compañera. Para cambiarle una línea alcanza con tocar este archivo. {j} es a quién le habla (la que manejás)
//   cómo suena   g grito · h habla · p pregunta · s susurro (si van agachadas, lo que es h también sale susurrado)
//   LINEAS       lo que dice según lo que pasa: una por vez, nunca la misma dos veces seguidas, y cada tema con su descanso (s)
//   CHARLAS      conversaciones de a dos, para cuando no pasa nada. Se cortan apenas pasa algo
import { silabas } from './frases.js';
export const QUIEN = { vera: { n: 'Vera', le: 'Vera', voz: 1.0 }, eira: { n: 'Eira', le: 'Eira', voz: 1.13 }, diarco: { n: "Di' Arco", le: 'Arco', voz: .90 } };
export const LINEAS = {
  hola: { v: 'h', cada: 2, vera: ['Acá estoy. No hagas ruido.', 'Vamos. Yo te sigo.', 'Decime que tenés un plan.'], eira: ['Vos adelante. Yo miro atrás.', 'Dale, antes de que se haga de noche.', 'No me mires así. Estoy bien.'], diarco: ['Te sigo, {j}.', 'Respirá. Y vamos.', 'Dos ojos más. Para algo sirven.'] },
  espera: { v: 'h', cada: 1, vera: ['Me quedo acá. No tardes.'], eira: ['Bueno. Pero no tardes.', 'Acá. Entendido.'], diarco: ['Espero.'] },
  vamos: { v: 'h', cada: 1, vera: ['Voy con vos.'], eira: ['Ya era hora.', 'Voy.'], diarco: ['Voy.'] },
  // cuando anda por su cuenta: qué dice de lo que mira, cuando se acomoda y cuando la dejás atrás
  cosa: { v: 'h', cada: 48, vera: ['Acá ya pasó alguien.', 'Nada que sirva.', 'Esto aguanta un invierno más.'], eira: ['Mirá esto… no, nada.', 'Acá vivía alguien.', 'Todavía huele a madera.'], diarco: ['Vacío.', 'Esto se cae solo.', 'Ya lo revisaron. Dos veces.'] },
  descanso: { v: 'h', cada: 70, vera: ['Un minuto. Nada más.', 'Avisame cuando sigamos.'], eira: ['No me duermo. Solo cierro un ojo.', 'Cinco minutos. Dale.'], diarco: ['Descansá vos también.', 'Desde acá veo todo.'] },
  atrasada: { v: 'h', cada: 55, vera: ['Ey. No tan rápido.', 'Ya voy, ya voy.'], eira: ['¡Esperame!', '¿Siempre tan apurada?'], diarco: ['Te alcanzo.', 'No corras por correr.'] },
  // sin que las vean
  sigilo: { v: 's', cada: 25, vera: ['Despacio. Todavía no nos vieron.', 'De a uno. Sin apuro.', 'Esperá a que se dé vuelta.'], eira: ['Cuando quieras.', 'No saben que estamos.', 'Ese de ahí está distraído.'], diarco: ['Pisá donde piso yo.', 'Esperá. Ahora no.', 'Por atrás, y en silencio.'] },
  blanco: { v: 's', cada: 40, vera: ['Uno de los blancos. No lo despiertes.', 'Está mirando para arriba. Mejor que siga así.', 'Por el costado. No pises la luz.'], eira: ['No. No, no. Por ahí no.', '¿Por qué miran el cielo?', 'No le pises la luz, {j}. En serio.'], diarco: ['Quieta. Parece que reza.', 'Rodealo. Despacio.', 'Nunca los miro a la cara.'] },
  puro: { v: 's', cada: 40, vera: ['¿Eso está… flotando?', 'Nos vamos. Ahora.'], eira: ['Ese me está mirando a mí.', 'Que no se despierte. Por favor.'], diarco: ['Eso ya no es una persona.', 'No respires, {j}.'] },
  perdio: { v: 's', cada: 14, vera: ['Nos perdieron. No te muevas.'], eira: ['Nos están buscando. Agachate.'], diarco: ['Ya no nos ven. Quieta.'] },
  // peleando
  vieron: { v: 'g', cada: 12, vera: ['¡Nos vieron!', '¡Ahí vienen!', '¡Se terminó el silencio!'], eira: ['¡Cuidado, vienen!', '¡Vengan! ¡Vengan!', '¡Nos vieron, {j}!'], diarco: ['¡Conmigo, {j}!', '¡Que vengan!', '¡Espalda con espalda!'] },
  desperto: { v: 'g', cada: 12, vera: ['¡Se despertó!', '¡A la cabeza!', '¡No lo dejes acercarse!'], eira: ['¡No, no, no! ¡Nos vio!', '¡Movete! ¡Movete!', '¡Que no te toque!'], diarco: ['¡Distancia!', '¡Que no te agarre!', '¡A la cabeza, {j}!'] },
  atras: { v: 'g', cada: 9, vera: ['¡Atrás tuyo!', '¡{j}, atrás!'], eira: ['¡Atrás! ¡Atrás!', '¡{j}, a tu espalda!'], diarco: ['¡A tu espalda!', '¡Date vuelta!'] },
  cubro: { v: 'g', cada: 18, vera: ['¡Te cubro!', '¡Yo me encargo de este!'], eira: ['¡Este es mío!', '¡Acá! ¡Mirame a mí!'], diarco: ['¡Por acá!', '¡Este viene conmigo!'] },
  abierto: { v: 'g', cada: 5, vera: ['¡Es tuyo, {j}!', '¡Ahora! ¡Ahora!'], eira: ['¡Rematalo!', '¡Está abierto, {j}!'], diarco: ['¡Ahí lo tenés!', '¡Terminalo!'] },
  remate: { v: 'h', cada: 16, vera: ['Ese ruido no me lo saco más.', 'Con uno alcanzaba.', 'Bien. Bien.'], eira: ['Recordame no hacerte enojar.', 'Uno menos.', 'Se lo buscó.'], diarco: ['Limpio.', 'Así se hace.', 'Buena postura.'] },
  sangre: { v: 'g', cada: 14, vera: ['¡Estás sangrando! ¡Cubrite!', '¡Salí de ahí, {j}!'], eira: ['¡{j}! ¡Ponete atrás mío!', '¡Aguantá, {j}!'], diarco: ['¡Respirá! ¡Salí de ahí!', '¡Cubrite, {j}!'] },
  recargo: { v: 'g', cada: 20, vera: ['¡Recargo!'], eira: ['¡Un segundo!'], diarco: ['¡Recargando!'] },
  flor: { v: 'g', cada: 8, vera: ['¡Se está cerrando! ¡Corré!', '¡Atrás de algo, {j}! ¡Ya!'], eira: ['¡Va a explotar! ¡Atrás de una pared!', '¡No, la flor no! ¡Corré!'], diarco: ['¡Atrás! ¡Va a florecer!', '¡Cubrite, {j}! ¡Llega lejos!'] },
  // la agarran, te agarran
  ayuda: { v: 'g', cada: 2.4, vera: ['¡{j}! ¡Sacámelo!', '¡Me tiene! ¡{j}!', '¡No llego al arma!'], eira: ['¡{j}! ¡Acá!', '¡Soltame! ¡SOLTAME!', '¡{j}, por favor!'], diarco: ['¡Me agarró! ¡{j}!', '¡{j}! ¡Rápido!', '¡No me puedo soltar!'] },
  arriba: { v: 'g', cada: 1.6, vera: ['¡Tirale! ¡Tirale!', '¡{j}! ¡Bajame de acá!'], eira: ['¡No, no! ¡Bajame!', '¡{j}! ¡Disparale!'], diarco: ['¡Dispará, {j}!', '¡Que me suelte!'] },
  gracias: { v: 'h', cada: 3, vera: ['Te debo una.', 'Un segundo más, y…', 'Gracias. Sigo.'], eira: ['De esto no hablamos más.', 'Gracias. Gracias.', 'Ya lo tenía. Mentira.'], diarco: ['Gracias, {j}.', 'La cena va por mi cuenta.', 'Justo a tiempo.'] },
  voy: { v: 'g', cada: 3, vera: ['¡Aguantá! ¡Voy!', '¡Soltala!'], eira: ['¡Soltala! ¡SOLTALA!', '¡Ya voy, {j}!'], diarco: ['¡{j}! ¡Aguantá!', '¡Soltala ya!'] },
  salve: { v: 'h', cada: 3, vera: ['Te tengo.', 'Estás entera. Vamos.'], eira: ['Estamos a mano.', 'No me hagas eso de nuevo.'], diarco: ['De nada.', 'Arriba, {j}.'] },
  caida: { v: 'h', cada: 3, vera: ['No me puedo parar…', '{j}… dame una mano.'], eira: ['Estoy bien. No. No estoy bien.', '{j}… no me dejes acá.'], diarco: ['Me sacó el aire…', 'Necesito un minuto. Y una mano.'] },
  parada: { v: 'h', cada: 2, vera: ['Ya está. Sigo.', 'Gracias. Vamos.'], eira: ['Dale. Puedo.', 'Eso me pasa por confiada.'], diarco: ['Siete veces al piso, ocho de pie.', 'Listo. Sigo.'] },
  // después
  fin: { v: 'h', cada: 10, vera: ['Se terminó. ¿Estás entera?', 'Listo. Respirá.', 'Vamos antes de que venga alguien.'], eira: ['¿Eran todos?', 'Ya está. Ya está.', 'Revisales los bolsillos.'], diarco: ['Silencio otra vez.', '¿Te dieron?', 'Bien peleado.'] },
  finblanco: { v: 'h', cada: 10, vera: ['Ni muertos parecen muertos.', 'No lo toques.'], eira: ['Que no florezca. Por favor, que no florezca.', 'Alguna vez fue alguien.'], diarco: ['Descansá.', 'Vámonos de acá.'] },
  cambio: { v: 'h', cada: 6, vera: ['Dale. Te sigo.', 'Tu turno.'], eira: ['Vos primero.', 'Bueno. Guiá vos.'], diarco: ['Tu turno.', 'Voy atrás.'] },
  cambioG: { v: 'g', cada: 6, vera: ['¡Te cubro!'], eira: ['¡Dale, {j}! ¡Dale!'], diarco: ['¡Todo tuyo!'] }
};
// [quién, cómo, qué]. La clave son las dos, en orden alfabético
// en un capítulo estas no van: lo que pasa entre pelea y pelea lo cuenta el guion
const AFUERA = new Set(['hola', 'atrasada', 'cosa', 'descanso', 'vamos', 'espera']);
export const CHARLAS = {
  'eira vera': [
    [['eira', 'p', '¿Vos dormís?'], ['vera', 'h', 'Con un ojo.'], ['eira', 'h', 'Yo ni con uno.']],
    [['vera', 'p', '¿Y si Kyon ya no está ahí?'], ['eira', 'h', 'Está.'], ['vera', 'h', 'Eira…'], ['eira', 'h', 'Está, Vera.']],
    [['eira', 'h', 'Anoche volvió a sonar la radio.'], ['vera', 'p', '¿Y qué dijo?'], ['eira', 'h', 'Lo mismo de siempre. Que vayamos.']],
    [['vera', 'h', 'Cuando termine esto quiero una cama.'], ['eira', 'h', 'Yo quiero una puerta que cierre.']],
    [['eira', 'p', '¿Nunca te preguntaste qué miran?'], ['vera', 'h', 'No.'], ['eira', 'h', 'Mentira.'], ['vera', 'h', 'Todos los días.']],
    [['vera', 'h', 'Te tiembla la mano.'], ['eira', 'h', 'Es el frío.'], ['vera', 'h', 'No hace frío.']],
    [['eira', 'h', 'Los que nos siguen no parecen enojados.'], ['vera', 'p', '¿Y qué parecen?'], ['eira', 'h', 'Asustados.']],
    [['vera', 'h', 'Contame algo que no sea malo.'], ['eira', 'h', '…El pasto creció.'], ['vera', 'h', 'Me sirve.']],
    [['eira', 'h', 'Si algún día no soy yo…'], ['vera', 'h', 'No.'], ['eira', 'h', 'No terminé.'], ['vera', 'h', 'No hace falta que termines.']]
  ],
  'diarco vera': [
    [['diarco', 'h', 'Estás pisando fuerte.'], ['vera', 'h', 'Estoy pisando normal.'], ['diarco', 'h', 'Por eso.']],
    [['vera', 'p', '¿Dónde aprendiste a pelear así?'], ['diarco', 'h', 'En un gimnasio, arriba de una verdulería.'], ['vera', 'h', 'Mentira.'], ['diarco', 'h', 'La verdulería era muy buena.']],
    [['diarco', 'h', 'No me gusta cuando no hay pájaros.'], ['vera', 'h', 'Hace días que no hay.'], ['diarco', 'h', 'Ya sé.']],
    [['vera', 'p', '¿No te duelen las manos?'], ['diarco', 'h', 'Siempre.'], ['vera', 'p', '¿Y entonces?'], ['diarco', 'h', 'Al otro le duele la cara.']]
  ],
  'diarco eira': [
    [['eira', 'p', '¿Nunca usás un palo, algo?'], ['diarco', 'h', 'Las manos no me las olvido en ningún lado.']],
    [['diarco', 'h', 'Girás el bastón de más.'], ['eira', 'h', 'Queda lindo.'], ['diarco', 'h', 'Queda lindo. Y de más.']],
    [['eira', 'h', 'Si algún día me vuelvo uno de esos…'], ['diarco', 'h', 'No.'], ['eira', 'h', 'No terminé.'], ['diarco', 'h', 'No hace falta.']],
    [['diarco', 'p', '¿Cuánto hace que no comés?'], ['eira', 'p', '¿Qué día es?'], ['diarco', 'h', 'Tomá. No preguntes de qué es.']]
  ]
};
export class Charla {
  constructor(J, A) { this.J = J; this.A = A; this.u = {}; this.kT = {}; this.cero(); }
  cero() { this.cola = null; this.tC = 14 + Math.random() * 10; this.tQ = 0; this.pend = null; }
  get callada() { const S = this.J.enem.esc; return this.J.reloj < S.tB + .3; }
  // pr: 0 si nadie habla · 1 espera un ratito a que haya silencio · 2 se oye igual, pisa lo que sea. ya: sin respetar el descanso del tema
  decir(k, pr = 0, ya = false) {
    const J = this.J, A = this.A, F = LINEAS[k], cu = A.cu; if (!A.usada || !F || J.jug.muerto) return false; if (J.cap && J.cap.on && AFUERA.has(k)) return false; const L = F[cu.per.id], t = J.reloj; if (!ya && t - (this.kT[k] ?? -99) < F.cada) return false; if (this.callada && pr < 2) { if (pr === 1) this.pend = { k, t: 1.6 }; return false; }
    let i = Math.random() * L.length | 0; if (L.length > 1 && i === this.u[k]) i = (i + 1) % L.length; this.u[k] = i; this.kT[k] = t; this.cola = null; this.pend = null; this.suena(cu, F.v === 'h' && (cu.agacha.x > .5 || J.jug.agacha.x > .5) && !A.riesgo ? 's' : F.v, L[i].replaceAll('{j}', QUIEN[J.jug.per.id].le)); return true;
  }
  suena(cu, v, s) { const J = this.J, Q = QUIEN[cu.per.id], l = silabas(s), c = J.cam.pos; J.enem.esc.tB = J.reloj + .45 + l * .135; if (Math.hypot(cu.pos.x - c.x, cu.pos.z - c.z) < 30) J.ui.frase(Q.n, s, 1.3 + s.length * .052, v === 'g'); cu.per.cara.habla(J.son.habla(v, l, cu.pos, Q.voz, Math.hypot(cu.pos.x - c.x, cu.pos.z - c.z), true), s, v); return .45 + l * .135; }
  update(dt) {
    const J = this.J, A = this.A; if (this.pend) { this.pend.t -= dt; if (this.pend.t <= 0) this.pend = null; else if (!this.callada) { const k = this.pend.k; this.pend = null; this.decir(k, 0); } }
    // conversaciones: solo si no pasa nada y están cerca
    const paz = !A.riesgo && A.est === 'sigue' && !J.jug.muerto && !J.jug.cine && !J.mue.abierto && A.dj < 6.5 && !J.enem.vivos; if (!paz) { this.cola = null; this.tC = Math.max(this.tC, 9); return; }
    if (this.cola) { if ((this.tQ -= dt) > 0) return; const q = this.cola.shift(); if (!q) { this.cola = null; return; } const cu = q[0] === A.cu.per.id ? A.cu : J.jug; this.tQ = this.suena(cu, q[1] === 'h' && cu.agacha.x > .5 ? 's' : q[1], q[2]) + .35 + (this.cola.length ? 0 : .5); if (!this.cola.length) this.cola = null; return; }
    /* en un capítulo lo que se dicen ya está escrito */ if (J.cap && J.cap.on) return; if ((this.tC -= dt) > 0 || this.callada) return; this.tC = 30 + Math.random() * 22; const k = [A.cu.per.id, J.jug.per.id].sort().join(' '), L = CHARLAS[k]; if (!L) return; let q = this.mz && this.mz.k === k && this.mz.L.length ? this.mz : null; if (!q) q = this.mz = { k, L: L.map((_, i) => i).sort(() => Math.random() - .5) }; this.cola = L[q.L.pop()].slice(); this.tQ = 0;
  }
}
