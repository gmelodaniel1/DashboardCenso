export const PALETA_COCKPIT = {
  bgCanvas: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  inkPrimary: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#64748B',
  teal: '#0F766E',
  tealHover: '#115E59',
  tealLight: '#F0FDFA',
  tealBorder: '#99F6E4',
  petrol: '#1E293B',
  inactiveBar: '#CBD5E1',
} as const

export const ESCALA_COROPLETICA_TEAL = [
  '#F0FDFA',
  '#CCFBF1',
  '#99F6E4',
  '#5EEAD4',
  '#2DD4BF',
  '#0D9488',
  '#0F766E',
] as const

export function corCoropleticaUf(total: number, maxTotal: number): string {
  if (total <= 0 || maxTotal <= 0) return '#F1F5F9'
  if (maxTotal === 1) return '#0F766E'
  const razao = Math.min(1, Math.max(0, (total - 1) / (maxTotal - 1)))
  // Escala contínua em 7 degraus de #F0FDFA (mínimo > 0) até #0F766E (máximo)
  const indice = Math.min(
    ESCALA_COROPLETICA_TEAL.length - 1,
    Math.round(razao * (ESCALA_COROPLETICA_TEAL.length - 1)),
  )
  return ESCALA_COROPLETICA_TEAL[indice]
}

export const NOMES_UFS: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
}

export const ORDEM_REGIOES = ['Sudeste', 'Nordeste', 'Sul', 'Centro-Oeste', 'Norte'] as const
