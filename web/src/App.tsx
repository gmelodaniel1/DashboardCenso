import { useMemo, useState } from 'react'
import { Activity, AlertCircle, BarChart3, MapPin, RefreshCw, ShieldCheck } from 'lucide-react'
import { FooterInstitucional } from './components/FooterInstitucional'
import { HeaderInstitucional } from './components/HeaderInstitucional'
import { KpiCardsRow } from './components/KpiCardsRow'
import { MapaServicos } from './components/MapaServicos'
import {
  AnalyticsSectionSkeleton,
  ContextualStripSkeleton,
  KpiRowSkeleton,
  MapSectionSkeleton,
} from './components/Skeletons'
import { useCensoData } from './hooks/useCensoData'
import { useEmbedMode } from './hooks/useEmbedMode'
import type { ServicoMapa } from './types/censo'
import { calcularKpis, gerarFraseSintese } from './utils/agregacoes'

export default function App() {
  const embedMode = useEmbedMode()
  const { dadosAgregados, servicosMapa, carregando, erro, recarregar } = useCensoData()
  const [servicoSelecionado, setServicoSelecionado] = useState<ServicoMapa | null>(null)

  const kpis = useMemo(() => {
    if (!dadosAgregados) return null
    return calcularKpis(dadosAgregados.registros_anonimizados)
  }, [dadosAgregados])

  const sinteseContextual = useMemo(() => {
    if (!kpis || !dadosAgregados) return ''
    return gerarFraseSintese(kpis, dadosAgregados.metadata.total_servicos_mapa)
  }, [kpis, dadosAgregados])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-surface-primary text-ink-primary">
      <HeaderInstitucional
        embedMode={embedMode}
        atualizadoEm={dadosAgregados?.metadata.atualizado_em_legivel}
        totalServicos={dadosAgregados?.metadata.total_servicos_validos}
        totalMapa={dadosAgregados?.metadata.total_servicos_mapa}
        usandoMock={dadosAgregados?.metadata.usando_mock ?? false}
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
            {dadosAgregados && (
              <span className="font-mono-data text-xs text-ink-muted">
                {dadosAgregados.metadata.total_servicos_validos} serviços válidos ·{' '}
                {dadosAgregados.metadata.total_servicos_mapa} no mapa
              </span>
            )}
          </div>
          {carregando || !kpis ? (
            <KpiRowSkeleton />
          ) : (
            <KpiCardsRow
              kpis={kpis}
              totalServicosMapa={dadosAgregados?.metadata.total_servicos_mapa}
            />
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
              Apenas serviços com autorização explícita
            </span>
          </div>

          {carregando ? (
            <MapSectionSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <MapaServicos
                  servicos={servicosMapa}
                  servicoSelecionadoId={servicoSelecionado?.id_mapa}
                  onSelecionarServico={setServicoSelecionado}
                />
              </div>

              <aside className="card-surface flex flex-col justify-between p-5 lg:col-span-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-napen-navy">
                      Painel Lateral e Detalhe do Serviço
                    </h3>
                    <span className="font-mono-data rounded bg-surface-secondary px-2 py-0.5 text-[11px] text-ink-muted">
                      Ticket 04
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {servicoSelecionado
                      ? `Serviço selecionado no mapa: ${servicoSelecionado.nome_servico} (${servicoSelecionado.municipio}/${servicoSelecionado.uf}). Na próxima etapa, este painel exibirá o ranking regional completo, o diretório navegável e o card detalhado com links diretos.`
                      : 'Clique em qualquer cluster ou pino no mapa ao lado para explorar os serviços autorizados. Na próxima etapa (Ticket 04), este painel reunirá a distribuição por Região/UF, o diretório pesquisável e o card completo do serviço.'}
                  </p>
                </div>

                {dadosAgregados && (
                  <div className="surface-contextual mt-6 space-y-1 p-3.5 text-xs text-ink-secondary">
                    <p className="font-semibold text-napen-navy">Transparência LGPD no Mapa</p>
                    <p>
                      Dos{' '}
                      <span className="font-mono-data font-medium text-napen-navy">
                        {dadosAgregados.metadata.total_servicos_validos}
                      </span>{' '}
                      serviços contabilizados nos indicadores,{' '}
                      <span className="font-mono-data font-medium text-napen-navy">
                        {servicosMapa.length}
                      </span>{' '}
                      autorizaram divulgação pública de endereço e contatos no mapa.
                    </p>
                  </div>
                )}
              </aside>
            </div>
          )}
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
            <span className="font-mono-data text-xs text-ink-muted">
              Próxima etapa · Tickets 06–07
            </span>
          </div>
          <AnalyticsSectionSkeleton />
        </section>
      </main>

      <FooterInstitucional embedMode={embedMode} />
    </div>
  )
}
