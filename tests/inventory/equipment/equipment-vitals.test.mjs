import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { equipmentVitals } from '../../../src/domain/inventory/equipment/equipmentVitals.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { StatusService } from '../../../src/app/services/character/StatusService.ts'

/**
 * Compose equipment and capacity updates using real authored gear.
 * @returns {object} Inventory, resource state and unchanged base capacities.
 */
function equipmentSession() {
  const { items } = content()
  const definitions = Object.fromEntries(items.map(item => [item.id, item]))
  const stats = ['health', 'energy', 'sanity'].map(id => ({ id, value: 100, max: 100 }))
  const status = new StatusService(stats)
  const inventory = new InventoryService(items, [], () => 0,
    ['work-jacket', 'wool-socks', 'sun-amulet'].map(itemId => ({ itemId, quantity: 1 })),
    status, undefined, undefined, undefined, () => 30, false,
    undefined, undefined, () => ({ scraper: 30, stealth: 30 }))
  inventory.subscribe(() => status.setLimits(
    equipmentVitals(stats, inventory.getEquippedItems(), definitions)))
  inventory.openInventory()
  return { inventory, status, stats, definitions }
}

test('vital gear applies only while equipped and raising caps never heals', () => {
  const { inventory, status } = equipmentSession()
  assert.deepEqual(status.getLimits(), { health: 100, energy: 100, sanity: 100 })
  for (let index = 0; index < 3; index++) inventory.useItem(0)
  assert.deepEqual(status.getLimits(), { health: 110, energy: 110, sanity: 110 })
  assert.deepEqual(status.getSnapshot(), { health: 100, energy: 100, sanity: 100 })
  status.recover({ health: 100, energy: 100, sanity: 100 })
  for (const slot of ['armor', 'shoes', 'amulet']) inventory.unequip(slot)
  assert.deepEqual(status.getLimits(), { health: 100, energy: 100, sanity: 100 })
  assert.deepEqual(status.getSnapshot(), { health: 100, energy: 100, sanity: 100 })
  inventory.useItem(0)
  assert.equal(status.getSnapshot().health, 100)
})

test('duplicate sources do not multiply capacity and base stats remain unchanged', () => {
  const { stats, definitions } = equipmentSession()
  const stack = { itemId: 'work-jacket', quantity: 5 }
  const result = equipmentVitals(stats, [stack, stack], definitions)
  assert.equal(result[0].max, 110)
  assert.equal(stats[0].max, 100)
})
