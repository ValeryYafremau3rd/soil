import type { EquipmentSlot } from '../../../../domain/inventory/items'
import { inventoryCapacity } from '../../../../domain/inventory/storage/loot.ts'
import { occupiedSlots } from '../../../../domain/inventory/storage/slotUsage.ts'
import { removeStackUnit } from '../../../../domain/inventory/storage/stacks.ts'
import type { ItemActionAccess } from './dispatch/ItemActionAccess'

type EquipmentAccess = Pick<ItemActionAccess,
  'snapshot' | 'definitions' | 'slotCost' | 'publish' | 'notify'>

/**
 * Equip a carried item and return replaced gear only when the resulting load fits.
 * @param {EquipmentAccess} access - Inventory owner and capacity capabilities.
 * @param {number} slot - Index of the carried item whose requirements already passed.
 * @returns {void} Publishes the equipment swap atomically or preserves all items.
 */
export function equipItem(access: EquipmentAccess, slot: number): void {
  const item = access.snapshot.items[slot]
  const definition = access.definitions[item.itemId]
  if (!definition.equipmentSlot) return

  const equipment = { ...access.snapshot.equipment, [definition.equipmentSlot]: item.itemId }
  const previous = access.snapshot.equipment[definition.equipmentSlot]
  const items = removeStackUnit(access.snapshot.items, slot)
  if (previous) items.push({ itemId: previous, quantity: 1 })

  const exceedsCapacity = occupiedSlots(items, access.slotCost)
    > inventoryCapacity(equipment, access.definitions)
  if (exceedsCapacity) {
    access.notify('No free room in inventory.')
    return
  }

  access.publish({ ...access.snapshot, items, equipment })
}

/**
 * Return equipped gear to storage while accounting for any lost bag capacity.
 * @param {EquipmentAccess} access - Inventory owner and capacity feedback capabilities.
 * @param {EquipmentSlot} slot - Equipment position to empty.
 * @returns {void} Leaves equipment untouched when carried storage would overflow.
 */
export function unequipItem(access: EquipmentAccess, slot: EquipmentSlot): void {
  const itemId = access.snapshot.equipment[slot]
  if (!itemId) return

  const equipment = { ...access.snapshot.equipment }
  delete equipment[slot]
  const items = [...access.snapshot.items, { itemId, quantity: 1 }]
  const exceedsCapacity = occupiedSlots(items, access.slotCost)
    > inventoryCapacity(equipment, access.definitions)
  if (exceedsCapacity) {
    access.notify('No free room in inventory.')
    return
  }

  access.publish({ ...access.snapshot, items, equipment })
}
