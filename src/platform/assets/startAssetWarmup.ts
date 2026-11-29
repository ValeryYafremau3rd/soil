import settings from '../../content/settings.json'
import { downloadAsset, warmAssetCache } from './warmAssetCache'
import { ImagePreloader } from './ImagePreloader'
import { registerAssetWorker } from './registerAssetWorker'
import type { AssetLoadingSnapshot } from '../../app/contracts/presentation/loading'
import { audioAssetUrls } from '../audio/audioAssets'

declare const __PUBLIC_ASSET_PATHS__: readonly string[]
let started = false
const images = new ImagePreloader()

/**
 * Warm images in the browser image cache and other files in the HTTP cache.
 * @param {string} url - Original static resource URL used by foreground loaders.
 * @param {AbortSignal} signal - Page cancellation combined with the request timeout.
 * @returns {Promise<void>} Resolves when this resource is ready for reuse.
 */
function download(url: string, signal: AbortSignal): Promise<void> {
  return /\.(png|jpe?g|gif|webp|svg|avif|ico)$/i.test(url)
    ? images.download(url, signal) : downloadAsset(url, signal)
}

/**
 * Cache static files after the first playable world, preferring persistent worker storage.
 * @param {(progress: AssetLoadingSnapshot) => void} [report] - Page-owned background progress.
 * @returns {void} Starts one page-wide job; session restarts reuse the warmed browser cache.
 */
export function startAssetWarmup(report?: (progress: AssetLoadingSnapshot) => void): void {
  if (started) return

  started = true
  const controller = new AbortController()
  /**
   * Cancel requests when the document leaves; no session owns this shared cache job.
   * @returns {void} Stops active downloads and prevents queued resources from starting.
   */
  const stop = (): void => controller.abort()
  window.addEventListener('pagehide', stop, { once: true })

  /**
   * Yield startup rendering, then download all discovered static files in the background.
   * @returns {Promise<void>} Leaves scene and audio loaders independent of cache warming.
   */
  const start = async (): Promise<void> => {
    if (await registerAssetWorker(settings.assetPreload, report) || controller.signal.aborted) return

    const publicUrls = __PUBLIC_ASSET_PATHS__.map(path => `${import.meta.env.BASE_URL}${path}`)
    const audioUrls = audioAssetUrls()
    // Interleave large soundtracks with images so both kinds start warming immediately.
    const urls = Array.from({ length: Math.max(publicUrls.length, audioUrls.length) },
      (_, index) => [publicUrls[index], audioUrls[index]].filter(Boolean)).flat()
    void warmAssetCache(urls, settings.assetPreload, controller.signal, download, report)
  }
  requestAnimationFrame(() => { void start() })
}
