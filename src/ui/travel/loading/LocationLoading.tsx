import { useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import type { LoadingController } from '../../../app/contracts/presentation/loading'
import type { DayTimeController } from '../../../app/contracts/world/daytime'
import { DAYTIME_CONFIG } from '../../../content/runtime/rules/daytime'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import './loading.css'
import { SurvivalHint } from '../../components/hints/SurvivalHint'

/**
 * Cover world transitions with destination, time and bottom-of-screen survival advice.
 * @param {object} options - Observable transition and world-clock controllers.
 * @param {LoadingController} options.loading - Loading phase and destination owner.
 * @param {DayTimeController} options.daytime - Current day and phase owner.
 * @param {boolean} [options.startup=false] - Show startup artwork during the first world load.
 * @returns {Element | null} Loading overlay, or nothing when gameplay is ready.
 */
export function LocationLoading({ loading, daytime, startup = false }: {
  loading: LoadingController
  daytime: DayTimeController
  startup?: boolean
}) {
  const state = useSyncExternalStore(loading.subscribe, loading.getSnapshot)
  const time = useSyncExternalStore(daytime.subscribe, daytime.getSnapshot)
  if (state.phase === 'idle') return null

  return <div className={`location-loading location-loading--${state.phase}`} role="status" aria-live="polite" aria-busy="true"
    data-phase={state.phase} style={{
      '--location-fade-duration': `${loading.fadeMs}ms`,
      backgroundImage: startup
        ? `linear-gradient(#0008, #0008), url('${import.meta.env.BASE_URL}assets/background/factory_loading.png')`
        : undefined,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    } as CSSProperties}>
    <span>{UI_CONFIG.locationTransition.label}</span>
    <SurvivalHint className="location-loading-tip" label={UI_CONFIG.locationTransition.tipLabel}
      rotateMs={UI_CONFIG.locationTransition.tipRotationMs} />
    <strong>{state.locationName}</strong>
    <progress className="location-loading-progress" value={state.progress} max={1}
      aria-label={UI_CONFIG.locationTransition.label} />
    <span>{Math.round(state.progress * 100)}%</span>
    <span className="location-loading-time">Day {time.day} · {DAYTIME_CONFIG.phases[time.phase].label}</span>
  </div>
}
