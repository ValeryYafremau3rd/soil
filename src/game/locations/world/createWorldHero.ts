import type Phaser from 'phaser'
import type { GameServices } from '../../../app/contracts/game'
import type { TravelLocation } from '../../../app/contracts/world/travel'
import { HERO_SETTINGS } from '../../../content/runtime/actors/hero'
import { WORLD_LAYERS } from '../../../content/runtime/rules/world'
import { perkChargeDamage } from '../../../domain/character/perks/perks'
import { movementEnergyCost } from '../../../domain/movement/energy'
import { Hero } from '../../entities/Hero'
import { LocationCombatController } from './LocationCombatController'

/** Inputs for a scene-owned hero and its inventory appearance subscription. */
interface HeroSetup {
  scene: Phaser.Scene
  location: TravelLocation
  groundY: number
  width: number
  services: Pick<GameServices, 'travel' | 'difficulty' | 'skillEffects' | 'inventory'
    | 'statistics' | 'status' | 'character' | 'perks' | 'audio'>
  combat: Pick<LocationCombatController, 'attack' | 'damageHero'>
}

/**
 * Create the arriving hero and bind clothing updates until scene shutdown.
 * @param {HeroSetup} setup - World geometry and typed movement/combat capabilities.
 * @returns {Hero} Scene-owned hero, positioned safely inside the arrival edge.
 */
export function createWorldHero({ scene, location, groundY, width, services, combat }: HeroSetup): Hero {
  const arrivalEdge = services.travel.getSnapshot().arrivalEdge
  // Keep a full edge margin inside the destination so arrival cannot retrigger travel.
  const edgeSpawn = Math.min(HERO_SETTINGS.edgeMargin * 2, width / 2)
  const arrivalX = arrivalEdge === 'left' ? edgeSpawn : arrivalEdge === 'right' ? width - edgeSpawn
    : location.busStop.x + location.busStop.spawnOffset
  const hero = new Hero(
    scene,
    arrivalX,
    groundY,
    (multiplier, charge) => combat.attack('shot', multiplier, undefined, charge),
    (multiplier, charge) => combat.attack('melee', multiplier, undefined, charge),
    /**
     * Apply landing damage and play the existing impact sound.
     * @param {number} amount - Positive fall damage resolved on landing.
     * @returns {void} Updates health, damage feedback and impact audio.
     */
    amount => {
      combat.damageHero(amount)
      services.audio.cue('meleeHit')
    },
    services.difficulty.hero.fallDamage,
    () => services.skillEffects.movement,
    services.inventory.canShoot,
    /**
     * Charge actual movement and count only accepted jump takeoffs.
     * @param {number} distance - Horizontal distance actually moved, in world pixels.
     * @param {boolean} jumped - Whether a grounded jump passed the movement guards.
     * @returns {void} Updates energy and jump statistics without playing takeoff audio.
     */
    (
      distance,
      jumped
    ) => {
      if (jumped) services.statistics.record('jumps')

      services.status.drain({
        energy: movementEnergyCost(
          distance,
          jumped,
          HERO_SETTINGS.energyCosts,
          services.difficulty.modifiers.energyCost,
          services.character?.skills.athletics
        )
      })
    },
    charge => perkChargeDamage(services.perks.getSnapshot(), services.perks.definitions, charge),
    distance => services.statistics.record('distance', distance),
    /**
     * Play the short movement burst when the hero lands, including harmless landings.
     * @returns {void} Routes the landing cue through the existing audio service.
     */
    () => services.audio.cue('jump')
  )

  /**
   * Perform sync clothing.
   * @returns {void} Completes the operation without returning a value.
   */
  const syncClothing = () => hero.setClothing(services.inventory.getSnapshot().equipment.armor)
  syncClothing()
  const unsubscribeClothing = services.inventory.subscribe(syncClothing)
  scene.events.once('shutdown', unsubscribeClothing)
  hero.sprite.setDepth(WORLD_LAYERS.hero)
  return hero
}
