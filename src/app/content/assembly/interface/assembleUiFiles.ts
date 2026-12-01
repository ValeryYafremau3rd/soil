const SECTIONS = {
  death: 'death',
  story: 'story',
  'location-transition': 'locationTransition',
  'consumable-buffs': 'consumableBuffs',
  perks: 'perks',
  menus: 'menus',
  stats: 'stats',
  'selection-keys': 'selectionKeys',
  controls: 'controls',
  rest: 'rest',
  lockpicking: 'lockpicking',
  travel: 'travel',
  documents: 'documents',
  creator: 'creator',
} as const

const INVENTORY_FIELDS = [
  'itemSheet',
  'itemIconSize',
  'detailIconSize',
  'noteIconSize',
  'gridColumns',
  'minimumContainerSlots'
]

const INVENTORY_SECTIONS = new Set(['inventory', 'consumable-buffs', 'selection-keys', 'perks'])

/**
 * Resolve a UI section's authored folder without changing its runtime field name.
 * @param {string} name - Section basename used by UI assembly.
 * @returns {string} Content-relative path for the section's owning JSON file.
 */
function sectionPath(name: string): string {
  const folder = INVENTORY_SECTIONS.has(name) ? 'ui/inventory' : 'ui'
  return `./${folder}/${name}.json`
}

/**
 * Assemble UI sections into the existing validated runtime format.
 * @param {Record<string, unknown>} files - The files supplied to this operation.
 * @param {Record<string, string>} sources - The sources supplied to this operation.
 * @returns {Record<string, unknown>} The result described by the TypeScript return signature.
 */
export function assembleUiFiles(
  files: Record<string, unknown>,
  sources: Record<string, string>
): Record<string, unknown> {
  const paths = Object.keys(files).filter(path => path.startsWith('./ui/'))
  if (!paths.length) return files

  if ('./ui.json' in files) throw new Error('src/content/ui: duplicate UI definition ./ui.json')

  const expanded = { ...files }
  const ui: Record<string, unknown> = {}
  const consumed = new Set<string>()

  /**
   * Perform read.
   * @param {string} name - The name supplied to this operation.
   * @returns {unknown} The result described by the TypeScript return signature.
   */
  function read(name: string): unknown {
    const path = sectionPath(name)
    if (!(path in files)) throw new Error(`src/content/${path.slice(2)}: missing UI section`)

    consumed.add(path)
    delete expanded[path]

    return files[path]
  }
  const inventory = read('inventory')
  if (!inventory || typeof inventory !== 'object' || Array.isArray(inventory)) throw new Error('src/content/ui/inventory/inventory.json: expected an object')

  Object.assign(ui, inventory)

  for (const field of Object.keys(inventory)) {
    if (!INVENTORY_FIELDS.includes(field)) throw new Error(`src/content/ui/inventory/inventory.json.${field}: unknown inventory field`)
  }
  // Also map missing inventory fields to their owning file.
  for (const field of INVENTORY_FIELDS) sources[`ui.json.${field}`] = `src/content/ui/inventory/inventory.json.${field}`

  for (const [name, field] of Object.entries(SECTIONS)) {
    ui[field] = read(name)
    sources[`ui.json.${field}`] = `src/content/${sectionPath(name).slice(2)}`
  }

  for (const path of paths) {
    if (!consumed.has(path)) throw new Error(`src/content/${path.slice(2)}: unrecognized UI content file`)
  }

  sources['ui.json'] = 'src/content/ui'
  expanded['./ui.json'] = ui

  return expanded
}
