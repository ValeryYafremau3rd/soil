import type { ItemStack } from '../../domain/inventory/storage/loot'
import type { CourierBoard, QuestProgress } from '../../domain/quests/quests'
import type { DayTimeSnapshot } from './world/daytime'
import type { StatusSnapshot } from './character/status'
import type { NotesSnapshot } from './progression/notes'

/**
 * Persisted player location and coordinates for restoring the world view.
 */
export interface PlayerPosition {
  locationId: string
  x: number
  y: number
  buildingId?: string
  roomId?: string
  floor?: number
}
/**
 * Persisted inventory contents, equipment and container state.
 */
export interface SavedInventory {
  readBooks?: readonly string[]
  barterAmmoVersion?: 1
  motherJournalVersion?: 1
  lootedCaches?: readonly string[]
  legendaryBarterStock?: {
    visible: boolean
    items: readonly ItemStack[]
  }
  deliveryVersion?: 1 | 2
  equipment?: import('../../domain/inventory/items').Equipment
  currencyInInventory?: boolean
  slotlessMoney?: boolean
  keyItems?: readonly string[]
  items: readonly ItemStack[]
  money: number
  containers: Readonly<Record<string, {
    items: readonly ItemStack[]
    locked: boolean
  }>>
  deposits: Readonly<Record<string, readonly ItemStack[]>>
}
/**
 * Persisted session payload consumed by save validation and compatibility migrations.
 */
export interface SaveGame {
  legacyQuestPrerequisites?: Readonly<Record<string, readonly string[]>>
  story?: import('../../domain/quests/narrative/story').StoryState
  gameVersion?: string
  openingVersion?: 1
  escapeCluesVersion?: 1
  version: 1
  savedAt: string
  classId: string
  difficultyId: string
  survivalMode?: boolean
  daytime: DayTimeSnapshot
  status: StatusSnapshot
  inventory: SavedInventory
  quests: readonly QuestProgress[]
  courierBoard?: CourierBoard
  npcJobs?: CourierBoard
  statistics?: import('./character/statistics').StatisticsSnapshot
  notes?: NotesSnapshot
  intimidatedDays?: Readonly<Record<string, number>>
  adviceDays?: Readonly<Record<string, number>>
  perks?: import('../../domain/character/perks/perks').PerksSnapshot
  awakePhases?: number
  travel: {
    storySeen?: boolean
    locationId: string
    phaseTravels: number
  }
  unlockedDoors: readonly string[]
  position: PlayerPosition
}
/**
 * Platform storage adapter boundary for loading, writing and deleting saved games.
 */
export interface SaveStorage {
  read(): string | null
  write(value: string): void
}
/**
 * Typed options actions and queries exposed across application layers.
 */
export interface OptionsController {
  /** @returns {boolean} Whether resting resource recovery is disabled. */
  getSurvivalMode(): boolean
  /**
   * Apply reload-requiring gameplay settings together.
   * @param {string} id - Authored difficulty identifier.
   * @param {boolean} survivalMode - Whether resting resource recovery is disabled.
   * @returns {void} Reloads once while preserving current progress.
   */
  changeGameplaySettings(id: string, survivalMode: boolean): void
  getDifficulty(): string
  changeDifficulty(id: string): void
  load(): void
  restart(): void
  exit(): void
  updatePosition(position: PlayerPosition): void
  takeLoadedPosition(): PlayerPosition | null
}
