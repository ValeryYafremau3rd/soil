import type { ContainerSeed } from '../../../domain/inventory/storage/loot'
import config from '../../../content/skills.json' with { type: 'json' }
import parts from '../../../content/loot-tables/vehicle-parts.json' with { type: 'json' }
import valuables from '../../../content/loot-tables/vehicle-valuables.json' with { type: 'json' }

const tables = { parts, valuables }

/**
 * Build daily vehicle compartments with guaranteed rewards and weighted random finds.
 * @param {readonly { id: string; locationId: string; }[]} vehicles - Searchable vehicle placements.
 * @returns {ContainerSeed[]} Persistent compartments that reroll their extra finds each morning.
 */
export function vehicleSeeds(vehicles: readonly {
  id: string
  locationId: string
}[]): ContainerSeed[] {
  return vehicles.flatMap(vehicle => ['parts', 'valuables'].map(kind => ({
    id: `${vehicle.id}:${kind}`, locationId: vehicle.locationId, name: 'Vehicle search',
    items: config.vehicleSearch[kind as 'parts' | 'valuables'],
    loot: tables[kind as 'parts' | 'valuables'],
  })))
}

