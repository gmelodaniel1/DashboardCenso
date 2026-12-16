"""Pipeline principal do III Censo da Rede NAPeN (ETL + blindagem LGPD).

Lê o CSV privado mais recente em data/raw/ (ou data/mock_respostas.csv quando o CSV bruto
ainda não possuir respostas), aplica filtro obrigatório de consentimento, deduplicação pela
resposta mais recente, coalesce horizontal das 27 colunas de município e exporta o JSON
anonimizado validado contra allowlist LGPD para web/public/data/dados_agregados.json.
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pandas as pd

from schema_censo import (
    ALLOWLIST_AGREGADOS,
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


def parse_timestamp_serie(serie: pd.Series) -> pd.Series:
    """Converte timestamps brasileiros (dd/mm/yyyy HH:MM:SS) ou ISO para datetime."""
    parsed = pd.to_datetime(serie, format="mixed", dayfirst=True, errors="coerce")
    return parsed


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

    # Procura CSV real com ao menos 1 linha de dados em data/raw/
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
    # 1. Filtro obrigatório de consentimento (LGPD)
    mask_consent = df[col_consentimento].map(lambda v: normalizar_slug(v) == "sim")
    df = df.loc[mask_consent].copy()

    if df.empty:
        return df

    # 2. Timestamp para ordenação decrescente (mais recente primeiro)
    df["_ts"] = parse_timestamp_serie(df["Carimbo de data/hora"])
    df["_ordem_original"] = range(len(df))
    df = df.sort_values(
        by=["_ts", "_ordem_original"], ascending=[False, False], na_position="last"
    )

    # 3. Normalização geográfica (UF, Região, Coalesce das 27 colunas de Município)
    df["_uf"] = df["Em qual estado fica o serviço?"].map(normalizar_uf)
    df["_regiao"] = df["_uf"].map(derivar_regiao)
    df["_municipio"] = coalesce_municipios(df)

    # 4. Chave de deduplicação: CNPJ (apenas dígitos >= 11) ou (nome_normalizado, uf, municipio_normalizado)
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

    # 5. Flag booleana de autorização para aparecer no mapa público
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
        # Garantia extra: projeta apenas chaves da allowlist
        registro_filtrado = {k: v for k, v in registro.items() if k in ALLOWLIST_AGREGADOS}
        registros.append(registro_filtrado)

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


def executar_pipeline(
    caminho_entrada: str | Path | None = None,
    diretorio_saida: str | Path = DEFAULT_OUTPUT_DIR,
) -> dict[str, Any]:
    csv_path, usando_mock = selecionar_csv_entrada(caminho_entrada)
    df_bruto = pd.read_csv(csv_path, dtype=str, keep_default_na=False)
    df_limpo = preparar_dataframe_censo(df_bruto)

    dados_agregados = construir_dados_agregados(
        df_limpo,
        fonte_nome=csv_path.name,
        usando_mock=usando_mock,
        total_linhas_brutas=len(df_bruto),
    )

    out_dir = Path(diretorio_saida)
    out_dir.mkdir(parents=True, exist_ok=True)
    caminho_agregados = out_dir / "dados_agregados.json"
    with caminho_agregados.open("w", encoding="utf-8") as f:
        json.dump(dados_agregados, f, ensure_ascii=False, indent=2)

    modo = "BASE SIMULADA (MOCK)" if usando_mock else "BASE OFICIAL (data/raw)"
    meta = dados_agregados["metadata"]
    print(f"[ETL NAPeN] Fonte: {csv_path.name} [{modo}]")
    print(
        f"[ETL NAPeN] Linhas brutas: {meta['total_linhas_brutas']} -> "
        f"Serviços válidos consentidos/deduplicados: {meta['total_servicos_validos']} "
        f"(autorizados no mapa: {meta['total_servicos_mapa']})"
    )
    print(f"[ETL NAPeN] Exportado e validado LGPD em: {caminho_agregados}")
    return dados_agregados


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Processa o CSV do III Censo da Rede NAPeN com anonimização LGPD."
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
    args = parser.parse_args()
    executar_pipeline(args.caminho_entrada, args.diretorio_saida)


if __name__ == "__main__":
    main()
