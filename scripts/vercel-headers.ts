import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

interface VercelConfig {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
}

/**
 * Makes `vite preview` answer the way the live site does: the headers in
 * `vercel.json`, and a 404 for a build file that is gone. The browser tests run
 * against it, so a policy that breaks the app fails there and not in production.
 */
export function vercelHeaders(): Plugin {
  return {
    name: 'vercel-headers',
    configurePreviewServer(server) {
      const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig
      const rules = headers.map((rule) => ({ match: new RegExp(`^${rule.source}$`), headers: rule.headers }))

      server.middlewares.use((request, response, next) => {
        const { pathname } = new URL(request.url ?? '/', 'http://localhost')
        for (const rule of rules) {
          if (!rule.match.test(pathname)) continue
          for (const { key, value } of rule.headers) response.setHeader(key, value)
        }
        if (pathname.startsWith('/assets/') && !existsSync(join(server.config.build.outDir, pathname))) {
          response.statusCode = 404
          response.end('Not found')
          return
        }
        next()
      })
    },
  }
}
