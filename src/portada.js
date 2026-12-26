// La pantalla de inicio y los fondos del menú. Son pinturas, no el mapa: mientras se ven, el juego en 3D no se dibuja (el teléfono descansa)
//   inicio     la noche, con el título en el cielo. Si no se toca nada, las figuras del campo se van borrando de a una hasta que no queda
//              ninguna. Al tocar, el rayo se abre hasta dejar todo blanco y de ahí sale el menú
//   menú       un fondo por escena de la historia: se ve el del lugar donde quedó la partida. Para sumar uno: la imagen en arte/ y su
//              renglón en FONDOS (dónde cae el rayo, dónde empieza el pasto, por dónde pasa la niebla). La pintura va SIN el rayo y el rayo en un
//              recorte aparte: recién aparece cuando ya se lo vio en la historia (J.op.luz)
// Todo se mueve en la placa a partir del reloj T; de este lado casi no se hace nada
import * as T from 'three';
import noche from '../arte/inicio_fondo.webp'; import gente from '../arte/inicio_gente.webp'; import baston from '../arte/inicio_baston.webp'; import menu1 from '../arte/menu_1.webp'; import menu1R from '../arte/menu_1_rayo.webp';
import { clamp, damp, smooth } from './util.js';
// rayo: x, dónde nace, dónde se pierde, ancho (de 0 a 1 en la imagen) · pasto: desde qué altura se mueve · niebla: altura, alto y cuánta
// quieto: hasta qué x no se mueve el cielo (hay un árbol o una torre)
const NOCHE = { im: noche, w: 1918, h: 820, rayo: [.5038, .553, .20, .0042], pasto: .80, niebla: [.735, .075, .20], cNie: 0x8fa3cc, cLuz: 0xd3dcff, luz: 1, quieto: .20 };
export const FONDOS = { 'cap1.1': { im: menu1, con: menu1R, caja: [956 / 1914, 144 / 822, 1128 / 1914, 480 / 822], w: 1914, h: 822, rayo: [.5434, .545, .28, .0036], pasto: .815, niebla: [.755, .085, .15], cNie: 0xd99a86, cLuz: 0xffe9cf, luz: .55, quieto: .34 } };
// de qué lugar de la historia es la partida guardada. Si todavía no tiene pintura, vale la última que sí
export const fondoDe = () => 'cap1.1';
const GENTE = [.5038 - .2275, .2560, .3743, .4677, .5334, .6225, .7956], ANCHO = [.0105, .0070, .0075, .0085, .0070, .0100, .0088], TIRA = [592 / 820, 664 / 820], PALO = [1332 / 1918, 104 / 820, 400 / 1918, 640 / 820];
const VS = 'varying vec2 q;void main(){q=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position.xy,0.,1.);}';
const RUIDO = 'float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+vec2(1.,1.)),f.x),f.y);}';
const mat = (fs, u, vs = VS) => { const m = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'portada' + fs.length + vs.length; return m; };
const malla = (g, m, n) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = n; return o; };
async function textura(src) { const im = new Image(); im.src = src; await im.decode(); const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }
// el cuadro de la imagen que entra en la pantalla: llena todo, y si sobra ancho se corre para que el rayo quede casi en el centro
export function encuadre(F, A, zoom = 1) { const I = F.w / F.h, w = Math.min(1, A / I) / zoom, h = Math.min(1, I / A) / zoom; return [clamp(F.rayo[0] - .505 * w, 0, 1 - w), (1 - h) * .5, w, h]; }
export class Portada {
  constructor(J) {
    this.J = J; this.on = false; this.est = 'menu'; this.sc = new T.Scene(); this.cam = new T.Camera(); this.t = this.te = 0; this.bl = 0; this.neg = 1; this.osc = 0; const pl = new T.PlaneGeometry(2, 2), u = this.u = { T: { value: 0 }, E: { value: new T.Vector4() }, P: { value: 0 }, B: { value: 0 } };
    this.fo = { ...u, t: { value: null }, g: { value: null }, R: { value: new T.Vector4() }, Z: { value: new T.Vector4() }, K: { value: new Float32Array(7).fill(1) }, C: { value: new T.Color() }, L: { value: new T.Color() }, N: { value: 1 }, D: { value: 0 }, G: { value: 0 }, Q: { value: 0 }, S: { value: 1 }, J: { value: new T.Vector4() }, V: { value: 0 } };
    this.sc.add(this.mF = malla(pl, mat(`uniform sampler2D t,g;uniform vec4 E,R,Z,J;uniform vec3 C,L;uniform float T,P,K[7],N,D,G,Q,S,V;varying vec2 q;${RUIDO}
      const float X[7]=float[7](${GENTE.map((x) => x.toFixed(4)).join()}),A[7]=float[7](${ANCHO.map((x) => x.toFixed(4)).join()});
      void main(){vec2 u=E.xy+q*E.zw;float y=u.y,b=smoothstep(R.w>0.?Z.w:1.,1.,y),dx=u.x-R.x;
        /* el pasto y las nubes, apenas */ vec2 d=vec2((sin(u.x*34.+T*1.15+y*9.)+.55*sin(u.x*87.-T*1.7+y*21.))*.00125*b*b,0.);
        float c=(1.-smoothstep(.10,.42,y))*smoothstep(Q,Q+.12,u.x)*smoothstep(.0,.07,abs(dx));d+=c*.0016*vec2(sin(y*13.+T*.17+u.x*5.),cos(u.x*9.-T*.13));
        vec3 k=texture2D(t,u+d).rgb;
        /* las figuras: cada una se borra por su cuenta */ if(G>.5&&y>${TIRA[0].toFixed(5)}&&y<${TIRA[1].toFixed(5)}){float w=0.;for(int i=0;i<7;i++)w=max(w,K[i]*(1.-smoothstep(A[i],A[i]+.0016,abs(u.x-X[i]))));if(w>0.)k=mix(k,texture2D(g,vec2(u.x,(y-${TIRA[0].toFixed(5)})/${(TIRA[1] - TIRA[0]).toFixed(5)})).rgb,w);}
        /* el rayo de la pintura, si ya salió */ if(G<-.5&&V>0.){vec2 w=(u-J.xy)/(J.zw-J.xy),o=min(w,1.-w);if(o.x>0.&&o.y>0.)k=mix(k,texture2D(g,w).rgb,V*smoothstep(0.,.10,o.x)*smoothstep(0.,.05,o.y));}
        /* el rayo late */ float a=smoothstep(R.z-.06,R.z+.05,y)*(1.-smoothstep(R.y-.02,R.y+.03,y)),e=dx/R.w,o=length(vec2(dx*2.334,y-R.y+.012));
        k+=L*S*V*(a*(exp(-e*e*.35)*(.10+.16*P)+exp(-abs(dx)*34.)*(.035+.055*P))+exp(-o*o*90.)*(.03+.10*P)+exp(-length(vec2(dx*1.5,(y-R.z)*2.2))*9.)*(.02+.07*P));
        /* la niebla camina */ float m=smoothstep(Z.x-Z.y,Z.x,y)*(1.-smoothstep(Z.x+Z.y*.5,Z.x+Z.y*1.6,y));if(m>0.){float n=ru(vec2(u.x*7.-T*.055,y*17.+T*.02))*.65+ru(vec2(u.x*17.+T*.075,y*36.))*.35;k+=C*(n-.42)*Z.z*m*1.6;}
        k*=1.-.34*dot(q-.5,q-.5);k=mix(k,k*vec3(.30,.27,.32),D)*N;gl_FragColor=vec4(k+(ha(gl_FragCoord.xy+T)-.5)/200.,1.);}`, this.fo), 0));
    // el título: una sola imagen con las letras, que aparecen desde el rayo hacia afuera
    this.ti = { ...u, t: { value: null }, V: { value: new T.Vector4(0, 0, 1, 1) }, A: { value: 0 }, X: { value: .5 } };
    this.sc.add(this.mT = malla(pl, mat('uniform sampler2D t;uniform vec4 V;uniform float A,X,P,T;varying vec2 q;void main(){vec2 u=(q-V.xy)/V.zw;if(u.y<0.||u.y>1.)discard;float a=texture2D(t,u).a,d=abs(q.x-X),s=smoothstep(d*1.5,d*1.5+.42,A*1.25);float g=.80+.20*exp(-d*5.)*(.6+P);gl_FragColor=vec4(mix(vec3(.80,.86,1.),vec3(1.),g),a*s*g);}', this.ti), 1));
    // el bastón va adelante de las letras, y el trapo se mueve con el viento
    this.ba = { ...u, t: { value: null }, N: this.fo.N }; const vb = `uniform vec4 E;varying vec2 q;void main(){q=vec2(position.x*.5+.5,.5-position.y*.5);vec2 p=(vec2(${PALO[0].toFixed(5)},${PALO[1].toFixed(5)})+q*vec2(${PALO[2].toFixed(5)},${PALO[3].toFixed(5)})-E.xy)/E.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
    this.sc.add(this.mB = malla(pl, mat('uniform sampler2D t;uniform float T,N,P;varying vec2 q;void main(){vec2 p=q;float s=max(0.,p.x-(.312-.215*(p.y-.03)))*step(p.y,.72);s=min(s,1.)*smoothstep(.0,.06,s);float v=.75+.25*sin(T*.37);p.y+=v*s*(.030*sin(s*8.5-T*2.3)+.012*sin(s*17.-T*3.9+p.y*6.));p.x+=v*s*(.026*sin(p.y*9.-T*1.7)+.012*sin(T*.9));vec4 k=texture2D(t,p);k.rgb*=1.12+.22*P*smoothstep(.0,.5,.45-abs(p.x-.3));if(p.x>1.||p.y<0.)k.a=0.;gl_FragColor=vec4(k.rgb*N,k.a);}', this.ba, vb), 2));
    // pétalos: van solos, cada uno con su semilla
    { const n = 30, g = new T.InstancedBufferGeometry(); g.index = pl.index; g.setAttribute('position', pl.attributes.position); const S = new Float32Array(n * 4), r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); for (let i = 0; i < n; i++) S.set([r(), r(), i < 3 ? 1 : .12 + r() * r() * .55, r()], i * 4); g.setAttribute('se', new T.InstancedBufferAttribute(S, 4)); g.instanceCount = n; this.pe = { ...u, F: { value: 2 }, C1: { value: new T.Color() }, C2: { value: new T.Color() }, N: this.fo.N };
      this.sc.add(this.mP = malla(g, mat('uniform vec3 C1,C2;uniform float N;varying vec2 q;varying vec3 w;void main(){vec2 p=q*2.-1.;p.x/=.62+.10*p.y;float d=length(p)+.30*smoothstep(.35,.0,abs(p.x))*smoothstep(.45,1.,-p.y);float a=1.-smoothstep(1.-w.y,1.,d);if(a<.01)discard;gl_FragColor=vec4(mix(C2,C1,clamp(w.x+.25*p.x,0.,1.))*N,a*w.z);}', this.pe,
        'attribute vec4 se;uniform float T,F;varying vec2 q;varying vec3 w;void main(){q=vec2(position.x*.5+.5,.5-position.y*.5);float z=se.z,v=.010+.030*z,f=se.w*6.283;vec2 c=vec2(fract(se.x+T*v*1.25+.012*sin(T*.7+f)),fract(se.y+T*v*.80+.018*sin(T*.9+f*2.)));c=c*1.24-.12;float gi=T*(.5+se.w)+f,vu=cos(T*(.8+.9*se.x)+f*3.);vec2 p=position.xy*vec2(.55+.45*abs(vu),1.)*mix(.0065,.030,z*z);p=mat2(cos(gi),sin(gi),-sin(gi),cos(gi))*p;gl_Position=vec4(c.x*2.-1.+p.x*2./F,1.-c.y*2.+p.y*2.,0.,1.);w=vec3(.5+.5*vu,mix(.10,.85,step(.99,z)),mix(.92,.34,step(.99,z)));}'), 3)); }
    this.sc.add(this.mL = malla(pl, mat('uniform float B;uniform float X,I;varying vec2 q;void main(){float d=abs(q.x-X),r=B*B*B*.75,a=I>.5?B:clamp(1.-smoothstep(r,r*1.5+.02+.10*B,d)+B*B*exp(-d*7.)*1.2,0.,1.);gl_FragColor=vec4(vec3(1.),a*step(.001,B));}', this.lu = { ...u, X: this.ti.X, I: { value: 0 } }), 4));
  }
  async cargar() { const [n, g, b, m] = await Promise.all([noche, gente, baston, FONDOS['cap1.1'].im].map(textura)); this.tx = { n, g, b, 'cap1.1': m }; for (const k in FONDOS) this.tx[k + 'r'] = await textura(FONDOS[k].con); this.poner('menu'); try { await document.fonts.load('300 60px Jost'); await document.fonts.load('400 16px Jost'); } catch (e) { /* queda la letra del sistema */ } }
  // qué se ve. inicio: solo la primera vez, al abrir el juego
  poner(e) {
    this.est = e; this.te = 0; const ini = e === 'inicio', id = fondoDe(this.J), F = this.F = ini ? NOCHE : FONDOS[id], f = this.fo; f.t.value = ini ? this.tx.n : this.tx[id]; f.g.value = ini ? this.tx.g : this.tx[id + 'r']; f.G.value = ini ? 1 : -1; if (F.caja) f.J.value.fromArray(F.caja); this.vR = ini ? 1 : 0; this.tV = 0; this.ba.t.value = this.tx.b; f.R.value.fromArray(F.rayo); f.Z.value.set(F.niebla[0], F.niebla[1], F.niebla[2], F.pasto); f.C.value.set(F.cNie).convertLinearToSRGB(); f.L.value.set(F.cLuz).convertLinearToSRGB(); f.S.value = F.luz; f.Q.value = F.quieto; this.mT.visible = this.mB.visible = ini; this.pe.C1.value.setRGB(...(ini ? [.93, .82, .90] : [1, .80, .74])); this.pe.C2.value.setRGB(...(ini ? [.52, .47, .60] : [.70, .36, .34]));
    if (ini) { this.quedan = [0, 1, 2, 3, 4, 5, 6]; this.va = []; this.prox = 13; f.K.value.fill(1); } this.tam();
  }
  // el 3D deja de dibujarse y la pantalla pasa a su resolución completa
  ver(on) { if (on === this.on) return; this.on = on; document.body.classList.toggle('pinta', on); const J = this.J; if (on) { J.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); J.renderer.setSize(innerWidth, innerHeight); this.tam(); } else { J.ritmo.reinicia(); J.ritmo.aplicar(); } }
  tam() {
    const W = innerWidth, H = innerHeight, A = W / H; this.A = A; this.pe.F.value = A; const E = encuadre(this.F, A); this.u.E.value.fromArray(E); this.ti.X.value = (this.F.rayo[0] - E[0]) / E[2]; if (this.est !== 'inicio') return;
    const d = Math.min(window.devicePixelRatio || 1, 2), c = this.cv || (this.cv = document.createElement('canvas')), g = c.getContext('2d'), x0 = this.ti.X.value * W; let s = H * .168; g.font = `300 ${s}px Jost, sans-serif`; const an = (t) => [...t].reduce((a, l) => a + g.measureText(l).width, 0), e = .235; let h = .030 * W; const der = () => h * 1.15 + an('REMAIN') + s * e * 5, izq = () => h + an('NONE') + s * e * 3, k = Math.min(1, (W * .955 - x0) / der(), (x0 - W * .045) / izq()); let z = k; /* que el bastón no se coma justo la I: es la única letra que tapa entera */ { const E_ = E, px = ((1441 - .144 * (H * .245 / H * E_[3] + E_[1]) * 820 + 21) / 1918 - E_[0]) / E_[2] * W; for (let i = 0; i < 9; i++) { const xi = x0 + h * Math.max(.6, z) * 1.15 + z * (an('REMA') + s * e * 4 + an('I') * .5); if (Math.abs(xi - px) > s * z * .20) break; z *= .96; } } s *= z; h *= Math.max(.6, z);
    const al = s * 1.5; c.width = Math.round(W * d); c.height = Math.round(al * d); g.scale(d, d); g.font = `300 ${s}px Jost, sans-serif`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(190,205,255,.55)'; g.shadowBlur = s * .30 * d; const pinta = (t, x) => { for (const l of t) { g.fillText(l, x, al * .74); x += g.measureText(l).width + s * e; } }; pinta('NONE', x0 - h - an('NONE') - s * e * 3); pinta('REMAIN', x0 + h * 1.15);
    if (this.ti.t.value) this.ti.t.value.dispose(); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; this.ti.t.value = t; this.ti.V.value.set(0, (H * .245 - al * .5) / H, 1, al / H);
  }
  // dónde está el rayo de la noche, en puntos de la pantalla
  rayoEn() { const E = encuadre(NOCHE, innerWidth / innerHeight), y = (v) => (v - E[1]) / E[3] * innerHeight; return { x: (NOCHE.rayo[0] - E[0]) / E[2] * innerWidth, y0: y(NOCHE.rayo[1] - .012), y1: y(NOCHE.rayo[2] + .02) }; }
  // la carga terminó: la noche aparece alrededor del rayo
  nace() { this.te = 0; this.neg = 1; this.quieta = false; document.body.classList.remove('quieta'); }
  // tocaron: al: cuando está todo blanco
  pasa(al) { if (this.est !== 'inicio' || this.paso) return; this.paso = { t: 0, al }; document.body.classList.add('pasa'); }
  update(dt) {
    dt = Math.min(dt, .05); /* la primera vez espera, en negro, a que la carga se pare */ if (this.quieta) { this.fo.N.value = 0; return; } this.t += dt; this.te += dt; const u = this.u, f = this.fo, t = this.t; u.T.value = t; this.neg = damp(this.neg, 0, 1.6, dt); f.N.value = 1 - smooth(0, 1, this.neg); f.D.value = this.osc = damp(this.osc, this.oscuro ? 1 : 0, 7, dt); const la = .5 + .5 * Math.sin(t * .9) * Math.sin(t * .37 + 1); if (Math.random() < dt * .12) this.ch = 1; this.ch = damp(this.ch || 0, 0, 5, dt); /* en el menú, el rayo entra despacio la primera vez que se lo ve */ if (this.est !== 'inicio') { this.tV += dt; this.vR = this.J.op.luz && this.tV > .9 ? damp(this.vR, 1, 1.5, dt) : this.J.op.luz ? this.vR : 0; } f.V.value = this.vR; u.P.value = la * .8 + this.ch * .7 + (this.nadie || 0) * .8;
    if (this.est === 'inicio') {
      this.ti.A.value = smooth(1.0, 4.6, this.te);
      /* nadie toca nada: se van de a uno */ if (!this.paso && this.te > this.prox && this.quedan.length) { this.va.push([this.quedan.splice(Math.floor(Math.random() * this.quedan.length), 1)[0], 0]); this.prox = this.te + 6.5 + Math.random() * 4; } for (const q of this.va) { q[1] += dt / 2.6; f.K.value[q[0]] = 1 - smooth(0, 1, q[1]); } this.nadie = damp(this.nadie || 0, this.quedan.length || this.va.some((q) => q[1] < 1) ? 0 : 1, .5, dt);
    }
    const p = this.paso; if (p) { p.t += dt; if (!p.ya) { this.lu.I.value = 0; u.B.value = smooth(0, 1.05, p.t); if (p.t > 1.15) { p.ya = true; p.t = 0; this.nadie = 0; this.poner('menu'); this.neg = 0; this.tira(); p.al(); } } else { this.lu.I.value = 1; u.B.value = 1 - smooth(.05, 1.5, p.t); if (p.t > 1.55) { this.paso = null; document.body.classList.remove('pasa'); } } } else u.B.value = 0;
  }
  // lo de la noche no se vuelve a ver hasta que se abra el juego otra vez
  tira() { for (const k of ['n', 'g', 'b']) this.tx[k].dispose(); if (this.ti.t.value) { this.ti.t.value.dispose(); this.ti.t.value = null; } }
  dibujar() { const r = this.J.renderer; if (this.A !== innerWidth / innerHeight) this.tam(); r.info.reset(); r.render(this.sc, this.cam); this.J.info[0] = r.info.render.calls; this.J.info[1] = r.info.render.triangles; }
}
