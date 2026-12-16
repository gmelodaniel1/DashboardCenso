import { useCallback, useEffect, useState } from 'react'
import type { DadosAgregados, MalhaEstadosGeoJson, ServicoMapa } from '../types/censo'

interface EstadoCensoData {
  dadosAgregados: DadosAgregados | null
  servicosMapa: ServicoMapa[]
  malhaEstados: MalhaEstadosGeoJson | null
  carregando: boolean
  erro: string | null
  recarregar: () => void
}

export function useCensoData(): EstadoCensoData {
  const [dadosAgregados, setDadosAgregados] = useState<DadosAgregados | null>(null)
  const [servicosMapa, setServicosMapa] = useState<ServicoMapa[]>([])
  const [malhaEstados, setMalhaEstados] = useState<MalhaEstadosGeoJson | null>(null)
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

    const base = import.meta.env.BASE_URL
    Promise.all([
      fetch(`${base}data/dados_agregados.json`, { signal: controller.signal }).then((res) => {
        if (!res.ok) {
          throw new Error(`Falha ao carregar base agregada (HTTP ${res.status}).`)
        }
        return res.json() as Promise<DadosAgregados>
      }),
      fetch(`${base}data/servicos_mapa.json`, { signal: controller.signal }).then((res) => {
        if (!res.ok) {
          throw new Error(`Falha ao carregar serviços do mapa (HTTP ${res.status}).`)
        }
        return res.json() as Promise<ServicoMapa[]>
      }),
      fetch(`${base}data/brasil_estados.geojson`, { signal: controller.signal }).then((res) => {
        if (!res.ok) {
          throw new Error(`Falha ao carregar malha vetorial do IBGE (HTTP ${res.status}).`)
        }
        return res.json() as Promise<MalhaEstadosGeoJson>
      }),
    ])
      .then(([agregados, mapa, geojson]) => {
        setDadosAgregados(agregados)
        setServicosMapa(mapa)
        setMalhaEstados(geojson)
        setCarregando(false)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os dados públicos do III Censo.'
        setErro(msg)
        setCarregando(false)
      })

    return () => controller.abort()
  }, [tentativa])

  return { dadosAgregados, servicosMapa, malhaEstados, carregando, erro, recarregar }
}
