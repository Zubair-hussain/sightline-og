# Sightline OG: free OG image generator with a 1 MB model

[![A painted hand, from Michelangelo's Creation of Adam, touches a mouse pointer. Text: Sightline OG, type a title, get a share picture](public/sightline-og-thumbnail.png)](https://zubair-hussain.github.io/sightline-og/)

[![Tests](https://github.com/Zubair-hussain/sightline-og/actions/workflows/ci.yml/badge.svg)](https://github.com/Zubair-hussain/sightline-og/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Model: Apache 2.0](https://img.shields.io/badge/model-Apache%202.0-blue)](model/LICENSE)

Type a page title and get its Open Graph image: the picture people see when your link is shared on Facebook, LinkedIn, WhatsApp, Slack or X. A 1 MB text model picks the topic, the feeling and the colour. Code then draws the picture, so the words are always exact. It runs in a browser, in Node.js and, for the model alone, in Python.

**[Try it in your browser](https://zubair-hussain.github.io/sightline-og/)** · [OG image size guide](https://zubair-hussain.github.io/sightline-og/og-image-size/) · [12 examples](https://zubair-hussain.github.io/sightline-og/og-image-examples/) · [Compared with others](https://zubair-hussain.github.io/sightline-og/og-image-generator-comparison/) · [Hugging Face](https://huggingface.co/zubairH123/sightline-og) · [Kaggle](https://www.kaggle.com/models/zubairhussain786/sightline-og)

| | |
|---|---|
| ![Travel OG image example, 48 hours in Lisbon](public/examples/travel-guide-og-image.webp) | ![Recipe OG image example, sourdough starter for complete beginners](public/examples/recipe-og-image.webp) |
| ![Sport OG image example, your first 10K](public/examples/running-og-image.webp) | ![Podcast OG image example, the songs that changed a decade](public/examples/podcast-og-image.webp) |

## Make OG images from the command line

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/Zubair-hussain/sightline-og.git
cd sightline-og
npm install
npm run make -- "48 hours in Lisbon" --subtitle "What to see first" --site hello.com --out lisbon.png
```

Change the look in plain English:

```bash
npm run make -- "Two-factor login, explained" --prompt "serious, dark blue" --edit "bigger title, text in the middle"
```

`npm run make -- --help` lists every option: 7 sizes, 10 backgrounds, 20 illustrations, 6 layouts, your own logo, photo and font.

## Use it in your code

```ts
import { writeFile } from 'node:fs/promises';
import { drawOgImage } from './src/png.js';

const { png, card } = await drawOgImage({ title: '48 hours in Lisbon', site: 'hello.com' });
await writeFile('lisbon.png', png);
console.log(card.alt); // text for og:image:alt
```

## Use the model in Python

```bash
pip install numpy
python python/sightline_og.py "48 hours in Lisbon"
```

It prints the topic, the feeling and the colour. The drawing is only in TypeScript.

## Put the picture on your page

```html
<meta property="og:image" content="https://example.com/lisbon.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="48 hours in Lisbon, a travel guide">
<meta name="twitter:card" content="summary_large_image">
```

## How good is the model?

| Test | Result |
|---|---:|
| Right topic on 160 test titles | **79.4%** |
| Right topic among its first three | 90.6% |
| The much larger teacher model on the same titles | 90.0% |
| Guessing | 5.0% |

About one title in five gets the wrong topic. When the model is unsure, the illustration is left out. You can always choose the topic yourself. The [model card](cards/model.md) has every score and limit.

**It is not an image model.** It doesn't paint. It makes the design choices, and code draws.

## What is in this repo

| Folder | What it holds |
|---|---|
| [`model`](model) | The weights, their settings and the test scores |
| [`training`](training) | The code that trained the model on a free Kaggle GPU |
| [`src/og`](src/og) | Reads the title and designs the picture |
| [`src/png.ts`](src/png.ts), [`src/cli.ts`](src/cli.ts) | PNG files and the command line |
| [`src/site`](src/site), [`pages`](pages) | The website |
| [`python`](python) | The model with NumPy only |
| [`art`](art) | The code that draws the thumbnail |

## Work on it

```bash
npm run check    # types
npm test         # engine, command line and website
npm run build && npm run serve
```

## Questions and ideas

Ask in [Discussions](https://github.com/Zubair-hussain/sightline-og/discussions). If the model picks a silly topic for your title, [show us the title](https://github.com/Zubair-hussain/sightline-og/discussions). Those examples are the best way to make the next version better.

## Licences

Code: [MIT](LICENSE). Model: [Apache 2.0](model/LICENSE). The Lexend font: [SIL Open Font License](assets/fonts/OFL.txt). The hand in the thumbnail is from Michelangelo's *The Creation of Adam* (about 1512), which is in the public domain.

Made by [Zubair Hussain](https://zubairhussain.xyz) for [Sightline](https://sightaud.com), the website audit app.
