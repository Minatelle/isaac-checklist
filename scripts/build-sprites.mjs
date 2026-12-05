// Packs src/icons/<folder>/*.webp into sprite sheets. Runs before every build; run `npm run sprites` for `npm start`.
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const ICONS = 'src/icons';
const OUT = 'src/assets/sprites';
const DATA = 'src/app/pages/checklist';
const MAP = `${DATA}/sprite-map.json`;
const GAP = 2; // transparent gutter so scaled icons don't bleed into neighbours

// Achievement icons get one sheet per tab, so a visit only downloads the tab it opens.
const TABS = await Promise.all(
  [
    ['regular', 'checklist-data'],
    ['tainted', 'checklist-tainted-data'],
    ['challenges', 'checklist-challenges-data']
  ].map(async ([tab, file]) => {
    const { achievements } = JSON.parse(await readFile(`${DATA}/${file}.json`, 'utf8'));
    return [tab, new Set(achievements.flatMap(a => a.unlocks.map(u => u.icon)))];
  })
);

function splitByTab(images) {
  const groups = new Map(TABS.map(([tab]) => [tab, []]));
  for (const image of images) {
    // Icons no tab references yet go with the first one.
    const [tab] = TABS.find(([, icons]) => icons.has(image.name)) ?? TABS[0];
    groups.get(tab).push(image);
  }
  return [...groups].filter(([, group]) => group.length);
}

async function buildSheet(sheetName, images) {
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
  await writeFile(`${OUT}/${sheetName}.webp`, sheet);

  // The hash busts the 7-day browser cache whenever the sheet changes.
  const hash = createHash('sha256').update(sheet).digest('hex').slice(0, 8);
  console.log(`${sheetName}: ${images.length} icons, ${width}x${height}, ${sheet.length} bytes`);
  return { url: `/assets/sprites/${sheetName}.webp?v=${hash}`, width, height, icons };
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const map = {};
const entries = await readdir(ICONS, { withFileTypes: true });

for (const folder of entries.filter(e => e.isDirectory()).map(e => e.name).sort()) {
  const files = (await readdir(`${ICONS}/${folder}`)).filter(f => f.endsWith('.webp')).sort();
  const images = await Promise.all(
    files.map(async file => {
      const input = `${ICONS}/${folder}/${file}`;
      const { width, height } = await sharp(input).metadata();
      return { name: file.slice(0, -'.webp'.length), input, width, height };
    })
  );

  const groups = folder === 'achievements' ? splitByTab(images) : [['', images]];
  map[folder] = [];
  for (const [tab, group] of groups) {
    map[folder].push(await buildSheet(tab ? `${folder}-${tab}` : folder, group));
  }
}

await writeFile(MAP, JSON.stringify(map) + '\n');
