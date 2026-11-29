import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'
import { progressFor, emptyStory } from '../../helpers/story.mjs'

const questId = 'way-out-of-town'
const gateId = 'factory-perimeter-service-gate'

/** Restore the existing finale requirements and the final pending departure objective. */
function prepare(s, stageIndex) {
  const quest = s.quests.definitions.find(quest => quest.id === questId)
  s.quests.restoreState([
    ...progressFor(s.data, 'prologue-last-night'),
    { questId, stageIndex: stageIndex ?? quest.stages.length - 1 },
  ])
  s.story.restoreState(emptyStory())
}

test('the final key objective labels the actual service gate and its map district', () => {
  const s = markerSetup()
  prepare(s)
  assert.deepEqual(s.labels(questId), [])
  s.inventory.grantItems([{ itemId: 'strange-key', quantity: 1 }])
  const labels = s.labels(questId)
  assert.equal(labels.length, 1)
  assert.equal(labels[0].target.id, gateId)
  assert.equal(labels[0].target.kind, 'interaction')
  assert.equal(labels[0].ready, true)
  assert.equal(labels[0].locationId, 'factory')
  assert.ok(s.markers.getSnapshot().locations.factory.includes(labels[0].questName))
  assert.equal(s.labels(questId).some(label => label.target.id === 'district-official-checkpoint'), false)
})

test('the exit label reacts to key removal and disappears after a successful ending', () => {
  const s = markerSetup()
  prepare(s)
  s.inventory.grantItems([{ itemId: 'strange-key', quantity: 1 }])
  assert.equal(s.labels(questId).length, 1)
  s.inventory.removeItems([{ itemId: 'strange-key', quantity: 1 }])
  assert.deepEqual(s.labels(questId), [])
  s.inventory.grantItems([{ itemId: 'strange-key', quantity: 1 }])
  assert.equal(s.labels(questId).length, 1)
  assert.equal(s.story.interact(gateId), true)
  assert.deepEqual(s.labels(questId), [])
  assert.equal(s.markers.getSnapshot().locations.factory.includes('Find a way out of the town'), false)
})

test('the service gate is not advertised before the finale or from an earlier objective', () => {
  const s = markerSetup()
  const quest = s.quests.definitions.find(quest => quest.id === questId)
  s.quests.restoreState([{ questId, stageIndex: quest.stages.length - 1 }])
  s.inventory.grantItems([{ itemId: 'strange-key', quantity: 1 }])
  assert.deepEqual(s.labels(questId), [])
  prepare(s, 0)
  assert.equal(s.labels(questId).some(label => label.target.id === gateId), false)
})
