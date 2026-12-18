// Gera os ícones do PWA da Texas Barbearia — tema preto/branco (da logo)
// Uso: node scripts/gen-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- PNG mínimo (RGBA 8-bit) ----------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(w, h, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Desenho: logo Texas em P&B ----------
// Círculo preto + anel branco + "T" branco + navalhas cruzadas discretas
function drawIcon(size, { safe = 1 } = {}) {
  const S = size;
  const px = Buffer.alloc(S * S * 4);
  const cx = S / 2;
  const cy = S / 2;

  const set = (x, y, r, g, b, a = 255) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= S || y >= S) return;
    const i = (y * S + x) * 4;
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
    px[i + 3] = a;
  };

  // 1. Fundo preto (full-bleed — obrigatório pro maskable)
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) set(x, y, 10, 10, 10);

  // safe < 1 → encolhe o desenho (zona segura do maskable = 80% do canvas)
  const R = (S / 2) * 0.88 * safe;

  // 2. Disco preto fosco levemente mais claro (centro da logo)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= R) set(x, y, 18, 18, 18);
    }
  }

  // 3. Anel branco (borda do medalhão)
  const ringW = Math.max(2, S * 0.035);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= R && d > R - ringW) set(x, y, 245, 245, 245);
    }
  }

  // 4. Navalhas cruzadas (dois "X" finos atrás do T) — cinza (T precisa destacar)
  const razorLen = R * 0.86;
  const razorThick = Math.max(2, S * 0.022);
  const drawBar = (angle) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const half = razorLen / 2;
    for (let t = -half; t <= half; t += 0.25) {
      for (let o = -razorThick / 2; o <= razorThick / 2; o += 0.25) {
        const x = cx + t * cos - o * sin;
        const y = cy + t * sin + o * cos;
        if (Math.hypot(x - cx, y - cy) <= R - ringW - 1) set(x, y, 140, 140, 140);
      }
    }
  };
  drawBar(Math.PI / 4); // \
  drawBar(-Math.PI / 4); // /

  // 5. Letra "T" branca por cima (barras retas, bem marcada)
  const tW = R * 0.70;       // largura da barra de cima
  const tH = R * 0.16;       // espessura
  const tStem = R * 0.19;    // espessura do haste
  const tH2 = R * 0.72;      // altura total
  const x0 = cx - tW / 2;
  const y0 = cy - tH2 / 2;
  for (let y = y0; y < y0 + tH; y++)
    for (let x = x0; x < x0 + tW; x++) set(x, y, 255, 255, 255);
  for (let y = y0; y < y0 + tH2; y++)
    for (let x = cx - tStem / 2; x < cx + tStem / 2; x++) set(x, y, 255, 255, 255);

  return encodePNG(S, S, px);
}

const targets = [
  ['public/icons/icon-192.png', 192, {}],
  ['public/icons/icon-512.png', 512, {}],
  ['public/icons/icon-maskable-512.png', 512, { safe: 0.78 }],
  ['public/icons/apple-touch-icon.png', 180, {}],
];

for (const [rel, size, opts] of targets) {
  const out = join(root, rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, drawIcon(size, opts));
  console.log('ok', rel, `${size}x${size}`);
}
