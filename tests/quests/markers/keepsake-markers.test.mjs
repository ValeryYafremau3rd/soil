import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'

const questId = 'milena-family-photo'
const suitcaseId = 'milena-bus-stop-suitcase'
const questName = 'A family keepsake'

test('keepsake marker stays on the suitcase until the photograph is actually collected', () => {
  const s = markerSetup()
  assert.deepEqual(s.namesAt('container', suitcaseId), [])
  assert.equal(s.quests.acceptFromNpc(questId, 'stranger'), true)
  assert.deepEqual(s.namesAt('container', suitcaseId), [questName])
  const saved = structuredClone(s.quests.getSnapshot().progress)
  s.quests.restoreState(saved)
  assert.deepEqual(s.namesAt('container', suitcaseId), [questName], 'existing saves gain the marker')
  s.inventory.openContainer(suitcaseId)
  s.inventory.takeItem('bread')
  assert.deepEqual(s.namesAt('container', suitcaseId), [questName], 'unrelated loot is not progress')
  s.inventory.takeItem(questId)
  assert.deepEqual(s.namesAt('container', suitcaseId), [])
  assert.ok(s.namesAt('npc', 'stranger').includes(questName))
  assert.equal(s.quests.getSnapshot().progress.find(entry => entry.questId === questId).stageIndex, 1)
})

test('a full inventory leaves the keepsake suitcase marked and failed pickup can be retried', () => {
  const s = markerSetup()
  s.quests.acceptFromNpc(questId, 'stranger')
  s.inventory.grantItems([{ itemId: 'work-pass', quantity: 6 }])
  s.inventory.openContainer(suitcaseId)
  s.inventory.takeItem(questId)
  assert.equal(s.inventory.getSnapshot().items.some(item => item.itemId === questId), false)
  assert.deepEqual(s.namesAt('container', suitcaseId), [questName])
  s.inventory.removeItems([{ itemId: 'work-pass', quantity: 1 }])
  s.inventory.takeItem(questId)
  assert.deepEqual(s.namesAt('container', suitcaseId), [])
  assert.ok(s.namesAt('npc', 'stranger').includes(questName))
})
