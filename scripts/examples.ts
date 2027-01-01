/** Draws the pictures of the examples page.  npm run examples */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { drawOgImage } from '../src/png.js';
import type { CardRequest } from '../src/og/index.js';

const LIST: [string, CardRequest][] = [
  ['travel-guide', { title: '48 hours in Lisbon', subtitle: 'What to see first, and where to eat', site: 'hello.com', variant: 1 }],
  ['recipe', { title: 'Sourdough starter for complete beginners', subtitle: 'Flour, water and seven days', site: 'hello.com' }],
  ['software-release', { title: 'Version 4 is here: faster builds, smaller bundles', subtitle: 'Everything that changed', site: 'hello.com', prompt: 'futuristic, dark blue' }],
  ['personal-finance', { title: 'How to save your first 1,000', subtitle: 'A plan for a small salary', site: 'hello.com', variant: 2 }],
  ['security', { title: 'Two-factor login, explained in five minutes', site: 'hello.com', topic: 'security', prompt: 'serious, dark' }],
  ['running', { title: 'Your first 10K: an eight-week running plan', subtitle: 'Three runs a week', site: 'hello.com', prompt: 'bold, orange' }],
  ['online-course', { title: 'Learn statistics without the headache', subtitle: 'Free course, 12 lessons', site: 'hello.com', variant: 1 }],
  ['dog-care', { title: 'How to trim a nervous dog\'s nails', subtitle: 'Slowly, and with treats', site: 'hello.com', prompt: 'playful' }],
  ['house-plants', { title: 'Seven house plants that survive low light', site: 'hello.com', prompt: 'calm, forest green' }],
  ['podcast', { title: 'The songs that changed a decade', subtitle: 'Episode 12', site: 'hello.com', prompt: 'premium, purple', variant: 3 }],
  ['arabic', { title: 'كيف تكتب عنوانًا يقرأه الناس', site: 'hello.com', topic: 'education', prompt: 'warm' }],
  ['hindi', { title: 'घर पर बनाएं ताज़ी रोटी', site: 'hello.com', topic: 'food', prompt: 'warm, terracotta' }],
];
const root = path.join(import.meta.dirname, '..'); const out = path.join(root, 'public/examples'); mkdirSync(out, { recursive: true });
const rows = await Promise.all(LIST.map(async ([name, req]) => {
  const { png, card } = await drawOgImage(req); const file = `${name}-og-image`;
  await sharp(png).webp({ quality: 88 }).toFile(path.join(out, `${file}.webp`));
  return { file, title: req.title, prompt: req.prompt ?? '', topic: card.topic, chosen: req.topic ? 'chosen by hand' : 'picked by the model', mood: card.mood, alt: card.alt };
}));
writeFileSync(path.join(root, 'src/site/examples.json'), `${JSON.stringify(rows, null, 1)}\n`);
console.log(rows.map((r) => `${r.file}: ${r.topic}, ${r.mood}`).join('\n'));
