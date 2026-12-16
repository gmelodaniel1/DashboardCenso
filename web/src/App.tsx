import { useMemo } from 'react'
import { Activity, AlertCircle, BarChart3, MapPin, RefreshCw, ShieldCheck } from 'lucide-react'
import { FooterInstitucional } from './components/FooterInstitucional'
import { HeaderInstitucional } from './components/HeaderInstitucional'
import { KpiCardsRow } from './components/KpiCardsRow'
import {
  AnalyticsSectionSkeleton,
  ContextualStripSkeleton,
  KpiRowSkeleton,
  MapSectionSkeleton,
} from './components/Skeletons'
import { useDadosAgregados } from './hooks/useDadosAgregados'
import { useEmbedMode } from './hooks/useEmbedMode'
import { calcularKpis, gerarFraseSintese } from './utils/agregacoes'

export default function App() {
  const embedMode = useEmbedMode()
  const { dados, carregando, erro, recarregar } = useDadosAgregados()

  const kpis = useMemo(() => {
    if (!dados) return null
    return calcularKpis(dados.registros_anonimizados)
  }, [dados])

  const sinteseContextual = useMemo(() => {
    if (!kpis || !dados) return ''
    return gerarFraseSintese(kpis, dados.metadata.total_servicos_mapa)
  }, [kpis, dados])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-surface-primary text-ink-primary">
      <HeaderInstitucional
        embedMode={embedMode}
        atualizadoEm={dados?.metadata.atualizado_em_legivel}
        totalServicos={dados?.metadata.total_servicos_validos}
        totalMapa={dados?.metadata.total_servicos_mapa}
        usandoMock={dados?.metadata.usando_mock ?? false}
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-10 px-4 py-6 sm:px-6 sm:py-8">
        {/* Faixa contextual Zero Interface (#F5F1E8) */}
        {carregando ? (
          <ContextualStripSkeleton />
        ) : erro ? (
          <section
            role="alert"
            className="card-surface flex flex-col items-start justify-between gap-4 border-semantic-error/30 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-semantic-error" aria-hidden="true" />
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
          <section
            aria-label="Síntese contextual do III Censo"
            className="surface-contextual animate-enter flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between"
          >
            <div className="max-w-[72ch] space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-napen-teal">
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Panorama Consolidado · III Censo</span>
              </div>
              <p className="text-sm font-medium leading-relaxed text-napen-navy sm:text-base">
                {sinteseContextual}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span className="font-mono-data inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs text-napen-navy">
                <ShieldCheck className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
                Dados anonimizados
              </span>
            </div>
          </section>
        )}

        {/* Linha de 5 KPIs Reais */}
        <section aria-labelledby="titulo-kpis" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="titulo-kpis" className="text-sm font-semibold tracking-tight text-napen-navy">
              Indicadores Nacionais
            </h2>
            {dados && (
              <span className="font-mono-data text-xs text-ink-muted">
                {dados.metadata.total_servicos_validos} serviços válidos ·{' '}
                {dados.metadata.total_servicos_mapa} no mapa
              </span>
            )}
          </div>
          {carregando || !kpis ? (
            <KpiRowSkeleton />
          ) : (
            <KpiCardsRow kpis={kpis} totalServicosMapa={dados?.metadata.total_servicos_mapa} />
          )}
        </section>

        {/* Slot estruturado: Seção assimétrica Mapa (7fr) + Painel Lateral (5fr) — Ticket 03/04 */}
        <section aria-labelledby="titulo-mapa" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-napen-teal" aria-hidden="true" />
              <h2 id="titulo-mapa" className="text-sm font-semibold tracking-tight text-napen-navy">
                Distribuição Geográfica e Serviços Autorizados
              </h2>
            </div>
            <span className="font-mono-data text-xs text-ink-muted">Próxima etapa · Ticket 03</span>
          </div>
          <MapSectionSkeleton />
        </section>

        {/* Slot estruturado: Seção assimétrica Gráficos Analíticos — Ticket 06/07 */}
        <section aria-labelledby="titulo-analitico" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-napen-plum" aria-hidden="true" />
              <h2
                id="titulo-analitico"
                className="text-sm font-semibold tracking-tight text-napen-navy"
              >
                Perfil Técnico, Clínico e Institucional
              </h2>
            </div>
            <span className="font-mono-data text-xs text-ink-muted">Próxima etapa · Tickets 06–07</span>
          </div>
          <AnalyticsSectionSkeleton />
        </section>
      </main>

      <FooterInstitucional embedMode={embedMode} />
    </div>
  )
}
