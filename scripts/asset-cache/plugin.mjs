import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * Fingerprint bytes independently of deployment IDs so unchanged files remain reusable.
 * @param {string | Uint8Array} bytes - Emitted or public file contents.
 * @returns {string} Content revision for a cache key.
 */
export function assetRevision(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

/**
 * Emit a dependency-free worker and a revision for every deployed game resource.
 * @returns {import('vite').Plugin} Production-only plugin using final bundle filenames.
 */
export function assetCachePlugin() {
  let config
  return {
    name: 'game-asset-cache', apply: 'build', enforce: 'post',
    /** @param {import('vite').ResolvedConfig} resolved - Final build paths and base URL. */
    configResolved(resolved) { config = resolved },
    /** @param {unknown} _options - Output options. @param {object} bundle - Final output files. */
    generateBundle(_options, bundle) {
      const manifest = publicRevisions(config.publicDir)
      for (const [path, output] of Object.entries(bundle)) {
        if (!path.endsWith('.map')) {
          manifest[path] = assetRevision(output.type === 'chunk' ? output.code : output.source)
        }
      }
      const runtime = ['cache', 'range', 'worker'].map(name => readFileSync(
        new URL(`./${name}.mjs`, import.meta.url), 'utf8').replace(/^export /gm, '')).join('\n')
      const options = JSON.parse(readFileSync(join(config.root,
        'src/content/settings.json'), 'utf8')).assetPreload
      this.emitFile({ type: 'asset', fileName: 'service-worker.js', source:
        `const manifest = ${JSON.stringify(manifest)};\n`
        + `const warmupOptions = ${JSON.stringify(options)};\n${runtime}` })
    },
  }
}

/**
 * Include public files as well as Vite's hashed imports without changing authored paths.
 * @param {string} directory - Vite public directory.
 * @returns {Record<string, string>} Relative public URLs and their content hashes.
 */
function publicRevisions(directory) {
  return Object.fromEntries(readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
    .map(entry => {
      const path = join(entry.parentPath, entry.name)
      return [relative(directory, path).replaceAll('\\', '/'), assetRevision(readFileSync(path))]
    }))
}
