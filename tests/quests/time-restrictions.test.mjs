import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../helpers/questMarkers.mjs'

test('Through the Night rejects night handover and accepts Nadia only the next morning', () => {
  const s = markerSetup()
  s.quests.startForTesting('cashier-5')
  s.inventory.openContainer('cashier-5-crate')
  s.inventory.takeItem('bandage')
  assert.equal(s.quests.canAdvanceDialogue('cashier-5', 'citizen-nurse', 'cashier-5-deliver'), false)
  assert.equal(s.quests.advanceDialogue('cashier-5', 'citizen-nurse', 'cashier-5-deliver'), false)
  assert.ok(s.inventory.getSnapshot().items.some(item => item.itemId === 'bandage'))
  s.daytime.advance()
  assert.equal(s.daytime.getSnapshot().phase, 'morning')
  assert.ok(s.quests.advanceDialogue('cashier-5', 'citizen-nurse', 'cashier-5-deliver'))
  assert.ok(s.quests.advanceDialogue('cashier-5', 'cashier', 'cashier-5-return'))
  assert.ok(s.quests.isCompleted('cashier-5'))
})

test('Through the Night expires at afternoon even after the morning handover', () => {
  const s = markerSetup()
  s.quests.startForTesting('cashier-5')
  s.inventory.openContainer('cashier-5-crate')
  s.inventory.takeItem('bandage')
  s.daytime.advance()
  assert.ok(s.quests.advanceDialogue('cashier-5', 'citizen-nurse', 'cashier-5-deliver'))
  s.daytime.advance()
  assert.equal(s.daytime.getSnapshot().phase, 'afternoon')
  assert.equal(s.quests.advanceDialogue('cashier-5', 'cashier', 'cashier-5-return'), false)
  assert.ok(s.quests.getSnapshot().progress.find(q => q.questId === 'cashier-5').failed)
})
