/* global self, manifest, warmupOptions, AssetCache, assetRange */
const assets = new AssetCache(self.registration.scope, manifest, warmupOptions)
let warming
const progressPorts = new Set()
let progress = { active: false, completed: 0, total: 0, failed: 0 }

/** @returns {void} Publish successful asset counts to every tab observing the shared job. */
function reportProgress() {
  for (const port of progressPorts) {
    port.postMessage(progress)
    if (!progress.active) port.close()
  }
  if (!progress.active) progressPorts.clear()
}

/**
 * Populate remaining files with bounded concurrency after the first world is playable.
 * @param {{concurrency: number, timeoutMs: number}} options - Authored download settings.
 * @returns {Promise<void>} Settles independently of game startup; each failure is retryable.
 */
async function warm(options) {
  const urls = [...assets.entries.keys()]
  progress = { active: true, completed: 0, total: urls.length, failed: 0 }
  reportProgress()
  let next = 0
  /** @returns {Promise<void>} Drain one queue lane without failing the whole job. */
  async function lane() {
    while (next < urls.length) {
      try {
        const response = await assets.read(urls[next++], 'low')
        if (response.ok) progress.completed++
        else progress.failed++
      } catch { progress.failed++ }
      reportProgress()
    }
  }
  await Promise.all(Array.from({ length: options.concurrency }, lane))
  progress.active = false
  reportProgress()
}

/**
 * Resolve a known resource, including browser audio range requests.
 * @param {Request} request - Same-origin game GET request.
 * @param {string} url - Canonical manifest URL.
 * @returns {Promise<Response>} Cached complete/partial response or normal network fallback.
 */
async function respond(request, url) {
  try {
    const response = await assets.read(url)
    const range = request.headers.get('Range')
    return range ? await assetRange(response, range) ?? fetch(request) : response
  } catch { return fetch(request) }
}

// Do not skip waiting: running tabs must retain a consistent HTML/asset deployment.
self.addEventListener('install', event => {
  const shell = [...assets.entries.keys()].filter(url => /\.(html|js|css)$/.test(url))
  event.waitUntil(Promise.all(shell.map(async url => {
    const response = await assets.read(url, 'low')
    if (!response.ok) throw new Error(`Shell unavailable: ${url}`)
  })))
})
self.addEventListener('activate', event => {
  event.waitUntil(assets.prune().then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  let url = event.request.url
  if (event.request.mode === 'navigate') {
    const destination = new URL(url)
    if (destination.pathname !== new URL(self.registration.scope).pathname
      && destination.pathname !== new URL('index.html', self.registration.scope).pathname) return
    url = new URL('index.html', self.registration.scope).href
  }
  if (assets.entries.has(url)) event.respondWith(respond(event.request, url))
})
self.addEventListener('message', event => {
  if (event.data?.type !== 'warm-assets') return
  const { concurrency, timeoutMs } = event.data
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8
    || !Number.isFinite(timeoutMs) || timeoutMs <= 0) return
  const port = event.ports?.[0]
  if (port) progressPorts.add(port)
  if (!warming) warming = warm({ concurrency, timeoutMs }).finally(() => { warming = undefined })
  else port?.postMessage(progress)
  event.waitUntil(warming)
})
