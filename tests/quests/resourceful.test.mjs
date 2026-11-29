import test from 'node:test'
import assert from 'node:assert/strict'
import { content } from '../helpers/content.mjs'
import { InventoryService } from '../../src/app/services/inventory/InventoryService.ts'
import { QuestService } from '../../src/app/services/quests/QuestService.ts'
import { emptyPerks, progressForAction } from '../../src/domain/character/perks/perks.ts'

const data = content()

for (const actions of [['itemScrapped', 'lockPicked'], ['lockPicked', 'itemScrapped']]) {
  test(`resourceful saves either objective order and rewards once: ${actions}`, () => {
    let perks = emptyPerks()
    let rewards = 0
    const inventory = new InventoryService(data.items, [], () => 0, [])
    const quests = new QuestService(data.quests, inventory, () => {}, undefined,
      Math.random, id => {
        if (id !== 'resourceful') return
        rewards++
        perks = progressForAction(perks, data.ui.perks, 'resourcefulFinished')
      })
    quests.startInitialQuests()
    assert.equal(quests.isActive('resourceful'), true)
    assert.equal(quests.isActive('well-trained'), true)
    for (const action of actions) quests.recordAction(action)
    quests.recordAction('workAsked')
    assert.equal(quests.isCompleted('resourceful'), false)
    quests.recordAction(actions[0])
    quests.recordAction(actions[0])
    quests.restoreState(quests.getSnapshot().progress)
    assert.equal(quests.isCompleted('resourceful'), false)
    quests.recordAction(actions[1])
    for (const action of actions) quests.recordAction(action)
    assert.equal(quests.isCompleted('resourceful'), true)
    assert.equal(rewards, 1)
    assert.ok(perks.acquired.includes('resourceful'))
    assert.deepEqual(data.ui.perks.find(perk => perk.id === 'resourceful').skillModifiers,
      { scraper: 1, lockpicking: 1 })
  })
}
