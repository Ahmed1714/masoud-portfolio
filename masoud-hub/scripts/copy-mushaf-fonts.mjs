// Copies the KFGQPC V4 page fonts (published by QUL, redistributed unmodified by
// @tlawat/mushaf-fonts-qpc-v4) into public/ so they ship inside the app and work offline.
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules/@tlawat/mushaf-fonts-qpc-v4/fonts');
const dst = join(root, 'public/mushaf/fonts');
if (!existsSync(src)) throw new Error('Run npm install first: @tlawat/mushaf-fonts-qpc-v4 is missing');
mkdirSync(dst, { recursive: true });
let n = 0;
for (const f of readdirSync(src)) if (f.endsWith('.woff2')) (cpSync(join(src, f), join(dst, f)), n++);
if (n !== 604) throw new Error(`expected 604 page fonts, found ${n}`);
console.log(`mushaf fonts: ${n} page fonts copied`);
