// Capítulo 1, escena 1: en qué orden van las zonas y qué pasa en cada una. El norte es -z y el recorrido va para el oeste, después para el norte
//   entra    [x, z, para dónde mira, desde qué altura se busca el piso] · equipo, con qué se llega si se la elige desde el menú
//   partes   los puntos de control de adentro de la zona: { entra, quien, con: otra zona que también tiene que estar } · ritmo 'lento' | 'medio' | nada, mientras no haya enemigos cerca
//   guia     por dónde va ella adelante · bajan  desde dónde se puede bajar de un lugar con baranda · cosas, lo que se junta · arma(c) lo que se mueve · al(c, desde, parte) al llegar · paso(c, dt, j) en cada cuadro
import * as T from 'three';
import casa from './casa.js';
import patio from './patio.js';
import garaje, { TZ, fondoCasa } from './garaje.js';
import calle from './calle.js';
import capilla, { CORO, F, MURO, Y as YC } from './capilla.js';
import mirador from './mirador.js';
import campamento from './campamento.js';
import { Fuerte, Hoja, contenedorB, porton, verja } from './moviles.js';
import { despierta } from './escenas.js';
import { final } from './final.js';
import { encuentro } from './entrega.js';
import { HIMNOS, NUMERO } from './notas.js';
import { pieza } from '../cosas.js';
import { congelar, mirandoElCielo, santo } from '../cuerpo.js';
import { puerta } from '../piezas.js';
import { florcitas } from '../parche.js';
import { Impulso } from '../impulso.js';
import { Manivela } from '../manivela.js';
import { Empuje } from '../empuje.js';
import { ARMAS } from '../armas.js';
import { smooth } from '../util.js';
export const ZONAS = { casa, patio, garaje, calle, capilla, mirador, campamento }, ORDEN = ['casa', 'patio', 'garaje', 'calle', 'capilla', 'mirador', 'campamento'];
const PI = Math.PI, d2 = (p, x, z) => Math.hypot(p.x - x, p.z - z), con = (p, r, v = 2) => ({ inv: { propia: 'hacha_vera', corta0: 'pistola', corta1: 'revolver' }, carg: { pistola: 9, revolver: 6 }, vendas: v, res: { [ARMAS.pistola.mun]: p, [ARMAS.revolver.mun]: r } });
const balas = (c, a, n) => { const v = c.vera(), m = ARMAS[a].mun; v.res[m] = (v.res[m] || 0) + n; };
const laPuerta = (c) => { if (!c.S.puerta) c.S.puerta = new Hoja(c, (o) => puerta(o, .55, 0, 0, 0, 1.10, 2.06, [.62, .50, .38], false), -2.15, .30, -.15, -1.75, [-1.6, -.15, .6, .06, .30, 2.42]); /* es del patio: cuando se tira la casa tiene que quedar cerrada, no desaparecer */ c.S.puerta.zona = 1; return c.S.puerta; };
// la gente de una zona: [clase, x, z, para dónde mira, [por dónde camina]]. Nunca más de uno que venga a pegar
const gente = (c, L, look) => L.map(([t, x, z, y, r]) => c.J.enem.plantar(t, x, z, y, { ronda: r, look }));
// los de la plaza son todos hombres: cualquiera puede ser el que se rinda al final
const HOMBRE = { varon: true };
// el que se quedó mirando el cielo en el banco: hace días que está ahí
const MUERTO = { m: 'musculosa', pz: '', t: { piel: '8f8a78', pelo: '3a3029', barba: '6a6254', remera: '6f7a72', estampa: '6f7a72', pantalon: '5a5348', camo: '5a5348', bota: '4a4038', cuero: '4a3b2e', brazo: '6f7a72' } };
const EN_CASA = [['pistolero', -32.0, -21.2, PI, [[-31.8, -21.0], [-29.2, -18.8], [-33.6, -17.6]]], ['peleador', -29.2, -12.2, 1.2, [[-29.2, -12.4], [-30.2, -16.2], [-28.4, -19.2], [-24.8, -20.4]]]];
const EN_CALLE = [['pistolero', -19.4, -31.0, 1.6, [[-19.4, -31.0], [-15.6, -28.6], [-18.0, -37.8]]], ['peleador', -15.4, -36.9, 2.0, [[-15.4, -37.0], [-15.6, -31.8], [-11.8, -33.2]]], ['pistolero', -9.0, -31.6, 0, [[-9.0, -31.6], [-9.4, -36.4], [-13.4, -36.6]]], ['escopetero', -11.4, -26.6, 1.4, [[-11.4, -26.4], [-15.4, -26.4]]]];
const EN_PLAZA = [['pistolero', -51.0, -78.4, 2.4, [[-58.4, -77.6], [-60.6, -71.6], [-54.6, -68.6], [-49.0, -73.4], [-51.0, -78.6]]], ['peleador', -59.4, -71.8, 1.0, null], ['escopetero', -54.2, -86.2, 0, [[-54.2, -86.8], [-59.6, -84.4], [-51.4, -84.0]]], ['pistolero', -44.6, -77.6, -1.2, [[-44.6, -77.4], [-45.6, -73.6], [-41.0, -72.6]]], ['tirador', -64.6, -76.8, 1.4, [[-64.8, -76.6], [-65.2, -72.0], [-66.4, -79.2]]], ['pistolero', -47.6, -84.6, -2.2, [[-47.8, -84.8], [-52.6, -81.8], [-46.0, -79.8]]]];
const hostiles = (c) => c.J.enem.L.some((e) => e.humano && e.on && e.est !== 'rendido');
const laOtra = (c) => (c.J.ali.usada ? c.J.ali.cu : null), nom = (cu) => (cu && cu.per.id === 'eira' ? 'Eira' : 'Vera'), manejo = (c) => nom(c.J.jug), otra = (c) => nom(laOtra(c));
// un grupo de cosas quietas que se tira junto con la zona
const suelto = (c, g, al) => { c.J.scene.add(g); c.M.atm.sun.shadow.needsUpdate = true; return { g, tira() { c.J.scene.remove(g); g.traverse((o) => { if (o.isMesh && !al) o.geometry.dispose(); }); } }; };
export const GUION = {
  casa: {
    entra: [-4.22, 7.55, PI / 2], equipo: { inv: {}, vendas: 0 }, guia: null, ritmo: 'lento', oscuro: true,
    cosas: [{ tipo: 'hacha_vera', x: 2.75, z: 8.42, y: 1.21, yaw: 1.5 }, { tipo: 'b_pistola', n: 9, x: 3.1, z: 2.5, y: 1.065, yaw: .4 }, { tipo: 'b_revolver', n: 6, x: -3.55, z: 2.62, y: .705, yaw: -.5 }, { tipo: 'venda', n: 1, x: 3.4, z: .38, y: 1.175, yaw: .8 }, { tipo: 'venda', n: 1, x: 1.0, z: 8.46, y: .925, yaw: 0 }, { tipo: 'nota', hoja: 'kyon', x: 3.72, z: 2.78, y: 1.065, yaw: -.3 }],
    arma(c) { laPuerta(c).ya(false); },
    al(c) {
      c.S.c = { e: 0, t: 0, n: 0 }; c.voz = new T.Vector3(-1.6, 1.8, -.8); despierta(c); c.C.zona = 0;
      c.C.mover({ x: -1.6, y: 1.2, z: .1, r: 1.5, texto: 'Abrir', puede: () => c.S.c && c.S.c.e === 1, usa() { c.S.c.e = 2; c.S.c.t = 0; c.negra(true, .3); } });
      c.C.mover({ x: -1.6, y: 1.2, z: .1, r: 1.5, texto: 'Salir', puede: () => c.S.c && c.S.c.e === 4, usa() { const j = c.vera(); if (!j.inv.propia) { c.habla('Eira', '¿Sin tu hacha?', 2.2); return; } c.S.c.e = 5; c.S.c.t = 0; c.S.puerta.abrir(); } }); c.C.zona = null;
    },
    paso(c, dt, j) {
      const q = c.S.c, J = c.J; if (!q) return; q.t += dt; const pu = c.S.puerta;
      // sigue golpeando hasta que abras
      if (q.e < 2) { q.e = 1; if (q.t > 6.5) { q.t = 0; q.n++; q.g = 0; } if (q.g != null) { q.g += dt; const k = Math.floor(q.g / .19); if (k !== q.gk && k < 3) { q.gk = k; J.son.impacto(c.voz, 'madera', 'mano'); J.esc.ruido(c.voz, 14); } if (k > 4) { q.g = null; q.gk = -1; if (q.n % 2) c.habla('Eira', q.n < 2 ? '¡Vera! ¡Soy yo!' : '¡Vera!', 1.8); } } return; }
      if (q.e === 2 && q.t > .45) { q.e = 3; q.t = 0; J.ali.traer('eira'); J.ali.charla.cola = null; J.ali.cu.poner(-1.55, 1.05, 0); j.pos.set(-1.75, .30, 2.75); j.yaw = J.cam.yaw = J.cam.ty = PI; J.cam.ok = false; encuentro(c, () => { q.e = 4; }); c.negra(false, .7); }
      // las dos afuera: la puerta se cierra y ya no hay vuelta
      if (q.e === 5 && j.pos.z < -.75) { const a = J.ali.pos; if (a && a.z > -.5 && q.t > 1 && (q.f = (q.f || 0) + dt) > 2.2) { J.ali.cu.poner(-2.6, -1.3, PI); } if (!a || a.z < -.5) { q.e = 6; pu.abrir(false); c.punto(1); } }
    }
  },
  patio: {
    entra: [-1.6, -1.35, PI, .5], equipo: con(18, 6), ritmo: 'medio', guia: [[-1.6, -1.6], [-1.0, -4.2], [3.0, -7.4], [6.2, -9.2], [6.4, -10.3]], guia2: [[6.4, -12.0], [6.2, -12.9], [1.0, -13.8], [-6.0, -13.5], [-11.6, -13.4]],
    cosas: [{ tipo: 'b_pistola', n: 6, x: 5.8, z: -17.0, y: .69, yaw: .3 }, { tipo: 'venda', n: 1, x: 12.35, z: -7.9, y: .975, yaw: 1 }, { tipo: 'b_revolver', n: 6, x: -10.6, z: -18.4, y: 2.51, yaw: .8 }],
    arma(c) {
      const M = c.M; laPuerta(c); c.S.tapas = { g: pieza(c.J.scene, (o) => { for (const [x, w] of [[-4.95, 1.25], [1.35, 1.35], [3.95, 1.2]]) o.caja('lona', x + w / 2, 1.1, .03, w + .15, 1.4, .03, { t: [.055, .06, .065], ch: false, liso: true }); }), paso() { this.g.visible = !M.z('casa'); }, tira() { this.g.userData.tira(); } }; c.S.tapas.paso();
      c.S.sube1 = new Impulso(c, { x: -13.6, z: -13.5, a: -PI / 2, alto: TZ, lado: -1, texto: 'Que te haga pie', puede: () => c.i === 1 || c.i === 2 && c.sub === 0, al(q) { const J = manejo(c), O = otra(c); if (q === 'arriba') { c.exigir('garaje'); c.charla('s1', [[.3, O, 'Ahora yo. Dame la mano.', 2.4]]); } else if (q === 'espera') c.habla(O, '¿Me vas a dejar acá abajo?', 2.4); else if (q === 'juntas') { c.punto(2); c.charla('s2', [[.7, J, 'Ya está. De acá no hay vuelta.', 2.2], [.6, O, 'Tampoco hay vuelta para Kyon.', 2.6]]); } } });
    },
    paso(c, dt, j) {
      const p = j.pos; if (c.t > 2 && c.i === 1) c.dice('p1', 'Eira', 'El portón está con cadena. Vamos por atrás.', 3); if (p.z < -11.6 && p.y < 2 && d2(p, -13, -13.5) < 13) c.charla('p2', [[.2, 'Eira', 'Esa terraza da a la casa del garaje. De ahí se sale a la calle.', 3.4], [.7, 'Vera', 'Está altísima.', 1.6], [.4, 'Eira', 'Para una sola, sí.', 2]]);
      c.guia = p.z < -11.3 ? this.guia2 : this.guia;
    }
  },
  garaje: {
    entra: [-15.4, -13.5, -PI / 2, TZ + .3], equipo: con(18, 6), espera: true, ritmo: 'medio', guia: [[-15.4, -13.0], [-16.3, -11.8]], guia1: [[-16.6, -9.6], [-19.0, -6.6], [-20.8, -5.9]], guia2: [[-30.0, -12.6], [-30.2, -14.6], [-30.6, -18.2], [-33.6, -20.0], [-34.3, -21.6]],
    partes: [{ con: 'patio' }, { quien: 'eira', entra: [-23.1, -10.0, PI, .3] }, { entra: [-30.2, -9.9, PI, .4] }],
    ve(c, M, p) { M.mostrar('calle', p.z < -14.4 && p.x < -19.4); },
    cosas: [{ tipo: 'nota', hoja: 'tito', x: -20.85, z: -11.5, y: .915, yaw: 1.4 }, { tipo: 'b_revolver', n: 6, x: -20.75, z: -12.6, y: .915, yaw: 1 }, { tipo: 'nota', hoja: 'marta', x: -23.35, z: -18.1, y: .915, yaw: .5 }, { tipo: 'venda', n: 1, x: -20.6, z: -18.0, y: 1.03, yaw: .6 }, { tipo: 'nota', hoja: 'orden', x: -30.6, z: -18.1, y: .165, yaw: .4 }, { tipo: 'b_pistola', n: 9, x: -26.4, z: -21.75, y: .955, yaw: .3 }, { tipo: 'nota', hoja: 'boleta', x: -26.35, z: -10.6, y: 1.015, yaw: 1.7 }, { tipo: 'nota', hoja: 'nene', x: -33.2, z: -8.92, y: .775, yaw: .2 }, { tipo: 'venda', n: 1, x: -35.3, z: -12.75, y: .68, yaw: .3 }, { tipo: 'b_pistola', n: 6, x: -14.9, z: -15.3, y: TZ, yaw: .5 }],
    arma(c) {
      const M = c.M; c.S.porton = porton(c, -23.1, 0, -8.02, 3.56, 2.33, 1.24); const S = c.S;
      S.mani = new Manivela(c, { x: -20.72, y: 1.06, z: -7.93, a: PI, texto: 'Manivela', dale: 'Dale', vueltas: 4, mueve: (k) => S.porton.mueve(k), cae0: new T.Vector3(-23.1, .1, -7.8), puede: () => c.i === 2 && c.sub === 0 && c.J.ali.usada && c.J.ali.dj < 9, al: (q) => this.mani(c, q), /* la fuerte es Vera */ no: (j) => { if (j.per.id === 'vera') return false; c.J.son.sonar('cerrojo', .5, .5, j.pos, .1); c.habla('Eira', 'Está durísima. Vos tenés más fuerza.', 2.4); c.pide(true); return true; } });
      S.entrada = new Hoja(c, (o) => puerta(o, .57, 0, 0, 0, 1.14, 2.1, [.34, .46, .44], false), -30.77, .15, -8.05, 1.7, [-30.2, -8.05, .6, .07, .15, 2.35]);
      S.tranca = { g: pieza(c.J.scene, (o) => { o.caja('madera', 0, 0, 0, 1.5, .13, .07, { t: .75, ch: false, ab: true }); for (const s of [-.68, .68]) o.caja('chapa', s, -.03, .03, .06, .20, .12, { t: .45, ch: false, ab: true }); }), t: 0, paso(dt) { if (this.va && this.t < 1) { this.t = Math.min(1, this.t + dt / .7); this.g.position.y = 1.15 - 1.0 * this.t * this.t; this.g.rotation.x = this.t * 1.2; } }, tira() { this.g.userData.tira(); } }; S.tranca.g.position.set(-30.2, 1.15, -8.26); S.tranca.g.rotation.y = PI;
      S.fondo = new Hoja(c, (o) => puerta(o, .57, 0, 0, 0, 1.14, 2.1, [.40, .50, .46], false), -34.87, .15, -22.55, -1.7, [-34.3, -22.55, .6, .07, .15, 2.35], 0);
      c.C.mover({ x: -30.2, y: 1.2, z: -8.5, r: 1.35, texto: 'Sacar la tranca', puede: () => c.i === 2 && c.sub === 1 && !S.tranca.va && !c.J.ali.riesgo && !c.J.enem.L.some((e) => e.humano && e.on && e.despierto && e.hostil), usa: () => this.abre(c) });
      c.C.mover({ x: -34.3, y: 1.2, z: -22.2, r: 1.35, texto: 'Salir a la calle', puede: () => c.i === 2 && c.sub >= 1 && !S.fondo.q, usa: () => { if (c.sub < 2) { c.habla('Eira', 'Sin Vera no me voy.', 2.2); return; } c.exigir('calle'); S.fondo.abrir(); } });
      void M;
    },
    al(c, desde, s) {
      const S = c.S, J = c.J; c.S.e = s === 0 ? 0 : s === 1 ? 3 : 5; if (s >= 1) { S.mani.rompe(); S.porton.mueve(0); } if (s === 1) { this.afuera(c); this.aEntrar(c); } if (s >= 2) { S.entrada.ya(true); S.tranca.va = true; S.tranca.t = 1; S.tranca.g.position.y = .15; c.guia = this.guia2; c.S.junta = 1; if (J.ali.usada) { J.ali.cu.poner(-29.0, -10.6, PI); } }
    },
    // Vera espera del otro lado de la puerta de adelante
    afuera(c) { const A = c.J.ali; if (!A.usada) return; if (A.cu.pos.z < -7.2 || c.t < 1) A.cu.poner(-28.6, -5.6, PI); c.tarea(A.cu.per.id, (cu, dt) => { const x = -30.2 - cu.pos.x, z = -6.9 - cu.pos.z, d = Math.hypot(x, z); if (d > .35 && !c.S.tranca.va) { cu.ir(x, z, .7, false); cu.mirarA(Math.atan2(x, z), 0, 7, dt); } else if (!c.S.tranca.va) A.pas.espera(dt); else cu.mirarA(PI, 0, 8, dt); }); c.traba = true; },
    aEntrar(c) { gente(c, EN_CASA); },
    // la manivela
    mani(c, q) {
      const S = c.S, J = c.J, m = S.mani; if (q === 'agarra') { c.dice('g2', 'Vera', 'Está durísima.', 1.8); /* si la otra quedó del lado del patio, aparece acá atrás */ const a = laOtra(c); if (a && (a.pos.x > -14.2 || a.pos.y > 1.5)) { a.trepa = null; a.poner(-18.6, -4.6, -2.2); J.ali.pas.vamos(); } }
      if (q === 'suelta' && c.S.e === 1) { c.S.e = 0; c.pide(false); } if (q === 'firme' && c.S.e === 2) { c.habla('Vera', 'Si la suelto, se cae.', 2); c.pide(true); }
      if (q === 'arriba') { /* la que está en la manivela aguanta; tiene que pasar la otra */ m.firme = true; c.S.e = 1; const yo = manejo(c), la = otra(c); J.ali.manda((cu, dt) => { const x = -23.9 - cu.pos.x, z = -6.7 - cu.pos.z; if (Math.hypot(x, z) > .3) cu.ir(x, z, .55); cu.mirar(J.jug.pos, 5, dt, 1.3); });
        c.cine.correr({ dur: 6.4, vuelta: .7, cam: [{ t: 0, p: [-25.6, 1.35, -4.3], m: [-21.9, 1.05, -7.6], f: 44 }, { t: 6.4, p: [-25.2, 1.30, -4.7], m: [-21.9, 1.0, -7.7], f: 41 }], dice: [[.4, yo, 'No tiene traba. Si la suelto, se cae.', 2.4], [3.0, la, '¿Y si paso yo?', 1.4], [4.6, yo, 'Pasá vos, yo la aguanto. Abrime por adelante.', 2.8]], fin: () => { J.ali.libera(); J.ali.quieta = false; c.S.e = 2; c.S.te = 0; c.traba = false; c.pide(true); } }); }
    },
    paso(c, dt, j) {
      const p = j.pos, S = c.S, J = c.J, A = J.ali, a = A.usada ? A.cu.pos : null; S.e ??= 0;
      if (c.sub === 0) {
        if (c.M.z('patio') && p.y < 1.6 && p.x < -14.1 && (!a || a.y < 1.8 && a.x < -14.1)) c.fuera(1); c.guia = p.y > 2 ? this.guia : S.e < 2 ? this.guia1 : null;
        if (p.y < 1 && S.e === 0) { if (d2(p, -30.2, -7) < 3.4) c.dice('g0', 'Eira', 'Trabada por adentro.', 2); if (p.x < -18) c.charla('g1', [[.4, 'Eira', 'El portón del garaje. Todavía tiene la manivela.', 2.8]]); }
        // cambiaste: la que quedó en la manivela aguanta; ahora hay que pasar
        if (S.e === 2) { S.te += dt; if (S.te > 7) c.dice('g3', manejo(c), 'Dale. No aguanto toda la noche.', 2.4); if (S.te > 15 && !S.av) { S.av = true; J.ui.aviso(`Cambiá a ${otra(c)}: es el retrato que late`, 5200); } if (S.mani.quien && S.mani.quien !== j) { S.e = 2.5; c.traba = true; } }
        if (S.e === 2.5) { /* agachada sola al llegar: por ahí no hay otra manera */ if (Math.abs(p.x + 23.1) < 1.9 && p.z < -6.7 && p.z > -9.2) j.agachado = true; if (p.z < -9.05 && p.x < -20.4 && p.x > -25.9) this.golpe(c); }
      } else if (c.sub === 1) {
        if (j.per.id && !hostiles(c) && S.e < 4) { S.e = 4; c.charla('g8', [[1.2, manejo(c), 'Listo. La puerta de adelante.', 2.2]]); }
      } else { c.guia = this.guia2; if (S.junta && !S.d2) { S.d2 = true; const L = [[1.0, 'Vera', 'La puerta del fondo da a la calle.', 2.4]]; if (c.notas.includes('orden')) L.push([.8, 'Eira', 'Encontré una orden de los de la plaza. No pensaban devolvernos a Kyon.', 3.6], [.5, 'Vera', 'Mejor. Así no tengo que ser amable.', 2.6]); c.charla('g9', L); } if (c.traba && p.z < -22.4 && p.x < -32) { c.traba = false; c.pide(true); setTimeout(() => c.pide(false), 2600); } if (p.y < -2.3) c.punto(3); }
    },
    // pasó: se parte la manivela y el portón se viene abajo
    golpe(c) {
      const S = c.S, J = c.J, j = J.jug, yo = manejo(c), la = otra(c), m = S.mani; S.e = 3; c.traba = true; j.agachado = true; 
      c.cine.correr({ dur: 8.6, agachada: true, vuelta: .9, manejo: (E, t) => { if (t < 1.1) c.cine.ve(E, -22.9, -10.5, .5); else if (t > 1.8) c.cine.ve(E, -22.9, -10.05, .34); }, cam: [{ t: 0, c: true, p: [-24.9, .55, -12.9], m: [-22.6, .75, -8.6], f: 46 }, { t: 1.5, p: [-24.8, .62, -13.0], m: [-22.7, .85, -8.7], f: 44 }, { t: 2.0, c: true, p: [-21.75, 1.50, -8.6], m: [-22.95, 1.42, -10.3], f: 42 }, { t: 8.6, p: [-21.9, 1.50, -8.75], m: [-22.95, 1.44, -10.3], f: 38 }],
        paso: (t) => { if (t > .86 && t < 1.05 && !m.rota) S.porton.mueve(Math.max(0, 1 - ((t - .86) / .17) ** 2)); },
        ev: [[.55, (x) => { if (!x) J.son.sonar('tension', 1.1, .42, m.g.position, .3); }], [1.03, () => { const q = m.quien; m.firme = false; if (q) c.tarea(q.per.id, (cu, dt) => cu.mirar(j.pos, 6, dt, 1.2)); m.rompe(); m.k = 0; S.porton.mueve(0); J.son.sonar('sarten', 1.2, .40, S.porton.g.position, .3); J.son.sonar('caeB', 1.3, .5, S.porton.g.position, .3); J.fx.polvo(new T.Vector3(-23.1, .1, -8.4), 22, 1.5); J.cam.golpe(.8); c.M.atm.sun.shadow.needsUpdate = true; }], [1.3, () => { j.agachado = false; }], [8.0, () => { this.aEntrar(c); J.ruido(new T.Vector3(-23.1, .5, -9), 13); }]],
        dice: [[2.3, la, `¡${yo}! ¿Estás bien?`, 1.6], [3.9, yo, 'Sí. ¿Qué pasó?', 1.5], [5.4, la, 'Se partió la manivela. Abrime por adelante.', 2.6]],
        fin: () => { c.punto(2, 1); this.afuera(c); c.voz = new T.Vector3(-28, 1.7, -18); c.charla('g5', [[.8, 'Voz', '¿Escuchaste eso?', 1.6], [.9, yo, 'No estoy sola acá.', 2, true]]); } });
    },
    // la puerta de adelante: entra la otra y seguís con Vera
    abre(c) {
      const S = c.S, J = c.J, j = J.jug, A = J.ali; S.tranca.va = true; J.son.sonar('caeB', .6, 1.4, S.tranca.g.position, .2); const viva = hostiles(c), yo = manejo(c), la = otra(c); c.tareas = {};
      c.cine.correr({ dur: viva ? 5.2 : 6.6, vuelta: .8, manejo: (E, t) => { if (t < 1.4) c.cine.ve(E, -29.2, -9.9, .5); }, cam: [{ t: 0, c: true, p: [-32.0, 1.75, -12.6], m: [-30.1, 1.25, -8.7], f: 46 }, { t: 6.6, p: [-31.7, 1.70, -12.3], m: [-30.0, 1.30, -9.0], f: 42 }], ev: [[.7, () => S.entrada.abrir()], [1.2, (x) => { if (!A.usada) return; if (x) A.cu.poner(-30.3, -9.6, PI); A.manda((cu, dt) => { const X = -30.4 - cu.pos.x, Z = -9.7 - cu.pos.z; if (Math.hypot(X, Z) > .3) { cu.ir(X, Z, .62); cu.mirarA(Math.atan2(X, Z), 0, 8, dt); } else cu.mirar(j.pos, 6, dt, 1.3); }); }]],
        dice: viva ? [[1.9, la, '¿Estás entera?', 1.4], [3.4, yo, 'Hay gente adentro. No me vieron.', 1.8, true]] : [[1.9, la, '¿Estás entera?', 1.5], [3.6, yo, 'Yo sí.', 1.1], [4.9, la, 'Vamos.', 1.2]],
        fin: () => { A.libera(); if (J.jug.per.id !== 'vera') { A.cambiar(true); const v = J.jug; J.cam.ok = false; J.cam.yaw = J.cam.ty = v.yaw = PI; } c.traba = true; S.junta = 1; c.punto(2, 2); } });
    }
  },
  calle: {
    entra: [-34.3, -25.6, 2.2], equipo: con(18, 6), partes: [{}, { entra: [-12.4, -40.8, PI] }], guia: [[-34.3, -25.8], [-30.4, -29.0], [-28.6, -33.4], [-24.0, -33.6], [-20.0, -30.4], [-15.4, -32.6], [-12.6, -37.0], [-12.5, -40.6]],
    ve(c, M, p) { M.mostrar('capilla', p.z < -36 && p.x > -21 || p.y > 0); },
    tirar: [['botella', -26.6, -39.5, -3.08, true], ['piedra', -36.4, -28.8], ['botella', -31.0, -38.4, -3.08, true], ['piedra', -27.6, -27.0]],
    cosas: [{ tipo: 'venda', n: 1, x: -31.2, z: -43.3, y: -2.285, yaw: .5 }, { tipo: 'b_revolver', n: 6, x: -32.3, z: -43.25, y: -2.285, yaw: -.4 }, { tipo: 'b_pistola', n: 9, x: -42.6, z: -30.6 }, { tipo: 'b_pistola', n: 9, x: -5.4, z: -36.6 }],
    arma(c) {
      { const m = congelar(c.J, mirandoElCielo(.46), MUERTO), g = new T.Group(); m.position.set(-37.55, -3.08, -26.32); m.rotation.y = PI; g.add(m); g.add(florcitas([[-37.75, -3.07, -26.75, .34], [-37.30, -3.07, -26.62, .28], [-37.05, -3.08, -26.35, .36], [-38.05, -3.07, -26.5, .30], [-37.62, -2.58, -26.24, .17], [-37.46, -2.60, -26.30, .15], [-37.50, -2.22, -25.98, .16], [-37.62, -2.10, -25.94, .13], [-37.95, -2.62, -25.95, .22], [-36.95, -2.62, -25.9, .20]])); c.S.muerto = suelto(c, g); }
      // la casa de donde salimos, vista desde abajo cuando ya no está cargada
      { const M = c.M; c.S.casaAtras = { g: pieza(c.J.scene, fondoCasa), paso() { this.g.visible = !M.z('garaje'); }, tira() { this.g.userData.tira(); } }; c.S.casaAtras.paso(); }
      c.S.caja1 = new Fuerte(c, { id: 'caja_taller', x: -27.0, y: -3.2, z: -43.35, a: -.10, titulo: 'La caja del taller', clave: NUMERO.split('').reverse().join(''), da(k) { balas(k, 'pistola', 18); balas(k, 'revolver', 12); k.vendas += 1; k.J.son.tocar('cartucho'); k.J.ui.aviso('Balas de pistola +18 · Balas de revólver +12 · Vendas +1', 3600); }, al: (k) => k.charla('k1', [[.8, 'Vera', 'Gracias, Tito.', 1.8]]) });
      // el paredón del callejón: ni con ayuda
      const S = c.S; S.falla = new Impulso(c, { x: -12.5, z: -49.99, a: PI, alto: MURO, lado: 1, tipo: 'falla', texto: 'Que te haga pie', puede: () => c.i === 3 && !hostiles(c) && !S.cont.ya && !S.cont.on, al(q) { if (q === 'noalcanza') c.charla(null, [[.35, manejo(c), 'No llego… un poco más.', 1.5], [.1, otra(c), 'No hay más.', 1.2]]); if (q === 'falla') { S.fallo = true; c.charla('a2', [[.5, 'Eira', 'Ni con las dos.', 1.6], [.8, 'Vera', 'El contenedor. Si lo arrimamos, llegamos.', 2.8]]); } } });
      S.cont = new Empuje(c, { de: [-12.45, -41.9], a: [-12.45, -49.42], y: -3.2, hx: .62, hz: .53, h: 1.38, hace: contenedorB, texto: 'Empujar', puede: () => c.i === 3 && !hostiles(c), al(q) { if (q === 'agarra') c.dice('a3', 'Vera', 'A la cuenta de tres.', 1.6); if (q === 'mitad') c.charla('a4', [[.1, 'Eira', '¿Qué tiene adentro?', 1.6], [.4, 'Vera', 'No quiero saber.', 1.6]]); if (q === 'llega') { c.dice('a5', 'Vera', 'Ahí está. Arriba.', 1.8); c.punto(3, 1); } } });
    },
    al(c, desde, s) { if (s === 0) gente(c, EN_CALLE); else { c.S.cont.fija(); c.guia = null; } },
    paso(c, dt, j) {
      const p = j.pos, S = c.S; if (s0(c)) { c.charla('m0', [[.9, 'Eira', 'Hay gente más adelante. Bajá la voz.', 2.6, true]]); } if (d2(p, -37.5, -26.6) < 4.4) c.dice('m1', 'Eira', 'No lo mires mucho.', 2.4, true);
      if (!hostiles(c)) { if (p.x < -14.6 && c.sub === 0) c.charla('m2', [[1.4, 'Vera', 'Está cortado para los dos lados. Queda el callejón.', 3]]); if (p.z < -42.5 && p.x > -15) c.charla('m3', [[.3, manejo(c), 'No tiene salida.', 1.6], [.6, otra(c), 'Tiene. Está arriba.', 1.8]]); }
      c.guia = p.z < -40.5 ? null : this.guia; if (p.z < -50.4 && p.y > -2.4 && p.y < -1.1) c.punto(4); void S;
    }
  },
  capilla: {
    entra: [-12.4, -51.9, PI, .3], equipo: con(18, 6), espera: true, ritmo: 'medio', partes: [{}, { entra: [-22.6, -69.8, PI / 2, .5] }], guia: [[-12.4, -51.9], [-13.6, -54.4], [-20.4, -56.4], [-20.4, -58.6], [-20.4, -61.4]], bajan: [[-18.45, -61.75]], guia2: [[-20.4, -60.4], [-20.4, -57.2], [-24.6, -55.2], [-26.6, -54.4], [-29.4, -53.4], [-33.6, -50.4]],
    ve(c, M, p) { M.mostrar('mirador', p.x < -26 && p.z > -59 || p.y > .5); },
    cosas: [{ tipo: 'nota', hoja: 'anselmo', x: -23.42, z: -72.12, y: F + 1.27, yaw: .5 }, { tipo: 'nota', hoja: 'ramon', x: -13.3, z: -73.6, y: YC + .785, yaw: .2 }, { tipo: 'b_pistola', n: 9, x: -9.4, z: -72.4, y: YC + .80, yaw: .5 }, { tipo: 'venda', n: 1, x: -16.0, z: -67.6, y: F + .745, yaw: .8 }, { tipo: 'llave', x: -29.4, z: -68.6, y: F + .785, yaw: .7 }, { tipo: 'b_revolver', n: 6, x: -33.2, z: -73.4 }, { tipo: 'nota', hoja: 'clave', x: -26.1, z: -74.55, y: F + .925, yaw: .25 }],
    arma(c) {
      const S = c.S; S.verja = verja(c, -25.4, F, -69.8, 1.22, 2.12, 1.85);
      S.mani2 = new Manivela(c, { x: -25.12, y: CORO + 1.06, z: -60.6, a: -PI / 2, texto: 'Manivela', dale: 'Dale', vueltas: 5, mueve: (k) => S.verja.mueve(k), cae0: new T.Vector3(-25.2, F, -69.8), puede: () => c.i === 4 && c.J.jug.pos.y > CORO - .4, al: (q) => this.mani(c, q) });
      S.sube2 = new Impulso(c, { x: -18.45, z: -62.44, a: 0, y0: F + .2, alto: CORO, lado: 1, tipo: 'sola', texto: 'Que te haga pie', puede: () => c.i === 4 && !(c.tiene.has('llave') && c.tiene.has('caja_capilla')), al(q) { if (q === 'arriba') c.charla('i4', [[.5, manejo(c), 'Acá hay una manivela. La cadena va hasta la verja.', 3]]); } });
      S.reja = new Hoja(c, (o) => { for (const s of [0, 1]) o.en(s ? 2.4 : 0, 0, 0, 0, () => { const d = s ? -1 : 1; for (let i = 0; i <= 7; i++) o.cano('chapa', d * (.06 + i * .155), .08, 0, d * (.06 + i * .155), 2.15 + (i % 2) * .1, 0, .014, .010, { n: 4, t: [.30, .32, .32], tapas: false }); for (const y of [.12, 1.1, 2.0]) o.caja('chapa', d * .60, y, 0, 1.14, .05, .035, { t: [.32, .34, .34], ch: false, ab: true }); }); }, -27.2, YC, -55.6, -1.75, [-27.2, -54.4, .06, 1.25, YC, YC + 2.2, 'chapa'], -PI / 2);
      S.candado = { g: pieza(c.J.scene, (o) => { o.caja('chapa', 0, 1.0, .06, .09, .11, .05, { t: [.95, .74, .36], ch: false, ab: true }); for (let i = 0; i < 6; i++) o.caja('chapa', -.14 + i * .055, 1.13 - Math.sin(i * .62) * .05, .05, .06, .03, .03, { t: .6, rz: i * .5, ch: false, ab: true }); }), tira() { this.g.userData.tira(); } }; S.candado.g.position.set(-27.2, YC, -54.4); S.candado.g.rotation.y = PI / 2;
      c.C.mover({ x: -27.0, y: YC + 1.1, z: -54.4, r: 1.6, texto: 'Portón', puede: () => c.i === 4 && !S.reja.q && c.J.jug.pos.x > -27.2, usa: () => { if (!c.tiene.has('llave')) { c.J.son.sonar('sarten', .4, 1.4, S.candado.g.position, .1); c.habla(otra(c), c.dichos.has('i3') ? 'Con llave.' : 'Tiene candado. La llave tiene que estar en la capilla.', 2.8); c.dichos.add('i3'); return; } S.candado.g.visible = false; c.J.son.sonar('cerrojo', .9, .7, S.reja.g.position, .1); S.reja.abrir(true, true, .6); c.exigir('mirador'); c.guia = this.guia2; } });
      S.caja2 = new Fuerte(c, { id: 'caja_capilla', x: -26.1, y: F, z: -74.6, a: 0, titulo: 'La caja de la sacristía', clave: HIMNOS[2], t: [.40, .30, .24], da(k) { balas(k, 'pistola', 18); balas(k, 'revolver', 12); k.vendas += 2; k.J.son.tocar('cartucho'); k.J.ui.aviso('Balas de pistola +18 · Balas de revólver +12 · Vendas +2', 3600); } });
      { const m = santo(), g = new T.Group(); m.position.set(-20.4, F, -68.4); m.rotation.y = PI; g.add(m); const L = []; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .22 + (i % 7) * .085; L.push([-20.4 + Math.cos(a) * r, F, -68.4 + Math.sin(a) * r, .16 + (i * 7 % 5) * .045]); } for (const [x, y, z, h] of [[-20.42, F + .98, -68.42, .15], [-20.33, F + .93, -68.36, .12], [-20.52, F + .92, -68.38, .13], [-20.24, F + .42, -68.62, .16], [-20.58, F + .40, -68.60, .15], [-20.44, F + .66, -68.24, .14]]) L.push([x, y, z, h]); const f = florcitas(L); g.add(f); const q = suelto(c, g, true); c.S.santo = { ...q, tira() { q.tira(); f.geometry.dispose(); } }; }
      S.sube3 = new Impulso(c, { x: -35.69, z: -50.0, a: -PI / 2, alto: YC + 3.55, lado: 1, texto: 'Que te haga pie', puede: () => c.i === 4 || c.i === 5, al(q) { const O = otra(c); if (q === 'arriba') { c.exigir('mirador'); c.charla('s5', [[.4, O, 'La mano.', 1.4]]); } else if (q === 'espera') c.habla(O, 'Cuando quieras.', 1.8); else if (q === 'juntas') c.punto(5); } });
    },
    al(c, desde, s) { c.S.e = 0; if (s >= 1) { c.guia = this.guia2; } if (desde) c.S.solas = 1; },
    mani(c, q) {
      const S = c.S; if (q === 'arriba') { S.te = 0; if (!S.vio) { S.vio = true; const yo = manejo(c); c.cine.correr({ dur: 3.6, vuelta: .6, sinVuelta: false, cam: [{ t: 0, c: true, p: [-21.6, F + 1.5, -66.4], m: [-25.4, F + 1.3, -69.8], f: 46 }, { t: 3.6, p: [-21.9, F + 1.5, -66.8], m: [-25.4, F + 1.4, -69.8], f: 43 }], dice: [[.5, otra(c), '¡Subió!', 1.2], [1.8, yo, 'La tengo. Andá.', 1.8]], fin: () => c.pide(true) }); } else c.pide(true); }
      if (q === 'suelta') c.pide(false); if (q === 'firme') { c.habla(manejo(c), 'Si la suelto, queda encerrada.', 2.2); }
    },
    paso(c, dt, j) {
      const p = j.pos, S = c.S, A = c.J.ali, a = A.usada ? A.cu.pos : null, ad = p.x > -25.2 && p.x < -15.6 && p.z < -58.9 && p.z > -75; if (c.M.z('calle') && c.S.solas == null) { S.ts = (S.ts || 0) + dt; if (!a || a.z < -50.7 && a.y < -.8 || S.ts > 14) { c.fuera(3); S.solas = 1; } }
      if (c.t > 1.5 || c.sub === 0) c.charla('i0', [[1.6, 'Eira', 'La capilla. Acá venía medio pueblo.', 2.6], [.6, 'Vera', '¿Y dónde está medio pueblo?', 2.4]]); if (d2(p, -26.8, -54.4) < 3 && !c.tiene.has('llave') && !c.dichos.has('i3')) c.dice('i3', otra(c), 'Tiene candado. La llave tiene que estar en la capilla.', 3);
      if (ad && p.y < 0) { if (p.z < -61.5 && !c.dichos.has('i1')) c.charla('i1', [[.1, 'Eira', 'Vera… hay uno.', 1.8, true], [.9, 'Vera', 'Está seco. Hace mucho.', 2.2, true], [.6, 'Eira', 'Igual no hables fuerte.', 2.2, true]]); else if (d2(p, -24.6, -69.8) < 2.8 && c.dichos.has('i1') && !c.ch) c.charla('i2', [[.2, manejo(c), 'Una llave, ahí, en la mesa.', 2.2], [.6, otra(c), 'La verja no se abre: se levanta. Mirá la cadena.', 3.2]]); if ((S.tv = (S.tv || 0) + dt) > 55 && !c.tiene.has('llave') && !S.sube2.e && !S.mani2.k && !c.dichos.has('i4')) c.dice('i5', otra(c), 'La cadena va para arriba, al coro. Yo te hago pie.', 3.2); }
      // la que aguanta la verja la sostiene hasta que no haga falta: la otra salió con la llave y la caja ya está abierta, o se va de la capilla
      { const m = S.mani2, en = (q) => q.x < -25.2 && q.z < -66; m.firme = !!(m.lleno && m.quien === j && a && en(a)); if (m.quien && m.quien !== j && c.tiene.has('llave') && p.x > -25.0 && !S.sale) { if (c.tiene.has('caja_capilla') || p.z > -58.2) { S.sale = true; const va = () => { S.sale = false; if (m.quien && m.quien !== c.J.jug) { const id = m.quien.per.id; m.suelta(); c.tarea(id, null); } }; if (!c.charla('i6', [[.3, manejo(c), 'La tengo. Soltala nomás.', 2.2]], va)) va(); } else if (p.z < -66.5) c.charla('i9', [[.3, otra(c), '¿La suelto?', 1.3], [.3, manejo(c), 'Aguantá un poco más.', 1.8]]); }
        if (c.sub === 0 && c.tiene.has('llave') && m.k < .01 && !m.quien && a && a.y < F + .6 && p.y < F + .6 && !en(a) && !en(p)) c.punto(4, 1); }
      if (S.mani2.lleno && S.mani2.quien === j) { S.te = (S.te || 0) + dt; if (S.te > 9) c.dice('i7', manejo(c), 'Pasá vos, que yo no la suelto.', 2.2); }
      c.guia = c.tiene.has('llave') ? this.guia2 : ad ? null : this.guia;
    }
  },
  mirador: {
    entra: [-37.0, -50.0, -PI / 2, .6], partes: [{ con: 'capilla' }], equipo: con(18, 6), espera: true, guia: [[-37.0, -50.0], [-39.4, -48.6], [-41.4, -46.4], [-43.2, -44.4]], guia2: [[-45.2, -44.4], [-47.4, -46.0], [-47.9, -47.0], [-47.9, -49.9], [-55.6, -50.1]],
    ve(c, M, p) { M.mostrar('capilla', p.x > -43.5); M.mostrar('campamento', p.x < -43 || p.y > 3.4); },
    tirar: [['botella', -53.9, -55.3, 1.2, true], ['botella', -54.75, -54.5, 1.2, true], ['piedra', -51.0, -55.0]],
    cosas: [{ tipo: 'venda', n: 1, x: -54.3, z: -54.9, y: 1.835, yaw: .2 }, { tipo: 'b_revolver', n: 6, x: -46.1, z: -53.5, y: 1.475, yaw: .7 }, { tipo: 'nota', hoja: 'guardia', x: -53.2, z: -54.6, y: 1.67, yaw: .4 }, { tipo: 'b_pistola', n: 9, x: -37.4, z: -42.0, y: 2.05, yaw: .4 }],
    arma(c) {
      const H = c.S.porton = new Hoja(c, (o) => { for (let i = 0; i <= 6; i++) o.cano('chapa', .06 + i * .22, .08, 0, .06 + i * .22, 2.2, 0, .013, .011, { n: 4, t: [.40, .42, .40], tapas: false }); for (const y of [.12, 1.1, 2.1]) o.caja('chapa', .75, y, 0, 1.44, .05, .035, { t: [.42, .44, .42], ch: false, ab: true }); o.caja('acanalada', .75, .2, -.02, 1.36, .85, .015, { t: [.7, .72, .66], ch: false }); }, -56.94, 1.2, -51.4, 1.7, [-56.2, -51.4, .74, .06, 1.2, 3.4, 'chapa']);
      c.C.mover({ x: -56.2, y: 2.2, z: -51.3, r: 1.5, texto: 'Empujar', puede: () => !H.q && c.i === 5, usa() { c.exigir('campamento'); H.abrir(); c.J.enem.borrar(); gente(c, EN_PLAZA, HOMBRE); c.S.vista = true; c.guia = [[-56.2, -50.4], [-56.2, -53.2], [-52.0, -53.6], [-49.4, -54.6]]; } });
    },
    paso(c, dt, j) { const p = j.pos; if (!c.S.vista) c.guia = p.x > -44.1 ? this.guia : this.guia2; if (c.sub === 0) c.charla('v0', [[1.6, 'Vera', 'La plaza queda del otro lado de estos techos.', 2.8]]); if (p.z < -52.6 && c.S.vista) { c.charla('v1', [[.4, 'Eira', 'Ahí están. Son seis.', 2.4, true], [.8, 'Vera', 'Uno tiene que quedar vivo. Alguno sabe dónde está Kyon.', 3.4, true], [.6, 'Eira', '¿De frente, o sin que nos vean?', 2.6, true]]); } /* recién ahora no se vuelve: hasta acá, de este lado todavía se ve la capilla */ if (p.y < -.6) { c.fuera(4); c.punto(6); } }
  },
  campamento: {
    entra: [-49.6, -58.0, PI, 3.2], equipo: con(27, 12), guia: null,
    tirar: [['botella', -46.6, -60.2, -4, true], ['piedra', -58.6, -63.8], ['botella', -61.8, -68.9, -4, true], ['piedra', -49.0, -72.4], ['botella', -43.0, -73.2, -4, true]],
    cosas: [{ tipo: 'venda', n: 1, x: -54.9, z: -84.4, y: -3.155, yaw: .4 }, { tipo: 'b_pistola', n: 9, x: -53.7, z: -84.8, y: -3.155, yaw: -.3 }, { tipo: 'b_revolver', n: 6, x: -65.9, z: -66.0, y: -3.52, yaw: .3 }],
    al(c, desde) { if (desde) gente(c, EN_PLAZA, HOMBRE); c.S.vista = true; c.J.enem.esc.siempre = true; },
    paso(c, dt, j) {
      const L = c.J.enem.L.filter((e) => e.humano && e.on), viv = L.filter((e) => e.est !== 'rendido'), r = L.find((e) => e.est === 'rendido'); if (viv.length || !c.S.vista || c.S.fin2) { c.S.tf = 0; return; }
      c.S.tf = (c.S.tf || 0) + dt; if (!r) { if (c.S.tf > 4) c.terminar('Fin de la escena 1'); return; } c.dice('f1', otra(c), 'Ese se rindió. Que hable.', 2.2); const d = d2(r.pos, j.pos.x, j.pos.z);
      if (c.S.tf > 2.4 && (d < 4.5 || c.S.tf > 14) && !j.ocupado && j.suelo && !(c.J.ali.usada && c.J.ali.est === 'caida')) { c.S.fin2 = true; final(c, r); }
    }
  }
};
const s0 = (c) => c.sub === 0 && c.t > .4;
// las paradas de la medición: nombre, x, z, lo que hay que hacer antes de ir (planta(x, z, mirando, alto) te pone ahí) y si se queda donde
// lo pusieron (arriba de un techo no hay caminos)
const sigue = (c, i) => { if (c.i < i) c.punto(i); };
export const PASEO_CAP = [
  ['La pieza', -3.4, 6.7, (c) => { c.S.c = null; c.cine.corta(); if (c.J.jug.suj) c.J.jug.soltar(); c.negra(false, .3); }], ['La cocina', 2.3, 2.3],
  ['La salida al patio', -1.6, -2.0, (c, planta) => { planta(-1.6, -1.8, PI); if (!c.J.ali.usada) c.J.ali.traer('eira'); c.S.puerta.ya(false); sigue(c, 1); }], ['El jardín', 2.8, -6.8], ['Los fondos', 1.0, -13.9, (c, planta) => planta(5.2, -13.4, -1.6)],
  ['La terraza', -15.6, -13.2, (c, planta) => { c.exigir('garaje'); planta(-15.6, -13.2, -PI / 2, TZ + .3); sigue(c, 2); }, true], ['El frente de la casa del garaje', -20.4, -5.4, (c, planta) => planta(-17.6, -6.2, -1.2)], ['El garaje', -23.2, -11.6, (c, planta) => planta(-23.1, -10.2, PI)], ['La casa, por adentro', -29.8, -18.8], ['La entrada', -30.2, -12.4],
  ['El porche', -34.3, -26.6, (c, planta) => { c.exigir('calle'); planta(-34.3, -25.6, PI); sigue(c, 3); }], ['La calle', -28.4, -33.4], ['Los colectivos', -40.4, -32.8], ['La esquina', -12.6, -34.6], ['El callejón', -12.5, -45.6],
  ['La capilla, de afuera', -14.6, -54.8, (c, planta) => { c.exigir('capilla'); planta(-12.4, -52.6, PI); sigue(c, 4); }], ['La nave', -20.4, -62.4], ['El coro', -22.0, -60.7, (c, planta) => planta(-22.0, -60.7, PI, 4), true], ['La sacristía', -26.8, -70.4, (c, planta) => planta(-26.4, -70.0, -1.57)], ['El paredón del oeste', -31.4, -53.4, (c, planta) => planta(-29.4, -53.6, -1.5)],
  ['El techo', -38.8, -48.8, (c, planta) => { c.exigir('mirador'); planta(-38.8, -48.8, -1.2, .8); sigue(c, 5); }, true], ['El cartel', -47.6, -46.2, (c, planta) => planta(-47.6, -46.2, PI, .8), true], ['La vista de la plaza', -51.0, -54.2, (c, planta) => { const k = c.C.K.find((q) => q.texto === 'Empujar' && q.zona === 5); if (k) k.usa(k); planta(-51.0, -54.2, 2.6, .8); }, true],
  ['Al pie del techo', -50.6, -62.2, (c, planta) => { planta(-50.6, -62.2, PI); sigue(c, 6); }], ['La fuente', -54.0, -69.4], ['Las carpas del oeste', -62.6, -73.6], ['El puesto', -56.6, -82.4], ['Las carpas del este', -45.0, -73.6]
];
