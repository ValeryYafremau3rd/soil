import type { TravelLocation } from '../../../app/contracts/world/travel'
import { BUILDINGS } from '../../../content/runtime/world/buildings'
import { ROOMS } from '../../../content/runtime/world/rooms'
import {
  CONTAINER_PLACEMENTS, CONTAINER_TYPES,
} from '../../../content/runtime/inventory/containers'

/**
 * List enabled buildings with floor and room counts in a separate metadata column.
 * @param {{ location: TravelLocation }} props - District containing building placements.
 * @returns {Element} Labeled building reference section.
 */
export function LocationBuildings({ location }: { location: TravelLocation }) {
  const buildings = location.buildings.filter(placement => placement.enabled !== false)

  return <section className="location-note-section" aria-label="Buildings">
    <h4>Buildings <span>{buildings.length}</span></h4>
    <ul className="location-note-rows">
      {buildings.map(placement => {
        const building = BUILDINGS[placement.type]
        const floors = building.inner.floors.length
        const rooms = building.rooms?.length ?? 0
        return <li key={placement.id}>
          <strong>{building.name}</strong>
          <span>{floors} {floors === 1 ? 'floor' : 'floors'}
            {rooms > 0 && ` · ${rooms} ${rooms === 1 ? 'room' : 'rooms'}`}</span>
        </li>
      })}
    </ul>
  </section>
}

/**
 * Resolve the readable interior or outdoor position of a district's container.
 * @param {TravelLocation} location - District supplying building and room names.
 * @param {(typeof CONTAINER_PLACEMENTS)[number]} container - Authored container placement.
 * @returns {string} Position heading for grouping containers.
 */
function containerPosition(
  location: TravelLocation,
  container: (typeof CONTAINER_PLACEMENTS)[number],
): string {
  if (container.space === 'outside') return 'Outdoors'
  const placement = location.buildings.find(building => building.id === container.buildingId)
  const building = placement && BUILDINGS[placement.type]
  const room = building?.rooms?.find(candidate => candidate.id === container.roomId)
  const interior = room ? ROOMS[room.type].name
    : container.floor !== undefined ? `Floor ${container.floor + 1}` : undefined
  return [building?.name, interior].filter(Boolean).join(' · ')
}

/**
 * Group identical containers by position so repeated placements remain easy to scan.
 * @param {{ location: TravelLocation }} props - District whose container placements are listed.
 * @returns {Element} Container groups with counts of repeated container types.
 */
export function LocationContainers({ location }: { location: TravelLocation }) {
  const containers = CONTAINER_PLACEMENTS.filter(entry => entry.locationId === location.id)
  const groups = new Map<string, Map<string, number>>()
  for (const container of containers) {
    const position = containerPosition(location, container)
    const entries = groups.get(position) ?? new Map<string, number>()
    entries.set(container.type, (entries.get(container.type) ?? 0) + 1)
    groups.set(position, entries)
  }

  return <section className="location-note-section" aria-label="Location containers">
    <h4>Containers <span>{containers.length}</span></h4>
    {Array.from(groups, ([position, entries]) => <div key={position}>
      <h5>{position}</h5>
      <ul className="location-note-rows">
        {Array.from(entries, ([type, count]) => <li key={type}>
          <strong>{CONTAINER_TYPES[type].name}</strong><span>× {count}</span>
        </li>)}
      </ul>
    </div>)}
  </section>
}
