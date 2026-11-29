import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

/**
 * Inspect direct file counts without counting subfolders as files.
 * @param {string} root - Source or test tree relative to the repository root.
 * @returns {string[]} Folders exceeding five code files or ten content/test files.
 */
function crowdedFolders(root) {
  const base = fileURLToPath(new URL(`../../${root}/`, import.meta.url))
  const directories = [base, ...readdirSync(base, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => path.join(entry.parentPath, entry.name))]
  return directories.flatMap(directory => {
    const files = readdirSync(directory, { withFileTypes: true }).filter(entry => entry.isFile())
    const isContent = directory.replaceAll('\\', '/').includes('/src/content')
    const hasCode = files.some(entry => /\.(ts|tsx|css)$/.test(entry.name))
    if (root !== 'tests' && !isContent && !hasCode) return []
    const limit = root === 'tests' || isContent ? 10 : 5
    return files.length > limit ? [`${directory}: ${files.length} files (limit ${limit})`] : []
  })
}

test('code folders have at most five files; content and test folders have at most ten', () => {
  assert.deepEqual([...crowdedFolders('src'), ...crowdedFolders('tests')], [])
})
