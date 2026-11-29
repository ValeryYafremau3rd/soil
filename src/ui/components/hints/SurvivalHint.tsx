import { useEffect, useState } from 'react'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'

/**
 * Select authored advice without immediately repeating the previous hint.
 * @param {string} [previous] - Advice to exclude when alternatives exist.
 * @returns {string} Random advice, retaining the current hint if no alternative exists.
 */
function chooseHint(previous?: string): string {
  const tips = UI_CONFIG.death.tips.filter(tip => tip !== previous)
  return tips[Math.floor(Math.random() * tips.length)] ?? previous ?? ''
}

/**
 * Show shared survival advice with optional timed rotation while the screen is open.
 * @param {object} props - Screen-specific presentation and accessible heading.
 * @param {string} props.className - Class positioning the hint within its screen.
 * @param {string} props.label - Visible and accessible heading for the advice.
 * @param {number} [props.rotateMs] - Rotation interval in milliseconds; omitted keeps advice fixed.
 * @returns {Element} One randomly selected hint from the shared JSON pool.
 */
export function SurvivalHint({ className, label, rotateMs }: {
  className: string
  label: string
  rotateMs?: number
}) {
  const [tip, setTip] = useState(chooseHint)

  useEffect(() => {
    if (rotateMs === undefined || rotateMs <= 0) return

    const timer = window.setInterval(() => setTip(chooseHint), rotateMs)
    return () => window.clearInterval(timer)
  }, [rotateMs])

  return <aside className={className} aria-label={label}>
    <strong>{label}</strong>
    <p>{tip}</p>
  </aside>
}
