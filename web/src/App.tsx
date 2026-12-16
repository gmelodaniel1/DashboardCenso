import { Activity, BarChart3, Layers, MapPin, ShieldCheck } from 'lucide-react'
import { FooterInstitucional } from './components/FooterInstitucional'
import { HeaderInstitucional } from './components/HeaderInstitucional'
import {
  AnalyticsSectionSkeleton,
  KpiRowSkeleton,
  MapSectionSkeleton,
} from './components/Skeletons'
import { useEmbedMode } from './hooks/useEmbedMode'

export default function App() {
  const embedMode = useEmbedMode()

  return (
    <div className="flex min-h-[100dvh] flex-col bg-surface-primary text-ink-primary">
      <HeaderInstitucional embedMode={embedMode} />

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-10 px-4 py-6 sm:px-6 sm:py-8">
        {/* Faixa contextual Zero Interface (#F5F1E8) */}
        <section
          aria-label="Resumo contextual do painel"
          className="surface-contextual animate-enter flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between"
        >
          <div className="max-w-[72ch] space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-napen-teal">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Painel Científico em Construção</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-napen-navy sm:text-xl">
              Panorama Nacional da Neuromodulação Não Invasiva
            </h2>
            <p className="text-sm text-ink-secondary">
              Fundação visual e arquitetura estática prontas com conformidade LGPD. Na próxima
              etapa, este painel passará a exibir os indicadores reais consolidados do III Censo da
              Rede NAPeN, o mapa interativo com clusters e os gráficos com filtragem cruzada.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="font-mono-data inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs text-napen-navy">
              <ShieldCheck className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
              Isolamento LGPD ativo
            </span>
            <span className="font-mono-data inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs text-napen-plum">
              <Layers className="h-3.5 w-3.5 text-napen-plum" aria-hidden="true" />
              Zero Interface · NAPeN
            </span>
          </div>
        </section>

        {/* Slot estruturado: Linha de 5 KPIs */}
        <section aria-labelledby="titulo-kpis" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="titulo-kpis" className="text-sm font-semibold tracking-tight text-napen-navy">
              Indicadores Nacionais
            </h2>
            <span className="font-mono-data text-xs text-ink-muted">Aguardando base ETL</span>
          </div>
          <KpiRowSkeleton />
        </section>

        {/* Slot estruturado: Seção assimétrica Mapa (7fr) + Painel Lateral (5fr) */}
        <section aria-labelledby="titulo-mapa" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-napen-teal" aria-hidden="true" />
              <h2 id="titulo-mapa" className="text-sm font-semibold tracking-tight text-napen-navy">
                Distribuição Geográfica e Serviços Autorizados
              </h2>
            </div>
            <span className="font-mono-data text-xs text-ink-muted">Leaflet · Clusters</span>
          </div>
          <MapSectionSkeleton />
        </section>

        {/* Slot estruturado: Seção assimétrica Gráficos Analíticos (7fr / 5fr) */}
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
            <span className="font-mono-data text-xs text-ink-muted">Recharts · Filtros cruzados</span>
          </div>
          <AnalyticsSectionSkeleton />
        </section>
      </main>

      <FooterInstitucional embedMode={embedMode} />
    </div>
  )
}
