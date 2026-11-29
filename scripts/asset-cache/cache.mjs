/* global caches */

/** Owns revision-keyed responses and deduplicates simultaneous foreground/background requests. */
export class AssetCache {
  /**
   * @param {string} scope - Absolute app scope; isolates apps hosted on the same origin.
   * @param {Record<string, string>} revisions - Deployment URLs and content hashes.
   * @param {{timeoutMs: number}} options - Authored per-file download timeout.
   */
  constructor(scope, revisions, options) {
    this.name = `soil-assets:${scope}`
    this.entries = new Map(Object.entries(revisions).map(([path, revision]) => {
      const url = new URL(path, scope).href
      const key = new URL(url)
      key.searchParams.set('__revision', revision)
      return [url, key.href]
    }))
    this.pending = new Map()
    this.options = options
  }

  /**
   * Reuse a complete cached response or fetch the deployment's exact resource once.
   * @param {string} url - Manifest resource URL.
   * @param {'auto' | 'low'} [priority='auto'] - Foreground or background fetch priority.
   * @returns {Promise<Response>} Independent response body for each consumer.
   */
  async read(url, priority = 'auto') {
    try {
      const cache = await caches.open(this.name)
      const cached = await cache.match(this.entries.get(url))
      if (cached) return cached
    } catch { /* Storage denial must not prevent normal network loading. */ }
    if (!this.pending.has(url)) {
      this.pending.set(url, this.download(url, priority).finally(() => this.pending.delete(url)))
    }
    return (await this.pending.get(url)).clone()
  }

  /**
   * Revalidate stable public URLs; never store failed, partial or redirected responses.
   * @param {string} url - Canonical deployed file URL.
   * @param {'auto' | 'low'} priority - Preserve priority for foreground asset misses.
   * @returns {Promise<Response>} Network response even when persistent storage is unavailable.
   */
  async download(url, priority) {
    const response = await fetch(url, { cache: 'no-cache', priority,
      signal: AbortSignal.timeout(this.options.timeoutMs) })
    if (response.status === 200 && !response.redirected) {
      try {
        const cache = await caches.open(this.name)
        await cache.put(this.entries.get(url), response.clone())
      } catch { /* Quota exhaustion leaves the response available to the game. */ }
    }
    return response
  }

  /**
   * Remove obsolete revisions only once the previous worker has no controlled tabs.
   * @returns {Promise<void>} Retains unchanged resources across deployments.
   */
  async prune() {
    try {
      const cache = await caches.open(this.name)
      const keep = new Set(this.entries.values())
      for (const key of await cache.keys()) {
        if (!keep.has(key.url)) await cache.delete(key)
      }
    } catch { /* Cache maintenance is optional when storage is unavailable. */ }
  }
}
