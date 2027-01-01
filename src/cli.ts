/** Makes an Open Graph image from the command line.  npm run make -- "48 hours in Lisbon" --out lisbon.png */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { CONFIG, edit, isHex, LAYOUTS, SIZES, STYLES, TOPICS, type CardRequest } from './og/index.js';
import { drawOgImage, pictureFile } from './png.js';

const HELP = `
Make an Open Graph image from a title. It runs on this computer.

  npm run make -- "<title>" [options]

  --out <file>         .png or .svg (default og-image.png)
  --subtitle <text>    Line under the title
  --site <name>        Shown at the bottom, for example hello.com
  --prompt <text>      How it should look: "calm, dark blue"
  --edit <text>        A change in your own words: "bigger title, text in the middle"
  --size <name>        ${Object.entries(SIZES).map(([k, [w, h]]) => `${k} ${w}x${h}`).join(', ')}
  --variant <n>        Another design for the same words: 0, 1, 2, 3 ...
  --layout <name>      ${LAYOUTS.join(', ')}
  --style <name>       ${Object.keys(STYLES).join(', ')}
  --topic <name>       ${TOPICS.join(', ')}
  --mood <name>        ${CONFIG.moods.join(', ')}
  --colour <#hex>      Main colour
  --logo <file>, --photo <file>, --font <file.ttf>
  --dark, --light, --no-icon, --transparent
`;
const text = { type: 'string' } as const, flag = { type: 'boolean' } as const;

async function main(): Promise<void> {
  const { values: v, positionals } = parseArgs({ allowPositionals: true, options: {
    out: { ...text, default: 'og-image.png' }, subtitle: text, site: text, prompt: text, edit: text, size: text, variant: text, layout: text, style: text, topic: text, mood: text, colour: text, logo: text, photo: text, font: text,
    dark: flag, light: flag, 'no-icon': flag, transparent: flag, help: flag,
  } });
  const title = positionals.join(' ').trim(); if (v.help || !title) { console.log(HELP); if (!v.help) process.exitCode = 1; return; }
  const one = <T extends string>(name: string, value: string | undefined, all: readonly T[]): T | undefined => { if (value !== undefined && !all.includes(value as T)) throw new Error(`--${name} must be one of: ${all.join(', ')}`); return value as T | undefined; };
  if (v.colour && !isHex(v.colour)) throw new Error('--colour must look like #1a73e8');
  if (v.variant !== undefined && !/^\d{1,4}$/.test(v.variant)) throw new Error('--variant must be a whole number up to 9999');
  let req: CardRequest = {
    title, subtitle: v.subtitle, site: v.site, prompt: v.prompt, colour: v.colour, variant: v.variant ? Number(v.variant) : undefined,
    size: one('size', v.size, Object.keys(SIZES) as (keyof typeof SIZES)[]), layout: one('layout', v.layout, LAYOUTS), style: one('style', v.style, Object.keys(STYLES) as (keyof typeof STYLES)[]),
    topic: one('topic', v.topic, TOPICS), mood: one('mood', v.mood, CONFIG.moods), dark: v.dark ? true : v.light ? false : undefined, icon: v['no-icon'] ? false : undefined, transparent: v.transparent,
    logo: v.logo ? await pictureFile(v.logo) : undefined, photo: v.photo ? await pictureFile(v.photo) : undefined,
  };
  if (v.edit) { const e = edit(req, v.edit); if (!e.done.length) throw new Error(`Could not understand "${v.edit}". Try: darker, bigger title, text in the middle, square, mountains, dark green.`); req = e.request; }
  const kind = path.extname(v.out).toLowerCase(); if (kind !== '.png' && kind !== '.svg') throw new Error('--out must end in .png or .svg');
  const { png, svg, card } = await drawOgImage(req, { fonts: v.font ? [v.font] : [] });
  await writeFile(v.out, kind === '.svg' ? svg : png);
  console.log(`${v.out}  ${card.width} x ${card.height}, topic: ${card.topic}, feeling: ${card.mood}\nalt text: ${card.alt}`);
}
main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
