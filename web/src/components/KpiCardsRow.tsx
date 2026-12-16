import { Building2, Cpu, Map, Network, Users } from 'lucide-react'
import type { KpisResumo } from '../types/censo'
import { formatarNumero } from '../utils/agregacoes'

interface KpiCardsRowProps {
  kpis: KpisResumo
  totalServicosMapa?: number | null
}

interface KpiItem {
  id: string
  rotulo: string
  valor: string
  detalhe: string
  acento: 'navy' | 'teal' | 'plum'
  Icone: typeof Building2
}

const ESTILOS_ACENTO = {
  navy: {
    icone: 'text-napen-navy',
    fundoIcone: 'bg-surface-secondary',
    barra: 'bg-napen-navy',
  },
  teal: {
    icone: 'text-napen-teal',
    fundoIcone: 'bg-napen-teal-soft',
    barra: 'bg-napen-teal',
  },
  plum: {
    icone: 'text-napen-plum',
    fundoIcone: 'bg-napen-plum-soft',
    barra: 'bg-napen-plum',
  },
} as const

export function KpiCardsRow({ kpis, totalServicosMapa }: KpiCardsRowProps) {
  const itens: KpiItem[] = [
    {
      id: 'servicos',
      rotulo: 'Serviços Mapeados',
      valor: formatarNumero(kpis.totalServicos),
      detalhe:
        typeof totalServicosMapa === 'number'
          ? `${formatarNumero(totalServicosMapa)} autorizados no mapa`
          : '100% consentidos no Censo',
      acento: 'navy',
      Icone: Building2,
    },
    {
      id: 'territorio',
      rotulo: 'Estados Alcançados',
      valor: `${kpis.ufsAlcancadas}`,
      detalhe: `Em ${kpis.regioesAlcancadas} de 5 regiões do Brasil`,
      acento: 'teal',
      Icone: Map,
    },
    {
      id: 'equipamentos',
      rotulo: 'Equipamentos',
      valor: formatarNumero(kpis.totalEquipamentos),
      detalhe: `Mediana de ${formatarNumero(kpis.medianaEquipamentos)} por serviço`,
      acento: 'teal',
      Icone: Cpu,
    },
    {
      id: 'aplicadores',
      rotulo: 'Aplicadores',
      valor: formatarNumero(kpis.totalAplicadores),
      detalhe: `Mediana de ${formatarNumero(kpis.medianaAplicadores)} por serviço`,
      acento: 'navy',
      Icone: Users,
    },
    {
      id: 'rede-napen',
      rotulo: 'Rede NAPeN',
      valor: `${kpis.percentualNapen}%`,
      detalhe: `${formatarNumero(kpis.totalMembrosNapen)} membros · ${kpis.percentualIes}% ligados a IES`,
      acento: 'plum',
      Icone: Network,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
      {itens.map((item, idx) => {
        const estilo = ESTILOS_ACENTO[item.acento]
        const Icone = item.Icone
        return (
          <article
            key={item.id}
            style={{ animationDelay: `${idx * 80}ms` }}
            className="card-surface card-surface-interactive animate-enter relative flex flex-col justify-between gap-3 overflow-hidden p-4"
          >
            <span
              className={`absolute inset-x-0 top-0 h-[2px] ${estilo.barra}`}
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium tracking-wide text-ink-secondary uppercase">
                {item.rotulo}
              </span>
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${estilo.fundoIcone}`}
              >
                <Icone className={`h-4 w-4 ${estilo.icone}`} aria-hidden="true" />
              </span>
            </div>

            <div className="space-y-1">
              <p className="font-mono-data text-2xl font-semibold tracking-tight text-napen-navy sm:text-[1.75rem]">
                {item.valor}
              </p>
              <p className="text-xs leading-snug text-ink-muted">{item.detalhe}</p>
            </div>
          </article>
        )
      })}
    </div>
  )
}
