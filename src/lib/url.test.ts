import { describe, expect, it } from 'vitest'
import { getSafeExternalUrl, isSafeExternalUrl } from './url'

describe('resume URL safety', () => {
  it.each([
    'https://example.com/path',
    'http://example.com',
    '  https://example.com/path  ',
  ])('allows web URLs: %s', (value) => {
    expect(isSafeExternalUrl(value)).toBe(true)
    expect(getSafeExternalUrl(value)).toBe(value.trim())
  })

  it.each([
    ['linkedin.com/in/me', 'https://linkedin.com/in/me'],
    [' www.example.co.uk ', 'https://www.example.co.uk'],
    ['github.com?tab=repositories', 'https://github.com?tab=repositories'],
  ])('completes an address typed without https: %s', (value, url) => {
    expect(getSafeExternalUrl(value)).toBe(url)
  })

  it.each([
    'javascript:alert(1)',
    'javascript:example.com/alert(1)',
    'data:text/html,hello',
    'file:///etc/passwd',
    'mailto:test@example.com',
    'not a url',
    'me@example.com',
    'example',
    'example.com is mine',
    '//example.com',
    '-example.com',
  ])('rejects non-web URL: %s', (value) => {
    expect(getSafeExternalUrl(value)).toBe('')
  })
})
