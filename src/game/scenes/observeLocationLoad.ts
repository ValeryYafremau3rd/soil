import type Phaser from 'phaser'
import type { LoadingController } from '../../app/contracts/presentation/loading'

/**
 * Count successful scene assets equally and release loader listeners after completion.
 * @param {Phaser.Loader.LoaderPlugin} loader - Foreground scene loader, including story images.
 * @param {LoadingController} loading - Observable owner of the loading overlay progress.
 * @returns {() => void} Cleanup for an interrupted scene load.
 */
export function observeLocationLoad(
  loader: Phaser.Loader.LoaderPlugin,
  loading: Pick<LoadingController, 'updateProgress'>,
): () => void {
  let completed = 0
  /**
   * Report completed files rather than downloaded bytes or elapsed loading time.
   * @returns {void} Publishes the current equal-weight asset fraction.
   */
  const update = (): void => loading.updateProgress(completed, loader.totalToLoad)

  /**
   * Count an asset only after Phaser has processed it into its runtime cache.
   * @returns {void} Gives this asset the same share as every other queued file.
   */
  const fileComplete = (): void => {
    completed++
    update()
  }

  /**
   * Release every listener so a later scene cannot update an obsolete loading cycle.
   * @returns {void} Detaches progress and completion callbacks.
   */
  const dispose = (): void => {
    loader.off('start', update)
    loader.off('filecomplete', fileComplete)
    loader.off('complete', complete)
  }

  /**
   * Report the final counts, including an empty cached queue, then release listeners.
   * @returns {void} Leaves rendering readiness responsible for revealing the world.
   */
  const complete = (): void => {
    update()
    dispose()
  }

  loader.on('start', update)
  loader.on('filecomplete', fileComplete)
  loader.once('complete', complete)
  return dispose
}
