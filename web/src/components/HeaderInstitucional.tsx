import { useEffect, useState } from 'react'
import { Check, ExternalLink, Link2, SlidersHorizontal, X } from 'lucide-react'

interface HeaderInstitucionalProps {
  embedMode: boolean
  atualizadoEm?: string | null
  totalServicos?: number | null
  totalMapa?: number | null
  usandoMock?: boolean
  qtdFiltrosAtivos: number
  onAbrirSidebarMobile: () => void
  onCopiarLink: () => void
  linkCopiado: boolean
}

export function HeaderInstitucional({
  embedMode,
  atualizadoEm,
  totalServicos,
  totalMapa,
  usandoMock = false,
  qtdFiltrosAtivos,
  onAbrirSidebarMobile,
  onCopiarLink,
  linkCopiado,
}: HeaderInstitucionalProps) {
  const [modalAberto, setModalAberto] = useState(false)

  useEffect(() => {
    if (!modalAberto) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalAberto(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [modalAberto])

  const abrirTelaCheia = () => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.delete('embed')
    window.open(url.toString(), '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <header
        className="sticky top-0 h-14 border-b border-border-line bg-surface"
        style={{ zIndex: 'var(--z-sticky-nav)' }}
      >
        <div className="flex h-full w-full items-center justify-between gap-3 px-4 lg:px-5">
          {/* Esquerda: Toggle mobile + Marca NAPeN + Título + Badge discreto */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onAbrirSidebarMobile}
              aria-label="Abrir filtros"
              className="btn-outline-clean relative inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 text-xs lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
              <span>Filtros</span>
              {qtdFiltrosAtivos > 0 && (
                <span className="tabular-nums-data inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-teal-primary px-1 text-[10px] font-semibold text-white">
                  {qtdFiltrosAtivos}
                </span>
              )}
            </button>

            <img
              src="./brand/napen-logo.png"
              alt="NAPeN — Núcleo de Assistência e Pesquisa em Neuromodulação"
              className="hidden h-8 w-auto shrink-0 select-none md:block"
            />
            <img
              src="./brand/napen-mark.png"
              alt="Rede NAPeN"
              className="block h-7 w-auto shrink-0 select-none md:hidden"
            />

            <span className="hidden h-5 w-px bg-border-line sm:block" aria-hidden="true" />

            <div className="flex min-w-0 items-center gap-2.5">
              <h1 className="truncate text-sm font-semibold tracking-tight text-ink-primary sm:text-[15px]">
                III Censo da Rede NAPeN
              </h1>

              {atualizadoEm && !embedMode && (
                <span className="tabular-nums-data hidden rounded-sm border border-border-line bg-canvas px-2 py-0.5 text-[11px] text-ink-muted xl:inline-block">
                  Atualizado {atualizadoEm}
                </span>
              )}

              {usandoMock && (
                <span className="tabular-nums-data hidden rounded-sm border border-teal-border bg-teal-tint px-1.5 py-0.5 text-[10px] font-medium text-teal-primary sm:inline-block">
                  Base simulada
                </span>
              )}
            </div>
          </div>

          {/* Direita: Compartilhar + Modal Metodologia & Privacidade + Tela cheia (embed) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onCopiarLink}
              className="btn-outline-clean inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 text-xs"
              title="Copiar link com os filtros ativos"
            >
              {linkCopiado ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-primary" aria-hidden="true" />
                  <span className="hidden text-teal-primary sm:inline">Link copiado</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                  <span className="hidden sm:inline">Compartilhar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setModalAberto(true)}
              className="btn-outline-clean inline-flex h-8 cursor-pointer items-center px-3 text-xs"
            >
              <span className="hidden sm:inline">Metodologia &amp; Privacidade</span>
              <span className="sm:hidden">Metodologia</span>
            </button>

            {embedMode && (
              <button
                type="button"
                onClick={abrirTelaCheia}
                title="Abrir painel completo em nova aba"
                className="btn-outline-clean inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <span className="hidden md:inline">Tela cheia</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Modal Limpo: Metodologia & Privacidade LGPD */}
      {modalAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-metodologia"
          className="fixed inset-0 flex items-center justify-center bg-ink-primary/35 p-4 backdrop-blur-[1px]"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalAberto(false)
          }}
        >
          <div className="panel-clean max-h-[88dvh] w-full max-w-lg overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 border-b border-border-line pb-3.5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-teal-primary">
                  Governança Científica e LGPD
                </p>
                <h2
                  id="titulo-modal-metodologia"
                  className="mt-0.5 text-base font-semibold text-ink-primary"
                >
                  Metodologia e Privacidade do III Censo
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                aria-label="Fechar janela"
                className="cursor-pointer rounded-md p-1 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs leading-relaxed text-ink-secondary">
              <div>
                <h3 className="font-semibold text-ink-primary">
                  1. Isolamento de Dados e Conformidade LGPD
                </h3>
                <p className="mt-0.5">
                  Este painel público é 100% estático e não acessa planilhas brutas nem bancos com
                  dados pessoais. São processadas apenas respostas com consentimento explícito;
                  e-mails individuais, CNPJ, CNES e campos abertos de curadoria nunca são
                  exportados.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-ink-primary">
                  2. Deduplicação Institucional
                </h3>
                <p className="mt-0.5">
                  Quando um mesmo serviço submete mais de um formulário, o pipeline mantém
                  exclusivamente o registro mais recente, identificado pelo CNPJ normalizado ou pela
                  chave composta de nome do serviço, UF e município.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-ink-primary">
                  3. Base Estatística vs. Mapa Público
                </h3>
                <p className="mt-0.5">
                  Os indicadores, o mapa coroplético estadual e os gráficos refletem{' '}
                  <strong className="font-medium text-ink-primary">
                    100% dos serviços consentidos
                    {typeof totalServicos === 'number' ? ` (${totalServicos})` : ''}
                  </strong>
                  , de forma anonimizada. Os pinos individuais e o Diretório Público exibem
                  exclusivamente os serviços que autorizaram divulgação nominal
                  {typeof totalMapa === 'number' ? ` (${totalMapa} visíveis)` : ''}.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-ink-primary">
                  4. Variáveis Multivaloradas
                </h3>
                <p className="mt-0.5">
                  Um mesmo serviço pode aplicar múltiplas técnicas, atender diversas condições
                  clínicas e reunir várias profissões. Assim, os percentuais indicam a proporção de
                  serviços do recorte que marcaram cada item, podendo somar mais de 100%.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-border-line pt-3.5">
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="btn-teal cursor-pointer px-4 py-1.5 text-xs"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
