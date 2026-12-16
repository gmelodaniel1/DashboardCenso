import { useCallback, useEffect, useState } from 'react'
import type { FiltrosGlobais } from '../types/censo'
import {
  FILTROS_INICIAIS,
  lerFiltrosDaUrl,
  sincronizarFiltrosNaUrl,
} from '../utils/filtros'

export function useFiltrosUrl() {
  const [filtros, setFiltros] = useState<FiltrosGlobais>(() => lerFiltrosDaUrl())
  const [linkCopiado, setLinkCopiado] = useState(false)

  useEffect(() => {
    sincronizarFiltrosNaUrl(filtros)
  }, [filtros])

  useEffect(() => {
    const onPopState = () => {
      setFiltros(lerFiltrosDaUrl())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const atualizarFiltro = useCallback(
    <K extends keyof FiltrosGlobais>(campo: K, valor: FiltrosGlobais[K]) => {
      setFiltros((prev) => {
        const proximo = { ...prev, [campo]: valor }
        // Se mudou a região, limpa a UF caso não pertença mais ou para evitar conflito silencioso
        if (campo === 'regiao' && valor !== prev.regiao) {
          proximo.uf = ''
        }
        return proximo
      })
    },
    [],
  )

  const alternarFiltro = useCallback((campo: keyof FiltrosGlobais, valor: string) => {
    setFiltros((prev) => {
      const novoValor = prev[campo] === valor ? '' : valor
      const proximo = { ...prev, [campo]: novoValor }
      if (campo === 'regiao') {
        proximo.uf = ''
      }
      return proximo
    })
  }, [])

  const limparFiltros = useCallback(() => {
    setFiltros({ ...FILTROS_INICIAIS })
  }, [])

  const copiarLink = useCallback(async () => {
    if (typeof window === 'undefined') return
    try {
      await navigator.clipboard.writeText(window.location.href)
      setLinkCopiado(true)
      window.setTimeout(() => setLinkCopiado(false), 2200)
    } catch {
      setLinkCopiado(false)
    }
  }, [])

  return {
    filtros,
    atualizarFiltro,
    alternarFiltro,
    limparFiltros,
    copiarLink,
    linkCopiado,
  }
}
