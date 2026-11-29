import { useSyncExternalStore } from 'react'
import type { BackgroundLoadingController } from '../../../app/contracts/presentation/loading'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import './background-loading.css'

/**
 * Show equal-weight background asset progress without intercepting gameplay input.
 * @param {{ loading: BackgroundLoadingController }} props - Page-wide cache progress reader.
 * @returns {Element | null} Compact progress indicator, hidden when the job finishes.
 */
export function BackgroundLoading({ loading }: { loading: BackgroundLoadingController }) {
  const state = useSyncExternalStore(loading.subscribe, loading.getSnapshot)
  if (!state.active || state.total === 0) return null

  const progress = state.completed / state.total
  const label = UI_CONFIG.locationTransition.backgroundLabel
  return <aside className="background-loading" role="status" aria-live="polite">
    <span>{label}</span>
    <progress value={state.completed} max={state.total} aria-label={label} />
    <span>{Math.round(progress * 100)}% · {state.completed} / {state.total}</span>
  </aside>
}
