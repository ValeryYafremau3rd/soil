import type { EquipmentSlot } from '../../../domain/inventory/items'
import { removeStackUnit } from '../../../domain/inventory/storage/stacks.ts'
import type { ItemActionAccess } from './item-actions/dispatch/ItemActionAccess'
import { consumeRecoveryItem } from './item-actions/consumeRecoveryItem.ts'
import { equipItem, unequipItem } from './item-actions/equipmentActions.ts'
import { openDocument, openKeys, readBook } from './item-actions/readingActions.ts'
import { resolveItemAction } from './item-actions/dispatch/resolveItemAction.ts'
import { scrapItem } from './item-actions/scrapItem.ts'

/** Dispatches item-use commands through the inventory owner's publication boundary. */
export class InventoryItemActions {
  private readonly access: ItemActionAccess

  /**
   * Connect item actions to live inventory state and external recovery effects.
   * @param {ItemActionAccess} access - Transaction, requirement and feedback capabilities.
   */
  constructor(access: ItemActionAccess) {
    this.access = access
  }

  /**
   * Return equipped gear only when its resulting carried load fits.
   * @param {EquipmentSlot} slot - Equipment position to empty.
   * @returns {void} Applies the capacity check before publishing the equipment change.
   */
  unequip = (slot: EquipmentSlot): void => unequipItem(this.access, slot)

  /**
   * Dispatch the selected item's first applicable action after checking requirements.
   * @param {number} slot - Nonnegative integer index in the carried inventory.
   * @returns {void} Preserves item priority, menu restrictions and effect ordering.
   */
  useItem = (slot: number): void => {
    if (!Number.isInteger(slot) || slot < 0) return

    const access = this.access
    const item = access.snapshot.items[slot]
    const definition = item && access.definitions[item.itemId]
    if (!item || !definition || !access.meetsRequirement(definition)) return

    const menu = access.snapshot.menu
    const inventoryActionsAllowed = !menu || menu.kind === 'inventory'
    const action = resolveItemAction(definition, inventoryActionsAllowed)
    // Hybrid items retain their original first-applicable action rather than running every use.
    switch (action) {
      case 'document':
        return openDocument(access, item.itemId, definition.readingText!)
      case 'equipment':
        return equipItem(access, slot)
      case 'book':
        readBook(access, slot, item.itemId)
        return
      case 'melee':
      case 'shot':
        if (!menu) access.weapons.use(item.itemId, action, true)
        return
      case 'scrap':
        return scrapItem(access, slot)
      case 'keys':
        return openKeys(access, item.itemId)
      case 'recovery':
        return consumeRecoveryItem(access, slot, definition)
    }
  }

  /**
   * Spend a consumable for a gameplay action independently of inventory menus.
   * @param {string} itemId - Item identifier requested by the gameplay action.
   * @returns {boolean} Whether requirements passed and one unit was consumed.
   */
  consumeItem = (itemId: string): boolean => {
    const access = this.access
    const definition = access.definitions[itemId]
    if (!definition?.consumable) return false

    const slot = access.snapshot.items.findIndex(item =>
      item.itemId === itemId && item.quantity > 0)
    if (slot < 0 || !access.meetsRequirement(definition)) return false
    if (definition.readable) return readBook(access, slot, itemId)

    const items = removeStackUnit(access.snapshot.items, slot)
    access.publish({ ...access.snapshot, items })
    return true
  }
}
