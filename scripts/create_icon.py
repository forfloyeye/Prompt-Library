from pathlib import Path
from PIL import Image, ImageDraw

SIZE = 512
root = Path(__file__).resolve().parents[1]
output = root / 'build' / 'icon.png'
output.parent.mkdir(parents=True, exist_ok=True)

canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
gradient = Image.new('RGBA', (SIZE, SIZE))
pixels = gradient.load()
for y in range(SIZE):
    for x in range(SIZE):
        ratio = (x + y) / (SIZE * 2)
        pixels[x, y] = (
            int(79 + 70 * ratio),
            int(70 + 25 * ratio),
            int(229 - 15 * ratio),
            255,
        )
mask = Image.new('L', (SIZE, SIZE), 0)
ImageDraw.Draw(mask).rounded_rectangle((16, 16, 496, 496), radius=116, fill=255)
canvas.paste(gradient, (0, 0), mask)

draw = ImageDraw.Draw(canvas)
# Three clean stacked layers represent reusable creative assets.
draw.polygon([(256, 117), (403, 184), (256, 252), (109, 184)], fill=(255, 255, 255, 255))
draw.polygon([(117, 239), (256, 302), (395, 239), (395, 286), (256, 350), (117, 286)], fill=(231, 232, 255, 245))
draw.polygon([(117, 314), (256, 377), (395, 314), (395, 361), (256, 424), (117, 361)], fill=(213, 216, 255, 235))
canvas.save(output)
print(output)
