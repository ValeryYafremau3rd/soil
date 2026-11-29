import type { AssetLoadingSnapshot } from '../../contracts/presentation/loading'
import { ObservableStore } from '../core/ObservableStore.ts'

/** Owns progress for the page-wide cache job across gameplay session replacements. */
export class AssetLoadingService extends ObservableStore<AssetLoadingSnapshot> {
  /** Initialize an idle cache job without blocking scene loading. */
  constructor() {
    super({ active: false, completed: 0, total: 0, failed: 0 })
  }

  /**
   * Publish counts reported by either browser downloads or the production worker.
   * @param {AssetLoadingSnapshot} progress - Successful, failed and total unique assets.
   * @returns {void} Notifies the background loading indicator only.
   */
  update = (progress: AssetLoadingSnapshot): void => this.publish(progress)
}
