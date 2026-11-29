import type { TravelLocation } from '../../../app/contracts/world/travel'

/**
 * Reuse the authored gameplay screenshot in the city map, destination picker and Notes.
 * @param {object} props - District whose screenshot is displayed alongside its name.
 * @param {TravelLocation} props.location - Location with an optional public preview asset.
 * @returns {Element | null} Decorative screenshot, omitted for locations without one.
 */
export function LocationPreview({ location }: { location: TravelLocation }) {
  if (!location.previewImage) return null

  return <img className="location-preview" alt="" draggable={false}
    src={`${import.meta.env.BASE_URL}${location.previewImage}`} />
}
