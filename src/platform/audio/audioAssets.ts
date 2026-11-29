const assets = import.meta.glob('/src/sounds/**/*.{mp3,wav}', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>

/**
 * Resolve the same emitted URL for scene preloading, background caching and playback.
 * @param {string} path - Authored audio path relative to src/sounds.
 * @returns {string} Public audio URL; throws when an authored sound is missing.
 */
export function audioAssetUrl(path: string): string {
  const url = assets[`/src/sounds/${path}`]
  if (!url) throw new Error(`audio.json: missing sound ${path}`)
  return url
}

/**
 * Discover all audio resources for page-wide background caching.
 * @returns {readonly string[]} Emitted URLs shared with browser playback.
 */
export function audioAssetUrls(): readonly string[] {
  return Object.values(assets)
}
