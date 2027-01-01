/** Packs model/ into src/og/weights.ts, so the browser and Node.js load the model the same way. Runs after npm install. */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const config = JSON.stringify(JSON.parse(readFileSync(path.join(root, 'model/config.json'), 'utf8')));
const weights = readFileSync(path.join(root, 'model/sightline-og.bin')).toString('base64');
writeFileSync(path.join(root, 'src/og/weights.ts'), `/* Written by scripts/weights.ts from model/. Do not edit. */
export const CONFIG: { name: string; version: string; topics: string[]; moods: string[]; buckets: number; dim: number; tensors: Record<string, { shape: number[]; scale: number; offset: number }> } = ${config};
export const WEIGHTS = '${weights}';
`);
console.log(`src/og/weights.ts, ${Math.round(weights.length / 1024)} KB`);
