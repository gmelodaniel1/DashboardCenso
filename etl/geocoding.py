"""Geocodificação em camadas com cache local persistente e fallback offline.

Ordem de resolução (executada apenas para serviços com autorização explícita no mapa):
1. Cache local persistente (`etl/geocode_cache.json`) por CEP (8 dígitos) ou Município+UF.
   Entradas de origem `centroide_offline` nunca são salvas em chave `cep:*` e são ignoradas
   em execuções online para não envenenar consultas futuras à BrasilAPI/Nominatim.
2. BrasilAPI CEP v2 (quando online e CEP válido).
3. Nominatim / OpenStreetMap por Município + UF + Brasil (quando online, respeitando rate limit).
4. Centroides municipais/estaduais embutidos (fallback determinístico e modo `--offline`).
"""

from __future__ import annotations

import json
import math
import time
from pathlib import Path
from typing import Any

import requests

from schema_censo import normalizar_slug

DEFAULT_CACHE_PATH = Path(__file__).resolve().parent / "geocode_cache.json"

CENTROIDES_MUNICIPIOS: dict[str, tuple[float, float]] = {
    "AC:rio branco": (-9.9754, -67.8249),
    "AL:maceio": (-9.6658, -35.7350),
    "AP:macapa": (0.0349, -51.0694),
    "AM:manaus": (-3.1190, -60.0217),
    "BA:salvador": (-12.9714, -38.5014),
    "BA:feira de santana": (-12.2664, -38.9663),
    "CE:fortaleza": (-3.7319, -38.5267),
    "CE:sobral": (-3.6883, -40.3497),
    "DF:brasilia": (-15.7939, -47.8828),
    "ES:vitoria": (-20.3155, -40.3128),
    "ES:vila velha": (-20.3297, -40.2925),
    "GO:goiania": (-16.6869, -49.2648),
    "MA:sao luis": (-2.5307, -44.3068),
    "MG:belo horizonte": (-19.9167, -43.9345),
    "MG:uberlandia": (-18.9186, -48.2772),
    "MG:juiz de fora": (-21.7642, -43.3503),
    "MS:campo grande": (-20.4697, -54.6201),
    "MT:cuiaba": (-15.6014, -56.0979),
    "PA:belem": (-1.4558, -48.5044),
    "PB:joao pessoa": (-7.1195, -34.8450),
    "PB:campina grande": (-7.2306, -35.8811),
    "PE:recife": (-8.0476, -34.8770),
    "PE:olinda": (-8.0089, -34.8553),
    "PI:teresina": (-5.0919, -42.8034),
    "PR:curitiba": (-25.4284, -49.2733),
    "PR:londrina": (-23.3045, -51.1696),
    "PR:maringa": (-23.4205, -51.9333),
    "RJ:rio de janeiro": (-22.9068, -43.1729),
    "RJ:niteroi": (-22.8832, -43.1034),
    "RN:natal": (-5.7945, -35.2110),
    "RO:porto velho": (-8.7619, -63.9039),
    "RR:boa vista": (2.8235, -60.6758),
    "RS:porto alegre": (-30.0346, -51.2177),
    "RS:caxias do sul": (-29.1678, -51.1794),
    "RS:santa maria": (-29.6842, -53.8069),
    "SC:florianopolis": (-27.5954, -48.5480),
    "SC:joinville": (-26.3045, -48.8487),
    "SE:aracaju": (-10.9472, -37.0731),
    "SP:sao paulo": (-23.5505, -46.6333),
    "SP:campinas": (-22.9056, -47.0608),
    "SP:ribeirao preto": (-21.1775, -47.8103),
    "SP:santos": (-23.9608, -46.3336),
    "SP:sao jose dos campos": (-23.1896, -45.8841),
    "SP:sorocaba": (-23.5015, -47.4526),
    "TO:palmas": (-10.2491, -48.3243),
}

CENTROIDES_UF: dict[str, tuple[float, float]] = {
    "AC": (-9.9754, -67.8249),
    "AL": (-9.6658, -35.7350),
    "AP": (0.0349, -51.0694),
    "AM": (-3.1190, -60.0217),
    "BA": (-12.9714, -38.5014),
    "CE": (-3.7319, -38.5267),
    "DF": (-15.7939, -47.8828),
    "ES": (-20.3155, -40.3128),
    "GO": (-16.6869, -49.2648),
    "MA": (-2.5307, -44.3068),
    "MG": (-19.9167, -43.9345),
    "MS": (-20.4697, -54.6201),
    "MT": (-15.6014, -56.0979),
    "PA": (-1.4558, -48.5044),
    "PB": (-7.1195, -34.8450),
    "PE": (-8.0476, -34.8770),
    "PI": (-5.0919, -42.8034),
    "PR": (-25.4284, -49.2733),
    "RJ": (-22.9068, -43.1729),
    "RN": (-5.7945, -35.2110),
    "RO": (-8.7619, -63.9039),
    "RR": (2.8235, -60.6758),
    "RS": (-30.0346, -51.2177),
    "SC": (-27.5954, -48.5480),
    "SE": (-10.9472, -37.0731),
    "SP": (-23.5505, -46.6333),
    "TO": (-10.2491, -48.3243),
}

CENTRO_BRASIL: tuple[float, float] = (-14.2350, -51.9253)


class GeocodificadorCenso:
    """Resolve lat/lng com cache em disco, chamadas online opcionais e fallback determinístico."""

    def __init__(
        self,
        cache_path: Path | str = DEFAULT_CACHE_PATH,
        offline: bool = False,
        timeout: float = 6.0,
    ) -> None:
        self.cache_path = Path(cache_path)
        self.offline = offline
        self.timeout = timeout
        self._ultimo_nominatim = 0.0
        self.cache_hits = 0
        self.consultas_externas = 0
        self.cache: dict[str, dict[str, Any]] = self._carregar_cache()

    def _carregar_cache(self) -> dict[str, dict[str, Any]]:
        if not self.cache_path.exists():
            return {}
        try:
            dados = json.loads(self.cache_path.read_text(encoding="utf-8"))
            return dados if isinstance(dados, dict) else {}
        except (OSError, json.JSONDecodeError):
            return {}

    def salvar_cache(self) -> None:
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        # Nunca persiste centroides offline sob chave de CEP para não envenenar consultas online
        filtrado = {
            k: v
            for k, v in self.cache.items()
            if not (k.startswith("cep:") and v.get("origem") == "centroide_offline")
        }
        ordenado = dict(sorted(filtrado.items()))
        self.cache_path.write_text(
            json.dumps(ordenado, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    def _buscar_cache(self, chave: str | None, *, aceitar_offline: bool) -> tuple[float, float] | None:
        if not chave or chave not in self.cache:
            return None
        item = self.cache[chave]
        if not aceitar_offline and item.get("origem") == "centroide_offline":
            return None
        self.cache_hits += 1
        return float(item["lat"]), float(item["lng"])

    def _consultar_brasilapi_cep(self, cep_digitos: str) -> tuple[float, float] | None:
        url = f"https://brasilapi.com.br/api/cep/v2/{cep_digitos}"
        try:
            self.consultas_externas += 1
            resp = requests.get(
                url,
                timeout=self.timeout,
                headers={"User-Agent": "CensoRedeNAPeN/1.0"},
            )
            if resp.status_code != 200:
                return None
            coords = resp.json().get("location", {}).get("coordinates", {})
            lat = coords.get("latitude")
            lng = coords.get("longitude")
            if lat is not None and lng is not None:
                return float(lat), float(lng)
        except (requests.RequestException, ValueError, TypeError):
            return None
        return None

    def _consultar_nominatim(self, municipio: str, uf: str) -> tuple[float, float] | None:
        decorrido = time.monotonic() - self._ultimo_nominatim
        if decorrido < 1.1:
            time.sleep(1.1 - decorrido)

        url = "https://nominatim.openstreetmap.org/search"
        params = {
            "q": f"{municipio}, {uf}, Brasil",
            "format": "json",
            "limit": 1,
            "countrycodes": "br",
        }
        try:
            self.consultas_externas += 1
            self._ultimo_nominatim = time.monotonic()
            resp = requests.get(
                url,
                params=params,
                timeout=self.timeout,
                headers={"User-Agent": "CensoRedeNAPeN/1.0 (https://www.neuromodulation-net.com)"},
            )
            if resp.status_code != 200:
                return None
            resultados = resp.json()
            if resultados:
                return float(resultados[0]["lat"]), float(resultados[0]["lon"])
        except (requests.RequestException, ValueError, TypeError, KeyError):
            return None
        return None

    def _fallback_centroide(self, uf: str, municipio: str) -> tuple[float, float]:
        chave_mun = f"{uf}:{normalizar_slug(municipio)}"
        if chave_mun in CENTROIDES_MUNICIPIOS:
            return CENTROIDES_MUNICIPIOS[chave_mun]
        if uf in CENTROIDES_UF:
            return CENTROIDES_UF[uf]
        return CENTRO_BRASIL

    def resolver(self, cep_digitos: str, uf: str, municipio: str) -> tuple[float, float]:
        chave_cep = f"cep:{cep_digitos}" if len(cep_digitos) == 8 else None
        chave_mun = f"mun:{uf}:{normalizar_slug(municipio)}"

        # 1. Cache de CEP (apenas entradas autoritativas em modo online)
        em_cache = self._buscar_cache(chave_cep, aceitar_offline=self.offline)
        if em_cache:
            return em_cache

        # Em modo offline ou sem CEP, aceita cache municipal imediatamente
        if self.offline or not chave_cep:
            em_cache = self._buscar_cache(chave_mun, aceitar_offline=self.offline)
            if em_cache:
                return em_cache

        # 2. Tentativas online (quando não está em modo --offline)
        if not self.offline:
            if chave_cep:
                coords = self._consultar_brasilapi_cep(cep_digitos)
                if coords:
                    self.cache[chave_cep] = {
                        "lat": round(coords[0], 6),
                        "lng": round(coords[1], 6),
                        "origem": "brasilapi",
                    }
                    return coords

            em_cache = self._buscar_cache(chave_mun, aceitar_offline=False)
            if em_cache:
                return em_cache

            coords = self._consultar_nominatim(municipio, uf)
            if coords:
                self.cache[chave_mun] = {
                    "lat": round(coords[0], 6),
                    "lng": round(coords[1], 6),
                    "origem": "nominatim",
                }
                return coords

        # 3. Fallback determinístico salvo apenas na chave municipal (nunca sobrescreve chave_cep)
        lat, lng = self._fallback_centroide(uf, municipio)
        if chave_mun not in self.cache:
            self.cache[chave_mun] = {
                "lat": round(lat, 6),
                "lng": round(lng, 6),
                "origem": "centroide_offline",
            }
        return lat, lng


def desempilhar_coordenadas(servicos: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Aplica micro-deslocamento espiral determinístico se dois pinos caírem na mesma coordenada."""
    contagem_por_ponto: dict[tuple[float, float], int] = {}

    for servico in servicos:
        lat = float(servico["lat"])
        lng = float(servico["lng"])
        chave = (round(lat, 4), round(lng, 4))
        ocorrencia = contagem_por_ponto.get(chave, 0)
        contagem_por_ponto[chave] = ocorrencia + 1

        if ocorrencia > 0:
            angulo = ocorrencia * 2.399963229728653  # ângulo áureo em radianos
            raio = 0.008 * math.sqrt(ocorrencia)
            lat = lat + raio * math.cos(angulo)
            lng = lng + raio * math.sin(angulo)

        servico["lat"] = round(lat, 6)
        servico["lng"] = round(lng, 6)

    return servicos
