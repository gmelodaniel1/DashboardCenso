"""Gera base simulada enxuta (24 linhas) com as 65 colunas exatas do III Censo NAPeN.

Inclui propositalmente todos os cenários de borda para validar o ETL e a LGPD:
- 18 serviços válidos únicos cobrindo as 5 regiões do Brasil (incluindo AC na coluna sem sufixo)
- 3 submissões duplicadas (2 pelo mesmo CNPJ com máscaras distintas + 1 sem CNPJ por Nome/UF/Município)
- 3 submissões sem consentimento ("Não" ou vazio) -> devem ser descartadas
- 5 dos 18 serviços válidos com autorização de mapa == "Não" -> entram apenas nos agregados
- Campos privados e abertos "Outra" com marcadores rastreáveis para auditoria LGPD
"""

from __future__ import annotations

import csv
from pathlib import Path
from typing import Any

from schema_censo import COLUNA_MUNICIPIO_POR_UF, COLUNAS_ORIGINAIS

ROOT_DIR = Path(__file__).resolve().parent.parent
SAIDA_MOCK = ROOT_DIR / "data" / "mock_respostas.csv"


def montar_linha(dados: dict[str, Any]) -> dict[str, str]:
    """Monta um dicionário completo com as 65 colunas exatas do formulário."""
    linha = {col: "" for col in COLUNAS_ORIGINAIS}
    uf = dados["uf"]
    col_mun = COLUNA_MUNICIPIO_POR_UF[uf]

    linha["Carimbo de data/hora"] = dados["timestamp"]
    linha[
        "Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?"
    ] = dados.get("consentimento", "Sim")
    linha["Qual é o seu vínculo com o serviço?"] = dados.get("vinculo", "Coordenador(a)")
    linha["Seu e-mail para contato"] = dados["email_privado"]
    linha["Nome do serviço"] = dados["nome"]
    linha["Sigla do serviço (se houver)"] = dados.get("sigla", "")
    linha["O serviço possui CNPJ?"] = "Sim" if dados.get("cnpj") else "Não"
    linha["CNPJ do serviço"] = dados.get("cnpj", "")
    linha["Número do CNES do serviço (se houver)"] = dados.get("cnes", "")
    linha["Como o serviço está organizado?"] = dados["organizacao"]
    linha["Este serviço já respondeu a alguma edição anterior do Censo NAPeN?"] = dados.get(
        "respondeu_anterior", "Não"
    )
    linha["O serviço faz parte da Rede NAPeN?"] = dados["membro_napen"]
    linha["Se faz parte: em que ano o serviço aderiu à Rede NAPeN?"] = str(
        dados.get("ano_adesao", "")
    )
    linha["O serviço está ligado a alguma instituição de ensino ou pesquisa?"] = dados["ligado_ies"]
    linha['Se respondeu "Sim": qual a instituição de ensino ou pesquisa?'] = dados.get(
        "nome_ies", ""
    )
    linha["Em qual estado fica o serviço?"] = dados.get("estado_bruto", uf)
    linha[col_mun] = dados["municipio"]
    linha["Endereço do serviço (rua e número)"] = dados.get("endereco", "")
    linha["CEP do serviço"] = dados.get("cep", "")
    linha["Que atividades o serviço realiza com neuromodulação não invasiva?"] = ", ".join(
        dados["atividades"]
    )
    linha["Como é a gestão do serviço?"] = dados["gestao"]
    linha["Qual a situação atual do serviço?"] = dados.get("situacao", "Ativo")
    linha["Em que ano o serviço começou a oferecer neuromodulação não invasiva?"] = str(
        dados["ano_inicio"]
    )
    linha[
        "Em média, qual a proporção dos atendimentos do serviço que envolve neuromodulação não invasiva?"
    ] = dados.get("proporcao", "Entre 25% e 50%")
    linha["Que faixas etárias o serviço atende?"] = ", ".join(dados["faixas_etarias"])
    linha["Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?"] = ", ".join(
        dados["formas_acesso"]
    )
    linha["Quais técnicas de neuromodulação o serviço usa?"] = ", ".join(dados["tecnicas"])
    linha['Se marcou "Outra": qual técnica?'] = dados.get("outra_tecnica", "")
    linha["Quantas pessoas aplicam as técnicas no serviço, incluindo você?"] = str(
        dados["qtd_aplicadores"]
    )
    linha["Quantos equipamentos de neuromodulação o serviço tem?"] = str(dados["qtd_equipamentos"])
    linha["Quais profissões aplicam as técnicas?"] = ", ".join(dados["profissoes"])
    linha['Se marcou "Outra": qual profissão?'] = dados.get("outra_profissao", "")
    linha["Em quais condições o serviço usa as técnicas?"] = ", ".join(dados["condicoes"])
    linha['Se marcou "Outra": qual condição?'] = dados.get("outra_condicao", "")
    linha["Site do serviço"] = dados.get("site", "")
    linha["Instagram do serviço"] = dados.get("instagram", "")
    linha["WhatsApp ou telefone do serviço (com DDD)"] = dados.get("telefone", "")
    linha["E-mail de contato do serviço para o público"] = dados.get("email_publico", "")
    linha["Você autoriza que o serviço apareça no mapa público da Rede NAPeN?"] = dados[
        "autoriza_mapa"
    ]
    return linha


def gerar_registros_mock() -> list[dict[str, str]]:
    """Retorna 24 linhas (18 válidas únicas + 3 duplicadas + 3 sem consentimento)."""
    base_servicos: list[dict[str, Any]] = [
        # --- SUDESTE (6 serviços) ---
        {
            "timestamp": "12/11/2026 14:20:00",
            "email_privado": "privado.sp01@lgpd-teste.org",
            "nome": "Laboratório de Neuromodulação e Reabilitação Motora USP",
            "sigla": "LNRM-USP",
            "cnpj": "63.025.530/0001-04",
            "cnes": "CNES-2078015",
            "organizacao": "Laboratório ou grupo acadêmico",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2019,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade de São Paulo (USP)",
            "uf": "SP",
            "estado_bruto": "São Paulo",
            "municipio": "São Paulo",
            "endereco": "Av. Dr. Enéas Carvalho de Aguiar, 255",
            "cep": "05403-000",
            "atividades": ["Pesquisa científica", "Assistência clínica", "Ensino / Capacitação"],
            "gestao": "Pública",
            "ano_inicio": 2016,
            "proporcao": "Mais de 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["SUS", "Projetos de pesquisa (gratuito)"],
            "tecnicas": ["ETCC / tDCS", "EMT / rTMS", "ETCA / tACS"],
            "qtd_aplicadores": 12,
            "qtd_equipamentos": 6,
            "profissoes": ["Fisioterapia", "Medicina", "Fonoaudiologia"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)", "Dor crônica", "Doença de Parkinson"],
            "site": "https://lnrm.usp.br",
            "instagram": "@lnrm.usp",
            "telefone": "(11) 98765-4321",
            "email_publico": "contato@lnrm-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "14/11/2026 09:10:00",
            "email_privado": "privado.sp02@lgpd-teste.org",
            "nome": "Centro Integrado de Estimulação Cerebral Campinas",
            "sigla": "CIEC",
            "cnpj": "11.222.333/0001-81",
            "cnes": "CNES-3109921",
            "organizacao": "Clínica ou consultório especializado",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2021,
            "ligado_ies": "Não",
            "uf": "SP",
            "municipio": "Campinas",
            "endereco": "Rua Coronel Quirino, 1450",
            "cep": "13025-002",
            "atividades": ["Assistência clínica"],
            "gestao": "Privada",
            "ano_inicio": 2020,
            "proporcao": "Entre 50% e 75%",
            "faixas_etarias": ["Adolescentes (12 a 17 anos)", "Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["Particular", "Convênio / Plano de saúde"],
            "tecnicas": ["EMT / rTMS", "ETCC / tDCS"],
            "qtd_aplicadores": 5,
            "qtd_equipamentos": 3,
            "profissoes": ["Medicina", "Psicologia", "Fisioterapia"],
            "condicoes": ["Depressão", "Transtornos de ansiedade", "Dor crônica"],
            "site": "cieccampinas.com.br",
            "instagram": "@cieccampinas",
            "telefone": "(19) 99123-4500",
            "email_publico": "atendimento@ciec-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "15/11/2026 16:45:00",
            "email_privado": "privado.mg01@lgpd-teste.org",
            "nome": "Núcleo de Neuromodulação Funcional de Minas Gerais",
            "sigla": "NNF-UFMG",
            "cnpj": "17.217.985/0001-04",
            "cnes": "CNES-2190441",
            "organizacao": "Hospital universitário ou serviço ambulatorial",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2020,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade Federal de Minas Gerais (UFMG)",
            "uf": "MG",
            "estado_bruto": "Minas Gerais",
            "municipio": "Belo Horizonte",
            "endereco": "Av. Alfredo Balena, 110",
            "cep": "30130-100",
            "atividades": ["Pesquisa científica", "Assistência clínica", "Extensão universitária"],
            "gestao": "Pública",
            "ano_inicio": 2018,
            "proporcao": "Entre 25% e 50%",
            "faixas_etarias": ["Crianças (0 a 11 anos)", "Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["SUS", "Projetos de pesquisa (gratuito)"],
            "tecnicas": ["ETCC / tDCS", "Estimulação elétrica periférica / funcional"],
            "qtd_aplicadores": 9,
            "qtd_equipamentos": 4,
            "profissoes": ["Fisioterapia", "Terapia Ocupacional"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)", "Paralisia cerebral", "Doença de Parkinson"],
            "site": "https://nnf.ufmg-exemplo.br",
            "instagram": "@nnf.ufmg",
            "telefone": "(31) 3409-9900",
            "email_publico": "nnf@ufmg-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "16/11/2026 11:05:00",
            "email_privado": "privado.rj01@lgpd-teste.org",
            "nome": "Instituto Carioca de Neuromodulação Clínica",
            "sigla": "ICNC",
            "cnpj": "22.333.444/0001-55",
            "organizacao": "Clínica ou consultório especializado",
            "membro_napen": "Não",
            "ligado_ies": "Não",
            "uf": "RJ",
            "municipio": "Rio de Janeiro",
            "endereco": "Av. das Américas, 500",
            "cep": "22640-100",
            "atividades": ["Assistência clínica"],
            "gestao": "Privada",
            "ano_inicio": 2022,
            "proporcao": "Mais de 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["Particular"],
            "tecnicas": ["EMT / rTMS", "Estimulação transcutânea do nervo vago (tVNS)"],
            "qtd_aplicadores": 4,
            "qtd_equipamentos": 2,
            "profissoes": ["Medicina", "Enfermagem"],
            "condicoes": ["Depressão", "Zumbido", "Dor crônica"],
            "site": "https://icnc-exemplo.com.br",
            "instagram": "@icnc.rj",
            "telefone": "(21) 98811-2233",
            "email_publico": "contato@icnc-exemplo.com.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "17/11/2026 08:30:00",
            "email_privado": "privado.es01@lgpd-teste.org",
            "nome": "Ambulatório Privado de Neuromodulação Vitória (Confidencial)",
            "sigla": "APNV",
            "cnpj": "33.444.555/0001-10",
            "organizacao": "Clínica ou consultório especializado",
            "membro_napen": "Não",
            "ligado_ies": "Não",
            "uf": "ES",
            "municipio": "Vitória",
            "endereco": "Av. Nossa Senhora da Penha, 1200",
            "cep": "29055-131",
            "atividades": ["Assistência clínica"],
            "gestao": "Privada",
            "ano_inicio": 2023,
            "proporcao": "Menos de 25%",
            "faixas_etarias": ["Adultos (18 a 59 anos)"],
            "formas_acesso": ["Particular", "Convênio / Plano de saúde"],
            "tecnicas": ["ETCC / tDCS", "Outra"],
            "outra_tecnica": "NOTA_INTERNA_OUTRA_TECNICA_NAO_EXPORTAR",
            "qtd_aplicadores": 2,
            "qtd_equipamentos": 1,
            "profissoes": ["Fisioterapia", "Outra"],
            "outra_profissao": "NOTA_INTERNA_OUTRA_PROFISSAO_NAO_EXPORTAR",
            "condicoes": ["Dor crônica", "Outra"],
            "outra_condicao": "NOTA_INTERNA_OUTRA_CONDICAO_NAO_EXPORTAR",
            "autoriza_mapa": "Não",
        },
        {
            "timestamp": "18/11/2026 10:15:00",
            "email_privado": "privado.sp03@lgpd-teste.org",
            "nome": "Grupo de Estudos em Neuromodulação de Ribeirão Preto",
            "sigla": "GEN-RP",
            "organizacao": "Laboratório ou grupo acadêmico",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2022,
            "ligado_ies": "Sim",
            "nome_ies": "USP Ribeirão Preto",
            "uf": "SP",
            "municipio": "Ribeirão Preto",
            "endereco": "Av. Bandeirantes, 3900",
            "cep": "14049-900",
            "atividades": ["Pesquisa científica", "Ensino / Capacitação"],
            "gestao": "Pública",
            "ano_inicio": 2019,
            "proporcao": "Mais de 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["Projetos de pesquisa (gratuito)"],
            "tecnicas": ["ETCC / tDCS", "ETRA / tRNS"],
            "qtd_aplicadores": 7,
            "qtd_equipamentos": 3,
            "profissoes": ["Fisioterapia", "Biomedicina", "Psicologia"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)", "Declínio cognitivo / Demências"],
            "autoriza_mapa": "Não",
        },
        # --- NORDESTE (5 serviços) ---
        {
            "timestamp": "19/11/2026 15:00:00",
            "email_privado": "privado.pe01@lgpd-teste.org",
            "nome": "Laboratório de Neurociência Aplicada UFPE",
            "sigla": "LANA-UFPE",
            "cnpj": "24.134.488/0001-08",
            "organizacao": "Laboratório ou grupo acadêmico",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2018,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade Federal de Pernambuco (UFPE)",
            "uf": "PE",
            "estado_bruto": "Pernambuco",
            "municipio": "Recife",
            "endereco": "Av. Prof. Moraes Rego, 1235",
            "cep": "50670-901",
            "atividades": ["Pesquisa científica", "Assistência clínica", "Ensino / Capacitação", "Extensão universitária"],
            "gestao": "Pública",
            "ano_inicio": 2015,
            "proporcao": "Mais de 75%",
            "faixas_etarias": ["Crianças (0 a 11 anos)", "Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["SUS", "Projetos de pesquisa (gratuito)"],
            "tecnicas": ["ETCC / tDCS", "EMT / rTMS", "ETCA / tACS"],
            "qtd_aplicadores": 15,
            "qtd_equipamentos": 7,
            "profissoes": ["Fisioterapia", "Fonoaudiologia", "Terapia Ocupacional"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)", "Doença de Parkinson", "Afasia"],
            "site": "https://lana.ufpe-exemplo.br",
            "instagram": "@lanaufpe",
            "telefone": "(81) 99900-1122",
            "email_publico": "lana@ufpe-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "20/11/2026 09:40:00",
            "email_privado": "privado.ba01@lgpd-teste.org",
            "nome": "Centro de Neuromodulação da Bahia",
            "sigla": "CNBA",
            "cnpj": "44.555.666/0001-22",
            "organizacao": "Serviço multidisciplinar de reabilitação",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2020,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade Federal da Bahia (UFBA)",
            "uf": "BA",
            "municipio": "Salvador",
            "endereco": "Av. Reitor Miguel Calmon, s/n",
            "cep": "40110-100",
            "atividades": ["Assistência clínica", "Pesquisa científica"],
            "gestao": "Mista (público-privada)",
            "ano_inicio": 2019,
            "proporcao": "Entre 50% e 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["SUS", "Particular"],
            "tecnicas": ["ETCC / tDCS", "Estimulação transcutânea do nervo vago (tVNS)"],
            "qtd_aplicadores": 6,
            "qtd_equipamentos": 3,
            "profissoes": ["Fisioterapia", "Medicina", "Psicologia"],
            "condicoes": ["Dor crônica", "Depressão", "AVC (Acidente Vascular Cerebral)"],
            "site": "https://cnba-exemplo.org.br",
            "instagram": "@cnba.neuro",
            "telefone": "(71) 98700-3344",
            "email_publico": "contato@cnba-exemplo.org.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "21/11/2026 13:20:00",
            "email_privado": "privado.ce01@lgpd-teste.org",
            "nome": "Núcleo Cearense de Reabilitação e Neuromodulação",
            "sigla": "NCRN",
            "cnpj": "55.666.777/0001-33",
            "organizacao": "Clínica ou consultório especializado",
            "membro_napen": "Sim",
            "ano_adesao": 2023,
            "ligado_ies": "Não",
            "uf": "CE",
            "municipio": "Fortaleza",
            "endereco": "Av. Santos Dumont, 2828",
            "cep": "60150-161",
            "atividades": ["Assistência clínica", "Ensino / Capacitação"],
            "gestao": "Privada",
            "ano_inicio": 2021,
            "proporcao": "Entre 50% e 75%",
            "faixas_etarias": ["Crianças (0 a 11 anos)", "Adolescentes (12 a 17 anos)", "Adultos (18 a 59 anos)"],
            "formas_acesso": ["Particular", "Convênio / Plano de saúde"],
            "tecnicas": ["ETCC / tDCS", "Estimulação elétrica periférica / funcional"],
            "qtd_aplicadores": 5,
            "qtd_equipamentos": 3,
            "profissoes": ["Fisioterapia", "Fonoaudiologia"],
            "condicoes": ["Transtorno do Espectro Autista (TEA)", "Paralisia cerebral", "Afasia"],
            "instagram": "@ncrn.fortaleza",
            "telefone": "(85) 99111-4455",
            "email_publico": "ncrn@exemplo.com.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "22/11/2026 17:10:00",
            "email_privado": "privado.rn01@lgpd-teste.org",
            "nome": "Grupo de Pesquisa em Neuromodulação do RN",
            "sigla": "GPN-UFRN",
            "organizacao": "Laboratório ou grupo acadêmico",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2019,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade Federal do Rio Grande do Norte (UFRN)",
            "uf": "RN",
            "municipio": "Natal",
            "endereco": "Campus Universitário Lagoa Nova, s/n",
            "cep": "59078-970",
            "atividades": ["Pesquisa científica", "Extensão universitária"],
            "gestao": "Pública",
            "ano_inicio": 2017,
            "proporcao": "Mais de 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["Projetos de pesquisa (gratuito)", "SUS"],
            "tecnicas": ["ETCC / tDCS", "ETCA / tACS"],
            "qtd_aplicadores": 10,
            "qtd_equipamentos": 5,
            "profissoes": ["Fisioterapia", "Educação Física"],
            "condicoes": ["Dor crônica", "Doença de Parkinson"],
            "site": "https://gpn.ufrn-exemplo.br",
            "email_publico": "gpn@ufrn-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "23/11/2026 10:00:00",
            "email_privado": "privado.pb01@lgpd-teste.org",
            "nome": "Serviço de Neuromodulação de João Pessoa (Não público)",
            "organizacao": "Clínica ou consultório especializado",
            "membro_napen": "Não",
            "ligado_ies": "Não",
            "uf": "PB",
            "municipio": "João Pessoa",
            "cep": "58039-000",
            "atividades": ["Assistência clínica"],
            "gestao": "Privada",
            "ano_inicio": 2024,
            "proporcao": "Menos de 25%",
            "faixas_etarias": ["Adultos (18 a 59 anos)"],
            "formas_acesso": ["Particular"],
            "tecnicas": ["ETCC / tDCS"],
            "qtd_aplicadores": 2,
            "qtd_equipamentos": 1,
            "profissoes": ["Psicologia"],
            "condicoes": ["Depressão", "Transtornos de ansiedade"],
            "autoriza_mapa": "Não",
        },
        # --- SUL (3 serviços) ---
        {
            "timestamp": "24/11/2026 14:30:00",
            "email_privado": "privado.rs01@lgpd-teste.org",
            "nome": "Clínica NeuroSul",
            "sigla": "NeuroSul",
            "organizacao": "Serviço multidisciplinar de reabilitação",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2021,
            "ligado_ies": "Não",
            "uf": "RS",
            "estado_bruto": "Rio Grande do Sul",
            "municipio": "Porto Alegre",
            "endereco": "Av. Ipiranga, 6681",
            "cep": "90619-900",
            "atividades": ["Assistência clínica", "Ensino / Capacitação"],
            "gestao": "Privada",
            "ano_inicio": 2019,
            "proporcao": "Entre 50% e 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["Particular", "Convênio / Plano de saúde"],
            "tecnicas": ["EMT / rTMS", "ETCC / tDCS"],
            "qtd_aplicadores": 8,
            "qtd_equipamentos": 5,  # Versão MAIS RECENTE (duplicata antiga terá 2)
            "profissoes": ["Medicina", "Fisioterapia", "Psicologia"],
            "condicoes": ["Depressão", "AVC (Acidente Vascular Cerebral)", "Dor crônica"],
            "site": "https://neurosul-exemplo.com.br",
            "instagram": "@clinica.neurosul",
            "telefone": "(51) 99222-6677",
            "email_publico": "contato@neurosul-exemplo.com.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "25/11/2026 11:15:00",
            "email_privado": "privado.pr01@lgpd-teste.org",
            "nome": "Centro Paranaense de Estimulação Transcraniana",
            "sigla": "CPET",
            "cnpj": "66.777.888/0001-44",
            "organizacao": "Hospital filantrópico / reabilitação",
            "membro_napen": "Sim",
            "ano_adesao": 2022,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade Federal do Paraná (UFPR)",
            "uf": "PR",
            "municipio": "Curitiba",
            "endereco": "Rua General Carneiro, 181",
            "cep": "80060-900",
            "atividades": ["Assistência clínica", "Pesquisa científica"],
            "gestao": "Filantrópica",
            "ano_inicio": 2020,
            "proporcao": "Entre 25% e 50%",
            "faixas_etarias": ["Crianças (0 a 11 anos)", "Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["SUS", "Filantrópico / Gratuito"],
            "tecnicas": ["ETCC / tDCS", "Estimulação elétrica periférica / funcional"],
            "qtd_aplicadores": 6,
            "qtd_equipamentos": 3,
            "profissoes": ["Fisioterapia", "Terapia Ocupacional"],
            "condicoes": ["Lesão medular", "Traumatismo cranioencefálico (TCE)", "AVC (Acidente Vascular Cerebral)"],
            "site": "https://cpet-exemplo.org.br",
            "telefone": "(41) 3360-1800",
            "email_publico": "cpet@exemplo.org.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "26/11/2026 09:00:00",
            "email_privado": "privado.sc01@lgpd-teste.org",
            "nome": "Núcleo Catarinense de Neuromodulação (Oculto)",
            "organizacao": "Laboratório ou grupo acadêmico",
            "membro_napen": "Não",
            "ligado_ies": "Sim",
            "nome_ies": "UDESC",
            "uf": "SC",
            "municipio": "Florianópolis",
            "cep": "88080-350",
            "atividades": ["Pesquisa científica"],
            "gestao": "Pública",
            "ano_inicio": 2022,
            "proporcao": "Entre 25% e 50%",
            "faixas_etarias": ["Adultos (18 a 59 anos)"],
            "formas_acesso": ["Projetos de pesquisa (gratuito)"],
            "tecnicas": ["ETCC / tDCS"],
            "qtd_aplicadores": 3,
            "qtd_equipamentos": 2,
            "profissoes": ["Fisioterapia"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)"],
            "autoriza_mapa": "Não",
        },
        # --- CENTRO-OESTE (2 serviços) ---
        {
            "timestamp": "27/11/2026 16:00:00",
            "email_privado": "privado.df01@lgpd-teste.org",
            "nome": "Unidade de Neuromodulação Clínica de Brasília",
            "sigla": "UNCB",
            "cnpj": "77.888.999/0001-66",
            "organizacao": "Hospital universitário ou serviço ambulatorial",
            "respondeu_anterior": "Sim",
            "membro_napen": "Sim",
            "ano_adesao": 2021,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade de Brasília (UnB)",
            "uf": "DF",
            "estado_bruto": "Distrito Federal",
            "municipio": "Brasília",
            "endereco": "SGAN 605, Av. L2 Norte",
            "cep": "70840-901",
            "atividades": ["Assistência clínica", "Pesquisa científica", "Ensino / Capacitação"],
            "gestao": "Pública",
            "ano_inicio": 2019,
            "proporcao": "Entre 50% e 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["SUS", "Projetos de pesquisa (gratuito)"],
            "tecnicas": ["ETCC / tDCS", "EMT / rTMS"],
            "qtd_aplicadores": 7,
            "qtd_equipamentos": 4,
            "profissoes": ["Medicina", "Fisioterapia", "Psicologia"],
            "condicoes": ["Depressão", "AVC (Acidente Vascular Cerebral)", "Declínio cognitivo / Demências"],
            "site": "https://uncb-exemplo.br",
            "instagram": "@uncb.brasilia",
            "telefone": "(61) 99333-8899",
            "email_publico": "uncb@exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "28/11/2026 10:20:00",
            "email_privado": "privado.go01@lgpd-teste.org",
            "nome": "Espaço NeuroReab Goiânia",
            "sigla": "NeuroReab-GO",
            "cnpj": "88.999.000/0001-77",
            "organizacao": "Clínica ou consultório especializado",
            "membro_napen": "Não",
            "ligado_ies": "Não",
            "uf": "GO",
            "municipio": "Goiânia",
            "endereco": "Av. T-10, 1300",
            "cep": "74223-060",
            "atividades": ["Assistência clínica"],
            "gestao": "Privada",
            "ano_inicio": 2023,
            "proporcao": "Entre 25% e 50%",
            "faixas_etarias": ["Crianças (0 a 11 anos)", "Adultos (18 a 59 anos)"],
            "formas_acesso": ["Particular"],
            "tecnicas": ["ETCC / tDCS", "Estimulação elétrica periférica / funcional"],
            "qtd_aplicadores": 4,
            "qtd_equipamentos": 2,
            "profissoes": ["Fisioterapia", "Fonoaudiologia"],
            "condicoes": ["Transtorno do Espectro Autista (TEA)", "Paralisia cerebral"],
            "instagram": "@neuroreab.go",
            "telefone": "(62) 98444-5566",
            "email_publico": "contato@neuroreabgo-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        # --- NORTE (2 serviços, incluindo AC na coluna "Em qual município?" sem sufixo!) ---
        {
            "timestamp": "29/11/2026 13:45:00",
            "email_privado": "privado.pa01@lgpd-teste.org",
            "nome": "Laboratório Amazônico de Neuromodulação UFPA",
            "sigla": "LAN-UFPA",
            "cnpj": "34.621.748/0001-23",
            "organizacao": "Laboratório ou grupo acadêmico",
            "membro_napen": "Sim",
            "ano_adesao": 2023,
            "ligado_ies": "Sim",
            "nome_ies": "Universidade Federal do Pará (UFPA)",
            "uf": "PA",
            "estado_bruto": "Pará",
            "municipio": "Belém",
            "endereco": "Rua Augusto Corrêa, 01",
            "cep": "66075-110",
            "atividades": ["Pesquisa científica", "Extensão universitária"],
            "gestao": "Pública",
            "ano_inicio": 2021,
            "proporcao": "Mais de 75%",
            "faixas_etarias": ["Adultos (18 a 59 anos)", "Idosos (60 anos ou mais)"],
            "formas_acesso": ["Projetos de pesquisa (gratuito)", "SUS"],
            "tecnicas": ["ETCC / tDCS"],
            "qtd_aplicadores": 6,
            "qtd_equipamentos": 3,
            "profissoes": ["Fisioterapia", "Biomedicina"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)", "Dor crônica"],
            "site": "https://lan.ufpa-exemplo.br",
            "instagram": "@lan.ufpa",
            "telefone": "(91) 98111-7788",
            "email_publico": "lan@ufpa-exemplo.br",
            "autoriza_mapa": "Sim",
        },
        {
            "timestamp": "30/11/2026 11:00:00",
            "email_privado": "privado.ac01@lgpd-teste.org",
            "nome": "Núcleo de Reabilitação Neuromotora do Acre",
            "sigla": "NRN-AC",
            "organizacao": "Serviço multidisciplinar de reabilitação",
            "membro_napen": "Não",
            "ligado_ies": "Não",
            "uf": "AC",
            "estado_bruto": "Acre",
            "municipio": "Rio Branco",
            "endereco": "Av. Ceará, 1800",
            "cep": "69918-111",
            "atividades": ["Assistência clínica"],
            "gestao": "Privada",
            "situacao": "Em implantação",
            "ano_inicio": 2025,
            "proporcao": "Menos de 25%",
            "faixas_etarias": ["Adultos (18 a 59 anos)"],
            "formas_acesso": ["Particular"],
            "tecnicas": ["ETCC / tDCS"],
            "qtd_aplicadores": 2,
            "qtd_equipamentos": 1,
            "profissoes": ["Fisioterapia"],
            "condicoes": ["AVC (Acidente Vascular Cerebral)", "Lesão medular"],
            "autoriza_mapa": "Não",
        },
    ]

    # 3 submissões DUPLICADAS (timestamps mais antigos -> devem ser descartadas pelo ETL)
    duplicatas: list[dict[str, Any]] = [
        # Duplicata 1: mesmo CNPJ do LNRM-USP (sem máscara), timestamp anterior, qtd_equipamentos desatualizada (99)
        {
            **base_servicos[0],
            "timestamp": "01/11/2026 10:00:00",
            "cnpj": "63025530000104",
            "qtd_equipamentos": 99,
            "qtd_aplicadores": 99,
            "email_privado": "duplicata.cnpj1@lgpd-teste.org",
        },
        # Duplicata 2: mesmo CNPJ do CIEC Campinas, timestamp anterior
        {
            **base_servicos[1],
            "timestamp": "05/11/2026 08:00:00",
            "cnpj": "11222333000181",
            "qtd_equipamentos": 1,
            "email_privado": "duplicata.cnpj2@lgpd-teste.org",
        },
        # Duplicata 3: SEM CNPJ, mesmo Nome/UF/Município da Clínica NeuroSul com variação de caixa/acento
        {
            **base_servicos[11],
            "timestamp": "10/11/2026 09:00:00",
            "nome": "clinica neurosul",
            "municipio": "porto alegre",
            "qtd_equipamentos": 2,
            "email_privado": "duplicata.composta@lgpd-teste.org",
        },
    ]

    # 3 submissões SEM CONSENTIMENTO (devem ser 100% descartadas)
    sem_consentimento: list[dict[str, Any]] = [
        {
            **base_servicos[0],
            "timestamp": "01/12/2026 09:00:00",
            "consentimento": "Não",
            "nome": "Serviço Recusou Consentimento 1",
            "cnpj": "99.999.999/0001-01",
            "email_privado": "recusa1@lgpd-teste.org",
            "qtd_equipamentos": 500,
        },
        {
            **base_servicos[6],
            "timestamp": "02/12/2026 09:00:00",
            "consentimento": "Não concordo",
            "nome": "Serviço Recusou Consentimento 2",
            "cnpj": "99.999.999/0001-02",
            "email_privado": "recusa2@lgpd-teste.org",
            "qtd_equipamentos": 500,
        },
        {
            **base_servicos[12],
            "timestamp": "03/12/2026 09:00:00",
            "consentimento": "",
            "nome": "Serviço Consentimento Vazio",
            "cnpj": "99.999.999/0001-03",
            "email_privado": "recusa3@lgpd-teste.org",
            "qtd_equipamentos": 500,
        },
    ]

    todas = base_servicos + duplicatas + sem_consentimento
    return [montar_linha(item) for item in todas]


def main() -> None:
    SAIDA_MOCK.parent.mkdir(parents=True, exist_ok=True)
    linhas = gerar_registros_mock()
    with SAIDA_MOCK.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLUNAS_ORIGINAIS)
        writer.writeheader()
        writer.writerows(linhas)
    print(f"Base mock gerada em {SAIDA_MOCK} com {len(linhas)} linhas e {len(COLUNAS_ORIGINAIS)} colunas.")


if __name__ == "__main__":
    main()
