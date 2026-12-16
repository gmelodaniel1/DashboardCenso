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
import { PALETA_NAPEN } from '../constants/paleta'
import type { ItemFrequencia } from '../utils/agregacoes'
import { EstadoVazioAnalitico } from './EstadoVazioAnalitico'

interface GraficoBarrasHorizontalProps {
  dados: ItemFrequencia[]
  valorAtivo: string
  corBase: string
  alturaPx: number
  larguraEixoY: number
  maxCaracteresRotulo: number
  tamanhoBarra?: number
  tamanhoFonteEixoY?: number
  onSelecionarItem: (nome: string) => void
  onLimparFiltros: () => void
}

interface TooltipPayloadItem {
  payload: ItemFrequencia
}

function TooltipFrequencia({
  active,
  payload,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
}) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload
  return (
    <div className="rounded-lg border border-border-subtle bg-surface-card px-3 py-2 shadow-[0_2px_8px_rgba(40,49,93,0.08)]">
      <p className="text-xs font-semibold text-napen-navy">{item.nome}</p>
      <p className="font-mono-data mt-1 text-xs text-ink-secondary">
        <strong className="font-semibold text-napen-teal">{item.total}</strong>{' '}
        {item.total === 1 ? 'serviço' : 'serviços'} ({item.percentual}% dos serviços no recorte)
      </p>
    </div>
  )
}

export function abreviarRotulo(texto: string, max = 26): string {
  if (texto.length <= max) return texto
  return `${texto.slice(0, max - 1)}…`
}

export function GraficoBarrasHorizontal({
  dados,
  valorAtivo,
  corBase,
  alturaPx,
  larguraEixoY,
  maxCaracteresRotulo,
  tamanhoBarra = 22,
  tamanhoFonteEixoY = 11.5,
  onSelecionarItem,
  onLimparFiltros,
}: GraficoBarrasHorizontalProps) {
  if (dados.length === 0) {
    return <EstadoVazioAnalitico onLimparFiltros={onLimparFiltros} />
  }

  return (
    <div style={{ height: `${alturaPx}px` }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={dados}
          layout="vertical"
          margin={{ top: 4, right: 22, left: 4, bottom: 4 }}
        >
          <CartesianGrid stroke={PALETA_NAPEN.surfaceSecondary} horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{
              fill: PALETA_NAPEN.inkMuted,
              fontSize: 11,
              fontFamily: 'JetBrains Mono, monospace',
            }}
            axisLine={{ stroke: PALETA_NAPEN.borderSubtle }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="nome"
            width={larguraEixoY}
            tickFormatter={(val: string) => abreviarRotulo(val, maxCaracteresRotulo)}
            tick={{ fill: PALETA_NAPEN.navy, fontSize: tamanhoFonteEixoY, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: PALETA_NAPEN.surfaceTertiary, opacity: 0.7 }}
            content={<TooltipFrequencia />}
          />
          <Bar
            dataKey="total"
            radius={[0, 4, 4, 0]}
            maxBarSize={tamanhoBarra}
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
                ? PALETA_NAPEN.plum
                : temOutra
                  ? PALETA_NAPEN.mutedBar
                  : corBase
              return <Cell key={item.nome} fill={cor} />
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
