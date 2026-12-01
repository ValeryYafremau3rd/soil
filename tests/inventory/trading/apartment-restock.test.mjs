import assert from 'node:assert/strict'
import test from 'node:test'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { buildContainerSeeds } from '../../../src/app/content/inventory/containerSeeds.ts'
import { content } from '../../helpers/content.mjs'
import { validateContainerRefresh } from '../../../src/app/content/validation/inventory/validateContainerRefresh.ts'

const seed = {
  id: 'safe', name: 'Safe', locationId: 'test', space: 'inside', locked: true,
  restockWhenEmpty: true, relockEachMorning: true,
  items: [{ itemId: 'reward', quantity: 1 }],
  loot: { itemIds: ['food'], minItems: 1, maxItems: 1 },
}

function unlockedInventory(items) {
  const inventory = new InventoryService(['reward', 'food', 'deposit'], [seed], () => 0)
  const saved = inventory.saveState()
  saved.containers.safe = { items, locked: false }
  inventory.restoreState(saved)
  return inventory
}

test('empty apartment containers refill and relock at morning without repeating unique rewards', () => {
  const inventory = unlockedInventory([])
  inventory.refreshContainers('night')
  assert.deepEqual(inventory.getSnapshot().containers.safe.items, [])
  assert.equal(inventory.getSnapshot().containers.safe.locked, false)
  inventory.refreshContainers()
  assert.deepEqual(inventory.getSnapshot().containers.safe.items, [{ itemId: 'food', quantity: 1 }])
  assert.equal(inventory.getSnapshot().containers.safe.locked, true)
  inventory.refreshContainers()
  assert.deepEqual(inventory.getSnapshot().containers.safe.items, [{ itemId: 'food', quantity: 1 }])
  const loaded = unlockedInventory([])
  loaded.restoreState(inventory.saveState())
  assert.deepEqual(loaded.getSnapshot().containers.safe, inventory.getSnapshot().containers.safe)
})

test('nonempty apartment containers retain contents but still relock each morning', () => {
  const inventory = unlockedInventory([{ itemId: 'reward', quantity: 1 }])
  inventory.refreshContainers()
  assert.deepEqual(inventory.getSnapshot().containers.safe.items, [{ itemId: 'reward', quantity: 1 }])
  assert.equal(inventory.getSnapshot().containers.safe.locked, true)
})

test('player deposits keep an empty-only container occupied and survive morning refresh', () => {
  const inventory = unlockedInventory([])
  inventory.grantItems([{ itemId: 'deposit', quantity: 1 }])
  inventory.openContainer('safe')
  inventory.storeItem('deposit')
  inventory.refreshContainers()
  assert.deepEqual(inventory.getSnapshot().containers.safe.items, [{ itemId: 'deposit', quantity: 1 }])
  assert.equal(inventory.getSnapshot().containers.safe.locked, true)
})

test('apartment refill and relock settings reach seeds while the room 21 key safe stays finite', () => {
  const data = content()
  const seeds = buildContainerSeeds(data.containers, data.items)
  assert.equal(seeds.filter(seed => seed.restockWhenEmpty).length, 6)
  for (const seed of seeds.filter(seed => seed.restockWhenEmpty)) {
    assert.equal(seed.relockEachMorning, true)
    assert.ok(seed.loot?.itemIds.length)
  }
  const safe = data.rooms['house-21'].containers.find(container => container.id === 'mother-safe')
  assert.equal(safe.restock, false)
  assert.equal(safe.relockEachMorning, undefined)
})

test('empty-only refill validation rejects missing loot and protected or finite stock', () => {
  const placement = { id: 'safe', type: 'safe', x: 0, restockWhenEmpty: true }
  for (const override of [{}, { restock: false }, { keyOnly: true }, { developerStock: true }]) {
    const lootTable = Object.keys(override).length ? 'table' : undefined
    assert.throws(() => validateContainerRefresh({ ...placement, lootTable, ...override }, 'safe'),
      /safe.restockWhenEmpty/)
  }
  assert.doesNotThrow(() => validateContainerRefresh({ ...placement, lootTable: 'table' }, 'safe'))
})
