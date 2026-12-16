"""Pipeline principal do III Censo da Rede NAPeN (ETL + geocodificação + blindagem LGPD).

Lê o CSV privado mais recente em data/raw/ (ou data/mock_respostas.csv quando o CSV bruto
ainda não possuir respostas), aplica filtro obrigatório de consentimento, deduplicação pela
resposta mais recente, coalesce horizontal das 27 colunas de município, geocodificação com
cache local apenas para serviços autorizados e exporta:
- web/public/data/dados_agregados.json (100% consentidos, anonimizados)
- web/public/data/servicos_mapa.json (apenas autoriza_mapa == "Sim", com lat/lng e contatos)
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pandas as pd

from geocoding import DEFAULT_CACHE_PATH, GeocodificadorCenso, desempilhar_coordenadas
from schema_censo import (
    ALLOWLIST_AGREGADOS,
    ALLOWLIST_MAPA,
    COLUNAS_MUNICIPIO,
    COLUNAS_ORIGINAIS,
    derivar_regiao,
    normalizar_slug,
    normalizar_uf,
    parse_multivalorado,
    validar_payload_lgpd,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT_DIR / "data" / "raw"
MOCK_CSV = ROOT_DIR / "data" / "mock_respostas.csv"
DEFAULT_OUTPUT_DIR = ROOT_DIR / "web" / "public" / "data"

FUSO_BRASILIA = timezone(timedelta(hours=-3))


def limpar_texto(valor: Any) -> str:
    if valor is None or (isinstance(valor, float) and pd.isna(valor)):
        return ""
    s = str(valor).strip()
    return "" if s.lower() == "nan" else s


def limpar_digitos(valor: Any) -> str:
    return re.sub(r"\D+", "", limpar_texto(valor))


def parse_inteiro(valor: Any) -> int | None:
    texto = limpar_texto(valor)
    if not texto:
        return None
    match = re.search(r"\d+", texto)
    if not match:
        return None
    return int(match.group(0))


def normalizar_sim_nao(valor: Any) -> str:
    slug = normalizar_slug(valor)
    if slug == "sim":
        return "Sim"
    if slug in {"nao", "não"}:
        return "Não"
    return limpar_texto(valor) or "Não informado"


def sanitizar_site(valor: Any) -> str | None:
    texto = limpar_texto(valor)
    if not texto:
        return None
    lower = texto.lower()
    if lower.startswith(("javascript:", "data:", "vbscript:")):
        return None
    if not lower.startswith(("http://", "https://")):
        texto = f"https://{texto}"
    return texto


def sanitizar_instagram(valor: Any) -> str | None:
    texto = limpar_texto(valor)
    if not texto:
        return None
    match = re.search(r"instagram\.com/([A-Za-z0-9._]+)", texto, flags=re.IGNORECASE)
    if match:
        return f"@{match.group(1).strip('/')}"
    handle = texto.lstrip("@").strip().split()[0]
    if not re.match(r"^[A-Za-z0-9._]+$", handle):
        return None
    return f"@{handle}"


def sanitizar_email_publico(valor: Any) -> str | None:
    texto = limpar_texto(valor).lower()
    if not texto or "@" not in texto or " " in texto:
        return None
    return texto


def formatar_cep(valor: Any) -> str | None:
    digitos = limpar_digitos(valor)
    if len(digitos) != 8:
        return None
    return f"{digitos[:5]}-{digitos[5:]}"


def parse_timestamp_serie(serie: pd.Series) -> pd.Series:
    """Converte timestamps brasileiros (dd/mm/yyyy HH:MM:SS) ou ISO para datetime."""
    return pd.to_datetime(serie, format="mixed", dayfirst=True, errors="coerce")


def coalesce_municipios(df: pd.DataFrame) -> pd.Series:
    """Consolida as 27 colunas estaduais de município no primeiro valor não vazio."""
    subset = df[COLUNAS_MUNICIPIO].copy()
    for col in COLUNAS_MUNICIPIO:
        subset[col] = subset[col].map(lambda v: limpar_texto(v) or None)
    return subset.bfill(axis=1).iloc[:, 0].fillna("Não informado")


def selecionar_csv_entrada(caminho_explicito: str | Path | None = None) -> tuple[Path, bool]:
    """Seleciona o CSV de entrada. Retorna (caminho, usando_mock)."""
    if caminho_explicito is not None:
        caminho = Path(caminho_explicito)
        if not caminho.exists():
            raise FileNotFoundError(f"Arquivo CSV não encontrado: {caminho}")
        usando_mock = caminho.resolve() == MOCK_CSV.resolve()
        return caminho, usando_mock

    if RAW_DIR.exists():
        candidatos = sorted(
            RAW_DIR.glob("*.csv"), key=lambda p: p.stat().st_mtime, reverse=True
        )
        for csv_path in candidatos:
            df_probe = pd.read_csv(csv_path, dtype=str, nrows=2)
            if len(df_probe) > 0:
                return csv_path, False

    if MOCK_CSV.exists():
        return MOCK_CSV, True

    raise FileNotFoundError(
        "Nenhum CSV com respostas encontrado em data/raw/ nem data/mock_respostas.csv."
    )


def validar_colunas_csv(df: pd.DataFrame) -> None:
    faltando = [c for c in COLUNAS_ORIGINAIS if c not in df.columns]
    if faltando:
        raise ValueError(
            f"CSV incompatível com o schema de 65 colunas. Faltando {len(faltando)} coluna(s): "
            f"{faltando[:5]}"
        )


def preparar_dataframe_censo(df_bruto: pd.DataFrame) -> pd.DataFrame:
    """Aplica filtro de consentimento, coalesce geográfico e deduplicação por timestamp."""
    validar_colunas_csv(df_bruto)
    df = df_bruto.copy()

    col_consentimento = (
        "Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?"
    )
    mask_consent = df[col_consentimento].map(lambda v: normalizar_slug(v) == "sim")
    df = df.loc[mask_consent].copy()

    if df.empty:
        return df

    df["_ts"] = parse_timestamp_serie(df["Carimbo de data/hora"])
    df["_ordem_original"] = range(len(df))
    df = df.sort_values(
        by=["_ts", "_ordem_original"], ascending=[False, False], na_position="last"
    )

    df["_uf"] = df["Em qual estado fica o serviço?"].map(normalizar_uf)
    df["_regiao"] = df["_uf"].map(derivar_regiao)
    df["_municipio"] = coalesce_municipios(df)

    def _chave_dedup(row: pd.Series) -> str:
        cnpj_digitos = limpar_digitos(row["CNPJ do serviço"])
        if len(cnpj_digitos) >= 11:
            return f"cnpj:{cnpj_digitos}"
        nome_slug = normalizar_slug(row["Nome do serviço"])
        uf = row["_uf"] or "sem_uf"
        mun_slug = normalizar_slug(row["_municipio"])
        return f"comp:{nome_slug}|{uf}|{mun_slug}"

    df["_chave_dedup"] = df.apply(_chave_dedup, axis=1)
    df = df.drop_duplicates(subset=["_chave_dedup"], keep="first").reset_index(drop=True)

    col_mapa = "Você autoriza que o serviço apareça no mapa público da Rede NAPeN?"
    df["_autoriza_mapa"] = df[col_mapa].map(lambda v: normalizar_slug(v) == "sim")

    return df


def construir_dados_agregados(
    df_limpo: pd.DataFrame,
    *,
    fonte_nome: str,
    usando_mock: bool,
    total_linhas_brutas: int,
) -> dict[str, Any]:
    """Projeta 100% dos serviços consentidos usando exclusivamente a allowlist anonimizada."""
    registros: list[dict[str, Any]] = []

    for idx, row in df_limpo.iterrows():
        membro_napen = normalizar_sim_nao(row["O serviço faz parte da Rede NAPeN?"])
        ano_adesao = (
            parse_inteiro(row["Se faz parte: em que ano o serviço aderiu à Rede NAPeN?"])
            if membro_napen == "Sim"
            else None
        )
        registro = {
            "id_anonimo": f"srv_{idx + 1:03d}",
            "regiao": row["_regiao"],
            "uf": row["_uf"] or "NI",
            "municipio": limpar_texto(row["_municipio"]) or "Não informado",
            "organizacao": limpar_texto(row["Como o serviço está organizado?"]) or "Não informado",
            "respondeu_anterior": normalizar_sim_nao(
                row["Este serviço já respondeu a alguma edição anterior do Censo NAPeN?"]
            ),
            "membro_napen": membro_napen,
            "ano_adesao_napen": ano_adesao,
            "ligado_ies": normalizar_sim_nao(
                row["O serviço está ligado a alguma instituição de ensino ou pesquisa?"]
            ),
            "atividades": parse_multivalorado(
                row["Que atividades o serviço realiza com neuromodulação não invasiva?"],
                campo="atividades",
            ),
            "gestao": limpar_texto(row["Como é a gestão do serviço?"]) or "Não informada",
            "situacao": limpar_texto(row["Qual a situação atual do serviço?"]) or "Não informada",
            "ano_inicio": parse_inteiro(
                row["Em que ano o serviço começou a oferecer neuromodulação não invasiva?"]
            ),
            "proporcao_atendimentos": limpar_texto(
                row[
                    "Em média, qual a proporção dos atendimentos do serviço que envolve neuromodulação não invasiva?"
                ]
            )
            or "Não informada",
            "faixas_etarias": parse_multivalorado(
                row["Que faixas etárias o serviço atende?"], campo="faixas_etarias"
            ),
            "formas_acesso": parse_multivalorado(
                row["Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?"],
                campo="formas_acesso",
            ),
            "tecnicas": parse_multivalorado(
                row["Quais técnicas de neuromodulação o serviço usa?"], campo="tecnicas"
            ),
            "qtd_aplicadores": parse_inteiro(
                row["Quantas pessoas aplicam as técnicas no serviço, incluindo você?"]
            )
            or 0,
            "qtd_equipamentos": parse_inteiro(
                row["Quantos equipamentos de neuromodulação o serviço tem?"]
            )
            or 0,
            "profissoes": parse_multivalorado(
                row["Quais profissões aplicam as técnicas?"], campo="profissoes"
            ),
            "condicoes": parse_multivalorado(
                row["Em quais condições o serviço usa as técnicas?"], campo="condicoes"
            ),
        }
        registros.append({k: v for k, v in registro.items() if k in ALLOWLIST_AGREGADOS})

    agora = datetime.now(FUSO_BRASILIA)
    ufs_validas = sorted({r["uf"] for r in registros if r["uf"] and r["uf"] != "NI"})
    regioes_validas = sorted(
        {r["regiao"] for r in registros if r["regiao"] and r["regiao"] != "Não informada"}
    )
    total_mapa = int(df_limpo["_autoriza_mapa"].sum()) if not df_limpo.empty else 0

    payload: dict[str, Any] = {
        "metadata": {
            "atualizado_em": agora.isoformat(timespec="seconds"),
            "atualizado_em_legivel": agora.strftime("%d/%m/%Y %H:%M"),
            "fonte": fonte_nome,
            "usando_mock": usando_mock,
            "total_linhas_brutas": total_linhas_brutas,
            "total_servicos_validos": len(registros),
            "total_servicos_mapa": total_mapa,
            "ufs_alcancadas": len(ufs_validas),
            "regioes_alcancadas": len(regioes_validas),
        },
        "registros_anonimizados": registros,
    }

    validar_payload_lgpd(payload, tipo="agregados")
    return payload


def construir_servicos_mapa(
    df_limpo: pd.DataFrame,
    geocodificador: GeocodificadorCenso,
) -> list[dict[str, Any]]:
    """Projeta e geocodifica EXCLUSIVAMENTE serviços com autoriza_mapa == Sim."""
    df_autorizados = df_limpo.loc[df_limpo["_autoriza_mapa"]].reset_index(drop=True)
    servicos: list[dict[str, Any]] = []

    for idx, row in df_autorizados.iterrows():
        uf = row["_uf"] or "NI"
        municipio = limpar_texto(row["_municipio"]) or "Não informado"
        cep_digitos = limpar_digitos(row["CEP do serviço"])
        lat, lng = geocodificador.resolver(cep_digitos, uf, municipio)

        ligado_ies = normalizar_sim_nao(
            row["O serviço está ligado a alguma instituição de ensino ou pesquisa?"]
        )
        nome_ies = (
            limpar_texto(row['Se respondeu "Sim": qual a instituição de ensino ou pesquisa?'])
            if ligado_ies == "Sim"
            else ""
        )

        item = {
            "id_mapa": f"map_{idx + 1:03d}",
            "nome_servico": limpar_texto(row["Nome do serviço"]) or "Serviço de Neuromodulação",
            "sigla": limpar_texto(row["Sigla do serviço (se houver)"]) or None,
            "organizacao": limpar_texto(row["Como o serviço está organizado?"]) or "Não informado",
            "membro_napen": normalizar_sim_nao(row["O serviço faz parte da Rede NAPeN?"]),
            "ligado_ies": ligado_ies,
            "nome_ies": nome_ies or None,
            "regiao": row["_regiao"],
            "uf": uf,
            "municipio": municipio,
            "endereco": limpar_texto(row["Endereço do serviço (rua e número)"]) or None,
            "cep": formatar_cep(row["CEP do serviço"]),
            "lat": lat,
            "lng": lng,
            "atividades": parse_multivalorado(
                row["Que atividades o serviço realiza com neuromodulação não invasiva?"],
                campo="atividades",
            ),
            "gestao": limpar_texto(row["Como é a gestão do serviço?"]) or "Não informada",
            "situacao": limpar_texto(row["Qual a situação atual do serviço?"]) or "Não informada",
            "faixas_etarias": parse_multivalorado(
                row["Que faixas etárias o serviço atende?"], campo="faixas_etarias"
            ),
            "formas_acesso": parse_multivalorado(
                row["Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?"],
                campo="formas_acesso",
            ),
            "tecnicas": parse_multivalorado(
                row["Quais técnicas de neuromodulação o serviço usa?"], campo="tecnicas"
            ),
            "profissoes": parse_multivalorado(
                row["Quais profissões aplicam as técnicas?"], campo="profissoes"
            ),
            "condicoes": parse_multivalorado(
                row["Em quais condições o serviço usa as técnicas?"], campo="condicoes"
            ),
            "site": sanitizar_site(row["Site do serviço"]),
            "instagram": sanitizar_instagram(row["Instagram do serviço"]),
            "telefone": limpar_texto(row["WhatsApp ou telefone do serviço (com DDD)"]) or None,
            "email_publico": sanitizar_email_publico(
                row["E-mail de contato do serviço para o público"]
            ),
        }
        servicos.append({k: v for k, v in item.items() if k in ALLOWLIST_MAPA})

    servicos = desempilhar_coordenadas(servicos)
    validar_payload_lgpd(servicos, tipo="mapa")
    return servicos


def executar_pipeline(
    caminho_entrada: str | Path | None = None,
    diretorio_saida: str | Path = DEFAULT_OUTPUT_DIR,
    *,
    offline: bool = False,
    cache_path: str | Path = DEFAULT_CACHE_PATH,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    csv_path, usando_mock = selecionar_csv_entrada(caminho_entrada)
    df_bruto = pd.read_csv(csv_path, dtype=str, keep_default_na=False)
    df_limpo = preparar_dataframe_censo(df_bruto)

    dados_agregados = construir_dados_agregados(
        df_limpo,
        fonte_nome=csv_path.name,
        usando_mock=usando_mock,
        total_linhas_brutas=len(df_bruto),
    )

    geocodificador = GeocodificadorCenso(cache_path=cache_path, offline=offline)
    servicos_mapa = construir_servicos_mapa(df_limpo, geocodificador)
    geocodificador.salvar_cache()

    out_dir = Path(diretorio_saida)
    out_dir.mkdir(parents=True, exist_ok=True)

    caminho_agregados = out_dir / "dados_agregados.json"
    with caminho_agregados.open("w", encoding="utf-8") as f:
        json.dump(dados_agregados, f, ensure_ascii=False, indent=2)

    caminho_mapa = out_dir / "servicos_mapa.json"
    with caminho_mapa.open("w", encoding="utf-8") as f:
        json.dump(servicos_mapa, f, ensure_ascii=False, indent=2)

    modo = "BASE SIMULADA (MOCK)" if usando_mock else "BASE OFICIAL (data/raw)"
    meta = dados_agregados["metadata"]
    print(f"[ETL NAPeN] Fonte: {csv_path.name} [{modo}]")
    print(
        f"[ETL NAPeN] Linhas brutas: {meta['total_linhas_brutas']} -> "
        f"Válidos: {meta['total_servicos_validos']} | "
        f"Autorizados no mapa: {len(servicos_mapa)} "
        f"(cache hits: {geocodificador.cache_hits}, consultas externas: {geocodificador.consultas_externas})"
    )
    print(f"[ETL NAPeN] Exportados com validação LGPD em: {out_dir}")
    return dados_agregados, servicos_mapa


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Processa o CSV do III Censo da Rede NAPeN com anonimização LGPD e geocodificação."
    )
    parser.add_argument(
        "--input",
        dest="caminho_entrada",
        default=None,
        help="Caminho explícito para o CSV (opcional; detecta data/raw ou mock automaticamente).",
    )
    parser.add_argument(
        "--output-dir",
        dest="diretorio_saida",
        default=str(DEFAULT_OUTPUT_DIR),
        help="Diretório de saída para os JSONs públicos (padrão: web/public/data).",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Não faz chamadas HTTP de geocodificação; usa cache local e centroides embutidos.",
    )
    args = parser.parse_args()
    executar_pipeline(args.caminho_entrada, args.diretorio_saida, offline=args.offline)


if __name__ == "__main__":
    main()
