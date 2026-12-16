import type { FeatureCollection, Geometry } from 'geojson'

export type SimNao = 'Sim' | 'Não' | 'Não informado'
export type FiltroSimNao = '' | 'Sim' | 'Não'

export interface PropriedadesUfGeoJson {
  codarea: string
  sigla: string
  nome: string
  regiao: string
}

export type MalhaEstadosGeoJson = FeatureCollection<Geometry, PropriedadesUfGeoJson>

export interface MetadataCenso {
  atualizado_em: string
  atualizado_em_legivel: string
  usando_mock: boolean
  total_servicos_validos: number
  total_servicos_mapa: number
  ufs_alcancadas: number
  regioes_alcancadas: number
}

export interface RegistroAnonimizado {
  id_anonimo: string
  regiao: string
  uf: string
  municipio: string
  organizacao: string
  respondeu_anterior: SimNao
  membro_napen: SimNao
  ano_adesao_napen: number | null
  ligado_ies: SimNao
  atividades: string[]
  gestao: string
  situacao: string
  ano_inicio: number | null
  proporcao_atendimentos: string
  faixas_etarias: string[]
  formas_acesso: string[]
  tecnicas: string[]
  qtd_aplicadores: number
  qtd_equipamentos: number
  profissoes: string[]
  condicoes: string[]
}

export interface DadosAgregados {
  metadata: MetadataCenso
  registros_anonimizados: RegistroAnonimizado[]
}

export interface ServicoMapa {
  id_mapa: string
  nome_servico: string
  sigla: string | null
  organizacao: string
  membro_napen: SimNao
  ligado_ies: SimNao
  nome_ies: string | null
  regiao: string
  uf: string
  municipio: string
  endereco: string | null
  cep: string | null
  lat: number
  lng: number
  atividades: string[]
  gestao: string
  situacao: string
  faixas_etarias: string[]
  formas_acesso: string[]
  tecnicas: string[]
  profissoes: string[]
  condicoes: string[]
  site: string | null
  instagram: string | null
  telefone: string | null
  email_publico: string | null
}

export interface KpisResumo {
  totalServicos: number
  ufsAlcancadas: number
  regioesAlcancadas: number
  totalEquipamentos: number
  medianaEquipamentos: number
  totalAplicadores: number
  medianaAplicadores: number
  totalMembrosNapen: number
  percentualNapen: number
  totalLigadosIes: number
  percentualIes: number
}

export interface MetricaUf {
  uf: string
  nome: string
  regiao: string
  totalServicos: number
  percentual: number
  totalEquipamentos: number
  totalAplicadores: number
  membrosNapen: number
}

export interface FiltrosGlobais {
  busca: string
  regiao: string
  uf: string
  tecnica: string
  condicao: string
  profissao: string
  gestao: string
  formaAcesso: string
  membroNapen: FiltroSimNao
  situacao: string
  faixaEtaria: string
  atividade: string
  ligadoIes: FiltroSimNao
}
