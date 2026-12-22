import { describe, expect, it } from 'vitest'
import { buildEmbedArtifacts, shortenEmbeddedData } from './embedSnippets'
import { decodeResumeFromUrl, normalizeResume } from './utils'

const origin = 'https://cv.example.com'
const options = { iframeHeight: 900, showDownload: false }

describe('embed snippets', () => {
  it('put nothing the person typed into the HTML as it is', () => {
    const resume = normalizeResume({ basics: { name: `"></iframe></script><img src=x onerror=alert(1)>'` } })
    const { iframeSnippet, sdkSnippet, reactSnippet } = buildEmbedArtifacts(origin, resume, options)
    for (const snippet of [iframeSnippet, sdkSnippet, reactSnippet]) expect(snippet).not.toContain('onerror')
    expect(sdkSnippet.match(/<\/script>/g)).toHaveLength(2)
  })

  it('carry the whole CV, in any script', () => {
    const resume = normalizeResume({ basics: { name: 'रौनक Łukasz 李' } })
    const { portableUrl, sdkSnippet } = buildEmbedArtifacts(origin, resume, options)
    expect(decodeResumeFromUrl(portableUrl.split('#data=')[1])?.basics.name).toBe('रौनक Łukasz 李')

    // Runs the expression the way the other site would.
    const expression = sdkSnippet.match(/resumeData: (.*),\n/)![1]
    const decoded = new Function(`return ${expression}`)() as { basics: { name: string } }
    expect(decoded.basics.name).toBe('रौनक Łukasz 李')
  })

  it('can be shortened for reading', () => {
    const { iframeSnippet } = buildEmbedArtifacts(origin, normalizeResume({}), options)
    const short = shortenEmbeddedData(iframeSnippet)
    expect(short.length).toBeLessThan(260)
    expect(short).toContain('height="900"')
  })
})
