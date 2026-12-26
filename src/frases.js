// Lo que dicen los perseguidores. Cada línea sale en pantalla con el nombre del que habla, y se la oye con la voz tapada por la máscara.
// Para cambiarles lo que dicen alcanza con tocar este archivo: {x} es de quién hablan, {n} un compañero cualquiera
//   v   cómo suena: g grito · h habla · p pregunta · r risa
export const FRASES = {
  // sin saber que estás
  charla: { v: 'h', t: ['No contesten la radio. Nunca.', 'Que no crucen. Cueste lo que cueste.', 'Nadie les dijo quién los está llamando.', 'Yo no los quiero matar. Pero si llegan, es peor.', 'Anoche volví a soñar con las manos.', '¿Y si ellos no saben a dónde van?', 'Eran tres. Si cae uno, los otros siguen igual.', 'No mires mucho para arriba, {n}.', 'La chica no se tiene que acercar a los capullos.', 'Hace dos días que no canta ningún pájaro.'] },
  oyo: { v: 'p', t: ['¿Escuchaste eso?', '¿Quién anda ahí?', '¿{n}, sos vos?', 'Algo se movió.'] },
  vio: { v: 'p', t: ['¿Qué es eso?', 'Me pareció ver algo.', 'Pará. Ahí hay alguien.'] },
  nada: { v: 'h', t: ['No era nada.', 'Me estoy volviendo loco.', 'Un bicho. Seguimos.'] },
  cuerpo: { v: 'g', t: ['¡{x} está muerto!', '¡Mataron a {x}! ¡Abran los ojos!'] },
  // te vieron
  alerta: { v: 'g', t: ['¡Ahí está!', '¡Lo vi! ¡Acá, acá!', '¡Contacto! ¡Vengan todos!', '¡Es uno de los tres!'] },
  ataca: { v: 'g', t: ['¡Vení!', '¡Te tengo!', '¡Dale!', '¡Quedate quieto!'] },
  provoca: { v: 'r', t: ['¿Eso es todo?', 'De acá no pasás.', 'No sabés lo que estás por despertar.', 'Volvete. Todavía estás a tiempo.', 'Te están usando.', '¿Vos también escuchás la radio?'] },
  recarga: { v: 'g', t: ['¡Recargo!', '¡Cúbranme!', '¡Sin balas!'] },
  mueve: { v: 'g', t: ['¡Me muevo!', '¡Voy por el costado!', '¡Cambio de lugar!'] },
  cubre: { v: 'g', t: ['¡Tirale, que no salga!', '¡Que no levante la cabeza!'] },
  desvia: { v: 'r', t: ['Muy lento.', 'Eso ya lo vi.', 'Otra vez lo mismo.'] },
  desviado: { v: 'g', t: ['¿Cómo?', '¡Me lo paró!', '¡Pega bien!'] },
  desarmado: { v: 'g', t: ['¡Mi mano!', '¡Se me cayó!'] },
  remata: { v: 'g', t: ['¡Quedate ahí!', '¡No te levantes!', 'Hasta acá llegaste.', '¡Se terminó!'] },
  agarra: { v: 'h', t: ['Shhh.', 'Quietito.', 'Ya está. Ya pasó.'] },
  recargaste: { v: 'g', t: ['¡Está recargando! ¡Ahora!', '¡No tiene balas! ¡Encima!'] },
  // les va mal
  baja: { v: 'g', t: ['¡{x}! ¡No!', '¡Cayó {x}!', '¡Bajaron a {x}!'] },
  herido: { v: 'g', t: ['¡Me dio!', '¡Me salgo, me salgo!', '¡Estoy sangrando!'] },
  vendo: { v: 'h', t: ['Aguantá… aguantá…', 'No es nada. No es nada.'] },
  vuelvo: { v: 'g', t: ['¡Sigo acá!', '¡Todavía no!'] },
  solo: { v: 'g', t: ['¿{x}? ¿Hay alguien?', '¡Me quedé solo!'] },
  // te perdieron
  perdio: { v: 'p', t: ['¿Dónde se metió?', '¡Lo perdí!', '¿Alguien lo ve?'] },
  busca: { v: 'h', t: ['Miren atrás de todo.', 'No pudo ir lejos.', 'Sepárense. De a uno, no.', 'Sé que me estás escuchando.', 'Salí. No te vamos a hacer sufrir.'] },
  dejo: { v: 'h', t: ['Se fue. Vuelvan a sus lugares.', 'Va a volver. Siempre vuelven.'] },
  // con los infectados
  blanco: { v: 'h', t: ['No hagas ruido… es uno de los blancos.', 'Quieto. No respires.', 'Despacio… para atrás. Despacio.', '¿Lo ven? Que nadie se mueva.', 'Por favor que no se dé vuelta…'] },
  panico: { v: 'g', t: ['¡AHÍ! ¡AHÍ HAY UNO!', '¡Me miró! ¡ME MIRÓ!', '¡No, no, no, no!', '¡Disparen! ¡Disparen!'] },
  huye: { v: 'g', t: ['¡Corran! ¡Corran!', '¡Yo no pienso morir acá!', '¡Que no los toque!', '¡Sáquenmelo de encima!'] },
  contra: { v: 'g', t: ['¡A la cabeza! ¡Denle a la cabeza!', '¡Acá, acá! ¡Mirame a mí!', '¡No lo miren! ¡Péguenle!', '¡No son personas! ¡Tiren!'] },
  // el jefe
  ordenA: { v: 'g', t: ['¡Todos juntos! ¡Ahora!', '¡Encima! ¡No lo dejen respirar!'] },
  ordenR: { v: 'g', t: ['¡Rodeenlo! ¡{n}, por atrás!', '¡Abran! ¡Por los dos lados!'] },
  furia: { v: 'g', t: ['¡SE TERMINÓ!', '¡NO VAS A LLEGAR!'] },
  // se rinde
  rinde: { v: 'g', t: ['¡Pará! ¡Pará! ¡No quiero más!', '¡Me rindo! ¡Por favor!'] },
  confiesa: { v: 'h', t: ['La voz de la radio… no es una persona.', 'Si llegan, lo despiertan. ¿Entendés? Lo despiertan.', 'Nosotros también fuimos hasta allá. Volvimos cuatro.', 'No los persigo a ustedes. Persigo a lo que los llama.'] },
  traiciona: { v: 'g', t: ['¡Perdoname!', '¡No puedo dejarte ir!'] }
};
// cuántas sílabas tiene, más o menos: la voz dura lo que dura la frase
export const silabas = (t) => (t.toLowerCase().match(/[aeiouáéíóúü]+/g) || []).length;
