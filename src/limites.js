// Hasta dónde llega el mapa que se está jugando (J.mundo.cuad). m: cuánto más adentro que el borde, en metros
import { clamp } from './util.js';
export const fuera = (J, x, z, m) => { const c = J.mundo.cuad; return x < c.x0 + m || x > c.x1 - m || z < c.z0 + m || z > c.z1 - m; };
export const topeX = (J, x, m) => clamp(x, J.mundo.cuad.x0 + m, J.mundo.cuad.x1 - m);
export const topeZ = (J, z, m) => clamp(z, J.mundo.cuad.z0 + m, J.mundo.cuad.z1 - m);
