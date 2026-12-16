"""Suíte de testes automatizados do ETL e conformidade LGPD do III Censo NAPeN."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd
import pytest

ETL_DIR = Path(__file__).resolve().parent
ROOT_DIR = ETL_DIR.parent
if str(ETL_DIR) not in sys.path:
    sys.path.insert(0, str(ETL_DIR))

from processar_censo import executar_pipeline, preparar_dataframe_censo
from schema_censo import (
    ALLOWLIST_AGREGADOS,
    CAMPOS_IDENTIFICAVEIS_APENAS_MAPA,
    CAMPOS_PROIBIDOS_PUBLICOS,
    COLUNAS_ORIGINAIS,
    validar_payload_lgpd,
)


def test_paridade_65_colunas_com_csv_real_e_mock() -> None:
    raw_csvs = list((ROOT_DIR / "data" / "raw").glob("*.csv"))
    assert raw_csvs, "CSV de cabeçalho original deve existir em data/raw/"

    df_real = pd.read_csv(raw_csvs[0], dtype=str)
    assert list(df_real.columns) == COLUNAS_ORIGINAIS
    assert len(df_real.columns) == 65

    df_mock = pd.read_csv(ROOT_DIR / "data" / "mock_respostas.csv", dtype=str)
    assert list(df_mock.columns) == COLUNAS_ORIGINAIS
    assert len(df_mock) == 24


def test_filtro_consentimento_e_deduplicacao_mais_recente(tmp_path: Path) -> None:
    payload = executar_pipeline(
        caminho_entrada=ROOT_DIR / "data" / "mock_respostas.csv",
        diretorio_saida=tmp_path,
    )
    meta = payload["metadata"]
    registros = payload["registros_anonimizados"]

    # 24 linhas - 3 sem consentimento - 3 duplicatas = 18 serviços válidos
    assert meta["total_linhas_brutas"] == 24
    assert meta["total_servicos_validos"] == 18
    assert meta["total_servicos_mapa"] == 13
    assert len(registros) == 18

    # Garante que nenhuma linha com consentimento != Sim (qtd_equipamentos == 500) entrou
    assert all(r["qtd_equipamentos"] < 100 for r in registros)

    # Garante deduplicação por CNPJ (LNRM-USP ficou com a resposta mais recente: 6 equip., não 99)
    sp_publico_sp = [
        r for r in registros if r["uf"] == "SP" and r["municipio"] == "São Paulo"
    ]
    assert len(sp_publico_sp) == 1
    assert sp_publico_sp[0]["qtd_equipamentos"] == 6
    assert sp_publico_sp[0]["qtd_aplicadores"] == 12

    # Garante deduplicação sem CNPJ por chave composta (Clínica NeuroSul ficou com 5 equip., não 2)
    rs_poa = [
        r for r in registros if r["uf"] == "RS" and r["municipio"] == "Porto Alegre"
    ]
    assert len(rs_poa) == 1
    assert rs_poa[0]["qtd_equipamentos"] == 5


def test_coalesce_27_colunas_incluindo_acre_sem_sufixo() -> None:
    df_mock = pd.read_csv(
        ROOT_DIR / "data" / "mock_respostas.csv", dtype=str, keep_default_na=False
    )
    df_limpo = preparar_dataframe_censo(df_mock)

    linha_ac = df_limpo[df_limpo["_uf"] == "AC"]
    assert len(linha_ac) == 1
    assert linha_ac.iloc[0]["_municipio"] == "Rio Branco"
    assert linha_ac.iloc[0]["_regiao"] == "Norte"

    # Todas as 5 regiões representadas após coalesce e normalização de UF
    assert set(df_limpo["_regiao"].unique()) == {
        "Norte",
        "Nordeste",
        "Centro-Oeste",
        "Sudeste",
        "Sul",
    }


def test_blindagem_lgpd_total_em_dados_agregados(tmp_path: Path) -> None:
    executar_pipeline(
        caminho_entrada=ROOT_DIR / "data" / "mock_respostas.csv",
        diretorio_saida=tmp_path,
    )
    arquivo = tmp_path / "dados_agregados.json"
    conteudo_bruto = arquivo.read_text(encoding="utf-8")
    dados = json.loads(conteudo_bruto)

    # 1. Portão fail-closed deve aprovar o arquivo salvo
    validar_payload_lgpd(dados, tipo="agregados")

    # 2. Nenhuma chave fora da allowlist em nenhum registro
    chaves_proibidas = CAMPOS_PROIBIDOS_PUBLICOS | CAMPOS_IDENTIFICAVEIS_APENAS_MAPA
    for reg in dados["registros_anonimizados"]:
        assert set(reg.keys()).issubset(ALLOWLIST_AGREGADOS)
        assert set(reg.keys()).isdisjoint(chaves_proibidas)

    # 3. Nenhum valor sensível ou marcador "Outra" pode aparecer em qualquer lugar do JSON
    marcadores_proibidos = [
        "@lgpd-teste.org",
        "63.025.530/0001-04",
        "63025530000104",
        "CNES-2078015",
        "NOTA_INTERNA_OUTRA_TECNICA_NAO_EXPORTAR",
        "NOTA_INTERNA_OUTRA_PROFISSAO_NAO_EXPORTAR",
        "NOTA_INTERNA_OUTRA_CONDICAO_NAO_EXPORTAR",
        "LNRM-USP",
        "Ambulatório Privado de Neuromodulação Vitória",
        "Serviço Recusou Consentimento",
    ]
    for marcador in marcadores_proibidos:
        assert marcador not in conteudo_bruto, f"Vazamento LGPD detectado: {marcador}"


def test_validador_lgpd_falha_quando_chave_proibida_e_injetada() -> None:
    payload_vazado = {
        "metadata": {"total_servicos_validos": 1},
        "registros_anonimizados": [
            {
                "id_anonimo": "srv_001",
                "uf": "SP",
                "cnpj": "00000000000191",
            }
        ],
    }
    with pytest.raises(ValueError, match="Violação LGPD"):
        validar_payload_lgpd(payload_vazado, tipo="agregados")

    payload_nome_no_agregado = {
        "metadata": {"total_servicos_validos": 1},
        "registros_anonimizados": [
            {
                "id_anonimo": "srv_001",
                "uf": "SP",
                "nome_servico": "Clínica Exemplo",
            }
        ],
    }
    with pytest.raises(ValueError, match="Violação LGPD"):
        validar_payload_lgpd(payload_nome_no_agregado, tipo="agregados")
