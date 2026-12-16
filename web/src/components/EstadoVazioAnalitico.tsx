import { RotateCcw } from 'lucide-react'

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
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-border-strong bg-canvas px-6 py-8 text-center">
      <div className="max-w-sm space-y-1">
        <p className="text-xs font-semibold text-ink-primary">{titulo}</p>
        <p className="text-xs leading-relaxed text-ink-secondary">{descricao}</p>
      </div>
      {onLimparFiltros && (
        <button
          type="button"
          onClick={onLimparFiltros}
          className="btn-outline-clean mt-1 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5 text-teal-primary" aria-hidden="true" />
          Limpar filtros
        </button>
      )}
    </div>
  )
}
