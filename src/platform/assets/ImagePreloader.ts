/** Retains loaded browser images so UI and Phaser image requests can reuse them immediately. */
export class ImagePreloader {
  private readonly images = new Map<string, HTMLImageElement>()

  /**
   * Load an image through the same browser image cache used by visible elements.
   * @param {string} url - Canonical public image URL, including the configured base path.
   * @param {AbortSignal} signal - Cancels work when the page leaves or a request times out.
   * @returns {Promise<void>} Resolves on load; failed images are released for later retries.
   */
  download(url: string, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return Promise.reject(signal.reason)

    return new Promise((resolve, reject) => {
      const image = new Image()
      this.images.set(url, image)
      image.fetchPriority = 'low'
      image.decoding = 'async'

      /**
       * Settle this image and release event listeners on every completion path.
       * @param {unknown} error - Optional network or cancellation failure.
       * @returns {void} Retains successful images and releases failed resources.
       */
      const finish = (error?: unknown): void => {
        image.onload = null
        image.onerror = null
        signal.removeEventListener('abort', abort)
        if (error) {
          this.images.delete(url)
          image.removeAttribute('src')
          reject(error)
        } else resolve()
      }
      /**
       * Stop a background image request without cancelling a foreground loader.
       * @returns {void} Rejects this preload and removes its retained image.
       */
      const abort = (): void => finish(signal.reason)
      image.onload = () => finish()
      image.onerror = () => finish(new Error(`Image preload failed: ${url}`))
      signal.addEventListener('abort', abort, { once: true })
      image.src = url
    })
  }
}
