# Dashboard Público — III Censo da Rede NAPeN

Painel público, estático e interativo para visualização dos dados do **III Censo da Rede NAPeN** (mapeamento dos serviços de neuromodulação não invasiva no Brasil).

---

## Arquitetura e Governança LGPD

A arquitetura é 100% desacoplada e estática (sem servidor backend em produção):

1. **Pipeline ETL local (`etl/`):** lê o CSV privado exportado do Google Forms em `data/raw/` (pasta bloqueada pelo `.gitignore`), aplica filtro obrigatório de consentimento (`== "Sim"`), deduplica pela resposta mais recente (CNPJ ou chave composta `Nome + UF + Município`), consolida as 27 colunas estaduais de município, geocodifica exclusivamente os serviços que autorizaram exibição pública e valida uma **allowlist estrita LGPD** antes de gravar os JSONs.
2. **Frontend público (`web/`):** consome apenas os dois arquivos estáticos em `web/public/data/`:
   - `dados_agregados.json`: **100% dos serviços consentidos**, sem nome, sigla, endereço, coordenadas ou contatos — usado nos 5 KPIs, cobertura territorial e gráficos com filtros cruzados.
   - `servicos_mapa.json`: **apenas serviços com autorização explícita para o mapa público** (`autoriza_mapa == "Sim"`), com coordenadas e canais de contato sanitizados.

---

## Como Atualizar com o CSV Oficial do Google Forms

1. Exporte a planilha de respostas do Google Forms como `.csv` (mantendo as 65 colunas originais) e salve o arquivo dentro de `data/raw/`.
   > O `.gitignore` garante que nenhum CSV dentro de `data/raw/` seja enviado ao Git.
2. Instale as dependências Python (uma única vez):
   ```bash
   pip install -r etl/requirements.txt
   ```
3. Execute o pipeline ETL (consulta cache em `etl/geocode_cache.json` + BrasilAPI CEP v2 + fallback Nominatim):
   ```bash
   python etl/processar_censo.py
   ```
   *(Para testes sem rede, utilize `python etl/processar_censo.py --offline`.)*
4. Execute a suíte automatizada de conformidade LGPD e regras de negócio:
   ```bash
   python -m pytest etl/test_processar_censo.py -v
   ```
5. Gere o build de produção do frontend e publique:
   ```bash
   cd web
   npm install
   npm run build
   ```
   *(No Windows PowerShell com política restrita a `.ps1`, use `npm.cmd install` e `npm.cmd run build`.)*

---

## Deploy Estático (Vercel, GitHub Pages) e Integração com o Site Oficial (Wix)

### Opção 1 — Vercel (Recomendada)
- Conecte este repositório na Vercel definindo **Root Directory** como `web`.
- O arquivo `web/vercel.json` já libera a incorporação em `iframe` para `https://www.neuromodulation-net.com` e domínios Wix.
- Opcionalmente, aponte um subdomínio institucional via `CNAME` (ex.: `censo.neuromodulation-net.com`).

### Opção 2 — GitHub Pages
- O `web/vite.config.ts` utiliza `base: './'`, funcionando diretamente em subcaminhos do GitHub Pages a partir da pasta `web/dist/`.

### Incorporação via `iframe` no Site Oficial da Rede NAPeN (Wix)
Adicione `?embed=true` ao final da URL pública ao incorporar o painel no Wix (ex.: `https://seu-dominio.vercel.app/?embed=true`):
- O cabeçalho alterna automaticamente para a barra compacta (evitando menu duplicado dentro do Wix);
- A página envia continuamente `{ type: "napen-censo-resize", height }` via `window.parent.postMessage` para ajuste de altura sem rolagem dupla caso o site Wix utilize Velo/HTML Component.
