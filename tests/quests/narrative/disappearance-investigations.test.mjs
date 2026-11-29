import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'
import { emptyStory } from '../../helpers/story.mjs'

for (const [name, npc, point] of [
  ['dusan', 'citizen-mechanic', 'dusan-confiscation-notice'],
  ['milena', 'stranger', 'milena-detention-notice'],
  ['elena', 'citizen-caretaker', 'resident-confiscation-notice'],
]) {
  test(name + ' disappearance starts a marked, persistent investigation with no reward', () => {
    const s = markerSetup()
    const id = 'check-on-' + name
    assert.equal(s.quests.isActive(id), false)
    assert.equal(s.story.interact(point), false)
    s.story.restoreState({ ...emptyStory(), consequences: [{ npcId: npc, day: 2 }] })
    assert.equal(s.quests.isActive(id), false)
    s.daytime.advance(1)
    assert.equal(s.quests.isActive(id), true)
    assert.ok(s.labels(id, true).some(label => label.target.id === point))
    const inventory = structuredClone(s.inventory.getSnapshot())
    assert.equal(s.story.interact(point), true)
    assert.equal(s.dialogue.getSnapshot().conversation.kind, 'investigation')
    assert.equal(s.quests.isCompleted(id), true)
    assert.deepEqual(s.inventory.getSnapshot(), inventory)
    assert.equal(s.labels(id).length, 0)
    const progress = structuredClone(s.quests.getSnapshot().progress)
    const story = structuredClone(s.story.getSnapshot())
    s.quests.restoreState(progress)
    s.story.restoreState(story)
    s.story.interact(point)
    assert.equal(s.quests.isCompleted(id), true)
    assert.equal(s.quests.getSnapshot().progress.filter(run => run.questId === id).length, 1)
    assert.deepEqual(s.inventory.getSnapshot(), inventory)
  })
}
