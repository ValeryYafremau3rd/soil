/**
 * Flatten location-owned placements while retaining precise authored diagnostic paths.
 * @param {Record<string, unknown>} location - Expanded location definition.
 * @param {number} index - Location index in the stable runtime order.
 * @param {string} field - Placement collection to flatten: containers, taskboards or furniture.
 * @param {unknown[]} target - Runtime placement array extended in authored order.
 * @param {Record<string, string>} sources - Diagnostic source paths updated for each placement.
 * @param {Map<object, string>} origins - Original source locations before file expansion.
 * @returns {void} Adds inherited location IDs; rejects malformed or conflicting ownership.
 */
export function collectLocationPlacements(
  location: Record<string, unknown>,
  index: number,
  field: string,
  target: unknown[],
  sources: Record<string, string>,
  origins: Map<object, string>,
): void {
  const path = `${sources[`locations.json[${index}]`]}.${field}`
  const entries = location[field] === undefined ? [] : location[field]
  if (!Array.isArray(entries)) throw new Error(`${path}: expected an array`)

  for (const [placementIndex, placement] of entries.entries()) {
    const source = origins.get(placement as object) ?? `${path}[${placementIndex}]`
    const isObject = placement !== null && typeof placement === 'object'
      && !Array.isArray(placement)
    if (!isObject) throw new Error(`${source}: expected an object`)

    if ('locationId' in placement) {
      throw new Error(`${source}: locationId is inherited from the location`)
    }

    const object = { ...placement, locationId: location.id } as Record<string, unknown>
    sources[`${field}.json.placements[${target.length}]`] = source
    sources[`${field}.json.placements.${object.id}`] = source
    target.push(object)
  }
}
