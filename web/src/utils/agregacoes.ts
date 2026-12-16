import { NOMES_UFS, ORDEM_REGIOES } from '../constants/paleta'
import type { KpisResumo, MetricaUf, RegistroAnonimizado } from '../types/censo'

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
    }
  }

  const ufs = new Set<string>()
  const regioes = new Set<string>()
  const listaEquipamentos: number[] = []
  const listaAplicadores: number[] = []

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
  }
}

export function calcularMetricasPorUf(
  registros: RegistroAnonimizado[],
): Record<string, MetricaUf> {
  const totalGeral = registros.length
  const resultado: Record<string, MetricaUf> = {}

  for (const [sigla, nome] of Object.entries(NOMES_UFS)) {
    resultado[sigla] = {
      uf: sigla,
      nome,
      regiao: '',
      totalServicos: 0,
      percentual: 0,
      totalEquipamentos: 0,
      totalAplicadores: 0,
      membrosNapen: 0,
    }
  }

  for (const reg of registros) {
    const uf = reg.uf
    if (!uf || !resultado[uf]) continue
    const alvo = resultado[uf]
    alvo.regiao = reg.regiao
    alvo.totalServicos += 1
    alvo.totalEquipamentos += Math.max(0, Number(reg.qtd_equipamentos) || 0)
    alvo.totalAplicadores += Math.max(0, Number(reg.qtd_aplicadores) || 0)
    if (reg.membro_napen === 'Sim') alvo.membrosNapen += 1
  }

  if (totalGeral > 0) {
    for (const item of Object.values(resultado)) {
      item.percentual = Math.round((item.totalServicos / totalGeral) * 100)
    }
  }

  return resultado
}

export interface ItemCobertura {
  chave: string
  rotulo: string
  subtitulo?: string
  total: number
  percentual: number
  equipamentos: number
  aplicadores: number
  membrosNapen: number
}

export function agruparPorRegiao(registros: RegistroAnonimizado[]): ItemCobertura[] {
  const totalGeral = registros.length
  const mapa = new Map<
    string,
    { total: number; membros: number; equipamentos: number; aplicadores: number }
  >()

  for (const reg of ORDEM_REGIOES) {
    mapa.set(reg, { total: 0, membros: 0, equipamentos: 0, aplicadores: 0 })
  }

  for (const item of registros) {
    const regiao = item.regiao || 'Não informada'
    const atual = mapa.get(regiao) ?? { total: 0, membros: 0, equipamentos: 0, aplicadores: 0 }
    atual.total += 1
    atual.equipamentos += Math.max(0, Number(item.qtd_equipamentos) || 0)
    atual.aplicadores += Math.max(0, Number(item.qtd_aplicadores) || 0)
    if (item.membro_napen === 'Sim') atual.membros += 1
    mapa.set(regiao, atual)
  }

  return Array.from(mapa.entries())
    .map(([regiao, dados]) => ({
      chave: regiao,
      rotulo: regiao,
      total: dados.total,
      percentual: totalGeral > 0 ? Math.round((dados.total / totalGeral) * 100) : 0,
      equipamentos: dados.equipamentos,
      aplicadores: dados.aplicadores,
      membrosNapen: dados.membros,
    }))
    .sort((a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
}

export function agruparPorUf(registros: RegistroAnonimizado[]): ItemCobertura[] {
  const metricas = calcularMetricasPorUf(registros)
  return Object.values(metricas)
    .filter((m) => m.totalServicos > 0)
    .map((m) => ({
      chave: m.uf,
      rotulo: m.uf,
      subtitulo: m.nome,
      total: m.totalServicos,
      percentual: m.percentual,
      equipamentos: m.totalEquipamentos,
      aplicadores: m.totalAplicadores,
      membrosNapen: m.membrosNapen,
    }))
    .sort((a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
}

export interface ItemFrequencia {
  nome: string
  total: number
  percentual: number
}

function finalizarFrequencias(mapa: Map<string, number>, totalBase: number): ItemFrequencia[] {
  return Array.from(mapa.entries())
    .map(([nome, total]) => ({
      nome,
      total,
      percentual: Math.round((total / totalBase) * 100),
    }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'))
}

export function contarFrequenciaArray(
  registros: RegistroAnonimizado[],
  extrator: (r: RegistroAnonimizado) => string[],
): ItemFrequencia[] {
  const totalBase = registros.length
  if (totalBase === 0) return []

  const mapa = new Map<string, number>()
  for (const reg of registros) {
    const unicos = new Set(extrator(reg).filter(Boolean))
    for (const valor of unicos) {
      mapa.set(valor, (mapa.get(valor) ?? 0) + 1)
    }
  }
  return finalizarFrequencias(mapa, totalBase)
}

export function contarFrequenciaCampo(
  registros: RegistroAnonimizado[],
  extrator: (r: RegistroAnonimizado) => string,
): ItemFrequencia[] {
  const totalBase = registros.length
  if (totalBase === 0) return []

  const mapa = new Map<string, number>()
  for (const reg of registros) {
    const valor = extrator(reg)?.trim()
    if (!valor) continue
    mapa.set(valor, (mapa.get(valor) ?? 0) + 1)
  }
  return finalizarFrequencias(mapa, totalBase)
}

export interface ItemSerieHistorica {
  ano: number
  novosServicos: number
  acumuladoServicos: number
  novasAdesoesNapen: number
  acumuladoNapen: number
}

export function construirSerieHistorica(registros: RegistroAnonimizado[]): ItemSerieHistorica[] {
  const inicioPorAno = new Map<number, number>()
  const adesaoPorAno = new Map<number, number>()
  const anosEncontrados: number[] = []

  for (const reg of registros) {
    if (typeof reg.ano_inicio === 'number' && reg.ano_inicio >= 1990 && reg.ano_inicio <= 2030) {
      inicioPorAno.set(reg.ano_inicio, (inicioPorAno.get(reg.ano_inicio) ?? 0) + 1)
      anosEncontrados.push(reg.ano_inicio)
    }
    if (
      reg.membro_napen === 'Sim' &&
      typeof reg.ano_adesao_napen === 'number' &&
      reg.ano_adesao_napen >= 2015 &&
      reg.ano_adesao_napen <= 2030
    ) {
      adesaoPorAno.set(reg.ano_adesao_napen, (adesaoPorAno.get(reg.ano_adesao_napen) ?? 0) + 1)
      anosEncontrados.push(reg.ano_adesao_napen)
    }
  }

  if (anosEncontrados.length === 0) return []

  const minAno = Math.min(...anosEncontrados)
  const maxAno = Math.max(...anosEncontrados)

  const serie: ItemSerieHistorica[] = []
  let acumServicos = 0
  let acumNapen = 0

  for (let ano = minAno; ano <= maxAno; ano += 1) {
    const novosServicos = inicioPorAno.get(ano) ?? 0
    const novasAdesoesNapen = adesaoPorAno.get(ano) ?? 0
    acumServicos += novosServicos
    acumNapen += novasAdesoesNapen
    serie.push({
      ano,
      novosServicos,
      acumuladoServicos: acumServicos,
      novasAdesoesNapen,
      acumuladoNapen: acumNapen,
    })
  }

  return serie
}
