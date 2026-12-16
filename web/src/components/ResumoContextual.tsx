import { Activity, Filter, RotateCcw, ShieldCheck } from 'lucide-react'
import type { FiltrosGlobais, KpisResumo } from '../types/censo'
import { gerarFraseSintese } from '../utils/agregacoes'
import type { SugestaoContextual } from '../utils/filtros'

interface ResumoContextualProps {
  kpis: KpisResumo
  totalMapaFiltrado: number
  temFiltrosAtivos: boolean
  buscaSomenteMapa: boolean
  termoBusca: string
  sugestoes: SugestaoContextual[]
  onAplicarSugestao: (campo: keyof FiltrosGlobais, valor: string) => void
  onLimparFiltros: () => void
}

export function ResumoContextual({
  kpis,
  totalMapaFiltrado,
  temFiltrosAtivos,
  buscaSomenteMapa,
  termoBusca,
  sugestoes,
  onAplicarSugestao,
  onLimparFiltros,
}: ResumoContextualProps) {
  const frase = gerarFraseSintese(kpis, totalMapaFiltrado)

  return (
    <section
      aria-label="Síntese contextual e sugestões rápidas"
      className="surface-contextual animate-enter flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="max-w-[72ch] space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-napen-teal">
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {temFiltrosAtivos ? 'Síntese do Recorte Filtrado' : 'Panorama Consolidado · III Censo'}
          </span>
        </div>
        <p className="text-sm font-medium leading-relaxed text-napen-navy sm:text-[15px]">
          {frase}
        </p>
        {buscaSomenteMapa && (
          <p className="flex items-start gap-1.5 text-xs text-ink-secondary">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-napen-teal" aria-hidden="true" />
            <span>
              Busca por &ldquo;{termoBusca}&rdquo; aplicada ao mapa e diretório (
              <span className="font-mono-data font-medium text-napen-navy">
                {totalMapaFiltrado}
              </span>{' '}
              {totalMapaFiltrado === 1 ? 'serviço encontrado' : 'serviços encontrados'}). Os
              indicadores agregados preservam os filtros categóricos por anonimização LGPD.
            </span>
          </p>
        )}
      </div>

      {/* Sugestões contextuais de 1 clique ou recuperação rápida se vazio */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {kpis.totalServicos === 0 && temFiltrosAtivos ? (
          <button
            type="button"
            onClick={onLimparFiltros}
            className="btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar panorama nacional
          </button>
        ) : (
          sugestoes.map((sug) => (
            <button
              key={sug.id}
              type="button"
              onClick={() => onAplicarSugestao(sug.campo, sug.valor)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-medium text-napen-navy transition-colors hover:border-napen-teal hover:bg-napen-teal-soft/60"
            >
              <Filter className="h-3 w-3 text-napen-teal" aria-hidden="true" />
              <span>{sug.rotulo}</span>
            </button>
          ))
        )}
      </div>
    </section>
  )
}
