import type { TravelLocation } from '../../../app/contracts/world/travel'
import './map.css'
import { LocationPreview } from './LocationPreview'

/**
 * Show district connections and all relevant quest names without hiding overflowed titles.
 * @param {object} options - Travel locations, current district and quest markers by location ID.
 * @returns {Element} Map schematic with an accessible quest list on each district.
 */
export function LocationMap({ locations, currentId, questMarkers = {} }: {
  locations: readonly TravelLocation[]
  currentId: string
  questMarkers?: Readonly<Record<string, readonly string[]>>
}) {
  const ordered: TravelLocation[] = []
  const seen = new Set<string>()

  for (const root of [...locations.filter(location => !location.connections?.left), ...locations]) {
    let location: TravelLocation | undefined = root
    while (location && !seen.has(location.id)) {
      seen.add(location.id)
      ordered.push(location)
      const nextId: string | undefined = location.connections?.right
      location = locations.find(candidate => candidate.id === nextId)
    }
  }

  return <section className="city-map" aria-label="Location connections">
    <ol className="location-map">{ordered.map((
      location,
      index
    ) => <li key={location.id}>
        {index > 0 && <span className="location-map__link" aria-hidden="true">{ordered[index - 1].connections?.right === location.id ? '↔' : '·'}</span>}
        <div className={`location-map__district ${location.id === currentId ? 'is-current' : ''}`} aria-current={location.id === currentId ? 'location' : undefined}>
          <strong>{location.name}</strong>
          <LocationPreview location={location} />
          {location.id === currentId && <span>You are here</span>}
          {!!questMarkers[location.id]?.length && <ul className="location-map__quests"
            aria-label={`Quests in ${location.name}`}>
            {questMarkers[location.id].map(name => <li key={name}>{name}</li>)}
          </ul>}
        </div>
      </li>)}</ol>
  </section>
}
