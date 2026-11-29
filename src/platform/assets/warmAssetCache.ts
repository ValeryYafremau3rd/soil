import type { AssetLoadingSnapshot } from '../../app/contracts/presentation/loading'

/** Browser download capability used without depending on Vite asset discovery. */
export type AssetDownload = (url: string, signal: AbortSignal) => Promise<void>

/** Controls background request concurrency and recovery from stalled downloads. */
export interface AssetWarmupOptions {
  concurrency: number
  timeoutMs: number
}

/**
 * Download one resource into the HTTP cache without retaining its bytes in JS memory.
 * @param {string} url - Same-origin image, audio or other static resource URL.
 * @param {AbortSignal} signal - Cancels a stalled request or a departing page.
 * @returns {Promise<void>} Resolves after the complete response has been consumed.
 */
export async function downloadAsset(url: string, signal: AbortSignal): Promise<void> {
  const response = await fetch(url, { signal, cache: 'force-cache', priority: 'low' })
  if (!response.ok) throw new Error(`Asset preload failed: ${response.status} ${url}`)

  await response.arrayBuffer()
}

/**
 * Warm unique assets with bounded parallelism; failures never prevent later downloads.
 * @param {readonly string[]} urls - Resources to cache, in background loading order.
 * @param {AssetWarmupOptions} options - Concurrent request limit and timeout in milliseconds.
 * @param {AbortSignal} signal - Stops queued and active work when the page leaves.
 * @param {AssetDownload} download - Browser downloader; injectable for failure verification.
 * @param {(progress: AssetLoadingSnapshot) => void} [report] - Observes equal-weight file counts.
 * @returns {Promise<void>} Settles once all resources were attempted or work was cancelled.
 */
export async function warmAssetCache(
  urls: readonly string[],
  options: AssetWarmupOptions,
  signal: AbortSignal,
  download: AssetDownload = downloadAsset,
  report?: (progress: AssetLoadingSnapshot) => void,
): Promise<void> {
  const queue = [...new Set(urls)]
  let next = 0
  let completed = 0
  let failed = 0
  /**
   * Publish successful counts independently of failed or cancelled requests.
   * @param {boolean} active - Whether background work remains in progress.
   * @returns {void} Reports the shared queue's latest snapshot.
   */
  const publish = (active: boolean): void => report?.({
    active, completed, failed, total: queue.length,
  })
  publish(queue.length > 0)

  /**
   * Drain a shared queue without letting a failed or stalled file stop this worker.
   * @returns {Promise<void>} Resolves when no queued work remains or the page leaves.
   */
  const work = async (): Promise<void> => {
    while (!signal.aborted && next < queue.length) {
      const url = queue[next++]
      const timeout = AbortSignal.timeout(options.timeoutMs)
      try {
        await download(url, AbortSignal.any([signal, timeout]))
        completed++
      } catch {
        failed++
        // Foreground loaders retain normal error handling and retry failed assets on demand.
      }
      publish(!signal.aborted)
    }
  }

  await Promise.all(Array.from({ length: options.concurrency }, work))
  publish(false)
}

