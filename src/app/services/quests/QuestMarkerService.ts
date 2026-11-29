import { ObservableStore } from '../core/ObservableStore.ts'
import { placedQuestTargets } from '../../content/questTargets/placedTargets.ts'
import { npcQuestTargets } from '../../content/questTargets/npcTargets.ts'
import type { QuestMarkerContent } from '../../content/questTargets/types'
import type { QuestMarkerController, QuestMarkerSnapshot } from '../../contracts/progression/questMarkers'
import type { QuestTargetLocation } from '../../../domain/quests/tracking/types'
import { buildQuestTrackingSnapshot } from './tracking/buildQuestTrackingSnapshot.ts'
import type { QuestTrackingQueries } from './tracking/types'

/** Owns the session's derived quest marker snapshot and releases its state-owner subscriptions. */
export class QuestMarkerService extends ObservableStore<QuestMarkerSnapshot>
  implements QuestMarkerController {
  private readonly content: QuestMarkerContent
  private readonly queries: QuestTrackingQueries
  private readonly placed: readonly QuestTargetLocation[]
  private readonly unsubscribe: readonly (() => void)[]

  /**
   * Track all quest/stage statuses while their existing services retain gameplay and save ownership.
   * @param {QuestMarkerContent} content - Injected authored target definitions; no Vite dependency.
   * @param {QuestTrackingQueries} queries - Existing quest, inventory, time, story and travel owners.
   */
  constructor(content: QuestMarkerContent, queries: QuestTrackingQueries) {
    super({ quests: [], labels: [], locations: {} })
    this.content = content
    this.queries = queries
    this.placed = placedQuestTargets(content)
    this.refresh()
    this.unsubscribe = [queries.quests, queries.inventory, queries.daytime,
      queries.story, queries.travel].map(store => store.subscribe(this.refresh))
  }

  /**
   * Refresh the shared projection after progress, carried items, schedules or travel changes.
   * @returns {void} Publishes one consistent snapshot for React and Phaser consumers.
   */
  private refresh = (): void => {
    const registry = [...this.placed, ...npcQuestTargets(this.content,
      this.queries.daytime.getSnapshot().phase, this.queries.story.getSnapshot().absentNpcIds)]
    this.publish(buildQuestTrackingSnapshot({ content: this.content, queries: this.queries, registry }))
  }

  /**
   * Release observations when an isolated tracker or session is explicitly disposed.
   * @returns {void} Stops future updates without mutating any gameplay state.
   */
  destroy(): void {
    for (const unsubscribe of this.unsubscribe) unsubscribe()
  }
}
