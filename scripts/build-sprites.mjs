// Packs src/assets/icons/<folder>/*.webp into one sprite per folder. Run `npm run sprites` after changing icons.
import { createHash } from 'node:crypto';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const ICONS = 'src/assets/icons';
const OUT = 'src/assets/sprites';
const MAP = 'src/app/pages/checklist/sprite-map.json';
const GAP = 2; // transparent gutter so scaled icons don't bleed into neighbours

await mkdir(OUT, { recursive: true });
const map = {};

for (const folder of (await readdir(ICONS)).sort()) {
  const files = (await readdir(`${ICONS}/${folder}`)).filter(f => f.endsWith('.webp')).sort();
  const images = await Promise.all(
    files.map(async file => {
      const input = `${ICONS}/${folder}/${file}`;
      const { width, height } = await sharp(input).metadata();
      return { name: file.slice(0, -'.webp'.length), input, width, height };
    })
  );

  const cellW = Math.max(...images.map(i => i.width)) + GAP;
  const cellH = Math.max(...images.map(i => i.height)) + GAP;
  const columns = Math.ceil(Math.sqrt(images.length));
  const width = columns * cellW;
  const height = Math.ceil(images.length / columns) * cellH;
  const icons = {};
  const layers = images.map((image, index) => {
    const left = (index % columns) * cellW;
    const top = Math.floor(index / columns) * cellH;
    icons[image.name] = [left, top, image.width, image.height];
    return { input: image.input, left, top };
  });

  const sheet = await sharp({ create: { width, height, channels: 4, background: '#0000' } })
    .composite(layers)
    .webp({ lossless: true })
    .toBuffer();
  await writeFile(`${OUT}/${folder}.webp`, sheet);

  // The hash busts the 7-day browser cache whenever the sheet changes.
  const hash = createHash('sha256').update(sheet).digest('hex').slice(0, 8);
  map[folder] = { url: `/assets/sprites/${folder}.webp?v=${hash}`, width, height, icons };
  console.log(`${folder}: ${images.length} icons, ${width}x${height}, ${sheet.length} bytes`);
}

await writeFile(MAP, JSON.stringify(map) + '\n');
