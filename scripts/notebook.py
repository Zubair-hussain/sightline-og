"""Writes the Kaggle quick-start notebook.  python scripts/notebook.py  ->  notebooks/"""
import json
from pathlib import Path

md = lambda t: dict(cell_type="markdown", metadata={}, source=t)
code = lambda t: dict(cell_type="code", metadata={}, source=t, outputs=[], execution_count=None)
cells = [
    md("# Design an Open Graph image from a page title\n\n"
       "![A painted hand, from Michelangelo's Creation of Adam, touches a mouse pointer. Text: Sightline OG, type a title, get a share picture](https://huggingface.co/zubairH123/sightline-og/resolve/main/sightline-og-thumbnail.png)\n\n"
       "An Open Graph image (OG image) is the picture people see when a link is shared. [Sightline OG](https://www.kaggle.com/models/zubairhussain786/sightline-og) reads the title of a page and picks the topic, the feeling and the colour for that picture. "
       "It is a 1 MB text model, so this notebook needs no GPU and only NumPy.\n\n"
       "It doesn't paint the picture itself. To see finished pictures, use the [free OG image generator](https://huggingface.co/spaces/zubairH123/sightline-og)."),
    md("## 1. Load the model"),
    code("import glob, json, os, sys\nimport pandas as pd\n\nfolder = os.path.dirname(glob.glob('/kaggle/input/**/sightline-og.bin', recursive=True)[0])\nsys.path.insert(0, folder)\nfrom sightline_og import SightlineOG\n\nmodel = SightlineOG(folder)\nprint(sum(w.size for w in model.w.values()), 'parameters')\nprint(model('48 hours in Lisbon'))"),
    md("## 2. Try your own titles\n\nChange the list and run the cell again. Name a colour in a title to see it picked up."),
    code("titles = [\n    'Sourdough starter for complete beginners',\n    'Two-factor login, explained in five minutes',\n    'Your first 10K: an eight-week running plan',\n    'A calm reading app with a burnt orange background',\n    'How black holes evaporate',\n]\npd.DataFrame([{'title': t, **model(t)} for t in titles])"),
    md("Look at the last rows with care. The model can be wrong, and sometimes it is wrong and sure of itself."),
    md("## 3. Check the published score\n\nThe model comes with 160 test titles, 8 for each topic. It never saw them in training."),
    code("tests = [(topic, t) for topic, rows in json.load(open(f'{folder}/test_titles.json', encoding='utf8')).items() for t in rows]\nresult = pd.DataFrame([{'topic': topic, 'title': t, 'model says': model(t)['topic']} for topic, t in tests])\nresult['right'] = result['topic'] == result['model says']\nprint(f\"{result['right'].sum()} of {len(result)} right: {result['right'].mean():.1%}\")"),
    md("## 4. Which topics are hard?"),
    code("result.groupby('topic')['right'].agg(right='sum', titles='size').sort_values('right')"),
    md("## 5. The titles it got wrong"),
    code("pd.set_option('display.max_colwidth', None)\nresult.loc[~result['right'], ['title', 'topic', 'model says']].reset_index(drop=True)"),
    md("## Put the picture on your page\n\n```html\n<meta property=\"og:image\" content=\"https://example.com/og-image.png\">\n<meta property=\"og:image:width\" content=\"1200\">\n<meta property=\"og:image:height\" content=\"630\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n```\n\n"
       "Made by [Zubair Hussain](https://zubairhussain.xyz) for [Sightline](https://sightaud.com). The model is on [Kaggle](https://www.kaggle.com/models/zubairhussain786/sightline-og) and [Hugging Face](https://huggingface.co/zubairH123/sightline-og), under Apache 2.0."),
]
out = Path(__file__).parents[1] / "notebooks"; out.mkdir(exist_ok=True)
nb = dict(cells=cells, metadata=dict(kernelspec=dict(name="python3", display_name="Python 3", language="python"), language_info=dict(name="python")), nbformat=4, nbformat_minor=4)
(out / "sightline-og-quick-start.ipynb").write_text(json.dumps(nb, indent=1, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
(out / "kernel-metadata.json").write_text(json.dumps(dict(id="zubairhussain786/design-an-og-image-from-a-page-title", title="Design an OG image from a page title", code_file="sightline-og-quick-start.ipynb", language="python", kernel_type="notebook",
    is_private=False, enable_gpu=False, enable_internet=False, keywords=["nlp", "internet"], dataset_sources=[], competition_sources=[], kernel_sources=[], model_sources=["zubairhussain786/sightline-og/other/int8/1"]), indent=1) + "\n", encoding="utf8", newline="\n")
