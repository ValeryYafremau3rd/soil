import type { AudioConfig } from '../../../contracts/presentation/audio.ts'

/**
 * Validate audio against the supported rules.
 * @param {AudioConfig} config - Configuration consumed by this operation.
 * @param {readonly { id: string; }[]} locations - The locations supplied to this operation.
 * @returns {void} Completes the operation without returning a value.
 */
export function validateAudio(
  config: AudioConfig,
  locations: readonly {
    id: string
  }[]
): void {
  const references = [
    ...config.startupTracks,
    config.running,
    config.weatherAmbient.track,
    config.music.loading,
    config.music.ending,
    ...config.music.daytime,
    ...config.music.night,
    ...Object.values(config.events),
    ...Object.values(config.pursuit),
    ...Object.values(config.spotted),
    ...Object.values(config.locations).flat().map(mix => mix.track),
    ...config.nightAmbient.map(mix => mix.track)
  ]

  for (const track of references) if (!config.tracks[track]) throw new Error(`audio.json: unknown track ${track}`)

  const gameplayTracks = new Set([
    config.running, ...Object.values(config.events),
    ...Object.values(config.pursuit), ...Object.values(config.spotted),
  ])
  for (const track of gameplayTracks) {
    if (!config.startupTracks.includes(track)) {
      throw new Error(`audio.json.startupTracks: missing gameplay track ${track}`)
    }
  }

  for (const event of config.uiReplacements) {
    if (!config.events[event]) throw new Error(`audio.json.uiReplacements: unknown event ${event}`)
  }

  for (const location of Object.keys(config.locations)) {
    if (!locations.some(entry => entry.id === location)) throw new Error(`audio.json.locations.${location}: unknown location`)
  }
}
