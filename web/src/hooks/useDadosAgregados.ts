import { useCallback, useEffect, useState } from 'react'
import type { DadosAgregados } from '../types/censo'

interface EstadoDadosAgregados {
  dados: DadosAgregados | null
  carregando: boolean
  erro: string | null
  recarregar: () => void
}

export function useDadosAgregados(): EstadoDadosAgregados {
  const [dados, setDados] = useState<DadosAgregados | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)

  const recarregar = useCallback(() => {
    setTentativa((n) => n + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setCarregando(true)
    setErro(null)

    const url = `${import.meta.env.BASE_URL}data/dados_agregados.json`
    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Falha ao carregar base consolidada (HTTP ${res.status}).`)
        }
        return res.json() as Promise<DadosAgregados>
      })
      .then((json) => {
        setDados(json)
        setCarregando(false)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os dados consolidados do III Censo.'
        setErro(msg)
        setCarregando(false)
      })

    return () => controller.abort()
  }, [tentativa])

  return { dados, carregando, erro, recarregar }
}
