# AI_CONTEXT.md — Dashboard Público do III Censo da Rede NAPeN

## 1. Visão Geral do Projeto
Painel público e interativo para visualização dos dados do **III Censo da Rede NAPeN** (mapeamento dos serviços de neuromodulação não invasiva no Brasil).
- **Arquitetura:** Desacoplada e estática (sem servidor de backend em produção). Um pipeline Python (`etl/`) lê o CSV privado do Google Forms, aplica regras de LGPD/anonimização, consolida campos e exporta dois arquivos JSON leves para o frontend (`web/public/data/`).
- **Idioma da interface e do código de domínio:** Português (Brasil).

---

## 2. Stack Tecnológica Travada
- **ETL / Dados (`etl/`):** Python 3.10+, `pandas`, `requests`.
- **Frontend (`web/`):** React + Vite, Tailwind CSS, `lucide-react` (ícones), `recharts` (gráficos), `leaflet` + `react-leaflet` (mapa interativo).
- **Hospedagem alvo:** Vercel ou GitHub Pages (build estático da pasta `web/`).

---

## 3. Estrutura de Pastas

    censo-napen-dashboard/
    ├── AI_CONTEXT.md
    ├── .gitignore                 # DEVE ignorar data/raw/, .env, __pycache__, node_modules
    ├── data/
    │   ├── raw/                   # CSVs reais do Google Forms (NUNCA versionar)
    │   └── mock_respostas.csv     # Base fictícia com as 65 colunas originais para testes
    ├── etl/
    │   ├── gerar_mock.py          # Gera dados mockados respeitando as 65 colunas exatas
    │   ├── processar_censo.py     # Pipeline principal: limpa, deduplica, geocodifica e gera JSONs
    │   ├── geocode_cache.json     # Cache local de lat/lng por CEP/Município para evitar chamadas repetidas
    │   └── requirements.txt
    └── web/
        ├── public/data/
        │   ├── dados_agregados.json   # Todos os serviços válidos (sem identificação) -> KPIs e gráficos
        │   └── servicos_mapa.json     # Apenas serviços com autorização explícita -> Pinos do mapa
        └── src/

---

## 4. Regras de Privacidade, LGPD e Governança de Dados (CRÍTICO)
1. **Isolamento:** O frontend **NUNCA** acessa Google Sheets, CSVs brutos ou APIs externas com dados pessoais. Ele consome exclusivamente `dados_agregados.json` e `servicos_mapa.json`.
2. **Filtro de Consentimento:** Descartar imediatamente qualquer linha onde `Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?` não seja `"Sim"`.
3. **Campos Estritamente Proibidos nos JSONs Públicos:**
   - `Carimbo de data/hora` (usar apenas internamente na deduplicação)
   - `Seu e-mail para contato` (e-mail pessoal do respondente)
   - `CNPJ do serviço` e `O serviço possui CNPJ?`
   - `Número do CNES do serviço (se houver)`
   - Campos abertos `Se marcou "Outra": ...` (ficam apenas para curadoria interna; nunca viram filtros públicos)
4. **Separação de Visibilidade no Mapa:**
   - `dados_agregados.json`: Inclui **100% dos serviços consentidos** (mesmo os que responderam `"Não"` para aparecer no mapa), mas **sem** nome, sigla, endereço, coordenadas ou contatos. Serve para calcular KPIs nacionais/estaduais e gráficos.
   - `servicos_mapa.json`: Inclui **apenas** os serviços onde `Você autoriza que o serviço apareça no mapa público da Rede NAPeN?` == `"Sim"`.

---

## 5. Schema Completo das 65 Colunas do CSV Original (`Respostas – III Censo NAPeN`)

### Bloco 1: Consentimento e Identificação (Colunas 1–15)
| # | Coluna Original (Google Forms) | Campo Interno (`snake_case`) | Destino / Regra |
|---|---|---|---|
| 1 | `Carimbo de data/hora` | `timestamp` | Interno (manter resposta mais recente na deduplicação) |
| 2 | `Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?` | `consentimento` | Filtro obrigatório (`== "Sim"`) |
| 3 | `Qual é o seu vínculo com o serviço?` | `vinculo_respondente` | Interno / Agregado opcional |
| 4 | `Seu e-mail para contato` | `email_respondente` | **PRIVADO** (nunca exportar) |
| 5 | `Nome do serviço` | `nome_servico` | Apenas `servicos_mapa.json` |
| 6 | `Sigla do serviço (se houver)` | `sigla` | Apenas `servicos_mapa.json` |
| 7 | `O serviço possui CNPJ?` | `possui_cnpj` | **PRIVADO** |
| 8 | `CNPJ do serviço` | `cnpj` | **PRIVADO** (usar como chave primária de deduplicação) |
| 9 | `Número do CNES do serviço (se houver)` | `cnes` | **PRIVADO** |
| 10 | `Como o serviço está organizado?` | `organizacao` | Agregado + Mapa |
| 11 | `Este serviço já respondeu a alguma edição anterior do Censo NAPeN?` | `respondeu_anterior` | Agregado |
| 12 | `O serviço faz parte da Rede NAPeN?` | `membro_napen` | Agregado + Mapa + Filtro |
| 13 | `Se faz parte: em que ano o serviço aderiu à Rede NAPeN?` | `ano_adesao_napen` | Agregado (série histórica) |
| 14 | `O serviço está ligado a alguma instituição de ensino ou pesquisa?` | `ligado_ies` | Agregado + Filtro |
| 15 | `Se respondeu "Sim": qual a instituição de ensino ou pesquisa?` | `nome_ies` | Apenas `servicos_mapa.json` |

### Bloco 2: Localização Geográfica (Colunas 16–45)
| # | Coluna Original (Google Forms) | Campo Interno (`snake_case`) | Destino / Regra |
|---|---|---|---|
| 16 | `Em qual estado fica o serviço?` | `uf` | Agregado + Mapa + Filtro (normalizar para sigla de 2 letras) |
| 17–43 | `Em qual município?` + `Em qual município? (AL)` até `Em qual município? (TO)` (27 colunas) | `municipio` | **Coalesce:** consolidar as 27 colunas na única não-nula |
| 44 | `Endereço do serviço (rua e número)` | `endereco` | Apenas `servicos_mapa.json` |
| 45 | `CEP do serviço` | `cep` | Usar para geocodificação (`lat`, `lng`); exibir apenas no mapa |
| — | *(Campo derivado no ETL)* | `regiao` | Derivar da `uf` (`Norte`, `Nordeste`, `Centro-Oeste`, `Sudeste`, `Sul`) |
| — | *(Campos derivados no ETL)* | `lat`, `lng` | Geocodificar via BrasilAPI/Nominatim com cache em `etl/geocode_cache.json` |

### Bloco 3: Perfil Operacional e Atendimento (Colunas 46–52)
| # | Coluna Original (Google Forms) | Campo Interno (`snake_case`) | Destino / Regra |
|---|---|---|---|
| 46 | `Que atividades o serviço realiza com neuromodulação não invasiva?` | `atividades` | **Array** (`split(", ")`) -> Agregado + Mapa + Filtro |
| 47 | `Como é a gestão do serviço?` | `gestao` | Agregado + Mapa + Filtro |
| 48 | `Qual a situação atual do serviço?` | `situacao` | Agregado + Mapa + Filtro |
| 49 | `Em que ano o serviço começou a oferecer neuromodulação não invasiva?` | `ano_inicio` | Agregado (série histórica) |
| 50 | `Em média, qual a proporção dos atendimentos do serviço que envolve neuromodulação não invasiva?` | `proporcao_atendimentos` | Agregado |
| 51 | `Que faixas etárias o serviço atende?` | `faixas_etarias` | **Array** (`split(", ")`) -> Agregado + Mapa + Filtro |
| 52 | `Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?` | `formas_acesso` | **Array** (`split(", ")`) -> Agregado + Mapa + Filtro |

### Bloco 4: Infraestrutura, Técnicas e Equipe (Colunas 53–58)
| # | Coluna Original (Google Forms) | Campo Interno (`snake_case`) | Destino / Regra |
|---|---|---|---|
| 53 | `Quais técnicas de neuromodulação o serviço usa?` | `tecnicas` | **Array** (`split(", ")`) -> Agregado + Mapa + Filtro |
| 54 | `Se marcou "Outra": qual técnica?` | `outra_tecnica` | **INTERNO** (não exportar como filtro) |
| 55 | `Quantas pessoas aplicam as técnicas no serviço, incluindo você?` | `qtd_aplicadores` | Numérico (`int`) -> KPI de soma/mediana |
| 56 | `Quantos equipamentos de neuromodulação o serviço tem?` | `qtd_equipamentos` | Numérico (`int`) -> KPI de soma/mediana |
| 57 | `Quais profissões aplicam as técnicas?` | `profissoes` | **Array** (`split(", ")`) -> Agregado + Mapa + Filtro |
| 58 | `Se marcou "Outra": qual profissão?` | `outra_profissao` | **INTERNO** (não exportar como filtro) |

### Bloco 5: Perfil Clínico (Colunas 59–60)
| # | Coluna Original (Google Forms) | Campo Interno (`snake_case`) | Destino / Regra |
|---|---|---|---|
| 59 | `Em quais condições o serviço usa as técnicas?` | `condicoes` | **Array** (`split(", ")`) -> Agregado + Mapa + Filtro |
| 60 | `Se marcou "Outra": qual condição?` | `outra_condicao` | **INTERNO** (não exportar como filtro) |

### Bloco 6: Contatos Públicos e Autorização (Colunas 61–65)
| # | Coluna Original (Google Forms) | Campo Interno (`snake_case`) | Destino / Regra |
|---|---|---|---|
| 61 | `Site do serviço` | `site` | Apenas `servicos_mapa.json` |
| 62 | `Instagram do serviço` | `instagram` | Apenas `servicos_mapa.json` |
| 63 | `WhatsApp ou telefone do serviço (com DDD)` | `telefone` | Apenas `servicos_mapa.json` |
| 64 | `E-mail de contato do serviço para o público` | `email_publico` | Apenas `servicos_mapa.json` |
| 65 | `Você autoriza que o serviço apareça no mapa público da Rede NAPeN?` | `autoriza_mapa` | Booleano (`== "Sim"` libera inclusão em `servicos_mapa.json`) |

---

## 6. Regras de Transformação no ETL (`etl/processar_censo.py`)
1. **Deduplicação:** Ordenar por `timestamp` decrescente. Remover duplicatas usando `cnpj` (limpo apenas com dígitos) quando preenchido, ou a chave composta `(nome_servico_normalizado, uf, municipio)` quando não houver CNPJ.
2. **Coalesce de Municípios:** Percorrer as 27 colunas de município e extrair o primeiro valor não vazio (`bfill`/`ffill` horizontal).
3. **Campos Multivalorados:** Converter strings separadas por vírgula em listas limpas (`[item.strip() for item in val.split(",") if item.strip()]`).
4. **Estrutura de `dados_agregados.json`:**
   - `metadata`: data de atualização, total de serviços válidos, total de serviços visíveis no mapa.
   - `registros_anonimizados`: lista de objetos contendo **apenas** campos categóricos e numéricos (`id_anonimo`, `regiao`, `uf`, `municipio`, `organizacao`, `membro_napen`, `ano_adesao_napen`, `ligado_ies`, `atividades`, `gestao`, `situacao`, `ano_inicio`, `proporcao_atendimentos`, `faixas_etarias`, `formas_acesso`, `tecnicas`, `qtd_aplicadores`, `qtd_equipamentos`, `profissoes`, `condicoes`). *Nota: enviar registros anonimizados permite que todos os filtros cruzados do frontend recalculam KPIs e gráficos dinamicamente sem vazar identidade.*

---

## 7. Diretrizes de UI/UX do Frontend (`web/`)
- **Layout:** Cabeçalho institucional da Rede NAPeN -> Barra de Filtros Globais (Região, UF, Técnica, Condição, Gestão, Membro NAPeN) -> Linha de KPIs (Total de Serviços, Estados Alcançados, Total de Equipamentos, Total de Aplicadores, % Membros NAPeN) -> Mapa Interativo do Brasil + Painel de Gráficos.
- **Mapa (Leaflet):** Pinos agrupados (clusters) para serviços em `servicos_mapa.json`. Ao clicar no pino, abrir card/popup com Nome, Sigla, Município/UF, Técnicas, Condições e links clicáveis (Site, Instagram, WhatsApp, E-mail público).
- **Estilo:** Limpo, científico, acessível, mobile-first, com paleta sóbria (azul/teal institucional e alto contraste).