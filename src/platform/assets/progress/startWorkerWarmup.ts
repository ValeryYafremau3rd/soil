import type { AssetLoadingSnapshot } from '../../../app/contracts/presentation/loading'
import type { AssetWarmupOptions } from '../warmAssetCache'

/**
 * Observe one worker warmup job through a private progress message channel.
 * @param {ServiceWorker} worker - Active cache worker for the running deployment.
 * @param {AssetWarmupOptions} options - Authored concurrency and timeout bounds.
 * @param {(progress: AssetLoadingSnapshot) => void} [report] - Page-owned progress publisher.
 * @returns {void} Closes the channel after completion or when the document leaves.
 */
export function startWorkerWarmup(
  worker: ServiceWorker,
  options: AssetWarmupOptions,
  report?: (progress: AssetLoadingSnapshot) => void,
): void {
  const channel = new MessageChannel()
  /** @returns {void} Releases progress listeners without stopping shared worker caching. */
  const close = (): void => {
    channel.port1.close()
    window.removeEventListener('pagehide', close)
  }
  channel.port1.onmessage = ({ data }: MessageEvent<AssetLoadingSnapshot>) => {
    report?.(data)
    if (!data.active) close()
  }
  window.addEventListener('pagehide', close, { once: true })
  worker.postMessage({ type: 'warm-assets', ...options }, [channel.port2])
}
