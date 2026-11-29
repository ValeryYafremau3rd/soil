import { LOCATIONS } from '../../../content/runtime/world/locations'
import { LocationPreview } from '../../travel/map/LocationPreview'
import { LocationBuildings, LocationContainers } from './LocationNoteDetails'
import './location-note.css'

/**
 * Present a discovered district as an illustrated journal entry with grouped details.
 * @param {{ id: string }} options - Authored location identifier selected in Notes.
 * @returns {Element} Location photograph, description and structured reference sections.
 */
export function LocationNote({ id }: { id: string }) {
  const location = LOCATIONS.find(candidate => candidate.id === id)!

  return <article className="location-note">
    <header className="location-note-header">
      <LocationPreview location={location} />
      <div className="location-note-caption">
        <h3>{location.name}</h3>
        <p>{location.description}</p>
      </div>
    </header>
    <LocationBuildings location={location} />
    <LocationContainers location={location} />
  </article>
}
