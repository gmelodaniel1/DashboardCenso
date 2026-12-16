import { useState } from 'react'
import { Check, ChevronDown, ChevronUp, Link2, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import type { FiltrosGlobais } from '../types/censo'
import {
  contarFiltrosSecundarios,
  listarPilulasAtivas,
  type OpcoesFiltros,
} from '../utils/filtros'

interface BarraFiltrosProps {
  filtros: FiltrosGlobais
  opcoes: OpcoesFiltros
  onAtualizar: <K extends keyof FiltrosGlobais>(campo: K, valor: FiltrosGlobais[K]) => void
  onLimpar: () => void
  onCopiarLink: () => void
  linkCopiado: boolean
}

const CLASSE_SELECT =
  'w-full rounded-lg border border-border-subtle bg-surface-primary px-3 py-2 text-xs text-napen-navy transition-colors hover:border-border-strong focus:border-napen-teal focus:outline-2 focus:outline-offset-2 focus:outline-napen-teal'

export function BarraFiltros({
  filtros,
  opcoes,
  onAtualizar,
  onLimpar,
  onCopiarLink,
  linkCopiado,
}: BarraFiltrosProps) {
  const secundariosAtivos = contarFiltrosSecundarios(filtros)
  const [maisFiltrosAberto, setMaisFiltrosAberto] = useState(secundariosAtivos > 0)
  const pilulas = listarPilulasAtivas(filtros)

  return (
    <section aria-label="Busca e filtros globais do painel" className="card-surface p-4 sm:p-5">
      {/* Linha superior: busca textual pura + botões de progressive disclosure e compartilhamento */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex-1">
          <label
            htmlFor="filtro-busca-textual"
            className="mb-1.5 block text-xs font-medium text-ink-secondary"
          >
            Busca rápida
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="filtro-busca-textual"
              type="text"
              value={filtros.busca}
              onChange={(e) => onAtualizar('busca', e.target.value)}
              placeholder="Buscar por cidade, estado, técnica (ETCC, EMT), condição clínica ou serviço..."
              className="w-full rounded-lg border border-border-subtle bg-surface-primary py-2 pr-9 pl-9 text-sm text-napen-navy placeholder:text-ink-muted transition-colors hover:border-border-strong focus:border-napen-teal focus:outline-2 focus:outline-offset-2 focus:outline-napen-teal"
            />
            {filtros.busca && (
              <button
                type="button"
                onClick={() => onAtualizar('busca', '')}
                aria-label="Limpar texto da busca"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-ink-muted hover:bg-surface-secondary hover:text-napen-navy"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMaisFiltrosAberto((v) => !v)}
            aria-expanded={maisFiltrosAberto}
            className={`btn-ghost inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs ${
              maisFiltrosAberto || secundariosAtivos > 0
                ? 'border-napen-teal bg-napen-teal-soft/50 text-napen-navy'
                : ''
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
            <span>Mais filtros</span>
            {secundariosAtivos > 0 && (
              <span className="font-mono-data rounded bg-napen-teal px-1.5 py-0.2 text-[10px] font-semibold text-surface-primary">
                {secundariosAtivos}
              </span>
            )}
            {maisFiltrosAberto ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onCopiarLink}
            className="btn-ghost inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs"
            title="Copiar link com os filtros ativos"
          >
            {linkCopiado ? (
              <>
                <Check className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
                <span className="text-napen-teal">Link copiado</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <span>Compartilhar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filtros Primários Globais */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div>
          <label htmlFor="filtro-regiao" className="mb-1 block text-[11px] font-medium text-ink-secondary">
            Região
          </label>
          <select
            id="filtro-regiao"
            value={filtros.regiao}
            onChange={(e) => onAtualizar('regiao', e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Todas as regiões</option>
            {opcoes.regioes.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filtro-uf" className="mb-1 block text-[11px] font-medium text-ink-secondary">
            Estado (UF)
          </label>
          <select
            id="filtro-uf"
            value={filtros.uf}
            onChange={(e) => onAtualizar('uf', e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Todos os estados</option>
            {opcoes.ufs.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filtro-tecnica" className="mb-1 block text-[11px] font-medium text-ink-secondary">
            Técnica
          </label>
          <select
            id="filtro-tecnica"
            value={filtros.tecnica}
            onChange={(e) => onAtualizar('tecnica', e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Todas as técnicas</option>
            {opcoes.tecnicas.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filtro-condicao" className="mb-1 block text-[11px] font-medium text-ink-secondary">
            Condição clínica
          </label>
          <select
            id="filtro-condicao"
            value={filtros.condicao}
            onChange={(e) => onAtualizar('condicao', e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Todas as condições</option>
            {opcoes.condicoes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filtro-gestao" className="mb-1 block text-[11px] font-medium text-ink-secondary">
            Gestão
          </label>
          <select
            id="filtro-gestao"
            value={filtros.gestao}
            onChange={(e) => onAtualizar('gestao', e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Todas as gestões</option>
            {opcoes.gestoes.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filtro-napen" className="mb-1 block text-[11px] font-medium text-ink-secondary">
            Rede NAPeN
          </label>
          <select
            id="filtro-napen"
            value={filtros.membroNapen}
            onChange={(e) => onAtualizar('membroNapen', e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Todos os serviços</option>
            <option value="Sim">Membros da Rede NAPeN</option>
            <option value="Não">Não membros</option>
          </select>
        </div>
      </div>

      {/* Gaveta Expansível (Progressive Disclosure): Filtros Secundários */}
      {maisFiltrosAberto && (
        <div className="animate-enter mt-4 border-t border-border-subtle pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label
                htmlFor="filtro-acesso"
                className="mb-1 block text-[11px] font-medium text-ink-secondary"
              >
                Forma de acesso
              </label>
              <select
                id="filtro-acesso"
                value={filtros.formaAcesso}
                onChange={(e) => onAtualizar('formaAcesso', e.target.value)}
                className={CLASSE_SELECT}
              >
                <option value="">Todas as formas</option>
                {opcoes.formasAcesso.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-faixa"
                className="mb-1 block text-[11px] font-medium text-ink-secondary"
              >
                Faixa etária
              </label>
              <select
                id="filtro-faixa"
                value={filtros.faixaEtaria}
                onChange={(e) => onAtualizar('faixaEtaria', e.target.value)}
                className={CLASSE_SELECT}
              >
                <option value="">Todas as faixas</option>
                {opcoes.faixasEtarias.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-atividade"
                className="mb-1 block text-[11px] font-medium text-ink-secondary"
              >
                Atividade realizada
              </label>
              <select
                id="filtro-atividade"
                value={filtros.atividade}
                onChange={(e) => onAtualizar('atividade', e.target.value)}
                className={CLASSE_SELECT}
              >
                <option value="">Todas as atividades</option>
                {opcoes.atividades.map((at) => (
                  <option key={at} value={at}>
                    {at}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-ies"
                className="mb-1 block text-[11px] font-medium text-ink-secondary"
              >
                Vínculo com IES
              </label>
              <select
                id="filtro-ies"
                value={filtros.ligadoIes}
                onChange={(e) => onAtualizar('ligadoIes', e.target.value)}
                className={CLASSE_SELECT}
              >
                <option value="">Com ou sem vínculo</option>
                <option value="Sim">Ligado a ensino/pesquisa</option>
                <option value="Não">Sem vínculo institucional</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-profissao"
                className="mb-1 block text-[11px] font-medium text-ink-secondary"
              >
                Profissão aplicadora
              </label>
              <select
                id="filtro-profissao"
                value={filtros.profissao}
                onChange={(e) => onAtualizar('profissao', e.target.value)}
                className={CLASSE_SELECT}
              >
                <option value="">Todas as profissões</option>
                {opcoes.profissoes.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Pílulas de filtros ativos (só aparece quando há filtros) */}
      {pilulas.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
          <span className="text-[11px] font-medium text-ink-muted">Recorte ativo:</span>
          {pilulas.map((pilula) => (
            <button
              key={pilula.chave}
              type="button"
              onClick={() => onAtualizar(pilula.chave, '')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-napen-teal-soft px-2.5 py-1 text-xs font-medium text-napen-navy transition-colors hover:bg-napen-teal hover:text-surface-primary"
            >
              <span>
                <strong className="font-semibold">{pilula.rotulo}:</strong> {pilula.valor}
              </span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}

          <button
            type="button"
            onClick={onLimpar}
            className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-napen-plum transition-colors hover:bg-napen-plum-soft"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Limpar filtros
          </button>
        </div>
      )}
    </section>
  )
}
