import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { PROTOCOL_VERSION, SDK_VERSION } from '../sdk/protocol.ts'
import { assertPublicSurface } from './assert-sdk-surface.ts'

const checkOnly = process.argv.includes('--check')

/**
 * Host pages pay for every byte of this file. The limit leaves room for ordinary
 * changes and fails on the kind that is easy to miss, such as a dependency
 * update that pulls in a whole library again.
 */
const MAX_GZIP_BYTES = 12_000

/**
 * Minified, because every host page downloads this file. No source map: it
 * would add several hundred kB to the repository to serve a debugging aid for a
 * four-member public surface, and the SDK types and protocol doc are the
 * debugging path. Errors reach hosts through `onError` with codes rather than
 * as throws from minified frames. Sizes are recorded in docs/PERFORMANCE.md.
 *
 * `keepNames` preserves function names in stack traces, which is what keeps a
 * minified SDK debuggable at all.
 */
const result = await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    lib: {
      entry: fileURLToPath(new URL('../sdk/index.ts', import.meta.url)),
      name: 'CVEmbed',
      formats: ['iife'],
      fileName: () => 'sdk.js',
    },
    minify: 'esbuild',
    // Without this the minifier renames every internal function, so a stack
    // trace from inside the SDK reads `a` instead of `buildEmbedUrl`.
    esbuild: { keepNames: true },
    sourcemap: false,
    target: 'es2018',
    write: false,
    rollupOptions: {
      output: {
        footer: 'CVEmbed = CVEmbed.CVEmbed;',
      },
    },
  },
})

const output = Array.isArray(result) ? result[0] : result
const chunk = output.output.find((entry) => entry.type === 'chunk')
if (!chunk) {
  throw new Error('SDK build produced no JavaScript chunk')
}

const gzipBytes = gzipSync(chunk.code).length
if (gzipBytes > MAX_GZIP_BYTES) {
  throw new Error(`public/sdk.js is ${gzipBytes} bytes gzipped, over the ${MAX_GZIP_BYTES} byte limit.`)
}

const targetPath = fileURLToPath(new URL('../public/sdk.js', import.meta.url))
const current = await readFile(targetPath, 'utf8').catch(() => '')

if (checkOnly) {
  if (current !== chunk.code) {
    throw new Error('public/sdk.js is stale. Run npm run build:sdk and commit the result.')
  }
  assertPublicSurface(current)
  console.log(`public/sdk.js matches the TypeScript SDK source (SDK ${SDK_VERSION}, protocol ${PROTOCOL_VERSION}, ${gzipBytes} bytes gzipped)`)
} else {
  assertPublicSurface(chunk.code)
  await writeFile(targetPath, chunk.code)
  console.log(`Wrote public/sdk.js from sdk/index.ts (SDK ${SDK_VERSION}, protocol ${PROTOCOL_VERSION}, ${gzipBytes} bytes gzipped)`)
}
