import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { StatusService } from '../../../src/app/services/character/StatusService.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { PerksService } from '../../../src/app/services/character/PerksService.ts'
import { DayTimeService } from '../../../src/app/services/world/DayTimeService.ts'
import { buffVitals, buffDamageResistance, buffFearResistance } from '../../../src/domain/character/perks/perks.ts'

/**
 * Wire real item effects to resource limits for first aid integration checks.
 * @returns {object} Inventory, status, clock and perks with base limits of 100.
 */
function treatmentSession() {
  const { items, ui } = content()
  const config = ['health', 'energy', 'sanity'].map(id => ({ id, value: 100, max: 100 }))
  const time = new DayTimeService(1, 'morning')
  let perks
  const status = new StatusService(config, () => 0.5,
    () => buffDamageResistance(perks.getSnapshot(), ui.consumableBuffs))
  perks = new PerksService(ui.perks, time, status, undefined, undefined, ui.consumableBuffs)
  status.setItemEffects(perks)
  perks.subscribe(() => status.setLimits(buffVitals(config, perks.getSnapshot(), ui.consumableBuffs)))
  const inventory = new InventoryService(items, [], () => 0,
    [{ itemId: 'first-aid-kit', quantity: 3 }], status,
    undefined, undefined, undefined, () => 0, false, undefined, undefined,
    () => ({ medicine: 12 }))
  inventory.openInventory()
  return { status, inventory, perks, time, ui }
}

test('first aid fills all expanded resources and refreshes five bonuses without stacking', () => {
  const { status, inventory, perks, ui, time } = treatmentSession()
  status.takeDamage(60)
  status.drain({ energy: 70, sanity: 80 })
  inventory.useItem(0)
  assert.deepEqual(status.getSnapshot(), { health: 110, energy: 110, sanity: 110 })
  assert.deepEqual(status.getLimits(), { health: 110, energy: 110, sanity: 110 })
  assert.equal(inventory.getSnapshot().items[0].quantity, 2)
  assert.equal(buffDamageResistance(perks.getSnapshot(), ui.consumableBuffs), 5)
  assert.equal(buffFearResistance(perks.getSnapshot(), ui.consumableBuffs), 5)
  status.takeDamage(20)
  assert.equal(status.getSnapshot().health, 91)
  time.advance()
  inventory.useItem(0)
  assert.deepEqual(status.getSnapshot(), { health: 110, energy: 110, sanity: 110 })
  assert.equal(perks.getSnapshot().buffs.length, 5)
  for (let phase = 0; phase < 4; phase++) time.advance()
  assert.deepEqual(status.getLimits(), { health: 100, energy: 100, sanity: 100 })
  assert.equal(buffDamageResistance(perks.getSnapshot(), ui.consumableBuffs), 0)
  assert.equal(buffFearResistance(perks.getSnapshot(), ui.consumableBuffs), 0)
})

test('first aid cannot revive dead targets or bypass its Medicine requirement', () => {
  const { status, inventory } = treatmentSession()
  status.takeDamage(1000)
  inventory.useItem(0)
  assert.equal(status.getSnapshot().health, 0)
  assert.equal(inventory.getSnapshot().items[0].quantity, 3)
  const untrained = new InventoryService(content().items, [], () => 0,
    [{ itemId: 'first-aid-kit', quantity: 1 }], new StatusService())
  untrained.openInventory()
  untrained.useItem(0)
  assert.equal(untrained.getSnapshot().items[0].quantity, 1)
})
