import { FilterX, RotateCcw } from 'lucide-react'

interface EstadoVazioAnaliticoProps {
  titulo?: string
  descricao?: string
  onLimparFiltros?: () => void
}

export function EstadoVazioAnalitico({
  titulo = 'Sem registros para este recorte',
  descricao = 'A combinação atual de filtros não retornou serviços. Redefina os filtros para voltar ao panorama nacional.',
  onLimparFiltros,
}: EstadoVazioAnaliticoProps) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface-primary px-6 py-8 text-center">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface-secondary text-ink-muted">
        <FilterX className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-semibold text-napen-navy">{titulo}</p>
        <p className="text-xs leading-relaxed text-ink-secondary">{descricao}</p>
      </div>
      {onLimparFiltros && (
        <button
          type="button"
          onClick={onLimparFiltros}
          className="btn-ghost mt-1 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
          Redefinir filtros
        </button>
      )}
    </div>
  )
}
