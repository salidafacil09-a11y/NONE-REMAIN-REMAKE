// La música de cuando te buscan y te pelean personas. No tiene nada de sagrado, al revés que las otras: un latido, madera, hierro y una
// cuerda grave que insiste con dos notas. Dos capas: el acecho (te buscan o sospechan) y la pelea, que se le suma arriba
import { bucle, SR } from './divino.js';
const N = 60 / 104, COMP = 4 * N, V = 8, W = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const BAJO = [38, 38, 41, 38, 38, 38, 36, 39];
export async function acechar() {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return null; const L = COMP * V; let ult = null;
  const capa = async (n) => {
    const c = ult = new O(2, Math.ceil((L + 1.6) * SR), SR), out = c.createGain(); out.gain.value = .7; out.connect(c.destination); const nb = c.createBuffer(1, SR, SR), nd = nb.getChannelData(0); for (let i = 0; i < SR; i++) nd[i] = Math.random() * 2 - 1;
    const pan = (p) => { const q = c.createStereoPanner(); q.pan.value = p; q.connect(out); return q; }, C = pan(0);
    const bombo = (t, g, f = 52, d = .5) => { const o = c.createOscillator(), G = c.createGain(); o.frequency.setValueAtTime(f * 3.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(G); G.connect(C); o.start(t); o.stop(t + d + .05); ruido(t, g * .35, 320, .8, .05, 0); };
    const ruido = (t, g, f, q, d, p, ty = 'bandpass') => { const s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); s.buffer = nb; F.type = ty; F.frequency.value = f; F.Q.value = q; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(F); F.connect(G); G.connect(p ? pan(p) : C); s.start(t, Math.random() * .5); s.stop(t + d + .02); };
    const hierro = (t, g, f, d, p) => { const P = pan(p); for (const [k, v] of [[1, 1], [2.76, .6], [5.4, .35], [1.51, .4]]) { const o = c.createOscillator(), G = c.createGain(); o.type = 'square'; o.frequency.value = f * k; G.gain.setValueAtTime(g * v * .25, t); G.gain.exponentialRampToValueAtTime(.0005, t + d / k ** .5); o.connect(G); G.connect(P); o.start(t); o.stop(t + d + .02); } };
    const cuerda = (m, t, d, g, corte, p, q = 5) => { const F = c.createBiquadFilter(), G = c.createGain(); F.type = 'lowpass'; F.Q.value = q; F.frequency.setValueAtTime(corte, t); F.frequency.exponentialRampToValueAtTime(Math.max(120, corte * .3), t + d); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + .012); G.gain.setValueAtTime(g, t + d * .5); G.gain.linearRampToValueAtTime(0, t + d); for (const de of [-9, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = de; o.connect(F); o.start(t); o.stop(t + d + .02); } F.connect(G); G.connect(p ? pan(p) : C); };
    for (let i = 0; i < V; i++) {
      const t = i * COMP, b = BAJO[i]; if (!n) {
        // acecho: el latido, un aire grave que sube y baja y un tic de madera que nunca cae donde uno espera
        for (const [x, g] of [[0, .55], [.34, .36], [2, .50], [2.34, .32]]) bombo(t + x * N, g, 46, .32); const D = c.createOscillator(), D2 = c.createOscillator(), G = c.createGain(), F = c.createBiquadFilter(); D.type = D2.type = 'sawtooth'; D.frequency.value = hz(b); D2.frequency.value = hz(b + (i % 4 === 3 ? 6 : 7)) * 1.004; F.type = 'lowpass'; F.frequency.setValueAtTime(170, t); F.frequency.linearRampToValueAtTime(420, t + COMP * .6); F.frequency.linearRampToValueAtTime(170, t + COMP); G.gain.setValueAtTime(.0, t); G.gain.linearRampToValueAtTime(.12, t + .4); G.gain.setValueAtTime(.12, t + COMP - .2); G.gain.linearRampToValueAtTime(0, t + COMP + .4); for (const o of [D, D2]) { o.connect(F); o.start(t); o.stop(t + COMP + .5); } F.connect(G); G.connect(C);
        for (const x of [[1.5, 3.25], [.75, 2.75, 3.5], [1.5, 2.5], [1.25, 3]][i % 4]) ruido(t + x * N, .20, 1900 + 500 * (i % 3), 9, .05, i % 2 ? .5 : -.5); if (i % 4 === 3) { cuerda(74, t + 2 * N, N * 2, .022, 2600, -.4, 1); cuerda(75, t + 2 * N, N * 2, .022, 2600, .4, 1); }
      } else {
        // pelea: tambores a contratiempo, hierro en el dos y el cuatro, y la cuerda insistiendo
        for (const [x, g] of [[0, .85], [.75, .55], [1.5, .70], [2.5, .80], [3.25, .5], [3.5, .6]]) bombo(t + x * N, g, 58, .42); for (const x of [1, 3]) { ruido(t + x * N, .42, 1500, .7, .16, 0); hierro(t + x * N, .11, i % 2 ? 330 : 311, .28, x === 1 ? -.3 : .3); } for (let k = 0; k < 16; k++) ruido(t + k * N / 4, k % 4 === 2 ? .12 : .055, 7600, 1.2, .035, k % 2 ? .35 : -.35, 'highpass');
        for (let k = 0; k < 8; k++) { const m = b + [0, 0, 12, 0, 1, 0, 12, 10][k] - (k === 4 && i % 2 ? 1 : 0); cuerda(m, t + k * N / 2, N * .46, .17, 900 + 700 * (k % 4 === 2 ? 1 : 0), 0, 6); } if (i % 4 === 3) for (let k = 0; k < 6; k++) bombo(t + (2.5 + k * .25) * N, .30 + .08 * k, 88 - k * 3, .22); if (i % 2) { cuerda(62, t, COMP * .98, .030, 1500, -.5, 1); cuerda(i % 4 === 3 ? 68 : 65, t, COMP * .98, .030, 1500, .5, 1); }
      }
    }
    return bucle(c, await c.startRendering(), L);
  };
  void W; void ult; return [await capa(0), await capa(1)];
}
