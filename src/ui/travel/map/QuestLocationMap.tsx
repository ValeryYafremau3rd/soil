import { useSyncExternalStore } from 'react'
import type { QuestMarkerController } from '../../../app/contracts/progression/questMarkers'
import type { TravelController } from '../../../app/contracts/world/travel'
import { LocationMap } from './LocationMap'

/**
 * Keep map quest labels synchronized with their existing gameplay state owners.
 * @param {object} props - Read-only travel state and the session's shared quest marker index.
 * @returns {Element} District map with current active and available quest titles.
 */
export function QuestLocationMap({ travel, markers }: {
  travel: TravelController
  markers: QuestMarkerController
}) {
  const snapshot = useSyncExternalStore(travel.subscribe, travel.getSnapshot)
  const quests = useSyncExternalStore(markers.subscribe, markers.getSnapshot)
  return <LocationMap locations={snapshot.locations} currentId={snapshot.currentLocationId}
    questMarkers={quests.locations} />
}
