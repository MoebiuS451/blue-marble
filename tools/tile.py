"""Tiles shots into one picture: tile.py <shots dir> <out.png> <columns> <name> [<name> ...]
Each shot is halved (1280x720 -> 640x360), with an 8 px gutter."""
import sys
from pathlib import Path

from PIL import Image

shots, out, cols, names = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(shots / f"{n}.png").convert("RGB").resize((640, 360), Image.LANCZOS) for n in names]
rows = (len(ims) + cols - 1) // cols
g = 8
sheet = Image.new("RGB", (cols * 640 + (cols + 1) * g, rows * 360 + (rows + 1) * g), (14, 14, 16))
for i, im in enumerate(ims):
    sheet.paste(im, (g + (i % cols) * (640 + g), g + (i // cols) * (360 + g)))
out.parent.mkdir(parents=True, exist_ok=True)
sheet.save(out, optimize=True)
print(out, sheet.size)
