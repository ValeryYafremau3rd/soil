import skillConfig from '../../../content/skills.json' with { type: 'json' }
import type { QuestDefinition, QuestProgress, CourierBoard } from './types'

/**
 * Recognize a finished quest by comparing saved progress with its authored stage count.
 * @param {string} id - Quest identifier being checked.
 * @param {readonly QuestProgress[]} progress - Saved attempts and their current stage indices.
 * @param {readonly QuestDefinition[]} definitions - Authored quest definitions.
 * @returns {boolean} Whether a known quest has reached its final stage boundary.
 */
export function isQuestCompleted(
  id: string,
  progress: readonly QuestProgress[],
  definitions: readonly QuestDefinition[]
): boolean {
  const definition = definitions.find(quest => quest.id === id)

  return !!definition && progress.some(entry =>
    entry.questId === id && entry.stageIndex >= definition.stages.length)
}

/**
 * Derive trust from current persuasion and finished story quests, including older saves.
 * @param {string} npcId - Resident whose completed jobs contribute trust.
 * @param {readonly QuestProgress[]} progress - Current quest completion records.
 * @param {readonly QuestDefinition[]} definitions - Authored jobs and final dialogue recipients.
 * @param {number} [persuasion=0] - Effective persuasion points before trust conversion.
 * @returns {number} Trust points capped at five, or zero for an absent resident ID.
 */
export function npcTrust(
  npcId: string,
  progress: readonly QuestProgress[],
  definitions: readonly QuestDefinition[],
  persuasion = 0
): number {
  if (!npcId) return 0

  const bonus = Math.floor(Math.max(0, persuasion) / skillConfig.persuasionTrustPoints)

  return Math.min(
    5,
    1 + bonus + new Set(definitions.filter(quest => {
      if (quest.repeatable || !isQuestCompleted(quest.id, progress, definitions)) return false

      const recipient = quest.stages.findLast(stage => stage.trigger.kind === 'dialogue')?.trigger

      const recipientId = recipient?.kind === 'dialogue' ? recipient.npcId : undefined
      return (quest.offeredBy ?? recipientId) === npcId
    }).map(quest => quest.id)).size
  )
}

/**
 * Check prerequisites, competing deliveries and daily acceptance before offering a quest.
 * @param {QuestDefinition} quest - Quest being considered for acceptance.
 * @param {readonly QuestProgress[]} progress - Saved quest attempts.
 * @param {CourierBoard} board - Today's offered and already accepted repeatable jobs.
 * @param {readonly QuestDefinition[]} [definitions=[]] - Definitions for prerequisite checks.
 * @returns {boolean} Whether this quest can be offered under current progress and board state.
 */
export function isQuestAvailable(
  quest: QuestDefinition,
  progress: readonly QuestProgress[],
  board: CourierBoard,
  definitions: readonly QuestDefinition[] = []
): boolean {
  const deliveryInProgress = quest.deliveryKind && definitions.some(other => {
    const sameDeliveryKind = other.id !== quest.id && other.deliveryKind === quest.deliveryKind
    return sameDeliveryKind && progress.some(entry => entry.questId === other.id
      && !entry.failed && entry.stageIndex < other.stages.length)
  })
  if (deliveryInProgress) return false

  const missingPrerequisite = quest.prerequisites?.some(id =>
    !isQuestCompleted(id, progress, definitions))
  if (missingPrerequisite) return false

  const current = progress.find(entry => entry.questId === quest.id)
  if (!quest.repeatable) return !current

  const offeredToday = board.offeredQuestIds.includes(quest.id)
    && !board.acceptedQuestIds.includes(quest.id)
  const previousAttemptFinished = !current || current.failed
    || current.stageIndex >= quest.stages.length
  return offeredToday && previousAttemptFinished
}
