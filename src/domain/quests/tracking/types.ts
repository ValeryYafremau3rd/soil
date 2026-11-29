export const QUEST_TARGET_KINDS = ['npc', 'container', 'interaction', 'room', 'vehicle'] as const

/** Authored world identity attached to a quest start point or one objective. */
export interface QuestTarget {
  readonly kind: typeof QUEST_TARGET_KINDS[number]
  readonly id: string
  readonly locationId?: string
  readonly buildingId?: string
}

export type TrackedQuestStatus = 'inactive' | 'active' | 'completed' | 'failed'
export type TrackedStageStatus = 'pending' | 'active' | 'completed' | 'failed'

/** One objective's derived status and authored targets; never persisted separately. */
export interface TrackedQuestStage {
  readonly id: string
  readonly status: TrackedStageStatus
  readonly targets: readonly QuestTarget[]
}

/** Complete quest tracking entry, including unavailable quests and radiant runs. */
export interface TrackedQuest {
  readonly id: string
  readonly name: string
  readonly radiant: boolean
  readonly status: TrackedQuestStatus
  readonly available: boolean
  readonly startTargets: readonly QuestTarget[]
  readonly stages: readonly TrackedQuestStage[]
}

/** A target resolved to a district and interior context, before engine positioning. */
export interface QuestTargetLocation {
  readonly target: QuestTarget
  readonly locationId: string
  readonly buildingId?: string
  readonly roomId?: string
  readonly present?: boolean
}

/** One quest name attached to a concrete target; maps retain active but unready objectives. */
export interface QuestTargetLabel extends QuestTargetLocation {
  readonly binding: QuestTarget
  readonly questId: string
  readonly questName: string
  readonly stageId?: string
  readonly ready: boolean
}
