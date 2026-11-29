import { BufferedAudioClip } from './BufferedAudioClip.ts'

/** Owns the page audio device and decoded samples reused across scenes and sessions. */
export class DecodedAudioCache {
  private context?: AudioContext
  private readonly buffers = new Map<string, AudioBuffer>()
  private readonly pending = new Map<string, Promise<void>>()

  /** @returns {AudioContext} Lazily creates the single device shared by all decoded voices. */
  private device(): AudioContext {
    return this.context ??= new AudioContext()
  }

  /** @returns {void} Requests device authorization inside the current user gesture. */
  unlock(): void {
    void this.device().resume().catch(() => { /* A later user gesture retries authorization. */ })
  }

  /**
   * Decode foreground bytes once, retaining them independently of Phaser scene caches.
   * @param {string} path - Authored sound path shared with playback.
   * @param {ArrayBuffer} data - Complete file bytes; copied because decoding detaches input.
   * @returns {Promise<void>} Resolves only when first playback can use prepared samples.
   */
  prepare(path: string, data: ArrayBuffer): Promise<void> {
    if (this.buffers.has(path)) return Promise.resolve()
    const existing = this.pending.get(path)
    if (existing) return existing

    const decoding = this.device().decodeAudioData(data.slice(0)).then(buffer => {
      this.buffers.set(path, buffer)
    }).finally(() => this.pending.delete(path))
    this.pending.set(path, decoding)
    return decoding
  }

  /**
   * Create a voice without downloading or decoding again.
   * @param {string} path - Authored path identifying prepared samples.
   * @returns {BufferedAudioClip | undefined} New independent voice, or streaming fallback signal.
   */
  create(path: string): BufferedAudioClip | undefined {
    const buffer = this.buffers.get(path)
    return buffer ? new BufferedAudioClip(this.device(), buffer) : undefined
  }
}

// Samples and the device belong to the page, so restarting a session reuses preparation.
export const decodedAudioCache = new DecodedAudioCache()
