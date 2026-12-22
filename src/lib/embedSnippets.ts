import type { Resume } from '../types/resume'
import { createPortableResumeUrl, encodeResumeForUrl } from './utils'

interface EmbedArtifacts {
  portableUrl: string
  iframeSnippet: string
  sdkSnippet: string
  reactSnippet: string
  integrationPack: string
}

interface EmbedBuildOptions {
  iframeHeight: number
  showDownload: boolean
}

function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '')
  if (!trimmed) return ''

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    return new URL(withProtocol).origin
  } catch {
    return ''
  }
}

/** Where the links point: a configured address, or the site the builder runs on. */
export function getEmbedOrigin(): string {
  return normalizeBaseUrl((import.meta.env.VITE_PUBLIC_BASE_URL as string | undefined) ?? '') || window.location.origin
}

/** Everything a person can paste into their own site, for one CV. */
export function buildEmbedArtifacts(origin: string, resume: Resume, options: EmbedBuildOptions): EmbedArtifacts {
  const encoded = encodeResumeForUrl(resume)
  const portableUrl = createPortableResumeUrl(origin, encoded, options.showDownload)
  const sdkPayload = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const paddedSdkPayload = sdkPayload + '='.repeat((4 - (sdkPayload.length % 4)) % 4)
  const sdkResumeData = `JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('${paddedSdkPayload}'), function (character) { return character.charCodeAt(0) })))`
  const sdkUrl = `${origin}/sdk.js?v=2`
  const iframeSnippet = `<iframe src="${portableUrl}" width="100%" height="${options.iframeHeight}" frameborder="0" loading="lazy" title="Resume"></iframe>`
  const sdkSnippet = `<script src="${sdkUrl}"></script>\n<div id="resume-container"></div>\n<script>\n  CVEmbed.render({\n    target: '#resume-container',\n    baseUrl: '${origin}',\n    resumeData: ${sdkResumeData},\n    height: ${options.iframeHeight},\n    options: {\n      showDownload: ${options.showDownload ? 'true' : 'false'},\n      autoHeight: true\n    },\n    events: {\n      onReady: () => console.log('resume loaded'),\n      onHeightChange: ({ height }) => console.log('resized to', height)\n    }\n  });\n</script>`
  const reactSnippet = `<iframe src="${portableUrl}" style={{ width: '100%', height: '${options.iframeHeight}px', border: 0 }} loading="lazy" title="Resume" />`
  const integrationPack = [
    'CV-Embed Integration Pack v2',
    '',
    `Embed URL:\n${portableUrl}`,
    '',
    `iframe:\n${iframeSnippet}`,
    '',
    `React iframe:\n${reactSnippet}`,
    '',
    `SDK:\n${sdkSnippet}`,
  ].join('\n')
  return { portableUrl, iframeSnippet, sdkSnippet, reactSnippet, integrationPack }
}

/** Shortens the encoded CV inside a link or snippet, so the code around it can be read. */
export function shortenEmbeddedData(code: string): string {
  return code.replace(/[\w+/=-]{80,}/g, (data) => `${data.slice(0, 24)}…`)
}
