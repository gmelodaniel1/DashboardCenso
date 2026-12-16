import type { KpisResumo } from '../types/censo'
import { formatarNumero } from '../utils/agregacoes'

interface KpiCardsRowProps {
  kpis: KpisResumo
  totalServicosMapa: number
}

interface ItemKpiCompacto {
  id: string
  rotulo: string
  valor: string
  complemento: string
  destaqueTeal?: boolean
}

export function KpiCardsRow({ kpis, totalServicosMapa }: KpiCardsRowProps) {
  const itens: ItemKpiCompacto[] = [
    {
      id: 'servicos',
      rotulo: 'Serviços Mapeados',
      valor: formatarNumero(kpis.totalServicos),
      complemento: `${formatarNumero(totalServicosMapa)} visíveis no mapa público`,
    },
    {
      id: 'estados',
      rotulo: 'Estados Alcançados',
      valor: `${kpis.ufsAlcancadas}`,
      complemento: `de 27 UFs · ${kpis.regioesAlcancadas} de 5 regiões`,
    },
    {
      id: 'equipamentos',
      rotulo: 'Equipamentos',
      valor: formatarNumero(kpis.totalEquipamentos),
      complemento: `mediana ${formatarNumero(kpis.medianaEquipamentos)} por serviço`,
    },
    {
      id: 'aplicadores',
      rotulo: 'Aplicadores',
      valor: formatarNumero(kpis.totalAplicadores),
      complemento: `mediana ${formatarNumero(kpis.medianaAplicadores)} por serviço`,
    },
    {
      id: 'membros-napen',
      rotulo: '% Membros NAPeN',
      valor: `${kpis.percentualNapen}%`,
      complemento: `${formatarNumero(kpis.totalMembrosNapen)} membros · ${kpis.percentualIes}% IES`,
      destaqueTeal: true,
    },
  ]

  return (
    <section
      aria-label="Indicadores principais do recorte"
      className="panel-clean grid grid-cols-1 divide-y divide-border-line md:grid-cols-5 md:divide-x md:divide-y-0"
    >
      {itens.map((item) => (
        <div key={item.id} className="flex flex-col justify-center px-4 py-3">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            {item.rotulo}
          </span>
          <span
            key={`${item.id}-${item.valor}`}
            className={`tabular-nums-data kpi-value-transition mt-0.5 text-2xl font-semibold tracking-tight ${
              item.destaqueTeal ? 'text-teal-primary' : 'text-ink-primary'
            }`}
          >
            {item.valor}
          </span>
          <span className="mt-0.5 truncate text-[11px] text-ink-secondary">
            {item.complemento}
          </span>
        </div>
      ))}
    </section>
  )
}
