import { useMemo, useState } from 'react'
import { ArrowDownWideNarrow, ArrowUpAZ, ChevronRight, Search, X } from 'lucide-react'
import type { RegistroAnonimizado, ServicoMapa } from '../types/censo'
import { agruparPorRegiao, agruparPorUf } from '../utils/agregacoes'
import { normalizarTextoBusca } from '../utils/filtros'

interface PainelLateralMapaProps {
  registrosFiltrados: RegistroAnonimizado[]
  servicosMapa: ServicoMapa[]
  servicoSelecionadoId?: string | null
  ufAtiva: string
  regiaoAtiva: string
  onSelecionarServico: (servico: ServicoMapa) => void
  onAlternarUf: (uf: string) => void
  onAlternarRegiao: (regiao: string) => void
}

export function PainelLateralMapa({
  registrosFiltrados,
  servicosMapa,
  servicoSelecionadoId,
  ufAtiva,
  regiaoAtiva,
  onSelecionarServico,
  onAlternarUf,
  onAlternarRegiao,
}: PainelLateralMapaProps) {
  const [abaAtiva, setAbaAtiva] = useState<'ranking' | 'diretorio'>('ranking')
  const [escalaTerritorial, setEscalaTerritorial] = useState<'uf' | 'regiao'>('uf')
  const [ordenacao, setOrdenacao] = useState<'volume' | 'alfabetica'>('volume')
  const [buscaDiretorio, setBuscaDiretorio] = useState('')

  const listaRanking = useMemo(() => {
    const base =
      escalaTerritorial === 'uf'
        ? agruparPorUf(registrosFiltrados)
        : agruparPorRegiao(registrosFiltrados)

    if (ordenacao === 'alfabetica') {
      return [...base].sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
    }
    return base
  }, [escalaTerritorial, ordenacao, registrosFiltrados])

  const maxRanking = useMemo(
    () => Math.max(1, ...listaRanking.map((i) => i.total)),
    [listaRanking],
  )

  const servicosDiretorio = useMemo(() => {
    const termo = normalizarTextoBusca(buscaDiretorio)
    const filtrados = termo
      ? servicosMapa.filter((s) =>
          normalizarTextoBusca(
            `${s.nome_servico} ${s.sigla ?? ''} ${s.municipio} ${s.uf} ${s.nome_ies ?? ''}`,
          ).includes(termo),
        )
      : servicosMapa

    return [...filtrados].sort(
      (a, b) =>
        a.uf.localeCompare(b.uf, 'pt-BR') ||
        a.municipio.localeCompare(b.municipio, 'pt-BR') ||
        a.nome_servico.localeCompare(b.nome_servico, 'pt-BR'),
    )
  }, [buscaDiretorio, servicosMapa])

  return (
    <aside className="panel-clean flex h-[480px] flex-col overflow-hidden lg:h-[520px]">
      {/* Abas superiores limpas */}
      <div className="flex border-b border-border-line bg-canvas/60">
        <button
          type="button"
          onClick={() => setAbaAtiva('ranking')}
          className={`flex-1 cursor-pointer border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
            abaAtiva === 'ranking'
              ? 'border-teal-primary bg-surface text-ink-primary'
              : 'border-transparent text-ink-muted hover:text-ink-primary'
          }`}
        >
          Ranking UF / Região{' '}
          <span className="tabular-nums-data ml-1 font-normal text-ink-muted">
            ({registrosFiltrados.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva('diretorio')}
          className={`flex-1 cursor-pointer border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
            abaAtiva === 'diretorio'
              ? 'border-teal-primary bg-surface text-ink-primary'
              : 'border-transparent text-ink-muted hover:text-ink-primary'
          }`}
        >
          Diretório Público{' '}
          <span className="tabular-nums-data ml-1 font-normal text-ink-muted">
            ({servicosMapa.length})
          </span>
        </button>
      </div>

      {abaAtiva === 'ranking' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Controles de escala e ordenação */}
          <div className="flex items-center justify-between gap-2 border-b border-border-line px-3.5 py-2">
            <div className="inline-flex rounded border border-border-line bg-canvas p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setEscalaTerritorial('uf')}
                className={`cursor-pointer rounded-xs px-2 py-0.5 font-medium transition-colors ${
                  escalaTerritorial === 'uf'
                    ? 'bg-surface text-ink-primary'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                Estados
              </button>
              <button
                type="button"
                onClick={() => setEscalaTerritorial('regiao')}
                className={`cursor-pointer rounded-xs px-2 py-0.5 font-medium transition-colors ${
                  escalaTerritorial === 'regiao'
                    ? 'bg-surface text-ink-primary'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                Regiões
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setOrdenacao((o) => (o === 'volume' ? 'alfabetica' : 'volume'))
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-canvas hover:text-ink-primary"
              title="Alternar ordenação"
            >
              {ordenacao === 'volume' ? (
                <>
                  <ArrowDownWideNarrow className="h-3.5 w-3.5 text-teal-primary" />
                  <span>Volume</span>
                </>
              ) : (
                <>
                  <ArrowUpAZ className="h-3.5 w-3.5 text-teal-primary" />
                  <span>A–Z</span>
                </>
              )}
            </button>
          </div>

          {/* Barras horizontais finas ordenáveis */}
          <div className="scroll-thin flex-1 space-y-1 overflow-y-auto p-3">
            {listaRanking.length === 0 ? (
              <p className="py-12 text-center text-xs text-ink-muted">
                Nenhum estado com serviços no recorte atual.
              </p>
            ) : (
              listaRanking.map((item) => {
                const proporcao = Math.max(0.04, item.total / maxRanking)
                const ativo =
                  escalaTerritorial === 'uf'
                    ? ufAtiva === item.chave
                    : regiaoAtiva === item.chave

                return (
                  <button
                    key={item.chave}
                    type="button"
                    onClick={() => {
                      if (escalaTerritorial === 'uf') {
                        onAlternarUf(item.chave)
                      } else {
                        onAlternarRegiao(item.chave)
                      }
                    }}
                    className={`block w-full cursor-pointer rounded px-2.5 py-1.5 text-left transition-colors duration-150 ${
                      ativo
                        ? 'bg-teal-tint ring-1 ring-teal-border'
                        : 'hover:bg-canvas'
                    }`}
                  >
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-ink-primary">
                        {item.rotulo}
                        {item.subtitulo && (
                          <span className="ml-1.5 font-normal text-ink-muted">
                            {item.subtitulo}
                          </span>
                        )}
                      </span>
                      <span className="tabular-nums-data shrink-0 text-[11px] text-ink-secondary">
                        <strong className="font-semibold text-ink-primary">{item.total}</strong>{' '}
                        <span className="text-ink-muted">({item.percentual}%)</span>
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={`h-full w-full origin-left rounded-full transition-transform duration-200 ease-out ${
                          ativo ? 'bg-petrol' : 'bg-teal-primary'
                        }`}
                        style={{ transform: `scaleX(${proporcao})` }}
                      />
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Busca interna do Diretório Público */}
          <div className="border-b border-border-line p-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="text"
                value={buscaDiretorio}
                onChange={(e) => setBuscaDiretorio(e.target.value)}
                placeholder="Pesquisar no diretório público..."
                className="w-full rounded border border-border-line bg-canvas py-1.5 pr-7 pl-8 text-xs text-ink-primary placeholder:text-ink-muted focus:border-teal-primary focus:bg-surface focus:outline-none"
              />
              {buscaDiretorio && (
                <button
                  type="button"
                  onClick={() => setBuscaDiretorio('')}
                  aria-label="Limpar pesquisa do diretório"
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-ink-muted hover:text-ink-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="scroll-thin flex-1 divide-y divide-border-line overflow-y-auto">
            {servicosDiretorio.length === 0 ? (
              <p className="px-4 py-12 text-center text-xs text-ink-muted">
                Nenhum serviço autorizado encontrado para esta pesquisa.
              </p>
            ) : (
              servicosDiretorio.map((srv) => {
                const selecionado = srv.id_mapa === servicoSelecionadoId
                const ehMembro = srv.membro_napen === 'Sim'
                return (
                  <button
                    key={srv.id_mapa}
                    type="button"
                    onClick={() => onSelecionarServico(srv)}
                    className={`group flex w-full cursor-pointer items-start justify-between gap-2 px-3.5 py-2.5 text-left transition-colors duration-150 ${
                      selecionado ? 'bg-teal-tint' : 'hover:bg-canvas'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            ehMembro ? 'bg-teal-primary' : 'bg-petrol'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="tabular-nums-data text-[11px] text-ink-muted">
                          {srv.municipio}/{srv.uf}
                          {srv.sigla ? ` · ${srv.sigla}` : ''}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs font-medium leading-snug text-ink-primary group-hover:text-teal-primary">
                        {srv.nome_servico}
                      </p>
                    </div>
                    <ChevronRight
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-primary"
                      aria-hidden="true"
                    />
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Rodapé conciso de governança */}
      <div className="border-t border-border-line bg-canvas px-3.5 py-2 text-[11px] text-ink-muted">
        Estatísticas: <strong className="tabular-nums-data text-ink-primary">{registrosFiltrados.length}</strong>{' '}
        consentidos · Mapa:{' '}
        <strong className="tabular-nums-data text-ink-primary">{servicosMapa.length}</strong>{' '}
        autorizados
      </div>
    </aside>
  )
}
