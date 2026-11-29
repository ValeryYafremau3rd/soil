/** Reads authored definitions in stable order and registers their diagnostic source paths. */
export class ContentFileRegistry {
  private readonly files: Record<string, unknown>
  private readonly sources: Record<string, string>
  private readonly origins: Map<object, string>

  /**
   * Bind prepared content files and diagnostic maps for one assembly operation.
   * @param {Record<string, unknown>} files - Expanded content indexed by relative path.
   * @param {Record<string, string>} sources - Shared diagnostic map populated during assembly.
   * @param {Map<object, string>} origins - Source paths for expanded location definitions.
   */
  constructor(
    files: Record<string, unknown>,
    sources: Record<string, string>,
    origins: Map<object, string>,
  ) {
    this.files = files
    this.sources = sources
    this.origins = origins
  }

  /**
   * Discover immediate definitions or recursive item/quest definitions in stable order.
   * @param {string} folder - Content folder relative to src/content.
   * @returns {[string, unknown][]} Authored paths and values in compatibility-sensitive order.
   */
  private entries(folder: string): [string, unknown][] {
    const prefix = `./${folder}/`
    const recursive = folder === 'items' || folder === 'uests' || folder === 'furniture/types'
    return Object.entries(this.files).filter(([path]) => {
      const belongsToFolder = path.startsWith(prefix) && path.endsWith('.json')
      const depthAllowed = recursive || !path.slice(prefix.length).includes('/')
      return belongsToFolder && depthAllowed
    }).sort(([a], [b]) => recursive
      ? a.split('/').pop()!.localeCompare(b.split('/').pop()!) || a.localeCompare(b)
      : a.localeCompare(b))
  }

  /**
   * Build a filename-keyed registry and preserve any source paths registered earlier.
   * @param {string} folder - Authored definition folder.
   * @param {string} target - Runtime diagnostic namespace.
   * @returns {Record<string, unknown>} Registry of authored values keyed by filename.
   */
  registry(folder: string, target: string): Record<string, unknown> {
    return Object.fromEntries(this.entries(folder).map(([path, value]) => {
      const id = path.split('/').pop()!.slice(0, -5)
      this.sources[`${target}.${id}`] ??= `src/content/${path.slice(2)}`
      if (folder === 'dialogues') {
        this.sources[`dialogues/${id}.json`] = `src/content/${path.slice(2)}`
      }
      return [id, value]
    }))
  }

  /**
   * Validate filename identity before registering a list's indexed source paths.
   * @param {string} folder - Authored list folder.
   * @returns {{ path: string; value: Record<string, unknown> }[]} Validated file/value pairs.
   */
  private definitions(folder: string): { path: string; value: Record<string, unknown> }[] {
    return this.entries(folder).map(([path, value]) => {
      const isObject = value !== null && typeof value === 'object' && !Array.isArray(value)
      const expectedId = path.split('/').pop()!.slice(0, -5)
      if (!isObject || (value as { id?: unknown }).id !== expectedId) {
        throw new Error(`src/content/${path.slice(2)}: id must match the filename`)
      }
      return { path, value: value as Record<string, unknown> }
    })
  }

  /**
   * Read a validated list, retaining location order and original expanded-building paths.
   * @param {string} folder - Content folder; items and quests may use nested folders.
   * @param {string} [target=folder] - Runtime diagnostic namespace.
   * @returns {Record<string, unknown>[]} Authored objects in stable runtime order.
   */
  list(folder: string, target = folder): Record<string, unknown>[] {
    const values = this.definitions(folder)
    if (folder === 'locations') {
      values.sort((a, b) => Number(a.value.order ?? 0) - Number(b.value.order ?? 0))
    }
    return values.map(({ path, value }, index) => {
      const source = this.origins.get(value) ?? `src/content/${path.slice(2)}`
      this.sources[`${target}.json[${index}]`] = source
      this.sources[`${target}.json.${value.id}`] = source
      if (folder === 'locations' && Array.isArray(value.buildings)) {
        for (const [buildingIndex, building] of value.buildings.entries()) {
          if (this.origins.has(building)) {
            const key = `locations.json[${index}].buildings[${buildingIndex}]`
            this.sources[key] = this.origins.get(building)!
          }
        }
      }
      return value
    })
  }
}
