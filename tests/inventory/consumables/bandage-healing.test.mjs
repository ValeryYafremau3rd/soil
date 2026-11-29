import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { StatusService } from '../../../src/app/services/character/StatusService.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'

test('bandages consume one unit and heal gradually, refreshing without stacking', () => {
  const { items } = content()
  const status = new StatusService()
  status.takeDamage(60)
  const initial = status.getSnapshot().health
  const inventory = new InventoryService(items, [], () => 0,
    [{ itemId: 'bandage', quantity: 3 }], status)
  inventory.openInventory()
  inventory.useItem(0)
  assert.equal(inventory.getSnapshot().items[0].quantity, 2)
  assert.equal(status.getSnapshot().health, initial)
  status.updateRecovery(5000)
  assert.equal(status.getSnapshot().health, initial + 12.5)
  inventory.useItem(0)
  status.updateRecovery(10000)
  assert.equal(status.getSnapshot().health, initial + 37.5)
  status.updateRecovery(10000)
  assert.equal(status.getSnapshot().health, initial + 37.5)
})

test('treatment scales Medicine once, caps health, and stops on death or restore', () => {
  const status = new StatusService(undefined, () => 2)
  status.takeDamage(80)
  const initial = status.getSnapshot().health
  status.startRecovery({ health: 25 }, 10000)
  for (let frame = 0; frame < 100; frame++) status.updateRecovery(100)
  assert.ok(Math.abs(status.getSnapshot().health - initial - 50) < 1e-8)
  status.startRecovery({ health: 1000 }, 10000)
  status.updateRecovery(20000)
  assert.equal(status.getSnapshot().health, status.getLimits().health)
  status.startRecovery({ health: 25 }, 10000)
  status.takeDamage(10000)
  status.updateRecovery(10000)
  assert.equal(status.getSnapshot().health, 0)
  status.restoreState({ health: 10, energy: 10, sanity: 10 })
  status.updateRecovery(10000)
  assert.equal(status.getSnapshot().health, 10)
})
