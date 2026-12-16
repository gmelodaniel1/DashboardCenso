import { useMemo } from 'react'

/**
 * Detecta se o painel está sendo exibido em modo incorporado (ex.: iframe no Wix)
 * via parâmetro de URL `?embed=true` ou `?embed=1`.
 */
export function useEmbedMode(): boolean {
  return useMemo(() => {
    if (typeof window === 'undefined') return false
    const params = new URLSearchParams(window.location.search)
    const embed = params.get('embed')?.toLowerCase()
    return embed === 'true' || embed === '1'
  }, [])
}
