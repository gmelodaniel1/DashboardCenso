import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PALETA_COCKPIT } from '../constants/paleta'
import type { ItemFrequencia } from '../utils/agregacoes'
import { EstadoVazioAnalitico } from './EstadoVazioAnalitico'

interface GraficoBarrasHorizontalProps {
  dados: ItemFrequencia[]
  valorAtivo: string
  corBase?: string
  larguraEixoY?: number
  onSelecionarItem: (nome: string) => void
  onLimparFiltros: () => void
}

interface TooltipPayloadItem {
  payload: ItemFrequencia
}

function TooltipEditorial({
  active,
  payload,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
}) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload
  return (
    <div className="rounded-md border border-border-line bg-surface px-3 py-2 shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
      <p className="max-w-[260px] text-xs font-semibold leading-snug text-ink-primary">
        {item.nome}
      </p>
      <p className="tabular-nums-data mt-1 text-xs text-ink-secondary">
        <strong className="font-semibold text-teal-primary">{item.total}</strong>{' '}
        {item.total === 1 ? 'serviço' : 'serviços'} ({item.percentual}% do recorte)
      </p>
    </div>
  )
}

/**
 * Quebra um rótulo longo em múltiplas linhas respeitando limites de palavra,
 * NUNCA truncando o texto com reticências (...).
 */
export function quebrarRotuloSemTruncar(texto: string, maxPorLinha = 26): string[] {
  const limpo = texto.trim()
  if (limpo.length <= maxPorLinha) return [limpo]

  const palavras = limpo.split(/\s+/)
  const linhas: string[] = []
  let linhaAtual = ''

  for (const palavra of palavras) {
    if (!linhaAtual) {
      linhaAtual = palavra
      continue
    }
    if (`${linhaAtual} ${palavra}`.length <= maxPorLinha) {
      linhaAtual = `${linhaAtual} ${palavra}`
    } else {
      linhas.push(linhaAtual)
      linhaAtual = palavra
    }
  }
  if (linhaAtual) {
    linhas.push(linhaAtual)
  }

  return linhas
}

interface CustomTickProps {
  x?: number
  y?: number
  payload?: { value: string }
}

function TickMultilinhaEixoY({ x = 0, y = 0, payload }: CustomTickProps) {
  const valor = payload?.value ?? ''
  const linhas = quebrarRotuloSemTruncar(valor, 26)
  const alturaLinha = 13
  const deslocamentoInicial = -((linhas.length - 1) * alturaLinha) / 2 + 4

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={-8}
        y={0}
        textAnchor="end"
        fill={PALETA_COCKPIT.inkPrimary}
        fontSize={11.5}
        fontWeight={500}
      >
        {linhas.map((linha, idx) => (
          <tspan key={idx} x={-8} dy={idx === 0 ? deslocamentoInicial : alturaLinha}>
            {linha}
          </tspan>
        ))}
      </text>
    </g>
  )
}

export function GraficoBarrasHorizontal({
  dados,
  valorAtivo,
  corBase = PALETA_COCKPIT.teal,
  larguraEixoY = 200,
  onSelecionarItem,
  onLimparFiltros,
}: GraficoBarrasHorizontalProps) {
  if (dados.length === 0) {
    return <EstadoVazioAnalitico onLimparFiltros={onLimparFiltros} />
  }

  // Altura generosa por item para acomodar rótulos de 2–3 linhas sem colisão vertical
  const alturaPx = Math.max(220, dados.length * 44 + 24)

  return (
    <div style={{ height: `${alturaPx}px` }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={dados}
          layout="vertical"
          margin={{ top: 6, right: 36, left: 4, bottom: 6 }}
        >
          <CartesianGrid stroke="#F1F5F9" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{
              fill: PALETA_COCKPIT.inkMuted,
              fontSize: 11,
              fontFamily: 'JetBrains Mono, monospace',
            }}
            axisLine={{ stroke: PALETA_COCKPIT.border }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="nome"
            width={larguraEixoY}
            interval={0}
            tick={<TickMultilinhaEixoY />}
            axisLine={{ stroke: PALETA_COCKPIT.border }}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: '#F8FAFC' }}
            content={<TooltipEditorial />}
          />
          <Bar
            dataKey="total"
            radius={[0, 3, 3, 0]}
            maxBarSize={20}
            onClick={(entry) => {
              if (entry && typeof entry.nome === 'string') {
                onSelecionarItem(entry.nome)
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            {dados.map((item) => {
              const selecionada = valorAtivo === item.nome
              const temOutra = Boolean(valorAtivo && !selecionada)
              const cor = selecionada
                ? PALETA_COCKPIT.petrol
                : temOutra
                  ? PALETA_COCKPIT.inactiveBar
                  : corBase
              return <Cell key={item.nome} fill={cor} />
            })}
            <LabelList
              dataKey="total"
              position="right"
              style={{
                fill: PALETA_COCKPIT.inkSecondary,
                fontSize: 11,
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 500,
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
