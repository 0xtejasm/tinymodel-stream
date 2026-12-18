// Write public/favicon.ico from the committed 192px PNG.
//
// Browsers and crawlers still ask for /favicon.ico even when the page declares
// an SVG icon. Serving a real file stops that request from being a 404.
// An ICO may contain a PNG payload since Windows Vista, and every browser we
// support accepts it; this avoids an image-conversion dependency.
//
//   node scripts/favicon.mjs
import { readFile, writeFile } from 'node:fs/promises';

const source = new URL('../public/icon-192.png', import.meta.url);
const target = new URL('../public/favicon.ico', import.meta.url);

const png = await readFile(source);
if (png.readUInt32BE(0) !== 0x89504e47) {
  throw new Error('icon-192.png is not a PNG');
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width > 255 || height > 255) {
  throw new Error(`ICO entry cannot describe ${width}×${height}; use a 256px-or-smaller image`);
}

const header = Buffer.alloc(6 + 16);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
header.writeUInt8(width, 6);
header.writeUInt8(height, 7);
header.writeUInt8(0, 8); // palette size
header.writeUInt8(0, 9); // reserved
header.writeUInt16LE(1, 10); // colour planes
header.writeUInt16LE(32, 12); // bits per pixel
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(header.length, 18);

await writeFile(target, Buffer.concat([header, png]));
console.log(`favicon: wrote ${width}×${height} ico from icon-192.png (${header.length + png.length} bytes)`);
