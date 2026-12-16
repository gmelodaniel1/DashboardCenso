"""Suíte de testes automatizados do ETL, geocodificação e conformidade LGPD do III Censo NAPeN."""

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

from geocoding import GeocodificadorCenso, desempilhar_coordenadas
from processar_censo import executar_pipeline, preparar_dataframe_censo
from schema_censo import (
    ALLOWLIST_AGREGADOS,
    ALLOWLIST_MAPA,
    CAMPOS_IDENTIFICAVEIS_APENAS_MAPA,
    CAMPOS_PROIBIDOS_PUBLICOS,
    COLUNAS_ORIGINAIS,
    validar_payload_lgpd,
)


def test_paridade_65_colunas_com_mock_e_csv_raw_se_presente() -> None:
    assert len(COLUNAS_ORIGINAIS) == 65

    df_mock = pd.read_csv(ROOT_DIR / "data" / "mock_respostas.csv", dtype=str)
    assert list(df_mock.columns) == COLUNAS_ORIGINAIS
    assert len(df_mock) == 24

    # data/raw/ é ignorado pelo .gitignore; valida paridade quando o CSV oficial estiver presente localmente
    raw_csvs = list((ROOT_DIR / "data" / "raw").glob("*.csv"))
    for raw_csv in raw_csvs:
        df_real = pd.read_csv(raw_csv, dtype=str, nrows=0)
        assert list(df_real.columns) == COLUNAS_ORIGINAIS


def test_filtro_consentimento_e_deduplicacao_mais_recente(tmp_path: Path) -> None:
    payload, servicos_mapa = executar_pipeline(
        caminho_entrada=ROOT_DIR / "data" / "mock_respostas.csv",
        diretorio_saida=tmp_path,
        offline=True,
        cache_path=tmp_path / "geocode_cache.json",
    )
    meta = payload["metadata"]
    registros = payload["registros_anonimizados"]

    # Metadados públicos não devem expor nome de arquivo bruto nem volume de linhas descartadas
    assert "fonte" not in meta
    assert "total_linhas_brutas" not in meta

    assert meta["total_servicos_validos"] == 18
    assert meta["total_servicos_mapa"] == 13
    assert len(registros) == 18
    assert len(servicos_mapa) == 13

    assert all(r["qtd_equipamentos"] < 100 for r in registros)

    sp_publico_sp = [
        r for r in registros if r["uf"] == "SP" and r["municipio"] == "São Paulo"
    ]
    assert len(sp_publico_sp) == 1
    assert sp_publico_sp[0]["qtd_equipamentos"] == 6
    assert sp_publico_sp[0]["qtd_aplicadores"] == 12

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

    assert set(df_limpo["_regiao"].unique()) == {
        "Norte",
        "Nordeste",
        "Centro-Oeste",
        "Sudeste",
        "Sul",
    }


def test_blindagem_lgpd_total_em_dados_agregados_e_servicos_mapa(tmp_path: Path) -> None:
    executar_pipeline(
        caminho_entrada=ROOT_DIR / "data" / "mock_respostas.csv",
        diretorio_saida=tmp_path,
        offline=True,
        cache_path=tmp_path / "geocode_cache.json",
    )

    conteudo_agg = (tmp_path / "dados_agregados.json").read_text(encoding="utf-8")
    dados_agg = json.loads(conteudo_agg)
    validar_payload_lgpd(dados_agg, tipo="agregados")

    chaves_proibidas_agg = CAMPOS_PROIBIDOS_PUBLICOS | CAMPOS_IDENTIFICAVEIS_APENAS_MAPA
    for reg in dados_agg["registros_anonimizados"]:
        assert set(reg.keys()).issubset(ALLOWLIST_AGREGADOS)
        assert set(reg.keys()).isdisjoint(chaves_proibidas_agg)

    marcadores_privados = [
        "@lgpd-teste.org",
        "63.025.530/0001-04",
        "63025530000104",
        "CNES-2078015",
        "NOTA_INTERNA_OUTRA_TECNICA_NAO_EXPORTAR",
        "NOTA_INTERNA_OUTRA_PROFISSAO_NAO_EXPORTAR",
        "NOTA_INTERNA_OUTRA_CONDICAO_NAO_EXPORTAR",
        "Serviço Recusou Consentimento",
    ]
    for marcador in marcadores_privados:
        assert marcador not in conteudo_agg, f"Vazamento LGPD em agregados: {marcador}"

    assert "LNRM-USP" not in conteudo_agg
    assert "Ambulatório Privado de Neuromodulação Vitória" not in conteudo_agg

    conteudo_mapa = (tmp_path / "servicos_mapa.json").read_text(encoding="utf-8")
    dados_mapa = json.loads(conteudo_mapa)
    validar_payload_lgpd(dados_mapa, tipo="mapa")

    assert len(dados_mapa) == 13
    for srv in dados_mapa:
        assert set(srv.keys()).issubset(ALLOWLIST_MAPA)
        assert set(srv.keys()).isdisjoint(CAMPOS_PROIBIDOS_PUBLICOS)
        assert -34.0 <= srv["lat"] <= 6.0
        assert -74.0 <= srv["lng"] <= -34.0

    for marcador in marcadores_privados:
        assert marcador not in conteudo_mapa, f"Vazamento LGPD no mapa: {marcador}"

    ocultos_esperados = [
        "Ambulatório Privado de Neuromodulação Vitória",
        "Grupo de Estudos em Neuromodulação de Ribeirão Preto",
        "Serviço de Neuromodulação de João Pessoa",
        "Núcleo Catarinense de Neuromodulação",
        "Núcleo de Reabilitação Neuromotora do Acre",
    ]
    for nome_oculto in ocultos_esperados:
        assert nome_oculto not in conteudo_mapa, f"Serviço não autorizado vazou no mapa: {nome_oculto}"

    campinas = next(s for s in dados_mapa if s["municipio"] == "Campinas")
    assert campinas["site"] == "https://cieccampinas.com.br"
    assert campinas["instagram"] == "@cieccampinas"


def test_cache_offline_nao_envenena_execucao_online(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    cache_file = tmp_path / "geocode_cache.json"

    # 1. Execução offline grava apenas chaves municipais (nunca cep:* com centroide_offline)
    executar_pipeline(
        caminho_entrada=ROOT_DIR / "data" / "mock_respostas.csv",
        diretorio_saida=tmp_path,
        offline=True,
        cache_path=cache_file,
    )
    assert cache_file.exists()
    cache_dados = json.loads(cache_file.read_text(encoding="utf-8"))
    assert len(cache_dados) == 13
    assert all(not k.startswith("cep:") for k in cache_dados)

    # 2. Segunda execução offline reaproveita cache municipal sem consultas externas
    geo_off = GeocodificadorCenso(cache_path=cache_file, offline=True)
    geo_off.resolver("05403000", "SP", "São Paulo")
    assert geo_off.cache_hits == 1
    assert geo_off.consultas_externas == 0

    # 3. Execução online subsequente ignora centroide_offline e consulta BrasilAPI para o CEP
    geo_on = GeocodificadorCenso(cache_path=cache_file, offline=False)
    monkeypatch.setattr(geo_on, "_consultar_brasilapi_cep", lambda cep: (-23.5561, -46.6697))
    lat, lng = geo_on.resolver("05403000", "SP", "São Paulo")
    assert (lat, lng) == (-23.5561, -46.6697)
    assert geo_on.cache["cep:05403000"]["origem"] == "brasilapi"

    # 4. Anti-sobreposição separa coordenadas idênticas de forma determinística
    duplicados = [
        {"id_mapa": "map_001", "lat": -23.5505, "lng": -46.6333},
        {"id_mapa": "map_002", "lat": -23.5505, "lng": -46.6333},
        {"id_mapa": "map_003", "lat": -23.5505, "lng": -46.6333},
    ]
    separados = desempilhar_coordenadas(duplicados)
    assert len({(s["lat"], s["lng"]) for s in separados}) == 3


def test_validador_lgpd_falha_quando_chave_proibida_e_injetada() -> None:
    with pytest.raises(ValueError, match="Violação LGPD"):
        validar_payload_lgpd(
            {
                "metadata": {"total_servicos_validos": 1},
                "registros_anonimizados": [{"id_anonimo": "srv_001", "cnpj": "00000000000191"}],
            },
            tipo="agregados",
        )

    with pytest.raises(ValueError, match="Violação LGPD"):
        validar_payload_lgpd(
            [{"id_mapa": "map_001", "email_respondente": "privado@teste.com"}],
            tipo="mapa",
        )
