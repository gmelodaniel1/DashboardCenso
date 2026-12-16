import { ExternalLink } from 'lucide-react'

interface FooterInstitucionalProps {
  embedMode: boolean
}

export function FooterInstitucional({ embedMode }: FooterInstitucionalProps) {
  return (
    <footer className={`border-t border-border-line bg-surface ${embedMode ? 'py-2.5' : 'py-4'}`}>
      <div className="flex flex-col items-start justify-between gap-2 px-4 text-xs text-ink-muted sm:flex-row sm:items-center lg:px-6">
        <p>
          <strong className="font-medium text-ink-primary">Rede NAPeN</strong> — Núcleo de
          Assistência e Pesquisa em Neuromodulação · III Censo Nacional (dados anonimizados conforme
          LGPD).
        </p>
        <a
          href="https://www.neuromodulation-net.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-medium text-ink-secondary transition-colors hover:text-teal-primary"
        >
          <span>neuromodulation-net.com</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </footer>
  )
}
