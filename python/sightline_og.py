"""Runs Sightline OG with NumPy only: a title in, its topic, mood and colour out.

usage: python sightline_og.py "48 hours in Lisbon"
"""
import json, re, sys, unicodedata
from pathlib import Path
import numpy as np


def _hash(s):
    x = 0x811C9DC5
    for b in s.encode("utf8"):
        x = ((x ^ b) * 0x01000193) & 0xFFFFFFFF
    return x


def features(text):
    """Words, word pairs and five-letter pieces, each as a 32-bit FNV-1a hash."""
    out, words = [], re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", text).lower())[:60]
    for i, w in enumerate(words):
        out.append(_hash("w:" + w))
        if i:
            out.append(_hash("b:" + words[i - 1] + " " + w))
        p = "<" + w + ">"
        if len(p) > 5:
            out += [_hash("c:" + p[j:j + 5]) for j in range(len(p) - 4)]
    return out


def _softmax(x):
    e = np.exp(x - x.max())
    return e / e.sum()


def _hex(L, a, b):
    L = min(1, max(0, L))
    l, m, s = ((L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3)
    rgb = np.clip([4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s], 0, 1)
    rgb = np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * rgb ** (1 / 2.4) - .055)
    return "#" + "".join(f"{round(v * 255):02x}" for v in rgb)


class SightlineOG:
    def __init__(self, folder=None):
        here = Path(__file__).parent
        folder = Path(folder) if folder else here if (here / "config.json").exists() else here.parent / "model"
        self.config = json.loads((folder / "config.json").read_text(encoding="utf8"))
        raw = np.fromfile(folder / "sightline-og.bin", dtype=np.int8)
        self.w = {k: raw[t["offset"]:t["offset"] + int(np.prod(t["shape"]))].reshape(t["shape"]).astype(np.float32) * t["scale"] for k, t in self.config["tensors"].items()}

    def forward(self, text):
        ids = [i % self.config["buckets"] for i in features(text) or [0]]
        x, w = self.w["emb.weight"][ids].mean(0), self.w
        h = np.maximum(0, w["hid.weight"] @ x + w["hid.bias"])
        return tuple(w[f"{k}.weight"] @ h + w[f"{k}.bias"] for k in ("top", "mood", "col"))

    def __call__(self, text):
        topic, mood, colour = self.forward(text)
        t, m = _softmax(topic), _softmax(mood)
        return {"topic": self.config["topics"][int(t.argmax())], "topic_probability": round(float(t.max()), 3),
                "mood": self.config["moods"][int(m.argmax())], "mood_probability": round(float(m.max()), 3),
                "colour": _hex(*colour[1:]) if colour[0] > 0 else None}


if __name__ == "__main__":
    print(json.dumps(SightlineOG()(" ".join(sys.argv[1:]) or "48 hours in Lisbon")))
