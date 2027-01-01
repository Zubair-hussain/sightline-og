/** The picture maker on the website and in the Hugging Face Space. */
import { edit, isHex, makeCard, read, SIZES, TOPICS, toSvg, type Card, type CardRequest, type SizeName } from '../og/index.js';
import { browserMeasure, drawCard, fontsReady } from '../og/browser.js';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('card'); const status = $('status'); const size = $<HTMLSelectElement>('size'); const topic = $<HTMLSelectElement>('topic');
const FIELDS = ['title', 'subtitle', 'site', 'prompt'] as const;
const NAMES: Record<SizeName, string> = { og: 'Open Graph', x: 'X', linkedin: 'LinkedIn', square: 'Square', portrait: 'Portrait', story: 'Story', pinterest: 'Pinterest' };

for (const [name, [w, h]] of Object.entries(SIZES)) size.add(new Option(`${NAMES[name as SizeName]} (${w} x ${h})`, name));
for (const name of [...TOPICS].sort()) topic.add(new Option(name === 'ai' ? 'AI' : name[0]!.toUpperCase() + name.slice(1), name));

let req: CardRequest = { title: '' }; let past: CardRequest[] = []; let card: Card; let measure: ReturnType<typeof browserMeasure>; let turn = 0;

function readFields(): void {
  for (const f of FIELDS) req = { ...req, [f]: $<HTMLInputElement>(f).value || (f === 'title' ? ' ' : undefined) };
  req = { ...req, topic: (topic.value || undefined) as CardRequest['topic'], size: size.value as SizeName };
}
function writeFields(): void {
  for (const f of FIELDS) $<HTMLInputElement>(f).value = (req[f] ?? '').trim();
  size.value = req.size ?? 'og'; topic.value = req.topic ?? '';
}

function explain(): void {
  const r = read([req.title, req.subtitle, req.prompt].filter(Boolean).join('. ')); const percent = (p: number) => `${Math.round(p * 100)}%`;
  const rows: [string, string][] = [['Topic', r.topics.slice(0, 3).map((t) => `${t.name} ${percent(t.p)}`).join(', ')], ['Feeling', `${r.mood} ${percent(r.moodSure)}`], ['Colour named', r.colour && isHex(r.colour) ? r.colour : 'none']];
  $('reading').replaceChildren(...rows.flatMap(([k, v]) => { const a = document.createElement('dt'); const b = document.createElement('dd'); a.textContent = k; b.textContent = v; return [a, b]; }));
}

async function draw(): Promise<void> {
  const mine = ++turn; card = makeCard(req, measure); await drawCard(canvas, card); if (mine !== turn) return;
  canvas.setAttribute('aria-label', card.alt); explain(); $<HTMLButtonElement>('undo').disabled = !past.length;
  const first = Math.floor((req.variant ?? 0) / 4) * 4;
  const designs = await Promise.all([0, 1, 2, 3].map(async (i) => {
    const small = document.createElement('canvas'); const b = document.createElement('button'); const other: CardRequest = { ...req, variant: first + i, layout: undefined, style: undefined };
    b.type = 'button'; b.setAttribute('aria-label', `Design ${first + i + 1}`); b.setAttribute('aria-pressed', String((req.variant ?? 0) === first + i && !req.layout && !req.style)); b.append(small);
    b.addEventListener('click', () => next(other)); await drawCard(small, makeCard(other, measure)); return b;
  }));
  if (mine === turn) $('designs').replaceChildren(...designs);
}
function next(to: CardRequest): void { status.textContent = ''; past = [...past, req].slice(-30); req = to; writeFields(); void draw(); }

function save(blob: Blob, name: string): void {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

let timer = 0;
$('fields').addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(() => { readFields(); void draw(); }, 250); });
$('fields').addEventListener('submit', (e) => e.preventDefault());
$('change').addEventListener('submit', (e) => {
  e.preventDefault(); const box = $<HTMLInputElement>('words'); if (!box.value.trim()) return;
  const change = edit(req, box.value);
  if (!change.done.length) { status.textContent = 'That was not understood. Try: darker, bigger title, text in the middle, square, mountains, dark green, travel illustration'; return; }
  status.textContent = ''; box.value = ''; next(change.request);
});
$('png').addEventListener('click', () => canvas.toBlob((b) => { if (b) save(b, 'og-image.png'); }, 'image/png'));
$('svg').addEventListener('click', () => save(new Blob([toSvg(card)], { type: 'image/svg+xml' }), 'og-image.svg'));
$('more').addEventListener('click', () => next({ ...req, variant: (Math.floor((req.variant ?? 0) / 4) + 1) * 4, layout: undefined, style: undefined }));
$('undo').addEventListener('click', () => { const before = past.pop(); if (before) { status.textContent = ''; req = before; writeFields(); void draw(); } });

void fontsReady().then(() => { measure = browserMeasure(); readFields(); return draw(); });
