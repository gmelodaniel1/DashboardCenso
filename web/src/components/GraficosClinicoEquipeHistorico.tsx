import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronDown, ChevronUp, Stethoscope, TrendingUp, Users, X } from 'lucide-react'
import { useIsMobile } from '../hooks/useIsMobile'
import type { FiltrosGlobais, RegistroAnonimizado } from '../types/censo'
import {
  construirSerieHistorica,
  contarFrequenciaArray,
  type ItemFrequencia,
  type ItemSerieHistorica,
} from '../utils/agregacoes'
import { EstadoVazioAnalitico } from './EstadoVazioAnalitico'

interface GraficosClinicoEquipeHistoricoProps {
  registros: RegistroAnonimizado[]
  filtros: FiltrosGlobais
  onAlternarFiltro: (campo: keyof FiltrosGlobais, valor: string) => void
  onLimparFiltros: () => void
}

interface TooltipFreqProps {
  active?: boolean
  payload?: { payload: ItemFrequencia }[]
}

function TooltipFrequencia({ active, payload }: TooltipFreqProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload
  return (
    <div className="rounded-lg border border-border-subtle bg-surface-card px-3 py-2 shadow-[0_2px_8px_rgba(40,49,93,0.08)]">
      <p className="text-xs font-semibold text-napen-navy">{item.nome}</p>
      <p className="font-mono-data mt-1 text-xs text-ink-secondary">
        <strong className="font-semibold text-napen-teal">{item.total}</strong>{' '}
        {item.total === 1 ? 'serviço' : 'serviços'} ({item.percentual}% do recorte)
      </p>
    </div>
  )
}

interface TooltipHistoricoProps {
  active?: boolean
  payload?: { payload: ItemSerieHistorica }[]
  modo: 'acumulado' | 'anual'
}

function TooltipHistorico({ active, payload, modo }: TooltipHistoricoProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload
  return (
    <div className="rounded-lg border border-border-subtle bg-surface-card px-3 py-2.5 shadow-[0_2px_8px_rgba(40,49,93,0.08)]">
      <p className="font-mono-data text-xs font-semibold text-napen-navy">Ano {item.ano}</p>
      <div className="mt-1.5 space-y-1 text-xs">
        <p className="flex items-center justify-between gap-4 text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-napen-teal" />
            {modo === 'acumulado' ? 'Serviços acumulados' : 'Novos serviços no ano'}
          </span>
          <span className="font-mono-data font-semibold text-napen-navy">
            {modo === 'acumulado' ? item.acumuladoServicos : item.novosServicos}
          </span>
        </p>
        <p className="flex items-center justify-between gap-4 text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-napen-plum" />
            {modo === 'acumulado' ? 'Adesões NAPeN (acum.)' : 'Novas adesões NAPeN'}
          </span>
          <span className="font-mono-data font-semibold text-napen-plum">
            {modo === 'acumulado' ? item.acumuladoNapen : item.novasAdesoesNapen}
          </span>
        </p>
      </div>
    </div>
  )
}

function abreviar(texto: string, max = 28): string {
  if (texto.length <= max) return texto
  return `${texto.slice(0, max - 1)}…`
}

export function GraficosClinicoEquipeHistorico({
  registros,
  filtros,
  onAlternarFiltro,
  onLimparFiltros,
}: GraficosClinicoEquipeHistoricoProps) {
  const isMobile = useIsMobile(640)
  const [mostrarTodasCondicoes, setMostrarTodasCondicoes] = useState(false)
  const [modoHistorico, setModoHistorico] = useState<'acumulado' | 'anual'>('acumulado')

  const dadosProfissoes = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.profissoes),
    [registros],
  )

  const dadosAtividades = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.atividades),
    [registros],
  )

  const dadosCondicoes = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.condicoes),
    [registros],
  )

  const condicoesVisiveis = useMemo(() => {
    if (mostrarTodasCondicoes) return dadosCondicoes
    return dadosCondicoes.slice(0, 10)
  }, [dadosCondicoes, mostrarTodasCondicoes])

  const serieHistorica = useMemo(() => construirSerieHistorica(registros), [registros])

  const alturaCondicoes = Math.max(280, condicoesVisiveis.length * 32 + 24)

  return (
    <div className="space-y-6">
      {/* Linha 1 em Zig-Zag Assimétrico (5fr / 7fr — invertido em relação à dobra anterior) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Esquerda (5fr): Equipe Multiprofissional e Atividades */}
        <article className="card-surface flex flex-col justify-between gap-5 p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-napen-navy" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-napen-navy">
                    Equipe Multiprofissional
                  </h3>
                </div>
                <p className="text-xs text-ink-secondary">
                  Profissões que aplicam as técnicas de neuromodulação.
                </p>
              </div>
              {filtros.profissao && (
                <button
                  type="button"
                  onClick={() => onAlternarFiltro('profissao', filtros.profissao)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-napen-plum-soft px-2 py-1 text-[11px] font-medium text-napen-plum"
                >
                  <span>{abreviar(filtros.profissao, 16)}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {dadosProfissoes.length === 0 ? (
              <EstadoVazioAnalitico onLimparFiltros={onLimparFiltros} />
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dadosProfissoes}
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
                      width={isMobile ? 110 : 132}
                      tickFormatter={(val: string) => abreviar(val, isMobile ? 14 : 18)}
                      tick={{ fill: '#28315D', fontSize: 11, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F5F1E8', opacity: 0.7 }}
                      content={<TooltipFrequencia />}
                    />
                    <Bar
                      dataKey="total"
                      radius={[0, 4, 4, 0]}
                      maxBarSize={20}
                      onClick={(entry) => {
                        if (entry && typeof entry.nome === 'string') {
                          onAlternarFiltro('profissao', entry.nome)
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      {dadosProfissoes.map((item) => {
                        const selecionada = filtros.profissao === item.nome
                        const temOutra = Boolean(filtros.profissao && !selecionada)
                        const cor = selecionada
                          ? '#882061'
                          : temOutra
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

          {/* Atividades realizadas (Assistência, Pesquisa, Ensino, Extensão) */}
          {dadosAtividades.length > 0 && (
            <div className="space-y-2 border-t border-border-subtle pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-napen-navy">Atividades Realizadas</span>
                <span className="font-mono-data text-[11px] text-ink-muted">
                  Clique para filtrar
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dadosAtividades.map((item) => {
                  const ativo = filtros.atividade === item.nome
                  return (
                    <button
                      key={item.nome}
                      type="button"
                      onClick={() => onAlternarFiltro('atividade', item.nome)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                        ativo
                          ? 'border-napen-plum bg-napen-plum-soft font-medium text-napen-plum'
                          : 'border-border-subtle bg-surface-primary text-ink-primary hover:border-napen-teal hover:bg-napen-teal-soft/50'
                      }`}
                    >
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

        {/* Direita (7fr): Condições Clínicas Atendidas (Top 10 + Progressive Disclosure) */}
        <article className="card-surface flex flex-col p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-napen-plum" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-napen-navy">
                  Condições Clínicas Atendidas
                </h3>
              </div>
              <p className="text-xs text-ink-secondary">
                {mostrarTodasCondicoes
                  ? `Exibindo todas as ${dadosCondicoes.length} condições registradas.`
                  : `Principais condições atendidas (Top ${Math.min(10, dadosCondicoes.length)}). Clique para filtrar.`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {filtros.condicao && (
                <button
                  type="button"
                  onClick={() => onAlternarFiltro('condicao', filtros.condicao)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-napen-plum-soft px-2 py-1 text-[11px] font-medium text-napen-plum"
                >
                  <span>{abreviar(filtros.condicao, 18)}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}

              {dadosCondicoes.length > 10 && (
                <button
                  type="button"
                  onClick={() => setMostrarTodasCondicoes((v) => !v)}
                  className="btn-ghost inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-xs"
                >
                  {mostrarTodasCondicoes ? (
                    <>
                      <span>Mostrar Top 10</span>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>Mostrar todas (+{dadosCondicoes.length - 10})</span>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {condicoesVisiveis.length === 0 ? (
            <EstadoVazioAnalitico onLimparFiltros={onLimparFiltros} />
          ) : (
            <div style={{ height: `${alturaCondicoes}px` }} className="w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={condicoesVisiveis}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 4, bottom: 4 }}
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
                    width={isMobile ? 130 : 195}
                    tickFormatter={(val: string) => abreviar(val, isMobile ? 18 : 28)}
                    tick={{ fill: '#28315D', fontSize: isMobile ? 11 : 11.5, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F5F1E8', opacity: 0.7 }}
                    content={<TooltipFrequencia />}
                  />
                  <Bar
                    dataKey="total"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={22}
                    onClick={(entry) => {
                      if (entry && typeof entry.nome === 'string') {
                        onAlternarFiltro('condicao', entry.nome)
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {condicoesVisiveis.map((item) => {
                      const selecionada = filtros.condicao === item.nome
                      const temOutra = Boolean(filtros.condicao && !selecionada)
                      const cor = selecionada
                        ? '#882061'
                        : temOutra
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
      </div>

      {/* Linha 2 (12fr): Série Histórica de Expansão dos Serviços vs. Adesão Rede NAPeN */}
      <article className="card-surface p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-napen-teal" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-napen-navy">
                Trajetória de Expansão da Neuromodulação e Adesão à Rede NAPeN
              </h3>
            </div>
            <p className="text-xs text-ink-secondary">
              Evolução anual segundo o ano de início de oferta nos serviços e o ano de adesão à
              Rede NAPeN.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-napen-teal" aria-hidden="true" />
                Início nos serviços
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-napen-plum" aria-hidden="true" />
                Adesão Rede NAPeN
              </span>
            </div>

            <div className="inline-flex rounded-md border border-border-subtle bg-surface-primary p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setModoHistorico('acumulado')}
                className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
                  modoHistorico === 'acumulado'
                    ? 'bg-napen-navy text-surface-primary'
                    : 'text-ink-secondary hover:text-napen-navy'
                }`}
              >
                Acumulado
              </button>
              <button
                type="button"
                onClick={() => setModoHistorico('anual')}
                className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
                  modoHistorico === 'anual'
                    ? 'bg-napen-navy text-surface-primary'
                    : 'text-ink-secondary hover:text-napen-navy'
                }`}
              >
                Por ano
              </button>
            </div>
          </div>
        </div>

        {serieHistorica.length === 0 ? (
          <EstadoVazioAnalitico
            titulo="Série histórica indisponível para este recorte"
            descricao="Os registros filtrados não possuem anos de início ou adesão preenchidos."
            onLimparFiltros={onLimparFiltros}
          />
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={serieHistorica}
                margin={{ top: 10, right: 20, left: 0, bottom: 4 }}
              >
                <CartesianGrid stroke="#F0F0F0" vertical={false} />
                <XAxis
                  dataKey="ano"
                  tick={{
                    fill: '#687089',
                    fontSize: 11,
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                  axisLine={{ stroke: '#E4E6EB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fill: '#687089',
                    fontSize: 11,
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<TooltipHistorico modo={modoHistorico} />} />
                <Line
                  type="monotone"
                  dataKey={modoHistorico === 'acumulado' ? 'acumuladoServicos' : 'novosServicos'}
                  name="Início nos serviços"
                  stroke="#129499"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#129499', stroke: '#FAFAFA', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#129499', stroke: '#FAFAFA', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey={modoHistorico === 'acumulado' ? 'acumuladoNapen' : 'novasAdesoesNapen'}
                  name="Adesão Rede NAPeN"
                  stroke="#882061"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#882061', stroke: '#FAFAFA', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#882061', stroke: '#FAFAFA', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </article>
    </div>
  )
}
