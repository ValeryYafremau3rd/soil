import test from 'node:test'
import assert from 'node:assert/strict'
import { markerSetup } from '../../helpers/questMarkers.mjs'

test('new NPC offers show their explicit start-point quest name overhead', () => {
  const s = markerSetup()
  const quest = s.data.quests.find(quest => quest.id === 'mechanic-scrap')
  assert.ok(s.namesAt('npc', 'worker').includes(quest.name))
  assert.equal(s.markers.getSnapshot().quests.find(q => q.id === quest.id).status, 'inactive')
  assert.equal(s.markers.getSnapshot().quests.find(q => q.id === quest.id).available, true)
})

test('Pavel work hints follow explicit targets while tutorial stages without targets stay hidden', () => {
  const s = markerSetup()
  s.quests.startInitialQuests()
  const first = s.data.quests.find(quest => quest.id === 'first-steps').name
  const work = s.data.quests.find(quest => quest.id === 'find-work').name
  assert.equal(s.namesAt('npc', 'citizen-clerk').includes(first), false)
  assert.ok(s.labels('find-work').some(label => label.binding.id === 'citizen-clerk' && !label.ready))
  const progress = s.quests.getSnapshot().progress.map(run => run.questId === 'first-steps'
    ? { ...run, stageIndex: s.data.quests.find(quest => quest.id === run.questId).stages.length } : run)
  s.quests.restoreState(progress)
  assert.ok(s.namesAt('npc', 'citizen-clerk').includes(work))
  assert.equal(s.quests.advanceDialogue('find-work', 'citizen-clerk', 'find-work-ask'), true)
  assert.equal(s.namesAt('npc', 'citizen-clerk').includes(work), false)
  for (const npc of ['citizen-mechanic', 'bartender', 'cashier', 'citizen-nurse']) {
    assert.ok(s.labels('find-work').some(label => label.binding.id === npc), npc)
  }
})

test('active hand-in hints recheck carried items and vanish after finishing', () => {
  const s = markerSetup()
  s.restore('cashier-1', 1)
  const name = s.quests.definitions.find(q => q.id === 'cashier-1').name
  const handIn = () => s.labels('cashier-1').some(label => label.ready
    && label.binding.kind === 'npc' && label.binding.id === 'bartender')
  assert.equal(handIn(), false)
  s.inventory.grantItems([{ itemId: 'beer-bottle', quantity: 1 }])
  assert.ok(handIn())
  s.quests.advanceDialogue('cashier-1', 'bartender', 'cashier-1-deliver-0')
  assert.equal(s.namesAt('npc', 'bartender').includes(name), false)
})

test('radiant offers stay tracked but hidden until accepted', () => {
  const s = markerSetup()
  s.quests.startInitialQuests()
  const radiant = s.markers.getSnapshot().quests.filter(quest => quest.radiant)
  assert.equal(radiant.length, 4)
  assert.equal(s.markers.getSnapshot().labels.some(label => radiant.some(q => q.id === label.questId)), false)
  assert.ok(s.quests.startForTesting('courier-delivery'))
  const quest = s.markers.getSnapshot().quests.find(quest => quest.id === 'courier-delivery')
  assert.equal(quest.status, 'active')
  assert.ok(s.labels(quest.id).length > 0)
  assert.equal(s.labels(quest.id).every(label => label.stageId !== undefined), true)
})
