import type { LockpickingController } from '../../app/contracts/interaction/lockpicking'
import type Phaser from 'phaser'
import type { BuildingDefinition } from '../../content/runtime/types'
import { ROOMS } from '../../content/runtime/world/rooms'
import { GAME_SETTINGS, WORLD_LAYERS } from '../../content/runtime/rules/world'
import { HERO_SETTINGS } from '../../content/runtime/actors/hero'
import { nearestRoomDoor } from '../../domain/buildings/rooms'
import { isNearEntrance } from '../../domain/buildings/navigation'
import type { Hero } from '../entities/Hero'
import type { BuildingTransition } from './Building'
import type { InputActions } from '../input/KeyboardMouseInput'
import { createWorldHint, isSelectedHint } from '../rendering/hints/createWorldHint'
import { Room } from './Room'
import type { QuestMarkerAnchor } from '../quests/markerTypes'
import { worldHintAnchor } from '../rendering/hints/worldHintAnchor'

/** Owns the selected room and the corridor position restored when leaving it. */
export class RoomManager {
  /**
   * Snapshot corridor door positions for quest navigation markers.
   * @returns {QuestMarkerAnchor[]} Room entrances, hidden while a room is active.
   */
  get questDoors(): QuestMarkerAnchor[] {
    return this.rooms.map(room => ({ ...room.door, visible: !this.active,
      prompt: room.door.id === this.hintRoomId ? worldHintAnchor(this.hint) : undefined }))
  }

  private readonly rooms: readonly Room[]
  private readonly shade: Phaser.GameObjects.Rectangle
  private readonly hint: Phaser.GameObjects.Text
  private hintRoomId?: string
  private readonly radius: number
  private active?: Room
  private returnTo?: {
    x: number
    y: number
    scale: number
  }

  /**
   * Initialize the RoomManager instance and its collaborators.
   * @param {Scene} scene - Phaser scene that owns rendering and resources.
   * @param {BuildingDefinition} building - The building supplied to this operation.
   * @param {number} left - The left supplied to this operation.
   * @param {number} groundY - The ground y supplied to this operation.
   * @returns {RoomManager} The initialized instance.
   */
  constructor(
    scene: Phaser.Scene,
    building: BuildingDefinition,
    left: number,
    groundY: number
  ) {
    this.rooms = (building.rooms ?? []).map(binding => new Room(scene, binding, ROOMS[binding.type], building, left, groundY))
    const { crop, groundY: innerGround } = building.inner
    const color = GAME_SETTINGS.roomShade
    this.shade = scene.add.rectangle(
      left + crop.x * building.scale,
      groundY + (crop.y - innerGround) * building.scale,
      crop.width * building.scale,
      crop.height * building.scale,
      color.color,
      color.alpha
    )
      .setOrigin(0).setDepth(WORLD_LAYERS.roomShade).setVisible(false)
    this.hint = createWorldHint(scene, 0, 0, '')
    this.radius = building.interactionRadius
  }

  /**
   * Check whether inside is true.
   * @returns {boolean} Whether the requested condition is satisfied.
   */
  get isInside(): boolean {
    return this.active !== undefined
  }

  /**
   * Perform active id for RoomManager.
   * @returns {string | undefined} The result described by the TypeScript return signature.
   */
  get activeId(): string | undefined {
    return this.active?.door.id
  }

  /**
   * Perform spaces for RoomManager.
   * @returns {{ id: string; definition: RoomDefinition; x: number; groundY: number; scale: number; }[]} The result described by the TypeScript return signature.
   */
  get spaces() {
    return this.rooms.map(room => room.space)
  }

  /**
   * Perform patrol spaces for RoomManager.
   * @returns {object} The result described by the TypeScript return signature.
   */
  get patrolSpaces() {
    return this.rooms.map(room => ({
      roomId: room.door.id,
      floor: room.door.floor,
      groundY: room.door.y,
      bounds: room.bounds,
      clearance: room.door.y - room.bounds.ceiling
    }))
  }

  /**
   * Check whether exit is allowed.
   * @param {Hero} hero - The hero supplied to this operation.
   * @returns {boolean} Whether the requested condition is satisfied.
   */
  canExit(hero: Hero): boolean {
    return this.active !== undefined && hero.canInteract && isNearEntrance(hero.sprite, this.active.door, GAME_SETTINGS.roomExitRadius)
  }

  /**
   * Perform bounds for RoomManager.
   * @returns {{ left: number; right: number; ceiling: number; } | undefined} The result described by the TypeScript return signature.
   */
  get bounds() {
    return this.active?.bounds
  }

  /**
   * Perform platforms for RoomManager.
   * @returns {Platform[]} The result described by the TypeScript return signature.
   */
  get platforms() {
    return this.active?.platforms ?? []
  }

  /**
   * Perform show for RoomManager.
   * @param {Room | undefined} room - The room supplied to this operation.
   * @returns {void} Completes the operation without returning a value.
   */
  private show(room?: Room): void {
    this.active = room
    this.shade.setVisible(room !== undefined)

    for (const candidate of this.rooms) candidate.setVisible(candidate === room)
  }

  /**
   * Perform hide hint for RoomManager.
   * @returns {void} Completes the operation without returning a value.
   */
  hideHint(): void {
    this.hint.setVisible(false)
  }

  /**
   * Perform enter for RoomManager.
   * @param {string} roomId - The room id supplied to this operation.
   * @param {Hero} hero - The hero supplied to this operation.
   * @param {number | undefined} x - Horizontal coordinate.
   * @returns {number} The calculated numeric result.
   */
  enter(
    roomId: string,
    hero: Hero,
    x?: number
  ): number {
    const room = this.rooms.find(candidate => candidate.door.id === roomId)
    if (!room) throw new Error(`Unknown room: ${roomId}`)
    // Always restore the room's corridor door, including when starting directly indoors.
    this.returnTo = { x: room.door.x, y: room.door.y, scale: hero.sprite.scaleX }
    this.show(room)
    this.hideHint()
    hero.sprite.setScale(HERO_SETTINGS.roomScale)
    hero.standAt(
      x === undefined ? room.door.x : room.space.x + x * room.space.scale,
      room.door.y
    )

    return room.door.floor
  }

  /**
   * Perform leave for RoomManager.
   * @param {Hero} hero - The hero supplied to this operation.
   * @returns {void} Completes the operation without returning a value.
   */
  leave(hero: Hero): void {
    if (this.returnTo) {
      hero.sprite.setScale(this.returnTo.scale)
      hero.standAt(this.returnTo.x, this.returnTo.y)
    }

    this.returnTo = undefined
    this.show()
    this.hideHint()
  }

  /**
   * Perform update for RoomManager.
   * @param {Hero} hero - The hero supplied to this operation.
   * @param {InputActions} actions - The actions supplied to this operation.
   * @param {number} floor - The floor supplied to this operation.
   * @param {LockpickingController | undefined} locks - The locks supplied to this operation.
   * @param {string} buildingId - Building prefix for room lock identifiers.
   * @param {BuildingTransition | undefined} transition - Cover room changes before applying them.
   * @returns {boolean} Whether the requested condition is satisfied.
   */
  update(
    hero: Hero,
    actions: InputActions,
    floor: number,
    locks?: LockpickingController,
    buildingId = '',
    transition?: BuildingTransition
  ): boolean {
    const wasInside = this.isInside
    const door = this.active?.door ?? nearestRoomDoor(this.rooms.map(room => room.door), floor, hero.sprite, this.radius)
    const near = door && hero.canInteract && isNearEntrance(
      hero.sprite,
      door,
      this.active ? GAME_SETTINGS.roomExitRadius : this.radius
    )
    this.hint.setVisible(Boolean(near))
    if (near) {
      this.hintRoomId = door.id
      const room = this.active ?? this.rooms.find(candidate => candidate.door.id === door.id)!
      this.hint.setText(`Enter · ${this.active ? 'Leave' : locks?.isLocked(`${buildingId}:${door.id}`, door.id) ? 'Lockpick' : 'Open'} ${room.definition.name}`)
        .setPosition(
          hero.sprite.x,
          hero.sprite.y - hero.sprite.displayHeight - GAME_SETTINGS.interaction.hintGap
        )
      const lockId = `${buildingId}:${door.id}`
      if ((actions.interactPressed && isSelectedHint(this.hint))) {
        this.hideHint()
        const entering = !this.active
        if (entering && locks && !locks.attempt(lockId, room.definition.name, door.id)) return true

        const change = this.createRoomChange(room.door.id, hero, entering)
        if (transition) transition(room.definition.name, entering, change)
        else change()

        return true
      }
    }

    return wasInside
  }

  /**
   * Capture the accepted corridor position before the cover fade can advance physics.
   * @param {string} roomId - Accepted room destination or current room identifier.
   * @param {Hero} hero - Actor moved between the room and corridor.
   * @param {boolean} entering - Enter when true; otherwise restore the corridor position.
   * @returns {() => void} Deferred room action preserving the original corridor position and scale.
   */
  private createRoomChange(roomId: string, hero: Hero, entering: boolean): () => void {
    const returnTo = { x: hero.sprite.x, y: hero.sprite.y, scale: hero.sprite.scaleX }

    /**
     * Switch the room beneath the opaque loading cover.
     * @returns {void} Enters the selected room or restores the captured corridor position.
     */
    return () => {
      if (!entering) {
        this.leave(hero)
        return
      }

      this.enter(roomId, hero)
      this.returnTo = returnTo
    }
  }
}
