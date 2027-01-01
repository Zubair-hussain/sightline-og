/** Writes the model card and collects the files for Hugging Face and Kaggle. Every number comes from model/evaluation.json.
 *  npm run cards  ->  cards/model.md, dist-cards/huggingface, dist-cards/kaggle */
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

interface Row { buckets: number; dim: number; parameters: number; agrees_with_teacher: number; mood_agrees_with_teacher: number; hand_topic_accuracy: number; hand_topic_top3: number; false_colour_rate: number; unseen_colour_names_found: number; unseen_colour_error: number; unseen_colour_error_if_always_average: number }
interface Evaluation { training_titles: number; colour_examples: number; hand_written_test_titles: number; teacher_hand_topic_accuracy: number; chance: number; chosen: Row; chosen_after_int8_hand_topic_accuracy: number; all_sizes: Row[] }

const here = path.join(import.meta.dirname, '..'), out = path.join(here, 'dist-cards'), model = path.join(here, 'model');
const e = JSON.parse(readFileSync(path.join(model, 'evaluation.json'), 'utf8')) as Evaluation; const c = e.chosen;
const percent = (v: number) => `${(v * 100).toFixed(1)}%`; const count = (n: number) => n.toLocaleString('en-US'); const size = `${(statSync(path.join(model, 'sightline-og.bin')).size / 1e6).toFixed(2)} MB`;
const labels = JSON.parse(readFileSync(path.join(here, 'training/labels.json'), 'utf8')) as { topics: Record<string, unknown>; moods: Record<string, unknown> };
const n = e.hand_written_test_titles; const p = e.chosen_after_int8_hand_topic_accuracy; const margin = 1.96 * Math.sqrt((p * (1 - p)) / n);

const PICTURE = 'https://huggingface.co/zubairH123/sightline-og/resolve/main/sightline-og-thumbnail.png';
const body = `# Sightline OG: a 1 MB model that designs Open Graph images

![A painted hand, from Michelangelo's Creation of Adam, touches a mouse pointer. Text: Sightline OG, type a title, get a share picture](${PICTURE})

Sightline OG reads a page title and picks the topic, the feeling and, when the text names one, the colour of its Open Graph image (OG image). That is the picture people see when a link is shared on Facebook, LinkedIn, WhatsApp, Slack or X.

**It doesn't paint pictures.** It is a small text model that makes the design choices. Code then draws the background, the illustration and the exact words. That is why it has only ${count(c.parameters)} parameters (${size}) and runs in a browser without a graphics card.

**[Try the free OG image generator](https://huggingface.co/spaces/zubairH123/sightline-og)**__MORE__

Made by [Zubair Hussain](https://zubairhussain.xyz) for [Sightline](https://sightaud.com).

## What it picks

- **${Object.keys(labels.topics).length} topics:** ${Object.keys(labels.topics).join(', ')}
- **${Object.keys(labels.moods).length} feelings:** ${Object.keys(labels.moods).join(', ')}
- **A colour**, for example from "burnt orange background"

## How good is it?

| Test | Result |
|---|---:|
| Right topic on ${n} test titles | **${percent(p)}** (95% range: ${percent(p - margin)} to ${percent(Math.min(1, p + margin))}) |
| Right topic among its first three | ${percent(c.hand_topic_top3)} |
| The large teacher model on the same titles | ${percent(e.teacher_hand_topic_accuracy)} |
| Guessing | ${percent(e.chance)} |
| Same topic as the teacher on web titles it had not seen | ${percent(c.agrees_with_teacher)} |
| Same feeling as the teacher on those titles | ${percent(c.mood_agrees_with_teacher)} |
| Colour names it had not seen, noticed as a colour | ${percent(c.unseen_colour_names_found)} |
| Titles without a colour where it saw one anyway | ${percent(c.false_colour_rate)} |

The ${n} test titles, 8 for each topic, were written for this test with an AI assistant. They are clear examples, so real titles are harder. The first row is the compressed model that you download; the other rows were measured before compression.

## Use it

\`\`\`
pip install numpy
python sightline_og.py "48 hours in Lisbon"
\`\`\`

\`\`\`python
from sightline_og import SightlineOG
model = SightlineOG(".")
print(model("Sourdough starter for complete beginners"))
\`\`\`

## Files

| File | What it is |
|---|---|
| \`sightline-og.bin\` | The weights, one byte each |
| \`config.json\` | Topic and feeling names, and where each layer is in the file |
| \`sightline_og.py\` | Runs the model with NumPy only |
| \`probe.json\` | Example inputs and outputs, to check your own version |
| \`test_titles.json\` | The ${n} test titles and their topics |
| \`evaluation.json\` | Every number on this page, for all sizes that were tried |

## How it was made

[Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) (Apache 2.0) labelled ${count(e.training_titles)} page titles from [FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb) (ODC-By 1.0). A small network over words, word pairs and five-letter pieces learned to give the same answers. The colours come from ${count(e.colour_examples)} generated phrases with the names of the [xkcd colour survey](https://xkcd.com/color/rgb/) (CC0). It was trained on Kaggle's free GPU.

## Licence

The model is under Apache 2.0.

## Limits

- It reads English. In other languages it mostly guesses, so choose the topic yourself there.
- Its labels came from another model, so it can repeat that model's mistakes. No person checked the training labels.
- A feeling is a matter of taste. The score above only says how often it agrees with the teacher.
- It is not an image model, and it has nothing to do with Google's Nano Banana.
`;

const front = `---
license: apache-2.0
language:
- en
pipeline_tag: text-classification
thumbnail: ${PICTURE}
datasets:
- HuggingFaceFW/fineweb
tags:
- open-graph
- og-image
- og-image-generator
- social-preview
- link-preview
- twitter-card
- seo
- text-classification
- topic-classification
- knowledge-distillation
- tiny-model
- browser
- numpy
model-index:
- name: Sightline OG
  results:
  - task:
      type: text-classification
      name: Topic of a page title
    dataset:
      type: sightline-og-test-titles
      name: ${n} test titles
    metrics:
    - type: accuracy
      value: ${p.toFixed(4)}
      name: Topic accuracy
---
`;

const hf = path.join(out, 'huggingface'); const kaggle = path.join(out, 'kaggle'); const files = path.join(kaggle, 'files');
for (const dir of [hf, files]) {
  mkdirSync(dir, { recursive: true });
  for (const f of ['sightline-og.bin', 'config.json', 'probe.json', 'evaluation.json']) copyFileSync(path.join(model, f), path.join(dir, f));
  copyFileSync(path.join(here, 'python/sightline_og.py'), path.join(dir, 'sightline_og.py')); copyFileSync(path.join(here, 'training/test_titles.json'), path.join(dir, 'test_titles.json'));
}
const LINKS = ' · [Code on GitHub](https://github.com/Zubair-hussain/sightline-og) · [OG image size guide](https://zubair-hussain.github.io/sightline-og/og-image-size/)';
/** The links to the repo and the website are left out until both are public:  npm run cards -- --no-links */
const text = body.replace('__MORE__', process.argv.includes('--no-links') ? '' : LINKS);
copyFileSync(path.join(here, 'public/sightline-og-thumbnail.png'), path.join(hf, 'sightline-og-thumbnail.png'));
writeFileSync(path.join(hf, 'README.md'), front + text);
if (!process.argv.includes('--no-links')) writeFileSync(path.join(here, 'cards/model.md'), body.replace('__MORE__', ' · [Code on GitHub](https://github.com/Zubair-hussain/sightline-og)').replace(PICTURE, 'sightline-og-thumbnail.png'));
const fineweb = 'https://huggingface.co/datasets/HuggingFaceFW/fineweb';
writeFileSync(path.join(kaggle, 'model-metadata.json'), JSON.stringify({ ownerSlug: 'zubairhussain786', title: 'Sightline OG: Open Graph Image Designer', slug: 'sightline-og', subtitle: 'A 1 MB text model that reads a page title and designs its OG image', isPrivate: process.argv.includes('--private'), description: text, publishTime: '2027-01-01', provenanceSources: `Page titles from FineWeb (ODC-By 1.0): ${fineweb}. Labels made with Qwen3-Embedding-0.6B (Apache 2.0): https://huggingface.co/Qwen/Qwen3-Embedding-0.6B. Colour names from the xkcd colour survey (CC0): https://xkcd.com/color/rgb/` }, null, 2));
writeFileSync(path.join(files, 'model-instance-metadata.json'), JSON.stringify({ ownerSlug: 'zubairhussain786', modelSlug: 'sightline-og', instanceSlug: 'int8', framework: 'other', overview: `${count(c.parameters)} parameters in ${size}, one byte each. Runs with NumPy only`, usage: text.slice(text.indexOf('## Use it'), text.indexOf('## Files')), licenseName: 'Apache 2.0', fineTunable: false, trainingData: [fineweb], modelInstanceType: 'BaseModel', baseModelInstance: '', externalBaseModelUrl: '' }, null, 2));
console.log(`Cards and files written to ${out}`);
