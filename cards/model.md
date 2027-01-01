# Sightline OG: a 1 MB model that designs Open Graph images

![A painted hand, from Michelangelo's Creation of Adam, touches a mouse pointer. Text: Sightline OG, type a title, get a share picture](sightline-og-thumbnail.png)

Sightline OG reads a page title and picks the topic, the feeling and, when the text names one, the colour of its Open Graph image (OG image). That is the picture people see when a link is shared on Facebook, LinkedIn, WhatsApp, Slack or X.

**It doesn't paint pictures.** It is a small text model that makes the design choices. Code then draws the background, the illustration and the exact words. That is why it has only 1,054,848 parameters (1.05 MB) and runs in a browser without a graphics card.

**[Try the free OG image generator](https://huggingface.co/spaces/zubairH123/sightline-og)** · [Code on GitHub](https://github.com/Zubair-hussain/sightline-og)

Made by [Zubair Hussain](https://zubairhussain.xyz) for [Sightline](https://sightaud.com).

## What it picks

- **20 topics:** software, ai, finance, health, food, travel, sport, education, fashion, music, photo, gaming, nature, science, home, business, security, cars, pets, shopping
- **8 feelings:** calm, bold, premium, playful, serious, futuristic, warm, natural
- **A colour**, for example from "burnt orange background"

## How good is it?

| Test | Result |
|---|---:|
| Right topic on 160 test titles | **79.4%** (95% range: 73.1% to 85.6%) |
| Right topic among its first three | 90.6% |
| The large teacher model on the same titles | 90.0% |
| Guessing | 5.0% |
| Same topic as the teacher on web titles it had not seen | 60.7% |
| Same feeling as the teacher on those titles | 59.0% |
| Colour names it had not seen, noticed as a colour | 75.5% |
| Titles without a colour where it saw one anyway | 1.3% |

The 160 test titles, 8 for each topic, were written for this test with an AI assistant. They are clear examples, so real titles are harder. The first row is the compressed model that you download; the other rows were measured before compression.

## Use it

```
pip install numpy
python sightline_og.py "48 hours in Lisbon"
```

```python
from sightline_og import SightlineOG
model = SightlineOG(".")
print(model("Sourdough starter for complete beginners"))
```

## Files

| File | What it is |
|---|---|
| `sightline-og.bin` | The weights, one byte each |
| `config.json` | Topic and feeling names, and where each layer is in the file |
| `sightline_og.py` | Runs the model with NumPy only |
| `probe.json` | Example inputs and outputs, to check your own version |
| `test_titles.json` | The 160 test titles and their topics |
| `evaluation.json` | Every number on this page, for all sizes that were tried |

## How it was made

[Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) (Apache 2.0) labelled 392,000 page titles from [FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb) (ODC-By 1.0). A small network over words, word pairs and five-letter pieces learned to give the same answers. The colours come from 79,999 generated phrases with the names of the [xkcd colour survey](https://xkcd.com/color/rgb/) (CC0). It was trained on Kaggle's free GPU.

## Licence

The model is under Apache 2.0.

## Limits

- It reads English. In other languages it mostly guesses, so choose the topic yourself there.
- Its labels came from another model, so it can repeat that model's mistakes. No person checked the training labels.
- A feeling is a matter of taste. The score above only says how often it agrees with the teacher.
- It is not an image model, and it has nothing to do with Google's Nano Banana.
