import { useSyncExternalStore } from 'react'
import type { TravelController } from '../../../app/contracts/world/travel'
import { Modal } from '../../components/modal/Modal'
import { SelectionList } from '../../components/controls/SelectionList'
import { BusDestinations } from './BusDestinations'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import './travel.css'

/**
 * Perform travel menu.
 * @param {{ travel: TravelController }} options - The options supplied to this operation.
 * @returns {Element | null} The result described by the TypeScript return signature.
 */
export function TravelMenu({ travel }: {
  travel: TravelController
}) {
  const snapshot = useSyncExternalStore(travel.subscribe, travel.getSnapshot)
  if (!snapshot.menuOpen) return null

  if (snapshot.mode === 'walk') {
    const destination = snapshot.locations.find(location => location.id === snapshot.destinationId)
    if (!destination) return null

    return <Modal title="Travel" onClose={travel.closeTravel} className="travel-menu" hideHeader>
      <SelectionList label="Travel destination" items={[{ id: destination.id, label: `Travel to ${destination.name}` }]}
        onChoose={travel.travelTo} />
    </Modal>
  }

  return <Modal title={UI_CONFIG.travel.title} onClose={travel.closeTravel}
    className="travel-menu travel-menu--bus" hideHeader>
    <BusDestinations snapshot={snapshot} onChoose={travel.travelTo} />
  </Modal>
}
