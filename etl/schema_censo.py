"""Schema oficial das 65 colunas do III Censo da Rede NAPeN e regras LGPD."""

from __future__ import annotations

import re
import unicodedata
from typing import Any

# Ordem exata das 65 colunas do CSV exportado pelo Google Forms
COLUNAS_ORIGINAIS: list[str] = [
    "Carimbo de data/hora",
    "Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?",
    "Qual é o seu vínculo com o serviço?",
    "Seu e-mail para contato",
    "Nome do serviço",
    "Sigla do serviço (se houver)",
    "O serviço possui CNPJ?",
    "CNPJ do serviço",
    "Número do CNES do serviço (se houver)",
    "Como o serviço está organizado?",
    "Este serviço já respondeu a alguma edição anterior do Censo NAPeN?",
    "O serviço faz parte da Rede NAPeN?",
    "Se faz parte: em que ano o serviço aderiu à Rede NAPeN?",
    "O serviço está ligado a alguma instituição de ensino ou pesquisa?",
    'Se respondeu "Sim": qual a instituição de ensino ou pesquisa?',
    "Em qual estado fica o serviço?",
    "Em qual município?",
    "Em qual município? (AL)",
    "Em qual município? (AP)",
    "Em qual município? (AM)",
    "Em qual município? (BA)",
    "Em qual município? (CE)",
    "Em qual município? (DF)",
    "Em qual município? (ES)",
    "Em qual município? (GO)",
    "Em qual município? (MA)",
    "Em qual município? (MT)",
    "Em qual município? (MS)",
    "Em qual município? (MG)",
    "Em qual município? (PA)",
    "Em qual município? (PB)",
    "Em qual município? (PR)",
    "Em qual município? (PE)",
    "Em qual município? (PI)",
    "Em qual município? (RJ)",
    "Em qual município? (RN)",
    "Em qual município? (RS)",
    "Em qual município? (RO)",
    "Em qual município? (RR)",
    "Em qual município? (SC)",
    "Em qual município? (SP)",
    "Em qual município? (SE)",
    "Em qual município? (TO)",
    "Endereço do serviço (rua e número)",
    "CEP do serviço",
    "Que atividades o serviço realiza com neuromodulação não invasiva?",
    "Como é a gestão do serviço?",
    "Qual a situação atual do serviço?",
    "Em que ano o serviço começou a oferecer neuromodulação não invasiva?",
    "Em média, qual a proporção dos atendimentos do serviço que envolve neuromodulação não invasiva?",
    "Que faixas etárias o serviço atende?",
    "Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?",
    "Quais técnicas de neuromodulação o serviço usa?",
    'Se marcou "Outra": qual técnica?',
    "Quantas pessoas aplicam as técnicas no serviço, incluindo você?",
    "Quantos equipamentos de neuromodulação o serviço tem?",
    "Quais profissões aplicam as técnicas?",
    'Se marcou "Outra": qual profissão?',
    "Em quais condições o serviço usa as técnicas?",
    'Se marcou "Outra": qual condição?',
    "Site do serviço",
    "Instagram do serviço",
    "WhatsApp ou telefone do serviço (com DDD)",
    "E-mail de contato do serviço para o público",
    "Você autoriza que o serviço apareça no mapa público da Rede NAPeN?",
]

COLUNAS_MUNICIPIO: list[str] = COLUNAS_ORIGINAIS[16:43]

COLUNA_MUNICIPIO_POR_UF: dict[str, str] = {
    "AC": "Em qual município?",
    "AL": "Em qual município? (AL)",
    "AP": "Em qual município? (AP)",
    "AM": "Em qual município? (AM)",
    "BA": "Em qual município? (BA)",
    "CE": "Em qual município? (CE)",
    "DF": "Em qual município? (DF)",
    "ES": "Em qual município? (ES)",
    "GO": "Em qual município? (GO)",
    "MA": "Em qual município? (MA)",
    "MT": "Em qual município? (MT)",
    "MS": "Em qual município? (MS)",
    "MG": "Em qual município? (MG)",
    "PA": "Em qual município? (PA)",
    "PB": "Em qual município? (PB)",
    "PR": "Em qual município? (PR)",
    "PE": "Em qual município? (PE)",
    "PI": "Em qual município? (PI)",
    "RJ": "Em qual município? (RJ)",
    "RN": "Em qual município? (RN)",
    "RS": "Em qual município? (RS)",
    "RO": "Em qual município? (RO)",
    "RR": "Em qual município? (RR)",
    "SC": "Em qual município? (SC)",
    "SP": "Em qual município? (SP)",
    "SE": "Em qual município? (SE)",
    "TO": "Em qual município? (TO)",
}

# Mapa completo de normalização UF -> (Sigla, Região)
UF_PARA_REGIAO: dict[str, str] = {
    "AC": "Norte",
    "AP": "Norte",
    "AM": "Norte",
    "PA": "Norte",
    "RO": "Norte",
    "RR": "Norte",
    "TO": "Norte",
    "AL": "Nordeste",
    "BA": "Nordeste",
    "CE": "Nordeste",
    "MA": "Nordeste",
    "PB": "Nordeste",
    "PE": "Nordeste",
    "PI": "Nordeste",
    "RN": "Nordeste",
    "SE": "Nordeste",
    "DF": "Centro-Oeste",
    "GO": "Centro-Oeste",
    "MT": "Centro-Oeste",
    "MS": "Centro-Oeste",
    "ES": "Sudeste",
    "MG": "Sudeste",
    "RJ": "Sudeste",
    "SP": "Sudeste",
    "PR": "Sul",
    "RS": "Sul",
    "SC": "Sul",
}

NOME_ESTADO_PARA_UF: dict[str, str] = {
    "acre": "AC",
    "alagoas": "AL",
    "amapa": "AP",
    "amazonas": "AM",
    "bahia": "BA",
    "ceara": "CE",
    "distrito federal": "DF",
    "espirito santo": "ES",
    "goias": "GO",
    "maranhao": "MA",
    "mato grosso": "MT",
    "mato grosso do sul": "MS",
    "minas gerais": "MG",
    "para": "PA",
    "paraiba": "PB",
    "parana": "PR",
    "pernambuco": "PE",
    "piaui": "PI",
    "rio de janeiro": "RJ",
    "rio grande do norte": "RN",
    "rio grande do sul": "RS",
    "rondonia": "RO",
    "roraima": "RR",
    "santa catarina": "SC",
    "sao paulo": "SP",
    "sergipe": "SE",
    "tocantins": "TO",
}

# Vocabulário canônico de opções multivaloradas (protege opções com vírgula interna)
VOCABULARIO_MULTIVALORADO: dict[str, list[str]] = {
    "atividades": [
        "Assistência clínica",
        "Pesquisa científica",
        "Ensino / Capacitação",
        "Extensão universitária",
    ],
    "faixas_etarias": [
        "Crianças (0 a 11 anos)",
        "Adolescentes (12 a 17 anos)",
        "Adultos (18 a 59 anos)",
        "Idosos (60 anos ou mais)",
    ],
    "formas_acesso": [
        "SUS",
        "Projetos de pesquisa (gratuito)",
        "Particular",
        "Convênio / Plano de saúde",
        "Filantrópico / Gratuito",
    ],
    "tecnicas": [
        "ETCC / tDCS",
        "EMT / rTMS",
        "ETCA / tACS",
        "ETRA / tRNS",
        "Estimulação transcutânea do nervo vago (tVNS)",
        "Estimulação elétrica periférica / funcional",
        "Outra",
    ],
    "profissoes": [
        "Fisioterapia",
        "Medicina",
        "Psicologia",
        "Fonoaudiologia",
        "Terapia Ocupacional",
        "Enfermagem",
        "Educação Física",
        "Biomedicina",
        "Outra",
    ],
    "condicoes": [
        "AVC (Acidente Vascular Cerebral)",
        "Dor crônica",
        "Depressão",
        "Doença de Parkinson",
        "Transtorno do Espectro Autista (TEA)",
        "Lesão medular",
        "Paralisia cerebral",
        "Transtornos de ansiedade",
        "Traumatismo cranioencefálico (TCE)",
        "Zumbido",
        "Afasia",
        "Declínio cognitivo / Demências",
        "Outra",
    ],
}

# Regras estritas LGPD — Allowlists e Blocklists
ALLOWLIST_AGREGADOS: frozenset[str] = frozenset(
    {
        "id_anonimo",
        "regiao",
        "uf",
        "municipio",
        "organizacao",
        "respondeu_anterior",
        "membro_napen",
        "ano_adesao_napen",
        "ligado_ies",
        "atividades",
        "gestao",
        "situacao",
        "ano_inicio",
        "proporcao_atendimentos",
        "faixas_etarias",
        "formas_acesso",
        "tecnicas",
        "qtd_aplicadores",
        "qtd_equipamentos",
        "profissoes",
        "condicoes",
    }
)

ALLOWLIST_MAPA: frozenset[str] = frozenset(
    {
        "id_mapa",
        "nome_servico",
        "sigla",
        "organizacao",
        "membro_napen",
        "ligado_ies",
        "nome_ies",
        "regiao",
        "uf",
        "municipio",
        "endereco",
        "cep",
        "lat",
        "lng",
        "atividades",
        "gestao",
        "situacao",
        "faixas_etarias",
        "formas_acesso",
        "tecnicas",
        "profissoes",
        "condicoes",
        "site",
        "instagram",
        "telefone",
        "email_publico",
    }
)

CAMPOS_PROIBIDOS_PUBLICOS: frozenset[str] = frozenset(
    {
        "timestamp",
        "Carimbo de data/hora",
        "vinculo_respondente",
        "Qual é o seu vínculo com o serviço?",
        "email_respondente",
        "Seu e-mail para contato",
        "possui_cnpj",
        "O serviço possui CNPJ?",
        "cnpj",
        "CNPJ do serviço",
        "cnes",
        "Número do CNES do serviço (se houver)",
        "outra_tecnica",
        'Se marcou "Outra": qual técnica?',
        "outra_profissao",
        'Se marcou "Outra": qual profissão?',
        "outra_condicao",
        'Se marcou "Outra": qual condição?',
        "consentimento",
    }
)

CAMPOS_IDENTIFICAVEIS_APENAS_MAPA: frozenset[str] = frozenset(
    {
        "nome_servico",
        "sigla",
        "nome_ies",
        "endereco",
        "cep",
        "lat",
        "lng",
        "site",
        "instagram",
        "telefone",
        "email_publico",
    }
)


def normalizar_slug(texto: Any) -> str:
    """Remove acentos, espaços extras e converte para minúsculas para comparações seguras."""
    if texto is None:
        return ""
    s = str(texto).strip()
    if not s or s.lower() == "nan":
        return ""
    sem_acentos = "".join(
        ch for ch in unicodedata.normalize("NFKD", s) if not unicodedata.combining(ch)
    )
    return re.sub(r"\s+", " ", sem_acentos).strip().lower()


def normalizar_uf(valor: Any) -> str | None:
    """Extrai a sigla UF de 2 letras a partir de siglas, nomes completos ou 'Estado (UF)'."""
    slug = normalizar_slug(valor)
    if not slug:
        return None
    upper = slug.upper()
    if upper in UF_PARA_REGIAO:
        return upper
    if slug in NOME_ESTADO_PARA_UF:
        return NOME_ESTADO_PARA_UF[slug]
    # Tenta padrão "(SP)" ou "SP - São Paulo"
    match = re.search(r"\b([A-Z]{2})\b", str(valor).upper())
    if match and match.group(1) in UF_PARA_REGIAO:
        return match.group(1)
    for nome_estado, sigla in NOME_ESTADO_PARA_UF.items():
        if nome_estado in slug:
            return sigla
    return None


def derivar_regiao(uf: str | None) -> str:
    if not uf:
        return "Não informada"
    return UF_PARA_REGIAO.get(uf, "Não informada")


def parse_multivalorado(valor: Any, campo: str | None = None) -> list[str]:
    """Converte string multivalorada do Google Forms em lista limpa sem duplicatas."""
    if valor is None:
        return []
    texto = str(valor).strip()
    if not texto or texto.lower() == "nan":
        return []

    encontrados: list[str] = []
    restante = texto

    if campo and campo in VOCABULARIO_MULTIVALORADO:
        # Extrai primeiro opções canônicas que contenham vírgula interna
        for opcao in VOCABULARIO_MULTIVALORADO[campo]:
            if "," in opcao and opcao in restante:
                encontrados.append(opcao)
                restante = restante.replace(opcao, "")

    for parte in restante.split(","):
        item = parte.strip()
        if not item:
            continue
        if item.lower() in {"outro", "outra", "outros", "outras"}:
            item = "Outra"
        if item not in encontrados:
            encontrados.append(item)

    return encontrados


def validar_payload_lgpd(payload: Any, tipo: str = "agregados") -> None:
    """Portão fail-closed de conformidade LGPD antes da escrita de qualquer JSON público."""
    chaves_proibidas = set(CAMPOS_PROIBIDOS_PUBLICOS)
    if tipo == "agregados":
        chaves_proibidas |= set(CAMPOS_IDENTIFICAVEIS_APENAS_MAPA)
        allowlist = ALLOWLIST_AGREGADOS
    elif tipo == "mapa":
        allowlist = ALLOWLIST_MAPA
    else:
        raise ValueError(f"Tipo de validação LGPD desconhecido: {tipo}")

    def _inspecionar(obj: Any, caminho: str = "$") -> None:
        if isinstance(obj, dict):
            for k, v in obj.items():
                if k in chaves_proibidas:
                    raise ValueError(f"Violação LGPD ({tipo}): chave proibida '{k}' em {caminho}")
                _inspecionar(v, f"{caminho}.{k}")
        elif isinstance(obj, list):
            for idx, item in enumerate(obj):
                _inspecionar(item, f"{caminho}[{idx}]")

    _inspecionar(payload)

    registros = (
        payload.get("registros_anonimizados", [])
        if tipo == "agregados" and isinstance(payload, dict)
        else payload
        if isinstance(payload, list)
        else []
    )
    for idx, reg in enumerate(registros):
        if not isinstance(reg, dict):
            raise ValueError(f"Registro inválido na posição {idx}: esperado dict")
        extras = set(reg.keys()) - allowlist
        if extras:
            raise ValueError(
                f"Violação LGPD ({tipo}): chaves fora da allowlist no registro {idx}: {sorted(extras)}"
            )
