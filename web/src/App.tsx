import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { FooterInstitucional } from './components/FooterInstitucional'
import { GavetaServicoDrawer } from './components/GavetaServicoDrawer'
import { HeaderInstitucional } from './components/HeaderInstitucional'
import { KpiCardsRow } from './components/KpiCardsRow'
import { MapaServicos } from './components/MapaServicos'
import { PainelAnaliticoNibs } from './components/PainelAnaliticoNibs'
import { PainelLateralMapa } from './components/PainelLateralMapa'
import { SidebarFiltros } from './components/SidebarFiltros'
import { CockpitMainSkeleton } from './components/Skeletons'
import { useCensoData } from './hooks/useCensoData'
import { useEmbedAutoHeight, useEmbedMode } from './hooks/useEmbedMode'
import { useFiltrosUrl } from './hooks/useFiltrosUrl'
import type { ServicoMapa } from './types/censo'
import { calcularKpis, calcularMetricasPorUf } from './utils/agregacoes'
import {
  aplicarFiltrosComLGPD,
  calcularFacetasSidebar,
  listarPilulasAtivas,
} from './utils/filtros'

export default function App() {
  const embedMode = useEmbedMode()
  useEmbedAutoHeight(embedMode)

  const { dadosAgregados, servicosMapa, malhaEstados, carregando, erro, recarregar } =
    useCensoData()
  const { filtros, atualizarFiltro, alternarFiltro, limparFiltros, copiarLink, linkCopiado } =
    useFiltrosUrl()

  const [servicoSelecionado, setServicoSelecionado] = useState<ServicoMapa | null>(null)
  const [sidebarMobileAberta, setSidebarMobileAberta] = useState(false)

  const todosRegistros = useMemo(
    () => dadosAgregados?.registros_anonimizados ?? [],
    [dadosAgregados],
  )

  const { registrosFiltrados, servicosMapaFiltrados, buscaSomenteMapa } = useMemo(
    () => aplicarFiltrosComLGPD(todosRegistros, servicosMapa, filtros),
    [todosRegistros, servicosMapa, filtros],
  )

  const facetas = useMemo(
    () => calcularFacetasSidebar(todosRegistros, servicosMapa, filtros),
    [todosRegistros, servicosMapa, filtros],
  )

  const pilulas = useMemo(() => listarPilulasAtivas(filtros), [filtros])

  const kpis = useMemo(() => calcularKpis(registrosFiltrados), [registrosFiltrados])

  const metricasPorUf = useMemo(
    () => calcularMetricasPorUf(registrosFiltrados),
    [registrosFiltrados],
  )

  // Fecha a gaveta caso um novo filtro exclua o serviço atualmente aberto
  useEffect(() => {
    if (!servicoSelecionado) return
    const aindaVisivel = servicosMapaFiltrados.some(
      (s) => s.id_mapa === servicoSelecionado.id_mapa,
    )
    if (!aindaVisivel) {
      setServicoSelecionado(null)
    }
  }, [servicoSelecionado, servicosMapaFiltrados])

  return (
    <div
      className={`flex flex-col bg-canvas text-ink-primary ${
        embedMode ? '' : 'min-h-[100dvh]'
      }`}
    >
      <a
        href="#conteudo-cockpit"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[500] focus:rounded-md focus:bg-petrol focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-white"
      >
        Ir para o conteúdo principal
      </a>

      {/* Header Minimalista (56px) */}
      <HeaderInstitucional
        embedMode={embedMode}
        atualizadoEm={dadosAgregados?.metadata.atualizado_em_legivel}
        totalServicos={dadosAgregados?.metadata.total_servicos_validos}
        totalMapa={dadosAgregados?.metadata.total_servicos_mapa}
        usandoMock={dadosAgregados?.metadata.usando_mock ?? false}
        qtdFiltrosAtivos={pilulas.length}
        onAbrirSidebarMobile={() => setSidebarMobileAberta(true)}
        onCopiarLink={copiarLink}
        linkCopiado={linkCopiado}
      />

      {/* Arquitetura Cockpit Split-View: Sidebar Fixa (280px) + Área Principal */}
      <div className="flex flex-1">
        <SidebarFiltros
          filtros={filtros}
          facetas={facetas}
          pilulas={pilulas}
          buscaSomenteMapa={buscaSomenteMapa}
          totalMapaFiltrado={servicosMapaFiltrados.length}
          abertaMobile={sidebarMobileAberta}
          onFecharMobile={() => setSidebarMobileAberta(false)}
          onAtualizarBusca={(v) => atualizarFiltro('busca', v)}
          onAlternarFiltro={alternarFiltro}
          onRemoverPilula={(campo) => atualizarFiltro(campo, '' as never)}
          onLimparTodos={limparFiltros}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main id="conteudo-cockpit" className="flex-1 space-y-4 p-4 lg:p-5">
            {carregando ? (
              <CockpitMainSkeleton />
            ) : erro ? (
              <section
                role="alert"
                className="panel-clean flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-semantic-error" />
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-ink-primary">
                      Falha ao carregar os dados públicos do III Censo
                    </h2>
                    <p className="text-xs text-ink-secondary">{erro}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={recarregar}
                  className="btn-teal inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Tentar novamente
                </button>
              </section>
            ) : (
              <>
                {/* 1. Faixa Compacta de 5 KPIs em 1 linha (divisórias 1px #E2E8F0) */}
                <KpiCardsRow
                  kpis={kpis}
                  totalServicosMapa={servicosMapaFiltrados.length}
                />

                {/* 2. Primeira Dobra Lado a Lado: 62% Mapa Vetorial Híbrido / 38% Painel Direito */}
                <section
                  aria-label="Mapa vetorial do Brasil e ranking territorial"
                  className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]"
                >
                  <MapaServicos
                    malhaEstados={malhaEstados}
                    metricasPorUf={metricasPorUf}
                    servicos={servicosMapaFiltrados}
                    ufAtiva={filtros.uf}
                    servicoSelecionadoId={servicoSelecionado?.id_mapa}
                    onAlternarUf={(uf) => alternarFiltro('uf', uf)}
                    onSelecionarServico={setServicoSelecionado}
                  />

                  <PainelLateralMapa
                    registrosFiltrados={registrosFiltrados}
                    servicosMapa={servicosMapaFiltrados}
                    servicoSelecionadoId={servicoSelecionado?.id_mapa}
                    ufAtiva={filtros.uf}
                    regiaoAtiva={filtros.regiao}
                    onSelecionarServico={setServicoSelecionado}
                    onAlternarUf={(uf) => alternarFiltro('uf', uf)}
                    onAlternarRegiao={(regiao) => alternarFiltro('regiao', regiao)}
                  />
                </section>

                {/* 3. Seção Analítica Inferior (Grid 2x2 + Gestão & Série Histórica) */}
                <PainelAnaliticoNibs
                  registros={registrosFiltrados}
                  filtros={filtros}
                  onAlternarFiltro={alternarFiltro}
                  onLimparFiltros={limparFiltros}
                />
              </>
            )}
          </main>

          <FooterInstitucional embedMode={embedMode} />
        </div>
      </div>

      {/* Gaveta Lateral Deslizante de Detalhes do Serviço (Slide-over Drawer — IdeiaSUS) */}
      <GavetaServicoDrawer
        servico={servicoSelecionado}
        onFechar={() => setServicoSelecionado(null)}
      />
    </div>
  )
}
