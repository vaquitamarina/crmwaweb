// node arte/generar.mjs               → vuelve a crear todos los PNG de ../img
// node arte/generar.mjs chico laptop  → solo esos
import { fileURLToPath } from 'node:url';
import { Img } from './px.mjs';
import * as E from './escena.mjs';
const tira = (n, f, c) => { const s = new Img(c.w * n, c.h); for (let i = 0; i < n; i++) s.draw(f(i).crop(c.x, c.y, c.w, c.h), i * c.w); return s; };
const piezas = {
  cielo: () => E.cielo(), 'nubes-lejos': E.nubesLejos, nubes: E.nubes, colinas: E.colinas, pasto: E.pasto,
  arbol: () => E.arbol(), 'arbol-movil': () => E.arbol(true), chico: () => E.chico(), laptop: () => E.laptopGrande(E.GRANDE), 'laptop-media': () => E.laptopGrande(E.GRANDE_MEDIA), 'laptop-movil': () => E.laptopGrande(E.GRANDE_MOVIL), 'pasto-base': E.pastoBase, frente: E.frente,
  'chico-pagina': () => tira(4, E.hojaLibro, E.PAG),
  'cielo-tarde': E.cieloTarde, 'laptop-tarde': E.laptopTarde, cierre: () => E.cierre(), 'cierre-movil': () => E.cierre(true),
  planta1: () => E.planta(0), planta2: () => E.planta(1), planta3: () => E.planta(2),
  'marco-izq': E.marcoIzq, 'marco-der': E.marcoDer, 'nube-a': E.nubeA, 'nube-b': E.nubeB,
  'borde-cielo': E.bordeCielo, 'banco-nubes': () => E.bancoNubes(), 'pasto-pie': E.pastoPie, mariposa: E.mariposa, hoja: E.hojaCae, adorno: E.adorno,
};
const pedido = process.argv.slice(2);
for (const n of pedido.length ? pedido : Object.keys(piezas)) piezas[n]().save(fileURLToPath(new URL(`../img/${n}.png`, import.meta.url)));
