/** Coalesces menu feedback and lets a committed action replace its pending generic cue. */
export class UiAudioFeedback {
  private pending = false
  private generation = 0
  private timer?: ReturnType<typeof setTimeout>

  /**
   * Queue one ordinary menu cue after synchronous action handlers have committed.
   * @param {() => void} play - Plays feedback if no specific action replaces it.
   * @returns {void} Ignores duplicate cues from the same input task.
   */
  queue(play: () => void): void {
    if (this.pending) return

    this.hold()
    const generation = this.generation
    queueMicrotask(() => {
      if (generation === this.generation) play()
    })
  }

  /**
   * Prefer a committed action sound over pending or subsequent generic menu feedback.
   * @returns {void} Cancels a queued cue without delaying the action sound.
   */
  replace(): void {
    this.generation++
    // Release after already-queued Enter feedback, even if an earlier UI cue armed the guard.
    clearTimeout(this.timer)
    this.timer = undefined
    this.hold()
  }

  /**
   * Cancel feedback when the owning playback session detaches.
   * @returns {void} Invalidates queued work and clears the input-task timer.
   */
  clear(): void {
    this.generation++
    this.pending = false
    clearTimeout(this.timer)
    this.timer = undefined
  }

  /**
   * Keep the current input task from producing another generic cue.
   * @returns {void} Releases the coalescing guard on the next timer turn.
   */
  private hold(): void {
    this.pending = true
    if (this.timer !== undefined) return

    this.timer = setTimeout(() => {
      this.pending = false
      this.timer = undefined
    }, 0)
  }
}
