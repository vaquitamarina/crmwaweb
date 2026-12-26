// Utilidades mínimas de pixel art: lienzo RGBA, ruido, formas sombreadas y PNG indexado. Sin dependencias.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function rng(s) { return () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, s = 1) {
  const xi = Math.floor(x), yi = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi);
  return lerp(lerp(h2(xi, yi, s), h2(xi + 1, yi, s), u), lerp(h2(xi, yi + 1, s), h2(xi + 1, yi + 1, s), u), v);
}
export const fbm = (x, y, s = 1, o = 4) => { let a = .5, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * noise(x, y, s + i); n += a; a /= 2; x *= 2; y *= 2; } return t / n; };
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B[(y & 3) * 4 + (x & 3)] + .5) / 16 - .5;

export class Img {
  constructor(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint8Array(w * h * 4); }
  set(x, y, c, a = 255) { x = Math.round(x) - this.ox; y = Math.round(y) - this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return; const i = (y * this.w + x) * 4, k = typeof c === 'string' ? hex(c) : c; this.d[i] = k[0]; this.d[i + 1] = k[1]; this.d[i + 2] = k[2]; this.d[i + 3] = a; }
  get(x, y) { x -= this.ox; y -= this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0]; const i = (y * this.w + x) * 4; return [...this.d.subarray(i, i + 4)]; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  each(f) { for (let y = this.oy; y < this.oy + this.h; y++) for (let x = this.ox; x < this.ox + this.w; x++) { const c = f(x, y); if (c) this.set(x, y, c); } return this; }
  draw(src, ox = 0, oy = 0) { for (let y = src.oy; y < src.oy + src.h; y++) for (let x = src.ox; x < src.ox + src.w; x++) { const c = src.get(x, y); if (c[3]) this.set(x + ox, y + oy, c); } return this; }
  crop(x, y, w, h) { const o = new Img(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = this.get(x + i, y + j); if (c[3]) o.set(i, j, c); } return o; }
  map(f) { for (let y = this.oy; y < this.oy + this.h; y++) for (let x = this.ox; x < this.ox + this.w; x++) { const c = this.get(x, y); if (c[3]) this.set(x, y, f(c, x, y)); } return this; }
  // sprite escrito a mano: filas de texto, un carácter por píxel
  sprite(rows, pal, ox, oy) { rows.forEach((r, y) => [...r].forEach((ch, x) => pal[ch] && this.set(ox + x, oy + y, pal[ch]))); return this; }
  line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.set(lerp(x0, x1, i / n), lerp(y0, y1, i / n), c); return this; }
  poly(p, c) { for (let y = this.oy; y < this.oy + this.h; y++) for (let x = this.ox; x < this.ox + this.w; x++) if (inside(p, x + .01, y + .01)) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  save(path) {
    const seen = new Map(), idx = new Uint8Array(this.w * this.h); let ok = true;
    for (let i = 0; i < idx.length && ok; i++) { const o = i * 4, a = this.d[o + 3], k = a ? (this.d[o] << 16 | this.d[o + 1] << 8 | this.d[o + 2]) + a * 16777216 : 0; if (!seen.has(k)) { if (seen.size === 256) ok = false; else seen.set(k, seen.size); } idx[i] = seen.get(k); }
    if (!ok) throw new Error(path + ': más de 256 colores');
    const raw = Buffer.alloc(this.h * (this.w + 1)); for (let y = 0; y < this.h; y++) raw.set(idx.subarray(y * this.w, (y + 1) * this.w), y * (this.w + 1) + 1);
    const pal = Buffer.alloc(seen.size * 3), tr = Buffer.alloc(seen.size); let n = 0;
    for (const k of seen.keys()) { const a = Math.floor(k / 16777216), v = k % 16777216; pal[n * 3] = v >> 16; pal[n * 3 + 1] = v >> 8 & 255; pal[n * 3 + 2] = v & 255; tr[n++] = a; }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(this.w, 0); ihdr.writeUInt32BE(this.h, 4); ihdr.set([8, 3, 0, 0, 0], 8);
    const out = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('PLTE', pal), chunk('tRNS', tr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
    writeFileSync(path, out); console.log(path.split('/').pop().padEnd(26), `${this.w}×${this.h}`, seen.size + ' col', (out.length / 1024).toFixed(1) + ' KB');
  }
}
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0 >>> 0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
function chunk(t, d) { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }
export const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };

// Luz de la tarde: arriba a la izquierda
const L = [-.55, -.68, .48];
const luz = (nx, ny) => nx * L[0] + ny * L[1] + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * L[2];

// Extremidad: cápsula con radio variable y volumen. ramp va de oscuro a claro.
export function limb(img, x0, y0, r0, x1, y1, r1, ramp, o = {}) {
  const m = Math.max(r0, r1) + 1, n = ramp.length;
  for (let y = Math.floor(Math.min(y0, y1) - m); y <= Math.max(y0, y1) + m; y++) for (let x = Math.floor(Math.min(x0, x1) - m); x <= Math.max(x0, x1) + m; x++) {
    const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)), r = lerp(r0, r1, t);
    const nx = (x - x0 - dx * t) / r, ny = (y - y0 - dy * t) / r, d = Math.hypot(nx, ny);
    if (d > 1 || o.clip && !o.clip(x, y)) continue;
    const l = luz(nx * .95, ny * .95);
    let k = Math.floor(lerp(1, n, clamp(l * .62 + .4 + (o.b || 0)))); k = clamp(k, 1, n - 1);
    if (d > 1 - 1.05 / r) k = l > .35 ? Math.max(1, k - 1) : 0;
    img.set(x, y, ramp[k]);
  }
}

// Nubes: esferas con luz, cuantizadas a pocos tonos
export function cloud(img, circles, ramp, seed = 1) {
  const r = rng(seed), all = [];
  for (const [x, y, R] of circles) { all.push([x, y, R, 0]); for (let i = 0; i < R * .8; i++) { const a = -Math.PI * r(), q = R * (.28 + r() * .26), k = R * (.45 + r() * .5); all.push([x + Math.cos(a) * k, y + Math.sin(a) * k, q, R * .55 * r()]); } }
  const base = Math.max(...circles.map(c => c[1] + c[2] * .45));
  img.each((x, y) => {
    let z = -1e9, l = 0;
    for (const [cx, cy, R, o] of all) { const nx = (x - cx) / R, ny = (y - cy) / R, d = nx * nx + ny * ny; if (d < 1) { const h = Math.sqrt(1 - d) * R + o; if (h > z) { z = h; l = luz(nx, ny); } } }
    if (z < -1e8 || y > base + (noise(x / 9, 3, seed) - .5) * 7) return;
    const v = l * .55 + .42 + (base - y) / (base * 1.1) * .28 + (fbm(x / 13, y / 9, seed) - .5) * .35 + bayer(x, y) * .045;
    return ramp[Math.floor(clamp(v, 0, .999) * ramp.length)];
  });
}

const HOJA = [[[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 1], [1, 0], [2, 1]], [[0, 0], [0, 1], [1, 1], [-1, 0]], [[0, 0], [1, 0], [2, 1], [1, 1], [0, 1]]];
// Follaje: racimos [x, y, radio, luz] pintados de atrás hacia adelante, hoja por hoja
export function foliage(img, blobs, ramp, seed = 1, dens = .3, only) {
  const r = rng(seed), n = ramp.length;
  for (const [cx, cy, R, b = 0] of blobs) {
    const hojas = [];
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y) / R; if (d < .86 + (noise((cx + x) / 4, (cy + y) / 4, seed) - .5) * .3 && (!only || only(cx + x, cy + y))) img.set(cx + x, cy + y, ramp[clamp(Math.floor((luz(x / R * .9, y / R * .9) * .3 + .1 + b * .5) * n), 0, n - 3)]); }
    for (let i = 0; i < R * R * Math.PI * dens; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1.05, nx = Math.cos(a) * d, ny = Math.sin(a) * d; hojas.push([cx + nx * R, cy + ny * R, luz(clamp(nx, -1, 1) * .95, clamp(ny, -1, 1) * .95) * .5 + .34 + b + (r() - .5) * .3]); }
    hojas.sort((p, q) => p[2] - q[2]);
    for (const [x, y, l] of hojas) { if (only && !only(x, y)) continue; const c = ramp[clamp(Math.floor(l * n), 0, n - 1)]; for (const [dx, dy] of HOJA[Math.floor(r() * 5)]) img.set(Math.round(x) + dx, Math.round(y) + dy, c); }
  }
}
