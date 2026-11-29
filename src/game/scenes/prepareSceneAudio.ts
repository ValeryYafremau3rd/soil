import type { AudioConfig } from '../../app/contracts/presentation/audio'
import { decodedAudioCache } from '../../platform/audio/DecodedAudioCache'

/**
 * Prepare the actual playback samples from the scene's completed foreground downloads.
 * @param {{ get(key: string): ArrayBuffer }} cache - Phaser binary file cache.
 * @param {AudioConfig} config - Tracks required before the first playable frame.
 * @returns {Promise<void>} Resolves after all required tracks are decoded; rejects corrupt audio.
 */
export async function prepareSceneAudio(
  cache: { get(key: string): ArrayBuffer },
  config: AudioConfig,
): Promise<void> {
  const paths = new Set(config.startupTracks.map(id => config.tracks[id].path))
  await Promise.all([...paths].map(path =>
    decodedAudioCache.prepare(path, cache.get(`scene-audio:${path}`))))
}
