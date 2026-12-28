# /// script
# requires-python = ">=3.10"
# dependencies = ["pymupdf", "pillow", "numpy", "scipy"]
# ///
"""Abre o PDF: uma imagem por página, folhas de contato numeradas e as medidas.

uso: paginas.py arquivo.pdf pasta_de_saida
"""
import json
import sys
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

DPI = 200
POR_FOLHA = 12
FONTE = Path(__file__).parent.parent / "assets" / "PatrickHand-Regular.ttf"


def recortar(img):
    """Deixa transparente só o branco ligado à borda da folha (o que a tesoura tira)."""
    rgb = np.asarray(img.convert("RGB"))
    claro = np.pad(rgb.min(axis=2) >= 245, 1, constant_values=True)
    grupos, _ = ndimage.label(claro)
    fora = (grupos == grupos[0, 0])[1:-1, 1:-1]
    alfa = Image.fromarray(np.where(fora, 0, 255).astype("uint8"))
    saida = img.convert("RGBA")
    saida.putalpha(alfa)
    return saida


def separar(alfa):
    """Caixa em cm de cada peça solta da folha, com 1 mm de folga (ignora miudezas)."""
    grupos, _ = ndimage.label(np.asarray(alfa) > 0, structure=np.ones((3, 3)))
    cm, caixas = DPI / 2.54, []
    for lin, col in ndimage.find_objects(grupos):
        x0, y0, x1, y1 = (v / cm for v in (col.start, lin.start, col.stop, lin.stop))
        if (x1 - x0) * (y1 - y0) >= 3:
            caixas.append([round(max(0, x0 - .1), 2), round(max(0, y0 - .1), 2),
                           round(min(alfa.width / cm, x1 + .1), 2),
                           round(min(alfa.height / cm, y1 + .1), 2)])
    return caixas


def main(pdf, saida):
    saida = Path(saida)
    (saida / "paginas").mkdir(parents=True, exist_ok=True)
    doc, info, minis = pymupdf.open(pdf), [], []
    for n, pagina in enumerate(doc, 1):
        pix = pagina.get_pixmap(dpi=DPI, alpha=False)
        img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        img.save(saida / "paginas" / f"{n:03d}.png")
        cm = lambda px: round(px / DPI * 2.54, 1)
        alfa = recortar(img).getchannel("A")
        caixa, soltas = alfa.getbbox(), separar(alfa)
        info.append({
            "pagina": n,
            "folha_cm": [cm(img.width), cm(img.height)],
            # esquerda, topo, direita, base do que sobra depois de recortar
            "peca_cm": [cm(v) for v in caixa] if caixa else None,
            # só quando a folha traz várias peças: a caixa de cada uma, pronta para o montar.py
            "pecas_soltas_cm": soltas if len(soltas) > 1 else None,
            "texto": " ".join(pagina.get_text().split())[:400],
        })
        img.thumbnail((420, 420))
        minis.append((n, img))
    fonte = ImageFont.truetype(str(FONTE), 30)
    for i in range(0, len(minis), POR_FOLHA):
        folha = Image.new("RGB", (4 * 440, 3 * 470), "#808080")
        for k, (n, img) in enumerate(minis[i:i + POR_FOLHA]):
            x, y = k % 4 * 440 + 10, k // 4 * 470 + 40
            folha.paste(img, (x, y))
            ImageDraw.Draw(folha).text((x, y - 34), f"página {n}", "white", fonte)
        folha.save(saida / f"contato-{i // POR_FOLHA + 1:02d}.png")
    (saida / "paginas.json").write_text(json.dumps(info, ensure_ascii=False, indent=1), "utf-8")
    print(f"{len(info)} páginas em {saida}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:3])
