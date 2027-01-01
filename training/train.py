"""Train Sightline OG: a tiny model that reads a title and picks topic, mood and colour for a share picture.

A large open text model (the teacher) labels real page titles; a very small hashed n-gram network (the student) learns
to give the same answers, so it can run in a browser, a desktop app or a Node package without any extra software.
usage: python train.py OUT_DIR [--smoke]"""
import json, math, random, re, sys, unicodedata, urllib.request
from multiprocessing import Pool
from pathlib import Path
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F

here, out, smoke = Path(__file__).parent, Path(sys.argv[1]), "--smoke" in sys.argv
out.mkdir(parents=True, exist_ok=True)
random.seed(7); np.random.seed(7); torch.manual_seed(7)
device = "cuda" if torch.cuda.is_available() else "cpu"
labels = json.loads((here / "labels.json").read_text(encoding="utf8"))
TOPICS, MOODS = list(labels["topics"]), list(labels["moods"])
TEACHER = "Qwen/Qwen3-Embedding-0.6B"  # Apache 2.0
WANT = 4000 if smoke else 400_000

# ---------- the text features: must stay identical to src/og/features.ts ----------
def fnv(s: str) -> int:
    x = 0x811C9DC5
    for b in s.encode("utf8"):
        x = ((x ^ b) * 0x01000193) & 0xFFFFFFFF
    return x

def features(text: str) -> list[int]:
    toks = re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", text).lower())[:60]
    f = []
    for i, w in enumerate(toks):
        f.append(fnv("w:" + w))
        if i: f.append(fnv("b:" + toks[i - 1] + " " + w))
        p = "<" + w + ">"
        if len(p) > 5:
            f += [fnv("c:" + p[j:j + 5]) for j in range(len(p) - 4)]
    return f

# ---------- data ----------
def titles(n: int) -> list[str]:
    """The first line of real web pages from FineWeb (ODC-By 1.0), kept when it looks like a title."""
    import pyarrow.parquet as pq
    from huggingface_hub import HfFileSystem
    fs = HfFileSystem(); seen, got = set(), []
    files = sorted(fs.glob("datasets/HuggingFaceFW/fineweb/data/CC-MAIN-2024-51/*.parquet"))
    for path in files[::max(1, len(files) // 24)]:
        pf = pq.ParquetFile(fs.open(path, block_size=8 << 20))
        for g in range(min(pf.num_row_groups, 40)):
            for text in pf.read_row_group(g, columns=["text"])["text"].to_pylist():
                line = re.sub(r"\s+", " ", text.split("\n", 1)[0]).strip()
                if 15 <= len(line) <= 110 and 3 <= len(line.split()) <= 18 and not line.endswith((",", ";")) and line.lower() not in seen:
                    seen.add(line.lower()); got.append(line)
            if len(got) >= n: return got[:n]
        print("titles", len(got), flush=True)
    return got

def colours() -> dict[str, tuple[int, int, int]]:
    """949 colour names people gave in the xkcd colour survey (CC0)."""
    raw = urllib.request.urlopen(urllib.request.Request("https://xkcd.com/color/rgb.txt", headers={"user-agent": "Mozilla/5.0"})).read().decode()
    return {n.strip(): tuple(int(h.strip()[i:i + 2], 16) for i in (1, 3, 5)) for n, h in (l.split("\t")[:2] for l in raw.splitlines() if "\t" in l and not l.startswith("#"))}

def oklab(rgb):
    c = np.asarray(rgb, float) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    l = np.cbrt(c @ np.array([[.4122214708, .2119034982, .0883024619], [.5363325363, .6806995451, .2817188376], [.0514459929, .1073969566, .6299787005]]))
    return l @ np.array([[.2104542553, 1.9779984951, .0259040371], [.7936177850, -2.4285922050, .7827717662], [-.0040720468, .4505937099, -.8086757660]])

# ---------- teacher ----------
def embed(model, tok, texts, instruct="", batch=256):
    order = np.argsort([len(t) for t in texts]); res = [None] * len(texts)
    with torch.inference_mode():
        for i in range(0, len(texts), batch):
            idx = order[i:i + batch]
            enc = tok([instruct + texts[j] for j in idx], padding=True, truncation=True, max_length=96, return_tensors="pt").to(device)
            v = F.normalize(model(**enc).last_hidden_state[:, -1].float(), dim=-1).cpu()
            for j, r in zip(idx, v): res[j] = r
    return torch.stack(res)

def teach(texts):
    from transformers import AutoModel, AutoTokenizer
    tok = AutoTokenizer.from_pretrained(TEACHER, padding_side="left")
    model = AutoModel.from_pretrained(TEACHER, torch_dtype=torch.float16 if device == "cuda" else torch.float32).to(device).eval()
    ask = {"topics": "Instruct: Given the title of a web page, find the topic the page is about\nQuery:", "moods": "Instruct: Given the title of a web page, find the feeling its cover picture should have\nQuery:"}
    result = {}
    for kind, names in (("topics", TOPICS), ("moods", MOODS)):
        q = embed(model, tok, texts, ask[kind])
        q = q - q.mean(0)  # removes what every title has in common
        cols = []
        protos = [embed(model, tok, labels[kind][n]) for n in names]
        mean = torch.cat(protos).mean(0)
        for p in protos: cols.append((F.normalize(q, dim=-1) @ F.normalize(p - mean, dim=-1).T).topk(3, dim=1).values.mean(1))
        s = torch.stack(cols, 1); result[kind] = (s - s.mean(0)) / s.std(0)
    return result

# ---------- student ----------
class Student(nn.Module):
    def __init__(self, buckets, dim, hidden=96):
        super().__init__()
        self.emb = nn.EmbeddingBag(buckets, dim, mode="mean"); nn.init.normal_(self.emb.weight, std=.1)
        self.hid = nn.Linear(dim, hidden); self.top = nn.Linear(hidden, len(TOPICS)); self.mood = nn.Linear(hidden, len(MOODS))
        self.col = nn.Linear(hidden, 4)  # is a colour named?, then its L, a, b
    def forward(self, ids, off):
        x = F.relu(self.hid(self.emb(ids, off))); return self.top(x), self.mood(x), self.col(x)

def bag(feats, buckets):
    off = np.cumsum([0] + [len(f) for f in feats[:-1]]); return torch.tensor(np.concatenate(feats).astype(np.int64) % buckets, device=device), torch.tensor(off, device=device)

def main():
    test = json.loads((here / "test_titles.json").read_text(encoding="utf8"))
    hand = [(t, TOPICS.index(k)) for k, v in test.items() for t in v]; banned = {t.lower() for t, _ in hand}
    texts = [t for t in titles(WANT) if t.lower() not in banned]; print("real titles", len(texts), flush=True)
    both = teach(texts + [t for t, _ in hand]); n = len(texts)
    soft = {k: F.softmax(v * (2.2 if k == "topics" else 1.6), dim=1).numpy().astype(np.float32) for k, v in both.items()}
    gold = np.array([y for _, y in hand]); teacher_acc = float((soft["topics"][n:].argmax(1) == gold).mean()); print("teacher on hand-written titles", teacher_acc, flush=True)

    # Titles that name a colour, for the colour output. 10% of the names are never trained on.
    names = colours(); keys = sorted(names); random.shuffle(keys); held = keys[:len(keys) // 10]; known = keys[len(keys) // 10:]
    frames = ["{c}", "{c} background", "make it {c}", "{t}, in {c}", "{c} {t}", "use {c} for {t}", "{t} with a {c} look", "more {c}", "{c} theme"]
    mix = lambda pool, k: [(random.choice(frames).format(c=c, t=random.choice(texts)), names[c]) for c in (random.choice(pool) for _ in range(k))]
    dyed = mix(known, max(n // 5, 2000)); dyed_test = [(c, names[c]) for c in held]
    with Pool() as pool:
        feats = pool.map(features, texts + [t for t, _ in dyed] + [t for t, _ in hand] + [t for t, _ in dyed_test], chunksize=2000)
    feats = [np.array(f or [0], dtype=np.uint32) for f in feats]
    N = n + len(dyed); f_hand, f_held = feats[N:N + len(hand)], feats[N + len(hand):]
    lab = np.concatenate([np.zeros((n, 3)), oklab([c for _, c in dyed])]).astype(np.float32); has = np.concatenate([np.zeros(n), np.ones(len(dyed))]).astype(np.float32)
    order = np.random.permutation(n); val = order[:max(500, n // 50)]; train = np.concatenate([order[len(val):], np.arange(n, N)])

    best, log = None, []
    for buckets, dim in ([(8192, 24)] if smoke else [(8192, 32), (16384, 32), (32768, 32)]):
        torch.manual_seed(7); m = Student(buckets, dim).to(device); epochs, bs = (3, 256) if smoke else (14, 1024)
        opt = torch.optim.AdamW(m.parameters(), lr=8e-3, weight_decay=1e-4); steps = epochs * math.ceil(len(train) / bs); sched = torch.optim.lr_scheduler.OneCycleLR(opt, 8e-3, total_steps=steps, pct_start=.1)
        for e in range(epochs):
            m.train(); np.random.shuffle(train); tot = 0
            for i in range(0, len(train), bs):
                b = train[i:i + bs]; tp, md, co = m(*bag([feats[j] for j in b], buckets)); real = torch.tensor(b < n, device=device)
                h = torch.tensor(has[b], device=device); y = torch.tensor(lab[b], device=device); r = b[b < n]
                loss = F.binary_cross_entropy_with_logits(co[:, 0], h) + 20 * (((co[:, 1:] - y) ** 2).sum(1) * h).sum() / h.sum().clamp(min=1)
                if len(r): loss = loss + F.cross_entropy(tp[real], torch.tensor(soft["topics"][r], device=device)) + .6 * F.cross_entropy(md[real], torch.tensor(soft["moods"][r], device=device))
                opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tot += loss.item() * len(b)
            print(buckets, "epoch", e, "loss", round(tot / len(train), 4), flush=True)
        m.eval()
        with torch.inference_mode():
            tp, md, co = m(*bag([feats[j] for j in val], buckets)); ht = m(*bag(f_hand, buckets))[0].cpu().numpy(); hc = m(*bag(f_held, buckets))[2].cpu().numpy()
        true = oklab([c for _, c in dyed_test]); base = oklab([names[c] for c in known]).mean(0)
        top3 = (np.argsort(-ht, 1)[:, :3] == gold[:, None]).any(1).mean()
        row = dict(buckets=buckets, dim=dim, parameters=sum(p.numel() for p in m.parameters()), agrees_with_teacher=float((tp.argmax(1).cpu().numpy() == soft["topics"][val].argmax(1)).mean()),
                   mood_agrees_with_teacher=float((md.argmax(1).cpu().numpy() == soft["moods"][val].argmax(1)).mean()), hand_topic_accuracy=float((ht.argmax(1) == gold).mean()), hand_topic_top3=float(top3),
                   false_colour_rate=float((co[:, 0] > 0).float().mean()), unseen_colour_names_found=float((hc[:, 0] > 0).mean()),
                   unseen_colour_error=float(np.linalg.norm(hc[:, 1:] - true, axis=1).mean()), unseen_colour_error_if_always_average=float(np.linalg.norm(base - true, axis=1).mean()))
        log.append(row); print(json.dumps(row), flush=True)
        score = row["agrees_with_teacher"]  # chosen on held-out web titles, never on the hand-written test
        if best is None or score > best[0] + .01: best = (score, m, row)

    _, m, row = best; tensors, blob = {}, b""
    for name, p in m.state_dict().items():
        a = p.cpu().numpy(); s = float(np.abs(a).max() / 127) or 1.; q = np.clip(np.round(a / s), -127, 127).astype(np.int8)
        tensors[name] = dict(shape=list(a.shape), scale=s, offset=len(blob)); blob += q.tobytes()
        p.copy_(torch.tensor(q.astype(np.float32) * s, device=p.device))
    with torch.inference_mode():
        q = m(*bag(f_hand, row["buckets"]))[0].cpu().numpy()
        probe_texts = ["Sourdough starter for complete beginners", "burnt orange background", "How black holes evaporate", "Größe & Café: 48 hours in Lisbon", "日本の旅行ガイド"]
        pf = [np.array(features(t) or [0], dtype=np.uint32) for t in probe_texts]; pr = [x.cpu().numpy().tolist() for x in m(*bag(pf, row["buckets"]))]
    (out / "sightline-og.bin").write_bytes(blob)
    json.dump(dict(name="sightline-og", version="1.0.0", topics=TOPICS, moods=MOODS, buckets=row["buckets"], dim=row["dim"], tensors=tensors), open(out / "config.json", "w"), indent=1)
    json.dump(dict(texts=probe_texts, feature_count=[len(f) for f in pf], first_features=[[int(v) for v in f[:6]] for f in pf], topic=pr[0], mood=pr[1], colour=pr[2]), open(out / "probe.json", "w"))
    json.dump(dict(teacher=TEACHER, training_titles=len(train) - len(dyed), colour_examples=len(dyed), hand_written_test_titles=len(hand), teacher_hand_topic_accuracy=teacher_acc, chance=1 / len(TOPICS),
                   chosen=row, chosen_after_int8_hand_topic_accuracy=float((q.argmax(1) == gold).mean()), all_sizes=log, device=device), open(out / "evaluation.json", "w"), indent=1)
    print(open(out / "evaluation.json").read())

if __name__ == "__main__": main()
