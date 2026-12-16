import { useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Link2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { FiltrosGlobais, FiltroSimNao } from '../types/censo'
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

interface SelectFiltroProps {
  id: string
  rotulo: string
  valor: string
  placeholder: string
  opcoes: { valor: string; rotulo: string }[]
  onChange: (valor: string) => void
}

function SelectFiltro({
  id,
  rotulo,
  valor,
  placeholder,
  opcoes,
  onChange,
}: SelectFiltroProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-medium text-ink-secondary">
        {rotulo}
      </label>
      <select
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border-subtle bg-surface-primary px-3 py-2 text-xs text-napen-navy transition-colors hover:border-border-strong focus:border-napen-teal focus:outline-2 focus:outline-offset-2 focus:outline-napen-teal"
      >
        <option value="">{placeholder}</option>
        {opcoes.map((opt) => (
          <option key={opt.valor} value={opt.valor}>
            {opt.rotulo}
          </option>
        ))}
      </select>
    </div>
  )
}

const paraOpcoes = (lista: string[]) => lista.map((item) => ({ valor: item, rotulo: item }))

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

      {/* Filtros Primários Globais (colapsam abaixo de 768px) */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
        <SelectFiltro
          id="filtro-regiao"
          rotulo="Região"
          valor={filtros.regiao}
          placeholder="Todas as regiões"
          opcoes={paraOpcoes(opcoes.regioes)}
          onChange={(v) => onAtualizar('regiao', v)}
        />
        <SelectFiltro
          id="filtro-uf"
          rotulo="Estado (UF)"
          valor={filtros.uf}
          placeholder="Todos os estados"
          opcoes={paraOpcoes(opcoes.ufs)}
          onChange={(v) => onAtualizar('uf', v)}
        />
        <SelectFiltro
          id="filtro-tecnica"
          rotulo="Técnica"
          valor={filtros.tecnica}
          placeholder="Todas as técnicas"
          opcoes={paraOpcoes(opcoes.tecnicas)}
          onChange={(v) => onAtualizar('tecnica', v)}
        />
        <SelectFiltro
          id="filtro-condicao"
          rotulo="Condição clínica"
          valor={filtros.condicao}
          placeholder="Todas as condições"
          opcoes={paraOpcoes(opcoes.condicoes)}
          onChange={(v) => onAtualizar('condicao', v)}
        />
        <SelectFiltro
          id="filtro-gestao"
          rotulo="Gestão"
          valor={filtros.gestao}
          placeholder="Todas as gestões"
          opcoes={paraOpcoes(opcoes.gestoes)}
          onChange={(v) => onAtualizar('gestao', v)}
        />
        <SelectFiltro
          id="filtro-napen"
          rotulo="Rede NAPeN"
          valor={filtros.membroNapen}
          placeholder="Todos os serviços"
          opcoes={[
            { valor: 'Sim', rotulo: 'Membros da Rede NAPeN' },
            { valor: 'Não', rotulo: 'Não membros' },
          ]}
          onChange={(v) => onAtualizar('membroNapen', v as FiltroSimNao)}
        />
      </div>

      {/* Gaveta Expansível (Progressive Disclosure): Filtros Secundários incluindo Situação */}
      {maisFiltrosAberto && (
        <div className="animate-enter mt-4 border-t border-border-subtle pt-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
            <SelectFiltro
              id="filtro-situacao"
              rotulo="Situação do serviço"
              valor={filtros.situacao}
              placeholder="Todas as situações"
              opcoes={paraOpcoes(opcoes.situacoes)}
              onChange={(v) => onAtualizar('situacao', v)}
            />
            <SelectFiltro
              id="filtro-acesso"
              rotulo="Forma de acesso"
              valor={filtros.formaAcesso}
              placeholder="Todas as formas"
              opcoes={paraOpcoes(opcoes.formasAcesso)}
              onChange={(v) => onAtualizar('formaAcesso', v)}
            />
            <SelectFiltro
              id="filtro-faixa"
              rotulo="Faixa etária"
              valor={filtros.faixaEtaria}
              placeholder="Todas as faixas"
              opcoes={paraOpcoes(opcoes.faixasEtarias)}
              onChange={(v) => onAtualizar('faixaEtaria', v)}
            />
            <SelectFiltro
              id="filtro-atividade"
              rotulo="Atividade realizada"
              valor={filtros.atividade}
              placeholder="Todas as atividades"
              opcoes={paraOpcoes(opcoes.atividades)}
              onChange={(v) => onAtualizar('atividade', v)}
            />
            <SelectFiltro
              id="filtro-ies"
              rotulo="Vínculo com IES"
              valor={filtros.ligadoIes}
              placeholder="Com ou sem vínculo"
              opcoes={[
                { valor: 'Sim', rotulo: 'Ligado a ensino/pesquisa' },
                { valor: 'Não', rotulo: 'Sem vínculo institucional' },
              ]}
              onChange={(v) => onAtualizar('ligadoIes', v as FiltroSimNao)}
            />
            <SelectFiltro
              id="filtro-profissao"
              rotulo="Profissão aplicadora"
              valor={filtros.profissao}
              placeholder="Todas as profissões"
              opcoes={paraOpcoes(opcoes.profissoes)}
              onChange={(v) => onAtualizar('profissao', v)}
            />
          </div>
        </div>
      )}

      {/* Pílulas de filtros ativos */}
      {pilulas.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
          <span className="text-[11px] font-medium text-ink-muted">Recorte ativo:</span>
          {pilulas.map((pilula) => (
            <button
              key={pilula.chave}
              type="button"
              onClick={() => onAtualizar(pilula.chave, '' as never)}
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
