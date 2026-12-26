// El suelo que se está pisando. Cada mapa pone el suyo con ponerSuelo (el modo libre: terreno.js · las zonas de un capítulo: parche.js) y el
// resto del juego pregunta siempre acá: a qué altura está, qué suena al pisarlo y qué tan alto es el pasto
//   matSuelo   mezcla dos texturas según una máscara: R segunda textura (tierra, asfalto) · G sombra de contacto · B cuánto pasto · A variación
//              uZo es el rectángulo que cubre la máscara: esquina y uno sobre el tamaño · uBor, a cuántos metros del borde se funde en pasto liso
import * as T from 'three';
import { U } from './viento.js';
import { lisa, conSombra } from './sombreado.js';
export const SUELO = { alt: () => 0, sup: () => 'pasto', maxPasto: () => 0 };
export const ponerSuelo = (s) => { SUELO.alt = s.alt; SUELO.sup = s.sup; SUELO.maxPasto = s.maxPasto; };
export const alt = (x, z) => SUELO.alt(x, z), sup = (x, z) => SUELO.sup(x, z), maxPasto = (x0, z0, x1, z1) => SUELO.maxPasto(x0, z0, x1, z1);
export function normalSuelo(x, z, out) { const e = .4, a = SUELO.alt; out.set(a(x - e, z) - a(x + e, z), 2 * e, a(x, z - e) - a(x, z + e)); return out.normalize(); }
export function matSuelo(un) {
  const m = lisa(new T.MeshLambertMaterial({ color: 0xffffff }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, un); conSombra(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vP; uniform sampler2D tP, tT, uMasc, uRuido; uniform vec4 uPie, uZo; uniform vec2 uBor;').replace('#include <map_fragment>', `
      vec2 p = vP.xz, qz = ( p - uZo.xy ) * uZo.zw, bz = min( qz, 1. - qz ) / uZo.zw; vec4 mk = texture2D( uMasc, qz );
      mk = mix( vec4( 0., 0., 1., .5 ), mk, smoothstep( uBor.x, uBor.y, min( bz.x, bz.y ) ) );
      float nn = texture2D( uRuido, p * .021 ).b;
      vec3 g1 = texture2D( tP, p * .42 ).rgb, g2 = texture2D( tP, vec2( p.y, -p.x ) * .11 + .3 ).rgb;
      vec3 pa = g1 * vec3( 1.02, .86, .92 ) * mix( vec3( 1. ), g2 * 5.2, .55 ) * mix( vec3( .80, .96, .82 ), vec3( 1.20, 1.06, .74 ), smoothstep( .15, .85, mk.a * .55 + nn * .45 ) );
      vec4 te = texture2D( tT, p * .27 ); vec3 tc = te.rgb * mix( .86, 1.14, nn );
      float k = smoothstep( .40, .60, mk.r + ( te.a - .5 ) * .42 ); vec3 col = mix( pa * ( 1. - .30 * mk.b ), tc, k );
      col *= 1. - .62 * mk.g * mk.g - .12 * mk.g; vec2 dp = p - uPie.xz; col *= 1. - .55 * uPie.w * exp( -dot( dp, dp ) / .055 ); diffuseColor.rgb = col;`);
  };
  return m;
}
