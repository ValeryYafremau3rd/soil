import assert from 'node:assert/strict'

/** Retain automatically equipped rewards or equip carried gear through the player's action. */
export function equip(inventory, itemId) {
  if (Object.values(inventory.getSnapshot().equipment).includes(itemId)) return

  inventory.openInventory()
  const index = inventory.getSnapshot().items.findIndex(item => item.itemId === itemId)
  assert.ok(index >= 0, `Missing equipment fixture: ${itemId}`)
  inventory.useItem(index)
  inventory.closeMenu()
  assert.ok(Object.values(inventory.getSnapshot().equipment).includes(itemId),
    `Unable to equip fixture: ${itemId}`)
}
