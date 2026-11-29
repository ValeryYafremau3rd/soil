/** Quest destination context used to propagate names to enclosing doors. */
export interface QuestMarkerDestination {
  names: readonly string[]
  buildingId?: string
  roomId?: string
}

/**
 * Collect unique quest titles for destinations behind a building or room entrance.
 * @param {readonly QuestMarkerDestination[]} destinations - Relevant objects and residents.
 * @param {string} buildingId - Building entered through this door.
 * @param {string | undefined} roomId - Specific room, or the entire building when omitted.
 * @returns {string[]} Titles to show above the entrance in authored order.
 */
export function questNamesBehindDoor(
  destinations: readonly QuestMarkerDestination[], buildingId: string, roomId?: string,
): string[] {
  return [...new Set(destinations.filter(destination => destination.buildingId === buildingId
    && (roomId === undefined || destination.roomId === roomId))
    .flatMap(destination => destination.names))]
}
