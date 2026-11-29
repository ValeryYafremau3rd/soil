import assert from 'node:assert/strict'
import test from 'node:test'
import { assembleContent } from '../../../src/app/content/assembleContent.ts'
import { validateContent } from '../../../src/app/content/validateContent.ts'
import { contentFiles } from '../../helpers/content.mjs'

test('quest chain folders preserve all content and runtime order from flat discovery', () => {
  const files = contentFiles()
  const flat = Object.fromEntries(Object.entries(files).map(([path, value]) => [
    path.startsWith('./uests/') ? `./uests/${path.split('/').at(-1)}` : path, value,
  ]))
  const nested = assembleContent(files)
  assert.deepEqual(nested.data, assembleContent(flat).data)
  validateContent(nested.data, nested.sources)
  for (const [path, quest] of Object.entries(files).filter(([path]) => path.startsWith('./uests/'))) {
    assert.equal(path.split('/').length, 4, path)
    assert.equal(nested.sources[`quests.json.${quest.id}`], `src/content/${path.slice(2)}`)
  }
})

test('deeply nested quests are discovered and filename failures identify their actual source', () => {
  const files = contentFiles()
  const original = './uests/factory/factory-missing-worker.json'
  const nested = './uests/factory/investigation/factory-missing-worker.json'
  files[nested] = files[original]
  delete files[original]
  const catalogue = assembleContent(files)
  assert.equal(catalogue.sources['quests.json.factory-missing-worker'],
    `src/content/${nested.slice(2)}`)
  files[nested] = { ...files[nested], id: 'incorrect' }
  assert.throws(() => assembleContent(files),
    /uests\/factory\/investigation\/factory-missing-worker.json: id must match/)
})
