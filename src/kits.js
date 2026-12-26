// El kit de cada personaje: con qué arranca y en qué es especialista. Cualquiera puede agarrar cualquier arma (menos las que son de uno
// solo), pero con las suyas cada uno saca ventaja:
//   de fuego y arcos   se recarga y se tira más seguido, el arma patea menos y caminar no desvía tanto el tiro
//   de golpe           el momento justo del desvío dura un poco más
//   aire               estas se pueden tirar también saltando
//   fija               con un enemigo fijado se tiran sin apuntar: misma pose, sin acercar la cámara y sin soltarlo. Solo el arco de Eira
export const KIT = {
  eira: { dice: 'Arco, bastón y pistola', equipo: { propia: 'baston', larga0: 'arco_eira', corta0: 'pistola' }, suyas: ['baston', 'arco_eira', 'arco', 'pistola'], aire: ['arco_eira', 'arco'], fija: ['arco_eira'] },
  /* la pistola también la sabe usar: es la que lleva hasta el final de la escena 1 */ vera: { dice: 'Escopeta, revólver y hacha', equipo: { propia: 'hacha_vera', corta1: 'revolver', larga0: 'escopeta' }, suyas: ['hacha_vera', 'revolver', 'escopeta', 'pistola'], aire: [], fija: [] },
  diarco: { dice: 'Kung fu, rifle y carabina', equipo: { larga0: 'rifle', larga1: 'carabina' }, suyas: ['manos', 'rifle', 'carabina'], aire: [], fija: [] }
};
export const OFICIO = { recarga: .75, cadencia: .78, patea: .72, pulso: .5, desvio: .05 };
export const bolsa = (id) => ({ propia: null, cuerpo: null, corta0: null, corta1: null, larga0: null, larga1: null, piedra: 0, botella: 0, ...(KIT[id] ? KIT[id].equipo : {}) });
