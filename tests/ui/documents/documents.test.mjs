import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { UI_CONFIG } from '../../../src/content/runtime/interface/ui.ts'

test('configured document destinations ship complete PDFs under public', () => {
  for (const document of Object.values(UI_CONFIG.documents)) {
    assert.ok(document.label)
    assert.match(document.path, /^docs\/[A-Za-z0-9.-]+\.pdf$/)
    const shipped = readFileSync(`public/${document.path}`)
    assert.equal(shipped.subarray(0, 5).toString(), '%PDF-')
    assert.match(shipped.subarray(-64).toString(), /%%EOF\s*$/, document.path)
  }
})
