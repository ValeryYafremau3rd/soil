import type { QuestTarget } from './types'

/**
 * Identify a target without confusing reused room IDs in different buildings or districts.
 * @param {QuestTarget} target - Authored or resolved target identity.
 * @returns {string} Stable in-memory lookup key; it is never used as a persisted identifier.
 */
export function questTargetKey(target: QuestTarget): string {
  return [target.kind, target.locationId ?? '', target.buildingId ?? '', target.id].join(':')
}
