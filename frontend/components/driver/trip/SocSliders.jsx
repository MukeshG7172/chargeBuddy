'use client'

import { Badge, field } from '@/components/common/ui'
import { VEHICLES } from './tripPlan'

function SocSlider({ id, label, value, min, max, onChange }) {
  const filled = ((value - min) / (max - min)) * 100
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[15px] text-[#4B5563]">
          {label}
        </label>
        <output htmlFor={id} className="cb-num text-[16px] font-bold">
          {value}%
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-valuetext={`${value} percent`}
        onChange={(event) => onChange(Number(event.target.value))}
        className="trip-range"
        style={{ '--filled': `${filled}%` }}
      />
    </div>
  )
}

export default function SocSliders({ startSoc, targetSoc, vehicleId, onStartSoc, onTargetSoc, onVehicle }) {
  return (
    <div className="flex flex-col gap-4 rounded-[16px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold">Battery State of Charge</h2>
        <Badge tone="green">Smart Match</Badge>
      </div>
      <SocSlider id="trip-start-soc" label="Current SoC" value={startSoc} min={5} max={100} onChange={onStartSoc} />
      <SocSlider id="trip-target-soc" label="Target SoC at Arrival" value={targetSoc} min={15} max={90} onChange={onTargetSoc} />
      <label className="flex flex-col gap-1.5 text-[13px] text-[#6B7280]">
        Vehicle
        <select className={field} value={vehicleId} onChange={(event) => onVehicle(event.target.value)}>
          {VEHICLES.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>
              {vehicle.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
