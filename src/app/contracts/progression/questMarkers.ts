import type { TrackedQuest, QuestTargetLabel } from '../../../domain/quests/tracking/types'

/** One derived quest index shared by NPCs, objects, door markers and the location map. */
export interface QuestMarkerSnapshot {
  readonly quests: readonly TrackedQuest[]
  readonly labels: readonly QuestTargetLabel[]
  readonly locations: Readonly<Record<string, readonly string[]>>
}

/** Observable, read-only quest tracking; gameplay progress remains owned by QuestController. */
export interface QuestMarkerController {
  /**
   * Read the shared derived quest/stage index without advancing gameplay.
   * @returns {QuestMarkerSnapshot} Stable snapshot until an owning service publishes a change.
   */
  getSnapshot(): QuestMarkerSnapshot

  /**
   * Observe marker changes caused by progress, inventory, narrative or schedule updates.
   * @param {() => void} listener - Consumer notified after the derived index is refreshed.
   * @returns {() => void} Function that removes this observer.
   */
  subscribe(listener: () => void): () => void
}
