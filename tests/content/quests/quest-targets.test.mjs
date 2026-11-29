import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogue, content } from '../../helpers/content.mjs'
import { validateContent } from '../../../src/app/content/validateContent.ts'
import { resolveQuest } from '../../../src/domain/quests/quests.ts'

test('quest destinations are optional and refer only to supported world objects', () => {
  const { data, sources } = catalogue()
  validateContent(data, sources)
  for (const quest of data.quests) {
    for (const target of quest.startTargets ?? []) {
      assert.ok(['npc', 'container', 'interaction', 'room', 'vehicle'].includes(target.kind), quest.id)
    }

    for (const stage of quest.stages) {

      for (const target of stage.targets ?? []) {
        assert.ok(['npc', 'container', 'interaction', 'room', 'vehicle'].includes(target.kind))
      }
    }
  }
})

test('unknown quest start/stage target IDs identify the authored quest and target field', () => {
  for (const kind of ['npc', 'container', 'interaction', 'room', 'vehicle']) {
    const { data, sources } = catalogue()
    const quest = data.quests.find(quest => quest.id === 'first-steps')
    quest.stages[0].targets = [{ kind, id: 'missing-target' }]
    assert.throws(() => validateContent(data, sources),
      /uests\/introduction\/first-steps.json.stages\[0\].targets\[0\].id: unknown/)
  }
  const { data, sources } = catalogue()
  data.quests.find(quest => quest.id === 'first-steps').startTargets = [{ kind: 'npc', id: 'missing-target' }]
  assert.throws(() => validateContent(data, sources),
    /uests\/introduction\/first-steps.json.startTargets\[0\].id/)
})



test('radiant marker IDs resolve from the same saved parameters as objective triggers', () => {
  const data = content()
  const shipment = data.quests.find(quest => quest.id === 'smuggler-delivery')
  const route = { sourceId: shipment.destinations[0].id, destinationId: shipment.destinations[1].id }
  const resolved = resolveQuest(shipment, route)
  assert.equal(resolved.stages[0].targets.find(t => t.kind === 'container').id,
    resolved.stages[0].trigger.containerId)
  assert.equal(resolved.stages[1].targets.find(t => t.kind === 'container').id,
    resolved.stages[1].trigger.containerId)
  const request = data.quests.find(quest => quest.id === 'find-item')
  const generated = resolveQuest(request, { sourceId: request.destinations[0].id,
    destinationId: request.destinations[1].id, itemId: request.findItemOptions[0].id })
  assert.ok(generated.stages.every(stage => stage.targets.every(target =>
    target.kind === 'npc')))
  assert.equal(generated.stages.some(stage => stage.targets.some(target => target.id.startsWith('$'))), false)
})
