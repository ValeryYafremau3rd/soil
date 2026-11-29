import type { TravelSnapshot } from '../../../app/contracts/world/travel'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import { SelectionList } from '../../components/controls/SelectionList'
import { LocationPreview } from '../map/LocationPreview'

const labels = UI_CONFIG.travel

/**
 * Format the service's live fare with the correct currency unit or free-travel label.
 * @param {number} amount - Current bus fare in whole thalers.
 * @returns {string} Fare with singular/plural currency wording.
 */
function formatFare(amount: number): string {
  if (amount === 0) return labels.freeFare

  const template = amount === 1 ? labels.singularFareFormat : labels.fareFormat
  return template.replace('{amount}', String(amount))
}

/**
 * Show bus destinations as screenshot-and-text rows using shared list navigation.
 * @param {object} props - Current travel snapshot and typed destination action.
 * @param {TravelSnapshot} props.snapshot - Destinations, live fare and payment feedback.
 * @param {(id: string) => void} props.onChoose - Requests travel through the service.
 * @returns {Element} Destination list with screenshots on the left and text on the right.
 */
export function BusDestinations({ snapshot, onChoose }: {
  snapshot: TravelSnapshot
  onChoose: (id: string) => void
}) {
  const destinations = snapshot.locations.filter(location => location.id !== snapshot.currentLocationId)
  const items = destinations.map(location => ({
    id: location.id, label: location.name, detail: location.description,
    icon: <LocationPreview location={location} />,
  }))

  return <section className="bus-destinations">
    <header className="bus-destinations__header">
      <h2>{labels.title}</h2>
      <p>{labels.fareLabel}: <strong>{formatFare(snapshot.busFare)}</strong></p>
    </header>
    <p className="bus-destinations__prompt">{labels.chooseDestination}</p>
    <SelectionList label={labels.chooseDestination} items={items} onChoose={onChoose} />
    {snapshot.paymentFailed && <p className="bus-destinations__error" role="status">
      {labels.paymentFailed}
    </p>}
    <p className="bus-destinations__hint">{labels.navigationHint}</p>
  </section>
}
