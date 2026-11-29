import test from 'node:test'
import assert from 'node:assert/strict'
import { vehicleSeeds } from '../../../src/app/content/inventory/vehicleSeeds.ts'
import { rollLoot, seedContainer } from '../../../src/domain/inventory/storage/loot.ts'
import { content } from '../../helpers/content.mjs'

test('vehicle compartments retain guarantees and can roll every weighted extra', () => {
  const definitions = new Map(content().items.map(item => [item.id, item]))
  const seeds = vehicleSeeds([{ id: 'test-car', locationId: 'factory' }])

  for (const seed of seeds) {
    const table = seed.loot
    const total = Object.values(table.weights).reduce((sum, weight) => sum + weight, 0)
    let offset = 0

    for (const id of table.itemIds) {
      assert.ok(definitions.has(id), id)
      const weight = table.weights[id]
      let calls = 0
      const drops = rollLoot(table, () => calls++ === 0 ? 0 : (offset + weight / 2) / total)
      assert.deepEqual(drops, [{ itemId: id, quantity: 1 }])
      offset += weight
    }

    const drops = seedContainer(seed, () => 0.999999)
    assert.equal(drops.length, 4)
    assert.equal(new Set(drops.map(drop => drop.itemId)).size, 4)
    assert.ok(drops.some(drop => drop.itemId === seed.items[0].itemId))
  }
})
