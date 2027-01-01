"""Draws the thumbnail: the hand from Michelangelo's "Creation of Adam" (about 1512, public domain) touching a mouse pointer.

The wall, the crack and the pointer are drawn here. Only the hand comes from a picture.
usage: python art/make_thumbnail.py art/hand.png OUT.png [WIDTH HEIGHT] [--plain]
--plain leaves the words out, for the banner of the website.
"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
W, H = (int(args[2]), int(args[3])) if len(args) > 3 else (1280, 640)
plain = "--plain" in sys.argv
rng = np.random.default_rng(1512)
fonts = Path(__file__).parents[1] / "assets/fonts"


def noise(w, h, cell, stretch=1.0):
    g = rng.random((max(2, int(h / cell) + 2), max(2, int(w / (cell * stretch)) + 2))).astype(np.float32)
    return cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)


def wall():
    """Old plaster: pale green with warm stains, fine scratches and grain."""
    big = sum(noise(W, H, c) * a for c, a in ((300, .42), (90, .28), (34, .18), (12, .12)))
    stain = np.clip((noise(W, H, 210) * .45 + noise(W, H, 50) * .28 + noise(W, H, 15) * .17 + noise(W, H, 5) * .1 - .5) * 3, 0, 1)
    a, b, warm = (np.array(c, np.float32) for c in ((206, 219, 178), (236, 243, 219), (199, 184, 134)))
    img = a + (b - a) * np.clip((big - .25) * 1.9, 0, 1)[..., None]
    img += (warm - img) * (stain * .62)[..., None]
    strokes = noise(W, H, 4, 5) * .7 + noise(W, H, 6, .4) + noise(W, H, 3)
    img += ((strokes - strokes.mean()) * 15)[..., None] + (noise(W, H, 2.2) - .5)[..., None] * 11 + rng.normal(0, 3, (H, W, 1))
    y, x = np.mgrid[0:H, 0:W]; d = np.hypot((x - W * .46) / W, (y - H * .5) / H)
    return np.clip(img * (1.03 - .2 * np.clip(d - .25, 0, 1))[..., None], 0, 255).astype(np.uint8)


def crack(img, x, y, length, angle, width):
    layer = Image.new("L", (W * 2, H * 2), 0); d = ImageDraw.Draw(layer); heading = angle
    for i in range(int(length / 7)):
        heading += rng.normal(0, .3) + (angle - heading) * .25; step = rng.uniform(5, 10)
        nx, ny = x + np.cos(heading) * step, y + np.sin(heading) * step
        d.line((x * 2, y * 2, nx * 2, ny * 2), fill=235, width=max(1, int(width * 2 * (1 - i * 7 / length) * rng.uniform(.6, 1.35))))
        if rng.random() < .1:
            bx, by, bh = nx, ny, heading + rng.choice((-1, 1)) * rng.uniform(.6, 1.1)
            for _ in range(rng.integers(2, 6)):
                ex, ey = bx + np.cos(bh) * 7, by + np.sin(bh) * 7; d.line((bx * 2, by * 2, ex * 2, ey * 2), fill=130, width=2); bx, by, bh = ex, ey, bh + rng.normal(0, .4)
        x, y = nx, ny
    m = np.asarray(layer.resize((W, H), Image.LANCZOS), np.float32)[..., None] / 255
    light = np.roll(m, (2, 2), (0, 1))
    base = img.astype(np.float32); base += (np.array((250, 250, 232)) - base) * light * .55; base += (np.array((74, 66, 48)) - base) * m * .88
    return base.astype(np.uint8)


def flow(img, rounds=5):
    """Smooths each point along its local edge direction (a small line integral)."""
    g = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1); gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)
    e, f_, g_ = (cv2.GaussianBlur(v, (0, 0), 3) for v in (gx * gx, gx * gy, gy * gy)); t = .5 * np.arctan2(2 * f_, e - g_) + np.pi / 2
    dx, dy = np.cos(t), np.sin(t); y, x = np.mgrid[0:img.shape[0], 0:img.shape[1]].astype(np.float32); total = img.astype(np.float32).copy()
    for k in range(1, rounds + 1):
        for sign in (-1, 1): total += cv2.remap(img, x + dx * k * sign, y + dy * k * sign, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    return np.clip(total / (2 * rounds + 1), 0, 255).astype(np.uint8)


def hand(path, scale):
    """Cuts the hand out of the picture and enlarges it. Returns colours, mask and the fingertip."""
    crop = cv2.imread(str(path))
    # A little work on the small picture first: JPEG blocks would grow with it.
    crop = cv2.fastNlMeansDenoisingColored(crop, None, 4, 8, 3, 11); big = crop; size = (round(crop.shape[1] * scale), round(crop.shape[0] * scale))
    # Enlarged in two steps, smoothing along the brush strokes in between, so outlines stay lines and not stairs.
    for w_, h_ in ((crop.shape[1] * 2, crop.shape[0] * 2), size):
        big = cv2.resize(big, (w_, h_), interpolation=cv2.INTER_CUBIC); big = flow(big)
    lab = cv2.cvtColor(crop, cv2.COLOR_BGR2LAB).astype(int); red = lab[..., 1] - 128
    mask = np.full(crop.shape[:2], cv2.GC_PR_BGD, np.uint8); mask[red > 5] = cv2.GC_PR_FGD; mask[red > 14] = cv2.GC_FGD; mask[red < -4] = cv2.GC_BGD
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65)); cv2.grabCut(crop, mask, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
    m = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))  # the old pointer's tip
    n, lab_, stats, _ = cv2.connectedComponentsWithStats(m); m = (lab_ == 1 + stats[1:, 4].argmax()).astype(np.uint8)
    inv = 1 - m; n, lab_, stats, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if stats[i, 4] < 30: m[lab_ == i] = 1
    soft = cv2.resize(m.astype(np.float32), (big.shape[1], big.shape[0]), interpolation=cv2.INTER_CUBIC)
    soft = cv2.GaussianBlur(soft, (0, 0), scale * .8); soft = np.clip((soft - .56) * 4 + .5, 0, 1)
    f = big.astype(np.float32); f += (f - cv2.GaussianBlur(f, (0, 0), 3.2)) * .8
    ys, xs = np.nonzero(m); tip = (xs.min(), ys[xs == xs.min()].mean())
    return cv2.cvtColor(np.clip(f, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB), soft, (tip[0] * scale, tip[1] * scale)


POINTER = """
........###..............
.......#++#..............
......#+++#..............
.....#+++#...............
.####++++##############..
##+++++++++++++++++++++#.
#++++++++++++++++++++++#.
#++++++++++############..
#++++++++++++#...........
#+++++++++###............
#+++++++++++#............
#+++++++++##.............
##++++++++#..............
.##++++++##..............
...######................
""".strip("\n").split("\n")


def main():
    img = wall(); img = crack(img, W * .2, -6, H * (.27 if plain else .5), 1.95, 7); img = crack(img, W * .93, H * .8, H * .24, 1.35, 3)
    scale = min(W * .6 / 208, H * 1.18 / 154); rgb, m, tip = hand(args[0], scale)
    hx = W - rgb.shape[1]; hy = int(H * (.44 if not plain else .46) - tip[1])
    canvas = img.astype(np.float32); sh = np.zeros((H, W), np.float32); full = np.zeros((H, W), np.float32); col = np.zeros((H, W, 3), np.float32)
    y0, y1 = max(0, hy), min(H, hy + rgb.shape[0]); part = slice(y0 - hy, y1 - hy)
    full[y0:y1, hx:] = m[part]; col[y0:y1, hx:] = rgb[part]
    sh = cv2.GaussianBlur(np.roll(full, (int(H * .016), int(-W * .002)), (0, 1)), (0, 0), W * .009)[..., None]
    canvas *= 1 - sh * .3
    grain = (noise(W, H, 2.2) - .5)[..., None] * 12 + rng.normal(0, 3.2, (H, W, 1))
    canvas += (np.clip(col + grain, 0, 255) - canvas) * full[..., None]
    out = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))

    px = max(2, round(W / 232)); cw, ch = len(POINTER[0]) * px, len(POINTER) * px; tx, ty = int(hx + tip[0]), int(hy + tip[1])
    cx, cy = tx - cw + px + 1, ty - int(5.9 * px)
    shade = Image.new("L", out.size, 0); sd = ImageDraw.Draw(shade); d = ImageDraw.Draw(out); cells = [(c, cx + x * px, cy + y * px) for y, row in enumerate(POINTER) for x, c in enumerate(row) if c != "."]
    for _, x, y in cells: sd.rectangle((x, y + px, x + px - 1, y + px * 2 - 1), fill=90)
    out.paste((60, 60, 40), mask=shade.filter(ImageFilter.GaussianBlur(px))); d = ImageDraw.Draw(out)
    for c, x, y in cells: d.rectangle((x, y, x + px - 1, y + px - 1), fill=(22, 22, 24) if c == "#" else (255, 255, 255))

    if not plain:
        ink = (38, 34, 24); k = W / 1280; bottom = H - 62 * k
        d.text((64 * k, bottom - 62 * k), "Sightline OG", font=ImageFont.truetype(str(fonts / "Lexend-SemiBold.ttf"), int(74 * k)), fill=ink, anchor="ls")
        d.text((66 * k, bottom), "Type a title, get a share picture", font=ImageFont.truetype(str(fonts / "Lexend-Regular.ttf"), int(31 * k)), fill=ink, anchor="ls")
    out.save(args[1], quality=92)
    print(args[1], out.size)


main()
