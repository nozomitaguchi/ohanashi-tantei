#!/usr/bin/env python3
"""アイコン（ブラウザの タブ、ホーム画面）を、ヘッダーの ねこの 顔から 作る。

    python3 scripts/make-icons.py        （Pillow と numpy が いる）

もとの絵は assets/header-cat-icon.jpg（画面の 左上に 出る ねこと 同じ 絵）。
紙の色を ぬいて インクだけに してから、サイトの 地の色（--ot-bg）の 上に のせる。

  favicon.png            96px   タブ用。顔を 大きく 切りとる。角は 丸く すきとおらせる
                                （暗い タブでは 紙の色の 札に、明るい タブでは ねこだけに 見える）
  apple-touch-icon.png   180px  iPad・iPhone の ホーム画面用。角は iOS が 丸めるので、
                                四角の まま 出す（すきとおらせると 黒く なる）
  icon-192.png           192px  manifest の purpose: any 用。角を 丸く する
  icon-512.png           512px  同じ
  icon-maskable-512.png  512px  manifest の purpose: maskable 用。Android が 丸や 角丸に
                                切りぬいても ねこが かけない ように、まん中に 小さめに おく

どの アイコンも、ねこの 頭（ひげを のぞく）を まん中に おく。ひげは 左の ほうが 長いので、
ひげまで 入れた はんいで まん中を 決めると、顔が 右に よって 見える。

絵を 変えたら、index.html・print.html・manifest.webmanifest の `?v=` を 上げる
（ブラウザは アイコンを 長く おぼえて いる）。ホーム画面に 追加ずみの アイコンは、
追加し直すまで 変わらない。
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / 'assets'
SOURCE = 'header-cat-icon.jpg'
BG = (0xFA, 0xF7, 0xF0)     # --ot-bg。manifest の background_color とも 同じ

# 紙の色の ぬきかたは、画面用の 絵（make-illust.py）と 同じに する
sys.dont_write_bytecode = True       # scripts/__pycache__ を のこさない
_spec = importlib.util.spec_from_file_location('make_illust', HERE / 'make-illust.py')
illust = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(illust)

# （できあがり, 大きさ px, 頭の 大きさ, 角の 丸み）
# 頭の 大きさは「頭の 高さ（ぼうしの リボンから あごまで）÷ アイコンの 1辺」。ひげは 数えない。
# 角の 丸みは 1辺に 対する 半径で、0 なら 四角の まま。
SAFE = 'safe'    # maskable 用：ひげの 先まで、かならず 見える 円（まん中の 直径 8割）に おさめる
JOBS = [
    ('favicon.png', 96, 0.92, 0.20),
    ('apple-touch-icon.png', 180, 0.77, 0),
    ('icon-192.png', 192, 0.77, 0.22),
    ('icon-512.png', 512, 0.77, 0.22),
    ('icon-maskable-512.png', 512, SAFE, 0),
]


def measure(alpha):
    """頭の はんい（ひげを のぞく）と、その 中心から いちばん 遠い インクまでの きょり。"""
    ys, xs = np.where(alpha > 0.12)
    top = ys.min()                                   # ぼうしの リボンの 先
    # 細い 線（ひげ）を けずって から もどすと、頭の かたまりだけが のこる
    solid = Image.fromarray(((alpha > 0.35) * 255).astype(np.uint8), 'L')
    solid = np.asarray(solid.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9)))
    hy, hx = np.where(solid > 0)
    head = (hx.min(), min(hy.min(), top), hx.max() + 1, hy.max() + 1)
    cx, cy = (head[0] + head[2]) / 2, (head[1] + head[3]) / 2
    reach = float(np.hypot(xs - cx, ys - cy).max())
    return head, reach


def render(ink, alpha, head, reach, size, share, radius):
    """頭を アイコンの まん中に おいて、地の色の 上に のせる。ひげは はみ出して よい。"""
    x0, y0, x1, y1 = head
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    side = reach / 0.39 if share == SAFE else max(x1 - x0, y1 - y0) / share
    pad = int(side)                       # 切りとりが 絵の 外に 出ても いい ように、まわりを 広げる
    crop = (cx - side / 2 + pad, cy - side / 2 + pad, cx + side / 2 + pad, cy + side / 2 + pad)

    def small(plane):
        wide = np.pad(plane.astype(np.float32), pad)
        return np.asarray(Image.fromarray(wide, 'F').resize((size, size), Image.LANCZOS, box=crop))

    # 色に 不透明度を かけてから ちぢめる（ふちに 紙の色が にじまない ように）
    a = np.clip(small(alpha), 0, 1)[..., None]
    rgb = np.stack([small(ink[..., c] * alpha) for c in range(3)], axis=2)
    out = np.asarray(BG, dtype=np.float32) / 255 * (1 - a) + rgb
    im = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    if radius:
        big = size * 4
        mask = Image.new('L', (big, big), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, big - 1, big - 1), radius=radius * big, fill=255)
        im.putalpha(mask.resize((size, size), Image.LANCZOS))
    return im


def main():
    ink, alpha = illust.cut_out(Image.open(ASSETS / SOURCE))
    head, reach = measure(alpha)
    for name, size, share, radius in JOBS:
        im = render(ink, alpha, head, reach, size, share, radius)
        im.save(ASSETS / name, 'PNG', optimize=True)
        print(f'{name} {im.width}x{im.height} {im.mode} {(ASSETS / name).stat().st_size / 1024:.1f}KB')


if __name__ == '__main__':
    main()
