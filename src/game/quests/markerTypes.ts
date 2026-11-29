import type { QuestTarget } from '../../domain/quests/tracking/types'
import type { WorldHintAnchor } from '../rendering/hints/worldHintAnchor'

/** Immutable position and context used to render a quest name above an existing object. */
export interface QuestMarkerAnchor {
  id: string
  x: number
  y: number
  buildingId?: string
  roomId?: string
  floor?: number
  visible: boolean
  target?: QuestTarget
  prompt?: WorldHintAnchor
}

/** Existing world object anchor paired with the quest names supplied by the shared index. */
export interface NamedQuestAnchor {
  anchor: QuestMarkerAnchor
  names: readonly string[]
  buildingId?: string
  roomId?: string
}

/** A door points into a building or a particular room from the currently visible space. */
export interface QuestDoorAnchor extends QuestMarkerAnchor {
  destinationBuildingId: string
  destinationRoomId?: string
}

