// Generates PWA icons (obsidian background + gold disc, on-brand) as PNGs
// using only Node built-ins (zlib for DEFLATE, a small CRC32 for chunks).
// Run: node scripts/gen-icons.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // raw data with filter byte 0 per scanline
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}
// Colors
const BG = [7, 7, 10]; // obsidian
const GOLD_TOP = [247, 217, 139]; // #f7d98b
const GOLD_BOT = [184, 137, 59]; // #b8893b

function render(size, discRatio) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const r = size * discRatio;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      // background + faint radial glow
      const glow = Math.max(0, 1 - dist / (size * 0.55)) * 0.18;
      let R = lerp(BG[0], GOLD_TOP[0], glow * 0.4);
      let G = lerp(BG[1], GOLD_TOP[1], glow * 0.4);
      let B = lerp(BG[2], GOLD_TOP[2], glow * 0.4);
      if (dist <= r) {
        // vertical gold gradient inside the disc, soft edge
        const t = (y - (cy - r)) / (2 * r);
        const edge = Math.min(1, (r - dist) / (size * 0.03)); // antialias edge
        const gr = lerp(GOLD_TOP[0], GOLD_BOT[0], t);
        const gg = lerp(GOLD_TOP[1], GOLD_BOT[1], t);
        const gb = lerp(GOLD_TOP[2], GOLD_BOT[2], t);
        R = lerp(R, gr, edge);
        G = lerp(G, gg, edge);
        B = lerp(B, gb, edge);
      }
      rgba[i] = R;
      rgba[i + 1] = G;
      rgba[i + 2] = B;
      rgba[i + 3] = 255;
    }
  }
  return encodePNG(size, size, rgba);
}

writeFileSync(join(outDir, "icon-192.png"), render(192, 0.34));
writeFileSync(join(outDir, "icon-512.png"), render(512, 0.34));
// Maskable needs a safe zone — smaller disc with more padding.
writeFileSync(join(outDir, "icon-maskable-512.png"), render(512, 0.26));
console.log("Generated icons in public/icons/");
