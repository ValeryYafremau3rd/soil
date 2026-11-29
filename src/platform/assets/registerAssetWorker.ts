import type { AssetLoadingSnapshot } from '../../app/contracts/presentation/loading'
import { startWorkerWarmup } from './progress/startWorkerWarmup'

/** Authored bounds for background worker requests. */
interface WorkerWarmupOptions {
  concurrency: number
  timeoutMs: number
}

/**
 * Register production caching without requiring it for gameplay or native web views.
 * @param {WorkerWarmupOptions} options - Background concurrency and per-file timeout.
 * @param {(progress: AssetLoadingSnapshot) => void} [report] - Receives worker asset counts.
 * @returns {Promise<boolean>} Whether an active worker accepted the background job.
 */
export async function registerAssetWorker(
  options: WorkerWarmupOptions,
  report?: (progress: AssetLoadingSnapshot) => void,
): Promise<boolean> {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) {
    return false
  }

  try {
    const registration = await navigator.serviceWorker.register(
      `${import.meta.env.BASE_URL}service-worker.js`,
      { scope: import.meta.env.BASE_URL, updateViaCache: 'none' },
    )
    const worker = await activeWorker(registration)
    if (worker) startWorkerWarmup(worker, options, report)
    return Boolean(worker)
  } catch {
    // Unsupported hosting, denied storage and registration failures retain HTTP-cache warmup.
    return false
  }
}

/**
 * Wait for the first installation; updates keep the existing active worker for running tabs.
 * @param {ServiceWorkerRegistration} registration - App-scoped browser registration.
 * @returns {Promise<ServiceWorker | null>} Active worker, or null after an installation failure.
 */
function activeWorker(registration: ServiceWorkerRegistration): Promise<ServiceWorker | null> {
  if (registration.active) return Promise.resolve(registration.active)

  const worker = registration.installing ?? registration.waiting
  if (!worker) return Promise.resolve(null)

  return new Promise(resolve => {
    /** @returns {void} Resolve activation or failure and release the installation listener. */
    const changed = (): void => {
      if (worker.state !== 'activated' && worker.state !== 'redundant') return

      worker.removeEventListener('statechange', changed)
      resolve(worker.state === 'activated' ? worker : null)
    }
    worker.addEventListener('statechange', changed)
    changed()
  })
}

