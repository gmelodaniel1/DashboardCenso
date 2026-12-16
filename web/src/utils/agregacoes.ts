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

export interface ItemCobertura {
  chave: string
  rotulo: string
  subtitulo?: string
  total: number
  percentual: number
  membrosNapen: number
}

const ORDEM_REGIOES = ['Sudeste', 'Nordeste', 'Sul', 'Centro-Oeste', 'Norte']

export function agruparPorRegiao(registros: RegistroAnonimizado[]): ItemCobertura[] {
  const totalGeral = registros.length
  const mapa = new Map<string, { total: number; membros: number }>()

  for (const reg of ORDEM_REGIOES) {
    mapa.set(reg, { total: 0, membros: 0 })
  }

  for (const item of registros) {
    const regiao = item.regiao || 'Não informada'
    const atual = mapa.get(regiao) ?? { total: 0, membros: 0 }
    atual.total += 1
    if (item.membro_napen === 'Sim') atual.membros += 1
    mapa.set(regiao, atual)
  }

  return Array.from(mapa.entries())
    .filter(([, dados]) => dados.total > 0 || totalGeral > 0)
    .map(([regiao, dados]) => ({
      chave: regiao,
      rotulo: regiao,
      total: dados.total,
      percentual: totalGeral > 0 ? Math.round((dados.total / totalGeral) * 100) : 0,
      membrosNapen: dados.membros,
    }))
    .sort((a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
}

export function agruparPorUf(registros: RegistroAnonimizado[]): ItemCobertura[] {
  const totalGeral = registros.length
  const mapa = new Map<string, { regiao: string; total: number; membros: number }>()

  for (const item of registros) {
    const uf = item.uf || 'NI'
    const atual = mapa.get(uf) ?? { regiao: item.regiao, total: 0, membros: 0 }
    atual.total += 1
    if (item.membro_napen === 'Sim') atual.membros += 1
    mapa.set(uf, atual)
  }

  return Array.from(mapa.entries())
    .map(([uf, dados]) => ({
      chave: uf,
      rotulo: uf,
      subtitulo: dados.regiao,
      total: dados.total,
      percentual: totalGeral > 0 ? Math.round((dados.total / totalGeral) * 100) : 0,
      membrosNapen: dados.membros,
    }))
    .sort((a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
}

export function formatarLinkInstagram(instagram: string | null): string | null {
  if (!instagram) return null
  const handle = instagram.replace(/^@+/, '').trim()
  if (!handle) return null
  return `https://instagram.com/${encodeURIComponent(handle)}`
}

export function resolverLinkTelefone(telefone: string | null): {
  href: string
  ehWhatsApp: boolean
} | null {
  if (!telefone) return null
  const digitos = telefone.replace(/\D+/g, '')
  if (digitos.length < 10) return null

  const semDdi = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos
  const comDdi = `55${semDdi}`
  // Celular brasileiro (11 dígitos com 9 após o DDD) -> link direto WhatsApp
  const ehCelular = semDdi.length === 11 && semDdi[2] === '9'
  if (ehCelular) {
    return { href: `https://wa.me/${comDdi}`, ehWhatsApp: true }
  }
  return { href: `tel:+${comDdi}`, ehWhatsApp: false }
}

export function extrairDominioLegivel(site: string | null): string | null {
  if (!site) return null
  try {
    const url = new URL(site)
    return url.hostname.replace(/^www\./, '')
  } catch {
    return site
  }
}

export interface ItemFrequencia {
  nome: string
  total: number
  percentual: number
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

  return Array.from(mapa.entries())
    .map(([nome, total]) => ({
      nome,
      total,
      percentual: Math.round((total / totalBase) * 100),
    }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'))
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

  return Array.from(mapa.entries())
    .map(([nome, total]) => ({
      nome,
      total,
      percentual: Math.round((total / totalBase) * 100),
    }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'))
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
