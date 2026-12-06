// Shrinks PNG and JPEG files in place.
//
// Screenshots straight from a browser are full-color PNG files, often 3x larger
// than they need to be. Large images slow page loads and grow the build
// output, which has pushed a Vercel function past its 250MB size limit.
//
// Usage: node scripts/optimize-images.mjs <file>...
// Palette PNG files are skipped, and a file is only rewritten when the result is at
// least MIN_SAVINGS smaller, so running it again leaves optimized images alone.

import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const MIN_SAVINGS = 0.1;

const encoders = {
  // 256-color palette via libimagequant, like pngquant. Screenshots of UI
  // have few colors, so this keeps text and edges sharp.
  '.png': input =>
    sharp(input).png({palette: true, quality: 90, effort: 10, compressionLevel: 9}),
  '.jpg': input => sharp(input).jpeg({quality: 85, mozjpeg: true}),
  '.jpeg': input => sharp(input).jpeg({quality: 85, mozjpeg: true}),
};

const files = process.argv
  .slice(2)
  .filter(file => path.extname(file).toLowerCase() in encoders);

let saved = 0;
for (const file of files) {
  const input = await readFile(file);
  const ext = path.extname(file).toLowerCase();
  // Quantizing a palette PNG again only loses more detail.
  if (ext === '.png' && (await sharp(input).metadata()).isPalette) {
    continue;
  }
  const output = await encoders[ext](input).toBuffer();
  if (output.length > input.length * (1 - MIN_SAVINGS)) {
    continue;
  }
  await writeFile(file, output);
  saved += input.length - output.length;
  const kb = bytes => `${Math.round(bytes / 1024)}KB`;
  console.log(`${file}: ${kb(input.length)} -> ${kb(output.length)}`);
}

if (saved > 0) {
  console.log(`Saved ${(saved / 1024 / 1024).toFixed(2)}MB`);
}
