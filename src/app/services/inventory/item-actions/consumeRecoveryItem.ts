import type { InventoryItemDefinition } from '../../../../domain/inventory/items'
import { removeStackUnit } from '../../../../domain/inventory/storage/stacks.ts'
import type { ItemActionAccess } from './dispatch/ItemActionAccess'

type RecoveryAccess = Pick<ItemActionAccess, 'snapshot' | 'publish' | 'status' | 'onConsumed'>

/**
 * Apply accepted recovery effects before removing one carried consumable.
 * @param {RecoveryAccess} access - Inventory publication and status recovery capabilities.
 * @param {number} slot - Carried consumable stack index.
 * @param {InventoryItemDefinition} definition - Authored recovery and consumption options.
 * @returns {void} Preserves the item when recovery and maximum-vital consumption both fail.
 */
export function consumeRecoveryItem(
  access: RecoveryAccess,
  slot: number,
  definition: InventoryItemDefinition,
): void {
  const item = access.snapshot.items[slot]
  if (!definition.consumable || !definition.recovery) return

  const baseRecovery = definition.recovery
  const recovery = access.status.getItemRecovery?.(baseRecovery, item.itemId) ?? baseRecovery
  const recovered = definition.recoveryDurationMs
    ? access.status.startRecovery?.(recovery, definition.recoveryDurationMs) ?? false
    : access.status.recover(recovery)
  const canConsume = recovered || access.status.canConsumeAtMaximum?.(item.itemId)
  if (!canConsume) return

  access.onConsumed(item.itemId)
  access.status.itemConsumed?.(item.itemId, baseRecovery)
  if (definition.fullRecovery) access.status.restoreResources?.()
  const items = removeStackUnit(access.snapshot.items, slot)
  access.publish({ ...access.snapshot, items })
}
