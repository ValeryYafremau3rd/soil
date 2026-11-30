import './survival.css'

/**
 * Explain and select the survival rules shared by creation and settings.
 * @param {object} props - Current selection and its owning form's update action.
 * @returns {ReactElement} Labelled checkbox with its gameplay consequences.
 */
export function SurvivalToggle({ checked, onChange }: {
  checked: boolean
  onChange: (enabled: boolean) => void
}) {
  return <label className="survival-toggle">
    <span><input type="checkbox" checked={checked}
      onChange={event => onChange(event.target.checked)} /> Survival mode</span>
    <small>Rest and sleep restore no Health, Energy or Sanity. Use food, drinks and
      medicine to survive. Sleep still clears sleep deprivation.</small>
  </label>
}

