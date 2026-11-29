import test from 'node:test'
import assert from 'node:assert/strict'
import { content } from '../../helpers/content.mjs'
import { markerSetup } from '../../helpers/questMarkers.mjs'
import { storySetup } from '../../helpers/story.mjs'
import { buildContainerSeeds } from '../../../src/app/content/inventory/containerSeeds.ts'
import { roomContainerPlacements } from '../../../src/app/content/assembly/locations/roomContainerPlacements.ts'

const pickups = [
  ['milena-mother-journal', 'find-journal', 'factory-roof-safe'],
  ['milena-mother-letter', 'find-letter',
    'living-district:apartments:apartment-21:mother-safe'],
  ['smuggler-4', 'collect-pistol', 'smuggler-apartment-safe'],
  ['smuggler-4', 'collect-ammunition', 'smuggler-apartment-safe'],
]

for (const [questId, stageId, containerId] of pickups) {
  test(`${questId}/${stageId} marks its actual source and stops after collection`, () => {
    const data = content()
    const placements = [...data.containers.placements,
      ...roomContainerPlacements(data.locations, data.buildings, data.rooms)]
    const seeds = buildContainerSeeds({ ...data.containers, placements }, data.items)
    const s = markerSetup(storySetup([], 'night', () => ({}), seeds))
    const quest = data.quests.find(entry => entry.id === questId)
    const stageIndex = quest.stages.findIndex(stage => stage.id === stageId)
    s.restore(questId, stageIndex)
    const label = s.labels(questId, true).find(entry => entry.target.id === containerId)
    assert.ok(label, 'pickup is ready before carrying the required goods')
    const source = placements.find(entry => entry.id === containerId)
    assert.equal(label.locationId, source.locationId)
    assert.equal(label.buildingId, source.buildingId)
    assert.equal(label.roomId, source.roomId)
    s.inventory.grantItems(quest.stages[stageIndex].requiredItems)
    assert.equal(s.labels(questId, true).some(entry => entry.target.id === containerId), false)
  })
}

test('every explicit container action or historical pickup has a matching destination', () => {
  for (const quest of content().quests) {
    for (const stage of quest.stages) {
      const source = stage.collectedFrom ?? stage.trigger.containerId
      if (!source) continue
      assert.ok(stage.targets?.some(target => target.kind === 'container'
        && target.id === source), `${quest.id}/${stage.id}: ${source}`)
    }
  }
})
