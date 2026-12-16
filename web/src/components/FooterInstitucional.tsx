import { ExternalLink, ShieldCheck } from 'lucide-react'

interface FooterInstitucionalProps {
  embedMode: boolean
}

export function FooterInstitucional({ embedMode }: FooterInstitucionalProps) {
  if (embedMode) {
    return (
      <footer className="mt-8 border-t border-border-subtle bg-surface-primary py-3">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
            Dados anonimizados conforme LGPD — Rede NAPeN
          </span>
          <a
            href="https://www.neuromodulation-net.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-napen-navy hover:text-napen-teal"
          >
            neuromodulation-net.com
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </footer>
    )
  }

  return (
    <footer className="mt-16 border-t border-border-subtle bg-surface-tertiary/60 py-8">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <img
            src="./brand/napen-mark.png"
            alt="Rede NAPeN"
            className="mt-0.5 h-9 w-auto shrink-0 select-none"
          />
          <div className="max-w-[54ch] space-y-1">
            <p className="text-sm font-semibold text-napen-navy">
              Rede NAPeN — Núcleo de Assistência e Pesquisa em Neuromodulação
            </p>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Painel público do III Censo Nacional. Todos os indicadores são calculados localmente a
              partir de registros estáticos anonimizados, sem exposição de dados pessoais ou
              identificadores sensíveis.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 text-xs text-ink-secondary md:items-end">
          <a
            href="https://www.neuromodulation-net.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-napen-navy transition-colors hover:text-napen-teal"
          >
            Portal oficial da Rede NAPeN
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <span className="font-mono-data text-[11px] text-ink-muted">
            Arquitetura estática · LGPD-first
          </span>
        </div>
      </div>
    </footer>
  )
}
