import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, BarChart3, MapPin, RefreshCw } from 'lucide-react'
import { BarraFiltros } from './components/BarraFiltros'
import { FooterInstitucional } from './components/FooterInstitucional'
import { GraficosClinicoEquipeHistorico } from './components/GraficosClinicoEquipeHistorico'
import { GraficosTecnologiaAcesso } from './components/GraficosTecnologiaAcesso'
import { HeaderInstitucional } from './components/HeaderInstitucional'
import { KpiCardsRow } from './components/KpiCardsRow'
import { MapaServicos } from './components/MapaServicos'
import { PainelLateralMapa } from './components/PainelLateralMapa'
import { ResumoContextual } from './components/ResumoContextual'
import {
  AnalyticsSectionSkeleton,
  ContextualStripSkeleton,
  KpiRowSkeleton,
  MapSectionSkeleton,
} from './components/Skeletons'
import { useCensoData } from './hooks/useCensoData'
import { useEmbedAutoHeight, useEmbedMode } from './hooks/useEmbedMode'
import { useFiltrosUrl } from './hooks/useFiltrosUrl'
import type { ServicoMapa } from './types/censo'
import { calcularKpis } from './utils/agregacoes'
import {
  aplicarFiltrosComLGPD,
  extrairOpcoesFiltros,
  gerarSugestoesContextuais,
  listarPilulasAtivas,
} from './utils/filtros'

export default function App() {
  const embedMode = useEmbedMode()
  useEmbedAutoHeight(embedMode)
  const { dadosAgregados, servicosMapa, carregando, erro, recarregar } = useCensoData()
  const { filtros, atualizarFiltro, alternarFiltro, limparFiltros, copiarLink, linkCopiado } =
    useFiltrosUrl()
  const [servicoSelecionado, setServicoSelecionado] = useState<ServicoMapa | null>(null)

  const todosRegistros = useMemo(
    () => dadosAgregados?.registros_anonimizados ?? [],
    [dadosAgregados],
  )

  const opcoesFiltros = useMemo(
    () => extrairOpcoesFiltros(todosRegistros, filtros.regiao),
    [todosRegistros, filtros.regiao],
  )

  const { registrosFiltrados, servicosMapaFiltrados, buscaSomenteMapa } = useMemo(
    () => aplicarFiltrosComLGPD(todosRegistros, servicosMapa, filtros),
    [todosRegistros, servicosMapa, filtros],
  )

  // Fecha o card de detalhe caso os filtros atuais ocultem o serviço selecionado
  useEffect(() => {
    if (!servicoSelecionado) return
    const aindaPresente = servicosMapaFiltrados.some(
      (s) => s.id_mapa === servicoSelecionado.id_mapa,
    )
    if (!aindaPresente) {
      setServicoSelecionado(null)
    }
  }, [servicoSelecionado, servicosMapaFiltrados])

  const kpis = useMemo(() => calcularKpis(registrosFiltrados), [registrosFiltrados])

  const pilulasAtivas = useMemo(() => listarPilulasAtivas(filtros), [filtros])
  const temFiltrosAtivos = pilulasAtivas.length > 0

  const sugestoesContextuais = useMemo(
    () => gerarSugestoesContextuais(filtros, todosRegistros),
    [filtros, todosRegistros],
  )

  return (
    <div
      className={`flex flex-col bg-surface-primary text-ink-primary ${
        embedMode ? '' : 'min-h-[100dvh]'
      }`}
    >
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[300] focus:rounded-lg focus:bg-napen-navy focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-surface-primary"
      >
        Ir para o conteúdo principal
      </a>

      <HeaderInstitucional
        embedMode={embedMode}
        atualizadoEm={dadosAgregados?.metadata.atualizado_em_legivel}
        totalServicos={dadosAgregados?.metadata.total_servicos_validos}
        totalMapa={dadosAgregados?.metadata.total_servicos_mapa}
        usandoMock={dadosAgregados?.metadata.usando_mock ?? false}
      />

      <main
        id="conteudo-principal"
        className="mx-auto w-full max-w-[1280px] flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8"
      >
        {/* Barra Global de Busca Textual e Filtros Cruzados */}
        {!carregando && !erro && (
          <BarraFiltros
            filtros={filtros}
            opcoes={opcoesFiltros}
            onAtualizar={atualizarFiltro}
            onLimpar={limparFiltros}
            onCopiarLink={copiarLink}
            linkCopiado={linkCopiado}
          />
        )}

        {/* Faixa Contextual Inteligente (#F5F1E8) ou Estado de Erro */}
        {carregando ? (
          <ContextualStripSkeleton />
        ) : erro ? (
          <section
            role="alert"
            className="card-surface flex flex-col items-start justify-between gap-4 border-semantic-error/30 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-semantic-error"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-napen-navy">
                  Não foi possível carregar os dados do Censo
                </h2>
                <p className="text-xs text-ink-secondary">{erro}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={recarregar}
              className="btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Tentar novamente
            </button>
          </section>
        ) : (
          <ResumoContextual
            kpis={kpis}
            totalMapaFiltrado={servicosMapaFiltrados.length}
            temFiltrosAtivos={temFiltrosAtivos}
            buscaSomenteMapa={buscaSomenteMapa}
            termoBusca={filtros.busca.trim()}
            sugestoes={sugestoesContextuais}
            onAplicarSugestao={(campo, valor) => atualizarFiltro(campo, valor)}
            onLimparFiltros={limparFiltros}
          />
        )}

        {/* Linha de 5 KPIs Dinâmicos */}
        <section aria-labelledby="titulo-kpis" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="titulo-kpis" className="text-sm font-semibold tracking-tight text-napen-navy">
              {temFiltrosAtivos ? 'Indicadores do Recorte' : 'Indicadores Nacionais'}
            </h2>
            {dadosAgregados && (
              <span className="font-mono-data text-xs text-ink-muted">
                {registrosFiltrados.length} de {dadosAgregados.metadata.total_servicos_validos}{' '}
                serviços · {servicosMapaFiltrados.length} no mapa
              </span>
            )}
          </div>
          {carregando ? (
            <KpiRowSkeleton />
          ) : (
            <KpiCardsRow kpis={kpis} totalServicosMapa={servicosMapaFiltrados.length} />
          )}
        </section>

        {/* Seção Principal Assimétrica: Mapa Interativo (7fr) + Painel Lateral (5fr) */}
        <section aria-labelledby="titulo-mapa" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-napen-teal" aria-hidden="true" />
              <h2 id="titulo-mapa" className="text-sm font-semibold tracking-tight text-napen-navy">
                Distribuição Geográfica e Serviços Autorizados
              </h2>
            </div>
            <span className="font-mono-data text-xs text-ink-muted">
              Clique em uma UF ou região no painel para filtrar
            </span>
          </div>

          {carregando ? (
            <MapSectionSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <MapaServicos
                  servicos={servicosMapaFiltrados}
                  servicoSelecionadoId={servicoSelecionado?.id_mapa}
                  onSelecionarServico={setServicoSelecionado}
                />
              </div>

              <div className="lg:col-span-5">
                <PainelLateralMapa
                  registrosFiltrados={registrosFiltrados}
                  servicosMapa={servicosMapaFiltrados}
                  servicoSelecionado={servicoSelecionado}
                  onSelecionarServico={setServicoSelecionado}
                  onSelecionarUf={(uf) => alternarFiltro('uf', uf)}
                  onSelecionarRegiao={(regiao) => alternarFiltro('regiao', regiao)}
                  ufAtiva={filtros.uf}
                  regiaoAtiva={filtros.regiao}
                />
              </div>
            </div>
          )}
        </section>

        {/* Dobra Analítica I: Técnicas de Neuromodulação, Gestão e Formas de Acesso (7fr / 5fr) */}
        <section aria-labelledby="titulo-analitico-1" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-napen-plum" aria-hidden="true" />
              <h2
                id="titulo-analitico-1"
                className="text-sm font-semibold tracking-tight text-napen-navy"
              >
                Perfil Tecnológico, Acesso e Gestão
              </h2>
            </div>
            <span className="font-mono-data text-xs text-ink-muted">
              Clique nas barras para filtrar
            </span>
          </div>
          {carregando ? (
            <AnalyticsSectionSkeleton />
          ) : (
            <GraficosTecnologiaAcesso
              registros={registrosFiltrados}
              filtros={filtros}
              onAlternarFiltro={alternarFiltro}
              onLimparFiltros={limparFiltros}
            />
          )}
        </section>

        {/* Dobra Analítica II: Condições Clínicas, Equipe Multiprofissional e Série Histórica */}
        <section aria-labelledby="titulo-analitico-2" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="titulo-analitico-2"
              className="text-sm font-semibold tracking-tight text-napen-navy"
            >
              Perfil Clínico, Equipe e Evolução Histórica
            </h2>
            <span className="font-mono-data text-xs text-ink-muted">
              100% dos serviços consentidos no recorte
            </span>
          </div>
          {carregando ? (
            <AnalyticsSectionSkeleton />
          ) : (
            <GraficosClinicoEquipeHistorico
              registros={registrosFiltrados}
              filtros={filtros}
              onAlternarFiltro={alternarFiltro}
              onLimparFiltros={limparFiltros}
            />
          )}
        </section>
      </main>

      <FooterInstitucional embedMode={embedMode} />
    </div>
  )
}
