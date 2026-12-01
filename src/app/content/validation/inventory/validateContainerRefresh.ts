import type { RoomContainer } from '../../../../content/runtime/types'
import { requireCondition } from '../assertions.ts'

/**
 * Reject refill settings that repeat protected rewards or have no renewable loot source.
 * @param {RoomContainer} container - Authored placement with optional refresh rules.
 * @param {string} path - Source path used to identify invalid settings.
 * @returns {void} Throws when empty-only refresh conflicts with finite or protected stock.
 */
export function validateContainerRefresh(container: RoomContainer, path: string): void {
  if (!container.restockWhenEmpty) return

  requireCondition(
    container.restock !== false && !!container.lootTable
      && !container.keyOnly && !container.developerStock,
    `${path}.restockWhenEmpty: requires renewable loot and excludes key-only or developer stock`
  )
}
