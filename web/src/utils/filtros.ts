import { ORDEM_REGIOES } from '../constants/paleta'
import type {
  FiltrosGlobais,
  FiltroSimNao,
  RegistroAnonimizado,
  ServicoMapa,
} from '../types/censo'

export const FILTROS_INICIAIS: FiltrosGlobais = {
  busca: '',
  regiao: '',
  uf: '',
  tecnica: '',
  condicao: '',
  gestao: '',
  situacao: '',
  membroNapen: '',
  formaAcesso: '',
  faixaEtaria: '',
  atividade: '',
  ligadoIes: '',
  profissao: '',
}

const CHAVES_URL: Record<keyof FiltrosGlobais, string> = {
  busca: 'q',
  regiao: 'regiao',
  uf: 'uf',
  tecnica: 'tecnica',
  condicao: 'condicao',
  gestao: 'gestao',
  situacao: 'situacao',
  membroNapen: 'napen',
  formaAcesso: 'acesso',
  faixaEtaria: 'faixa',
  atividade: 'atividade',
  ligadoIes: 'ies',
  profissao: 'profissao',
}

export const ROTULOS_FILTROS: Record<keyof FiltrosGlobais, string> = {
  busca: 'Busca',
  regiao: 'Região',
  uf: 'UF',
  tecnica: 'Técnica',
  condicao: 'Condição',
  gestao: 'Gestão',
  situacao: 'Situação',
  membroNapen: 'Rede NAPeN',
  formaAcesso: 'Acesso',
  faixaEtaria: 'Faixa etária',
  atividade: 'Atividade',
  ligadoIes: 'Vínculo IES',
  profissao: 'Profissão',
}

export function normalizarTextoBusca(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

interface CamposFiltraveisComuns {
  municipio: string
  regiao: string
  uf: string
  gestao: string
  organizacao: string
  situacao: string
  membro_napen: string
  ligado_ies: string
  tecnicas: string[]
  condicoes: string[]
  formas_acesso: string[]
  faixas_etarias: string[]
  atividades: string[]
  profissoes: string[]
}

function correspondeFiltrosComuns(item: CamposFiltraveisComuns, filtros: FiltrosGlobais): boolean {
  if (filtros.regiao && item.regiao !== filtros.regiao) return false
  if (filtros.uf && item.uf !== filtros.uf) return false
  if (filtros.gestao && item.gestao !== filtros.gestao) return false
  if (filtros.situacao && item.situacao !== filtros.situacao) return false
  if (filtros.membroNapen && item.membro_napen !== filtros.membroNapen) return false
  if (filtros.ligadoIes && item.ligado_ies !== filtros.ligadoIes) return false
  if (filtros.tecnica && !item.tecnicas.includes(filtros.tecnica)) return false
  if (filtros.condicao && !item.condicoes.includes(filtros.condicao)) return false
  if (filtros.formaAcesso && !item.formas_acesso.includes(filtros.formaAcesso)) return false
  if (filtros.faixaEtaria && !item.faixas_etarias.includes(filtros.faixaEtaria)) return false
  if (filtros.atividade && !item.atividades.includes(filtros.atividade)) return false
  if (filtros.profissao && !item.profissoes.includes(filtros.profissao)) return false
  return true
}

function montarTextoPesquisavel(item: CamposFiltraveisComuns, extras: (string | null)[] = []): string {
  return normalizarTextoBusca(
    [
      ...extras.filter(Boolean),
      item.municipio,
      item.uf,
      item.regiao,
      item.gestao,
      item.organizacao,
      item.situacao,
      ...item.tecnicas,
      ...item.condicoes,
      ...item.formas_acesso,
      ...item.profissoes,
      ...item.atividades,
    ].join(' '),
  )
}

export function filtrarRegistrosAgregados(
  registros: RegistroAnonimizado[],
  filtros: FiltrosGlobais,
): RegistroAnonimizado[] {
  const termo = normalizarTextoBusca(filtros.busca)
  return registros.filter((reg) => {
    if (!correspondeFiltrosComuns(reg, filtros)) return false
    if (!termo) return true
    return montarTextoPesquisavel(reg).includes(termo)
  })
}

export function filtrarServicosMapa(
  servicos: ServicoMapa[],
  filtros: FiltrosGlobais,
): ServicoMapa[] {
  const termo = normalizarTextoBusca(filtros.busca)
  return servicos.filter((srv) => {
    if (!correspondeFiltrosComuns(srv, filtros)) return false
    if (!termo) return true
    return montarTextoPesquisavel(srv, [srv.nome_servico, srv.sigla, srv.nome_ies]).includes(termo)
  })
}

/**
 * Avalia simultaneamente agregados e mapa respeitando a anonimização LGPD:
 * quando a busca textual encontra serviços pelo nome/sigla/IES no mapa mas não há
 * correspondência textual na base anonimizada, preserva os indicadores categóricos
 * e sinaliza `buscaSomenteMapa = true` em vez de zerar os KPIs e gráficos.
 */
export function aplicarFiltrosComLGPD(
  registros: RegistroAnonimizado[],
  servicosMapa: ServicoMapa[],
  filtros: FiltrosGlobais,
): {
  registrosFiltrados: RegistroAnonimizado[]
  servicosMapaFiltrados: ServicoMapa[]
  buscaSomenteMapa: boolean
} {
  const servicosMapaFiltrados = filtrarServicosMapa(servicosMapa, filtros)
  const agregadosComBusca = filtrarRegistrosAgregados(registros, filtros)

  if (filtros.busca.trim() && agregadosComBusca.length === 0 && servicosMapaFiltrados.length > 0) {
    const agregadosCategoricos = filtrarRegistrosAgregados(registros, { ...filtros, busca: '' })
    return {
      registrosFiltrados: agregadosCategoricos,
      servicosMapaFiltrados,
      buscaSomenteMapa: true,
    }
  }

  return {
    registrosFiltrados: agregadosComBusca,
    servicosMapaFiltrados,
    buscaSomenteMapa: false,
  }
}

export interface OpcoesFiltros {
  regioes: string[]
  ufs: string[]
  tecnicas: string[]
  condicoes: string[]
  gestoes: string[]
  situacoes: string[]
  formasAcesso: string[]
  faixasEtarias: string[]
  atividades: string[]
  profissoes: string[]
}

export function extrairOpcoesFiltros(
  registros: RegistroAnonimizado[],
  regiaoSelecionada: string,
): OpcoesFiltros {
  const regioes = new Set<string>()
  const ufs = new Set<string>()
  const tecnicas = new Set<string>()
  const condicoes = new Set<string>()
  const gestoes = new Set<string>()
  const situacoes = new Set<string>()
  const formasAcesso = new Set<string>()
  const faixasEtarias = new Set<string>()
  const atividades = new Set<string>()
  const profissoes = new Set<string>()

  for (const r of registros) {
    if (r.regiao && r.regiao !== 'Não informada') regioes.add(r.regiao)
    if (r.uf && r.uf !== 'NI' && (!regiaoSelecionada || r.regiao === regiaoSelecionada)) {
      ufs.add(r.uf)
    }
    if (r.gestao && r.gestao !== 'Não informada') gestoes.add(r.gestao)
    if (r.situacao && r.situacao !== 'Não informada') situacoes.add(r.situacao)
    r.tecnicas.forEach((v) => v && tecnicas.add(v))
    r.condicoes.forEach((v) => v && condicoes.add(v))
    r.formas_acesso.forEach((v) => v && formasAcesso.add(v))
    r.faixas_etarias.forEach((v) => v && faixasEtarias.add(v))
    r.atividades.forEach((v) => v && atividades.add(v))
    r.profissoes.forEach((v) => v && profissoes.add(v))
  }

  const ordenar = (s: Set<string>) => Array.from(s).sort((a, b) => a.localeCompare(b, 'pt-BR'))

  return {
    regioes: ORDEM_REGIOES.filter((r) => regioes.has(r)),
    ufs: ordenar(ufs),
    tecnicas: ordenar(tecnicas),
    condicoes: ordenar(condicoes),
    gestoes: ordenar(gestoes),
    situacoes: ordenar(situacoes),
    formasAcesso: ordenar(formasAcesso),
    faixasEtarias: ordenar(faixasEtarias),
    atividades: ordenar(atividades),
    profissoes: ordenar(profissoes),
  }
}

export interface PilulaFiltro {
  chave: keyof FiltrosGlobais
  rotulo: string
  valor: string
}

export function listarPilulasAtivas(filtros: FiltrosGlobais): PilulaFiltro[] {
  const chaves = Object.keys(FILTROS_INICIAIS) as (keyof FiltrosGlobais)[]
  return chaves
    .filter((k) => Boolean(filtros[k].trim()))
    .map((k) => ({
      chave: k,
      rotulo: ROTULOS_FILTROS[k],
      valor: filtros[k].trim(),
    }))
}

export function contarFiltrosSecundarios(filtros: FiltrosGlobais): number {
  const secundarios: (keyof FiltrosGlobais)[] = [
    'situacao',
    'formaAcesso',
    'faixaEtaria',
    'atividade',
    'ligadoIes',
    'profissao',
  ]
  return secundarios.filter((k) => Boolean(filtros[k])).length
}

function normalizarFiltroSimNao(val: string | null): FiltroSimNao {
  if (val === 'Sim' || val === 'Não') return val
  return ''
}

export function lerFiltrosDaUrl(): FiltrosGlobais {
  if (typeof window === 'undefined') return { ...FILTROS_INICIAIS }
  const params = new URLSearchParams(window.location.search)
  const resultado: FiltrosGlobais = { ...FILTROS_INICIAIS }

  for (const [campo, paramName] of Object.entries(CHAVES_URL) as [
    keyof FiltrosGlobais,
    string,
  ][]) {
    const val = params.get(paramName)
    if (!val) continue
    if (campo === 'membroNapen' || campo === 'ligadoIes') {
      resultado[campo] = normalizarFiltroSimNao(val)
    } else {
      resultado[campo] = val
    }
  }

  return resultado
}

export function sincronizarFiltrosNaUrl(filtros: FiltrosGlobais): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)

  for (const [campo, paramName] of Object.entries(CHAVES_URL) as [
    keyof FiltrosGlobais,
    string,
  ][]) {
    const val = filtros[campo].trim()
    if (val) {
      url.searchParams.set(paramName, val)
    } else {
      url.searchParams.delete(paramName)
    }
  }

  window.history.replaceState(null, '', url.toString())
}

export interface SugestaoContextual {
  id: string
  rotulo: string
  campo: keyof FiltrosGlobais
  valor: string
}

export function gerarSugestoesContextuais(
  filtros: FiltrosGlobais,
  registrosTotais: RegistroAnonimizado[],
): SugestaoContextual[] {
  const sugestoes: SugestaoContextual[] = []

  const temSus = registrosTotais.some((r) => r.formas_acesso.includes('SUS'))
  if (temSus && filtros.formaAcesso !== 'SUS') {
    sugestoes.push({
      id: 'sus',
      rotulo: 'Acesso via SUS',
      campo: 'formaAcesso',
      valor: 'SUS',
    })
  }

  if (filtros.membroNapen !== 'Sim') {
    sugestoes.push({
      id: 'napen',
      rotulo: 'Membros Rede NAPeN',
      campo: 'membroNapen',
      valor: 'Sim',
    })
  }

  if (filtros.ligadoIes !== 'Sim') {
    sugestoes.push({
      id: 'ies',
      rotulo: 'Ligados a IES / Pesquisa',
      campo: 'ligadoIes',
      valor: 'Sim',
    })
  }

  const temEmt = registrosTotais.some((r) => r.tecnicas.includes('EMT / rTMS'))
  if (temEmt && filtros.tecnica !== 'EMT / rTMS' && sugestoes.length < 3) {
    sugestoes.push({
      id: 'emt',
      rotulo: 'Serviços com EMT / rTMS',
      campo: 'tecnica',
      valor: 'EMT / rTMS',
    })
  }

  return sugestoes.slice(0, 3)
}
