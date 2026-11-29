import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assetCachePlugin } from './scripts/asset-cache/plugin.mjs'

/**
 * Discover public resources using the same stable paths consumed by scene and UI loaders.
 * @returns {string[]} Paths relative to public/, including nested static resources.
 */
function publicAssetPaths(): string[] {
  const directory = fileURLToPath(new URL('./public/assets/', import.meta.url))
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
    .map(entry => `assets/${relative(directory, join(entry.parentPath, entry.name))
      .replaceAll('\\', '/')}`)
    .sort()
}

// https://vite.dev/config/
export default defineConfig({
  define: { __PUBLIC_ASSET_PATHS__: JSON.stringify(publicAssetPaths()) },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    assetCachePlugin(),
  ],
})
