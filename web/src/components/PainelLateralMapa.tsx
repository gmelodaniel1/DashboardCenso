import { useMemo, useState } from 'react'
import { ChevronRight, Globe2, ListFilter, MapPin, ShieldCheck } from 'lucide-react'
import type { RegistroAnonimizado, ServicoMapa } from '../types/censo'
import { agruparPorRegiao, agruparPorUf } from '../utils/agregacoes'
import { DetalheServicoCard } from './DetalheServicoCard'

interface PainelLateralMapaProps {
  registrosFiltrados: RegistroAnonimizado[]
  servicosMapa: ServicoMapa[]
  servicoSelecionado: ServicoMapa | null
  onSelecionarServico: (servico: ServicoMapa | null) => void
  onSelecionarUf?: (uf: string) => void
  onSelecionarRegiao?: (regiao: string) => void
  ufAtiva?: string
  regiaoAtiva?: string
}

export function PainelLateralMapa({
  registrosFiltrados,
  servicosMapa,
  servicoSelecionado,
  onSelecionarServico,
  onSelecionarUf,
  onSelecionarRegiao,
  ufAtiva,
  regiaoAtiva,
}: PainelLateralMapaProps) {
  const [abaAtiva, setAbaAtiva] = useState<'cobertura' | 'diretorio'>('cobertura')
  const [modoTerritorial, setModoTerritorial] = useState<'uf' | 'regiao'>('uf')

  const coberturaRegiao = useMemo(
    () => agruparPorRegiao(registrosFiltrados),
    [registrosFiltrados],
  )
  const coberturaUf = useMemo(() => agruparPorUf(registrosFiltrados), [registrosFiltrados])

  const listaCobertura = modoTerritorial === 'uf' ? coberturaUf : coberturaRegiao
  const maxCobertura = listaCobertura[0]?.total || 1

  const servicosOrdenados = useMemo(() => {
    return [...servicosMapa].sort((a, b) => {
      if (a.membro_napen !== b.membro_napen) {
        return a.membro_napen === 'Sim' ? -1 : 1
      }
      return a.uf.localeCompare(b.uf, 'pt-BR') || a.nome_servico.localeCompare(b.nome_servico, 'pt-BR')
    })
  }, [servicosMapa])

  return (
    <aside className="card-surface flex h-[548px] flex-col overflow-hidden">
      {servicoSelecionado ? (
        <DetalheServicoCard
          servico={servicoSelecionado}
          onFechar={() => onSelecionarServico(null)}
        />
      ) : (
        <>
          {/* Alternância limpa Cobertura Territorial <-> Diretório Público */}
          <div className="border-b border-border-subtle px-4 py-3 sm:px-5">
            <div
              role="tablist"
              aria-label="Visualização do painel lateral"
              className="grid grid-cols-2 gap-1 rounded-lg bg-surface-secondary p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={abaAtiva === 'cobertura'}
                onClick={() => setAbaAtiva('cobertura')}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  abaAtiva === 'cobertura'
                    ? 'bg-surface-card text-napen-navy shadow-[0_1px_3px_rgba(40,49,93,0.08)]'
                    : 'text-ink-secondary hover:text-napen-navy'
                }`}
              >
                <Globe2 className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
                <span>Cobertura</span>
                <span className="font-mono-data text-[11px] text-ink-muted">
                  ({registrosFiltrados.length})
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={abaAtiva === 'diretorio'}
                onClick={() => setAbaAtiva('diretorio')}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  abaAtiva === 'diretorio'
                    ? 'bg-surface-card text-napen-navy shadow-[0_1px_3px_rgba(40,49,93,0.08)]'
                    : 'text-ink-secondary hover:text-napen-navy'
                }`}
              >
                <ListFilter className="h-3.5 w-3.5 text-napen-plum" aria-hidden="true" />
                <span>Diretório</span>
                <span className="font-mono-data text-[11px] text-ink-muted">
                  ({servicosMapa.length})
                </span>
              </button>
            </div>
          </div>

          {/* Conteúdo da Aba Cobertura (100% dos serviços consentidos) */}
          {abaAtiva === 'cobertura' ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 sm:px-5">
                <span className="text-xs font-medium text-ink-secondary">
                  Todos os serviços consentidos
                </span>
                <div className="inline-flex rounded-md border border-border-subtle bg-surface-primary p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setModoTerritorial('uf')}
                    className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                      modoTerritorial === 'uf'
                        ? 'bg-napen-navy text-surface-primary'
                        : 'text-ink-secondary hover:text-napen-navy'
                    }`}
                  >
                    Por UF
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoTerritorial('regiao')}
                    className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                      modoTerritorial === 'regiao'
                        ? 'bg-napen-navy text-surface-primary'
                        : 'text-ink-secondary hover:text-napen-navy'
                    }`}
                  >
                    Por Região
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-2 sm:px-5">
                {listaCobertura.length === 0 ? (
                  <p className="py-10 text-center text-xs text-ink-muted">
                    Nenhum registro encontrado para este recorte.
                  </p>
                ) : (
                  listaCobertura.map((item) => {
                    const largura = Math.max(4, Math.round((item.total / maxCobertura) * 100))
                    const interativo =
                      modoTerritorial === 'uf'
                        ? Boolean(onSelecionarUf)
                        : Boolean(onSelecionarRegiao)
                    const ativo =
                      modoTerritorial === 'uf'
                        ? ufAtiva === item.chave
                        : regiaoAtiva === item.chave

                    return (
                      <button
                        key={item.chave}
                        type="button"
                        disabled={!interativo}
                        onClick={() => {
                          if (modoTerritorial === 'uf') {
                            onSelecionarUf?.(item.chave)
                          } else {
                            onSelecionarRegiao?.(item.chave)
                          }
                        }}
                        className={`block w-full rounded-md px-2 py-1.5 text-left transition-colors ${
                          interativo ? 'cursor-pointer hover:bg-surface-secondary/70' : 'cursor-default'
                        } ${ativo ? 'bg-napen-teal-soft/70 ring-1 ring-napen-teal/40' : ''}`}
                      >
                        <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-medium text-napen-navy">
                            {item.rotulo}
                            {item.subtitulo && (
                              <span className="ml-1.5 font-normal text-ink-muted">
                                {item.subtitulo}
                              </span>
                            )}
                          </span>
                          <span className="font-mono-data shrink-0 text-[11px] text-ink-secondary">
                            <strong className="font-semibold text-napen-navy">{item.total}</strong>{' '}
                            ({item.percentual}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-secondary">
                          <div
                            className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
                              ativo ? 'bg-napen-plum' : 'bg-napen-teal'
                            }`}
                            style={{ transform: `scaleX(${largura / 100})` }}
                          />
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          ) : (
            /* Conteúdo da Aba Diretório (serviços autorizados no mapa) */
            <div className="flex-1 divide-y divide-border-subtle overflow-y-auto">
              {servicosOrdenados.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                  <MapPin className="h-5 w-5 text-ink-muted" aria-hidden="true" />
                  <p className="text-xs text-ink-secondary">
                    Nenhum serviço com autorização para o mapa neste recorte.
                  </p>
                </div>
              ) : (
                servicosOrdenados.map((srv) => {
                  const ehMembro = srv.membro_napen === 'Sim'
                  return (
                    <button
                      key={srv.id_mapa}
                      type="button"
                      onClick={() => onSelecionarServico(srv)}
                      className="group flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-secondary/60 sm:px-5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              ehMembro ? 'bg-napen-plum' : 'bg-napen-teal'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-mono-data text-[11px] text-ink-muted">
                            {srv.municipio}/{srv.uf}
                            {srv.sigla ? ` · ${srv.sigla}` : ''}
                          </span>
                        </div>
                        <p className="truncate text-xs font-semibold text-napen-navy group-hover:text-napen-teal">
                          {srv.nome_servico}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {srv.tecnicas.slice(0, 2).map((tec) => (
                            <span
                              key={tec}
                              className="rounded bg-surface-secondary px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary"
                            >
                              {tec}
                            </span>
                          ))}
                          {srv.tecnicas.length > 2 && (
                            <span className="font-mono-data text-[10px] text-ink-muted">
                              +{srv.tecnicas.length - 2}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight
                        className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-napen-teal"
                        aria-hidden="true"
                      />
                    </button>
                  )
                })
              )}
            </div>
          )}

          {/* Nota fixa de transparência LGPD explicando diferença estatística vs mapa */}
          <div className="border-t border-border-subtle bg-surface-tertiary px-4 py-2.5 text-[11px] leading-snug text-ink-secondary sm:px-5">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-napen-teal" aria-hidden="true" />
              <p>
                <strong className="font-semibold text-napen-navy">Cobertura vs. Mapa:</strong>{' '}
                <span className="font-mono-data">{registrosFiltrados.length}</span> serviços entram
                nos indicadores estatísticos;{' '}
                <span className="font-mono-data">{servicosMapa.length}</span> autorizaram exibição
                pública de nome e contatos.
              </p>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}
