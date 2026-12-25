"""
Renders every SVG in public/art/naval/ (and its ships/ folder) into one preview PNG, so you can check
the art without opening the game. Each picture is drawn 6x bigger on a dark
sea-blue backdrop (the pictures themselves are see-through).

Run:  python3 scripts/naval/preview-naval-art.py [out.png]
It only understands the simple SVGs these scripts write (1-pixel-tall <rect>s).
"""
import re
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ART_DIR = Path(__file__).resolve().parents[2] / "public" / "art" / "naval"
SCALE = 6
GAP = 12
BACKDROP = (22, 52, 72)
LABEL = (63, 209, 181)

RECT = re.compile(r'<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="#([0-9a-f]{6})"/>')
VIEWBOX = re.compile(r'viewBox="0 0 (\d+) (\d+)"')


def load_svg(path):
    """Reads one SVG into a small RGBA image, one image pixel per SVG pixel."""
    text = path.read_text()
    width, height = map(int, VIEWBOX.search(text).groups())
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    for x, y, w, h, colour in RECT.findall(text):
        x, y, w, h = int(x), int(y), int(w), int(h)
        draw.rectangle([x, y, x + w - 1, y + h - 1], fill="#" + colour)
    return image


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("naval-preview.png")
    pictures = [(str(p.relative_to(ART_DIR)), load_svg(p)) for p in sorted(ART_DIR.rglob("*.svg"))]
    # NEAREST keeps the pixels square and sharp when making them bigger.
    big = [(name, img.resize((img.width * SCALE, img.height * SCALE), Image.NEAREST)) for name, img in pictures]
    rows_width = 1100
    # Lay the pictures out left to right, wrapping onto a new row when one is full.
    x, y, row_height, placed = GAP, GAP, 0, []
    for name, img in big:
        if x + img.width > rows_width and x > GAP:
            x, y, row_height = GAP, y + row_height + 24, 0
        placed.append((name, img, x, y))
        x += max(img.width, 160) + GAP  # leave room for the label under small pictures
        row_height = max(row_height, img.height)
    sheet = Image.new("RGB", (rows_width, y + row_height + 24 + GAP), BACKDROP)
    draw = ImageDraw.Draw(sheet)
    for name, img, px, py in placed:
        sheet.paste(img, (px, py), img)
        draw.text((px, py + img.height + 4), f"{name} {img.width // SCALE}x{img.height // SCALE}", fill=LABEL)
    sheet.save(out)
    print(f"Wrote {out}")


if __name__ == "__main__":
    main()
