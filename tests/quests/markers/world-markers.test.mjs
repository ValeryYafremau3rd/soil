import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'
import { questNamesBehindDoor } from '../../../src/domain/quests/markers/markerDoors.ts'
import { trackQuests } from '../../../src/domain/quests/tracking/trackQuests.ts'

test('all quest and parallel stage statuses come from existing progress without new saved state', () => {
  const quest = { id: 'job', name: 'Job', startTargets: [{ kind: 'npc', id: 'resident' }], stages: [
    { id: 'a', parallelGroup: 'group', targets: [{ kind: 'container', id: 'source' }] },
    { id: 'b', parallelGroup: 'group', targets: [{ kind: 'npc', id: 'resident' }] },
    { id: 'c', targets: [{ kind: 'interaction', id: 'clue' }] },
  ] }
  const read = progress => trackQuests([quest], progress, new Set(['job']))[0]
  assert.equal(read([]).status, 'inactive')
  assert.equal(read([]).available, true)
  const active = read([{ questId: 'job', stageIndex: 0, completedStageIds: ['a'] }])
  assert.deepEqual(active.stages.map(stage => stage.status), ['completed', 'active', 'pending'])
  assert.equal(active.status, 'active')
  assert.equal(read([{ questId: 'job', stageIndex: 3 }]).status, 'completed')
  const failed = read([{ questId: 'job', stageIndex: 2, failed: true }])
  assert.equal(failed.status, 'failed')
  assert.equal(failed.stages[2].status, 'failed')
})


test('radiant crate markers follow pickup, phase, deposit and completion using saved route targets', () => {
  const s = markerSetup()
  assert.ok(s.quests.startForTesting('smuggler-delivery'))
  const quest = s.quests.definitions.find(q => q.id === 'smuggler-delivery')
  const pickup = quest.stages[0].trigger.containerId
  assert.ok(s.labels(quest.id, true).some(label => label.target.id === pickup))
  s.daytime.advance(1)
  assert.equal(s.labels(quest.id, true).some(label => label.target.id === pickup), false)
  assert.ok(s.labels(quest.id).some(label => label.target.id === pickup), 'map keeps active timed target')
  const transfer = markerSetup()
  transfer.quests.startForTesting('smuggler-delivery')
  const run = transfer.quests.definitions.find(q => q.id === 'smuggler-delivery')
  transfer.inventory.openContainer(run.stages[0].trigger.containerId)
  transfer.inventory.takeItem('smuggler-parcel')
  const destination = run.stages[1].trigger.containerId
  assert.ok(transfer.labels(run.id, true).some(label => label.target.id === destination))
  transfer.inventory.openContainer(destination)
  transfer.inventory.storeItem('smuggler-parcel')
  assert.equal(transfer.labels(run.id).some(label => label.target.id === destination), false)
})


test('doors aggregate explicit destinations and keep distinct rooms separate', () => {
  const destinations = [{ names: ['Job', 'Delivery'], buildingId: 'house', roomId: '21' },
    { names: ['Delivery'], buildingId: 'house', roomId: '21' },
    { names: ['Other'], buildingId: 'house', roomId: '22' }]
  assert.deepEqual(questNamesBehindDoor(destinations, 'house'), ['Job', 'Delivery', 'Other'])
  assert.deepEqual(questNamesBehindDoor(destinations, 'house', '21'), ['Job', 'Delivery'])
  assert.deepEqual(questNamesBehindDoor(destinations, 'shop'), [])
})

test('radiant morning pickup starts stay hidden but accepted letter destinations are marked', () => {
  const s = markerSetup()
  s.quests.startInitialQuests()
  assert.equal(s.labels('postman').length, 0)
  assert.equal(s.markers.getSnapshot().quests.find(q => q.id === 'postman').available, true)
  const source = s.quests.definitions.find(q => q.id === 'postman').stages[0].trigger.containerId
  s.inventory.openContainer(source)
  s.inventory.takeItem('postman-letter')
  assert.equal(s.markers.getSnapshot().quests.find(q => q.id === 'postman').status, 'active')
  assert.ok(s.labels('postman').some(label => label.target.kind === 'npc'))
})



test('only supported explicit destinations receive labels', () => {
  const s = markerSetup()
  for (const quest of s.data.quests) {
    for (let index = 0; index < quest.stages.length; index++) {
      s.restore(quest.id, index)
      assert.ok(s.labels(quest.id).every(label =>
        ['npc', 'container', 'interaction', 'room', 'vehicle'].includes(label.target.kind)))
      if (['first-steps', 'well-trained'].includes(quest.id)) {
        assert.deepEqual(s.labels(quest.id), [])
      }
    }
  }
})
