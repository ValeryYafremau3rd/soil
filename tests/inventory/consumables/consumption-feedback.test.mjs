import test from 'node:test'
import assert from 'node:assert/strict'
import { content } from '../../helpers/content.mjs'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'

test('repeated low-skill consumption explains the missing skill without spending items', () => {
  const messages = []
  let recoveries = 0
  const inventory = new InventoryService(content().items, [], () => 0,
    [{ itemId: 'first-aid-kit', quantity: 1 }],
    { recover: () => { recoveries++; return true } }, undefined, undefined,
    text => messages.push(text), () => 0, false, undefined, undefined,
    () => ({ medicine: 0 }))
  inventory.useItem(0)
  inventory.openInventory()
  inventory.useItem(0)
  assert.equal(inventory.consumeItem('first-aid-kit'), false)
  assert.equal(messages.length, 3)
  for (const message of messages) {
    assert.match(message, /Requires Medicine 12\. Your Medicine is 0\./)
    assert.doesNotMatch(message, /undefined/)
  }
  assert.equal(recoveries, 0)
  assert.equal(inventory.getSnapshot().items[0].quantity, 1)
})
