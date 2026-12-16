import { useState } from 'react'
import { Check, ChevronDown, RotateCcw, Search, X } from 'lucide-react'
import type { FiltrosGlobais } from '../types/censo'
import type { FacetasSidebar, OpcaoFaceta, PilulaFiltro } from '../utils/filtros'

interface SidebarFiltrosProps {
  filtros: FiltrosGlobais
  facetas: FacetasSidebar
  pilulas: PilulaFiltro[]
  buscaSomenteMapa: boolean
  totalMapaFiltrado: number
  abertaMobile: boolean
  onFecharMobile: () => void
  onAtualizarBusca: (valor: string) => void
  onAlternarFiltro: (campo: keyof FiltrosGlobais, valor: string) => void
  onRemoverPilula: (campo: keyof FiltrosGlobais) => void
  onLimparTodos: () => void
}

interface GrupoAccordionProps {
  id: string
  titulo: string
  opcoes: OpcaoFaceta[]
  valorAtivo: string
  abertoInicial?: boolean
  pesquisavelInterno?: boolean
  onSelecionar: (valor: string) => void
}

function GrupoAccordion({
  id,
  titulo,
  opcoes,
  valorAtivo,
  abertoInicial = false,
  pesquisavelInterno = false,
  onSelecionar,
}: GrupoAccordionProps) {
  const [aberto, setAberto] = useState(abertoInicial || Boolean(valorAtivo))
  const [filtroLocal, setFiltroLocal] = useState('')

  const opcoesExibidas =
    pesquisavelInterno && filtroLocal.trim()
      ? opcoes.filter((o) =>
          o.rotulo
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .includes(
              filtroLocal
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .trim(),
            ),
        )
      : opcoes

  return (
    <div className="border-b border-border-line">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-controls={`painel-faceta-${id}`}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors duration-150 hover:bg-canvas"
      >
        <span className="flex items-center gap-2 text-xs font-semibold tracking-tight text-ink-primary">
          <span>{titulo}</span>
          {valorAtivo && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-teal-primary"
              title="Filtro ativo neste grupo"
            />
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-200 ease-out ${
            aberto ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Animação suave de accordion via CSS Grid 0fr -> 1fr (180ms ease-out) */}
      <div
        id={`painel-faceta-${id}`}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-1 px-3 pb-3">
            {pesquisavelInterno && opcoes.length > 8 && (
              <div className="pb-1">
                <input
                  type="text"
                  value={filtroLocal}
                  onChange={(e) => setFiltroLocal(e.target.value)}
                  placeholder={`Filtrar ${titulo.toLowerCase()}...`}
                  className="w-full rounded border border-border-line bg-canvas px-2.5 py-1 text-[11px] text-ink-primary placeholder:text-ink-muted focus:border-teal-primary focus:bg-surface focus:outline-none"
                />
              </div>
            )}

            <div className="scroll-thin max-h-52 space-y-0.5 overflow-y-auto pr-0.5">
              {opcoesExibidas.map((opcao) => {
                const selecionada = valorAtivo === opcao.valor
                const semRegistros = opcao.contagem === 0 && !selecionada
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    onClick={() => onSelecionar(opcao.valor)}
                    className={`group flex w-full cursor-pointer items-start justify-between gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors duration-150 ${
                      selecionada
                        ? 'bg-teal-tint font-medium text-teal-primary'
                        : semRegistros
                          ? 'text-ink-muted/55 hover:bg-canvas hover:text-ink-secondary'
                          : 'text-ink-secondary hover:bg-canvas hover:text-ink-primary'
                    }`}
                  >
                    <span className="flex min-w-0 items-start gap-2">
                      <span
                        className={`mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                          selecionada
                            ? 'border-teal-primary bg-teal-primary text-white'
                            : 'border-border-strong bg-surface group-hover:border-teal-primary/60'
                        }`}
                        aria-hidden="true"
                      >
                        {selecionada && <Check className="h-2.5 w-2.5 stroke-[2.5]" />}
                      </span>
                      <span className="leading-snug break-words">{opcao.rotulo}</span>
                    </span>

                    <span
                      className={`tabular-nums-data shrink-0 rounded px-1.5 py-0.5 text-[11px] leading-none ${
                        selecionada
                          ? 'bg-teal-primary/15 font-semibold text-teal-primary'
                          : 'text-ink-muted'
                      }`}
                    >
                      {opcao.contagem}
                    </span>
                  </button>
                )
              })}

              {opcoesExibidas.length === 0 && (
                <p className="px-2 py-2 text-[11px] text-ink-muted">Nenhuma opção encontrada.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function SidebarFiltros({
  filtros,
  facetas,
  pilulas,
  buscaSomenteMapa,
  totalMapaFiltrado,
  abertaMobile,
  onFecharMobile,
  onAtualizarBusca,
  onAlternarFiltro,
  onRemoverPilula,
  onLimparTodos,
}: SidebarFiltrosProps) {
  const conteudo = (
    <div className="flex h-full flex-col bg-surface">
      {/* Cabeçalho mobile */}
      <div className="flex h-14 items-center justify-between border-b border-border-line px-4 lg:hidden">
        <span className="text-sm font-semibold text-ink-primary">Filtros e Busca</span>
        <button
          type="button"
          onClick={onFecharMobile}
          aria-label="Fechar barra de filtros"
          className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Topo fixo: Busca rápida + Pílulas de filtros ativos */}
      <div className="space-y-3 border-b border-border-line p-4">
        <div>
          <label
            htmlFor="sidebar-busca-rapida"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
          >
            Busca rápida
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="sidebar-busca-rapida"
              type="text"
              value={filtros.busca}
              onChange={(e) => onAtualizarBusca(e.target.value)}
              placeholder="Cidade, UF, técnica, condição ou serviço..."
              className="w-full rounded-md border border-border-line bg-canvas py-1.5 pr-7 pl-8 text-xs text-ink-primary placeholder:text-ink-muted transition-colors focus:border-teal-primary focus:bg-surface focus:outline-none"
            />
            {filtros.busca && (
              <button
                type="button"
                onClick={() => onAtualizarBusca('')}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-ink-muted hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {buscaSomenteMapa && (
            <p className="mt-1.5 text-[11px] leading-snug text-teal-primary">
              {totalMapaFiltrado}{' '}
              {totalMapaFiltrado === 1 ? 'serviço localizado' : 'serviços localizados'} no mapa
              público. KPIs preservam o recorte categórico (LGPD).
            </p>
          )}
        </div>

        {/* Chips de filtros ativos com limpeza de 1 clique */}
        {pilulas.length > 0 && (
          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-ink-muted">
                Filtros ativos ({pilulas.length})
              </span>
              <button
                type="button"
                onClick={onLimparTodos}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-teal-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Limpar todos
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {pilulas.map((p) => (
                <button
                  key={p.chave}
                  type="button"
                  onClick={() => onRemoverPilula(p.chave)}
                  title={`Remover filtro ${p.rotulo}`}
                  className="inline-flex max-w-full cursor-pointer items-center gap-1 rounded border border-teal-border bg-teal-tint px-2 py-0.5 text-[11px] font-medium text-teal-primary transition-colors hover:bg-teal-primary hover:text-white"
                >
                  <span className="truncate">
                    {p.rotulo}: {p.valor}
                  </span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lista rolável de Accordions com contagem dinâmica estilo IdeiaSUS */}
      <div className="scroll-thin flex-1 overflow-y-auto">
        <GrupoAccordion
          id="regiao"
          titulo="Região"
          opcoes={facetas.regiao}
          valorAtivo={filtros.regiao}
          abertoInicial={true}
          onSelecionar={(v) => onAlternarFiltro('regiao', v)}
        />
        <GrupoAccordion
          id="uf"
          titulo="Estado (UF)"
          opcoes={facetas.uf}
          valorAtivo={filtros.uf}
          abertoInicial={true}
          pesquisavelInterno={true}
          onSelecionar={(v) => onAlternarFiltro('uf', v)}
        />
        <GrupoAccordion
          id="tecnica"
          titulo="Técnica de Neuromodulação"
          opcoes={facetas.tecnica}
          valorAtivo={filtros.tecnica}
          abertoInicial={true}
          onSelecionar={(v) => onAlternarFiltro('tecnica', v)}
        />
        <GrupoAccordion
          id="condicao"
          titulo="Condição Clínica"
          opcoes={facetas.condicao}
          valorAtivo={filtros.condicao}
          pesquisavelInterno={true}
          onSelecionar={(v) => onAlternarFiltro('condicao', v)}
        />
        <GrupoAccordion
          id="profissao"
          titulo="Profissão Aplicadora"
          opcoes={facetas.profissao}
          valorAtivo={filtros.profissao}
          onSelecionar={(v) => onAlternarFiltro('profissao', v)}
        />
        <GrupoAccordion
          id="gestao"
          titulo="Natureza da Gestão"
          opcoes={facetas.gestao}
          valorAtivo={filtros.gestao}
          onSelecionar={(v) => onAlternarFiltro('gestao', v)}
        />
        <GrupoAccordion
          id="acesso"
          titulo="Forma de Acesso"
          opcoes={facetas.formaAcesso}
          valorAtivo={filtros.formaAcesso}
          onSelecionar={(v) => onAlternarFiltro('formaAcesso', v)}
        />
        <GrupoAccordion
          id="napen"
          titulo="Membro Rede NAPeN"
          opcoes={facetas.membroNapen}
          valorAtivo={filtros.membroNapen}
          onSelecionar={(v) => onAlternarFiltro('membroNapen', v)}
        />
        <GrupoAccordion
          id="situacao"
          titulo="Situação Operacional"
          opcoes={facetas.situacao}
          valorAtivo={filtros.situacao}
          onSelecionar={(v) => onAlternarFiltro('situacao', v)}
        />
      </div>
    </div>
  )

  return (
    <>
      {/* Sidebar Desktop Fixa (280px) */}
      <aside
        aria-label="Filtros do censo"
        className="hidden w-[280px] shrink-0 border-r border-border-line bg-surface lg:sticky lg:top-14 lg:block lg:h-[calc(100dvh-3.5rem)]"
      >
        {conteudo}
      </aside>

      {/* Gaveta Mobile Colapsável (< 1024px) */}
      {abertaMobile && (
        <div
          className="fixed inset-0 flex lg:hidden"
          style={{ zIndex: 'var(--z-sidebar-drawer)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Filtros do censo"
        >
          <div
            className="fixed inset-0 bg-ink-primary/35 transition-opacity"
            onClick={onFecharMobile}
            aria-hidden="true"
          />
          <div className="relative flex h-full w-[290px] max-w-[86vw] flex-col border-r border-border-line bg-surface">
            {conteudo}
          </div>
        </div>
      )}
    </>
  )
}
