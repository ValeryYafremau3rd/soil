import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { PerksService } from '../../../src/app/services/character/PerksService.ts'
import { StatusService } from '../../../src/app/services/character/StatusService.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { DayTimeService } from '../../../src/app/services/world/DayTimeService.ts'
import { buffDamageResistance, buffFearResistance } from '../../../src/domain/character/perks/perks.ts'

test('sedatives protect against physical and fear damage, refresh, and expire', () => {
  const { items, ui } = content()
  const time = new DayTimeService(1, 'morning')
  const perks = new PerksService(ui.perks, time, undefined, undefined,
    undefined, ui.consumableBuffs)
  const state = () => perks.getSnapshot()
  const status = new StatusService(undefined, undefined,
    () => buffDamageResistance(state(), ui.consumableBuffs))
  status.setItemEffects(perks)
  const inventory = new InventoryService(items, [], () => 0,
    [{ itemId: 'medicine-bottle', quantity: 3 }], status,
    undefined, undefined, undefined, () => 30, false,
    undefined, undefined, () => ({ medicine: 30 }))
  inventory.openInventory()
  inventory.useItem(0)
  assert.equal(inventory.getSnapshot().items[0].quantity, 2)
  assert.equal(buffDamageResistance(state(), ui.consumableBuffs), 10)
  assert.equal(buffFearResistance(state(), ui.consumableBuffs), 10)
  assert.deepEqual(state().buffs.map(buff => buff.id).sort(),
    ['sedative-calm', 'sedative-protection'])
  status.takeDamage(20)
  assert.equal(status.getSnapshot().health, status.getLimits().health - 18)
  time.advance()
  inventory.useItem(0)
  assert.equal(state().buffs.length, 2)
  for (let phase = 0; phase < 3; phase++) time.advance()
  assert.equal(buffDamageResistance(state(), ui.consumableBuffs), 10)
  time.advance()
  assert.equal(buffDamageResistance(state(), ui.consumableBuffs), 0)
  inventory.useItem(0)
  perks.clearTimedEffects()
  assert.equal(buffFearResistance(state(), ui.consumableBuffs), 0)
})
