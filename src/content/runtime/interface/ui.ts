import story from '../../ui/story.json' with { type: 'json' }
import death from '../../ui/death.json' with { type: 'json' }
import inventory from '../../ui/inventory/inventory.json' with { type: 'json' }
import locationTransition from '../../ui/location-transition.json' with { type: 'json' }
import consumableBuffs from '../../ui/inventory/consumable-buffs.json' with { type: 'json' }
import perks from '../../ui/inventory/perks.json' with { type: 'json' }
import menus from '../../ui/menus.json' with { type: 'json' }
import stats from '../../ui/stats.json' with { type: 'json' }
import selectionKeys from '../../ui/inventory/selection-keys.json' with { type: 'json' }
import controls from '../../ui/controls.json' with { type: 'json' }
import rest from '../../ui/rest.json' with { type: 'json' }
import lockpicking from '../../ui/lockpicking.json' with { type: 'json' }
import travel from '../../ui/travel.json' with { type: 'json' }
import documents from '../../ui/documents.json' with { type: 'json' }
import creator from '../../ui/creator.json' with { type: 'json' }
import type { ConsumableBuffDefinition } from '../../../domain/character/perks/perks'

// Static imports also keep service tests independent of Vite's content discovery.
export const UI_CONFIG = {
  death,
  ...inventory,
  story,
  locationTransition,
  consumableBuffs: consumableBuffs as ConsumableBuffDefinition[],
  perks,
  menus,
  stats,
  selectionKeys,
  controls,
  rest,
  lockpicking,
  travel,
  documents,
  creator,
}
