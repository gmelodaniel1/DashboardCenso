import { useMemo } from 'react'
import { Building, Cpu, X } from 'lucide-react'
import { CORES_GESTAO, PALETA_NAPEN } from '../constants/paleta'
import { useIsMobile } from '../hooks/useIsMobile'
import type { FiltrosGlobais, RegistroAnonimizado } from '../types/censo'
import { contarFrequenciaArray, contarFrequenciaCampo } from '../utils/agregacoes'
import { abreviarRotulo, GraficoBarrasHorizontal } from './GraficoBarrasHorizontal'

interface GraficosTecnologiaAcessoProps {
  registros: RegistroAnonimizado[]
  filtros: FiltrosGlobais
  onAlternarFiltro: (campo: keyof FiltrosGlobais, valor: string) => void
  onLimparFiltros: () => void
}

export function GraficosTecnologiaAcesso({
  registros,
  filtros,
  onAlternarFiltro,
  onLimparFiltros,
}: GraficosTecnologiaAcessoProps) {
  const isMobile = useIsMobile()

  const dadosTecnicas = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.tecnicas),
    [registros],
  )

  const dadosAcesso = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.formas_acesso),
    [registros],
  )

  const dadosGestao = useMemo(
    () => contarFrequenciaCampo(registros, (r) => r.gestao),
    [registros],
  )

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Coluna Esquerda (7fr): Técnicas de Neuromodulação */}
      <article className="card-surface flex flex-col p-5 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-napen-teal" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-napen-navy">
                Técnicas de Neuromodulação Utilizadas
              </h3>
            </div>
            <p className="text-xs text-ink-secondary">
              Percentual sobre o total de serviços no recorte (resposta múltipla). Clique em uma
              barra para filtrar.
            </p>
          </div>

          {filtros.tecnica && (
            <button
              type="button"
              onClick={() => onAlternarFiltro('tecnica', filtros.tecnica)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-napen-plum-soft px-2 py-1 text-[11px] font-medium text-napen-plum hover:bg-napen-plum hover:text-surface-primary"
            >
              <span>{abreviarRotulo(filtros.tecnica, 20)}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>

        <GraficoBarrasHorizontal
          dados={dadosTecnicas}
          valorAtivo={filtros.tecnica}
          corBase={PALETA_NAPEN.teal}
          alturaPx={300}
          larguraEixoY={isMobile ? 124 : 180}
          maxCaracteresRotulo={isMobile ? 17 : 26}
          tamanhoBarra={24}
          tamanhoFonteEixoY={isMobile ? 11 : 12}
          onSelecionarItem={(nome) => onAlternarFiltro('tecnica', nome)}
          onLimparFiltros={onLimparFiltros}
        />
      </article>

      {/* Coluna Direita (5fr): Formas de Acesso + Gestão do Serviço */}
      <article className="card-surface flex flex-col justify-between gap-5 p-5 lg:col-span-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4 text-napen-navy" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-napen-navy">
                  Formas de Acesso e Gestão
                </h3>
              </div>
              <p className="text-xs text-ink-secondary">
                Como pacientes acessam os protocolos e natureza da gestão.
              </p>
            </div>
            {filtros.formaAcesso && (
              <button
                type="button"
                onClick={() => onAlternarFiltro('formaAcesso', filtros.formaAcesso)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-napen-plum-soft px-2 py-1 text-[11px] font-medium text-napen-plum"
              >
                <span>{abreviarRotulo(filtros.formaAcesso, 16)}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>

          <GraficoBarrasHorizontal
            dados={dadosAcesso}
            valorAtivo={filtros.formaAcesso}
            corBase={PALETA_NAPEN.navy}
            alturaPx={195}
            larguraEixoY={isMobile ? 116 : 145}
            maxCaracteresRotulo={isMobile ? 16 : 22}
            tamanhoBarra={20}
            tamanhoFonteEixoY={11}
            onSelecionarItem={(nome) => onAlternarFiltro('formaAcesso', nome)}
            onLimparFiltros={onLimparFiltros}
          />
        </div>

        {/* Distribuição proporcional por Tipo de Gestão (sem animação de layout em width) */}
        {dadosGestao.length > 0 && (
          <div className="space-y-2.5 border-t border-border-subtle pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-napen-navy">Natureza da Gestão</span>
              <span className="font-mono-data text-[11px] text-ink-muted">
                Clique para filtrar
              </span>
            </div>

            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-surface-secondary"
              aria-hidden="true"
            >
              {dadosGestao.map((item, idx) => {
                const cor = CORES_GESTAO[idx % CORES_GESTAO.length]
                const inativo = Boolean(filtros.gestao && filtros.gestao !== item.nome)
                return (
                  <div
                    key={item.nome}
                    style={{
                      width: `${Math.max(item.percentual, 3)}%`,
                      backgroundColor: cor,
                      opacity: inativo ? 0.28 : 1,
                    }}
                    className="h-full transition-opacity duration-200 ease-out"
                    title={`${item.nome}: ${item.total} (${item.percentual}%)`}
                  />
                )
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {dadosGestao.map((item, idx) => {
                const cor = CORES_GESTAO[idx % CORES_GESTAO.length]
                const ativo = filtros.gestao === item.nome
                return (
                  <button
                    key={item.nome}
                    type="button"
                    onClick={() => onAlternarFiltro('gestao', item.nome)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors ${
                      ativo
                        ? 'border-napen-plum bg-napen-plum-soft font-medium text-napen-plum'
                        : 'border-border-subtle bg-surface-primary text-ink-primary hover:border-border-strong hover:bg-surface-secondary'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cor }}
                      aria-hidden="true"
                    />
                    <span>{item.nome}</span>
                    <span className="font-mono-data text-[11px] text-ink-muted">
                      {item.total} ({item.percentual}%)
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </article>
    </div>
  )
}
