import { useEffect, useMemo } from 'react'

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

/**
 * Quando em modo `?embed=true` dentro de um iframe (como no Wix da Rede NAPeN),
 * observa alterações de altura do documento e notifica a janela pai via `postMessage`
 * para evitar barra de rolagem dupla.
 */
export function useEmbedAutoHeight(embedMode: boolean): void {
  useEffect(() => {
    if (!embedMode || typeof window === 'undefined') return
    if (window.self === window.top) return

    let rafId = 0
    let ultimaAltura = 0

    const enviarAltura = () => {
      const altura = Math.ceil(document.documentElement.scrollHeight)
      if (altura === ultimaAltura || altura <= 0) return
      ultimaAltura = altura
      window.parent.postMessage(
        {
          type: 'napen-censo-resize',
          height: altura,
        },
        '*',
      )
    }

    const agendar = () => {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(enviarAltura)
    }

    enviarAltura()
    const observer = new ResizeObserver(agendar)
    observer.observe(document.body)
    window.addEventListener('resize', agendar)

    return () => {
      window.cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', agendar)
    }
  }, [embedMode])
}
