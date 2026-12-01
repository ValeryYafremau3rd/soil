import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'

/**
 * Empty existing storage to reproduce previously collected quest supplies.
 * @param {ReturnType<typeof markerSetup>} session - Real inventory and quest owners.
 * @returns {void} Removes crate goods through the inventory service.
 */
function emptyCrate(session) {
  const items = session.inventory.getSnapshot().containers['cashier-5-crate'].items
  session.inventory.discardItemsEverywhere(items.map(item => item.itemId))
}

test('night delivery prepares missing bandage when the briefing advances to pickup', () => {
  const s = markerSetup()
  s.restore('cashier-5', 0)
  emptyCrate(s)
  assert.equal(s.quests.advanceDialogue('cashier-5', 'cashier', 'accept'), false)
  // Starting normally must advance the accept briefing and then provision the pickup.
  s.quests.restoreState([])
  assert.ok(s.quests.startForTesting('cashier-5'))
  assert.ok(s.inventory.getSnapshot().containers['cashier-5-crate'].items
    .some(item => item.itemId === 'bandage'))
  assert.ok(s.labels('cashier-5', true).some(label => label.target.id === 'cashier-5-crate'))
  s.inventory.openContainer('cashier-5-crate')
  s.inventory.takeItem('bandage')
  assert.equal(s.quests.getSnapshot().progress.find(q => q.questId === 'cashier-5').stageIndex, 2)
})

test('central drop prepares its ledger in an emptied crate and progresses after collection', () => {
  const s = markerSetup()
  emptyCrate(s)
  assert.ok(s.quests.startForTesting('smuggler-2'))
  assert.ok(s.labels('smuggler-2', true).some(label => label.target.id === 'cashier-5-crate'))
  s.inventory.openContainer('cashier-5-crate')
  s.inventory.takeItem('smuggler-parcel')
  assert.equal(s.quests.getSnapshot().progress.find(q => q.questId === 'smuggler-2').stageIndex, 1)
})

test('apartment search marks all four doors until correspondence is collected', () => {
  const s = markerSetup()
  s.restore('clerk-apartment-evidence', 0)
  assert.deepEqual(s.labels('clerk-apartment-evidence').map(label => label.roomId),
    ['apartment-11', 'apartment-22', 'apartment-41', 'apartment-42'])
  s.inventory.grantItems([{ itemId: 'suspicious-correspondence', quantity: 1 }])
  assert.ok(s.labels('clerk-apartment-evidence').every(label => label.target.kind === 'npc'))
})

test('world interaction objectives follow explicit authored targets', () => {
  const s = markerSetup()
  let checked = 0
  for (const quest of s.data.quests) for (const [index, stage] of quest.stages.entries()) {
    if (!stage.worldInteraction) continue
    s.restore(quest.id, index)
    for (const target of stage.targets ?? []) {
      if (s.data.story.interactions.some(object => object.id === target.id && object.route)) {
        assert.equal(s.labels(quest.id).some(label => label.binding.id === target.id), false)
        continue
      }
      assert.ok(s.labels(quest.id).some(label =>
        label.binding.kind === target.kind && label.binding.id === target.id), stage.worldInteraction)
      checked++
    }
  }
  assert.ok(checked > 0)
})

test('Dusan courier batteries are granted on acceptance without a crate pickup', () => {
  const s = markerSetup()
  assert.ok(s.quests.startForTesting('cashier-3'))
  assert.ok(s.inventory.getSnapshot().items.some(item => item.itemId === 'batteries'))
  assert.ok(s.labels('cashier-3').some(label => label.target.id === 'citizen-mechanic'))
})

test('empty-crate inspection points at the truck before the report points at Kovalenko', () => {
  const s = markerSetup()
  s.restore('factory-supplies', 2)
  assert.deepEqual(s.labels('factory-supplies').map(label => label.target),
    [{ kind: 'vehicle', id: 'factory-big-car' }])
  assert.ok(s.quests.advanceDialogue('factory-supplies', 'worker', 'supplies-crates'))
  assert.deepEqual(s.labels('factory-supplies').map(label => label.target),
    [{ kind: 'npc', id: 'worker' }])
})
