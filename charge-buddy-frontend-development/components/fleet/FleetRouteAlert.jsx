'use client'

export default function FleetRouteAlert({
  alertText = 'EB-1103 may run out of charge before stop 30',
  suggestionText = 'Suggested: 20 min stop at Depot-B · charger, still on time',
  onApply = () => {},
}) {
  return (
    <div className="route-alert">
      <div>
        <b>{alertText}</b>
        <span>{suggestionText}</span>
      </div>
      <button onClick={onApply}>Apply plan</button>
    </div>
  )
}

