import { NOMES_UFS, ORDEM_REGIOES } from '../constants/paleta'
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
  profissao: '',
  gestao: '',
  formaAcesso: '',
  membroNapen: '',
  situacao: '',
  faixaEtaria: '',
  atividade: '',
  ligadoIes: '',
}

const CHAVES_URL: Record<keyof FiltrosGlobais, string> = {
  busca: 'q',
  regiao: 'regiao',
  uf: 'uf',
  tecnica: 'tecnica',
  condicao: 'condicao',
  profissao: 'profissao',
  gestao: 'gestao',
  formaAcesso: 'acesso',
  membroNapen: 'napen',
  situacao: 'situacao',
  faixaEtaria: 'faixa',
  atividade: 'atividade',
  ligadoIes: 'ies',
}

export const ROTULOS_FILTROS: Record<keyof FiltrosGlobais, string> = {
  busca: 'Busca',
  regiao: 'Região',
  uf: 'UF',
  tecnica: 'Técnica',
  condicao: 'Condição',
  profissao: 'Profissão',
  gestao: 'Gestão',
  formaAcesso: 'Acesso',
  membroNapen: 'Rede NAPeN',
  situacao: 'Situação',
  faixaEtaria: 'Faixa etária',
  atividade: 'Atividade',
  ligadoIes: 'Vínculo IES',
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
      NOMES_UFS[item.uf] ?? '',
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

export interface OpcaoFaceta {
  valor: string
  rotulo: string
  contagem: number
}

export interface FacetasSidebar {
  regiao: OpcaoFaceta[]
  uf: OpcaoFaceta[]
  tecnica: OpcaoFaceta[]
  condicao: OpcaoFaceta[]
  profissao: OpcaoFaceta[]
  gestao: OpcaoFaceta[]
  formaAcesso: OpcaoFaceta[]
  membroNapen: OpcaoFaceta[]
  situacao: OpcaoFaceta[]
}

/**
 * Calcula facetas dinâmicas estilo IdeiaSUS Fiocruz:
 * Para cada dimensão, aplica todos os DEMAIS filtros ativos (exceto a própria dimensão)
 * para que o usuário veja em tempo real quantos serviços restam em cada opção (ex.: `ETCC / tDCS (17)`).
 */
export function calcularFacetasSidebar(
  todosRegistros: RegistroAnonimizado[],
  servicosMapa: ServicoMapa[],
  filtrosAtuais: FiltrosGlobais,
): FacetasSidebar {
  // Se a busca atual foi só por nome de serviço no mapa, ignora o termo textual ao contar facetas agregadas
  const { buscaSomenteMapa } = aplicarFiltrosComLGPD(todosRegistros, servicosMapa, filtrosAtuais)
  const baseFiltros = buscaSomenteMapa ? { ...filtrosAtuais, busca: '' } : filtrosAtuais

  const contarSimples = (
    campo: keyof FiltrosGlobais,
    universo: string[],
    extrator: (r: RegistroAnonimizado) => string,
    formatarRotulo?: (v: string) => string,
    manterOrdemUniverso = false,
  ): OpcaoFaceta[] => {
    const recorte = filtrarRegistrosAgregados(todosRegistros, {
      ...baseFiltros,
      [campo]: '',
      ...(campo === 'regiao' ? { uf: '' } : {}),
    })
    const contagens = new Map<string, number>()
    for (const u of universo) contagens.set(u, 0)
    for (const r of recorte) {
      const val = extrator(r)
      if (val && contagens.has(val)) {
        contagens.set(val, (contagens.get(val) ?? 0) + 1)
      }
    }

    const itens = Array.from(contagens.entries()).map(([valor, contagem]) => ({
      valor,
      rotulo: formatarRotulo ? formatarRotulo(valor) : valor,
      contagem,
    }))

    if (manterOrdemUniverso) return itens

    const valorSelecionado = filtrosAtuais[campo]
    return itens.sort((a, b) => {
      if (a.valor === valorSelecionado) return -1
      if (b.valor === valorSelecionado) return 1
      return b.contagem - a.contagem || a.rotulo.localeCompare(b.rotulo, 'pt-BR')
    })
  }

  const contarMultivalorado = (
    campo: keyof FiltrosGlobais,
    universo: string[],
    extrator: (r: RegistroAnonimizado) => string[],
  ): OpcaoFaceta[] => {
    const recorte = filtrarRegistrosAgregados(todosRegistros, {
      ...baseFiltros,
      [campo]: '',
    })
    const contagens = new Map<string, number>()
    for (const u of universo) contagens.set(u, 0)
    for (const r of recorte) {
      for (const val of new Set(extrator(r))) {
        if (val && contagens.has(val)) {
          contagens.set(val, (contagens.get(val) ?? 0) + 1)
        }
      }
    }

    const valorSelecionado = filtrosAtuais[campo]
    return Array.from(contagens.entries())
      .map(([valor, contagem]) => ({ valor, rotulo: valor, contagem }))
      .sort((a, b) => {
        if (a.valor === valorSelecionado) return -1
        if (b.valor === valorSelecionado) return 1
        return b.contagem - a.contagem || a.rotulo.localeCompare(b.rotulo, 'pt-BR')
      })
  }

  // Universos existentes na base total
  const ufsSet = new Set<string>()
  const tecnicasSet = new Set<string>()
  const condicoesSet = new Set<string>()
  const profissoesSet = new Set<string>()
  const gestoesSet = new Set<string>()
  const acessosSet = new Set<string>()
  const situacoesSet = new Set<string>()

  for (const r of todosRegistros) {
    if (r.uf && r.uf !== 'NI' && (!filtrosAtuais.regiao || r.regiao === filtrosAtuais.regiao)) {
      ufsSet.add(r.uf)
    }
    if (r.gestao && r.gestao !== 'Não informada') gestoesSet.add(r.gestao)
    if (r.situacao && r.situacao !== 'Não informada') situacoesSet.add(r.situacao)
    r.tecnicas.forEach((v) => v && tecnicasSet.add(v))
    r.condicoes.forEach((v) => v && condicoesSet.add(v))
    r.profissoes.forEach((v) => v && profissoesSet.add(v))
    r.formas_acesso.forEach((v) => v && acessosSet.add(v))
  }

  return {
    regiao: contarSimples('regiao', [...ORDEM_REGIOES], (r) => r.regiao, undefined, true),
    uf: contarSimples(
      'uf',
      Array.from(ufsSet),
      (r) => r.uf,
      (sigla) => `${sigla} — ${NOMES_UFS[sigla] ?? sigla}`,
    ),
    tecnica: contarMultivalorado('tecnica', Array.from(tecnicasSet), (r) => r.tecnicas),
    condicao: contarMultivalorado('condicao', Array.from(condicoesSet), (r) => r.condicoes),
    profissao: contarMultivalorado('profissao', Array.from(profissoesSet), (r) => r.profissoes),
    gestao: contarSimples('gestao', Array.from(gestoesSet), (r) => r.gestao),
    formaAcesso: contarMultivalorado('formaAcesso', Array.from(acessosSet), (r) => r.formas_acesso),
    membroNapen: contarSimples(
      'membroNapen',
      ['Sim', 'Não'],
      (r) => r.membro_napen,
      (v) => (v === 'Sim' ? 'Membro da Rede NAPeN' : 'Não membro'),
      true,
    ),
    situacao: contarSimples('situacao', Array.from(situacoesSet), (r) => r.situacao),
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
