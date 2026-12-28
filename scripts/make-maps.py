"""Builds the globe's maps in src/assets/maps/ from NASA's world maps. Needs Python with Pillow and NumPy.

    python3 scripts/make-maps.py <folder with the four source files>

Sources (NASA, free to use with credit):
  day.jpg     Blue Marble, July 2004: world.topo.bathy.200407.3x5400x2700.jpg
  lights.jpg  Black Marble 2016: BlackMarble_2016_3km_gray.jpg
  relief.jpg  Elevation: gebco_08_rev_elev_5400x2700.jpg
  clouds.jpg  svs.gsfc.nasa.gov/3615, flat_earth_Largest_still-0330.jpg, and clear.jpg, earth_noClouds.0330.jpg
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
src, out = Path(sys.argv[1]), Path(__file__).parent.parent / "src/assets/maps"
FIT = Image.Resampling.LANCZOS


def save(image, name, size, quality, small, small_quality):
    """Writes the map and a smaller one for phones."""
    image.resize(size, FIT).save(out / f"{name}.webp", quality=quality, method=6)
    image.resize(small, FIT).save(out / f"{name}-small.webp", quality=small_quality, method=6)


day = np.asarray(Image.open(src / "day.jpg").convert("RGB")).astype(float) / 255
grey = day.mean(-1, keepdims=True)
day = np.clip(grey + (day - grey) * 1.12, 0, 1)
save(Image.fromarray((day * 255).astype("uint8")), "day", (4096, 2048), 48, (2048, 1024), 52)


def curve(image):
    levels = (np.asarray(image).astype(float) - 22) / 215
    return Image.fromarray((np.clip(levels, 0, 1) ** 0.85 * 255).astype("uint8"))


lights = Image.open(src / "lights.jpg").convert("L")
curve(lights.resize((2048, 1024), FIT)).save(out / "lights.webp", quality=78, method=6)
# Europe to Central Asia in more detail: longitude -20 to 70, latitude 25 to 70 (see nearMap in shaders.ts)
W, H = lights.size
box = [round(v) for v in (160 / 360 * W, 20 / 180 * H, 250 / 360 * W, 65 / 180 * H)]
near = lights.crop(box)
curve(near.resize((3072, 1536), FIT)).save(out / "lights-europe.webp", quality=54, method=6)
curve(near.resize((1536, 768), FIT)).save(out / "lights-europe-small.webp", quality=60, method=6)

Image.open(src / "relief.jpg").convert("L").resize((2048, 1024), FIT).save(out / "relief.webp", quality=70, method=6)

# clouds: what the cloudy map adds to the clear one
size = (2560, 1280)
cloudy = np.asarray(Image.open(src / "clouds.jpg").convert("RGB").resize(size, FIT)).astype(float)
clear = Image.open(src / "clear.jpg").convert("RGB").resize(size, FIT).filter(ImageFilter.GaussianBlur(0.8))
cover = np.clip(((cloudy - np.asarray(clear).astype(float)).max(-1) - 36) / 165, 0, 1)
save(Image.fromarray((cover * 255).astype("uint8")), "clouds", size, 46, (1536, 768), 50)
