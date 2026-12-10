"""Draws Bimline's original app icon: a blue rounded square (#2878B0 -> #5AA9E0, top to bottom),
a bold white "B", and a thin white plan motif (an L-shaped wall with a door swing).

Writes desktop/build/icon.png (1024 px) and icon.ico (16-256 px), plus bimline.ico and
bimline.icns for the .bimline file type.
Run from the repo root:  python tools/make_icon.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SIZE = 1024
TOP = (0x28, 0x78, 0xB0)
BOTTOM = (0x5A, 0xA9, 0xE0)
OUT = Path(__file__).resolve().parent.parent / "desktop" / "build"
FONTS = ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf",
         "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]


def font(px):
    for f in FONTS:
        if Path(f).exists():
            return ImageFont.truetype(f, px)
    return ImageFont.load_default(px)


def draw(scale=4):
    s = SIZE * scale
    # vertical gradient
    grad = Image.new("RGB", (1, s))
    for y in range(s):
        t = y / (s - 1)
        grad.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)))
    grad = grad.resize((s, s))

    margin, radius = round(s * 0.06), round(s * 0.2)
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((margin, margin, s - margin, s - margin), radius, fill=255)
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    img.paste(grad, (0, 0), mask)

    layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))  # drawn apart, then blended over the blue
    d = ImageDraw.Draw(layer)
    white = (255, 255, 255, 255)
    soft = (255, 255, 255, 150)
    line = round(s * 0.012)

    # plan motif, bottom-right: a double-line L wall with a door opening and its swing
    x0, y0, x1, y1 = s * 0.56, s * 0.56, s * 0.84, s * 0.84
    gap = s * 0.035
    d.line([(x0, y1), (x1, y1), (x1, y0)], fill=soft, width=line, joint="curve")
    d.line([(x0, y1 - gap), (x1 - gap, y1 - gap), (x1 - gap, y0)], fill=soft, width=line, joint="curve")
    # door: hinge on the bottom wall, leaf standing up, swing arc back to the wall
    hinge = (x0 + s * 0.02, y1 - gap)
    leaf = s * 0.15
    d.line([hinge, (hinge[0], hinge[1] - leaf)], fill=white, width=line)
    d.arc((hinge[0] - leaf, hinge[1] - leaf, hinge[0] + leaf, hinge[1] + leaf), 270, 360, fill=soft, width=round(line * 0.8))

    # the B, slightly up and left of centre
    f = font(round(s * 0.62))
    box = d.textbbox((0, 0), "B", font=f)
    w, h = box[2] - box[0], box[3] - box[1]
    d.text((s * 0.40 - w / 2 - box[0], s * 0.44 - h / 2 - box[1]), "B", font=f, fill=white)
    img.alpha_composite(layer)
    return img.resize((SIZE, SIZE), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    icon = draw()
    icon.save(OUT / "icon.png")
    ico_sizes = [(n, n) for n in (16, 24, 32, 48, 64, 128, 256)]
    icon.save(OUT / "icon.ico", sizes=ico_sizes)
    # the same picture for .bimline files (electron-builder looks for <ext>.ico / <ext>.icns)
    icon.save(OUT / "bimline.ico", sizes=ico_sizes)
    icon.save(OUT / "bimline.icns")
    print("wrote icon.png, icon.ico, bimline.ico and bimline.icns in", OUT)


if __name__ == "__main__":
    main()
