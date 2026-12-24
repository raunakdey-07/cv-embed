import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build, type Plugin } from 'vite'
import { assertPublicSurface } from './assert-sdk-surface.ts'

/**
 * Host pages pay for every byte of this file. The limit leaves room for ordinary
 * changes and fails on the kind that is easy to miss, such as a dependency
 * update that pulls in a whole library again.
 */
const MAX_GZIP_BYTES = 12_000

/**
 * Bundles `sdk/` into the one script that host pages load, and refuses a bundle
 * that lost part of its public surface or grew too large.
 *
 * Minified, because every host page downloads it. No source map: hosts get
 * errors through `onError` with codes, not as throws from minified frames.
 */
export async function buildSdk(): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: 'warn',
    // Otherwise the example pages are copied along with it.
    publicDir: false,
    build: {
      lib: {
        entry: fileURLToPath(new URL('../sdk/index.ts', import.meta.url)),
        name: 'CVEmbed',
        formats: ['iife'],
        fileName: () => 'sdk.js',
      },
      minify: true,
      sourcemap: false,
      target: 'es2018',
      write: false,
      rolldownOptions: {
        output: {
          // Without this the minifier renames every internal function, so a stack
          // trace from inside the SDK reads `a` instead of `buildEmbedUrl`.
          keepNames: true,
          footer: 'CVEmbed = CVEmbed.CVEmbed;',
        },
      },
    },
  })

  const outputs = (Array.isArray(result) ? result : [result]).flatMap((one) => ('output' in one ? one.output : []))
  const chunk = outputs.find((entry) => entry.type === 'chunk')
  if (!chunk) throw new Error('The SDK build produced no script')

  const gzipBytes = gzipSync(chunk.code).length
  if (gzipBytes > MAX_GZIP_BYTES) {
    throw new Error(`sdk.js is ${gzipBytes} bytes gzipped, over the limit of ${MAX_GZIP_BYTES}`)
  }
  assertPublicSurface(chunk.code)
  return chunk.code
}

/**
 * Serves `/sdk.js` in development and adds it to every build.
 *
 * It is part of the Vite build, and not a command of its own, so there is no
 * second step to forget, for a person or for a dependency update.
 */
export function sdkScript(): Plugin {
  return {
    name: 'sdk-script',
    configureServer(server) {
      server.middlewares.use('/sdk.js', (_request, response, next) => {
        buildSdk().then((code) => {
          response.setHeader('Content-Type', 'text/javascript')
          response.end(code)
        }, next)
      })
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sdk.js', source: await buildSdk() })
    },
  }
}
