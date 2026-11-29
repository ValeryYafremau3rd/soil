import type { AudioConfig } from '../../app/contracts/presentation/audio'

/** Cache and loader capabilities required to warm browser-played scene sounds. */
interface SceneAudioLoader {
  cache: { binary: { exists(key: string): boolean } }
  load: { binary(key: string, url: string): unknown }
}

/**
 * Include required gameplay sounds in the scene queue without starting audio playback.
 * @param {SceneAudioLoader} scene - Phaser binary cache and foreground file loader.
 * @param {AudioConfig} config - Authored startup track IDs and sound paths.
 * @param {(path: string) => string} resolveUrl - Browser playback's canonical audio URL resolver.
 * @returns {void} Queues each uncached sound once; scene creation waits for these files.
 */
export function preloadSceneAudio(
  scene: SceneAudioLoader,
  config: AudioConfig,
  resolveUrl: (path: string) => string,
): void {
  const paths = new Set(config.startupTracks.map(id => config.tracks[id].path))
  for (const path of paths) {
    const key = `scene-audio:${path}`
    if (!scene.cache.binary.exists(key)) scene.load.binary(key, resolveUrl(path))
  }
}
