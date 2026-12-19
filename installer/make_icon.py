#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""web/favicon.svg ile aynı görünümde Windows .ico dosyası üretir (Pillow gerekir)."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
OUT = HERE / "RuzgarMC.ico"

S = 1024  # çizim boyutu (küçültünce kenarlar yumuşar)


def lerp(a, b, t):
    return int(round(a + (b - a) * t))


def gradient_color(t):
    """0..0.55: #7c3aed -> #c026d3, 0.55..1: #c026d3 -> #ec4899"""
    stops = ((0.0, (124, 58, 237)), (0.55, (192, 38, 211)), (1.0, (236, 72, 153)))
    for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
        if t <= t1:
            k = 0 if t1 == t0 else (t - t0) / (t1 - t0)
            return tuple(lerp(c0[i], c1[i], k) for i in range(3))
    return stops[-1][1]


def find_font(size):
    for name in ("segoeuib.ttf", "arialbd.ttf", "ariblk.ttf"):
        candidate = Path(r"C:\Windows\Fonts") / name
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                pass
    return ImageFont.load_default()


def main():
    radius = int(S * 18 / 64)
    # köşe maskesi
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=radius, fill=255)

    # çapraz degrade
    grad = Image.new("RGB", (S, S))
    px = grad.load()
    for y in range(S):
        for x in range(S):
            px[x, y] = gradient_color((x + y) / (2.0 * (S - 1)))

    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    img.paste(grad, (0, 0), mask)

    draw = ImageDraw.Draw(img)
    font = find_font(int(S * 38 / 64))
    draw.text((S / 2, S * 45 / 64), "R", font=font, fill=(255, 255, 255, 255), anchor="ms")
    # hafif gölge / derinlik
    img = img.resize((256, 256), Image.LANCZOS)
    img.save(OUT, format="ICO", sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (24, 24), (16, 16)])
    png = HERE / "RuzgarMC.png"
    img.save(png, format="PNG")
    print("icon written:", OUT, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
