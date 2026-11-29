import type { AudioConfig, AudioPlayback } from '../app/contracts/presentation/audio'

import { audioAssetUrl } from './audio/audioAssets'
import { decodedAudioCache } from './audio/DecodedAudioCache'
import type { AudioClip } from './audio/BufferedAudioClip'

/** Browser policy may block autoplay; retry active loops on the next user gesture. */
export class BrowserAudio implements AudioPlayback {
  private muted = false

  /**
   * Set muted.
   * @param {boolean} muted - The muted supplied to this operation.
   * @returns {void} Completes the operation without returning a value.
   */
  setMuted(muted: boolean): void {
    this.muted = muted

    for (const audio of [...this.loops.values(), ...this.effects]) audio.muted = muted
  }
  private readonly loops = new Map<string, AudioClip>()
  private readonly effects = new Set<AudioClip>()
  private readonly effectTimers = new Map<AudioClip, ReturnType<typeof setTimeout>>()
  private uiEffect?: AudioClip
  private readonly config: AudioConfig

  /**
   * Initialize the BrowserAudio instance and its collaborators.
   * @param {AudioConfig} config - Configuration consumed by this operation.
   * @returns {BrowserAudio} The initialized instance.
   */
  constructor(config: AudioConfig) {
    this.config = config

    for (const { path } of Object.values(config.tracks)) {
      audioAssetUrl(path)
    }

    document.addEventListener('pointerdown', this.unlock)
    document.addEventListener('keydown', this.unlock)
  }

  /**
   * Perform create for BrowserAudio.
   * @param {string} id - The id supplied to this operation.
   * @param {number} volume - The volume supplied to this operation.
   * @returns {AudioClip} The result described by the TypeScript return signature.
   */
  private create(id: string, volume: number): AudioClip {
    const path = this.config.tracks[id].path
    const audio = decodedAudioCache.create(path) ?? new Audio(audioAssetUrl(path))
    audio.volume = volume
    audio.muted = this.muted

    return audio
  }

  /**
   * Perform start for BrowserAudio.
   * @param {AudioClip} audio - The audio supplied to this operation.
   * @returns {void} Completes the operation without returning a value.
   */
  private start(audio: AudioClip): void {
    void audio.play().catch(() => { /* Retry loops after a user gesture. */ })
  }

  /**
   * Perform unlock for BrowserAudio.
   * @returns {void} Completes the operation without returning a value.
   */
  private unlock = (): void => {
    decodedAudioCache.unlock()
    for (const audio of this.loops.values()) if (audio.paused) this.start(audio)
  }

  /**
   * Play an effect, replacing prior feedback for menu and configured action cues.
   * @param {string} id - Authored track ID; configured UI replacements share one feedback channel.
   * @param {number} volume - Final playback gain from zero to one.
   * @returns {void} Leaves unrelated one-shot effects and music loops playing.
   */
  play(id: string, volume: number): void {
    const feedback = id === this.config.events.ui
      || this.config.uiReplacements.some(event => this.config.events[event] === id)
    if (feedback) this.stopUiEffect()

    const audio = this.create(id, volume)
    this.effects.add(audio)
    if (feedback) this.uiEffect = audio

    /**
     * Forget a finished or rejected clip without clearing a newer UI replacement.
     * @returns {void} Releases only this clip's ownership of active effect state.
     */
    const release = () => {
      this.clearEffectTimer(audio)
      this.effects.delete(audio)
      if (this.uiEffect === audio) this.uiEffect = undefined
    }
    audio.onended = release
    audio.onerror = release
    void audio.play().then(() => this.limitEffect(audio, id, release)).catch(release)
  }

  /**
   * Limit an accepted one-shot without shortening the track when it is used as a loop.
   * @param {AudioClip} audio - Effect whose playback promise has resolved.
   * @param {string} id - Authored track containing the optional duration limit.
   * @param {() => void} release - Removes this effect after its playback stops.
   * @returns {void} Owns a timer only while the effect remains active.
   */
  private limitEffect(audio: AudioClip, id: string, release: () => void): void {
    const duration = this.config.tracks[id].durationMs
    if (duration === undefined || !this.effects.has(audio)) return

    this.effectTimers.set(audio, setTimeout(() => {
      audio.pause()
      release()
    }, duration))
  }

  /**
   * Cancel an effect's playback limit on completion, replacement or disposal.
   * @param {AudioClip} audio - Effect whose timer is no longer needed.
   * @returns {void} Prevents stale timers from touching stopped audio elements.
   */
  private clearEffectTimer(audio: AudioClip): void {
    clearTimeout(this.effectTimers.get(audio))
    this.effectTimers.delete(audio)
  }

  /**
   * Release the previous menu/action feedback before its replacement starts.
   * @returns {void} Cancels playback and excludes the old clip from active effects.
   */
  private stopUiEffect(): void {
    const audio = this.uiEffect
    if (!audio) return

    this.uiEffect = undefined
    this.clearEffectTimer(audio)
    this.effects.delete(audio)
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }

  /**
   * Perform mix for BrowserAudio.
   * @param {ReadonlyMap<string, number>} tracks - The tracks supplied to this operation.
   * @returns {void} Completes the operation without returning a value.
   */
  mix(tracks: ReadonlyMap<string, number>): void {
    for (const [id, audio] of this.loops) if (!tracks.has(id)) {
      audio.pause()
      this.loops.delete(id)
    }

    for (const [id, volume] of tracks) {
      // A silent layer is still active; attenuation must not reset its playback.
      const existing = this.loops.get(id)
      if (existing) {
        existing.volume = volume
        continue
      }

      const audio = this.create(id, volume)
      audio.loop = true
      this.loops.set(id, audio)
      this.start(audio)
    }
  }

  /**
   * Stop and release effects when gameplay yields to the ending soundtrack.
   * @returns {void} Leaves active music loops intact.
   */
  stopEffects(): void {
    this.uiEffect = undefined
    for (const audio of this.effects) {
      this.clearEffectTimer(audio)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    this.effects.clear()
  }

  /**
   * Perform dispose for BrowserAudio.
   * @returns {void} Completes the operation without returning a value.
   */
  dispose(): void {
    this.uiEffect = undefined
    document.removeEventListener('pointerdown', this.unlock)
    document.removeEventListener('keydown', this.unlock)

    for (const audio of [...this.loops.values(), ...this.effects]) {
      this.clearEffectTimer(audio)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }

    this.loops.clear()
    this.effects.clear()
  }
}
