import type { CourierBoard, QuestDefinition, QuestProgress } from './types'
import { isQuestAvailable } from './availability.ts'

/**
 * Select ordinary board jobs with shared limits for delivery and find-item offers.
 * @param {readonly QuestDefinition[]} definitions - Quests in stable authored offer order.
 * @param {readonly QuestProgress[]} progress - Saved attempts and active deliveries.
 * @param {CourierBoard} board - Today's offered and already accepted repeatable jobs.
 * @param {number} findItemMaxPrice - Maximum requested item unit price before double payment.
 * @returns {QuestDefinition[]} Available board jobs with at most one offer of each radiant kind.
 */
export function availableBoardQuests(
  definitions: readonly QuestDefinition[],
  progress: readonly QuestProgress[],
  board: CourierBoard,
  findItemMaxPrice: number
): QuestDefinition[] {
  const activeRequest = definitions.some(quest => quest.findItem
    && progress.some(entry => entry.questId === quest.id && entry.stageIndex < quest.stages.length))
  let courierOffered = definitions.some(quest => quest.deliveryKind === 'courier'
    && progress.some(entry => entry.questId === quest.id
      && !entry.failed && entry.stageIndex < quest.stages.length))
  let requestOffered = activeRequest

  return definitions.filter(quest => {
    const startsOutsideBoard = quest.startsWhenNpcAbsent || quest.autoStart
      || quest.morningStart || quest.offeredBy
    if (startsOutsideBoard || !isQuestAvailable(quest, progress, board, definitions)) return false

    if (quest.deliveryKind === 'courier') {
      if (courierOffered) return false

      // Reserve the courier position before find-item budget checks, preserving offer order.
      courierOffered = true
    }

    if (!quest.findItem) return true

    const requestReward = quest.reward?.money
    const invalidRequestReward = !requestReward || requestReward > findItemMaxPrice * 2
    if (requestOffered || invalidRequestReward) return false

    requestOffered = true

    return true
  })
}
