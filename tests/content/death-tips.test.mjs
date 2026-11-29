import assert from 'node:assert/strict'
import test from 'node:test'
import { catalogue } from '../helpers/content.mjs'
import { validateContent } from '../../src/app/content/validateContent.ts'

test('death tips assemble from their owning JSON and require a nonempty pool', () => {
  const { data, sources } = catalogue()
  assert.equal(sources['ui.json.death'], 'src/content/ui/death.json')
  assert.doesNotThrow(() => validateContent(data, sources))
  assert.ok(data.ui.death.tips.length >= 10)
  assert.equal(new Set(data.ui.death.tips).size, data.ui.death.tips.length)
  assert.ok(data.ui.death.tips.every(tip => typeof tip === 'string' && tip.trim()))
  const broken = structuredClone(data)
  broken.ui.death.tips = []
  assert.throws(() => validateContent(broken), /death.tips/)
})
