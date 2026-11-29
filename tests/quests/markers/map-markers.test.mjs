import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'

test('map and world labels read one index while the map retains unready current objectives', () => {
  const s = markerSetup()
  s.restore('cashier-1', 1)
  const quest = s.quests.definitions.find(q => q.id === 'cashier-1')
  const label = s.labels(quest.id).find(label => label.target.kind === 'npc' && label.target.id === 'bartender')
  assert.ok(label)
  assert.equal(label.ready, false)
  assert.ok(s.markers.getSnapshot().locations[label.locationId].includes(quest.name))
  s.inventory.grantItems([{ itemId: 'beer-bottle', quantity: 1 }])
  assert.ok(s.labels(quest.id, true).some(label => label.target.id === 'bartender'))
})

test('fixed starts are displayed but inactive radiant offers never advertise on the map', () => {
  const s = markerSetup()
  s.quests.startInitialQuests()
  const snapshot = s.markers.getSnapshot()
  const fixed = snapshot.quests.find(q => q.id === 'mechanic-scrap')
  assert.equal(fixed.available, true)
  assert.ok(snapshot.labels.some(label => label.questId === fixed.id && !label.stageId))
  const radiant = new Set(snapshot.quests.filter(q => q.radiant).map(q => q.id))
  assert.equal(snapshot.labels.some(label => radiant.has(label.questId)), false)
  s.quests.startForTesting('courier-delivery')
  assert.ok(s.labels('courier-delivery').length)
})

test('parallel objectives display one quest name per location without exposing future stages', () => {
  const s = markerSetup()
  s.quests.startInitialQuests()
  s.quests.advanceDialogue('first-steps', 'citizen-clerk', 'first-steps-ask')
  const snapshot = s.markers.getSnapshot()
  const quest = snapshot.quests.find(q => q.id === 'first-steps')
  assert.ok(quest.stages.filter(stage => stage.status === 'active').length > 1)
  for (const names of Object.values(snapshot.locations)) assert.equal(names.length, new Set(names).size)
  const active = new Set(quest.stages.filter(stage => stage.status === 'active').map(stage => stage.id))
  assert.equal(s.labels(quest.id).every(label => active.has(label.stageId)), true)
})

test('completed quests disappear without mutating inventory or changing stored progress', () => {
  const s = markerSetup()
  s.restore('factory-missing-worker', 1)
  const inventory = structuredClone(s.inventory.getSnapshot())
  const quest = s.quests.definitions.find(q => q.id === 'factory-missing-worker')
  s.quests.restoreState([{ questId: quest.id, stageIndex: quest.stages.length }])
  assert.equal(s.markers.getSnapshot().quests.find(q => q.id === quest.id).status, 'completed')
  assert.equal(s.labels(quest.id).length, 0)
  assert.deepEqual(s.inventory.getSnapshot(), inventory)
})

test('tutorial actions have no destination labels before or after travel', () => {
  const s = markerSetup()
  s.quests.startInitialQuests()
  s.quests.advanceDialogue('first-steps', 'citizen-clerk', 'first-steps-ask')
  assert.deepEqual(s.labels('first-steps'), [])
  const destination = s.data.locations.find(location =>
    location.id !== s.travel.getSnapshot().currentLocationId).id
  s.travel.restoreState({ locationId: destination, phaseTravels: 0 })
  assert.deepEqual(s.labels('first-steps'), [])
})

test('tracker disposal releases subscriptions and stops derived updates', () => {
  const s = markerSetup()
  const before = s.markers.getSnapshot()
  s.markers.destroy()
  s.quests.startInitialQuests()
  assert.equal(s.markers.getSnapshot(), before)
})
