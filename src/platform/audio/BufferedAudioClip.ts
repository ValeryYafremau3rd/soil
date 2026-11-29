/** Playback surface shared by decoded clips and browser streaming audio. */
export type AudioClip = BufferedAudioClip | HTMLAudioElement

/** Owns one decoded sound voice and its gain node until playback ends or stops. */
export class BufferedAudioClip {
  loop = false
  paused = true
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  private source?: AudioBufferSourceNode
  private readonly gain: GainNode
  private readonly context: AudioContext
  private readonly buffer: AudioBuffer
  private level = 1
  private silent = false
  private generation = 0

  /**
   * Initialize an independent voice over a shared decoded buffer.
   * @param {AudioContext} context - Page audio device and playback clock.
   * @param {AudioBuffer} buffer - Already decoded samples; playback needs no network request.
   */
  constructor(context: AudioContext, buffer: AudioBuffer) {
    this.context = context
    this.buffer = buffer
    this.gain = context.createGain()
  }

  /** @returns {number} Configured gain before mute attenuation. */
  get volume(): number {
    return this.level
  }

  /** @param {number} value - Gain applied immediately to this voice. */
  set volume(value: number) {
    this.level = value
    this.gain.gain.value = this.silent ? 0 : value
  }

  /** @returns {boolean} Whether this voice is silenced without stopping its clock. */
  get muted(): boolean {
    return this.silent
  }

  /** @param {boolean} value - Whether to silence this voice. */
  set muted(value: boolean) {
    this.silent = value
    this.gain.gain.value = value ? 0 : this.level
  }

  /**
   * Start prepared samples immediately after browser gesture authorization.
   * @returns {Promise<void>} Rejects when browser policy still suspends the audio device.
   */
  async play(): Promise<void> {
    if (!this.paused) return
    const generation = this.generation
    await this.context.resume()
    if (generation !== this.generation) return
    if (this.context.state !== 'running') throw new Error('Audio device is suspended')
    if (!this.paused) return

    const source = this.context.createBufferSource()
    source.buffer = this.buffer
    source.loop = this.loop
    source.connect(this.gain)
    this.gain.connect(this.context.destination)
    this.source = source
    this.paused = false
    /**
     * Release this voice after its samples finish naturally.
     * @returns {void} Disconnects resources before notifying the playback owner.
     */
    source.onended = () => {
      this.pause()
      this.onended?.()
    }
    source.start()
  }

  /** @returns {void} Stops this voice and disconnects its audio graph. */
  pause(): void {
    this.generation++
    this.paused = true
    if (!this.source) return
    this.source.onended = null
    this.source.stop()
    this.source.disconnect()
    this.source = undefined
    this.gain.disconnect()
  }

  /**
   * Match browser audio cleanup without discarding the shared decoded buffer.
   * @param {string} name - Browser attribute being removed by the common cleanup path.
   * @returns {void} Resources remain owned by pause and the page buffer cache.
   */
  removeAttribute(name: string): void {
    if (name === 'src') this.pause()
  }

  /** @returns {void} Decoded samples are already loaded and require no media reload. */
  load(): void { /* Browser streaming cleanup is unnecessary for decoded samples. */ }
}
