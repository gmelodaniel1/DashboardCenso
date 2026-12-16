import { useEffect, useRef, useState } from 'react'
import { ExternalLink, ShieldCheck, X } from 'lucide-react'

interface HeaderInstitucionalProps {
  embedMode: boolean
  atualizadoEm?: string | null
  totalServicos?: number | null
  totalMapa?: number | null
  usandoMock?: boolean
}

export function HeaderInstitucional({
  embedMode,
  atualizadoEm,
  totalServicos,
  totalMapa,
  usandoMock = false,
}: HeaderInstitucionalProps) {
  const [lgpdAberto, setLgpdAberto] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!lgpdAberto) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLgpdAberto(false)
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setLgpdAberto(false)
      }
    }
    document.addEventListener('keydown', handleKey)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [lgpdAberto])

  const urlTelaCheia = (() => {
    if (typeof window === 'undefined') return '#'
    const url = new URL(window.location.href)
    url.searchParams.delete('embed')
    return url.toString()
  })()

  return (
    <header
      className="sticky top-0 border-b border-border-subtle bg-surface-primary/95 backdrop-blur-xs"
      style={{ zIndex: 'var(--z-sticky-nav)' }}
    >
      <div
        className={`mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 ${
          embedMode ? 'py-2.5' : 'py-3.5'
        }`}
      >
        {/* Identidade institucional NAPeN */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {embedMode ? (
            <img
              src="./brand/napen-mark.png"
              alt="Rede NAPeN"
              className="h-8 w-auto shrink-0 select-none"
            />
          ) : (
            <>
              <img
                src="./brand/napen-logo.png"
                alt="NAPeN — Núcleo de Assistência e Pesquisa em Neuromodulação"
                className="hidden h-10 w-auto shrink-0 select-none md:block"
              />
              <img
                src="./brand/napen-mark.png"
                alt="Rede NAPeN"
                className="block h-9 w-auto shrink-0 select-none md:hidden"
              />
            </>
          )}

          <div className="hidden h-7 w-px bg-border-subtle md:block" aria-hidden="true" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1
                className={`truncate font-bold tracking-tight text-napen-navy ${
                  embedMode ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                }`}
              >
                III Censo da Rede NAPeN
              </h1>
              <span className="font-mono-data hidden rounded bg-napen-teal-soft px-2 py-0.5 text-[11px] font-medium text-napen-teal sm:inline-block">
                BRASIL
              </span>
              {usandoMock && (
                <span className="font-mono-data rounded bg-napen-plum-soft px-2 py-0.5 text-[11px] font-medium text-napen-plum">
                  SIMULAÇÃO
                </span>
              )}
            </div>
            {!embedMode && (
              <p className="truncate text-xs text-ink-secondary sm:text-sm">
                Mapeamento público de serviços de neuromodulação não invasiva
              </p>
            )}
          </div>
        </div>

        {/* Metadados + Ação LGPD */}
        <div className="relative flex shrink-0 items-center gap-2 sm:gap-3" ref={popoverRef}>
          {atualizadoEm && !embedMode && (
            <div className="hidden flex-col items-end lg:flex">
              <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Atualização
              </span>
              <span className="font-mono-data text-xs text-napen-navy">{atualizadoEm}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setLgpdAberto((prev) => !prev)}
            aria-expanded={lgpdAberto}
            aria-haspopup="dialog"
            className="btn-ghost inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
          >
            <ShieldCheck className="h-4 w-4 text-napen-teal" aria-hidden="true" />
            <span className="hidden sm:inline">Privacidade LGPD</span>
            <span className="sm:hidden">LGPD</span>
          </button>

          {embedMode && (
            <a
              href={urlTelaCheia}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir painel completo em nova aba"
              className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5 text-napen-navy" aria-hidden="true" />
              <span className="hidden sm:inline">Tela cheia</span>
            </a>
          )}

          {/* Popover de Governança e Privacidade LGPD */}
          {lgpdAberto && (
            <div
              role="dialog"
              aria-label="Governança de dados e conformidade LGPD"
              className="card-surface absolute top-full right-0 mt-2 w-[min(92vw,380px)] p-4 text-left"
              style={{ zIndex: 'var(--z-overlay)' }}
            >
              <div className="mb-2.5 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-napen-teal" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-napen-navy">
                    Governança de Dados e LGPD
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setLgpdAberto(false)}
                  aria-label="Fechar aviso de privacidade"
                  className="cursor-pointer rounded p-1 text-ink-muted transition-colors hover:bg-surface-secondary hover:text-napen-navy"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed text-ink-secondary">
                <p>
                  Este painel é estático e consome apenas bases públicas previamente anonimizadas
                  em conformidade com a LGPD. Nenhum dado pessoal do respondente, CNPJ ou CNES é
                  exportado para o navegador.
                </p>
                <p>
                  <strong className="font-semibold text-napen-navy">
                    Indicadores e gráficos:
                  </strong>{' '}
                  consideram 100% dos serviços que consentiram participar do III Censo
                  {typeof totalServicos === 'number' ? (
                    <span className="font-mono-data"> ({totalServicos} serviços)</span>
                  ) : null}
                  , sem exposição de identidade.
                </p>
                <p>
                  <strong className="font-semibold text-napen-navy">Mapa público:</strong> exibe
                  exclusivamente os serviços que autorizaram de forma explícita sua divulgação no
                  mapa da Rede NAPeN
                  {typeof totalMapa === 'number' ? (
                    <span className="font-mono-data"> ({totalMapa} visíveis)</span>
                  ) : null}
                  .
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
