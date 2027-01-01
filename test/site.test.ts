import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';

const root = path.join(import.meta.dirname, '..'), dist = path.join(root, 'dist'), SITE = 'https://zubair-hussain.github.io/sightline-og/';
const slugs = ['', 'og-image-size/', 'og-image-examples/', 'og-image-generator-comparison/', 'how-it-works/', 'model/']; const pages = new Map<string, string>();
const one = (html: string, re: RegExp) => { const all = [...html.matchAll(new RegExp(re, 'g'))]; assert.equal(all.length, 1, String(re)); return all[0]![1]!.replaceAll('&amp;', '&'); };
before(() => { execFileSync(process.execPath, ['--import', 'tsx', 'build.ts', 'pages'], { cwd: root, stdio: 'pipe' }); for (const s of slugs) pages.set(s, readFileSync(path.join(dist, s, 'index.html'), 'utf8')); });

test('each page has its own title, description, heading and canonical address', () => {
  const titles = new Set<string>(), descriptions = new Set<string>();
  for (const [slug, html] of pages) {
    const title = one(html, /<title>([^<]*)<\/title>/), description = one(html, /<meta name="description" content="([^"]*)"/); titles.add(title); descriptions.add(description);
    assert.ok(title.length >= 30 && title.length <= 60, `${title.length}: ${title}`); assert.ok(description.length >= 110 && description.length <= 160, `${description.length}: ${description}`);
    assert.equal(one(html, /<link rel="canonical" href="([^"]*)"/), SITE + slug); assert.equal(html.match(/<h1[\s>]/g)?.length, 1, slug);
  }
  assert.equal(titles.size, slugs.length); assert.equal(descriptions.size, slugs.length);
});
test('the share picture, the structured data and the alternative texts are there', () => {
  for (const html of pages.values()) {
    const image = one(html, /<meta property="og:image" content="([^"]*)"/); assert.ok(existsSync(path.join(dist, image.replace(SITE, '')))); assert.match(html, /summary_large_image/);
    const data = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]!) as { '@type': string }); assert.ok(data.length >= 2);
    for (const img of html.match(/<img [^>]*>/g) ?? []) assert.match(img, / alt="/, img);
  }
});
test('every link and file inside the site exists', () => {
  for (const [slug, html] of pages) for (const [, ref] of html.matchAll(/(?:href|src|srcset)="(?!https?:|#|data:)([^"#]*)"/g)) {
    const file = path.join(dist, slug, ref!); assert.ok(existsSync(ref!.endsWith('/') || ref === './' || ref === '../' ? path.join(file, 'index.html') : file), `${slug || 'home'} -> ${ref}`);
  }
});
test('the sitemap lists every page and robots.txt points to it', () => {
  const map = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8'); assert.deepEqual([...map.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]), slugs.map((s) => SITE + s));
  assert.equal(map.match(/<image:loc>/g)?.length, 12); assert.match(readFileSync(path.join(dist, 'robots.txt'), 'utf8'), /Allow: \/\n\nSitemap: https:\/\/zubair-hussain\.github\.io\/sightline-og\/sitemap\.xml/);
  assert.match(readFileSync(path.join(dist, '404.html'), 'utf8'), /noindex/);
});
test('the Hugging Face copy only links to files it has', () => {
  execFileSync(process.execPath, ['--import', 'tsx', 'build.ts', 'space'], { cwd: root, stdio: 'pipe' }); const space = path.join(root, 'dist-space');
  for (const [, ref] of readFileSync(path.join(space, 'index.html'), 'utf8').matchAll(/(?:href|src|srcset)="(?!https?:|#|data:)([^"#]*)"/g)) assert.ok(existsSync(path.join(space, ref!)), ref);
});
