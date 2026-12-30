#!/usr/bin/env python3
"""画面用の 軽い絵を、もとの絵（assets/*.jpg）から 作る。

    python3 scripts/make-illust.py        （Pillow と numpy が いる）

もとの JPEG は 1まい 350〜580KB あり、紙の色の 四角い 背景が ついて いる。
ここでは、紙の色を すきとおらせて（白い カードの 上でも 四角が 出ない）、
画面で 使う 大きさに ちぢめた WebP を 作る。3まいで 約1.37MB が 100KB 前後に なる。

もとの JPEG は 消さない。hero-cat-detective.jpg は プリントの 表紙（PDF）で 使って いる。
"""
from pathlib import Path

import numpy as np
from PIL import Image

ASSETS = Path(__file__).resolve().parent.parent / 'assets'

# （もとの絵, できあがり, できあがりの幅 px, まわりを 切りつめるか）
# 幅は「画面での 大きさ × 3」まで（iPad は 2倍、スマホは 3倍の 細かさ）。
JOBS = [
    ('hero-cat-detective.jpg', 'hero-cat.webp', 720, False),   # 表紙の ねこ：360px まで。わくは そのまま（レイアウトを 変えない）
    ('result-stamp-cat.jpg', 'result-cat.webp', 420, True),    # おしまいの ねこ：高さ 180px まで
    ('header-cat-icon.jpg', 'header-cat.webp', 132, True),     # ヘッダーの かお：40px
]

NOISE = 0.045    # 紙の ざらざら（これより うすい よごれは 紙と みなす）
MARGIN = 0.06    # 切りつめる ときに のこす 余白（絵の 長い辺に 対して）


def cut_out(img):
    """紙の色を すきとおらせる。絵は「紙に のった インク」なので、紙より 暗い ぶんだけを 不透明に する。"""
    a = np.asarray(img.convert('RGB'), dtype=np.float32) / 255
    edge = np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3), a[:, :12].reshape(-1, 3), a[:, -12:].reshape(-1, 3)])
    paper = np.median(edge, axis=0)
    alpha = (np.clip(paper - a, 0, 1) / paper).max(axis=2)
    # 紙の上に かさねると もとの色に もどる 色（インクの色）
    ink = np.clip(paper - (paper - a) / np.maximum(alpha, 1e-4)[..., None], 0, 1)
    t = np.clip((alpha - NOISE) / NOISE, 0, 1)
    alpha = alpha * t * t * (3 - 2 * t)          # ざらざらは 消し、うすい 線は なめらかに のこす
    return ink, alpha


def trim(ink, alpha):
    ys, xs = np.where(alpha > 0.12)
    pad = int(MARGIN * max(xs.max() - xs.min(), ys.max() - ys.min()))
    h, w = alpha.shape
    y0, y1, x0, x1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, h), max(xs.min() - pad, 0), min(xs.max() + pad + 1, w)
    return ink[y0:y1, x0:x1], alpha[y0:y1, x0:x1]


def shrink(ink, alpha, width):
    """色に 不透明度を かけてから ちぢめる（ふちに 紙の色が にじまない ように）。"""
    h, w = alpha.shape
    size = (width, round(h * width / w))
    small = lambda plane: np.asarray(Image.fromarray(plane.astype(np.float32), 'F').resize(size, Image.LANCZOS))
    a = np.clip(small(alpha), 0, 1)
    rgb = np.stack([small(ink[..., c] * alpha) for c in range(3)], axis=2)
    rgb = np.clip(rgb / np.maximum(a, 1e-4)[..., None], 0, 1)
    out = np.dstack([rgb, a])
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')


def main():
    for src, dst, width, tight in JOBS:
        ink, alpha = cut_out(Image.open(ASSETS / src))
        if tight:
            ink, alpha = trim(ink, alpha)
        im = shrink(ink, alpha, width)
        im.save(ASSETS / dst, 'WEBP', quality=86, method=6, alpha_quality=100)
        before, after = (ASSETS / src).stat().st_size, (ASSETS / dst).stat().st_size
        print(f'{src} {before // 1024}KB → {dst} {im.width}x{im.height} {after / 1024:.1f}KB')


if __name__ == '__main__':
    main()
