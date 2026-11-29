import { ITEM_BY_ID } from "../../content/runtime/inventory/items"
import { LOCATIONS } from "../../content/runtime/world/locations"
import { NPCS } from "../../content/runtime/actors/npcs"
import { UI_CONFIG } from '../../content/runtime/interface/ui'

export const TABS = {
  locations: "Locations",
  people: "People",
  items: "Items",
  quests: "Quests",
  perks: "Perks",
  hints: "Hints",
} as const
export type Tab = keyof typeof TABS

export const HINT_IDS = UI_CONFIG.death.tips.map((_, index) => String(index))

/**
 * Resolve the label of a catalogue entry without coupling label lookup to presentation.
 * @param {Tab} tab - The category containing the entry.
 * @param {string} id - Authored location, person or item ID, or a numeric hint index.
 * @returns {string | undefined} Display label with the existing optional barter indicator.
 */
export function getNoteEntryName(
  tab: Tab,
  id: string
): string | undefined {
  switch (tab) {
    case 'hints':
      return `Hint ${Number(id) + 1}`
    case 'locations':
      return LOCATIONS.find(location => location.id === id)?.name
    case 'people': {
      const person = NPCS[id]
      const offersBarter = person?.dialogue?.barter || person?.dialogue?.barters?.length
      return `${person?.name}${offersBarter ? ' (Barter)' : ''}`
    }
    default:
      return ITEM_BY_ID[id]?.name
  }
}
