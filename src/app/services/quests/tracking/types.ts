import type { QuestController } from '../../../contracts/progression/quests'
import type { InventoryController } from '../../../contracts/inventory/inventory'
import type { DayTimeController } from '../../../contracts/world/daytime'
import type { StoryController } from '../../../contracts/world/story'
import type { TravelController } from '../../../contracts/world/travel'
import type { QuestMarkerContent } from '../../../content/questTargets/types'
import type { QuestTargetLocation } from '../../../../domain/quests/tracking/types'

/** Narrow state-owner queries used to refresh the shared derived quest index. */
export interface QuestTrackingQueries {
  quests: QuestController
  inventory: InventoryController
  daytime: DayTimeController
  story: StoryController
  travel: TravelController
}

/** Read-only facts assembled once per upstream change for target resolution and eligibility. */
export interface QuestTrackingContext {
  content: QuestMarkerContent
  queries: QuestTrackingQueries
  registry: readonly QuestTargetLocation[]
}
