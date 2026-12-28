# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow", "numpy"]
# ///
"""Deixa a foto com cara de celular comum de 2019/2020, sem estragar a leitura.

uso: acabamento.py foto.png final.jpg [forca]    forca: 0.5 leve, 1 normal, 1.5 forte
"""
import sys

import numpy as np
from PIL import Image, ImageFilter


def main(entrada, saida, forca="1"):
    f = float(forca)
    img = Image.open(entrada).convert("RGB")
    if max(img.size) > 2000:
        img.thumbnail((2000, 2000), Image.LANCZOS)
    img = img.filter(ImageFilter.GaussianBlur(0.55 * f * max(img.size) / 2000))
    a = np.asarray(img).astype("float32")
    a = 128 + (a - 128) * (1 - 0.05 * f)
    sombra = 1 - a.mean(axis=2, keepdims=True) / 255
    rng = np.random.default_rng()
    # Ruído de sensor pequeno: aparece mais no escuro, em manchinhas e não por pixel.
    grao = rng.normal(0, 1, a.shape).astype("float32")
    grao = (grao + np.roll(grao, 1, 0) + np.roll(grao, 1, 1)) / 1.7
    a += grao * (1.5 + 5 * sombra) * f
    Image.fromarray(a.clip(0, 255).astype("uint8")).save(saida, quality=82)
    print(f"{saida}: {img.width}x{img.height}")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    main(*sys.argv[1:4])
