# /// script
# requires-python = ">=3.10"
# dependencies = ["pymupdf", "pillow", "numpy", "scipy"]
# ///
"""Monta o produto em tamanho real com as páginas verdadeiras do PDF.

uso: montar.py pasta-do-produto/montagem.json [saida.png]

O JSON fica ao lado da pasta paginas/; o formato está no SKILL.md.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
from paginas import DPI, recortar

FONTE = Path(__file__).parent.parent / "assets" / "PatrickHand-Regular.ttf"
PX_CM = DPI / 2.54


def abrir(pasta, n):
    return Image.open(pasta / "paginas" / f"{n:03d}.png").convert("RGB")


def emendar(folhas):
    """Junta folhas vizinhas de um letreiro, tirando a margem e a parte repetida."""
    junto = np.asarray(folhas[0]).astype("float32")
    for folha in folhas[1:]:
        prox = np.asarray(folha).astype("float32")
        alt = min(junto.shape[0], prox.shape[0])
        junto, prox = junto[:alt], prox[:alt]
        # Começa onde há desenho de verdade: a folha seguinte costuma ter margem branca.
        tinta = np.flatnonzero((prox.min(axis=2) < 200).mean(axis=0) > 0.02)
        ini = int(tinta[0]) + 4 if len(tinta) else 0
        faixa = prox[:, ini:ini + 24]
        limite = int(junto.shape[1] - prox.shape[1] * 0.3)
        erros = [(np.abs(junto[:, x:x + 24] - faixa).mean(), x)
                 for x in range(max(0, limite), junto.shape[1] - 24)]
        erro, x = min(erros)
        if erro > 12:  # não há repetição: as folhas só encostam uma na outra
            print(f"aviso: emenda sem sobreposição clara (diferença {erro:.0f}); confira")
            tinta = np.flatnonzero((junto.min(axis=2) < 200).mean(axis=0) > 0.02)
            x = int(tinta[-1]) if len(tinta) else junto.shape[1]
        # A guia tracejada de corte fica bem na emenda: cobre com a coluna ao lado.
        junto[:, max(1, x - 10):x] = junto[:, max(0, x - 11):max(1, x - 10)]
        junto = np.concatenate([junto[:, :x], prox[:, ini:]], axis=1)
    return Image.fromarray(junto.astype("uint8"))


def peca(pasta, item):
    if "emendar" in item:
        img = emendar([abrir(pasta, n) for n in item["emendar"]])
    else:
        img = abrir(pasta, item["pagina"])
    desenho = ImageDraw.Draw(img)
    for t in item.get("textos", []):
        fonte = ImageFont.truetype(str(FONTE), int(t.get("altura", 1.3) * PX_CM))
        # y é a linha onde se escreve: a letra fica apoiada nela
        desenho.text((t["x"] * PX_CM, t["y"] * PX_CM), t["texto"], t.get("cor", "#1d2f8f"),
                     fonte, anchor="ls")
    if "caixa" in item:
        img = img.crop([int(v * PX_CM) for v in item["caixa"]])
    if item.get("recortar", True):
        img = recortar(img)
        img = img.crop(img.getchannel("A").getbbox())
    return img.convert("RGBA")


def main(entrada, saida=None):
    entrada = Path(entrada)
    saida = saida or entrada.with_suffix(".png")
    plano = json.loads(entrada.read_text("utf-8-sig"))
    larg, alt = plano["largura_cm"], plano["altura_cm"]
    # A referência não precisa passar de 4096 px; acima disso só pesa no envio.
    escala = min(PX_CM, 4096 / max(larg, alt))
    fundo = Image.new("RGBA", (round(larg * escala), round(alt * escala)),
                      plano.get("fundo", "#ffffff"))
    ocupado = np.zeros((fundo.height, fundo.width), bool)
    for item in plano["itens"]:
        img = peca(entrada.parent, item)
        cm = item.get("largura", img.width / PX_CM)
        fator = cm * escala / img.width
        img = img.resize((max(1, round(img.width * fator)), max(1, round(img.height * fator))),
                         Image.LANCZOS)
        if item.get("girar"):
            img = img.rotate(-item["girar"], expand=True, resample=Image.BICUBIC)
        x, y, coberto = item["x"], item["y"], 0
        for k in range(item.get("repetir", 1)):  # lado a lado, para bordas
            px = round(x * escala) + k * img.width
            if px < fundo.width:
                py = max(0, round(y * escala))
                px = max(0, px)
                fundo.alpha_composite(img, (px, py))
                parte = ocupado[py:py + img.height, px:px + img.width]
                cheio = np.asarray(img.getchannel("A"))[:parte.shape[0], :parte.shape[1]] > 128
                coberto = max(coberto, (parte & cheio).sum() / max(1, cheio.sum()))
                parte |= cheio
        nome = item.get("nome") or f"página {item.get('emendar') or item['pagina']}"
        w, h = img.width / escala, img.height / escala
        aviso = "  <- SAI DO PAINEL" if (x < 0 or y < 0 or y + h > alt + .1 or
                (item.get("repetir", 1) == 1 and x + w > larg + .1)) else ""
        if coberto > .01:
            aviso += f"  <- COBRE OUTRA PEÇA ({coberto:.0%})"
        print(f"{nome}: x {x}-{x + w:.1f}  y {y}-{y + h:.1f} cm{aviso}")
    fundo.convert("RGB").save(saida)
    print(f"{saida}: {fundo.width}x{fundo.height} px, {larg}x{alt} cm")


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    main(*sys.argv[1:3])
