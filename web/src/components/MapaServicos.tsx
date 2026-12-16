import { useCallback, useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import Supercluster, { type ClusterProperties, type PointFeature } from 'supercluster'
import { MapPin, RotateCcw } from 'lucide-react'
import { PALETA_NAPEN } from '../constants/paleta'
import type { ServicoMapa } from '../types/censo'

const CENTRO_BRASIL: [number, number] = [-14.235, -51.9253]
const ZOOM_INICIAL = 4

interface MapaServicosProps {
  servicos: ServicoMapa[]
  servicoSelecionadoId?: string | null
  onSelecionarServico?: (servico: ServicoMapa) => void
}

interface PontoProps {
  cluster: false
  servico: ServicoMapa
}

type FeaturePonto = PointFeature<PontoProps>

function criarIconeCluster(contagem: number): L.DivIcon {
  const tamanho = contagem >= 20 ? 44 : contagem >= 6 ? 38 : 34
  return L.divIcon({
    className: 'napen-cluster-icon',
    html: `<div style="
      width:${tamanho}px;
      height:${tamanho}px;
      border-radius:9999px;
      background-color:${PALETA_NAPEN.navy};
      color:${PALETA_NAPEN.surfacePrimary};
      border:2.5px solid ${PALETA_NAPEN.surfacePrimary};
      box-shadow:0 2px 8px rgba(40,49,93,0.08);
      display:flex;
      align-items:center;
      justify-content:center;
      font-family:'JetBrains Mono',monospace;
      font-size:12px;
      font-weight:600;
      cursor:pointer;
    ">${contagem}</div>`,
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
  })
}

function criarIconePino(membroNapen: boolean, selecionado: boolean): L.DivIcon {
  const cor = membroNapen ? PALETA_NAPEN.plum : PALETA_NAPEN.teal
  const tamanho = selecionado ? 22 : 16
  const destaqueSelecionado = selecionado
    ? `outline:2px solid ${cor};outline-offset:2px;`
    : ''

  return L.divIcon({
    className: 'napen-pin-icon',
    html: `<div style="
      width:${tamanho}px;
      height:${tamanho}px;
      border-radius:9999px;
      background-color:${cor};
      border:2.5px solid ${PALETA_NAPEN.surfacePrimary};
      box-shadow:0 2px 8px rgba(40,49,93,0.08);
      ${destaqueSelecionado}
      display:flex;
      align-items:center;
      justify-content:center;
      cursor:pointer;
      transition:transform 180ms ease-out;
    "><span style="
      width:${selecionado ? 6 : 4}px;
      height:${selecionado ? 6 : 4}px;
      border-radius:9999px;
      background-color:${PALETA_NAPEN.surfacePrimary};
    "></span></div>`,
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
  })
}

interface CamadaClustersProps {
  servicos: ServicoMapa[]
  servicoSelecionadoId?: string | null
  onSelecionarServico?: (servico: ServicoMapa) => void
  resetSignal: number
}

function CamadaClusters({
  servicos,
  servicoSelecionadoId,
  onSelecionarServico,
  resetSignal,
}: CamadaClustersProps) {
  const map = useMap()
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

  // Recalcula bounds quando o container estabiliza ou a lista de serviços muda
  useEffect(() => {
    atualizarViewport()
  }, [atualizarViewport, servicos])

  // Volta para a visão nacional quando solicitado
  useEffect(() => {
    if (resetSignal > 0) {
      map.flyTo(CENTRO_BRASIL, ZOOM_INICIAL, { duration: 0.45 })
    }
  }, [map, resetSignal])

  // Centraliza e abre clusters da mesma cidade (maxZoom: 14) ao selecionar no diretório
  useEffect(() => {
    if (!servicoSelecionadoId) return
    const alvo = servicos.find((s) => s.id_mapa === servicoSelecionadoId)
    if (!alvo) return
    const proximoZoom = Math.max(map.getZoom(), 14)
    map.flyTo([alvo.lat, alvo.lng], proximoZoom, { duration: 0.45 })
  }, [map, servicoSelecionadoId, servicos])

  const indiceSupercluster = useMemo(() => {
    const sc = new Supercluster<PontoProps>({
      radius: 52,
      maxZoom: 14,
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
  }, [indiceSupercluster, bounds, zoom])

  return (
    <>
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
                    14,
                  )
                  map.flyTo([lat, lng], zoomExpansao, { duration: 0.4 })
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -18]}>
                <span className="font-mono-data text-xs font-medium text-napen-navy">
                  {contagem} serviços nesta área · clique para ampliar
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
            icon={criarIconePino(ehMembro, selecionado)}
            eventHandlers={{
              click: () => {
                onSelecionarServico?.(servico)
              },
            }}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              <span className="text-xs font-medium text-napen-navy">
                {servico.sigla ? `${servico.sigla} · ` : ''}
                {servico.municipio}/{servico.uf}
              </span>
            </Tooltip>
            <Popup>
              <div className="space-y-2 text-left">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        ehMembro ? 'bg-napen-plum' : 'bg-napen-teal'
                      }`}
                    />
                    <span className="font-mono-data text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                      {ehMembro ? 'Membro Rede NAPeN' : 'Serviço mapeado'} · {servico.municipio}/
                      {servico.uf}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold leading-snug text-napen-navy">
                    {servico.nome_servico}
                  </h3>
                  {servico.sigla && (
                    <p className="font-mono-data text-[11px] text-ink-secondary">{servico.sigla}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {servico.tecnicas.slice(0, 3).map((tec) => (
                    <span
                      key={tec}
                      className="rounded bg-surface-secondary px-1.5 py-0.5 text-[11px] font-medium text-napen-navy"
                    >
                      {tec}
                    </span>
                  ))}
                  {servico.tecnicas.length > 3 && (
                    <span className="font-mono-data rounded bg-surface-secondary px-1.5 py-0.5 text-[11px] text-ink-muted">
                      +{servico.tecnicas.length - 3}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-ink-secondary">
                  Gestão {servico.gestao} · {servico.situacao}
                </p>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </>
  )
}

export function MapaServicos({
  servicos,
  servicoSelecionadoId,
  onSelecionarServico,
}: MapaServicosProps) {
  const [resetSignal, setResetSignal] = useState(0)

  return (
    <div className="card-surface flex h-full flex-col overflow-hidden">
      {/* Cabeçalho do card do mapa */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-napen-teal" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-napen-navy">
            Mapa Público de Serviços Autorizados
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-data rounded bg-surface-secondary px-2 py-0.5 text-xs text-napen-navy">
            {servicos.length} {servicos.length === 1 ? 'serviço' : 'serviços'}
          </span>
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            className="btn-ghost inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-xs"
            title="Centralizar mapa no Brasil"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Brasil</span>
          </button>
        </div>
      </div>

      {/* Container isolado do Leaflet (respeita z-index: 0 do contrato) */}
      <div className="mapa-isolado h-[400px] w-full sm:h-[460px]">
        <MapContainer
          center={CENTRO_BRASIL}
          zoom={ZOOM_INICIAL}
          minZoom={3}
          maxZoom={17}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
          <CamadaClusters
            servicos={servicos}
            servicoSelecionadoId={servicoSelecionadoId}
            onSelecionarServico={onSelecionarServico}
            resetSignal={resetSignal}
          />
        </MapContainer>
      </div>

      {/* Legenda plana na paleta oficial NAPeN */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-surface-primary px-4 py-2.5 text-xs text-ink-secondary sm:px-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-napen-plum" aria-hidden="true" />
            Membro Rede NAPeN
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-napen-teal" aria-hidden="true" />
            Outro serviço mapeado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-napen-navy" aria-hidden="true" />
            Agrupamento regional
          </span>
        </div>
        <span className="font-mono-data text-[11px] text-ink-muted">
          Clique no cluster ou pino para explorar
        </span>
      </div>
    </div>
  )
}
