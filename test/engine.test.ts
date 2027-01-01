import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { edit, forward, makeCard, read, SIZES, toSvg, TOPICS, type Measure, type SizeName } from '../src/og/index.js';
import { drawOgImage } from '../src/png.js';

const json = <T>(f: string) => JSON.parse(readFileSync(path.join(import.meta.dirname, '..', f), 'utf8')) as T;
const measure: Measure = (t, size, bold) => [...t].length * size * (bold ? 0.58 : 0.54);

test('the model gives the published score on the test titles', () => {
  const titles = Object.entries(json<Record<string, string[]>>('training/test_titles.json')).flatMap(([topic, list]) => list.map((title) => ({ topic, title })));
  const right = titles.filter((t) => read(t.title).topic === t.topic).length;
  assert.equal(titles.length, 160);
  assert.equal(right / titles.length, json<{ chosen_after_int8_hand_topic_accuracy: number }>('model/evaluation.json').chosen_after_int8_hand_topic_accuracy);
});
test('every size gives a card of that size with all words inside it', () => {
  for (const [name, [w, h]] of Object.entries(SIZES)) for (let variant = 0; variant < 12; variant++) {
    const c = makeCard({ title: 'A fairly long title that has to be broken into several lines', subtitle: 'And a second line', site: 'hello.com', size: name as SizeName, variant }, measure);
    assert.deepEqual([c.width, c.height], [w, h]);
    for (const t of c.texts) { const width = measure(t.text, t.size, t.bold), left = t.x - (t.anchor === 'middle' ? width / 2 : t.anchor === 'end' ? width : 0); assert.ok(left >= 0 && left + width <= w + 1 && t.y <= h, `${name} ${variant}: ${t.text}`); }
  }
});
test('words that look like code stay words', () => {
  const svg = toSvg(makeCard({ title: '<script>alert(1)</script> & "quotes"' }, measure));
  assert.ok(!svg.includes('<script>')); assert.ok(svg.includes('&lt;script&gt;'));
});
test('pictures from the internet are never loaded', () => {
  const c = makeCard({ title: 'Hello', photo: 'https://example.com/a.png', logo: 'https://example.com/b.png' }, measure);
  assert.equal(c.photo, null); assert.equal(c.logo, null);
});
test('plain words change the card, unknown words do not', () => {
  const e = edit({ title: 'Hello' }, 'square, dark green, mountains'); assert.equal(e.request.size, 'square'); assert.ok(e.done.length >= 2);
  assert.equal(edit({ title: 'Hello' }, 'qwertz').done.length, 0);
});
test('the topics of the model and of the illustrations are the same', () => assert.deepEqual([...TOPICS].sort(), [...json<{ topics: string[] }>('model/config.json').topics].sort()));
test('the raw numbers are the ones in the probe file', () => {
  const probe = json<{ texts: string[]; topic: number[][]; mood: number[][]; colour: number[][] }>('model/probe.json');
  probe.texts.forEach((text, i) => { const out = forward(text); for (const k of ['topic', 'mood', 'colour'] as const) out[k].forEach((v, j) => assert.ok(Math.abs(v - probe[k][i]![j]!) < 1e-3, `${text}: ${k} ${j}`)); });
});
test('draws a real PNG, in English and Arabic', async () => {
  for (const title of ['48 hours in Lisbon', 'كيف تكتب عنوانًا']) { const { png } = await drawOgImage({ title, size: 'og' }); assert.equal(png.toString('latin1', 1, 4), 'PNG'); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]); }
});
test('the command line saves a file and explains mistakes', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'og-')), out = path.join(dir, 'a.png'), run = (...a: string[]) => execFileSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', ...a], { cwd: path.join(import.meta.dirname, '..'), encoding: 'utf8', stdio: 'pipe' });
  try {
    assert.match(run('48 hours in Lisbon', '--out', out), /1200 x 630, topic: travel/); assert.ok(readFileSync(out).length > 5000);
    assert.throws(() => run('Hello', '--size', 'huge'), /--size must be one of/);
  } finally { rmSync(dir, { recursive: true }); }
});
