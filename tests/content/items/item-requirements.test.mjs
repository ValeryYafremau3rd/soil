import assert from 'node:assert/strict'
import test from 'node:test'
import { catalogue, content } from '../../helpers/content.mjs'
import { validateContent } from '../../../src/app/content/validateContent.ts'
import { createCharacter } from '../../../src/domain/skills/character.ts'
import classes from '../../../src/content/classes.json' with { type: 'json' }
import { itemBonuses, unmetItemRequirements } from '../../../src/domain/inventory/items.ts'

test('specialist equipment uses practical requirements and education lowers the gate', () => {
  const items = Object.fromEntries(content().items.map(item => [item.id, item]))
  for (const id of ['crowbar', 'service-pistol', 'medical-case', 'triquetra-pendant']) {
    const item = items[id]
    assert.equal(item.eruditionRequired, undefined, id)
    assert.ok(Object.values(item.skillRequirements).every(level => level > 0 && level <= 30), id)
    assert.ok(unmetItemRequirements(item, { erudition: 0 }).length, id)
    assert.deepEqual(unmetItemRequirements(item, { erudition: 20 }), [], id)
  }
  assert.deepEqual(items['mechanics-scraper'].bonus, { skill: 'scraper', amount: 2 })
  assert.deepEqual(items['health-magazine-erudition'].skillRequirements, { medicine: 4 })
})

test('basic goods are ungated and authored requirements remain within supported limits', () => {
  const { items } = content()
  for (const item of items) {
    if (item.eruditionRequired !== undefined) {
      assert.ok(Number.isInteger(item.eruditionRequired) && item.eruditionRequired <= 30, item.id)
    }
    for (const required of Object.values(item.skillRequirements ?? {})) {
      assert.ok(Number.isInteger(required) && required >= 1 && required <= 30, item.id)
    }
    if (!item.equipmentSlot && (['Food', 'Drink', 'Currency', 'Quest', 'Scrap', 'Supply'].includes(item.category)
      || ['bandage', 'balm-tin'].includes(item.id) || item.keys)) {
      assert.deepEqual(unmetItemRequirements(item, { erudition: 0 }), [], item.id)
    }
    for (const bonus of itemBonuses(item)) assert.ok(bonus.amount >= 1 && bonus.amount <= 3, item.id)
  }
  for (const definition of classes) {
    const character = createCharacter(definition)
    for (const itemId of definition.startingItems) {
      assert.deepEqual(unmetItemRequirements(items.find(item => item.id === itemId),
        character.skills), [], `${definition.id}: ${itemId}`)
    }
  }
})

test('education requirements are optional and specialist gates validate independently', () => {
  const { data, sources } = catalogue()
  delete data.items.find(item => item.id === 'hammer').eruditionRequired
  assert.doesNotThrow(() => validateContent(data, sources))
})

test('content rejects specialist requirements above thirty', () => {
  const { data, sources } = catalogue()
  data.items.find(item => item.id === 'hammer').skillRequirements = { scraper: 31 }
  assert.throws(() => validateContent(data, sources), /skillRequirements.scraper/)
})