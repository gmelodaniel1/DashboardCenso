import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Feature, Geometry } from 'geojson'
import L, { type Layer, type PathOptions } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { GeoJSON, MapContainer, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import Supercluster, { type ClusterProperties, type PointFeature } from 'supercluster'
import { RotateCcw } from 'lucide-react'
import {
  corCoropleticaUf,
  ESCALA_COROPLETICA_TEAL,
  PALETA_COCKPIT,
} from '../constants/paleta'
import type {
  MalhaEstadosGeoJson,
  MetricaUf,
  PropriedadesUfGeoJson,
  ServicoMapa,
} from '../types/censo'
import { formatarNumero } from '../utils/agregacoes'

const CENTRO_BRASIL: [number, number] = [-14.4, -52.5]
const BOUNDS_BRASIL = L.latLngBounds(
  [-33.8, -74.0],
  [5.4, -34.5],
)
const ZOOM_INICIAL = 4

interface MapaServicosProps {
  malhaEstados: MalhaEstadosGeoJson | null
  metricasPorUf: Record<string, MetricaUf>
  servicos: ServicoMapa[]
  ufAtiva: string
  servicoSelecionadoId?: string | null
  onAlternarUf: (uf: string) => void
  onSelecionarServico: (servico: ServicoMapa) => void
}

interface PontoProps {
  cluster: false
  servico: ServicoMapa
}

type FeaturePonto = PointFeature<PontoProps>

function criarIconeCluster(contagem: number): L.DivIcon {
  const tamanho = contagem >= 20 ? 38 : contagem >= 6 ? 34 : 30
  return L.divIcon({
    className: 'napen-marker-wrapper',
    html: `<div class="napen-cluster-badge" style="width:${tamanho}px;height:${tamanho}px;">${contagem}</div>`,
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
  })
}

function criarIconeServico(membroNapen: boolean, selecionado: boolean): L.DivIcon {
  const cor = membroNapen ? PALETA_COCKPIT.teal : PALETA_COCKPIT.petrol
  const tamanho = selecionado ? 18 : 13
  const classePulso = selecionado ? 'napen-dot-selected' : ''
  return L.divIcon({
    className: 'napen-marker-wrapper',
    html: `<div class="napen-dot-pin ${classePulso}" style="
      position:relative;
      width:${tamanho}px;
      height:${tamanho}px;
      background-color:${cor};
    "></div>`,
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
  })
}

function renderTooltipUfHtml(metrica: MetricaUf | undefined, sigla: string, nome: string): string {
  const servicos = metrica?.totalServicos ?? 0
  const equip = metrica?.totalEquipamentos ?? 0
  const aplic = metrica?.totalAplicadores ?? 0
  const pct = metrica?.percentual ?? 0

  return `
    <div style="min-width:168px;">
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;border-bottom:1px solid #E2E8F0;padding-bottom:4px;margin-bottom:5px;">
        <strong style="font-size:12px;color:#0F172A;">${nome}</strong>
        <span style="font-family:'JetBrains Mono',monospace;font-size:11px;color:#0F766E;font-weight:600;">${sigla}</span>
      </div>
      <div style="font-size:11px;color:#475569;display:grid;gap:2px;">
        <div style="display:flex;justify-content:space-between;">
          <span>Serviços:</span>
          <strong style="font-family:'JetBrains Mono',monospace;color:#0F172A;">${formatarNumero(servicos)} (${pct}%)</strong>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span>Equipamentos:</span>
          <strong style="font-family:'JetBrains Mono',monospace;color:#0F172A;">${formatarNumero(equip)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span>Aplicadores:</span>
          <strong style="font-family:'JetBrains Mono',monospace;color:#0F172A;">${formatarNumero(aplic)}</strong>
        </div>
      </div>
    </div>
  `
}

interface CamadaVetorialEPinosProps {
  malhaEstados: MalhaEstadosGeoJson | null
  metricasPorUf: Record<string, MetricaUf>
  maxServicosUf: number
  servicos: ServicoMapa[]
  ufAtiva: string
  servicoSelecionadoId?: string | null
  resetSignal: number
  onAlternarUf: (uf: string) => void
  onSelecionarServico: (servico: ServicoMapa) => void
}

function CamadaVetorialEPinos({
  malhaEstados,
  metricasPorUf,
  maxServicosUf,
  servicos,
  ufAtiva,
  servicoSelecionadoId,
  resetSignal,
  onAlternarUf,
  onSelecionarServico,
}: CamadaVetorialEPinosProps) {
  const map = useMap()
  const ufAnteriorRef = useRef<string>('')

  const [zoom, setZoom] = useState<number>(() => map.getZoom())
  const [bounds, setBounds] = useState<[number, number, number, number]>(() => {
    const b = map.getBounds()
    return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]
  })

  const atualizarViewport = useCallback(() => {
    const b = map.getBounds()
    setZoom(map.getZoom())
    setBounds([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()])
  }, [map])

  useMapEvents({
    moveend: atualizarViewport,
    zoomend: atualizarViewport,
  })

  // Enquadra o Brasil perfeitamente ao iniciar e quando resetSignal dispara
  useEffect(() => {
    map.fitBounds(BOUNDS_BRASIL, { padding: [10, 10] })
  }, [map])

  useEffect(() => {
    if (resetSignal > 0) {
      map.flyToBounds(BOUNDS_BRASIL, { padding: [10, 10], duration: 0.45 })
    }
  }, [map, resetSignal])

  // Faz flyToBounds automático quando uma UF é selecionada ou limpa (mapa, sidebar ou ranking)
  useEffect(() => {
    if (!malhaEstados) return
    if (ufAtiva === ufAnteriorRef.current) return
    ufAnteriorRef.current = ufAtiva

    if (!ufAtiva) {
      map.flyToBounds(BOUNDS_BRASIL, { padding: [10, 10], duration: 0.45 })
      return
    }

    const feat = malhaEstados.features.find((f) => f.properties.sigla === ufAtiva)
    if (!feat) return
    const layerBounds = L.geoJSON(feat).getBounds()
    if (layerBounds.isValid()) {
      map.flyToBounds(layerBounds, { padding: [26, 26], maxZoom: 7, duration: 0.45 })
    }
  }, [malhaEstados, map, ufAtiva])

  // Centraliza e abre cluster quando um serviço é selecionado no Diretório
  useEffect(() => {
    if (!servicoSelecionadoId) return
    const alvo = servicos.find((s) => s.id_mapa === servicoSelecionadoId)
    if (!alvo) return
    const proximoZoom = Math.max(map.getZoom(), 13)
    map.flyTo([alvo.lat, alvo.lng], proximoZoom, { duration: 0.4 })
  }, [map, servicoSelecionadoId, servicos])

  const estiloEstado = useCallback(
    (feature?: Feature<Geometry, PropriedadesUfGeoJson>): PathOptions => {
      const sigla = feature?.properties?.sigla ?? ''
      const total = metricasPorUf[sigla]?.totalServicos ?? 0
      const corPreenchimento = corCoropleticaUf(total, maxServicosUf)
      const ehSelecionada = Boolean(ufAtiva && ufAtiva === sigla)
      const outraSelecionada = Boolean(ufAtiva && ufAtiva !== sigla)

      return {
        fillColor: corPreenchimento,
        fillOpacity: ehSelecionada ? 0.96 : outraSelecionada ? 0.42 : 0.9,
        color: ehSelecionada ? PALETA_COCKPIT.inkPrimary : '#94A3B8',
        weight: ehSelecionada ? 1.8 : 0.9,
      }
    },
    [maxServicosUf, metricasPorUf, ufAtiva],
  )

  const configurarEventosEstado = useCallback(
    (feature: Feature<Geometry, PropriedadesUfGeoJson>, layer: Layer) => {
      const { sigla, nome } = feature.properties
      const metrica = metricasPorUf[sigla]

      layer.bindTooltip(renderTooltipUfHtml(metrica, sigla, nome), {
        sticky: true,
        direction: 'top',
        offset: [0, -8],
        opacity: 1,
      })

      layer.on({
        mouseover: (e) => {
          const path = e.target as L.Path
          path.setStyle({
            color: PALETA_COCKPIT.teal,
            weight: 1.8,
            fillOpacity: 1,
          })
          path.bringToFront()
        },
        mouseout: (e) => {
          const path = e.target as L.Path
          path.setStyle(estiloEstado(feature))
        },
        click: () => {
          onAlternarUf(sigla)
        },
      })
    },
    [estiloEstado, metricasPorUf, onAlternarUf],
  )

  // Chave reativa para atualizar tooltips e estilos coropléticos quando métricas/UF mudam
  const chaveGeoJson = useMemo(() => {
    const assinatura = Object.values(metricasPorUf)
      .map((m) => `${m.uf}:${m.totalServicos}:${m.totalEquipamentos}`)
      .join('|')
    return `${ufAtiva}::${assinatura}`
  }, [metricasPorUf, ufAtiva])

  const indiceSupercluster = useMemo(() => {
    const sc = new Supercluster<PontoProps>({
      radius: 44,
      maxZoom: 13,
      minPoints: 2,
    })
    const pontos: FeaturePonto[] = servicos.map((servico) => ({
      type: 'Feature',
      properties: { cluster: false, servico },
      geometry: {
        type: 'Point',
        coordinates: [servico.lng, servico.lat],
      },
    }))
    sc.load(pontos)
    return sc
  }, [servicos])

  const clusters = useMemo(() => {
    return indiceSupercluster.getClusters(bounds, Math.round(zoom))
  }, [bounds, indiceSupercluster, zoom])

  return (
    <>
      {malhaEstados && (
        <GeoJSON
          key={chaveGeoJson}
          data={malhaEstados}
          style={estiloEstado}
          onEachFeature={configurarEventosEstado}
        />
      )}

      {clusters.map((item) => {
        const [lng, lat] = item.geometry.coordinates
        const props = item.properties as
          | (ClusterProperties & { cluster: true })
          | PontoProps

        if (props.cluster) {
          const clusterId = Number(item.id)
          const contagem = props.point_count
          return (
            <Marker
              key={`cluster-${clusterId}`}
              position={[lat, lng]}
              icon={criarIconeCluster(contagem)}
              eventHandlers={{
                click: () => {
                  const zoomExpansao = Math.min(
                    indiceSupercluster.getClusterExpansionZoom(clusterId),
                    13,
                  )
                  map.flyTo([lat, lng], zoomExpansao, { duration: 0.35 })
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -14]}>
                <span className="tabular-nums-data text-xs font-medium text-ink-primary">
                  {contagem} serviços autorizados · clique para ampliar
                </span>
              </Tooltip>
            </Marker>
          )
        }

        const servico = props.servico
        const ehMembro = servico.membro_napen === 'Sim'
        const selecionado = servico.id_mapa === servicoSelecionadoId

        return (
          <Marker
            key={servico.id_mapa}
            position={[lat, lng]}
            icon={criarIconeServico(ehMembro, selecionado)}
            eventHandlers={{
              click: () => {
                onSelecionarServico(servico)
              },
            }}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              <div className="text-xs">
                <p className="font-semibold text-ink-primary">
                  {servico.sigla ? `${servico.sigla} — ` : ''}
                  {servico.nome_servico}
                </p>
                <p className="text-[11px] text-ink-secondary">
                  {servico.municipio}/{servico.uf} · clique para abrir detalhes
                </p>
              </div>
            </Tooltip>
          </Marker>
        )
      })}
    </>
  )
}

export function MapaServicos({
  malhaEstados,
  metricasPorUf,
  servicos,
  ufAtiva,
  servicoSelecionadoId,
  onAlternarUf,
  onSelecionarServico,
}: MapaServicosProps) {
  const [resetSignal, setResetSignal] = useState(0)

  const maxServicosUf = useMemo(() => {
    const valores = Object.values(metricasPorUf).map((m) => m.totalServicos)
    return Math.max(0, ...valores)
  }, [metricasPorUf])

  return (
    <div className="panel-clean flex h-[480px] flex-col overflow-hidden lg:h-[520px]">
      {/* Barra superior limpa */}
      <div className="flex items-center justify-between gap-2 border-b border-border-line px-4 py-2.5">
        <div className="min-w-0">
          <h2 className="truncate text-xs font-semibold uppercase tracking-wider text-ink-primary">
            Distribuição Estadual (IBGE) e Serviços Autorizados
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="tabular-nums-data text-[11px] text-ink-muted">
            {servicos.length} {servicos.length === 1 ? 'pino público' : 'pinos públicos'}
          </span>
          <button
            type="button"
            onClick={() => {
              if (ufAtiva) {
                onAlternarUf(ufAtiva)
              } else {
                setResetSignal((n) => n + 1)
              }
            }}
            className="btn-outline-clean inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px]"
            title="Enquadrar todo o Brasil"
          >
            <RotateCcw className="h-3 w-3 text-ink-secondary" aria-hidden="true" />
            <span>Visão Brasil</span>
          </button>
        </div>
      </div>

      {/* Área do mapa vetorial sem tiles de ruas */}
      <div className="mapa-vetorial-wrapper min-h-0 flex-1">
        <MapContainer
          center={CENTRO_BRASIL}
          zoom={ZOOM_INICIAL}
          minZoom={3}
          maxZoom={15}
          scrollWheelZoom={true}
          attributionControl={true}
          className="h-full w-full"
        >
          <CamadaVetorialEPinos
            malhaEstados={malhaEstados}
            metricasPorUf={metricasPorUf}
            maxServicosUf={maxServicosUf}
            servicos={servicos}
            ufAtiva={ufAtiva}
            servicoSelecionadoId={servicoSelecionadoId}
            resetSignal={resetSignal}
            onAlternarUf={onAlternarUf}
            onSelecionarServico={onSelecionarServico}
          />
        </MapContainer>
      </div>

      {/* Rodapé com escala coroplética Teal + legenda de pinos */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-line bg-surface px-4 py-2 text-[11px] text-ink-secondary">
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">Densidade UF:</span>
          <span className="tabular-nums-data text-[10px] text-ink-muted">0</span>
          <span
            className="h-2.5 w-3.5 rounded-[2px] border border-border-line"
            style={{ backgroundColor: '#F1F5F9' }}
            title="0 serviços"
          />
          <div className="flex overflow-hidden rounded-[2px] border border-border-line">
            {ESCALA_COROPLETICA_TEAL.map((cor) => (
              <span
                key={cor}
                className="h-2.5 w-3"
                style={{ backgroundColor: cor }}
                aria-hidden="true"
              />
            ))}
          </div>
          <span className="tabular-nums-data text-[10px] font-medium text-ink-primary">
            {maxServicosUf}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-white bg-teal-primary ring-1 ring-border-strong" />
            Membro NAPeN
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-white bg-petrol ring-1 ring-border-strong" />
            Serviço público
          </span>
        </div>
      </div>
    </div>
  )
}
