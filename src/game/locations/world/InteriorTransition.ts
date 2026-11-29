import type { LoadingController } from '../../../app/contracts/presentation/loading'

/** Owns wall-clock timers for covered interior changes until completion or scene shutdown. */
export class InteriorTransition {
  private readonly loading: LoadingController
  private timer?: ReturnType<typeof setTimeout>
  private destroyed = false

  /**
   * Initialize a transition runner owned by one location's lifecycle.
   * @param {LoadingController} loading - Shared loading state and timing capability.
   */
  constructor(loading: LoadingController) {
    this.loading = loading
  }

  /**
   * Split a door transition equally between covering and revealing the interior.
   * @param {string} name - Destination label displayed by the loading screen.
   * @param {number} durationMs - Total cover and reveal duration in milliseconds.
   * @param {() => void} change - Switch the view and save position beneath the opaque cover.
   * @returns {boolean} Whether this runner accepted the action; false while loading or destroyed.
   */
  start(name: string, durationMs: number, change: () => void): boolean {
    const loading = this.loading
    const fadeMs = durationMs / 2
    if (this.destroyed || !loading.begin(name, true, fadeMs, fadeMs)) return false

    this.schedule(loading.fadeMs, () => {
      loading.covered()
      change()
      this.schedule(loading.remainingMs, () => {
        loading.ready()
        this.schedule(loading.fadeMs, loading.finish)
      })
    })

    return true
  }

  /**
   * Schedule the next phase using elapsed real time instead of Phaser's scene clock.
   * @param {number} delayMs - Milliseconds to wait before running the callback.
   * @param {() => void} callback - Next transition phase while the scene remains owned.
   * @returns {void} Replaces the completed phase's timer with its successor.
   */
  private schedule(delayMs: number, callback: () => void): void {
    if (this.destroyed) return

    this.timer = setTimeout(() => {
      this.timer = undefined
      callback()
    }, delayMs)
  }

  /**
   * Cancel pending phases when the owning scene shuts down.
   * @returns {void} Prevents old door callbacks from mutating a replacement location.
   */
  destroy = (): void => {
    this.destroyed = true
    clearTimeout(this.timer)
    this.timer = undefined
  }
}
