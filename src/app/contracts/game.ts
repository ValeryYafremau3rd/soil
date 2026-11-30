import type { DialogueController } from './interaction/dialogue'
import type { InventoryController } from './inventory/inventory'
import type { TravelController } from './world/travel'
import type { HudController } from './presentation/hud'
import type { DayTimeController } from './world/daytime'
import type { RestController } from './world/rest'
import type { Character } from '../../domain/skills/character'
import type { StatusController } from './character/status'
import type { DifficultyRules } from '../../domain/character/difficulty'
import type { SkillEffects } from '../../domain/skills/effects'

import type { LockpickingController } from './interaction/lockpicking'
import type { QuestController } from './progression/quests'
import type { MessageController } from './presentation/messages'
import type { OptionsController } from './save'
import type { LoadingController } from './presentation/loading'
import type { NotesController } from './progression/notes'

/**
 * Composed typed service capabilities shared with game and UI consumers.
 */
export interface GameServices {
  questMarkers: import('./progression/questMarkers').QuestMarkerController
  story: import('./world/story').StoryController
  vehicles: {
    open(vehicleId: string): void
  }
  audio: import('./presentation/audio').AudioController
  statistics: import('./character/statistics').StatisticsController
  perks: import('./character/perks').PerksController
  notes: NotesController
  loading: LoadingController
  options: OptionsController
  messages: MessageController
  quests: QuestController
  lockpicking: LockpickingController
  readonly skillEffects: SkillEffects
  readonly character: Character | null
  readonly difficulty: DifficultyRules
  status: StatusController
  chooseClass(classId: string, difficultyId?: string, survivalMode?: boolean): void
  rest: RestController
  daytime: DayTimeController
  travel: TravelController
  dialogue: DialogueController
  inventory: InventoryController
  hud: HudController
}
