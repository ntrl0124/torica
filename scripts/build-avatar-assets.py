"""アバターと文鳥の画像を public/avatar に作る。原画は読むだけで変更しない。

使い方: python3 scripts/build-avatar-assets.py <透過済み素材のフォルダー> <文鳥のPNG>
"""

import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageSequence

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


if __name__ == "__main__":
    materials, buncho = Path(sys.argv[1]), Path(sys.argv[2])
    OUT.mkdir(parents=True, exist_ok=True)
    convert_avatar(materials / "a8b.png", "idle")
    convert_avatar(materials / "a4b.png", "present")
    convert_buncho(buncho)
