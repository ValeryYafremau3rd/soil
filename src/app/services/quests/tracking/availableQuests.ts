import type { QuestTrackingQueries } from './types'

/**
 * Track offers and retries even when radiant pickup markers are intentionally hidden.
 * @param {QuestTrackingQueries} queries - Existing board, resident, morning and retry eligibility.
 * @returns {ReadonlySet<string>} Quest IDs currently available to start or retry.
 */
export function availableTrackedQuests(queries: QuestTrackingQueries): ReadonlySet<string> {
  const snapshot = queries.quests.getSnapshot()
  const ids = new Set(queries.quests.getBoardQuests().map(quest => quest.id))
  for (const quest of queries.quests.definitions) {
    if (quest.offeredBy && !queries.story.isNpcAbsent(quest.offeredBy)
      && queries.quests.canOffer(quest.id, quest.offeredBy)
      || quest.morningStart && snapshot.courierBoard.offeredQuestIds.includes(quest.id)
        && !snapshot.courierBoard.acceptedQuestIds.includes(quest.id)) ids.add(quest.id)

    const retry = quest.retryTrigger
    if (retry && queries.quests.canAdvanceDialogue(quest.id, retry.npcId, retry.choiceId)) {
      ids.add(quest.id)
    }
  }
  return ids
}
