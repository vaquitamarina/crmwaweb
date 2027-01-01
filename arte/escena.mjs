// Escena del parque, por capas de 640×440. Todas comparten tamaño y origen: se apilan sin recolocar.
// Las coordenadas del dibujo van de x −160 a 479 y de y −140 a 299; el suelo llega al borde inferior.
import { Img, hex, lerp, clamp, rng, noise, fbm, bayer, inside, limb, cloud, foliage } from './px.mjs';
export const W = 640, H = 440, X0 = -160, Y0 = -140, X1 = 480, HZ = 182, SUELO = 300; // HZ: línea del horizonte
const pick = (r, v) => r[Math.floor(clamp(v, 0, .9999) * r.length)];
const V = { // verdes, de sombra a sol
  hoja: ['#16352f', '#1d4a3a', '#2a6440', '#3f8245', '#62a247', '#8fc14e', '#c3db67'],
  pasto: ['#2c6048', '#387549', '#4b8d4b', '#66a54d', '#86bb52', '#a9cf5e', '#cbdf73'],
  corteza: ['#33241f', '#4a3328', '#634634', '#7e5b41', '#9b7450', '#b99264', '#d8b582'],
};
const NUBE = ['#8fc3e6', '#aed6ee', '#cbe6f4', '#e4f2f7', '#f8fafa', '#fffdf2'];

export function cielo(cols = ['#1660ad', '#1a69ba', '#1f72c3', '#2b80cf', '#4796da', '#6fb1e5', '#98cbec', '#c0deeb', '#dfe9df'], w = W, h = 200, curva = 2.4) {
  return new Img(w, h).each((x, y) => pick(cols, Math.pow(clamp(y / h), curva) + bayer(x, y) * .035 + (noise(x / 60, y / 5, 4) - .5) * .02));
}
export function nubesLejos() {
  const m = new Img(W, H, X0, Y0);
  cloud(m, [[20, 160, 15], [44, 153, 20], [70, 163, 14], [92, 168, 9]], NUBE.slice(0, 5), 11);
  cloud(m, [[-150, 160, 14], [-128, 150, 21], [-102, 158, 16], [-84, 166, 9]], NUBE.slice(0, 5), 16);
  cloud(m, [[150, 168, 9], [166, 163, 12], [184, 168, 8]], NUBE.slice(0, 4), 15);
  cloud(m, [[325, 158, 16], [350, 148, 24], [382, 158, 18]], NUBE.slice(0, 5), 12);
  return m;
}
export function nubes() {
  const m = new Img(W, H, X0, Y0);
  cloud(m, [[212, 164, 14], [232, 156, 21], [258, 140, 29], [290, 146, 26], [316, 160, 17], [252, 166, 17], [282, 168, 15]], NUBE, 21);
  cloud(m, [[118, 150, 7], [130, 146, 9], [142, 150, 7]], NUBE, 27);
  cloud(m, [[-48, 152, 6], [-38, 149, 8], [-28, 152, 6]], NUBE, 29);
  return m;
}
export function colinas() {
  const m = new Img(W, H, X0, Y0), r = rng(5);
  const capa = (base, amp, f, s, cols) => m.each((x, y) => { const t = base - fbm(x / f, 1.5, s, 3) * amp; if (y >= t && y < HZ + 12) return pick(cols, .15 + (y - t) / 24 + (fbm(x / 11, y / 5, s + 3) - .5) * .7 + bayer(x, y) * .1); });
  capa(186, 40, 74, 31, ['#a4cbd9', '#94bfd0', '#86b3c4']);
  capa(188, 27, 46, 34, ['#7fb39f', '#6fa691', '#619a85']);
  // casitas entre los árboles
  const casa = (x, y, w, t) => { m.rect(x, y, w, 7, '#f1e4c8'); m.rect(x + w - 2, y, 2, 7, '#cdb99c'); for (let i = 0; i < 4; i++) m.rect(x - 1 + i, y - i - 1, w + 2 - i * 2, 1, i ? t : '#8b4436'); m.rect(x + 2, y + 2, 2, 2, '#5f7f8f'); m.rect(x + w - 5, y + 2, 2, 2, '#5f7f8f'); };
  casa(56, 170, 13, '#c96a4b'); casa(74, 172, 10, '#b95b45'); casa(158, 171, 12, '#c96a4b');
  // hilera de árboles
  const bl = []; for (let x = X0 - 4; x < X1; x += 6 + r() * 5) { const R = 4 + r() * 6 + (noise(x / 40, 2, 9) > .55 ? 4 : 0); if ((x > 50 && x < 88) || (x > 154 && x < 174)) { bl.push([x, 182, 4, -.02]); continue; } bl.push([x, 181 - R * .55, R, -.06 + r() * .1]); }
  foliage(m, bl, ['#25584f', '#2f6c55', '#418257', '#5b9b58', '#83b75c', '#b0d06c'], 41, .5, (x, y) => y < HZ + 6);
  return m;
}
const tuft = (m, x, y, h, c, r) => { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const k = (i - n / 2) * .5 + (r() - .5) * .4, hh = h * (.55 + r() * .5); for (let j = 0; j < hh; j++) m.set(x + i + Math.sign(k) * Math.floor(Math.abs(k) * j * j / hh * .9), y - j, c); } };
const flor = (m, x, y, t) => {
  if (t === 0) { m.set(x, y - 1, '#fffbe9'); m.set(x - 1, y, '#fffbe9'); m.set(x + 1, y, '#e8e4d2'); m.set(x, y + 1, '#e8e4d2'); m.set(x, y, '#f4bf3a'); }
  if (t === 1) { m.rect(x, y, 2, 1, '#ffe066'); m.rect(x, y + 1, 2, 1, '#eeb52f'); }
  if (t === 2) { m.rect(x - 1, y - 2, 4, 1, '#ffeb85'); m.rect(x - 2, y - 1, 6, 2, '#ffd84a'); m.rect(x - 1, y + 1, 4, 1, '#e6a628'); m.rect(x, y - 1, 2, 1, '#f1b32c'); for (let j = 2; j < 11; j++) m.set(x + (j > 6 ? 1 : 0), y + j, j % 3 ? '#3f7a45' : '#5b9a4b'); m.set(x - 1, y + 7, '#5b9a4b'); m.set(x - 2, y + 6, '#6fae50'); m.set(x + 3, y + 8, '#5b9a4b'); m.set(x + 4, y + 7, '#6fae50'); }
};
const sombra = (x, y) => { // sombra moteada del árbol, cae hacia la derecha
  if (Math.hypot((x - 356) / 58, (y - 253) / 6.5) + (noise(x / 5, y / 2, 5) - .5) * .4 < .95) return 1.15; // bajo el chico
  const e = 1 - Math.hypot((x - 402) / 150, (y - 248) / 40);
  return clamp(e * 2.4 + .1, 0, 1) * (fbm(x / 17, y / 7, 61, 3) > .37 ? 1 : .18);
};
export function pasto() {
  const m = new Img(W, H, X0, Y0), r = rng(77);
  const orilla = x => HZ + 3 + (fbm(x / 60, 2, 50, 2) - .5) * 8;
  // estanque
  const agua = (x, y) => { const c = 196 + (fbm(x / 34, 3, 8, 2) - .5) * 5, a = 5.5 * Math.sqrt(clamp(1 - ((x - 104) / 92) ** 2)) * (.55 + fbm(x / 22, 7, 14, 2)); return Math.abs(y - c) < a; };
  m.each((x, y) => {
    if (y < orilla(x)) return;
    const p = (y - HZ) / (SUELO - HZ), k = 5 + p * 34;
    if (agua(x, y)) return pick(['#4f93bf', '#6bb0d6', '#92cbe4', '#c4e4ee', '#eef6f2'], .42 + (fbm(x / 26, y / 2.2, 7, 2) - .5) * 1.2);
    if (agua(x, y - 2) || agua(x, y + 1)) return '#4b8d4b';
    const gr = fbm(x / (k * 4.2), y / (k * .62), 64, 3); let v = .78 - p * .16 + (fbm(x / (k * 1.4), y / (k * .3), 60) - .5) * .42 + (gr > .56 ? -.24 : gr > .5 ? -.12 : .04) * (.4 + p) - sombra(x, y) * .52;
    v -= clamp((y - 262) / 60) * .3 * (.6 + fbm(x / 40, y / 14, 90));
    return pick(V.pasto, v + bayer(x, y) * .05);
  });
  // matas: crecen hacia el frente
  for (let i = 0; i < 1200; i++) { const y = HZ + 6 + Math.pow(r(), .8) * (SUELO - HZ - 4), x = X0 + r() * W, p = (y - HZ) / (SUELO - HZ); if (agua(x, y) || agua(x, y - 3)) continue; const g = m.get(Math.round(x), Math.round(Math.min(y, SUELO - 1))), j = V.pasto.findIndex(c => { const q = hex(c); return q[0] === g[0] && q[1] === g[1]; }); if (j < 0) continue; tuft(m, x, y, 1.5 + p * 5, V.pasto[clamp(j + (r() > .35 ? 1 : -1), 0, 6)], r); }
  for (let i = 0; i < 46; i++) { const x = 20 + r() * 168; let y = 214; while (y > 188 && !agua(x, y)) y--; if (y > 188) tuft(m, x, y + 2, 4 + r() * 5, r() > .5 ? '#387549' : '#66a54d', r); }
  for (let i = 0; i < 165; i++) { const y = HZ + 14 + r() * 84, x = X0 + r() * W; if (agua(x, y) || agua(x, y - 3) || noise(x / 26, y / 12, 88) < .52) continue; flor(m, Math.round(x), Math.round(y), r() > .45 ? 0 : 1); }
  return m;
}
// Tronco inclinado con raíces; canto izquierdo donde se apoya el chico
const eje = y => 424 + Math.sin(y / 46) * 5 - Math.max(0, 118 - y) * .12;
const medio = y => 25 + Math.max(0, y - 214) ** 1.75 * .058 + Math.max(0, 110 - y) * .1;
export function arbol(movil) {
  const m = new Img(W, H, X0, Y0), F = V.hoja;
  // fronda de fondo (en sombra)
  if (movil) foliage(m, [[352, 98, 24, -.22], [392, 88, 32, -.24], [440, 92, 38, -.24], [482, 104, 36, -.22]], F, 101, .22);
  else foliage(m, [[420, -30, 60, -.24], [470, -90, 60, -.2], [390, -100, 40, -.2], [330, 26, 30, -.2], [360, 74, 34, -.24], [400, 60, 46, -.26], [450, 78, 44, -.24], [482, 116, 34, -.2], [480, 40, 44, -.22], [306, 6, 26, -.18], [372, 106, 20, -.18]], F, 101, .22);
  const ramaIz = [[424, 138], [396, 104], [360, 82], [330, 72]], ramaDe = [[428, 128], [452, 92], [478, 70]];
  const rama = (p, a, b) => p.slice(1).forEach((q, i) => limb(m, ...p[i], lerp(a, b, i / (p.length - 1)), ...q, lerp(a, b, (i + 1) / (p.length - 1)), V.corteza, { b: -.16 }));
  if (!movil) rama(ramaIz, 11, 2.5); rama(ramaDe, 12, 4);
  m.each((x, y) => {
    if (y < (movil ? 100 : 60) || y > 262) return;
    const c = eje(y), w = medio(y) + (noise(y / 6, 1, 71) - .5) * 2.4, u = (x - c) / w, lim = 250 + Math.abs(Math.sin(u * 5.2 + .4)) * 11 - Math.abs(u) * 3;
    if (Math.abs(u) > 1 || y > lim) return;
    const surco = fbm(u * 5.5 + Math.sin(y / 30) * .6 + 9, y / 34, 72, 3), grieta = Math.abs(noise(u * 7.5 + Math.sin(y / 24) * .5 + 20, y / 26, 73) - .5) < .055;
    let v = .60 - u * .42 - Math.max(0, -u - .86) * 1.6 + (surco - .5) * .75 - clamp((132 - y) / 70) * .4;
    if (fbm(x / 11, y / 13, 75, 2) > .62 && y > 128) v += .2; // sol entre las hojas
    if (grieta) v -= .3;
    return pick(V.corteza, v + bayer(x, y) * .03);
  });
  // raíces
  limb(m, 420, 248, 10, 404, 264, 3, V.corteza, { b: -.08 }); limb(m, 446, 242, 9, 478, 258, 3, V.corteza, { b: -.22 });
  // fronda iluminada
  if (movil) foliage(m, [[466, 124, 20, -.1], [440, 112, 24, -.08], [404, 114, 20, -.1], [368, 116, 16, -.06], [342, 108, 15, .02], [478, 92, 26, -.02], [448, 82, 24, .02], [416, 88, 23, .02], [384, 92, 22, .04], [358, 96, 17, .06], [326, 100, 9, .08], [402, 76, 13, .1], [434, 74, 14, .1], [466, 72, 15, .08]], F, 107, .34);
  else foliage(m, [[470, -20, 34, -.04], [420, -34, 36, 0], [380, -46, 30, .04], [350, -28, 26, .06], [326, -14, 20, .08], [460, -76, 36, 0], [410, -84, 32, .04], [374, -80, 24, .08], [440, -124, 36, .04], [396, -126, 28, .08], [478, -130, 30, 0], [466, 96, 26, -.1], [448, 52, 34, -.08], [410, 78, 23, -.1], [476, 14, 34, -.02], [392, 40, 34, -.02], [430, 14, 34, .02], [352, 60, 24, -.02], [366, 88, 16, -.06], [350, 16, 32, .05], [322, 50, 21, .03], [312, 20, 24, .08], [390, 0, 28, .1], [298, -2, 18, .12], [336, 76, 12, .02], [306, 64, 9, .06], [462, 116, 14, -.05]], F, 103, .34);
  return m;
}
export function pastoBase() { // matas que asientan tronco, chico y laptop sobre el césped
  const m = new Img(W, H, X0, Y0), r = rng(204);
  const fila = (x0, x1, y, h, a, b) => { for (let x = x0; x < x1; x += 1 + r() * 2.4) tuft(m, x, y + (r() - .5) * 4, h * (.6 + r() * .6), V.pasto[a + Math.floor(r() * (b - a + 1))], r); };
  fila(356, 480, 264, 8, 1, 4); fila(300, 360, 257, 4, 2, 5); fila(214, 300, 262, 5, 2, 5);
  for (const [x, y, t] of [[346, 263, 0], [352, 267, 0], [360, 262, 1], [418, 268, 0], [428, 271, 0], [436, 266, 1], [460, 272, 0], [206, 252, 2], [304, 268, 0], [297, 265, 1]]) flor(m, x, y, t);
  return m;
}
export function frente() { // primer plano: hierba alta y flores, desflecada en el borde inferior
  const m = new Img(W, 72), r = rng(310);
  const n = V.pasto;
  m.each((x, y) => { const top = 34 + (fbm(x / 34, 1, 91, 3) - .5) * 26, bot = 60 + (noise(x / 5, 2, 92) - .5) * 9 + (noise(x / 1.7, 4, 93) - .5) * 7; if (y > top && y < bot) return pick(n.slice(0, 5), .16 + (fbm(x / 15, y / 6, 95) - .4) * .9 + bayer(x, y) * .05); });
  for (let i = 0; i < 1450; i++) { const x = r() * W, y = 34 + r() * 26; tuft(m, x, y, 5 + r() * 9, n[Math.floor(r() * r() * 6.9)], r); }
  for (let i = 0; i < 560; i++) { const x = r() * W, y = 60 + r() * r() * 11; m.set(x, y, n[Math.floor(r() * 5)]); if (r() > .5) m.set(x, y - 1, n[Math.floor(r() * 4)]); }
  for (let i = 0; i < 34; i++) { const x = r() * W, y = 14 + r() * 34; if (noise(x / 30, 5, 96) > .42) flor(m, Math.round(x), Math.round(y), [2, 0, 1, 2, 0][Math.floor(r() * 5)]); }
  return m;
}

// ---------- Chico ----------
const PIEL = ['#8a4a37', '#b56a4b', '#d98f66', '#efb083', '#fbcb9f'], PELO = ['#1f1720', '#33232a', '#4d3433', '#6e4a3d', '#92654a'];
const SUETER = ['#a8652a', '#cf8a34', '#e9ae48', '#f6cb66', '#fde08c'], JEAN = ['#233455', '#304a75', '#41639a', '#5a80b8', '#7da1d0'], TENIS = ['#8c8f9b', '#bfc3cb', '#dfe2e4', '#f4f4ef', '#ffffff'];
export function chico(pose = 'lee', hoja = 0) {
  const m = new Img(W, H, X0, Y0), ox = 300, oy = 162, l = (x0, y0, r0, x1, y1, r1, c, o) => limb(m, ox + x0, oy + y0, r0, ox + x1, oy + y1, r1, c, o);
  const p = (x, y, c) => m.set(ox + x, oy + y, c);
  // brazo lejano y pierna lejana (flexionada)
  l(77, 76, 10, 54, 51, 7.5, JEAN, { b: -.2 }); l(54, 51, 7, 47, 81, 5, JEAN, { b: -.2 });
  // torso
  l(80, 77, 12, 84, 48, 12.5, SUETER, { b: -.02 });
  // cuello
  l(83, 42, 5.5, 79, 30, 5.5, PIEL, { b: -.32 }); l(87, 39, 4, 78, 41, 3, SUETER, { b: -.1 });
  // pierna cercana estirada
  l(80, 80, 10.5, 48, 82, 8, JEAN, { b: .08 }); l(48, 82, 7.6, 18, 86, 5.2, JEAN, { b: .08 });
  l(17, 86, 4, 13, 85.5, 4, ['#8c8f9b', '#dfe2e4', '#f4f4ef', '#ffffff'], {});
  l(11, 87, 4.4, 9, 77, 3.6, TENIS, { b: .1 }); for (let i = 0; i < 13; i++) p(6 - (i < 4 ? 1 : 0), 76 + i, '#d4574a');
  p(13, 80, '#8c8f9b'); p(12, 82, '#8c8f9b'); p(13, 84, '#8c8f9b');
  // costuras y bolsillo
  for (let i = 0; i < 9; i++) p(70 + i, 73 + (i > 5 ? 1 : 0), JEAN[1]);
  cabeza(m, ox + 74, oy + 21, pose);
  if (pose === 'lee') {
    libro(m, ox + 52, oy + 40, hoja);
    l(85, 47, 7.6, 77, 66, 6.2, SUETER, { b: .08 }); l(77, 66, 6, 62, 56, 4.2, SUETER, { b: .12 });
    mano(m, ox + 56, oy + 52);
  } else {
    // libro cerrado sobre el muslo, mano encima
    m.poly([[ox + 47, oy + 72], [ox + 66, oy + 65], [ox + 70, oy + 69], [ox + 51, oy + 77]], '#c8493f'); m.line(ox + 48, oy + 75, ox + 51, oy + 78, '#f4ecd8'); m.line(ox + 51, oy + 78, ox + 70, oy + 70, '#f4ecd8'); m.line(ox + 51, oy + 79, ox + 70, oy + 71, '#8d2f31'); m.line(ox + 47, oy + 72, ox + 66, oy + 65, '#e0695a');
    l(85, 47, 7.6, 80, 65, 6.2, SUETER, { b: .08 }); l(80, 65, 6, 67, 65, 4.2, SUETER, { b: .12 });
    mano(m, ox + 60, oy + 62);
  }
  return m;
}
function mano(m, x, y) { m.sprite(['..555..', '.54443.', '5444433', '4444332', '.333321', '..2221.'], { 5: PIEL[4], 4: PIEL[3], 3: PIEL[2], 2: PIEL[1], 1: PIEL[0] }, x - 1, y); }
function cabeza(m, x, y, pose) {
  // perfil 3/4 mirando a la izquierda. c contorno · a–e piel · 1–5 pelo · o ojo · r rubor · w blanco
  const P = { a: PIEL[0], b: PIEL[1], c: PIEL[2], d: PIEL[3], e: PIEL[4], 1: PELO[0], 2: PELO[1], 3: PELO[2], 4: PELO[3], 5: PELO[4], o: '#2a1c22', r: '#ee9276', w: '#fff7ea', m: '#9c4a3f' };
  const lee = [
    '.........233443322......',
    '......2334455443332.....',
    '....23344555544433322...',
    '...2344555444443333322..',
    '..234445544433443333222.',
    '..2344544443333344332221',
    '.23444544433333333332221',
    '.23434444333333333222221',
    '.2343443332333332222221.',
    '..23d3432dd3332222222211',
    '...ddd22dddd332222222211',
    '...eedddddddd33cb2222111',
    '..eedddddddddd3bdcb2111.',
    '..eed22ddd222ddbddc1111.',
    '..eedddddddddddcdcb111..',
    '.eeddddddddddddcccb11...',
    'eeddoodddoooddddcbb1....',
    'eeedddddddddrrddcb1.....',
    '.eedddddddddrrdccb......',
    '..eddddddddddddccb......',
    '..eddmddddddddccbb......',
    '...eddmmddddddccbb......',
    '...cddddddddcccbb.......',
    '....ccdddddcccbba.......',
    '.....cccccccbbba........',
  ];
  const mira = lee.slice();
  mira[13] = '..ee22ddd222dddbddc1111.'; mira[14] = '..eedddddddddddcdcb111..'; mira[15] = '.eeddooddddooddddccb11..'.slice(0, 24); mira[16] = 'eeddwoodddwoodddcbb1....'; mira[20] = '..edmddddmddddccbb......'; mira[21] = '...edmmmmdddddccbb......';
  const f = pose === 'lee' ? lee : mira;
  m.sprite(f, P, x - 12, y - 12);
}
function libro(m, x, y, h) {
  // libro abierto visto desde el lomo, inclinado hacia la cara
  const tapa = '#c8493f', luzT = '#e0695a', osc = '#8d2f31', pag = '#fbf4e0', pag2 = '#e2d6ba';
  m.poly([[x - 11, y - 8], [x + 1, y - 3], [x + 5, y + 17], [x - 7, y + 12]], tapa);
  m.poly([[x + 1, y - 3], [x + 15, y - 7], [x + 18, y + 12], [x + 5, y + 17]], osc);
  m.line(x - 11, y - 9, x + 1, y - 4, pag); m.line(x - 10, y - 10, x + 1, y - 5, pag2); m.line(x + 1, y - 4, x + 14, y - 8, pag); m.line(x + 1, y - 5, x + 13, y - 9, pag2);
  m.line(x - 11, y - 8, x - 7, y + 11, luzT); m.line(x - 10, y - 7, x, y - 3, luzT); m.line(x + 1, y - 3, x + 5, y + 16, '#6f2429'); m.line(x, y - 3, x + 4, y + 16, luzT);
  m.line(x - 6, y - 1, x - 2, y + 1, '#f6cb66'); m.line(x - 5, y + 2, x - 2, y + 3, '#f6cb66');
if (h) pagina(m, x, y, h);
}

function pagina(m, x, y, h) { const k = [[-7, -17], [1, -20], [9, -17]][h - 1]; m.poly([[x, y - 4], [x + 2, y - 4], [x + k[0] + 3, y + k[1] + 1], [x + k[0], y + k[1]]], '#fbf4e0'); m.line(x, y - 4, x + k[0], y + k[1], '#d8caa8'); m.line(x + 2, y - 4, x + k[0] + 3, y + k[1] + 1, '#fbf4e0'); }
export const PAG = { x: 338, y: 178, w: 34, h: 26 };
export const hojaLibro = h => { const m = new Img(W, H, X0, Y0); if (h) pagina(m, 352, 202, h); return m; };

// ---------- Laptop ----------
const Q = [[219, 187], [286, 193], [284, 238], [222, 235]]; // pantalla: arriba-izq, arriba-der, abajo-der, abajo-izq
const UI = { w: 66, h: 44 };
function quad(m, q, w, h, f) { // proyecta una interfaz de w×h sobre un cuadrilátero
  m.each((x, y) => { if (!inside(q, x + .5, y + .5)) return; const v = clamp((y + .5 - lerp(q[0][1], q[1][1], clamp((x - q[0][0]) / (q[1][0] - q[0][0])))) / (lerp(q[3][1], q[2][1], clamp((x - q[3][0]) / (q[2][0] - q[3][0]))) - lerp(q[0][1], q[1][1], clamp((x - q[0][0]) / (q[1][0] - q[0][0])))), 0, .999), a = lerp(q[0][0], q[3][0], v), b = lerp(q[1][0], q[2][0], v); return f(Math.floor(clamp((x + .5 - a) / (b - a), 0, .999) * w), Math.floor(v * h)); });
}
function ui(f) { // bandeja: lista a la izquierda, chat a la derecha. f = fotograma 0–5; 'cero' = cierre
  const s = new Img(UI.w, UI.h); s.rect(0, 0, 66, 44, '#f6f7f3').rect(0, 0, 66, 5, '#1f7a5c').rect(2, 2, 9, 1, '#d5f0df').rect(60, 2, 3, 1, '#d5f0df').rect(0, 5, 22, 39, '#ffffff').rect(22, 5, 1, 39, '#d6ddd5');
  const av = ['#e58a5b', '#6f9ad0', '#e2b13e', '#9a7bb5', '#5fae8b'];
  for (let i = 0; i < 5; i++) { const y = 7 + i * 7; if (i === 0 && f !== 'cero') s.rect(0, 5, 22, 7, '#e3f2e6'); s.rect(2, y, 4, 4, av[i]); s.rect(8, y, 7 + i * 3 % 5, 1, '#5d6b66'); s.rect(8, y + 2, 9 + i * 2 % 4, 1, '#b6c0b8'); if (f !== 'cero' && (i === 1 && f < 4 || i === 2 && f > 2)) s.rect(18, y + 1, 2, 2, '#2fb56a'); }
  if (f === 'cero') { s.rect(28, 10, 33, 28, '#e3f2e6').rect(40, 13, 9, 15, '#1f7a5c').rect(38, 15, 13, 11, '#1f7a5c').rect(42, 17, 5, 7, '#e3f2e6').rect(34, 31, 21, 1, '#5d6b66').rect(37, 34, 15, 1, '#8fb39c'); return s; }
  const b = (x, y, w, h, c, t, n) => { s.rect(x, y, w, h, c); for (let i = 0; i < n; i++) s.rect(x + 2, y + 2 + i * 2, w - 4 - (i === n - 1 ? 4 : 0), 1, t); };
  s.rect(23, 5, 43, 34, '#ece7db').rect(25, 40, 32, 2, '#ffffff').rect(60, 40, 3, 2, '#2fb56a');
  b(25, 8, 22, 6, '#ffffff', '#a4aca5', 2);
  if (f === 1) { s.rect(53, 17, 11, 4, '#cdeecb'); [55, 58, 61].forEach(x => s.rect(x, 18, 1, 1, '#4c9a68')); }
  if (f >= 2) b(40, 16, 24, 8, '#cdeecb', '#5ea874', 3);
  if (f >= 3) b(25, 26, 17, 4, '#ffffff', '#a4aca5', 1);
  if (f === 4) { s.rect(53, 32, 11, 4, '#cdeecb'); [55, 58, 61].forEach(x => s.rect(x, 33, 1, 1, '#4c9a68')); }
  if (f >= 5) b(43, 32, 21, 6, '#cdeecb', '#5ea874', 2);
  return s;
}
export function pantalla(f) { const m = new Img(W, H, X0, Y0), s = ui(f); quad(m, Q, UI.w, UI.h, (x, y) => s.get(x, y).slice(0, 3)); return m; }
export function laptop() {
  const m = new Img(W, H, X0, Y0), G = ['#23262e', '#3b404b', '#5d6470', '#8a919b', '#b4bac1', '#dadddd', '#f3f1ea'];
  // sombra sobre el césped
  m.each((x, y) => { const d = Math.hypot((x - 262) / 58, (y - 256) / 9); if (d < 1 && d + (noise(x / 4, y / 2, 5) - .5) * .5 < .9) return V.pasto[1]; });
  const base = [[222, 239], [285, 242], [303, 256], [216, 256]];
  m.poly([[216, 256], [303, 256], [303, 259], [216, 259]], G[2]); m.line(216, 259, 303, 259, G[0]);
  m.poly(base, (x, y) => (x + y * 1.2 < 536 ? G[5] : G[4]));
  m.poly([[226, 241], [283, 243], [292, 250], [223, 250]], (x, y) => ((x + (y & 1)) % 3 === 0 || y % 2 === 0) ? G[2] : G[1]);
  m.poly([[246, 252], [270, 252], [272, 255], [246, 255]], G[3]); m.line(216, 256, 303, 256, G[6]);
  // marco
  m.poly([[216, 184], [289, 190], [287, 242], [220, 239]], G[1]);
  m.line(216, 184, 289, 190, G[3]); m.line(216, 184, 220, 238, G[4]); m.line(217, 184, 221, 238, G[2]); m.line(289, 190, 287, 241, G[0]); m.line(290, 191, 288, 241, G[0]);
  m.set(252, 188, G[4]);
  return m;
}

// Laptop de la portada: grande, de frente y en primer plano. La pantalla queda vacía; el chat es HTML (.pantalla).
export const GRANDE = { cx: 212, y: 98, w: 156, h: 104, base: 58, ancho: 192 }, GRANDE_MOVIL = { cx: 269, y: 164, w: 118, h: 82, base: 32, ancho: 142 }, GRANDE_MEDIA = { cx: 237, y: 150, w: 118, h: 82, base: 40, ancho: 142 };
export function laptopGrande({ cx, y, w, h, base, ancho }) {
  const m = new Img(W, H, X0, Y0), r = rng(808), G = ['#1b1e25', '#2b2f38', '#434953', '#6b727d', '#959ca5', '#b9bfc5', '#d6dadb', '#f1f1ec'];
  const x0 = cx - w / 2, y1 = y + h, fin = y1 + base;
  m.each((x, yy) => { const d = Math.hypot((x - cx - 5) / (ancho * .56), (yy - fin + 1) / 8); return d + (noise(x / 5, yy / 2, 5) - .5) * .35 < .95 ? V.pasto[0] : null; });
  // base en perspectiva: t va de la bisagra al frente, u de lado a lado
  m.each((x, yy) => {
    const t = (yy - y1) / (base - 4), half = lerp(w * .49, ancho / 2, Math.min(t, 1)), u = (x + .5 - cx) / half;
    if (yy < y1 || yy >= fin || Math.abs(u) > 1) return;
    if (t >= 1) return Math.abs(u) < .13 && yy < fin - 2 ? G[2] : yy === fin - 4 ? G[7] : yy === fin - 1 ? G[1] : Math.abs(u) > .985 ? G[2] : G[3];
    if (yy < y1 + 2) return G[1];
    if (t > .1 && t < .64 && Math.abs(u) < .9) {
      const f = Math.pow((t - .1) / .54, .88) * 5, fila = Math.floor(f), alto = .54 * (base - 4) / 5, c = (u / .9 + 1) / 2 * 14 + (fila % 2) * .5, k = c - Math.floor(c), paso = half * 1.8 / 14;
      const espacio = fila === 4 && u > -.42 && u < .36;
      if ((f - fila) * alto < 1 || !espacio && k * paso < 1) return G[0];
      return (f - fila) * alto < 2 && alto > 4 ? G[3] : G[2];
    }
    if (t > .08 && t < .67 && Math.abs(u) < .92) return G[4];
    if (t > .72 && t < .94 && Math.abs(u) < .25) return t < .75 || Math.abs(u) > .238 ? G[4] : u + t < .72 ? G[6] : G[5];
    return u < -.985 ? G[7] : u > .975 ? G[4] : u * .5 + t * .35 + bayer(x, yy) * .06 < .12 ? G[6] : G[5];
  });
  // tapa y marco, con esquinas escalonadas
  m.each((x, yy) => {
    const a = x - x0, b = yy - y, c = w - 1 - a, d = h - 1 - b;
    if (a < 0 || b < 0 || c < 0 || d < 0 || Math.min(a, c) + b < 3) return;
    if (b < 1 || a < 1 || Math.min(a, c) + b < 4) return c < 2 ? G[3] : G[5];
    if (c < 1) return G[0];
    if (a < 5 || c < 5 || b < 6 || d < 7) return a === 4 && b >= 5 || b === 5 && a >= 4 && c >= 4 ? G[0] : b === 3 && Math.abs(x - cx) < 1 ? G[4] : d < 2 ? G[0] : G[1];
    return '#ece7db';
  });
  for (let x = cx - ancho / 2 - 5; x < cx + ancho / 2 + 6; x += 1 + r() * 2) tuft(m, x, fin + 2 + r() * 3, 3 + r() * 5, V.pasto[1 + Math.floor(r() * 5)], r);
  for (const k of [-.52, -.1, .47]) flor(m, Math.round(cx + ancho * k), fin + 1, k < 0 ? 0 : 1);
  return m;
}

// ---------- Atardecer: las mismas capas con otra luz ----------
const TARDE = ['#1f4479', '#264d80', '#345b8a', '#4d6f97', '#7d8a9f', '#b39a98', '#dca78a', '#f2b67c', '#f9cb80', '#fde2a0'];
const tinte = (c, f = 1) => { const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, s = [.62, .6, .82], t = [1.06, .83, .66]; return c.slice(0, 3).map((v, i) => Math.round(clamp(v * lerp(1, lerp(s[i], t[i], clamp(l * 1.25)), f), 0, 252) / 6) * 6); };
export const cieloTarde = () => cielo(TARDE, W, 200, 1.5);
export function cierre(movil) {
  const m = new Img(W, H, X0, Y0), nub = ['#8c85a0', '#bd9399', '#e2a48e', '#f6bd8c', '#fdd79c', '#fff0c4'];
  m.each((x, y) => { const d = Math.hypot(x - 168, y - 166); if (d < 15) return d < 12 ? '#fff6d2' : '#ffe9a8'; });
  const nube = n => { n.map(c => { let k = 0, best = 1e9; NUBE.forEach((h, i) => { const q = hex(h), e = Math.abs(q[0] - c[0]); if (e < best) { best = e; k = i; } }); return hex(nub[k]); }); m.draw(n); };
  nube(nubesLejos()); nube(nubes());
  for (const c of [colinas(), pasto(), arbol(movil)]) m.draw(c.map(q => tinte(q)));
  m.draw(chico('cierra').map(q => tinte(q, .6))); m.draw(laptop().map(q => tinte(q, .7))); m.draw(pantalla('cero').map(q => tinte(q, .15)));
  m.draw(pastoBase().map(q => tinte(q)));
  return m;
}

// La laptop de la portada con luz de tarde. Va encima de cierre.png y tapa la laptop pequeña que ese dibujo ya trae.
export const laptopTarde = () => laptopGrande(GRANDE_MOVIL).map(q => tinte(q, .7));

// ---------- Marco de la sección de cielo ----------
export function marcoIzq() {
  const m = new Img(170, 300);
  limb(m, 22, 300, 15, 34, 200, 10, V.corteza, { b: -.05 }); limb(m, 34, 204, 9, 70, 158, 4, V.corteza, { b: -.1 }); limb(m, 32, 210, 9, 8, 150, 5, V.corteza, { b: -.05 });
  m.map((c, x, y) => { const j = V.corteza.findIndex(h => { const q = hex(h); return q[0] === c[0] && q[1] === c[1]; }); return hex(V.corteza[clamp(j + (noise(x / 2.1, y / 13, 440) > .66 ? -1 : noise(x / 2.4, y / 10, 441) > .74 ? 1 : 0), 0, 6)]); });
  foliage(m, [[10, 120, 30, -.18], [50, 140, 28, -.2], [84, 156, 20, -.18]], V.hoja, 401, .25);
  foliage(m, [[70, 164, 17, -.06], [92, 144, 17, 0], [58, 128, 24, .02], [20, 140, 20, -.06], [30, 98, 28, .06], [4, 78, 22, .06], [78, 114, 13, .06]], V.hoja, 402, .36);
  foliage(m, [[120, 296, 20, -.08], [88, 284, 26, -.04], [42, 276, 30, .02], [6, 268, 26, .02], [146, 302, 14, -.04]], V.hoja, 403, .36);
  return m;
}
export function marcoDer() {
  const m = new Img(170, 300);
  limb(m, 172, 34, 9, 118, 52, 5, V.corteza, { b: -.15 }); limb(m, 118, 52, 5, 78, 44, 2, V.corteza, { b: -.15 }); limb(m, 134, 48, 4, 112, 88, 2, V.corteza, { b: -.2 });
  foliage(m, [[150, 20, 34, -.16], [112, 34, 26, -.18], [156, 74, 30, -.2], [128, 62, 22, -.2], [88, 38, 16, -.18], [118, 88, 14, -.18]], V.hoja, 411, .25);
  foliage(m, [[166, 96, 19, -.08], [146, 88, 16, -.05], [118, 96, 12, -.04], [128, 78, 17, -.02], [152, 62, 18, 0], [104, 58, 15, 0], [88, 50, 14, .03], [70, 42, 12, .06], [58, 47, 7, .05], [98, 30, 17, .05], [124, 34, 20, .02], [142, 12, 24, .06], [168, 34, 20, 0], [84, 16, 14, .1], [108, 8, 16, .08], [106, 104, 7, 0]], V.hoja, 412, .36);
  foliage(m, [[62, 302, 14, -.04], [92, 290, 21, -.04], [134, 276, 29, 0], [168, 256, 25, .02]], V.hoja, 413, .36);
  return m;
}
export const nubeA = () => { const m = new Img(130, 62); cloud(m, [[24, 46, 13], [46, 34, 20], [72, 30, 22], [96, 42, 14], [112, 48, 8]], NUBE, 501); return m; };
export const nubeB = () => { const m = new Img(96, 40); cloud(m, [[14, 29, 8], [32, 22, 13], [54, 21, 13], [74, 28, 8]], NUBE, 502); return m; };
// Borde superior del cielo: píxeles sueltos que se deshacen sobre el fondo claro
export const bordeCielo = () => new Img(W, 26).each((x, y) => { const t = 16 + (fbm(x / 22, 1, 511, 3) - .5) * 15; return y > t + 5 || (y > t - 9 && noise(x / 2.2, y / 1.3, 512) + noise(x / 7, 9, 513) * .5 < (y - t + 10) / 14) ? (noise(x / 3, y / 2, 514) > .72 && y < t + 4 ? '#3d93da' : '#1f74c5') : null; });
// Banco de nubes que termina en el color exacto de la página
export function bancoNubes(papel = '#f4f4f2') {
  const m = new Img(W, 74), r = rng(521), a = [], b = []; for (let x = -8; x < W + 14; x += 12 + r() * 16) a.push([x, 46 + r() * 8, 13 + r() * 13]); for (let x = -8; x < W + 14; x += 12 + r() * 14) b.push([x, 66 + r() * 5, 12 + r() * 9]);
  cloud(m, a, NUBE.slice(0, 5), 522); cloud(m, b, ['#cfe4ee', '#e0ecef', '#ecf1f0', papel, papel], 523);
  return m.each((x, y) => y > 63 + noise(x / 4, 1, 524) * 5 ? papel : null);
}
export function pastoPie() {
  const m = new Img(W, 44), r = rng(531), n = V.pasto;
  m.each((x, y) => { const t = 19 + (fbm(x / 28, 1, 532, 3) - .5) * 13; return y > t ? pick(n.slice(1), .5 + (fbm(x / 13, y / 5, 533) - .5) * 1.1 - (y - t) / 90) : null; });
  for (let i = 0; i < 830; i++) tuft(m, r() * W, 20 + r() * 24, 3 + r() * 7, n[1 + Math.floor(r() * 6)], r);
  for (let i = 0; i < 34; i++) flor(m, Math.round(r() * W), Math.round(13 + r() * 24), Math.floor(r() * 3));
  return m;
}
export function mariposa() { const m = new Img(18, 8), c = { a: '#fff3c9', b: '#f0a24a', n: '#4a3328' }; m.sprite(['aa...aa', 'aba.aba', 'aabnbaa', '.aanaa.', '.ab.ba.', '..a.a..'], c, 1, 1); m.sprite(['..a.a..', '..ana..', '..bnb..', '..ana..', '..b.b..'], c, 10, 1); return m; }
export function hojaCae() { const m = new Img(5, 4); m.sprite(['..aab', '.abb.', 'cbb..', 'c....'], { a: '#c3db67', b: '#8fc14e', c: '#4b8d4b' }, 0, 0); return m; }
// Una planta en tres momentos, para «Cómo empezar»
export function planta(k) {
  const m = new Img(40, 48), r = rng(600 + k), n = V.pasto, t = ['#2f6c45', '#4b8d4b', '#86bb52'];
  m.each((x, y) => { const d = Math.hypot((x - 20) / 17, (y - 41) / 4.5); return d < 1 ? (y < 40 ? '#7e5b41' : '#4a3328') : null; });
  const hj = (x, y, s, w) => { for (let i = 0; i < w; i++) { const u = Math.round(Math.sin(i / w * 3.1) * 2.4); for (let j = 0; j <= u; j++) m.set(x + s * i, y - Math.round(i * .45) + j, j ? t[1] : t[2]); } };
  const tallo = [0, 30, 14][k]; if (k) for (let y = 40; y > tallo; y--) { m.set(20 + (y < 24 ? 1 : 0), y, t[1]); if (k === 2) m.set(19 + (y < 24 ? 1 : 0), y, t[0]); }
  if (k === 0) { m.rect(18, 34, 5, 4, '#d8b582').rect(19, 33, 3, 1, '#fde08c').rect(18, 37, 5, 1, '#9b7450'); }
  if (k === 1) { hj(20, 32, 1, 8); hj(20, 33, -1, 7); }
  if (k === 2) { hj(21, 33, 1, 10); hj(19, 30, -1, 9); m.each((x, y) => { const dx = x - 21, dy = y - 11, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), q = 7.6 + Math.cos(a * 9) * 2.1; return d < 3.6 ? (dx + dy < -1 ? '#92654a' : '#5a3a2a') : d < q ? (d > q - 1.6 && dy > 1 ? '#e6a628' : dx + dy < 0 ? '#ffe066' : '#ffd84a') : null; }); }
  for (let i = 0; i < 26; i++) { const x = 3 + r() * 34; if (Math.abs(x - 20) > 7 || r() > .8) tuft(m, x, 44 + r() * 2, 2 + r() * 5, n[1 + Math.floor(r() * 5)], r); }
  return m;
}
// Adorno del separador entre secciones (dibujo del cliente, 59×23)
export const adorno = () => new Img(59, 23).sprite([
  '......................................###..................',
  '.....................................###...................',
  '....................................###....................',
  '....................................###....................',
  '........................#####.......###...........######...',
  '...###...............#########..##...##..........##....##..',
  '..#####............#####....###.####.###........##......##.',
  '.###..#...........#.##.........#.####.##........#...##...##',
  '###............#.#.##....##......####.###.......#..####...#',
  '###...##......#.##.#.....##..###..####.##.......#..####...#',
  '###..##......##.#.#....#....######..#####.......##..#.#...#',
  '###..###....###.#.#........#########.###.........##..##..##',
  '###...#######..##.##.####..##....######.##........####...#.',
  '####...##..##..##...######.#.......###.####.............##.',
  '.####....###...##..##...###............#####...........##..',
  '..#########....##..#.....###............#######......###...',
  '....#####......##.........##..............#############....',
  '...............###...##...##.................########......',
  '................##....##..##...............................',
  '................###..###.###...............................',
  '.................######.###................................',
  '..................###..###.................................',
  '...................######..................................',
], { '#': '#7f8680' }, 0, 0);
export { V, NUBE, pick };
