import { useEffect } from 'react'
import {
  ExternalLink,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react'
import type { ServicoMapa } from '../types/censo'
import {
  extrairDominioLegivel,
  formatarLinkInstagram,
  resolverLinkTelefone,
} from '../utils/contatos'

interface GavetaServicoDrawerProps {
  servico: ServicoMapa | null
  onFechar: () => void
}

export function GavetaServicoDrawer({ servico, onFechar }: GavetaServicoDrawerProps) {
  useEffect(() => {
    if (!servico) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onFechar, servico])

  const aberto = Boolean(servico)
  const ehMembro = servico?.membro_napen === 'Sim'
  const linkInstagram = servico ? formatarLinkInstagram(servico.instagram) : null
  const linkTelefone = servico ? resolverLinkTelefone(servico.telefone) : null
  const dominioSite = servico ? extrairDominioLegivel(servico.site) : null
  const temContatos = Boolean(
    servico && (servico.site || linkInstagram || linkTelefone || servico.email_publico),
  )

  return (
    <div
      aria-hidden={!aberto}
      className={`fixed inset-0 transition-opacity duration-200 ease-out ${
        aberto ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      style={{ zIndex: 'var(--z-service-drawer)' }}
    >
      {/* Backdrop discreto */}
      <div
        className="absolute inset-0 bg-ink-primary/25"
        onClick={onFechar}
        aria-hidden="true"
      />

      {/* Gaveta deslizante à direita (estilo IdeiaSUS Fiocruz) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={servico ? `Detalhes de ${servico.nome_servico}` : 'Detalhes do serviço'}
        className={`absolute top-0 right-0 flex h-full w-full max-w-[440px] flex-col border-l border-border-line bg-surface transition-transform duration-200 ease-out ${
          aberto ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {servico && (
          <>
            {/* Cabeçalho fixo da gaveta */}
            <div className="flex items-start justify-between gap-3 border-b border-border-line px-5 py-4">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${
                      ehMembro
                        ? 'border-teal-border bg-teal-tint text-teal-primary'
                        : 'border-border-line bg-canvas text-ink-secondary'
                    }`}
                  >
                    {ehMembro ? 'Membro Rede NAPeN' : 'Serviço Autorizado'}
                  </span>
                  <span className="tabular-nums-data rounded-sm border border-border-line bg-canvas px-2 py-0.5 text-[11px] text-ink-secondary">
                    {servico.situacao}
                  </span>
                  <span className="rounded-sm border border-border-line bg-canvas px-2 py-0.5 text-[11px] text-ink-secondary">
                    Gestão {servico.gestao}
                  </span>
                </div>

                <h2 className="text-base font-semibold leading-snug text-ink-primary">
                  {servico.nome_servico}
                </h2>

                {servico.sigla && (
                  <p className="tabular-nums-data text-xs font-medium text-teal-primary">
                    {servico.sigla}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onFechar}
                aria-label="Fechar gaveta de detalhes"
                className="cursor-pointer rounded p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Corpo rolável com ficha institucional, tags e contatos */}
            <div className="scroll-thin flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Localização e Instituição Vinculada */}
              <div className="space-y-2 rounded-md border border-border-line bg-canvas p-3.5 text-xs">
                <div className="flex items-start gap-2 text-ink-primary">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-primary" />
                  <div>
                    <p className="font-medium">
                      {servico.municipio} / {servico.uf}{' '}
                      <span className="font-normal text-ink-muted">({servico.regiao})</span>
                    </p>
                    {(servico.endereco || servico.cep) && (
                      <p className="mt-0.5 text-ink-secondary">
                        {servico.endereco}
                        {servico.endereco && servico.cep ? ' · ' : ''}
                        {servico.cep ? (
                          <span className="tabular-nums-data">CEP {servico.cep}</span>
                        ) : null}
                      </p>
                    )}
                  </div>
                </div>

                {servico.ligado_ies === 'Sim' && servico.nome_ies && (
                  <div className="border-t border-border-line pt-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      Instituição de Ensino ou Pesquisa Vinculada
                    </span>
                    <p className="mt-0.5 font-medium text-ink-primary">{servico.nome_ies}</p>
                  </div>
                )}

                <div className="border-t border-border-line pt-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Organização
                  </span>
                  <p className="mt-0.5 text-ink-secondary">{servico.organizacao}</p>
                </div>
              </div>

              {/* Técnicas de Neuromodulação */}
              {servico.tecnicas.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Técnicas de Neuromodulação
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {servico.tecnicas.map((tec) => (
                      <span
                        key={tec}
                        className="rounded border border-teal-border bg-teal-tint px-2.5 py-1 text-xs font-medium text-teal-primary"
                      >
                        {tec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Condições Clínicas */}
              {servico.condicoes.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Condições Clínicas Atendidas
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {servico.condicoes.map((cond) => (
                      <span
                        key={cond}
                        className="rounded border border-border-line bg-canvas px-2.5 py-1 text-xs text-ink-primary"
                      >
                        {cond}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Faixas Etárias, Acesso e Equipe */}
              <div className="grid grid-cols-1 gap-3 border-t border-border-line pt-4 text-xs">
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Faixas Etárias Atendidas
                  </h3>
                  <p className="mt-1 text-ink-secondary">
                    {servico.faixas_etarias.length > 0
                      ? servico.faixas_etarias.join(' · ')
                      : 'Não informado'}
                  </p>
                </div>

                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Formas de Acesso
                  </h3>
                  <p className="mt-1 text-ink-secondary">
                    {servico.formas_acesso.length > 0
                      ? servico.formas_acesso.join(' · ')
                      : 'Não informado'}
                  </p>
                </div>

                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Equipe Multiprofissional e Atividades
                  </h3>
                  <p className="mt-1 text-ink-secondary">
                    {servico.profissoes.join(', ')}
                    {servico.atividades.length > 0
                      ? ` — ${servico.atividades.join(', ')}`
                      : ''}
                  </p>
                </div>
              </div>

              {/* Botões clicáveis de contato público */}
              <div className="space-y-2.5 border-t border-border-line pt-4">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Canais Públicos de Contato
                </h3>

                {temContatos ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {servico.site && (
                      <a
                        href={servico.site}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-outline-clean inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 shrink-0 text-teal-primary" />
                          <span className="truncate">{dominioSite}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" />
                      </a>
                    )}

                    {linkInstagram && servico.instagram && (
                      <a
                        href={linkInstagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-outline-clean inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Instagram className="h-3.5 w-3.5 shrink-0 text-teal-primary" />
                          <span className="truncate">{servico.instagram}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" />
                      </a>
                    )}

                    {linkTelefone && servico.telefone && (
                      <a
                        href={linkTelefone.href}
                        target={linkTelefone.ehWhatsApp ? '_blank' : undefined}
                        rel={linkTelefone.ehWhatsApp ? 'noopener noreferrer' : undefined}
                        className="btn-outline-clean inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          {linkTelefone.ehWhatsApp ? (
                            <MessageCircle className="h-3.5 w-3.5 shrink-0 text-teal-primary" />
                          ) : (
                            <Phone className="h-3.5 w-3.5 shrink-0 text-ink-secondary" />
                          )}
                          <span className="tabular-nums-data truncate">{servico.telefone}</span>
                        </span>
                        <span className="shrink-0 text-[10px] text-ink-muted">
                          {linkTelefone.ehWhatsApp ? 'WhatsApp' : 'Tel.'}
                        </span>
                      </a>
                    )}

                    {servico.email_publico && (
                      <a
                        href={`mailto:${servico.email_publico}`}
                        className="btn-outline-clean inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-ink-secondary" />
                          <span className="truncate">{servico.email_publico}</span>
                        </span>
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Este serviço não disponibilizou links públicos de contato.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
