const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:'])
/** "linkedin.com/in/me": a host with a dot, then nothing or a path. */
const WITHOUT_PROTOCOL = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?:[/?#]\S*)?$/i

/**
 * The address to open, or '' when there is none to trust. LinkedIn and browsers
 * show addresses without "https://", so that is how people type them, and such a
 * link used to vanish from the CV.
 */
export function getSafeExternalUrl(value: string): string {
  const typed = value.trim()
  const candidate = WITHOUT_PROTOCOL.test(typed) ? `https://${typed}` : typed
  if (!candidate) return ''

  try {
    const url = new URL(candidate)
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(url.protocol) || !url.hostname) return ''
    return candidate
  } catch {
    return ''
  }
}

export function isSafeExternalUrl(value: string): boolean {
  return getSafeExternalUrl(value).length > 0
}
