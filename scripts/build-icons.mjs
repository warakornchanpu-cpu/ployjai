import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');

function walk(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walk(full));
    else if (/\.(jsx|js)$/.test(entry.name) && entry.name !== 'iconifyBundle.js') out.push(full);
  }
  return out;
}

const iconIds = new Set();
const regex = /['"`](solar:[a-z0-9-]+)['"`]/g;
for (const file of walk(srcDir)) {
  const code = fs.readFileSync(file, 'utf8');
  for (const match of code.matchAll(regex)) {
    iconIds.add(match[1]);
  }
}

const solar = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/@iconify-json/solar/icons.json'), 'utf8'));
const icons = {};
for (const fullId of [...iconIds].sort()) {
  const name = fullId.slice('solar:'.length);
  const iconData = solar?.icons?.[name];
  if (!iconData) throw new Error(`Missing Iconify icon: ${fullId}`);
  icons[name] = iconData;
}

const outCode = `// Pre-bundled Iconify solar bold-duotone icon subset for instant 0ms rendering.
import { addCollection } from '@iconify/react';

const COLLECTIONS = ${JSON.stringify([{ prefix: 'solar', width: solar.width || 24, height: solar.height || 24, icons }], null, 2)};

for (const col of COLLECTIONS) {
  addCollection(col);
}

export const REGISTERED_ICON_COUNT = ${iconIds.size};
`;

fs.writeFileSync(path.join(srcDir, 'services/iconifyBundle.js'), outCode, 'utf8');
console.log(`Bundled ${iconIds.size} verified Solar icons.`);
