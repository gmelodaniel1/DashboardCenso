"""Baixa e normaliza o GeoJSON oficial das 27 UFs do Brasil diretamente da API de Malhas do IBGE.

Salva `web/public/data/brasil_estados.geojson` com propriedades `{ sigla, nome, regiao, codarea }`
e coordenadas arredondadas a 4 casas decimais para carregamento instantâneo sem API key externa.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
SAIDA_GEOJSON = ROOT_DIR / "web" / "public" / "data" / "brasil_estados.geojson"

URL_IBGE_UF = (
    "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR"
    "?formato=application/vnd.geo+json&qualidade=intermediaria&intrarregiao=UF"
)

CODAREA_PARA_UF: dict[str, tuple[str, str, str]] = {
    "11": ("RO", "Rondônia", "Norte"),
    "12": ("AC", "Acre", "Norte"),
    "13": ("AM", "Amazonas", "Norte"),
    "14": ("RR", "Roraima", "Norte"),
    "15": ("PA", "Pará", "Norte"),
    "16": ("AP", "Amapá", "Norte"),
    "17": ("TO", "Tocantins", "Norte"),
    "21": ("MA", "Maranhão", "Nordeste"),
    "22": ("PI", "Piauí", "Nordeste"),
    "23": ("CE", "Ceará", "Nordeste"),
    "24": ("RN", "Rio Grande do Norte", "Nordeste"),
    "25": ("PB", "Paraíba", "Nordeste"),
    "26": ("PE", "Pernambuco", "Nordeste"),
    "27": ("AL", "Alagoas", "Nordeste"),
    "28": ("SE", "Sergipe", "Nordeste"),
    "29": ("BA", "Bahia", "Nordeste"),
    "31": ("MG", "Minas Gerais", "Sudeste"),
    "32": ("ES", "Espírito Santo", "Sudeste"),
    "33": ("RJ", "Rio de Janeiro", "Sudeste"),
    "35": ("SP", "São Paulo", "Sudeste"),
    "41": ("PR", "Paraná", "Sul"),
    "42": ("SC", "Santa Catarina", "Sul"),
    "43": ("RS", "Rio Grande do Sul", "Sul"),
    "50": ("MS", "Mato Grosso do Sul", "Centro-Oeste"),
    "51": ("MT", "Mato Grosso", "Centro-Oeste"),
    "52": ("GO", "Goiás", "Centro-Oeste"),
    "53": ("DF", "Distrito Federal", "Centro-Oeste"),
}


def arredondar_coords(coords: Any, casas: int = 4) -> Any:
    if isinstance(coords, (int, float)):
        return round(float(coords), casas)
    if isinstance(coords, list):
        return [arredondar_coords(item, casas) for item in coords]
    return coords


def main() -> None:
    resp = requests.get(
        URL_IBGE_UF,
        timeout=30,
        headers={"User-Agent": "CensoRedeNAPeN/1.0"},
    )
    resp.raise_for_status()
    geojson = resp.json()

    features_out: list[dict[str, Any]] = []
    siglas_encontradas: set[str] = set()

    for feat in geojson.get("features", []):
        cod = str(feat.get("properties", {}).get("codarea", "")).strip()
        if cod not in CODAREA_PARA_UF:
            continue
        sigla, nome, regiao = CODAREA_PARA_UF[cod]
        siglas_encontradas.add(sigla)
        geom = feat.get("geometry", {})
        features_out.append(
            {
                "type": "Feature",
                "properties": {
                    "codarea": cod,
                    "sigla": sigla,
                    "nome": nome,
                    "regiao": regiao,
                },
                "geometry": {
                    "type": geom.get("type"),
                    "coordinates": arredondar_coords(geom.get("coordinates"), casas=4),
                },
            }
        )

    if len(siglas_encontradas) != 27:
        raise RuntimeError(f"Esperadas 27 UFs na malha do IBGE, obtidas {len(siglas_encontradas)}")

    features_out.sort(key=lambda f: f["properties"]["sigla"])
    saida = {"type": "FeatureCollection", "features": features_out}

    SAIDA_GEOJSON.parent.mkdir(parents=True, exist_ok=True)
    conteudo = json.dumps(saida, ensure_ascii=False, separators=(",", ":"))
    SAIDA_GEOJSON.write_text(conteudo, encoding="utf-8")
    print(
        f"GeoJSON oficial IBGE salvo em {SAIDA_GEOJSON} "
        f"({len(features_out)} UFs, {len(conteudo) / 1024:.1f} KB)."
    )


if __name__ == "__main__":
    main()
