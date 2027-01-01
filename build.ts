/** Builds the website.  npm run build -> dist/ (the whole site).  npm run build:space -> dist-space/ (only the picture maker, for Hugging Face). */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { marked } from 'marked';

const SITE = 'https://zubair-hussain.github.io/sightline-og/', REPO = 'https://github.com/Zubair-hussain/sightline-og', HF = 'https://huggingface.co/zubairH123/sightline-og', KAGGLE = 'https://www.kaggle.com/models/zubairhussain786/sightline-og';
const space = process.argv[2] === 'space', out = space ? 'dist-space' : 'dist';
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = (d: object) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
const right = `${((JSON.parse(read('model/evaluation.json')) as { chosen_after_int8_hand_topic_accuracy: number }).chosen_after_int8_hand_topic_accuracy * 100).toFixed(1)}%`;
/** The day of the last commit that changed these files: a true date, not the date of this build. */
const changed = (files: string[]) => { try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { encoding: 'utf8' }).trim(); } catch { return ''; } };

rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); cpSync('public', out, { recursive: true });
await build({ entryPoints: ['src/site/app.ts'], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: `${out}/app.js` });
cpSync('src/site/style.css', `${out}/style.css`);

const SHARE = space ? 'https://huggingface.co/spaces/zubairH123/sightline-og/resolve/main/sightline-og-share.jpg' : `${SITE}sightline-og-share.jpg`, SHARE_ALT = "A painted hand, from Michelangelo's Creation of Adam, touches a mouse pointer. Text: Sightline OG, type a title, get a share picture";
const person = { '@type': 'Person', name: 'Zubair Hussain', url: 'https://zubairhussain.xyz', sameAs: ['https://github.com/Zubair-hussain', 'https://huggingface.co/zubairH123', 'https://www.kaggle.com/zubairhussain786'] };
const MENU: [string, string][] = [['', 'Generator'], ['og-image-size/', 'Sizes'], ['og-image-examples/', 'Examples'], ['og-image-generator-comparison/', 'Compare'], ['how-it-works/', 'How it works'], ['model/', 'Model']];

interface Page { slug: string; title: string; description: string; sources: string[]; main: string; data: object[]; script?: boolean; images?: { url: string; title: string }[] }
function shell(p: Page): string {
  const url = `${SITE}${p.slug}`, root = space ? './' : p.slug ? '../' : './';
  const nav = space ? '' : `<nav aria-label="Main">${MENU.map(([slug, name]) => `<a href="${root}${slug}"${slug === p.slug ? ' aria-current="page"' : ''}>${name}</a>`).join('')}<a href="${REPO}">Code</a></nav>`;
  const local = (html: string) => html.replace(/(href|src|srcset)="(?!https?:|#|\.|data:|mailto:)([^"]*)"/g, (_, a: string, b: string) => `${a}="${space && b.endsWith('/') ? SITE : root}${b}"`);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(p.title)}</title>
<meta name="description" content="${escape(p.description)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="author" content="Zubair Hussain">
<link rel="canonical" href="${url}">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}icon-180.png">
<link rel="stylesheet" href="${root}style.css">
<meta name="theme-color" content="#f6f6f1" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14140f" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Sightline OG">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${escape(p.title)}">
<meta property="og:description" content="${escape(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SHARE}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(SHARE_ALT)}">
<meta name="twitter:card" content="summary_large_image">
${process.env.GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${escape(process.env.GOOGLE_SITE_VERIFICATION)}">\n` : ''}${p.data.map(json).join('\n')}
</head>
<body>
<header><a href="${space ? SITE : root}"><img src="${root}favicon.svg" width="30" height="30" alt="">Sightline OG</a>${nav}</header>
${local(p.main)}
<footer><p>Made by <a href="https://zubairhussain.xyz">Zubair Hussain</a> for <a href="https://sightaud.com">Sightline</a>, the website audit app. Get the model on <a href="${HF}">Hugging Face</a> or <a href="${KAGGLE}">Kaggle</a>, and the code on <a href="${REPO}">GitHub</a>.</p></footer>
${p.script ? `<script type="module" src="${root}app.js"></script>\n` : ''}</body>
</html>
`;
}
const prose = async (md: string) => (await marked.parse(md)).replaceAll('<table>', '<table tabindex="0">');
const withNumbers = (md: string) => md.replaceAll('__RIGHT__', right);

const home: Page = {
  slug: '', title: 'Free OG Image Generator for Link Previews | Sightline OG', script: true, sources: ['src/site/index.html', 'src/site/app.ts', 'pages/home.md'],
  description: 'Type a title and get a 1200 x 630 Open Graph image with exact text. Free, no account, no watermark, and your words stay in your browser. Save as PNG or SVG.',
  main: `<main>\n${read('src/site/index.html')}<section class="prose">\n${await prose(withNumbers(read('pages/home.md')))}</section>\n</main>`,
  data: [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Sightline OG', alternateName: 'Sightline OG image generator', url: SITE, image: SHARE, applicationCategory: 'DesignApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: 'Makes Open Graph images from a page title. A small text model picks the topic, feeling and colour, and code draws the picture with exact text.', featureList: ['1200 x 630 Open Graph images', 'PNG and SVG files', 'Square, portrait, story and Pinterest sizes', 'Changes in plain English'], creator: person },
    { '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: 'Sightline OG', codeRepository: REPO, programmingLanguage: ['TypeScript', 'Python'], license: 'https://opensource.org/license/mit', author: person },
  ],
};
if (space) {
  writeFileSync(`${out}/index.html`, shell(home)); cpSync('cards/space.md', `${out}/README.md`); cpSync('LICENSE', `${out}/LICENSE`);
  for (const f of ['robots.txt', 'llms.txt', 'examples']) rmSync(`${out}/${f}`, { recursive: true });
} else {
  const examples = JSON.parse(read('src/site/examples.json')) as { file: string; title: string; prompt: string; topic: string; chosen: string; mood: string; alt: string }[];
  const gallery = `<div class="gallery">${examples.map((e, i) => `<figure><img src="examples/${e.file}.webp" width="1200" height="630" alt="${escape(e.alt)}"${i > 1 ? ' loading="lazy"' : ''} decoding="async"><figcaption><b dir="auto">${escape(e.title)}</b>${e.prompt ? `Look: ${escape(e.prompt)}. ` : ''}Topic: ${e.topic === 'ai' ? 'AI' : e.topic}, ${e.chosen}</figcaption></figure>`).join('\n')}</div>`;
  const pages = [home];
  for (const [slug, file] of [['og-image-size/', 'pages/og-image-size.md'], ['og-image-examples/', 'pages/og-image-examples.md'], ['og-image-generator-comparison/', 'pages/og-image-generator-comparison.md'], ['how-it-works/', 'pages/how-it-works.md'], ['model/', 'cards/model.md']] as const) {
    const text = read(file); const field = (k: string) => text.match(new RegExp(`^${k}: "(.*)"$`, 'm'))?.[1] ?? '';
    const title = field('title') || 'Sightline OG Model: 1 MB Open Graph Image Designer', description = field('description') || 'Model card for Sightline OG, a 1 MB open text model that picks the topic, feeling and colour of an Open Graph image. Test scores, limits and Python code.';
    const url = `${SITE}${slug}`, day = changed([file]);
    const html = (await prose(withNumbers(text.replace(/^---\n[\s\S]*?\n---\n/, '')))).replace('<p>{{examples}}</p>', () => gallery);
    pages.push({ slug, title, description, sources: [file], main: `<main${slug === 'og-image-examples/' ? '' : ' class="prose"'}>\n${slug === 'og-image-examples/' ? `<div class="prose wide">${html}</div>` : html}</main>`,
      images: slug === 'og-image-examples/' ? examples.map((e) => ({ url: `${SITE}examples/${e.file}.webp`, title: e.title })) : undefined,
      data: [
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'OG image generator', item: SITE }, { '@type': 'ListItem', position: 2, name: title, item: url }] },
        { '@context': 'https://schema.org', '@type': 'TechArticle', headline: title, description, url, mainEntityOfPage: url, image: SHARE, inLanguage: 'en', isAccessibleForFree: true, ...(day && { dateModified: day }), author: person, publisher: person },
      ] });
  }
  for (const p of pages) { mkdirSync(`${out}/${p.slug}`, { recursive: true }); writeFileSync(`${out}/${p.slug}index.html`, shell(p)); }
  writeFileSync(`${out}/404.html`, shell({ slug: '', title: 'Page not found | Sightline OG', description: 'This page does not exist.', sources: [], data: [], main: `<main class="prose"><h1>This page doesn't exist</h1><p><a href="${SITE}">Go to the OG image generator</a></p></main>` }).replace('index, follow, max-image-preview:large', 'noindex').replace(/<link rel="canonical"[^>]*>\n/, '').replaceAll('"./', `"${SITE}`));
  writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.map((p) => { const day = changed(p.sources); return `  <url><loc>${SITE}${p.slug}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}${(p.images ?? []).map((i) => `<image:image><image:loc>${i.url}</image:loc></image:image>`).join('')}</url>`; }).join('\n')}\n</urlset>\n`);
  const key = read('indexnow-key.txt').trim(); writeFileSync(`${out}/${key}.txt`, key); writeFileSync(`${out}/.nojekyll`, '');
}
console.log(`Built ${out}`);
