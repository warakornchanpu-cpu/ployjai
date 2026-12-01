import fs from 'node:fs';
import path from 'node:path';

const root = 'C:/Users/warak/.gemini/antigravity/scratch/ployjai';
const srcDir = path.join(root, 'src');

function walk(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walk(full));
    else if (/\.(jsx|js)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const iconIds = new Set();
const regex = /['"`]((?:solar|ri|logos):[a-z0-9-]+)['"`]/g;
for (const file of walk(srcDir)) {
  const code = fs.readFileSync(file, 'utf8');
  for (const match of code.matchAll(regex)) {
    iconIds.add(match[1]);
  }
}

const sets = {
  solar: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/@iconify-json/solar/icons.json'), 'utf8')),
  ri: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/@iconify-json/ri/icons.json'), 'utf8')),
  logos: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/@iconify-json/logos/icons.json'), 'utf8')),
};

const grouped = {};
for (const fullId of [...iconIds].sort()) {
  const [prefix, name] = fullId.split(':');
  const setData = sets[prefix];
  const iconData = setData?.icons?.[name];
  if (!iconData) {
    throw new Error(`Missing Iconify icon: ${fullId}`);
  }
  if (!grouped[prefix]) {
    grouped[prefix] = {
      prefix,
      width: setData.width || 24,
      height: setData.height || 24,
      icons: {},
    };
  }
  grouped[prefix].icons[name] = iconData;
}

const outCode = `// Pre-bundled Iconify icon subset from https://icon-sets.iconify.design/ (solar bold-duotone, ri, logos) for instant 0ms rendering.
import { addCollection } from '@iconify/react';

const COLLECTIONS = ${JSON.stringify(Object.values(grouped), null, 2)};

for (const col of COLLECTIONS) {
  addCollection(col);
}

export const REGISTERED_ICON_COUNT = ${iconIds.size};
`;

fs.writeFileSync(path.join(srcDir, 'services/iconifyBundle.js'), outCode, 'utf8');
console.log(`Bundled ${iconIds.size} verified Iconify icons:`, [...iconIds].join(', '));
