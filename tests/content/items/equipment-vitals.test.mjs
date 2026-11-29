import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { validateContent } from '../../../src/app/content/validateContent.ts'

test('equipment vital capacities require nonconsumable gear and positive amounts', () => {
  for (const patch of [
    { equipmentSlot: undefined },
    { consumable: true },
    { vitalBonuses: {} },
    { vitalBonuses: { health: 0 } },
    { vitalBonuses: { health: -1 } },
    { vitalBonuses: { health: 1.5 } },
    { vitalBonuses: { unknown: 10 } },
  ]) {
    const data = content()
    Object.assign(data.items.find(item => item.id === 'work-jacket'), patch)
    assert.throws(() => validateContent(data), /vitalBonuses/)
  }
  assert.doesNotThrow(() => validateContent(content()))
})
