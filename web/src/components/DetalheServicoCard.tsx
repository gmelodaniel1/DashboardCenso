import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Globe,
  GraduationCap,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Stethoscope,
  Users,
  X,
  Zap,
} from 'lucide-react'
import type { ServicoMapa } from '../types/censo'
import {
  extrairDominioLegivel,
  formatarLinkInstagram,
  resolverLinkTelefone,
} from '../utils/agregacoes'

interface DetalheServicoCardProps {
  servico: ServicoMapa
  onFechar: () => void
}

export function DetalheServicoCard({ servico, onFechar }: DetalheServicoCardProps) {
  const ehMembro = servico.membro_napen === 'Sim'
  const linkInstagram = formatarLinkInstagram(servico.instagram)
  const linkTelefone = resolverLinkTelefone(servico.telefone)
  const dominioSite = extrairDominioLegivel(servico.site)
  const temContatos = Boolean(
    servico.site || linkInstagram || linkTelefone || servico.email_publico,
  )

  return (
    <div className="animate-enter flex h-full flex-col overflow-hidden">
      {/* Cabeçalho do detalhe (progressive disclosure) */}
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={onFechar}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-napen-navy transition-colors hover:bg-surface-secondary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar ao painel
        </button>

        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar detalhes do serviço"
          className="cursor-pointer rounded-md p-1 text-ink-muted transition-colors hover:bg-surface-secondary hover:text-napen-navy"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Corpo rolável */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
        {/* Identificação principal */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium ${
                ehMembro
                  ? 'bg-napen-plum-soft text-napen-plum'
                  : 'bg-napen-teal-soft text-napen-teal'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  ehMembro ? 'bg-napen-plum' : 'bg-napen-teal'
                }`}
                aria-hidden="true"
              />
              {ehMembro ? 'Membro Rede NAPeN' : 'Serviço mapeado'}
            </span>
            <span className="font-mono-data rounded bg-surface-secondary px-2 py-0.5 text-[11px] text-ink-secondary">
              {servico.situacao}
            </span>
            <span className="font-mono-data rounded bg-surface-secondary px-2 py-0.5 text-[11px] text-ink-secondary">
              Gestão {servico.gestao}
            </span>
          </div>

          <div>
            <h3 className="text-base font-bold leading-snug text-napen-navy">
              {servico.nome_servico}
            </h3>
            {servico.sigla && (
              <p className="font-mono-data mt-0.5 text-xs font-medium text-napen-teal">
                {servico.sigla}
              </p>
            )}
          </div>

          <div className="space-y-1.5 pt-1 text-xs text-ink-secondary">
            <p className="flex items-start gap-2">
              <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span>{servico.organizacao}</span>
            </p>
            {servico.ligado_ies === 'Sim' && servico.nome_ies && (
              <p className="flex items-start gap-2">
                <GraduationCap
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-napen-navy"
                  aria-hidden="true"
                />
                <span className="font-medium text-napen-navy">{servico.nome_ies}</span>
              </p>
            )}
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-napen-teal" aria-hidden="true" />
              <span>
                {servico.municipio}/{servico.uf} ({servico.regiao})
                {servico.endereco ? ` · ${servico.endereco}` : ''}
                {servico.cep ? (
                  <span className="font-mono-data text-ink-muted"> · CEP {servico.cep}</span>
                ) : null}
              </span>
            </p>
          </div>
        </div>

        {/* Técnicas de Neuromodulação */}
        {servico.tecnicas.length > 0 && (
          <div className="space-y-1.5">
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <Zap className="h-3.5 w-3.5 text-napen-teal" aria-hidden="true" />
              Técnicas utilizadas
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {servico.tecnicas.map((tec) => (
                <span
                  key={tec}
                  className="rounded-md border border-border-subtle bg-surface-primary px-2 py-1 text-xs font-medium text-napen-navy"
                >
                  {tec}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Condições Clínicas */}
        {servico.condicoes.length > 0 && (
          <div className="space-y-1.5">
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <Stethoscope className="h-3.5 w-3.5 text-napen-plum" aria-hidden="true" />
              Condições atendidas
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {servico.condicoes.map((cond) => (
                <span
                  key={cond}
                  className="rounded-md bg-surface-secondary px-2 py-1 text-xs text-ink-primary"
                >
                  {cond}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Acesso, Faixas Etárias e Equipe */}
        <div className="grid grid-cols-1 gap-3 border-t border-border-subtle pt-4 text-xs sm:grid-cols-2">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Formas de acesso
            </span>
            <p className="leading-relaxed text-ink-secondary">
              {servico.formas_acesso.length > 0 ? servico.formas_acesso.join(', ') : 'Não informado'}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Faixas etárias
            </span>
            <p className="leading-relaxed text-ink-secondary">
              {servico.faixas_etarias.length > 0
                ? servico.faixas_etarias.join(', ')
                : 'Não informado'}
            </p>
          </div>

          <div className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <Users className="h-3 w-3" aria-hidden="true" />
              Profissões aplicadoras
            </span>
            <p className="leading-relaxed text-ink-secondary">
              {servico.profissoes.length > 0 ? servico.profissoes.join(', ') : 'Não informado'}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Atividades
            </span>
            <p className="leading-relaxed text-ink-secondary">
              {servico.atividades.length > 0 ? servico.atividades.join(', ') : 'Não informado'}
            </p>
          </div>
        </div>

        {/* Canais de Contato Público */}
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Contatos públicos autorizados
          </h4>

          {temContatos ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {servico.site && (
                <a
                  href={servico.site}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-napen-teal" aria-hidden="true" />
                    <span className="truncate">{dominioSite}</span>
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
                </a>
              )}

              {linkInstagram && servico.instagram && (
                <a
                  href={linkInstagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Instagram className="h-3.5 w-3.5 shrink-0 text-napen-plum" aria-hidden="true" />
                    <span className="truncate">{servico.instagram}</span>
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
                </a>
              )}

              {linkTelefone && servico.telefone && (
                <a
                  href={linkTelefone.href}
                  target={linkTelefone.ehWhatsApp ? '_blank' : undefined}
                  rel={linkTelefone.ehWhatsApp ? 'noopener noreferrer' : undefined}
                  className="btn-ghost inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    {linkTelefone.ehWhatsApp ? (
                      <MessageCircle
                        className="h-3.5 w-3.5 shrink-0 text-napen-teal"
                        aria-hidden="true"
                      />
                    ) : (
                      <Phone className="h-3.5 w-3.5 shrink-0 text-napen-navy" aria-hidden="true" />
                    )}
                    <span className="font-mono-data truncate">{servico.telefone}</span>
                  </span>
                  <span className="shrink-0 text-[10px] font-medium text-ink-muted">
                    {linkTelefone.ehWhatsApp ? 'WhatsApp' : 'Tel.'}
                  </span>
                </a>
              )}

              {servico.email_publico && (
                <a
                  href={`mailto:${servico.email_publico}`}
                  className="btn-ghost inline-flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-napen-navy" aria-hidden="true" />
                    <span className="truncate">{servico.email_publico}</span>
                  </span>
                </a>
              )}
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              Este serviço não informou canais públicos de contato.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
