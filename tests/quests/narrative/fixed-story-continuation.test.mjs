import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'

test('completed Through the Night never reoffers, retries or labels after morning refresh and reload', () => {
  const s = markerSetup()
  s.restore('cashier-5', 0)
  s.quests.restoreState(s.quests.getSnapshot().progress.filter(q => q.questId !== 'cashier-5'))
  assert.ok(s.quests.acceptFromNpc('cashier-5', 'cashier'))
  s.inventory.openContainer('cashier-5-crate')
  s.inventory.takeItem('bandage')
  s.daytime.advance()
  assert.ok(s.quests.advanceDialogue('cashier-5', 'citizen-nurse', 'cashier-5-deliver'))
  assert.ok(s.quests.advanceDialogue('cashier-5', 'cashier', 'cashier-5-return'))
  for (let day = 0; day < 3; day++) {
    s.daytime.nextMorning()
    s.quests.restoreState(structuredClone(s.quests.getSnapshot().progress))
    assert.equal(s.quests.startForTesting('cashier-5'), false)
    assert.equal(s.quests.canOffer('cashier-5', 'cashier'), false)
    assert.equal(s.quests.acceptFromNpc('cashier-5', 'cashier'), false)
    assert.equal(s.quests.canAdvanceDialogue('cashier-5', 'cashier', 'cashier-5-retry'), false)
    assert.deepEqual(s.labels('cashier-5'), [])
  }
})

test('early journal collection counts after accepting Under Watch and asking Kovalenko', () => {
  const s = markerSetup()
  s.inventory.grantItems([{ itemId: 'milena-mother-journal', quantity: 1 }])
  s.restore('milena-mother-journal', 0)
  s.quests.restoreState(s.quests.getSnapshot().progress
    .filter(q => q.questId !== 'milena-mother-journal'))
  assert.ok(s.quests.acceptFromNpc('milena-mother-journal', 'stranger'))
  assert.ok(s.quests.advanceDialogue('milena-mother-journal', 'worker', 'ask-mother-belongings'))
  assert.ok(s.quests.isCompleted('milena-mother-journal'))
  assert.ok(s.inventory.getSnapshot().items.some(i => i.itemId === 'milena-mother-journal'))
})

test('completed journal, register and night delivery unlock the next Milena investigation', () => {
  const s = markerSetup()
  s.inventory.grantItems([{ itemId: 'milena-mother-journal', quantity: 1 }])
  s.restore('hospital-no-visitors', 0)
  const completed = s.quests.getSnapshot().progress.filter(q => q.questId !== 'hospital-no-visitors')
  s.quests.restoreState(completed)
  assert.ok(s.quests.canOffer('hospital-no-visitors', 'stranger'))
  assert.ok(s.labels('hospital-no-visitors').some(l => l.target.id === 'stranger'))
  s.open('stranger')
  assert.ok(s.dialogue.getSnapshot().conversation.choices
    .some(choice => choice.id === 'hospital-no-visitors-offer'))
  s.dialogue.chooseReply('hospital-no-visitors-offer')
  assert.ok(s.quests.isActive('hospital-no-visitors'))
})
