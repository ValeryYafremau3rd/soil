import { itemWeaponKind } from '../../../../../domain/inventory/items.ts'
import type { InventoryItemDefinition } from '../../../../../domain/inventory/items'

type ItemAction = 'document' | 'equipment' | 'book' | 'melee' | 'shot'
  | 'scrap' | 'keys' | 'recovery'

/**
 * Resolve the first applicable action, preserving priority for items with several uses.
 * @param {InventoryItemDefinition} definition - Selected item definition.
 * @param {boolean} inventoryActionsAllowed - Whether inventory or quick-slot actions are active.
 * @returns {ItemAction} Selected action; recovery ignores items without a consumable effect.
 */
export function resolveItemAction(
  definition: InventoryItemDefinition,
  inventoryActionsAllowed: boolean,
): ItemAction {
  const canReadDocument = inventoryActionsAllowed && Boolean(definition.readingText)
  const canEquipItem = inventoryActionsAllowed && Boolean(definition.equipmentSlot)
  if (canReadDocument) return 'document'
  if (canEquipItem) return 'equipment'
  if (definition.readable) return 'book'

  const weaponKind = itemWeaponKind(definition)
  if (weaponKind) return weaponKind
  if (definition.scrap) return 'scrap'
  if (definition.keys?.length) return 'keys'
  return 'recovery'
}
