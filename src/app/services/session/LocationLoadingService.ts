import type { LoadingController, LoadingSnapshot } from '../../contracts/presentation/loading'
import { ObservableStore } from '../core/ObservableStore.ts'

/**
 * Owns location loading service state and behavior.
 */
export class LocationLoadingService extends ObservableStore<LoadingSnapshot> implements LoadingController {
  private readonly defaultFadeMs: number
  private activeFadeMs: number
  private readonly minimumMs: number
  private revealAt = 0

  /**
   * Initialize the LocationLoadingService instance and its collaborators.
   * @param {number} fadeMs - The fade ms supplied to this operation.
   * @param {number} [minimumMs=0] - Minimum time before revealing, in milliseconds.
   * @returns {LocationLoadingService} The initialized instance.
   */
  constructor(fadeMs: number, minimumMs = 0) {
    super({ phase: 'idle', locationName: '', progress: 0 })
    this.defaultFadeMs = fadeMs
    this.activeFadeMs = fadeMs
    this.minimumMs = minimumMs
  }

  /**
   * Read the fade duration chosen for this loading cycle.
   * @returns {number} Duration of each cover/reveal fade in milliseconds.
   */
  get fadeMs(): number {
    return this.activeFadeMs
  }

  /**
   * Read the remaining covered time for the current transition.
   * @returns {number} Milliseconds until revealing is allowed, or zero while idle.
   */
  get remainingMs(): number {
    return this.snapshot.phase === 'idle'
      ? 0 : Math.max(0, this.revealAt - Date.now())
  }

  /**
   * Perform begin for LocationLoadingService.
   * @param {string} locationName - The location name supplied to this operation.
   * @param {boolean} fade - The fade supplied to this operation.
   * @param {number} [minimumMs] - Override the default minimum for this loading cycle, in ms.
   * @param {number} [fadeMs] - Override each fade for this cycle only, in milliseconds.
   * @returns {boolean} Whether the requested condition is satisfied.
   */
  begin = (
    locationName: string, fade = true, minimumMs = this.minimumMs,
    fadeMs = this.defaultFadeMs,
  ): boolean => {
    if (this.snapshot.phase !== 'idle') return false

    this.activeFadeMs = fadeMs
    this.revealAt = Date.now() + minimumMs
    this.publish({ phase: fade ? 'fade-out' : 'loading', locationName, progress: 0 })

    return true
  }

  /**
   * Perform covered for LocationLoadingService.
   * @returns {void} Completes the operation without returning a value.
   */
  covered = (): void => {
    if (this.snapshot.phase === 'fade-out') this.publish({ ...this.snapshot, phase: 'loading' })
  }

  /**
   * Publish equal progress for each completed foreground asset, independent of file size.
   * @param {number} completed - Number of successfully loaded assets in this scene queue.
   * @param {number} total - Total queued assets; an empty queue is already complete.
   * @returns {void} Updates only an active load and ignores invalid counts.
   */
  updateProgress = (completed: number, total: number): void => {
    if (this.snapshot.phase !== 'loading' && this.snapshot.phase !== 'fade-out') return
    if (!Number.isFinite(completed) || !Number.isFinite(total) || total < 0) return

    const progress = total === 0 ? 1 : Math.max(0, Math.min(1, completed / total))
    if (progress !== this.snapshot.progress) this.publish({ ...this.snapshot, progress })
  }

  /**
   * Perform ready for LocationLoadingService.
   * @returns {void} Completes the operation without returning a value.
   */
  ready = (): void => {
    if (this.snapshot.phase === 'loading') {
      this.publish({ ...this.snapshot, phase: 'fade-in', progress: 1 })
    }
  }

  /**
   * Perform finish for LocationLoadingService.
   * @returns {void} Completes the operation without returning a value.
   */
  finish = (): void => {
    if (this.snapshot.phase === 'fade-in') this.publish({ ...this.snapshot, phase: 'idle' })
  }
}
