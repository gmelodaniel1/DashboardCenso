import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { PALETA_COCKPIT } from '../constants/paleta'
import type { FiltrosGlobais, RegistroAnonimizado } from '../types/censo'
import {
  construirSerieHistorica,
  contarFrequenciaArray,
  contarFrequenciaCampo,
  type ItemSerieHistorica,
} from '../utils/agregacoes'
import { EstadoVazioAnalitico } from './EstadoVazioAnalitico'
import { GraficoBarrasHorizontal } from './GraficoBarrasHorizontal'

interface PainelAnaliticoNibsProps {
  registros: RegistroAnonimizado[]
  filtros: FiltrosGlobais
  onAlternarFiltro: (campo: keyof FiltrosGlobais, valor: string) => void
  onLimparFiltros: () => void
}

interface CabecalhoBlocoEditorialProps {
  categoria: string
  titulo: string
  subtitulo: string
  filtroAtivo?: string
  onLimparFiltro?: () => void
  acaoDireita?: React.ReactNode
}

function CabecalhoBlocoEditorial({
  categoria,
  titulo,
  subtitulo,
  filtroAtivo,
  onLimparFiltro,
  acaoDireita,
}: CabecalhoBlocoEditorialProps) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-border-line pb-3">
      <div className="space-y-0.5">
        <span className="block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
          {categoria}
        </span>
        <h3 className="text-sm font-semibold tracking-tight text-ink-primary">{titulo}</h3>
        <p className="text-xs text-ink-secondary">{subtitulo}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filtroAtivo && onLimparFiltro && (
          <button
            type="button"
            onClick={onLimparFiltro}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-teal-border bg-teal-tint px-2 py-1 text-[11px] font-medium text-teal-primary transition-colors hover:bg-teal-primary hover:text-white"
          >
            <span>Filtro ativo</span>
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
        {acaoDireita}
      </div>
    </div>
  )
}

function TooltipHistorico({
  active,
  payload,
  modo,
}: {
  active?: boolean
  payload?: { payload: ItemSerieHistorica }[]
  modo: 'acumulado' | 'anual'
}) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload
  return (
    <div className="rounded-md border border-border-line bg-surface px-3 py-2.5 shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
      <p className="tabular-nums-data text-xs font-semibold text-ink-primary">Ano {item.ano}</p>
      <div className="mt-1.5 space-y-1 text-xs">
        <p className="flex items-center justify-between gap-4 text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-teal-primary" />
            {modo === 'acumulado' ? 'Serviços acumulados' : 'Novos serviços'}
          </span>
          <span className="tabular-nums-data font-semibold text-ink-primary">
            {modo === 'acumulado' ? item.acumuladoServicos : item.novosServicos}
          </span>
        </p>
        <p className="flex items-center justify-between gap-4 text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-petrol" />
            {modo === 'acumulado' ? 'Adesões NAPeN (acum.)' : 'Novas adesões NAPeN'}
          </span>
          <span className="tabular-nums-data font-semibold text-petrol">
            {modo === 'acumulado' ? item.acumuladoNapen : item.novasAdesoesNapen}
          </span>
        </p>
      </div>
    </div>
  )
}

export function PainelAnaliticoNibs({
  registros,
  filtros,
  onAlternarFiltro,
  onLimparFiltros,
}: PainelAnaliticoNibsProps) {
  const [mostrarTodasCondicoes, setMostrarTodasCondicoes] = useState(false)
  const [modoHistorico, setModoHistorico] = useState<'acumulado' | 'anual'>('acumulado')

  const dadosTecnicas = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.tecnicas),
    [registros],
  )
  const dadosCondicoes = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.condicoes),
    [registros],
  )
  const dadosProfissoes = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.profissoes),
    [registros],
  )
  const dadosAcesso = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.formas_acesso),
    [registros],
  )
  const dadosGestao = useMemo(
    () => contarFrequenciaCampo(registros, (r) => r.gestao),
    [registros],
  )
  const dadosAtividades = useMemo(
    () => contarFrequenciaArray(registros, (r) => r.atividades),
    [registros],
  )
  const serieHistorica = useMemo(() => construirSerieHistorica(registros), [registros])

  const condicoesExibidas = useMemo(
    () => (mostrarTodasCondicoes ? dadosCondicoes : dadosCondicoes.slice(0, 10)),
    [dadosCondicoes, mostrarTodasCondicoes],
  )

  return (
    <section aria-label="Análise científica detalhada" className="space-y-4">
      {/* Grid 2x2 Principal — Estilo NIBS Evidence Toolkit (width={200} sem truncar rótulos) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 1. Técnicas de Neuromodulação */}
        <article className="panel-clean p-4 sm:p-5">
          <CabecalhoBlocoEditorial
            categoria="Modalidades Terapêuticas"
            titulo="Técnicas de Neuromodulação Não Invasiva"
            subtitulo="Frequência absoluta e cobertura entre os serviços consentidos. Clique para filtrar."
            filtroAtivo={filtros.tecnica}
            onLimparFiltro={() => onAlternarFiltro('tecnica', filtros.tecnica)}
          />
          <GraficoBarrasHorizontal
            dados={dadosTecnicas}
            valorAtivo={filtros.tecnica}
            corBase={PALETA_COCKPIT.teal}
            larguraEixoY={200}
            onSelecionarItem={(nome) => onAlternarFiltro('tecnica', nome)}
            onLimparFiltros={onLimparFiltros}
          />
        </article>

        {/* 2. Condições Clínicas Atendidas */}
        <article className="panel-clean p-4 sm:p-5">
          <CabecalhoBlocoEditorial
            categoria="Indicações Clínicas"
            titulo="Condições Clínicas Atendidas"
            subtitulo={
              mostrarTodasCondicoes
                ? `Todas as ${dadosCondicoes.length} condições registradas. Clique para filtrar.`
                : `Principais indicações clínicas (Top ${Math.min(10, dadosCondicoes.length)}). Clique para filtrar.`
            }
            filtroAtivo={filtros.condicao}
            onLimparFiltro={() => onAlternarFiltro('condicao', filtros.condicao)}
            acaoDireita={
              dadosCondicoes.length > 10 ? (
                <button
                  type="button"
                  onClick={() => setMostrarTodasCondicoes((v) => !v)}
                  className="btn-outline-clean inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[11px]"
                >
                  {mostrarTodasCondicoes ? (
                    <>
                      <span>Top 10</span>
                      <ChevronUp className="h-3 w-3" />
                    </>
                  ) : (
                    <>
                      <span>Ver todas ({dadosCondicoes.length})</span>
                      <ChevronDown className="h-3 w-3" />
                    </>
                  )}
                </button>
              ) : null
            }
          />
          <GraficoBarrasHorizontal
            dados={condicoesExibidas}
            valorAtivo={filtros.condicao}
            corBase={PALETA_COCKPIT.teal}
            larguraEixoY={200}
            onSelecionarItem={(nome) => onAlternarFiltro('condicao', nome)}
            onLimparFiltros={onLimparFiltros}
          />
        </article>

        {/* 3. Profissões Aplicadoras */}
        <article className="panel-clean p-4 sm:p-5">
          <CabecalhoBlocoEditorial
            categoria="Recursos Humanos"
            titulo="Profissões que Aplicam as Técnicas"
            subtitulo="Composição multiprofissional das equipes nos serviços mapeados."
            filtroAtivo={filtros.profissao}
            onLimparFiltro={() => onAlternarFiltro('profissao', filtros.profissao)}
          />
          <GraficoBarrasHorizontal
            dados={dadosProfissoes}
            valorAtivo={filtros.profissao}
            corBase={PALETA_COCKPIT.petrol}
            larguraEixoY={200}
            onSelecionarItem={(nome) => onAlternarFiltro('profissao', nome)}
            onLimparFiltros={onLimparFiltros}
          />
        </article>

        {/* 4. Formas de Acesso */}
        <article className="panel-clean p-4 sm:p-5">
          <CabecalhoBlocoEditorial
            categoria="Acesso da População"
            titulo="Formas de Acesso ao Atendimento e Protocolos"
            subtitulo="Vias de entrada de pacientes e voluntários (SUS, pesquisa, convênios e particular)."
            filtroAtivo={filtros.formaAcesso}
            onLimparFiltro={() => onAlternarFiltro('formaAcesso', filtros.formaAcesso)}
          />
          <GraficoBarrasHorizontal
            dados={dadosAcesso}
            valorAtivo={filtros.formaAcesso}
            corBase={PALETA_COCKPIT.teal}
            larguraEixoY={200}
            onSelecionarItem={(nome) => onAlternarFiltro('formaAcesso', nome)}
            onLimparFiltros={onLimparFiltros}
          />
        </article>
      </div>

      {/* Linha Complementar: Distribuição de Gestão/Atividades (5 col) + Série Histórica (7 col) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="panel-clean flex flex-col justify-between p-4 sm:p-5 xl:col-span-5">
          <div>
            <CabecalhoBlocoEditorial
              categoria="Perfil Institucional"
              titulo="Natureza da Gestão e Escopo de Atividades"
              subtitulo="Modelo administrativo do serviço e frentes de atuação."
              filtroAtivo={filtros.gestao}
              onLimparFiltro={() => onAlternarFiltro('gestao', filtros.gestao)}
            />
            <GraficoBarrasHorizontal
              dados={dadosGestao}
              valorAtivo={filtros.gestao}
              corBase={PALETA_COCKPIT.petrol}
              larguraEixoY={200}
              onSelecionarItem={(nome) => onAlternarFiltro('gestao', nome)}
              onLimparFiltros={onLimparFiltros}
            />
          </div>

          {dadosAtividades.length > 0 && (
            <div className="mt-4 border-t border-border-line pt-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Escopo de Atividades
                </span>
                <span className="text-[11px] text-ink-muted">Clique para filtrar</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dadosAtividades.map((item) => {
                  const ativo = filtros.atividade === item.nome
                  return (
                    <button
                      key={item.nome}
                      type="button"
                      onClick={() => onAlternarFiltro('atividade', item.nome)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors ${
                        ativo
                          ? 'border-teal-primary bg-teal-primary font-medium text-white'
                          : 'border-border-line bg-canvas text-ink-primary hover:border-border-strong'
                      }`}
                    >
                      <span>{item.nome}</span>
                      <span
                        className={`tabular-nums-data text-[11px] ${
                          ativo ? 'text-white/85' : 'text-ink-muted'
                        }`}
                      >
                        ({item.total})
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </article>

        <article className="panel-clean p-4 sm:p-5 xl:col-span-7">
          <CabecalhoBlocoEditorial
            categoria="Série Temporal"
            titulo="Evolução Histórica dos Serviços e Adesões à Rede NAPeN"
            subtitulo="Ano de início da oferta de neuromodulação não invasiva e ano de ingresso na Rede NAPeN."
            acaoDireita={
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-3 text-[11px] text-ink-secondary sm:flex">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-teal-primary" />
                    Início nos serviços
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-petrol" />
                    Adesão NAPeN
                  </span>
                </div>

                <div className="inline-flex rounded border border-border-line bg-canvas p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setModoHistorico('acumulado')}
                    className={`cursor-pointer rounded-xs px-2 py-0.5 font-medium transition-colors ${
                      modoHistorico === 'acumulado'
                        ? 'bg-surface text-ink-primary'
                        : 'text-ink-muted hover:text-ink-primary'
                    }`}
                  >
                    Acumulado
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoHistorico('anual')}
                    className={`cursor-pointer rounded-xs px-2 py-0.5 font-medium transition-colors ${
                      modoHistorico === 'anual'
                        ? 'bg-surface text-ink-primary'
                        : 'text-ink-muted hover:text-ink-primary'
                    }`}
                  >
                    Por ano
                  </button>
                </div>
              </div>
            }
          />

          {serieHistorica.length === 0 ? (
            <EstadoVazioAnalitico
              titulo="Série histórica indisponível para este recorte"
              descricao="Os serviços selecionados não possuem ano de início informado."
              onLimparFiltros={onLimparFiltros}
            />
          ) : (
            <div className="h-[285px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={serieHistorica}
                  margin={{ top: 10, right: 20, left: 0, bottom: 4 }}
                >
                  <CartesianGrid stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="ano"
                    tick={{
                      fill: PALETA_COCKPIT.inkMuted,
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                    axisLine={{ stroke: PALETA_COCKPIT.border }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{
                      fill: PALETA_COCKPIT.inkMuted,
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<TooltipHistorico modo={modoHistorico} />} />
                  <Line
                    type="monotone"
                    dataKey={
                      modoHistorico === 'acumulado' ? 'acumuladoServicos' : 'novosServicos'
                    }
                    name="Início nos serviços"
                    stroke={PALETA_COCKPIT.teal}
                    strokeWidth={2}
                    dot={{
                      r: 3,
                      fill: PALETA_COCKPIT.teal,
                      stroke: '#FFFFFF',
                      strokeWidth: 1.5,
                    }}
                    activeDot={{
                      r: 5,
                      fill: PALETA_COCKPIT.teal,
                      stroke: '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey={
                      modoHistorico === 'acumulado' ? 'acumuladoNapen' : 'novasAdesoesNapen'
                    }
                    name="Adesão Rede NAPeN"
                    stroke={PALETA_COCKPIT.petrol}
                    strokeWidth={2}
                    dot={{
                      r: 3,
                      fill: PALETA_COCKPIT.petrol,
                      stroke: '#FFFFFF',
                      strokeWidth: 1.5,
                    }}
                    activeDot={{
                      r: 5,
                      fill: PALETA_COCKPIT.petrol,
                      stroke: '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </div>
    </section>
  )
}
