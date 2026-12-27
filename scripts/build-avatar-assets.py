"""アバターと文鳥の画像を public/avatar に作る。原画は読むだけで変更しない。

使い方: python3 scripts/build-avatar-assets.py <透過済み素材のフォルダー> <文鳥のPNG> <指を立てた絵のPNG>
"""

import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageSequence

HEIGHT = 720
OUT = Path(__file__).resolve().parent.parent / "public" / "avatar"


def convert_avatar(source: Path, name: str) -> None:
    frames, times = [], []
    for frame in ImageSequence.Iterator(Image.open(source)):
        frame.load()
        times.append(frame.info.get("duration", 83))
        frames.append(frame.convert("RGBA"))
    size = (round(frames[0].width * HEIGHT / frames[0].height), HEIGHT)
    frames = [frame.resize(size, Image.LANCZOS) for frame in frames]
    # 1コマおきに間引き、表示時間は2コマ分を足して速さを保つ
    picked = frames[::2]
    durations = [sum(times[i : i + 2]) for i in range(0, len(times), 2)]
    picked[0].save(
        OUT / f"{name}.webp",
        save_all=True,
        append_images=picked[1:],
        duration=durations,
        loop=0,
        quality=60,
        method=4,
    )
    frames[0].save(OUT / f"{name}-still.webp", quality=82, method=6)


def convert_buncho(source: Path) -> None:
    red, green, blue = Image.open(source).convert("RGB").split()
    other = ImageChops.lighter(red, blue)
    table = [255 - max(0, min(255, round((i - 12) * 255 / 58))) for i in range(256)]
    alpha = ImageChops.subtract(green, other).point(table)
    image = Image.merge("RGBA", (red, ImageChops.darker(green, other), blue, alpha))
    image = image.crop(alpha.point(lambda v: 255 if v > 60 else 0).getbbox())
    image.thumbnail((640, 640), Image.LANCZOS)
    image.save(OUT / "buncho.webp", quality=88, method=6)


def convert_point(source: Path) -> None:
    """白背景の1枚絵を切り抜く。輪郭が黒いので、ふちの明るさをそのまま透明度にする"""
    image = Image.open(source).convert("RGB")
    red, green, blue = image.split()
    light = ImageChops.darker(ImageChops.darker(red, green), blue)
    mask = light.point(lambda v: 255 if v >= 236 else 0)
    # 背景だけを塗り分ける（128）。服や目の白は、つながっていないので残る
    ImageDraw.floodfill(mask, (0, 0), 128)
    background = mask.point(lambda v: 255 if v == 128 else 0)
    # ゴーグルのベルトの金具は、穴の向こうに背景が見えている
    for left in (490, 658):
        box = (left, 286, left + 20, 308)
        background.paste(light.crop(box).point(lambda v: 255 if v > 215 else 0), box)
    rim = ImageChops.subtract(background.filter(ImageFilter.MaxFilter(5)), background)
    alpha = Image.composite(light.point(lambda v: 255 - v), Image.new("L", image.size, 255), rim)
    alpha.paste(0, mask=background)
    figure = Image.composite(Image.new("RGB", image.size, "#101014"), image, rim)
    figure.putalpha(alpha)
    _, top, _, bottom = alpha.point(lambda v: 255 if v > 60 else 0).getbbox()
    center, half = 583, 192
    figure = figure.crop((center - half, top, center + half, bottom))
    size = (round(figure.width * HEIGHT / figure.height), HEIGHT)
    figure.resize(size, Image.LANCZOS).save(OUT / "point.webp", quality=88, method=6)


if __name__ == "__main__":
    materials, buncho, point = map(Path, sys.argv[1:4])
    OUT.mkdir(parents=True, exist_ok=True)
    convert_avatar(materials / "a8b.png", "idle")
    convert_avatar(materials / "a4b.png", "present")
    convert_buncho(buncho)
    convert_point(point)
