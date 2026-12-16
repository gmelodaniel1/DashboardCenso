export function formatarLinkInstagram(instagram: string | null): string | null {
  if (!instagram) return null
  const handle = instagram.replace(/^@+/, '').trim()
  if (!handle) return null
  return `https://instagram.com/${encodeURIComponent(handle)}`
}

export function resolverLinkTelefone(telefone: string | null): {
  href: string
  ehWhatsApp: boolean
} | null {
  if (!telefone) return null
  const digitos = telefone.replace(/\D+/g, '')
  if (digitos.length < 10) return null

  const semDdi = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos
  const comDdi = `55${semDdi}`
  // Celular brasileiro (11 dígitos com 9 após o DDD) -> link direto WhatsApp
  const ehCelular = semDdi.length === 11 && semDdi[2] === '9'
  if (ehCelular) {
    return { href: `https://wa.me/${comDdi}`, ehWhatsApp: true }
  }
  return { href: `tel:+${comDdi}`, ehWhatsApp: false }
}

export function extrairDominioLegivel(site: string | null): string | null {
  if (!site) return null
  try {
    const url = new URL(site)
    return url.hostname.replace(/^www\./, '')
  } catch {
    return site
  }
}
