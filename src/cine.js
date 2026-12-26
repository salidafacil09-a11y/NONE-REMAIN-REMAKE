// Escenas cortas con las mismas personas y el mismo lugar del juego: la cámara la lleva una lista de planos, los cuerpos siguen siendo los de
// siempre y nadie toca los controles. Tocando la pantalla aparece "Saltar"
//   correr({ dur, cam, dice, ev, manejo, paso, fin })
//   cam     [{ t, p: [x, y, z], m: [x, y, z] a dónde mira, f lente, c: corta (si no, va de la anterior a esta), d: [x, y, z] se desliza (m/s), tb: temblor }]
//           p y m también pueden ser una función del tiempo que devuelve [x, y, z]
//   armas   true: de las armas se ocupa la escena. Si no, las dos las guardan al empezar (de golpe si arranca con un corte)
//   gestos  [[segundo, quien, ánimo]] la cara que pone (caras.js); null: la que le salga
//   actores { nombre: cuerpo } los que no son ni Vera ni Eira
//   dice    [[segundo, quien, texto, cuánto queda, susurra]] · ev [[segundo, f(salteada)]] · manejo(E, t) lo que hace la que manejás
import * as T from 'three';
import { U } from './viento.js';
import { lerp, noise2, smooth } from './util.js';
import { guardar } from './enfundar.js';
const V = () => new T.Vector3(), _p = V(), _m = V(), _q = V(), _n = V(), CL = document.body.classList, nada = { mx: 0, my: 0, cx: 0, cy: 0 };
const BOT = ['correr', 'apuntar', 'atacar', 'atacarM', 'esquivar', 'saltar', 'agachar', 'recargar', 'x2', 'escuchar', 'usar', 'fijar', 'cambiar', 'sig', 'ant'];
export class Cine {
  constructor(c) { this.c = c; this.on = false; this.q = null; this.t = 0; this.b = document.getElementById('saltear'); this.b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.saltar(); }); /* en el teléfono los botones están escondidos: vale tocar en cualquier lado */ addEventListener('pointerdown', () => { if (this.on && this.t > .6 && !(this.q && this.q.fijo) && c.J.estado === 'juego') this.asoma(); }, true); this.tB = 0; this.cu = 0; }
  correr(o) {
    if (this.on) this.saltar(); const c = this.c, J = c.J; this.on = true; this.q = { ev: [], dice: [], cam: [], gestos: [], actores: {}, ...o }; this.t = 0; this.iE = this.iD = this.iG = 0; this.q.ev.sort((a, b) => a[0] - b[0]); J.ent.soltarTodo(); if (J.jug.apunta) J.jug.soltarMira(); J.fij.suelta(); if (J.jug.agachado && !o.agachada) J.jug.agachado = false; if (!o.armas) for (const q of [J.jug, J.ali.usada && J.ali.cu]) if (q) guardar(q, !!(this.q.cam[0] && this.q.cam[0].c)); c.manejo = (E) => this.entrada(E); CL.toggle('cine', !o.sinBarras); this.tB = 0; this.b.classList.remove('on'); this.vis = false; const k = J.camera; this.p0 = k.position.clone(); this.d0 = V().set(0, 0, -1).applyQuaternion(k.quaternion).multiplyScalar(4).add(k.position); this.f0 = k.fov;
  }
  entrada(E) { const q = this.q; /* cualquier toque muestra el botón de saltar; con teclado o mando, el segundo salta */ if (this.t > .6 && !(q && q.fijo) && ['atacar', 'usar', 'saltar', 'esquivar', 'pausa'].some((k) => E[k])) { if (this.tB > 0 && this.c.J.ent.usa !== 'tactil') { E.pausa = false; this.saltar(); return { ...E, ...nada }; } this.asoma(); } const r = { ...E, ...nada, ran: null, pausa: false }; for (const k of BOT) r[k] = false; if (q && q.manejo) q.manejo(r, this.t); return r; }
  asoma() { this.tB = 2.6; this.b.classList.add('on'); }
  // que camine hacia (x, z): se llama desde manejo
  ve(E, x, z, m = .6, llega = .12) { const J = this.c.J, j = J.jug, f = J.cam.yaw, dx = x - j.pos.x, dz = z - j.pos.z, d = Math.hypot(dx, dz); if (d < llega) return true; const a = Math.min(m, .36 + d * .5), X = dx / d, Z = dz / d, s = Math.sin(f), k = Math.cos(f); E.my = -(X * s + Z * k) * a; E.mx = (-X * k + Z * s) * a; return false; }
  paso(dt) {
    if (!this.on) return; const q = this.q, c = this.c; this.t += dt; const t = this.t; if (this.tB > 0 && (this.tB -= dt) <= 0) this.b.classList.remove('on');
    while (this.iE < q.ev.length && q.ev[this.iE][0] <= t) { q.ev[this.iE++][1](false); if (!this.on || this.q !== q) return; } while (this.iD < q.dice.length && q.dice[this.iD][0] <= t) { const d = q.dice[this.iD++]; c.habla(d[1], d[2], d[3] ?? 2.4, d[4], null, q.actores[d[1]]); } while (this.iG < q.gestos.length && q.gestos[this.iG][0] <= t) { const g = q.gestos[this.iG++], w = q.actores[g[1]] || c.quien(g[1].toLowerCase()); if (w) w.per.cara.fijo = g[2]; }
    if (q.paso) q.paso(t, dt); if (t >= q.dur) { this.fin(); return; } this.camara(dt);
  }
  camara(dt) {
    const q = this.q, L = q.cam, J = this.c.J, k = J.camera, t = this.t; if (!L.length) return; let i = 0; while (i < L.length - 1 && L[i + 1].t <= t) i++; const a = L[i], b = L[i + 1], va = (o, v, x) => { const l = typeof x === 'function' ? x(t) : x; return v.set(l[0], l[1], l[2]); }, de = (o, v) => { if (o.d) v.addScaledVector(_n.set(o.d[0], o.d[1], o.d[2]), t - o.t); return v; };
    de(a, va(a, _p, a.p)); va(a, _m, a.m); let f = a.f || 42; if (i === 0 && !a.c && t < a.t + .9) { const u = smooth(0, .9, t - a.t); _p.lerpVectors(this.p0, _p, u); _m.lerpVectors(this.d0, _m, u); f = lerp(this.f0, f, u); } if (b && !b.c) { const u = smooth(0, 1, (t - a.t) / (b.t - a.t)); _p.lerp(va(b, _q, b.p), u); _m.lerp(va(b, _q, b.m), u); f = lerp(f, b.f || 42, u); }
    /* siempre respira un poco: la lleva alguien */ this.cu += dt; const n = this.cu, tb = (a.tb ?? 1) * .012; _p.x += noise2(n * .5, 3) * tb; _p.y += noise2(n * .6, 7) * tb; _m.x += noise2(n * .4, 11) * tb * 2.2; _m.y += noise2(n * .55, 17) * tb * 2.2; const g = J.cam; if (g.tr > 0) { const s = g.tr * g.tr * .05; _m.x += Math.sin(n * 71) * s; _m.y += Math.sin(n * 83) * s; }
    k.position.copy(_p); k.up.set(0, 1, 0); k.lookAt(_m); k.fov = f; k.updateProjectionMatrix(); k.updateMatrixWorld(); g.pos.copy(_p); g.dir.set(0, 0, -1).applyQuaternion(k.quaternion); U.uCorte.value = 0;
  }
  saltar() { const q = this.q; if (!this.on || q.fijo && this.t < q.dur) return; while (this.on && this.q === q && this.iE < q.ev.length) q.ev[this.iE++][1](true); if (this.on && this.q === q) { this.t = q.dur; this.fin(); } const e = document.getElementById('frase'); if (e) e.classList.remove('on'); this.c.J.ui.tFr = 0; }
  fin() { const q = this.q, c = this.c, J = c.J; this.on = false; this.q = null; J.gestos.suelta(); c.manejo = null; CL.remove('cine'); this.b.classList.remove('on'); this.tB = 0; J.ent.soltarTodo(); if (!q.sinVuelta) { const k = J.camera; J.cam.ok = false; J.cam.vu = { t: 0, p: k.position.clone(), q: k.quaternion.clone(), f: k.fov, d: q.vuelta ?? .8 }; } if (q.fin) q.fin(); }
  // sin terminarla: se murió, salió al menú
  corta() { if (!this.on) return; this.on = false; this.q = null; this.c.J.gestos.suelta(); this.c.manejo = null; CL.remove('cine'); this.b.classList.remove('on'); }
}
