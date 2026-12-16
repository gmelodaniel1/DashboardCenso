import type { KpisResumo, RegistroAnonimizado } from '../types/censo'

export function calcularMediana(valores: number[]): number {
  if (valores.length === 0) return 0
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  if (ordenados.length % 2 === 1) {
    return ordenados[meio]
  }
  return Number(((ordenados[meio - 1] + ordenados[meio]) / 2).toFixed(1))
}

export function formatarNumero(valor: number): string {
  return new Intl.NumberFormat('pt-BR').format(valor)
}

export function calcularKpis(registros: RegistroAnonimizado[]): KpisResumo {
  const totalServicos = registros.length
  if (totalServicos === 0) {
    return {
      totalServicos: 0,
      ufsAlcancadas: 0,
      regioesAlcancadas: 0,
      totalEquipamentos: 0,
      medianaEquipamentos: 0,
      totalAplicadores: 0,
      medianaAplicadores: 0,
      totalMembrosNapen: 0,
      percentualNapen: 0,
      totalLigadosIes: 0,
      percentualIes: 0,
      tecnicaPredominante: null,
      percentualTecnicaPredominante: 0,
    }
  }

  const ufs = new Set<string>()
  const regioes = new Set<string>()
  const listaEquipamentos: number[] = []
  const listaAplicadores: number[] = []
  const contagemTecnicas = new Map<string, number>()

  let totalEquipamentos = 0
  let totalAplicadores = 0
  let totalMembrosNapen = 0
  let totalLigadosIes = 0

  for (const reg of registros) {
    if (reg.uf && reg.uf !== 'NI') ufs.add(reg.uf)
    if (reg.regiao && reg.regiao !== 'Não informada') regioes.add(reg.regiao)

    const equip = Math.max(0, Number(reg.qtd_equipamentos) || 0)
    const aplic = Math.max(0, Number(reg.qtd_aplicadores) || 0)
    totalEquipamentos += equip
    totalAplicadores += aplic
    listaEquipamentos.push(equip)
    listaAplicadores.push(aplic)

    if (reg.membro_napen === 'Sim') totalMembrosNapen += 1
    if (reg.ligado_ies === 'Sim') totalLigadosIes += 1

    for (const tecnica of reg.tecnicas) {
      if (tecnica && tecnica !== 'Outra') {
        contagemTecnicas.set(tecnica, (contagemTecnicas.get(tecnica) ?? 0) + 1)
      }
    }
  }

  let tecnicaPredominante: string | null = null
  let maiorFreq = 0
  for (const [tecnica, freq] of contagemTecnicas.entries()) {
    if (freq > maiorFreq) {
      maiorFreq = freq
      tecnicaPredominante = tecnica
    }
  }

  return {
    totalServicos,
    ufsAlcancadas: ufs.size,
    regioesAlcancadas: regioes.size,
    totalEquipamentos,
    medianaEquipamentos: calcularMediana(listaEquipamentos),
    totalAplicadores,
    medianaAplicadores: calcularMediana(listaAplicadores),
    totalMembrosNapen,
    percentualNapen: Math.round((totalMembrosNapen / totalServicos) * 100),
    totalLigadosIes,
    percentualIes: Math.round((totalLigadosIes / totalServicos) * 100),
    tecnicaPredominante,
    percentualTecnicaPredominante:
      maiorFreq > 0 ? Math.round((maiorFreq / totalServicos) * 100) : 0,
  }
}

export function gerarFraseSintese(kpis: KpisResumo, totalMapa?: number | null): string {
  if (kpis.totalServicos === 0) {
    return 'Nenhum serviço encontrado para os critérios selecionados.'
  }

  const partes: string[] = [
    `${formatarNumero(kpis.totalServicos)} serviços mapeados em ${kpis.ufsAlcancadas} estados (${kpis.regioesAlcancadas} de 5 regiões)`,
  ]

  if (kpis.tecnicaPredominante) {
    partes.push(
      `${kpis.percentualTecnicaPredominante}% utilizam ${kpis.tecnicaPredominante}`,
    )
  }

  partes.push(`${kpis.percentualIes}% vinculados a instituições de ensino ou pesquisa`)

  if (typeof totalMapa === 'number') {
    partes.push(`${formatarNumero(totalMapa)} com autorização para o mapa público`)
  }

  return `${partes.join(' · ')}.`
}
