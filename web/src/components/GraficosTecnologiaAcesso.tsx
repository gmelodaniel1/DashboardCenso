import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Building, Cpu, X } from 'lucide-react'
import { useIsMobile } from '../hooks/useIsMobile'
import type { FiltrosGlobais, RegistroAnonimizado } from '../types/censo'
import {
  contarFrequenciaArray,
  contarFrequenciaCampo,
  type ItemFrequencia,
} from '../utils/agregacoes'
import { EstadoVazioAnalitico } from './EstadoVazioAnalitico'

interface GraficosTecnologiaAcessoProps {
  registros: RegistroAnonimizado[]
  filtros: FiltrosGlobais
  onAlternarFiltro: (campo: keyof FiltrosGlobais, valor: string) => void
  onLimparFiltros: () => void
}

interface TooltipPayloadItem {
  payload: ItemFrequencia
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  rotuloBase?: string
}

function TooltipAnalitico({ active, payload, rotuloBase = 'dos serviços no recorte' }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload
  return (
    <div className="rounded-lg border border-border-subtle bg-surface-card px-3 py-2 shadow-[0_2px_8px_rgba(40,49,93,0.08)]">
      <p className="text-xs font-semibold text-napen-navy">{item.nome}</p>
      <p className="font-mono-data mt-1 text-xs text-ink-secondary">
        <strong className="font-semibold text-napen-teal">{item.total}</strong>{' '}
        {item.total === 1 ? 'serviço' : 'serviços'} ({item.percentual}% {rotuloBase})
      </p>
    </div>
  )
}

function abreviarRotulo(texto: string, max = 28): string {
  if (texto.length <= max) return texto
  return `${texto.slice(0, max - 1)}…`
}

const CORES_GESTAO = ['#28315D', '#129499', '#882061', '#687089']

export function GraficosTecnologiaAcesso({
  registros,
  filtros,
  onAlternarFiltro,
  onLimparFiltros,
}: GraficosTecnologiaAcessoProps) {
  const isMobile = useIsMobile(640)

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

        {dadosTecnicas.length === 0 ? (
          <EstadoVazioAnalitico onLimparFiltros={onLimparFiltros} />
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dadosTecnicas}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 4, bottom: 4 }}
              >
                <CartesianGrid stroke="#F0F0F0" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#687089', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#E4E6EB' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="nome"
                  width={isMobile ? 124 : 180}
                  tickFormatter={(val: string) => abreviarRotulo(val, isMobile ? 17 : 26)}
                  tick={{ fill: '#28315D', fontSize: isMobile ? 11 : 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F5F1E8', opacity: 0.7 }}
                  content={<TooltipAnalitico />}
                />
                <Bar
                  dataKey="total"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={24}
                  onClick={(entry) => {
                    if (entry && typeof entry.nome === 'string') {
                      onAlternarFiltro('tecnica', entry.nome)
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {dadosTecnicas.map((item) => {
                    const selecionada = filtros.tecnica === item.nome
                    const temFiltroOutro = Boolean(filtros.tecnica && !selecionada)
                    const cor = selecionada
                      ? '#882061'
                      : temFiltroOutro
                        ? '#D3D7E0'
                        : '#129499'
                    return <Cell key={item.nome} fill={cor} />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </article>

      {/* Coluna Direita (5fr): Formas de Acesso + Gestão do Serviço */}
      <article className="card-surface flex flex-col justify-between gap-5 p-5 lg:col-span-5">
        {/* Bloco 1: Formas de Acesso (SUS, Pesquisa, Particular, Convênio) */}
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

          {dadosAcesso.length === 0 ? (
            <EstadoVazioAnalitico onLimparFiltros={onLimparFiltros} />
          ) : (
            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dadosAcesso}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                >
                  <CartesianGrid stroke="#F0F0F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{
                      fill: '#687089',
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                    axisLine={{ stroke: '#E4E6EB' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="nome"
                    width={isMobile ? 116 : 145}
                    tickFormatter={(val: string) => abreviarRotulo(val, isMobile ? 16 : 22)}
                    tick={{ fill: '#28315D', fontSize: 11, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F5F1E8', opacity: 0.7 }}
                    content={<TooltipAnalitico />}
                  />
                  <Bar
                    dataKey="total"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={20}
                    onClick={(entry) => {
                      if (entry && typeof entry.nome === 'string') {
                        onAlternarFiltro('formaAcesso', entry.nome)
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {dadosAcesso.map((item) => {
                      const selecionada = filtros.formaAcesso === item.nome
                      const temOutro = Boolean(filtros.formaAcesso && !selecionada)
                      const cor = selecionada
                        ? '#882061'
                        : temOutro
                          ? '#D3D7E0'
                          : '#28315D'
                      return <Cell key={item.nome} fill={cor} />
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Bloco 2: Distribuição proporcional por Tipo de Gestão (barra segmentada plana clicável) */}
        {dadosGestao.length > 0 && (
          <div className="space-y-2.5 border-t border-border-subtle pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-napen-navy">Natureza da Gestão</span>
              <span className="font-mono-data text-[11px] text-ink-muted">
                Clique para filtrar
              </span>
            </div>

            {/* Barra segmentada 100% plana */}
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
                      backgroundColor: inativo ? '#D3D7E0' : cor,
                    }}
                    className="h-full transition-all duration-300"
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
