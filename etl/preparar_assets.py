"""Extrai versões transparentes (PNG) do logotipo institucional e favicon da Rede NAPeN.

Remove o fundo branco do JPEG original preservando anti-aliasing suave sem halo branco
para uso limpo sobre superfícies #FAFAFA e #F5F1E8 do sistema Zero Interface.
"""

from pathlib import Path
from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent
ORIGEM_JPG = ROOT_DIR / "assets" / "NapenIcone.JPG"
DESTINO_DIR = ROOT_DIR / "web" / "public" / "brand"


def remover_fundo_branco(img: Image.Image) -> Image.Image:
    """Converte fundo branco em canal alfa transparente desfazendo o halo de anti-aliasing."""
    rgb = img.convert("RGB")
    rgba = Image.new("RGBA", rgb.size)
    pixels_in = rgb.load()
    pixels_out = rgba.load()

    w, h = rgb.size
    limiar_branco = 236
    limiar_opaco = 155
    faixa = limiar_branco - limiar_opaco

    for y in range(h):
        for x in range(w):
            r, g, b = pixels_in[x, y]
            min_c = min(r, g, b)
            if min_c >= limiar_branco:
                pixels_out[x, y] = (255, 255, 255, 0)
            elif min_c <= limiar_opaco:
                pixels_out[x, y] = (r, g, b, 255)
            else:
                a = (limiar_branco - min_c) / faixa
                a = max(0.0, min(1.0, a))
                # Desfaz a mistura com branco (255) nas bordas suavizadas
                r_out = int(max(0, min(255, round((r - 255 * (1 - a)) / a))))
                g_out = int(max(0, min(255, round((g - 255 * (1 - a)) / a))))
                b_out = int(max(0, min(255, round((b - 255 * (1 - a)) / a))))
                pixels_out[x, y] = (r_out, g_out, b_out, int(round(a * 255)))

    return rgba


def recortar_conteudo(img: Image.Image, margem: int = 4) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    x0 = max(0, bbox[0] - margem)
    y0 = max(0, bbox[1] - margem)
    x1 = min(img.width, bbox[2] + margem)
    y1 = min(img.height, bbox[3] + margem)
    return img.crop((x0, y0, x1, y1))


def detectar_corte_emblema(img: Image.Image) -> int:
    """Encontra o espaço em branco entre o emblema NAPeN à esquerda e a barra vertical divisória."""
    pixels = img.load()
    w, h = img.size
    # Procura a primeira coluna completamente transparente após 18% da largura
    inicio = int(w * 0.18)
    fim = int(w * 0.35)
    for x in range(inicio, fim):
        tem_pixel = any(pixels[x, y][3] > 20 for y in range(h))
        if not tem_pixel:
            return x
    return int(w * 0.24)


def centralizar_quadrado(img: Image.Image, tamanho: int = 128, margem_pct: float = 0.08) -> Image.Image:
    canvas = Image.new("RGBA", (tamanho, tamanho), (0, 0, 0, 0))
    util = int(tamanho * (1 - 2 * margem_pct))
    copia = img.copy()
    copia.thumbnail((util, util), Image.Resampling.LANCZOS)
    ox = (tamanho - copia.width) // 2
    oy = (tamanho - copia.height) // 2
    canvas.paste(copia, (ox, oy), copia)
    return canvas


def main() -> None:
    if not ORIGEM_JPG.exists():
        raise FileNotFoundError(f"Imagem original não encontrada em: {ORIGEM_JPG}")

    DESTINO_DIR.mkdir(parents=True, exist_ok=True)

    img_orig = Image.open(ORIGEM_JPG)
    img_alpha = remover_fundo_branco(img_orig)

    # 1. Logotipo horizontal completo transparente
    logo_completo = recortar_conteudo(img_alpha, margem=6)
    caminho_logo = DESTINO_DIR / "napen-logo.png"
    logo_completo.save(caminho_logo, format="PNG", optimize=True)

    # 2. Emblema isolado (marca + sigla NAPeN) para mobile e favicon
    x_corte = detectar_corte_emblema(img_alpha)
    emblema = recortar_conteudo(img_alpha.crop((0, 0, x_corte, img_alpha.height)), margem=4)
    caminho_mark = DESTINO_DIR / "napen-mark.png"
    emblema.save(caminho_mark, format="PNG", optimize=True)

    favicon = centralizar_quadrado(emblema, tamanho=128, margem_pct=0.06)
    caminho_favicon = DESTINO_DIR / "favicon.png"
    favicon.save(caminho_favicon, format="PNG", optimize=True)

    print(f"Assets gerados com sucesso em {DESTINO_DIR}:")
    print(f"  - napen-logo.png ({logo_completo.size[0]}x{logo_completo.size[1]})")
    print(f"  - napen-mark.png ({emblema.size[0]}x{emblema.size[1]})")
    print(f"  - favicon.png ({favicon.size[0]}x{favicon.size[1]})")


if __name__ == "__main__":
    main()
