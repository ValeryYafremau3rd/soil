import assert from 'node:assert/strict'
import test from 'node:test'
import { content, contentFiles } from '../../helpers/content.mjs'
import { validateContent } from '../../../src/app/content/validateContent.ts'
import { itemGroup } from '../../../src/ui/notes/items/itemGroups.ts'

test('Other contains materials, electronics and unequippable tools without bonuses', () => {
  const files = contentFiles()
  const data = content()
  const expected = [
    'batteries', 'cloth', 'leather', 'oil',
    'boris-apartment-keys', 'key-ring', 'lockpick', 'mother-safe-key',
  ]
  assert.deepEqual(data.items.filter(item => item.category === 'Other').map(item => item.id).sort(),
    expected.sort())
  for (const id of expected) assert.equal(files[`./items/other/${id}.json`].category, 'Other')
  assert.ok(data.items.every(item => !['Material', 'Electronics'].includes(item.category)))
  assert.ok(data.items.filter(item => item.category === 'Tool').every(item => item.equipmentSlot))
  for (const item of data.items.filter(item => item.category === 'Other')) {
    assert.equal(item.bonus, undefined, item.id)
    assert.equal(item.bonuses, undefined, item.id)
    assert.equal(item.vitalBonuses, undefined, item.id)
  }
  validateContent(data)
})

test('Other items share one Notes group while equipment keeps its slot group', () => {
  const items = Object.fromEntries(content().items.map(item => [item.id, item]))
  for (const id of ['cloth', 'batteries', 'lockpick', 'key-ring']) {
    assert.equal(itemGroup(items[id]), 'Other')
  }
  for (const id of ['light-bulb', 'multimeter']) {
    assert.equal(items[id].category, 'Tool')
    assert.equal(itemGroup(items[id]), 'Equipment: Tool')
  }
  assert.equal(items.screwdriver.category, 'Tool')
  assert.equal(itemGroup(items.screwdriver), 'Equipment: Tool')
})
