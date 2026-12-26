// Carga del arte (todo va dentro del index: imágenes como data URL y mallas en binario)
import * as T from 'three';
import cielo from '../arte/cielo.webp'; import pasto from '../arte/pasto.webp'; import tierra from '../arte/tierra.webp'; import muro from '../arte/muro.webp'; import muroN from '../arte/muro_n.webp';
import piedra from '../arte/piedra.webp'; import corteza from '../arte/corteza.webp'; import hojas from '../arte/hojas.webp'; import flores from '../arte/flores.webp'; import madera from '../arte/madera.webp'; import chapa from '../arte/chapa.webp';
import asfalto from '../arte/asfalto.webp'; import revoque from '../arte/revoque.webp'; import hormigon from '../arte/hormigon.webp'; import acanalada from '../arte/acanalada.webp'; import lona from '../arte/lona.webp'; import azulejo from '../arte/azulejo.webp'; import yeso from '../arte/yeso.webp'; import pintura from '../arte/pintura.webp';
import diarcoT from '../arte/diarco.jpg'; import veraT from '../arte/vera.jpg'; import eiraT from '../arte/eira.jpg'; import eiraSanaT from '../arte/eira_sana.jpg'; import benditoT from '../arte/bendito.jpg'; import purificadorT from '../arte/purificador.jpg';
import diarcoB from '../arte/diarco.bin'; import veraB from '../arte/vera.bin'; import eiraB from '../arte/eira.bin'; import benditoB from '../arte/bendito.bin'; import purificadorB from '../arte/purificador.bin'; import META from '../arte/personajes.json';
import sacoT from '../arte/gente_saco.webp'; import chalecoT from '../arte/gente_chaleco.webp'; import camperaT from '../arte/gente_campera.webp'; import musculosaT from '../arte/gente_musculosa.webp'; import sacoB from '../arte/gente_saco.bin'; import chalecoB from '../arte/gente_chaleco.bin'; import camperaB from '../arte/gente_campera.bin'; import musculosaB from '../arte/gente_musculosa.bin'; import GENTE from '../arte/gente.json';
import veraG from '../arte/gestos_vera.webp'; import eiraG from '../arte/gestos_eira.webp'; import diarcoG from '../arte/gestos_diarco.webp'; import sacoG from '../arte/gestos_saco.webp'; import chalecoG from '../arte/gestos_chaleco.webp'; import camperaG from '../arte/gestos_campera.webp'; import musculosaG from '../arte/gestos_musculosa.webp';
export const PERSONAJES = { diarco: { nombre: "Di' Arco", bin: diarcoB, tex: 'diarco', ...META.diarco }, vera: { nombre: 'Vera', bin: veraB, tex: 'vera', ...META.vera }, eira: { nombre: 'Eira (13)', bin: eiraB, tex: 'eira', ...META.eira } };
// la misma persona con otra textura: con qué se la pinta ahora. La sana es la del principio de la historia; la dañada, la de después
export const PIELES = { eira: { sana: 'eira_sana', danada: 'eira' } }, PIEL = { eira: 'eira_sana' };
export const piel = (id) => TEX[PIEL[id] || (PERSONAJES[id] || HUMANOS[id]).tex];
// enemigos humanos: cuatro cuerpos. La textura no trae el color de la piel, del pelo ni de la ropa: trae el dibujo en gris y una máscara, y
// cada uno se tiñe con lo suyo (vestuario.js). Los cascos, las gorras y las máscaras van en la misma malla (esqueleto.js)
export const HUMANOS = { saco: { bin: sacoB, tex: 'g_saco', ...GENTE.saco }, chaleco: { bin: chalecoB, tex: 'g_chaleco', ...GENTE.chaleco }, campera: { bin: camperaB, tex: 'g_campera', mujer: true, ...GENTE.campera }, musculosa: { bin: musculosaB, tex: 'g_musculosa', ...GENTE.musculosa } };
// cuerpos de los enemigos: mismo esqueleto que los personajes, en partes sueltas. mide: las que cuentan para las cápsulas de daño
export const CUERPOS = { bendito: { bin: benditoB, tex: 'bendito', tinta: true, mide: ['cuerpo', 'brazL', 'brazR', 'cab1'], ...META.bendito }, purificador: { bin: purificadorB, tex: 'purificador', mide: ['cuerpo', 'cabeza'], sueltas: ['pluma', 'femur', 'tibia'], ...META.purificador } };
const SRC = { cielo, pasto, tierra, muro, muroN, piedra, corteza, hojas, flores, madera, chapa, asfalto, revoque, hormigon, acanalada, lona, azulejo, yeso, pintura, diarco: diarcoT, vera: veraT, eira: eiraT, eira_sana: eiraSanaT, g_saco: sacoT, g_chaleco: chalecoT, g_campera: camperaT, g_musculosa: musculosaT, bendito: benditoT, purificador: purificadorT, /* las caras (caras.js) */ gestos_vera: veraG, gestos_eira: eiraG, gestos_diarco: diarcoG, gestos_saco: sacoG, gestos_chaleco: chalecoG, gestos_campera: camperaG, gestos_musculosa: musculosaG };
export const TEX = {};
export async function cargar(aniso, paso) {
  let n = 0; const L = Object.keys(SRC);
  await Promise.all(L.map(async (k) => {
    const im = new Image(); im.src = SRC[k]; await im.decode();
    const t = new T.Texture(im); t.colorSpace = k === 'muroN' ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = aniso;
    if (k === 'cielo') { t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 1; }
    else if (k !== 'hojas' && k !== 'flores' && !PERSONAJES[k] && k !== 'eira_sana' && !k.startsWith('g_') && !k.startsWith('gestos_') && !CUERPOS[k]) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.needsUpdate = true; TEX[k] = t; paso && paso(++n / L.length);
  }));
}
