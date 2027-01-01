"""Pack the training files into one Kaggle notebook.  usage: python make_notebook.py OUT_DIR [--smoke] [--cpu]"""
import json, sys
from pathlib import Path

here, out, smoke = Path(__file__).parent, Path(sys.argv[1]), "--smoke" in sys.argv
out.mkdir(parents=True, exist_ok=True)
md = lambda t: dict(cell_type="markdown", metadata={}, source=t)
code = lambda t: dict(cell_type="code", metadata={}, source=t, outputs=[], execution_count=None)
put = lambda f: code(f"%%writefile {f}\n" + (here / f).read_text(encoding="utf8"))
cells = [
    md("# Sightline OG: a tiny model that designs share pictures\n\nIt reads a page title and picks the topic, the mood and, when the text names one, the colour. "
       "The Sightline app turns that into a 1200 x 630 Open Graph picture with exact text.\n\n"
       "It is **not** a diffusion model: the network makes the design decisions and code draws the picture. That is why it runs in a browser without a GPU.\n\n"
       "**How it learns:** [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) (Apache 2.0) labels real page titles from [FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb) (ODC-By 1.0), and a very small network learns to give the same answers. "
       "Colours come from the [xkcd colour survey](https://xkcd.com/color/rgb/) (CC0)."),
    md("## 1. The labels, and 160 test titles the model never trains on"), put("labels.json"), put("test_titles.json"),
    md("## 2. Train three sizes and keep the smallest that is as good"), put("train.py"),
    code(f"import subprocess, sys\nassert subprocess.call([sys.executable, 'train.py', 'model'{', ' + repr('--smoke') if smoke else ''}]) == 0\n!ls -la model"),
]
nb = dict(cells=cells, metadata=dict(kernelspec=dict(name="python3", display_name="Python 3", language="python"), language_info=dict(name="python")), nbformat=4, nbformat_minor=4)
slug, title = ("sightline-og-trial-run", "Sightline OG trial run") if smoke else ("sightline-og-share-picture-model-training", "Sightline OG share picture model training")
(out / "notebook.ipynb").write_text(json.dumps(nb, indent=1, ensure_ascii=False), encoding="utf8")
(out / "kernel-metadata.json").write_text(json.dumps(dict(id=f"zubairhussain786/{slug}", title=title, code_file="notebook.ipynb", language="python", kernel_type="notebook",
    is_private=True, enable_gpu="--cpu" not in sys.argv, enable_internet=True, dataset_sources=[], competition_sources=[], kernel_sources=[], model_sources=[]), indent=1))
